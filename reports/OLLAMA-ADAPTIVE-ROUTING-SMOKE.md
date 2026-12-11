# Adaptive local routing smoke, 2026-12-11

Status: **passed**. Actual Pi 1.8.0, Copperline signal engine and both real local models ran an authored controlled fault-injection task. No held-out task or paid API was used. One serialized gateway coordinated all requests and verified unload before loading a different model.

| Decision | Model change | Observed trigger | Full Pi turn latency |
|---|---|---|---:|
| 4 | Qwen3.8 27B to GPT-OSS 20B | Three consecutive clean write turns; no failures | 17.25s |
| 6 | GPT-OSS 20B to Qwen3.8 27B | Two deliberate missing-file tool errors | 24.93s |
| 9 | Qwen3.8 27B to GPT-OSS 20B | Three recovery writes; failure counters cleared | 17.47s |

These were policy/engine selections, not manual model commands. The model received an ordered write/read workflow but no instruction to choose a model. Neither routing-off mode nor a fixed per-turn routing script was used. Cooldown held Qwen for the first three calls. After the errors, escalation held Qwen through three clean recovery turns before allowing economy again. Two injected tool errors are expected fixture evidence; all ten inference requests completed successfully.

## Independent checks and residency

All nine requested tool actions occurred in order, with exactly the two intended errors. Three final checkpoint files contained the expected recovered values and the two missing files remained absent. The independent verifier passed all five checks. Usage accounting was complete: 14,995 cumulative input tokens and 430 output tokens, split across six Qwen and four GPT-OSS calls.

All 25 recorded resident snapshots contained at most one model. Three transition unloads plus the final cleanup unload were explicitly verified. Each transition's event order was unload request, empty /api/ps result, unload-verified event, then generation-start for the other model. The final /api/ps result was empty. No existing unrelated model was unloaded. The gate refuses a pre-existing model it does not own, multiple resident models, or an unload that cannot be verified. This is cooperative coordination for this runtime; it cannot reserve the entire server against unrelated external users.

## Timing

Total run wall time, including startup, metadata checks, model loads, tool work and final cleanup: 100.89s. Independent verifier runtime is excluded. Native reported model load time summed to 52.58s. Residency preparation, including unload checks, summed to 4.54s. Median full Pi turn: 3.74s. Median switching turn: 17.47s; median non-switching turn: 3.19s.

Loading represented approximately 52.1% of wall time on this tiny task. This supports tracking load cost and avoiding unnecessary switching. It does not prove that adaptive routing beats either pinned model: the earlier pinned coding smokes used a different task. No head-to-head pass-rate, latency advantage or monetary savings claim follows.

## Scope and reproducibility

API cash spending was $0. Hardware, electricity and network costs were not priced. No official held-out tasks were accessed. This verifies adaptive parent-turn switching and unload/load order; fresh-context subtasks were tested separately in the preceding pinned-model smokes. It does not establish broad coding quality or production-safe router policy thresholds.

Run `python3 scripts/run-ollama-adaptive-smoke.py` only for this authored development fixture. It requires an existing private SSH tunnel at Mac loopback port 11435 and starts from empty Ollama residency. It is an explicit inference command, not a metadata-only check. The pinned Docker runtime uses host.docker.internal:11435 with explicit host-bridge opt-in. Source hashes, exact native model inventories, JSONL decision traces, residency events, native usage receipts, Pi events and independent verifier output are in `reports/local-adaptive-smoke-20261211T125341Z` and summarized in `ollama-adaptive-routing-smoke.json`.
