// Pure offline routing core. Prices are USD per million tokens.
import path from 'node:path';

const tokens = n => Number.isInteger(n) && n >= 0;
const finite = n => Number.isFinite(n) && n >= 0;

export function validate(policy, models) {
  if (!policy.allowedModels?.length || !finite(policy.budgetUsd) || !finite(policy.latencyTargetMs)) throw Error('Invalid policy');
  for (const key of policy.allowedModels) {
    const m = models[key];
    if (!m || !Number.isInteger(m.tier) || !m.efforts?.length) throw Error(`Invalid model ${key}`);
    for (const f of ['input', 'cacheRead', 'cacheWrite', 'output', 'cacheTtlMs', 'cacheMinTokens']) {
      if (!finite(m[f])) throw Error(`Invalid ${key}.${f}`);
    }
  }
  for (const key of ['pinnedModel', 'defaultModel']) if (!policy.allowedModels.includes(policy[key])) throw Error(`Invalid ${key}`);
}

export function sensitiveScope(paths, roots) {
  if (!Array.isArray(paths) || paths.length === 0) return 'unknown';
  return paths.some(p => {
    if (typeof p !== 'string' || path.posix.isAbsolute(p) || p.includes('\\')) return true;
    const normalized = path.posix.normalize(p);
    if (normalized === '..' || normalized.startsWith('../')) return true;
    return normalized.split('/').some(segment => roots.includes(segment));
  }) ? 'sensitive' : 'ordinary';
}

// Engines advise only. They cannot change policy or classify trusted scope from task text.
export const engines = {
  signals(state) {
    const pressure = state.pressured;
    return {model: pressure ? 'frontier' : 'economy', effort: pressure ? 'high' : 'off', confidence: 0.9, reason: pressure ? 'Observed failures or stalled progress' : 'No pressure signals'};
  },
  conservative(state) {
    return {model: state.cleanTurns >= 5 ? 'economy' : 'frontier', effort: 'medium', confidence: 0.95, reason: 'Require five clean turns before economy advice'};
  }
};

export function estimate(model, {prefixTokens, newInputTokens, outputTokens, warmTokens = 0}) {
  if (![prefixTokens, newInputTokens, outputTokens, warmTokens].every(tokens)) throw Error('Token counts must be nonnegative integers');
  const cacheReadTokens = Math.min(prefixTokens, warmTokens);
  const coldPrefix = prefixTokens - cacheReadTokens;
  const cacheWriteTokens = prefixTokens >= model.cacheMinTokens ? coldPrefix : 0;
  const uncachedInputTokens = newInputTokens + coldPrefix - cacheWriteTokens;
  const usd = (cacheReadTokens * model.cacheRead + cacheWriteTokens * model.cacheWrite + uncachedInputTokens * model.input + outputTokens * model.output) / 1e6;
  return {usd, cacheReadTokens, cacheWriteTokens, uncachedInputTokens, outputTokens};
}

