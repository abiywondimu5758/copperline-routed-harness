# Sequential local development smoke, 2026-12-11

Both real models passed the same authored development task through actual Copperline/Pi, one model at a time. Qwen was unloaded and Ollama reported no resident models before GPT-OSS started. GPT-OSS was unloaded after its run. No paid API or official held-out tasks were used.

| Model | Result | Run wall time including unload | Calls | Median native request wall | Median Pi turn wall | Median native generation tokens/s | Ollama-reported GPU memory |
|---|---|---:|---|---:|---:|---:|---:|
| qwen3.8:27b | passed | 59.5s | 9 (5 parent + 4 child) | 3.92s | 5.31s | 66.4 | 31.47 GB |
| gpt-oss:20b | passed | 38.1s | 8 (5 parent + 3 child) | 1.73s | 3.10s | 121.9 | 19.15 GB |

Run wall time includes container start, metadata preflight, model load, parent/child work and unload; independent verifier runtime is excluded. Native request wall includes the native HTTP response over SSH; Pi turn timing additionally includes gateway verification and transport overhead. Medians pool parent and child calls. GPU memory is Ollama's reported resident size, not a measurement of whole-server utilization.

## What passed

The task repaired HTTP status classification boundaries and invalid-value handling. The seed demonstrably failed the independent verifier before model execution. After each model's run, five independent checks passed: empty input, all boundary values, invalid values, repeated mixed inputs and frozen-input immutability.

Both parents successfully called read, copperline_subtask, copperline_apply_subtask and read again. The child received a written scope/specification in a fresh workspace, returned a proposal, and the parent applied it through the recorded proposal ID. Native usage receipts were complete and parent/child totals reconciled. Every inference request used the pinned model, enforced by a gateway allowlist as well as parent/child policy. No inference failures occurred.

Qwen used 19,601 cumulative input and 1,074 output tokens; GPT-OSS used 13,738 input and 952 output tokens. Those are sums across repeated contexts, not unique prompt sizes. Qwen ran without native thinking; GPT-OSS used low effort. This is the configured smoke behavior, not a matched reasoning-budget comparison.

## Routing and performance limits

There were zero model switches by design. Pinned-mode enforcement, scope/subtask dispatch and decision receipts were exercised live. Adaptive signal step-up/down remains covered by offline tests, not a live cross-model switching experiment in these runs. Both local models having zero API price provides no measured monetary savings claim.

GPT-OSS was faster on this one tiny task. This does not establish broader coding superiority, SWE-rebench accuracy, reliable tail latency, context-limit behavior or the final pool ranking. Cache-hit rate remains null in the current local task receipt rather than becoming a savings claim. Hardware/electricity costs are not measured. Two locally served authors do not automatically satisfy the final two-provider and 3x requirements.

Raw evidence is in the two local-real-smoke-* directories referenced by ollama-real-development-smoke.json, including prompts/seed in local-testing/sequential-smoke, raw Pi events, child traces, native usage journals, model inventory/digests, before/after residency and independent verifier output. Failed checks have not been substituted with fabricated passes.
