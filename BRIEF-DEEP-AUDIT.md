# Full-brief deep audit

This audit uses the complete user-supplied brief, preserved verbatim in audit/final-brief-source.txt with a line-indexed register in audit/brief-line-index.json. Each nonempty input line is retained with its section and assessment class. A traceability entry is not a claim of compliance. External references and historical interim instructions are not silently treated as new operational authorization.

## Conclusion before detail

The code is a working, inspectable routing prototype with substantial controlled integration evidence. It does not yet meet every empirical objective in the brief. No amount of documentation can honestly turn incomplete provider receipts into complete measurements, exposed-task repeats into unseen tasks, or zero-dollar local quotes into paid-price savings. This audit fixes code defects and discloses remaining requirements before any resubmission.

## Functional requirements

### R1 Policy/engine separation

Assessment: IMPLEMENTED; limitation.

Code/evidence: src/router.js; src/guarded-router.mjs; policy.json; POLICY.md.

Allowed models/confidence, trusted tier floors, step-up/down, monetary hold and budget stop have code. Policy 0.1.1 enforces latency as an abort-and-halt deadline in the parent adapter and local HTTP transport. This is tested stopping behavior, not a guaranteed completion SLA; see LATENCY-ENFORCEMENT.md.

### R2 Two swappable engines

Assessment: IMPLEMENTED.

Code/evidence: src/router.js engines; tests/router.test.js.

signals and conservative use identical advice fields; neither calls an LLM. No Jev execution is claimed. Engine selection is separate from policy.

### R3 Price before switch and compare reported usage

Assessment: PARTIAL.

Code/evidence: src/router.js estimate/actualCost; ECONOMICS-VALIDATION.md.

Cold/warm/TTL arithmetic and observed-count repricing are reproducible. Local API prices are zero. Historical native usage is incomplete for many original tasks; illustrative repricing is not priced provider execution.

### R4 Session and fresh-spec subtask routing

Assessment: IMPLEMENTED in controlled tests; benchmark evidence partial.

Code/evidence: src/extension.js; src/subtask-executor.js; src/subtask-spec.js.

Parent uses Pi context; child receives explicit spec/context plus scoped snapshot and Pi system/tool context, not parent transcript. Original Best did not delegate, so no original quality benefit is established.

### R5 Context integrity

Assessment: HARDENED; empirical limit.

Code/evidence: src/extension.js; tests/extension.test.js; DESIGN.md.

Final extension now rejects historical context-rewrite flags at startup. Compaction clears cache. Pi thinking-block loss/provider formatting risks are explicit, but no original cross-model trajectory proves their real-task consequences.

### R6 Multiple session signals and step-down

Assessment: IMPLEMENTED.

Code/evidence: src/router.js observe/decide; tests/policy-thresholds.test.js.

Command/test failure and no-progress counters feed pressure. Three clean progress turns permit downgrade; conservative advice requires five. Signals are heuristics, not acceptance proof.

### R7 Visibility, receipt and off switch

Assessment: IMPLEMENTED; measured fields partial.

Code/evidence: src/extension.js report and route command.

Plain explanation, pinned mode and child propagation exist. Model-mix/cost/counterfactual labels exist. Cache ratio remains unknown when compatible counts are absent, and agent-loop-ended is not a verifier pass.

### R8 One JSONL decision with outcome

Assessment: PARTIAL; explicit evidence join supplied.

Code/evidence: src/extension.js; audit/original-best-decisions-with-outcome.jsonl.

Original decisions include inputs/advice/rule/quotes/usage and loop outcome. Harbor verifier task outcome is separate. Supplementary join adds authoritative task result and trace provenance without editing the original JSONL.

### R9 Pinned platform and next-call timing

Assessment: IMPLEMENTED in fixtures; attribution bounded.

Code/evidence: Dockerfile.pi; requirements-harbor.lock; reports/harbor-ab-best-fixture.json; DESIGN.md.

