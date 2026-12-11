# Copperline design — integration checkpoint

## Engines and policy

`signals` and `conservative` share the interface `features -> {model, effort, confidence, reason}`. `config.engine` selects an implementation without editing policy rules. Signals receives pressure computed from the policy thresholds; conservative independently requires five clean turns before economy advice. The policy validates the proposal, applies trusted sensitive/unknown path floors, cooldown, economics and budget checks. Task text never supplies a trusted path classification. Hosted candidates are staged separately; local Ollama development uses exact Qwen/GPT-OSS IDs at zero cash rates.

## Two routing levels and context

The parent chooses at Pi's turn boundary. Pi owns its system prompt, tools, history and compaction; Copperline does not edit Pi history; the local transport translates API message formats. Quotes use Pi's reported context usage or a conservative character approximation, with a separate output forecast. This is not exact tokenization or full tool-overhead accounting.

For a child, the dispatcher evaluates engine advice against trusted child paths and quotes an initially cold context. The specification contains objective, context, allowed paths, acceptance criteria, budget and timeout. The child receives that written spec, scoped copied files and Pi's own system/tool context; no parent session history is supplied. It starts in a new process and private configuration directory with no persisted session, no inherited skills/extensions and only read/edit/write tools plus the Copperline routing and guard extensions. It has its own caller ID and raw usage journal. Recursion is disabled. Child decisions and receipts are copied into the parent trace with `routingLevel=subtask`. Child cost and usage are included in the parent receipt.

Changes are proposals. Scope and symlink checks constrain supported tools; snapshot hashes detect parent edits before application. No automatic claim of task acceptance follows from a child's final message. Applying a proposal does not run acceptance tests. The Harbor fixture verifier independently checks the resulting file and integration records. This cooperative tool boundary is not a separate OS sandbox for every child; all Pi processes still require the outer container.

## Switch cost and integrity

The quote splits prefix into model-scoped warm cache reads versus cold cache writes (when eligible), new uncached input and output. Time since observed cache read/write is compared with model TTL. Forecasts never create a warm cache. Observed raw usage must pass the endpoint contract; absent cache data is unknown, not zero. Unknown usage holds a downgrade and visibly invalidates complete accounting. Compaction clears cache assumptions.

A same/lower-tier in-session switch must clear minimum next-call savings; mandatory policy escalation may cost more. A child is a fresh initial assignment rather than a transfer of the parent's warm cache. Its source record states the byte/3 forecast and omitted overhead. `/route off` pins both routing levels. A task estimate gate is not a hard provider billing cap.

Switching does not carry a previous model's thinking blocks intact; Pi's provider/model formatting governs that transition. The plugin leaves Pi's context machinery alone. Actual earlier Pi timing tests support next-call model selection under controlled requests; current source includes a real-Pi parent/child integration and a Harbor-loaded trace. A current runtime thinking-block/compaction experiment still needs completion before a full context-integrity claim.

## Harbor and verification boundaries

Pinned runtime is Pi1.8.0 and Harbor0.28.0. `CopperlineFixturePi` subclasses upstream Pi, uploads the extension, supplies isolated fixture configuration and calls upstream run/session conversion. The task container has static no-network Compose configuration and verified loopback-only addresses/routes. The provider runs inside that same container. Parent/child token accounting is checked against scripted provider records; this proves plumbing, not inference quality or economic benefit. The general local-only A/B/Best adapter now passes an authored three-mode fixture; official task compatibility and held-out evaluation remain untested. See RUNNER.md. Predictions must be committed before that evaluation begins.

## Local inference boundary
An isolated loopback gateway calls the configured private Ollama native API, enforces an exact downloaded-model inventory and per-run limits, maps text/function tools and journals native counts before returning buffered OpenAI SSE. Children inherit only dummy local registry credentials. Missing cache splits stay unknown in reports; local zero-price bookkeeping does not prove hosted price spread or savings. Real-server and official evaluation remain unrun.
