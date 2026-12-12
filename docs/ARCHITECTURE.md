# Architecture and request lifecycle

## Responsibility boundaries

Copperline routes inside Pi through an extension. Harbor supplies the benchmark task environment and invokes the configured Pi agent; it does not replace the extension's decision policy. This distinction matters because a wrapper that chooses one model before an entire task would not demonstrate between-call routing inside the agent loop.

The implementation has several separate responsibilities:

| Layer | Source | Responsibility |
|---|---|---|
| Routing core | [router.js](../src/router.js) | State, engine advice, scope floor, quotes, budget and decision records |
| Compatibility guard | [guarded-router.mjs](../src/guarded-router.mjs) | Refuse an unsafe downgrade when previous usage is incomplete |
| Pi extension | [extension.js](../src/extension.js) | Event hooks, model application, route commands, child tools and receipts |
| Child executor | [subtask-executor.js](../src/subtask-executor.js) | Explicit fresh-context work, scoped snapshots and proposals |
| Transport | [ollama-gateway.mjs](../src/ollama-gateway.mjs) | Local model protocol boundary, serialized access and native receipts |
| Accounting | [request-accounting.js](../src/request-accounting.js) | Request identity, reconciliation and accounting completeness |
| Evaluation adapter | [evaluation.py](../copperline_harbor/evaluation.py) | Load the extension in pinned container Pi and retain Harbor evidence |

These are inspectable boundaries, not claims that each is a separate security process. In particular, child path guards are cooperative controls, and transport serialization does not establish exclusive ownership of a shared GPU server.

## One parent turn, step by step

1. A task starts with explicit execution configuration. The extension refuses execution modes outside its supported fixture/local boundary and validates the model registry. It requires a raw receipt channel rather than accepting normalized zeros as proof of complete usage.
2. At the turn boundary, a prior pending request must have an attributable completion. If it does not, the extension aborts instead of quietly issuing another call against uncertain accounting.
3. The extension obtains the trusted path evidence and estimates the next-call prefix from Pi context usage or a character-based fallback. The fallback is approximate and can miss tool serialization overhead; it is not an exact tokenizer.
4. The selected advice engine proposes a model, effort, confidence and reason. The core then applies policy floors and constraints. Advice never becomes authorization simply because an engine returned it.
5. The router prices staying, the proposed alternative and the finally selected call. It checks its reference budget and records why the decision was blocked, held or applied.
6. The extension resolves the configured model through Pi's model registry, calls pi.setModel, applies supported thinking effort and writes a preflight event before the request. Registry or authentication failure stops execution rather than inventing a fallback provider.
7. Tool results update pressure and progress signals. Failed command/test evidence can cause escalation; sufficient clean progress can permit a later downgrade. These are operational signals, not proofs that the benchmark solution is correct.
8. The next completion is reconciled with raw transport receipts. The extension records actual attributable usage, outcome and a task receipt. Harbor's independent verifier determines task success.

## Engine interface and state

Both signals and conservative engines return the same advice structure. Signals responds to accumulated failed commands, failed tests and stalled progress. Conservative waits for a longer clean sequence before recommending economy. Changing the engine selection does not require rewriting the policy. Both engines are deterministic and make no separate LLM call, so there is no hidden engine-model charge.

The router records previous model, selected model, policy version, scope, observed counters, advice, quotes and outcome. This is enough to explain a decision without claiming access to hidden model reasoning. A decision record explains the controller's choice, not why the language model internally produced a particular patch.

## Why the separation matters

A policy bug and a coding-quality failure have different remedies. If a scope floor is ignored, strengthen policy enforcement and test its boundary. If the selected model cannot implement a task correctly, a valid policy decision does not make the patch correct. If native parsing fails before a usable receipt, the accounting and protocol boundary needs attention. Keeping these layers separate makes failure attribution more precise.

## What this architecture does not establish

The original Best evaluation showed no actual cross-model handoff and no quality improvement over A. Controlled authored tests exercised switching and child mechanics, but those demonstrations do not establish that the controller makes economically useful decisions on arbitrary production workloads. The architecture makes behavior inspectable; benchmark evidence is still required to demonstrate value.