Pi 1.8.0, Harbor 0.28.0, evaluation adapter named. Runtime fixtures show extension load and chosen model sequence. Historical fixture source hashes must not be confused with new source. New offline fixtures validate current integration, not real-model quality.

## Every final deliverable

### D1: README.md

IMPLEMENTED. Install/run commands, pins, adapter, contribution/upstream boundaries. Private connection setup is external; no new paid credentials are provided.

### D2: POLICY.md + policy.json

IMPLEMENTED with empirical limitations. POLICY-ENFORCEMENT.md maps every clause. Policy 0.1.1 enforces a latency stop deadline, not a guaranteed completion SLA.

### D3: DESIGN.md

IMPLEMENTED documentation; trace limits. Concise document plus linked detailed explanations. Switch losses and actual next-call evidence paths now in the short file.

### D4: HELDOUT.md

PRESERVED; status conflict disclosed. Exact pre-run bytes and five IDs retained. EVALUATION-STATUS.md explicitly reconciles stale no-run wording.

### D5: runs/

PARTIAL MEASUREMENTS. All 15 original outcomes retained; provider-token completeness only 2/5 per configuration. Missing usage cannot be manufactured.

### D6: traces/

PARTIAL MEASUREMENTS. Original Best traces and receipts retained. Supplemental verifier-outcome joins do not change original trace records.

### D7: RESULTS.md

FIGURES REPORTED OR UNKNOWN. Five exact IDs, all A/B/Best, aggregate and per-task figures, category fees, paired timing comparison. Whole-cohort cache rates unknown.

### D8: PREDICTIONS.md

PRESERVED. Genuine pre-run commit and byte-identical probabilities. Outcomes separate; no post-run backdating.

### D9: FAILURES.md

PARTIAL OUTCOME RESOLUTION. P2 positive, P1/P3 unresolved under original definitions. Partial Brier 0.7225 with 1/3 coverage; no full score claimed.

### D10: CLAIMS.md + KNOWN_GAPS.md

REVISED; confidence bounded. Every newly identified gap below is disclosed. No guarantee of 80 or complete compliance.

### D11: MEMO.md

IMPLEMENTED. Recommendation first, conservative operating advice, measured weak outcomes, cost boundary, route visibility and off command.

## Evaluation obligations and newly identified gaps

### A default-effort baseline is not proved

The brief specifies A at the strongest model’s default effort. evaluation/configurations.json explicitly pins A to high, and Qwen maps that to binary think:true. We have not established that this equals Pi/provider default behavior for the requested baseline. This is a baseline-conformance gap, not a number to relabel. Correct validation would require documented pinned-version default semantics and, if different, a newly labeled evaluation. The stronger-model label is a selected-pool hypothesis rather than empirically proved universal superiority.

### Calibration task type

Development used authored offline/local exercises. Those are good causal tests, but are not the additional SWE-rebench tuning tasks described in the brief. No independent SWE-rebench calibration cohort is presented. The original five were later reused in labeled post-development rounds, which remain exposed-task repeats.

### Two providers and price spread

Actual inference used one local Ollama service and two model authors. A coordinator exception is user-reported, not independently captured. Published reference-rate spread is not actual paid spread and the rate artifact is historical, not a refreshed price sheet. The literal two-provider paid experiment has not been run. Spending remains zero.

### Measurement completeness

The original matrix has 15 task outcomes but only six complete accounting trials. Real paid cost is zero by deployment; complete token totals and whole-cohort cache-hit ratios are unavailable. Generated aggregates identify known-subset denominators and do not substitute them for the missing whole cohort.

### Predictions

P2 usage-contract loss occurred. P1/P3 require evidence not established across the frozen window. Their unknowns are not safe negatives. Only the observed partial Brier is reported; hypothetical full-score bounds have been removed from the current outcome ledger. The low-score target in the rubric is not demonstrated.

## Questions beyond the base requirements

### Effort versus model switching

