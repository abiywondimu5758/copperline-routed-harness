# Numeric switch-economics validation

This is an offline validation added after first-submission feedback. No inference or paid provider execution was performed. Existing controlled-development usage is repriced using the explicitly illustrative models.example.json rates. Those rates are neither invoices nor historical rates that drove the original local decisions.

## Break-even and cold-cache decision

For the fixed 60,000-token prefix and 1,000 new input tokens, warm frontier has $0.021 non-output cost and cold economy $0.0244. Frontier output is $15/M versus economy $1.60/M. Equal cost occurs at approximately 253.731 output tokens. Including the $0.001 minimum saving, the threshold is 328.358 tokens, so the first integer forecast that qualifies is 329. The validation script checks 328 holds frontier and 329 selects economy.

| Current prefix | Forecast output | Selected model | Policy rule | Stay quote | Alternative quote | Forecast saving |

|---|---:|---|---|---:|---:|---:|

| warm | 100 | frontier | switch_not_economic | $0.02250000 | $0.02456000 | $-0.00206000 |

| warm | 500 | economy | engine_advice | $0.02850000 | $0.02520000 | $0.00330000 |

| cold | 100 | economy | engine_advice | $0.22950000 | $0.02456000 | $0.20494000 |

| cold | 500 | economy | engine_advice | $0.23550000 | $0.02520000 | $0.21030000 |

Cold-cache preference is conditional on eligibility, scope, cooldown and economics. The existing router chooses economy when both models are cold in this example because the alternative meets the saving threshold. It does not blindly switch merely because the cache is cold; doing so could violate scope or budget rules. This is tested behavior of the existing core, not a newly observed real-model switch.

## Observed-count comparison

The following rows use ten actual recorded controlled-development decisions and their native-attributed usage. “Reference actual” means illustrative repricing of observed counts. Original recorded local quotes and actual API fees remain zero. Drift is reference actual minus reference forecast, not an invoice difference.

| Decision | Model | Reference forecast | Observed-count reference cost | Drift |

|---|---|---:|---:|---:|

| 1 | frontier | $0.03072000 | $0.00458400 | $-0.02613600 |

| 2 | frontier | $0.03583125 | $0.00114630 | $-0.03468495 |

| 3 | frontier | $0.03609375 | $0.00116730 | $-0.03492645 |

| 4 | economy | $0.00387800 | $0.00053480 | $-0.00334320 |

| 5 | economy | $0.00378160 | $0.00019330 | $-0.00358830 |

| 6 | frontier | $0.03568500 | $0.00608700 | $-0.02959800 |

| 7 | frontier | $0.03739500 | $0.00152040 | $-0.03587460 |

| 8 | frontier | $0.03771375 | $0.00154590 | $-0.03616785 |

| 9 | economy | $0.00405680 | $0.00064160 | $-0.00341520 |

| 10 | economy | $0.00388240 | $0.00018300 | $-0.00369940 |

## Provenance and limits

Reproduce with `node scripts/validate-switch-economics.mjs`. The JSON report records the input trace SHA-256, source line for every decision, exact observed usage and all arithmetic. Source: reports/local-adaptive-smoke-20261211T125341Z/results/run/decisions.jsonl. Output: reports/switch-economics-numeric-validation.json.

This closes an arithmetic/observed-count presentation gap, not the requirement for a real priced-provider experiment. Forecast drift includes imperfect original prefix and output forecasts. Alternative-model generated output is unobserved, so this cannot prove that changing the historical routing trajectory would have saved money. The zero-spend constraint remains intact.
