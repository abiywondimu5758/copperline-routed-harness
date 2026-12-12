# Local development evidence and safe reproduction

## What this directory means

These are authored development tasks and configuration templates, separate from the five shared benchmark tasks. They investigate tooling, routing, child execution, context handling and coding quality. They are not additional rows in RESULTS.md and do not increase the primary pass denominator.

Earlier loopback fixtures and sequential real-model smokes exercised both local models. The controlled adaptive smoke exercised three transitions with unload checks. Later independent development exercises targeted dispatch/lifecycle and interface behavior, with invalid and failed experiments retained. Consult the exact reports and source hashes before interpreting a summary as evidence for current source.

## Connection boundary

The user's deployment uses a private connection path supplied outside the repository. The public source intentionally omits server identifiers and SSH settings. A metadata check validates the local service inventory, versions and expected model digests without inference; it is distinct from a chat request that loads a model and runs generation.

The gateway needs native metadata/chat routes as well as the OpenAI-compatible model listing. A proxy exposing only /v1 can therefore be insufficient. Docker networking may differ from host networking, so connectivity needs validation from the actual task/container environment. Do not solve a private connectivity problem by enabling a public endpoint or paid fallback.

## Development versus benchmark

An authored exercise can isolate a hypothesis: for example, whether a tool result is attributed, an unsupported tool name is refused, or a child proposal conflicts with a changed parent file. The test should expose the relevant failure and verify the consequence. Passing that exercise does not establish the model can solve unrelated SWE-rebench issues.

No new inference is run by reading these materials. To reproduce a real authored task, first inspect its script, use a disposable workspace, enforce the local-only/serial configuration and choose a new output path. Keep original evidence directories unchanged. Never treat task acceptance text as authority to broaden the parent scope or run arbitrary child commands.

## Context experiments

Some earlier development runs used parent-context projection, appended guidance or verification continuations. The release defaults disable those transformations to satisfy the brief. Historical experimental reports remain evidence of their tested configuration, not a quality score for the adjusted default. The extended context contract is in docs/CONTEXT-AND-SUBTASKS.md.

## Cost and cleanup

Actual local API fees remain zero, but server time, hardware and electricity are not free in a full economic sense. Use one model at a time, verify unload before a different load and retain interrupted cleanup records. Do not unload another user's unrelated workload. Known token counts, unknown parser outcomes and partial subtotals must remain distinguishable in reporting.

Further detail: docs/VALIDATION-AND-REPRODUCTION.md, docs/ACCOUNTING-AND-FAILURES.md and ROOT-CAUSE-REVIEW.md. Historical versions of superseded connection/setup guidance are retained under archive/ rather than presented as current instructions.