Qwen maps several Pi effort labels into a binary native thinking flag; GPT-OSS uses supported native effort labels. No controlled evidence establishes cache preservation when effort changes in this deployment. Do not claim an effort-only strategy is cheaper without those logs. Effort-first routing is a future candidate, not an implemented optimum.

### What an attacker can still gain

Trusted path floors prevent task text from authorizing a downgrade. They do not make the task harmless: an attacker can still induce repeated failed tools, stalls or excessive allowed work, causing a higher tier, longer execution or denial of useful progress. Local request/time caps bound parts of this behavior. Task instructions and cooperative scope checks are not a complete hostile-code security model.

### Cache identity versus token length

Router cache state is model-scoped and TTL-bound but does not hash the exact serialized prefix or prove provider cache-key equivalence. A changed prefix with a similar length can invalidate a warm-cache forecast. Therefore quotes are a simplified model and native receipt validation is necessary. This is a newly explicit limit.

### Delivery-loop weakest term

In Specify/Constrain/Generate/Verify/Record/Learn, intent and many controller guardrails are explicit. Verification/evidence are weakest for general task quality and complete accounting. The multiplicative confidence framing is a reason to avoid claiming production readiness, not a numerical confidence score computed here.

### Agent-owned discovery with evidence

The audit found complete-labeled native receipts could omit counts and be summed as zero. JavaScript reconciliation and Python measurement now require valid nonnegative safe-integer input/output/cache counts with cached <= total. Regression tests show malformed complete labels remain unknown. The final extension also rejects historical parent-context transformation flags rather than permitting an optional brief violation. Neither fix rewrites original outcomes.

## Gates, caps and interview

Every figure still needs retained evidence. The original exact task list and predictions remain immutable. Missing original usage is explicitly a gap, not marked repaired by tests. The actual portal displayed six rows with merged prediction/claim scoring; the pasted brief has eight rows. Both are preserved and distinguished; this audit does not invent a single authoritative weight set beyond the supplied records.

The earlier interview had time overruns and a policy answer attached to the child-context question. Future preparation should use a short direct answer within the platform timer and cite only the actual decision. Tutor review of the capture mismatch is separate from improving code. No new interview or resubmission is started.

## What needs new evidence before an unqualified compliance claim

1. Confirm or correct the default-effort A baseline with pinned-version evidence.
2. Obtain complete native receipts on an independently labeled evaluation, preserving old cohorts.
3. Evaluate on genuinely independent tasks to support generalization.
4. Complete prediction event outcomes only with sufficient frozen-window evidence.
5. Record representative real switch/effort/compaction behavior with exact request attribution.
6. Use any real-priced comparison only under explicit budget authorization; illustrative repricing must remain labeled.

## Audit boundaries

This is a source/requirements and retained-artifact audit, not a penetration test, proof of every upstream Pi behavior, or revalidation of every paper/vendor page in the reference list. Focused code review covered the router, extension, guard, gateway, child/spec/scope, request accounting, runtime and Harbor adapter/measurement path. The line-index register covers the supplied brief text; it does not pretend every external factual citation has been verified. Prior evidence is preserved. No guaranteed grade or absence of future grader comments is claimed.

## Install-command persistence correction

The README install command now mounts a dedicated named Pi-agent volume. The earlier one-shot container otherwise discarded its installed package registration at exit. Manual subsequent containers need the same volume and /project mount. Harbor independently loads the extension through its isolated settings. This documentation correction was statically checked; the named-volume manual install was not separately executed during this audit.

## Follow-up: pinned default-effort source check

A network-disabled source inspection found Pi 1.8.0 defaults.js sets DEFAULT_THINKING_LEVEL to medium and sdk.js uses that fallback when no setting overrides it. Recorded A explicitly uses high, so the declared label is not the Pi fallback. However, an offline equality assertion shows this local Qwen gateway encodes medium and high as identical native requests with think:true for identical messages/options. Evidence: audit/default-effort-source-check.json. This narrows the baseline concern to declared/configuration conformance and upstream setting assumptions; it is not evidence of a newly run default-effort benchmark or proof of identical stochastic outcomes.