export function actualCost(model, usage) {
  // Adapter must supply DISJOINT categories. Never assume provider input includes/excludes hits.
  for (const key of ['uncachedInputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'outputTokens']) {
    if (!tokens(usage[key])) throw Error(`Invalid usage ${key}`);
  }
  return (usage.uncachedInputTokens * model.input + usage.cacheReadTokens * model.cacheRead + usage.cacheWriteTokens * model.cacheWrite + usage.outputTokens * model.output) / 1e6;
}

export class Router {
  constructor(policy, models, {engine, now = () => Date.now()} = {}) {
    validate(policy, models);
    this.policy = structuredClone(policy);
    this.models = structuredClone(models);
    this.engine = engine ?? engines[policy.engine];
    if (!this.engine) throw Error('Unknown engine');
    this.now = now;
    this.reset();
  }
  reset() {
    this.current = this.policy.defaultModel;
    this.enabled = true;
    this.cache = new Map();
    this.spentUsd = 0;
    this.cleanTurns = 0;
    this.failedCommands = 0;
    this.failedTests = 0;
    this.noProgressTurns = 0;
    this.decisions = [];
    this.pending = new Map();
  }
  compact() { this.cache.clear(); }
  observe({failedCommand = false, failedTest = false, madeProgress = false} = {}) {
    this.failedCommands = failedCommand ? this.failedCommands + 1 : this.failedCommands;
    this.failedTests = failedTest ? this.failedTests + 1 : this.failedTests;
    this.noProgressTurns = madeProgress ? 0 : this.noProgressTurns + 1;
    this.cleanTurns = !failedCommand && !failedTest && madeProgress ? this.cleanTurns + 1 : 0;
    if (this.cleanTurns >= this.policy.stepDownAfterCleanTurns) {
      this.failedCommands = 0;
      this.failedTests = 0;
    }
  }
  decide(input) {
    const {paths, prefixTokens, newInputTokens, outputTokens} = input;
    const now = this.now();
    const pressured = this.failedCommands >= this.policy.stepUp.failedCommands || this.failedTests >= this.policy.stepUp.failedTests || this.noProgressTurns >= this.policy.stepUp.noProgressTurns;
    const advice = this.engine({failedCommands: this.failedCommands, failedTests: this.failedTests, noProgressTurns: this.noProgressTurns, cleanTurns: this.cleanTurns, pressured});
    const scope = sensitiveScope(paths, this.policy.sensitivePaths);
    const floor = scope === 'ordinary' ? 1 : scope === 'sensitive' ? this.policy.sensitiveTier : this.policy.unknownScopeTier;
    let candidate = this.current;
    let rule = 'low_confidence_or_disallowed';
    if (this.policy.allowedModels.includes(advice.model) && Number.isFinite(advice.confidence) && advice.confidence >= this.policy.minimumConfidence && advice.confidence <= 1) {
      candidate = advice.model; rule = 'engine_advice';
    }
    const requiredTier = pressured ? Math.max(floor, 2) : floor;
    if (this.models[candidate].tier < requiredTier) {
      candidate = this.policy.allowedModels.find(k => this.models[k].tier >= requiredTier);
      if (!candidate) throw Error('No model meets required floor');
      rule = pressured ? 'step_up' : 'scope_floor';
    }
    if (this.models[candidate].tier < this.models[this.current].tier && this.cleanTurns < this.policy.stepDownAfterCleanTurns) {
      candidate = this.current; rule = 'step_down_cooldown';
    }
    if (!this.enabled) { candidate = this.policy.pinnedModel; rule = 'routing_off'; }
    const cacheAssumptions={};
    const quote = key => {
      const hit = this.cache.get(key);
      // Fixed conservative lifetime, scoped to exact model. Reads refresh only after confirmed hits.
      const ageMs=hit?now-hit.at:null,ttlMs=this.models[key].cacheTtlMs;
      const warmTokens = hit && ageMs>=0 && ageMs<ttlMs ? hit.tokens : 0;
      cacheAssumptions[key]={lastObservedAt:hit?.at??null,ageMs,ttlMs,warmTokens};
      return estimate(this.models[key], {prefixTokens, newInputTokens, outputTokens, warmTokens});
    };
    const stay = quote(this.current);
    const proposed = quote(candidate);
    if (candidate !== this.current && this.models[candidate].tier <= this.models[this.current].tier && stay.usd - proposed.usd < this.policy.minimumSwitchSavingsUsd) {
      candidate = this.current; rule = 'switch_not_economic';
    }
    const selected = quote(candidate);
    const blocked = this.spentUsd + selected.usd > this.policy.budgetUsd;
    let effort = this.models[candidate].efforts.includes(advice.effort) ? advice.effort : this.models[candidate].efforts[0];
    if ((scope !== 'ordinary' || pressured) && this.models[candidate].efforts.includes('high')) effort = 'high';
    const decision = {id: this.decisions.length + 1, policyVersion: this.policy.version, at: now, input: structuredClone(input), signals: {failedCommands: this.failedCommands, failedTests: this.failedTests, noProgressTurns: this.noProgressTurns, cleanTurns: this.cleanTurns}, advice, scope, previous: this.current, model: candidate, effort, rule: blocked ? 'budget_stop' : rule, blocked, stay, proposed, selected, cacheAssumptions, latencyTargetMs: this.policy.latencyTargetMs, actual: null, outcome: 'pending'};
    this.decisions.push(decision);
    if (!blocked) this.pending.set(decision.id, decision);
    return decision;
  }
  applied(id) {
    const d = this.pending.get(id);
    if (!d) throw Error('No pending decision');
    this.current = d.model;
  }
  complete(id, usage, outcome) {
    const d = this.pending.get(id);
    if (!d) throw Error('Missing or already completed decision');
    const usd = actualCost(this.models[d.model], usage);
    this.spentUsd += usd;
    d.actual = {...usage, usd}; d.outcome = outcome;
    // An estimate never proves a warm cache. Only observed cache read/write tokens do.
    if (usage.cacheReadTokens + usage.cacheWriteTokens > 0) this.cache.set(d.model, {at: this.now(), tokens: usage.cacheReadTokens + usage.cacheWriteTokens});
    else this.cache.delete(d.model);
    this.pending.delete(id);
    return d;
  }
}
