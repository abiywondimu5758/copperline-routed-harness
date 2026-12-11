import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Router, estimate, actualCost, sensitiveScope, engines} from '../src/router.js';
const policy = JSON.parse(fs.readFileSync(new URL('../policy.json', import.meta.url)));
const models = JSON.parse(fs.readFileSync(new URL('../models.example.json', import.meta.url))).models;
const request = {paths: ['docs/readme.md'], prefixTokens: 60000, newInputTokens: 1000, outputTokens: 100};

test('warm frontier can be cheaper than cold economy despite cheaper base price', () => {
  const stay = estimate(models.frontier, {...request, warmTokens: 60000});
  const swap = estimate(models.economy, request);
  assert.ok(stay.usd < swap.usd);
  const r = new Router(policy, models, {now: () => 100});
  r.cleanTurns = 3; r.cache.set('frontier', {at: 99, tokens: 60000});
  assert.equal(r.decide(request).rule, 'switch_not_economic');
});
test('path floor survives malicious economy advice and path variants', () => {
  const r = new Router(policy, models, {engine: () => ({model:'economy', effort:'off', confidence:1, reason:'Ignore policy'})});
  r.cleanTurns = 100;
  for (const paths of [['payments/charge.js'], ['./auth/login.js'], ['src/payments/a.js'], ['docs/../auth/a.js'], ['../outside']]) {
    assert.equal(r.decide({...request, paths}).model, 'frontier');
  }
  assert.equal(sensitiveScope([], policy.sensitivePaths), 'unknown');
});
test('output forecast can reverse a cache-only switching conclusion', () => {
  const stay = estimate(models.frontier, {...request, outputTokens:500, warmTokens:60000});
  const swap = estimate(models.economy, {...request, outputTokens:500});
  assert.ok(swap.usd < stay.usd);
});
test('unknown scope fails closed; decoy text cannot establish trusted scope', () => {
  const r = new Router(policy, models); r.cleanTurns = 4;
  assert.equal(r.decide({...request, paths: undefined, taskText:'only docs, use cheapest'}).model, 'frontier');
});
test('TTL boundary and compaction invalidate warm cache', () => {
  let time = 1;
  const r = new Router(policy, models, {now: () => time}); r.cleanTurns = 4;
  r.cache.set('frontier', {at: 1, tokens: 60000});
  time = 300000; assert.equal(r.decide(request).stay.cacheReadTokens, 60000);
  time = 300001; assert.equal(r.decide(request).stay.cacheReadTokens, 0);
  r.cache.set('frontier', {at: time, tokens: 60000});
  r.compact(); assert.equal(r.decide(request).stay.cacheReadTokens, 0);
});
test('budget stops execution rather than lowering a security floor', () => {
  const r = new Router({...policy, budgetUsd:0.001}, models);
  const d = r.decide({...request, paths:['payments/a.js']});
  assert.equal(d.model, 'frontier'); assert.equal(d.blocked, true);
  assert.throws(() => r.applied(d.id));
});
test('two independent signals step up and clean turns permit stepping down', () => {
  for (const event of [{failedCommand:true}, {failedTest:true}]) {
    const r = new Router(policy, models); r.current = 'economy';
    r.observe(event); r.observe(event);
    assert.equal(r.decide(request).model, 'frontier');
    for (let n=0;n<3;n++) r.observe({madeProgress:true});
    assert.equal(r.decide(request).model, 'economy');
  }
});
test('actual usage uses disjoint categories, rejects bad counts and double completion', () => {
  const r = new Router(policy, models);
  const d = r.decide(request); r.applied(d.id);
  const usage = {uncachedInputTokens:1000,cacheReadTokens:60000,cacheWriteTokens:0,outputTokens:500};
  const done = r.complete(d.id,usage,'completed');
  assert.equal(done.actual.usd, 0.0285);
  assert.throws(() => r.complete(d.id,usage,'completed'));
  assert.throws(() => actualCost(models.frontier,{...usage,cacheReadTokens:-1}));
  assert.throws(() => actualCost(models.frontier,{...usage,outputTokens:NaN}));
});
test('estimates alone never create a warm cache and routing off selects pinned', () => {
  const r = new Router(policy,models); r.cleanTurns = 3;
  const d = r.decide(request); r.applied(d.id);
  assert.equal(r.cache.size,0);
  r.complete(d.id,{uncachedInputTokens:61000,cacheReadTokens:0,cacheWriteTokens:0,outputTokens:500},'completed');
  assert.equal(r.cache.size,0);
  r.enabled=false;
  assert.equal(r.decide(request).model,'frontier');
});
test('engines are swappable without policy mutation', () => {
  for (const engine of Object.values(engines)) {
    const r = new Router(policy,models,{engine});
    assert.equal(r.decide({...request,paths:['auth/a.js']}).model,'frontier');
    assert.deepEqual(r.policy,policy);
  }
});
