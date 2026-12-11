# Copperline routed harness — executor and Harbor integration checkpoint

This is a zero-spend implementation checkpoint for the Saturday Routed Harness final. It is **not a completed held-out evaluation**. Real Pi1.8.0 runs inside containers against a scripted loopback provider. Harbor0.28.0 runs the authored integration fixture through a subclass of its actual Pi adapter. No held-out task has been started and no provider inference has been purchased.

## Reproduce

Node24.11.1 and Docker Desktop are required. Pi must never be run on the host with personal credentials.

1. Build the pinned Pi runtime: `docker build -f Dockerfile.pi -t copperline-pi:1.8.0 .`
2. Install this package into Pi **inside an isolated container**: `sh /copperline/scripts/install-plugin.sh` (repository mounted at `/copperline`; persistent container-private PI_CODING_AGENT_DIR required).
3. Unit tests: `npm test`.
4. Actual parent/child test: `npm run test:subtask-container`.
5. Create Python3.13.18 virtual environment `.venv`; install `requirements-harbor.lock` with its pip. This pins Harbor0.28.0 and the tested dependency versions.
6. Build the fixture image: `docker build -t copperline-harbor-smoke:1.8.0 harbor/smoke-task/environment`.
7. Run the actual Harbor integration fixture: `npm run smoke:harbor`.

The Harbor command refuses a different Harbor version, checks verifier reward and errored trials, checks the extension-loaded and child-apply records, reconciles parent+child usage, and writes `reports/harbor-integration-verification.json`. A process exit0 alone is not sufficient.

**No official held-out evaluation command is enabled.** Local non-heldout Ollama development is available through `scripts/ollama-local-runtime.mjs`; see `local-testing/README.md`. The Harbor subclass remains fixture-only. It does not accept paid providers, substitute local tasks into RESULTS.md, or pretend to run A/B/Best on SWE-rebench. The shared list, local pool, prediction commit and general local adapter are prepared. Coordinator eligibility approval, explicit authorization and official task environment compatibility remain prerequisites.

## Implementation

- `src/router.js`: two deterministic engines, post-advice policy floors, step-up/down signals, model-scoped cache state and next-call quotes. Signal thresholds now follow policy rather than hidden earlier cutoffs.
- `src/extension.js`: actual Pi hooks, raw receipt attribution, JSONL decisions, `/route`, inherited pinned mode, task receipt including child usage, and two registered subtask tools.
- `src/subtask-spec.js`: objective, trusted child scope, context, acceptance criteria, budget and deadline contract.
- `src/subtask-executor.js`: selects an initial child model from the engine and policy floor; prices fresh context, reserves a bounded estimate, copies scoped files, starts a new Pi process/config/session with only a written spec, and returns a proposal. Execution is serialized and process groups are killed on deadline. Repeated IDs and pre-cancelled launches are refused.
- `src/child-guard.js` and `src/scope.js`: child read/edit/write confinement, symlink rejection, proposal hashes, and parent conflict checks before applying. Bash and other tools are unavailable to the child. The parent must explicitly call `copperline_apply_subtask` to apply a recorded proposal. Acceptance tests remain separate.
- `src/safeguards.mjs`: raw usage validation, account-wide fixed-window admission, auth/permission/quota/availability classification, retained work and explicit correction/retry boundaries.
- `src/fixture-connection.js`: only loopback HTTP, literal dummy credentials and explicit zero paid model prices. Pi itself remains restricted to a loopback gateway; `src/ollama-connection.js` additionally permits the exact zero-cost local model pool.
- `copperline_harbor/adapter.py`: fixture preparation and receipt environment around upstream `harbor.agents.installed.pi.Pi.run`; inherited Pi session/ATIF handling is retained. This is a custom subclass, not an unchanged upstream integration.

## Evidence and limits

`reports/subtask-e2e.json` records actual Pi parent/child behavior, scope rejection, context-marker isolation, timeout, cancellation and pinned-child tests. `reports/harbor-integration-verification.json` identifies the successful Harbor job and source hashes. That job's raw verifier output, Pi sessions/trajectory, provider calls, network check, gateway journal and extension JSONL remain in `reports/harbor-smoke/`.

The provider scripts tool calls and token counts. This demonstrates integration, not LLM reasoning quality, real cache reuse, production pricing or SWE-rebench pass rate. Unit tests are not Harbor tasks. Fixtures and failed setup attempts remain outside future held-out `runs/` and `RESULTS.md`.

Harbor's dynamic network policy was unavailable on this Docker Desktop kernel. The smoke task enforces static `network_mode: none` through Compose instead and refuses to start Pi unless active addresses are internal and the IPv4 route table is empty. The generic Harbor task network policy is left unset; this is not a claim that Harbor's dynamic firewall passed.

## Provenance

The Copperline router, wrapper, executor, guard, tests and fixture adapter are project-authored with coding-agent assistance. No external router was forked. The fresh-process approach was informed by Pi's installed subagent extension example; context assembly and change application here are our own. Runtime APIs come from the pinned Pi package. Harbor is a separately installed dependency; the custom adapter subclasses its Pi integration. Its wheel and adapter source were inspected before installation. Exact package/image hashes are in `reports/platform-pins.json`.

See POLICY.md, DESIGN.md and KNOWN_GAPS.md. Keep the completed interim files separate; this repository checkpoint does not modify the 100/100 interim submission.

## Ollama local transport

`src/ollama-gateway.mjs` verifies downloaded models at the configured private server, translates native Ollama requests/replies, serializes parent and child calls and journals native token receipts. `reports/ollama-pi-e2e.json` proves real Pi integration against a scripted native service. No server inference or official held-out evaluation has run. Endpoint setup and limitations: `local-testing/README.md`.

## Real local smoke, completed 2026-12-11

Both Qwen3.8 27B and GPT-OSS 20B passed the same authored development task through Copperline, one model at a time with explicit unload between them. Actual parent tools, fresh child edits, proposal application, pinned routing and usage receipts passed, as did five independent code checks per model. See `reports/OLLAMA-DEVELOPMENT-SMOKE.md` and its raw evidence. No official held-out evaluation or paid API calls ran. Adaptive cross-model switching was deliberately not exercised live.

## Adaptive local routing, completed 2026-12-11

A separate real controlled fault-injection test passed Qwen -> GPT-OSS -> Qwen -> GPT-OSS with live clean-progress/failure signals. The gateway unloaded and verified empty residency before each model change and released the last model at completion. Ten inference calls, no inference errors, complete receipts and five independent file checks passed. Loading was about 53s of the 101s run, so this is functional evidence, not a latency/savings win. See `reports/OLLAMA-ADAPTIVE-ROUTING-SMOKE.md`. No official held-out evaluation ran.

## Pre-run predictions and A/B/Best runner

Predictions are committed before any official attempt, with exact definitions in PREDICTIONS.md and evaluation/predictions.json. See RUNNER.md for the read-only plan, pinned baseline/engine configuration, general Harbor Pi subclass, offline three-configuration fixture, execution gates, immutable task hashes, sequential residency and result derivation. The fixture passed all three modes; actual held-out environments remain untested. Coordinator approval and explicit execution authorization are still required. Private connection settings are external to this repository; PRIVACY.md describes redacted evidence and the pre-commit/package audit.
