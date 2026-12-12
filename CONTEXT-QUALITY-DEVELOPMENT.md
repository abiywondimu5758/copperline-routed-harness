# Context and coding-quality development

The final development configuration passed both newly authored exercises on both local models: **4/4 model/task cases**, with 12 independent checks per case. This is a repeated development suite used during debugging, not an unbiased benchmark or an improved held-out score. Every earlier failure remains in reports/context-quality-development-review.json and its referenced raw folders.

| Model | Retry scheduler | Interval merging | Final wall time, both tasks |
|---|---|---|---:|
| Qwen3.8 27B | 12 checks passed | 12 checks passed | 171.3 seconds |
| GPT-OSS 20B | 12 checks passed | 12 checks passed | 191.8 seconds |

Times include local runtime setup and unloading, not just token generation. Exact call counts, token counts, checks, reasoning settings and residency evidence are recorded in the JSON report. Local API inference spend was $0. Hardware and electricity costs were not measured. Models ran sequentially, with empty residency checked before each case and verified unloading after each case.

## Implemented changes

- Long tool-result text is shortened only in model input, with explicit omission markers and preserved head/tail excerpts. Full results remain in the original session. User instructions, tool-call IDs, errors and nontext content are preserved.
- When older edit/retry exchanges grow large, a deterministic operational checkpoint replaces only complete old assistant/tool groups. All user instructions and the six most recent assistant groups remain. The checkpoint lists recent tools, paths and errors without claiming task success. Current repository files are authoritative; the model is told to reread them before editing.
- The context estimate excludes Pi's rendering details, timing metadata and duplicate UI payloads. Those were being counted as though they were provider input. The 16K context limit and 2048-token response limit remain; this is still an approximation, not an exact tokenizer or unlimited-context guarantee.
- A bounded settlement hook asks for verification after unverified edits or truncated responses. It can issue at most two feedback continuations and respects task time, error and halt states.
- Explicitly configured trusted acceptance checks run as executable commands outside the model's self-written tests. Failures are fed back within the bounded continuation budget; passing a self-written test alone is not acceptance. These checks are enabled in the development runner, not retroactively added to the frozen held-out configuration.
- Pinned development effort is Qwen high (native binary thinking enabled) and GPT-OSS medium. The final development toolset is read/write/bash. It avoids the repeated edit-tool loops observed in GPT-OSS development logs. This narrower toolset is an explicit opt-in development mode, not a claim that every larger toolset is reliable.
- Upstream errors can now carry a fixed diagnostic category without logging the server response body, endpoint or private identifiers. Generic errors remain unknown; they do not establish credential or quota incidents.

## Development history, retained

1. Both models stopped on the first noisy-context exercise because the initial estimate counted duplicated UI metadata. This round failed all four cases.
2. Correcting that estimate let Qwen pass both exercises. GPT-OSS misinterpreted the retry floor and encountered a generic upstream failure on the other exercise.
3. Trusted verification feedback ran, but GPT-OSS's lengthy repair history still hit the context guard. These failures are retained.
4. Rolling checkpoints and medium effort were tested. Qwen passed; GPT-OSS still encountered upstream failures. No unsupported upstream cause is claimed.
5. The smaller read/write/bash development toolset passed both exercises on both models, without context stops or failed inference requests. All final usage receipts were complete. Trusted acceptance checks passed at settlement; no feedback continuation was needed in this final round.

The exercises cover exponential retry limits, server retry floors, numeric validation, interval merging, aliasing and mutation safety. Their documents include approximately 100KB of synthetic telemetry to exercise context handling. They are unrelated to the held-out repositories. External verifier source is mounted read-only, with model instructions prohibiting access to the evaluator directory; this is a cooperative development boundary, not an OS security proof.

## Original evaluation remains unchanged

All 548 frozen evidence-file hashes still match. Original verifier outcomes remain **A 1/5, B 0/5, Best 1/5**. No held-out task was rerun for these changes. Passing two repeatedly used development tasks does not establish general coding quality, routing superiority or a guaranteed final score. The broader toolset's GPT-OSS reliability, incomplete context summaries, large unshrinkable user instructions and unknown upstream failures remain practical limitations.

Reproduce with `scripts/run-context-quality-development.py` and a private connection file supplied through COPPERLINE_PRIVATE_CONFIG. The runner uses no hosted fallback and refuses a nonempty initial model residency. Keep private connection configuration outside the repository.
