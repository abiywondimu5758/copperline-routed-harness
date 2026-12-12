# Design

Copperline is a Pi extension with a separately versioned policy and two deterministic advice engines, signals and conservative. The policy enforces allowed models, scope tier floors, budget and no-switch constraints before advice can change the next model. Task text cannot authorize sensitive scope. The signals engine uses command/test failures and progress for escalation and later step-down. Conservative provides the interchangeable non-LLM baseline.

Each decision records engine inputs, policy outcome, stay and switch next-call estimates, cache assumptions, selected model and eventual raw usage. Quotes are estimates, not invoices. Unknown usage remains unknown and can halt further execution. Policy 0.1.1 enforces latency through a Pi watchdog and a shared local HTTP abort deadline; expiry halts further dispatch without lowering a floor or replaying unknown work. Compaction resets cache assumptions. `/route` explains the decision; `/route off` pins A for parent and child execution.

The final release leaves Pi parent prompt, messages and compaction unchanged by default. Experimental context projection, coding guidance and verification continuations are rejected at extension load when enabled. Earlier post-development measurements used experimental transformations. Their scores are not evidence for this release adjustment. The release changes are covered by offline checks only.

Fresh-context subtasks require a written spec, explicit supplied context and allowed paths. A serial child process works on a snapshot and returns a proposal. Parent hashes prevent stale application; application does not imply acceptance. This is cooperative scope control, not a separate child OS sandbox. The outer Harbor container is the isolation boundary.

The Ollama gateway uses local models only, serializes work, unloads the resident model and verifies empty residency before a different model loads. It records native counts plus a request journal and final accounting seal. It cannot exclude another server user's workloads. Published reference prices are separate from actual zero local API spend.

Harbor uses pinned upstream Pi with the Copperline adapter inside the task container. The adapter loads the extension before the runtime task and preserves raw verifier results. Original, repeated-development and partial evidence are kept distinct. Model parser failures, incomplete accounting and weak benchmark performance remain limitations, not successes.

Extended architecture, lifecycle and context discussion: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/CONTEXT-AND-SUBTASKS.md](docs/CONTEXT-AND-SUBTASKS.md) and [docs/SWITCH-ECONOMICS.md](docs/SWITCH-ECONOMICS.md). This concise document remains within the brief's two-page intent.

## Switch losses and next-call timing evidence

Parent Pi history remains unchanged by default, but provider-specific hidden thinking, cached prefix state and tool-call representations are not guaranteed portable across model changes. Copperline does not translate hidden reasoning. A fresh child instead gets the explicit written spec, supplied context, existing Pi system/tool context and scoped snapshot, without the parent transcript. Missing parent background must be supplied deliberately. Compaction clears model-specific router cache assumptions.

At turn_start, extension.js resolves and awaits pi.setModel before it records decision_preflight and allows the request. tests/extension.test.js checks registry selection at that boundary. The controlled adaptive journal at reports/local-adaptive-smoke-20261211T125341Z/results/run/decisions.jsonl records selected/effective models and request IDs; its paired runtime/parent.jsonl and residency.jsonl show the request sequence and unload/load sequence. Its summary reports transitions at decisions 4, 6 and 9. These are historical controlled-runtime evidence, not original benchmark handoffs or measurements of the final context-default adjustment.

Parent-tool preservation correction: [PARENT-TOOLS-FIX.md](PARENT-TOOLS-FIX.md). The final extension removes parent setActiveTools calls and rejects activeTools overrides before registration. Historical parameter files and results are preserved; their parent tool-list changes are not relabeled as compliant new runs. Child scope restrictions remain child-only.

Final implementation clarification: production extension.js physically removes the historical system-prompt/context-projection/settle-continuation implementations, in addition to rejecting their legacy flags. Parent context hooks return no replacement. Historical development helpers and artifacts are retained separately for provenance. Current prediction reporting contains only the observed P2 partial score, with P1/P3 explicitly unresolved and no hypothetical full-score result.
