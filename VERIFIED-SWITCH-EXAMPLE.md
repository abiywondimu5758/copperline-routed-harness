# A switch the reviewer can verify

**Actual recorded example:** decision **4**, gateway request **ollama-4**, in the existing controlled adaptive smoke. Open [reports/local-adaptive-smoke-20261211T125341Z/results/run/decisions.jsonl, line 9](reports/local-adaptive-smoke-20261211T125341Z/results/run/decisions.jsonl#L9) and its matching [native receipt, line 4](reports/local-adaptive-smoke-20261211T125341Z/results/run/runtime/parent.jsonl#L4). Full source hashes and extracted records are in [audit/verified-switch-source.json](audit/verified-switch-source.json). This was authored development, not an original held-out task.

The current model was frontier (Qwen); three clean progress turns made a downgrade eligible. Scope was ordinary docs, there were no command/test/stall pressure signals, and the signals engine advised economy (GPT-OSS) at confidence 0.9. The forecast was **1,503 prefix tokens, zero new input tokens and 2,048 output tokens**. Both stay and switch were **$0**, and the resolved local minimum saving was zero, so economy was accepted. The native record reports **1,209 prompt tokens, zero cached tokens and 32 output tokens**. The decision reports 17,246 ms. The runtime selected economy's supported low effort because its allowlist does not include off.

**TTL in this actual run:** [the saved config](reports/local-adaptive-smoke-20261211T125341Z/results/run/runtime/config.json) sets both cache lifetimes to **0 ms**. No positive elapsed interval can preserve an assumed warm prefix under `age < TTL`, even when another native response reports cached tokens. This real switch therefore demonstrates the signal/cooldown path and zero local cash cost. It does not demonstrate a priced saving or a time-driven TTL transition. Historical quotes and results are unchanged.

## Separate clock-controlled TTL proof

Run `node scripts/validate-switch-economics.mjs`. [The report](reports/switch-economics-numeric-validation.json) contains `ttlCases` generated through `Router.decide`, using the explicitly illustrative rates in models.example.json. There is no model call. Both cases have the same 60,000-token prefix, 1,000 new input tokens, 100 forecast output tokens, three clean turns and a last confirmed frontier cache observation at clock 1 ms.

| Decision clock | Cache age | TTL | Warm frontier tokens | Stay estimate | Cold economy estimate | Decision |
|---:|---:|---:|---:|---:|---:|---|
| 300,000 ms | 299,999 ms | 300,000 ms | 60,000 | $0.02250 | $0.02456 | Stay, switch_not_economic |
| 300,001 ms | 300,000 ms | 300,000 ms | 0 | $0.22950 | $0.02456 | Switch, engine_advice |

At exact expiry, the frontier prefix moves from discounted reads to cache writes. Its stay estimate increases by $0.207, while the cold economy quote is unchanged. Savings then exceed the $0.001 switch threshold. A separate output-forecast check holds at 328 output tokens and switches at 329. These are reproducible policy arithmetic, not provider invoices. New decision records include `cacheAssumptions` with last observation, age, TTL and assumed warm tokens. Prefix identity is still not hashed, so these assumptions do not prove a real provider cache hit.

For an interview, name the actual trace and its zero-TTL limitation first, then use this clearly labelled offline example to explain how elapsed time changes a quote. Do not combine its prices with the real run's forecast or present it as one priced live run.
