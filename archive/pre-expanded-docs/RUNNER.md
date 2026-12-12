# Harbor A/B/Best runner

## Current state

The runner and Pi subclass are implemented and passed the authored offline A/B/Best integration fixture. No official task has been downloaded, opened or executed by this runner. Real local Ollama tool/subtask/adaptive development tests remain separate evidence. Local eligibility is awaiting the coordinator; execution is disabled by default. Nothing is submitted or published.

## Commands

Use the pinned Python 3.13 environment with Harbor 0.28.0 from requirements-harbor.lock. Pi installation is container-only and pinned to 1.8.0. Install the Copperline Pi package with `sh /copperline/scripts/install-plugin.sh` inside the pinned container.

Read-only plan, no task downloads or inference:

```bash
.venv/bin/python scripts/harbor-matrix.py --plan --configuration all --ids-file HELDOUT.md
```

Authored integration fixture only, with every task container using network_mode:none and scripted native responses; no real inference:

```bash
.venv/bin/python scripts/harbor-matrix.py --fixture
```

Future official execution command, **do not run while awaiting approval**:

```bash
.venv/bin/python scripts/harbor-matrix.py --execute --authorize-heldout --configuration all --ids-file HELDOUT.md --run-id final-v1
```

The future command additionally requires evaluation/eligibility.json to contain the actual coordinator approval and source, unchanged committed predictions and held-out IDs, a clean reviewed source commit, and COPPERLINE_PRIVATE_CONFIG pointing to a mode-0600 connection file outside this repository and outputs. No private endpoint belongs in a command recorded in the repository. The current eligibility file is deliberately not approved.

`--configuration A`, `B` or `Best` selects a batch within the same full matrix. `--resume` with the same run ID can continue not-yet-started pairs under the exact recorded source commit and parameters. It never silently re-runs an already started pair, including an uncertain interrupted first attempt. Such an incomplete attempt requires explicit review and remains incomplete; this is not a retry/best-of-N system.

## Configuration and execution integrity

- A pins Qwen3.8 27B with Pi high effort, which maps to native Qwen think:true. B pins GPT-OSS 20B at low effort. Best enables the named signals engine over the same pool. No harness-level model selection replaces the Pi router.
- Safeguards are derived from versioned policy.json with explicit zero-charge local overrides; both policy/config hashes are recorded. Common bounds are versioned in evaluation/configurations.json: 16K context, 2048 output tokens per reply, 128 calls per task, 30-minute task timeout, one trial at a time, one sample, no automatic retries and zero paid API prices. These limits are not a claim of benchmark-optimal settings. Source/model/policy changes must be committed and predictions revised before any first official run if their conditional configuration changes.
- After all execution gates pass, resolve only the five exact task packages once and save immutable content hashes. Reuse those hashes across A/B/Best. Do not substitute tasks or modify official tests. This resolution/download code has not been invoked on the official IDs.
- The general adapter installs/verifies pinned Pi inside each Harbor task environment, uploads the extension and starts an isolated loopback usage gateway. The upstream Harbor Pi run/session/trajectory conversion is retained. Private connection data is supplied to the gateway process, not a checked-in JobConfig or Pi registry. Children get dummy loopback credentials only. This is not a separate OS secret sandbox against a hostile parent process in the same container.
- Trusted scope is derived from the workspace directory/file inventory, never task prose. Parent scope classification can inspect tracked file paths; child scope evidence is restricted to its allowed paths. Empty/unknown scope conservatively requires the stronger tier. Child snapshots retain the documented size/symlink limits.
- The single coordinator serializes requests and verifies unload before loading a different model. Each trial releases its owned model before another trial starts. It refuses unrelated resident models and never unloads them. It does not reserve the server against other external users.
- Preserve official task environment/network requirements. The runner does not weaken them to work around Docker Desktop's unsupported dynamic egress controls. A task-specific image, platform, dependency installation or network-policy incompatibility can still prevent execution on this host. Only the authored environment has been exercised; this must be checked before making a final readiness claim.

## Outputs and metrics

Each authorized matrix gets runs/RUN_ID/execution.json and an append-only task_started/task_finished/task_error ledger. A task_started record containing the prediction and source commits is flushed before Job.create. Raw Harbor results, original verifier outcomes, parent/child receipts, residency logs and model inventories are retained. Per-task decision traces are copied to traces/RUN_ID. API cost and token accounting are reconciled from raw gateway journals across parent and child, not Harbor's parent-only aggregate.

Per-task metrics include verifier reward, exception type, model mix, uncached/cached/total input and output, cache-hit rate when known, zero-price category costs, median gateway request latency, task/agent wall time, logical switches, physical model handoffs and fresh-context assignments. Full request latency includes inventory verification, unload/load and transport, excluding task tool execution. Unknown values remain null. Cost per passed task is undefined if no task passes.

RESULTS.md is generated only after the exact 15 first-attempt pairs have complete verifier/accounting/cleanup evidence. The table includes pass counts, cost/pass, cache-hit rate, median call latency, median task wall time and logical/physical switches, with a second paid-price category table and per-task JSON. It explicitly lists tasks where Best fails and A passes. Fixture/development tasks never enter RESULTS.md. Incomplete or errored attempts are retained and cannot be replaced by selected successful retries.

## Privacy and provenance

Run `.venv/bin/python scripts/privacy-check.py --scrub` and then its audit before staging or packaging. Redacted evidence hashes are computed after redaction. Measurements are preserved; personal path prefixes and deployment identifiers are replaced. See PRIVACY.md. The package generator performs the same scrub/audit and excludes private configs, credentials, tool environments and Git internals.

Prediction provenance is the genuine local commit referenced by evaluation/heldout-manifest.json. The runner verifies ancestry and byte-identical PREDICTIONS.md, prediction JSON and HELDOUT.md against that commit. It also compares the exact initial ID list. Git author metadata uses a project pseudonym. No Git remote has been configured or pushed.
