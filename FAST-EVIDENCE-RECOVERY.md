# Fast evidence recovery: no new evaluation

This report reconstructs existing data without modifying original metrics or raw journals. Counts recovered from nativeCounts are retrospective observations, not a regraded original receipt. A fully reconstructable recorded journal does not prove every dispatched request was captured; original end-to-end accounting flags are preserved.

| Config | Task | Recorded requests | Known after review | Recovered requests | Still unknown | Newly recovered input | Newly recovered output |

|---|---|---:|---:|---:|---:|---:|---:|

| A | copier-org__copier-2646 | 16 | 16 | 0 | 0 | 0 | 0 |

| A | nesquena__hermes-webui-330_interface | 5 | 5 | 0 | 0 | 0 | 0 |

| A | olofk__fusesoc-776_interface | 11 | 11 | 1 | 0 | 12276 | 25 |

| A | pyinfra-dev__pyinfra-1679_interface | 7 | 7 | 1 | 0 | 11342 | 951 |

| A | sigma67__ytmusicapi-909_interface | 9 | 9 | 1 | 0 | 8422 | 2048 |

| B | copier-org__copier-2646 | 1 | 0 | 0 | 1 | 0 | 0 |

| B | nesquena__hermes-webui-330_interface | 1 | 1 | 0 | 0 | 0 | 0 |

| B | olofk__fusesoc-776_interface | 5 | 5 | 0 | 0 | 0 | 0 |

| B | pyinfra-dev__pyinfra-1679_interface | 5 | 5 | 0 | 0 | 0 | 0 |

| B | sigma67__ytmusicapi-909_interface | 8 | 8 | 0 | 0 | 0 | 0 |

| Best | copier-org__copier-2646 | 12 | 12 | 1 | 0 | 12104 | 171 |

| Best | nesquena__hermes-webui-330_interface | 5 | 5 | 1 | 0 | 13900 | 1 |

| Best | olofk__fusesoc-776_interface | 19 | 19 | 0 | 0 | 0 | 0 |

| Best | pyinfra-dev__pyinfra-1679_interface | 9 | 9 | 0 | 0 | 0 | 0 |

| Best | sigma67__ytmusicapi-909_interface | 9 | 9 | 1 | 0 | 8422 | 2048 |

## Recovery totals

{
  "newlyRecoveredRequests": 6,
  "newlyRecoveredInputTokens": 66466,
  "newlyRecoveredOutputTokens": 5244,
  "stillUnknownRecordedRequests": 1
}

Evidence: audit/original-usage-reconstruction.json provides the exact file, line, SHA-256 and basis for each count. Unknown records remain unknown. No complete original cache rate is inferred from these input/output recoveries.

## Prediction review

audit/original-prediction-observation-ledger.json indexes retained request categories/statuses and their exact source locations. It strengthens inspection of the original evidence. It does not establish the required stale-invalid/fresh-valid credential sequence or verified aggregate upstream quota sequence. P2 remains positive; P1/P3 remain unresolved. No probabilities or scoring definitions are changed.

## Existing real switch/cache evidence

{
  "cohort": "Authored controlled real-model development; not shared held-out comparison",
  "calls": 10,
  "inputTokens": 14995,
  "cachedInputTokens": 9124,
  "observedInputCacheReadRatio": 0.6084694898299433,
  "modelLoadSeconds": 52.575690226,
  "taskWallSeconds": 100.89365891599999,
  "modelLoadFractionOfWall": 0.5211000452443935,
  "switchTurnMedianSeconds": 17.467,
  "nonSwitchTurnMedianSeconds": 3.19,
  "source": "reports/local-adaptive-smoke-20261211T125341Z/results/run/runtime/parent.jsonl",
  "sourceSha256": "11ab5d2120f9bf07895086627431a68902d4f08fbd4ea760b7848bd5758740b1",
  "causalSavingsClaim": false
}

These are observed counts and timings from the already recorded controlled run, not new inference. Cache counts show reuse was observed, while the measured loading share shows switching overhead can dominate short tasks. Switch versus nonswitch medians are descriptive, not a matched causal comparison. No standalone effort-change or actual compaction cache experiment is manufactured.

## Financial interpretation

Actual local API fees remain zero. ECONOMICS-VALIDATION.md separately applies explicit illustrative rates to observed usage and calculates break-even. This supports arithmetic and measured-resource discussion, not a paid-bill savings claim. Hardware/electricity costs remain unmeasured.

## Independent calibration

No new SWE-rebench cohort was downloaded, inspected or executed during this deadline-limited recovery. That gap remains explicit. Existing authored development and offline tests are not relabeled as independent SWE-rebench evaluation.
