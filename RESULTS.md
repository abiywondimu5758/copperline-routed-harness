# Primary original evaluation

Source commit: `6822a3a032cf4848bc91c781890b7c5bf6e9a177`. These are the original valid model-task outcomes, not post-development reruns. Selection and infrastructure-only replacements are recorded in `runs/final-v2/selected-outcomes.json`; setup failures remain archived. All five prescribed task IDs are included for A, B and Best.

| Configuration | Passes | Complete token accounting | Median delivered-call latency (s) | Observed calls | Local API cash spend | Cost per pass |
|---|---:|---:|---:|---:|---:|---|
| A | 1/5 | 2/5 | 7.7485 | 48 | $0 | $0 local API only |
| B | 0/5 | 2/5 | 3.484 | 19 | $0 | undefined: no passes |
| Best | 1/5 | 2/5 | 6.1850000000000005 | 54 | $0 | $0 local API only |

Local deployment has no API invoice. Electricity and hardware are unmeasured. Cached input, uncached input and output API charges are each zero under this deployment, independently of incomplete token attribution. Token quantities and cache-hit rates are unknown wherever receipts are incomplete; zero is not imputed. Latency summarizes recorded delivered calls only, excludes unknown failed calls and is not a complete all-request estimate. Reference prices support eligibility and estimates, not cash savings.

| Configuration | Task | Reward | Wall seconds | Switches | Cache hit rate | Raw job |
|---|---|---:|---:|---:|---|---|
| A | copier-org__copier-2646 | 0.0 | 497.833272 | 0 | 0.9263431673496545 | `runs/final-v2/A-copier-org__copier-2646` |
| A | nesquena__hermes-webui-330_interface | 0.0 | 143.714328 | 0 | 0.6385429961022386 | `runs/final-v2/A-nesquena__hermes-webui-330_interface` |
| A | olofk__fusesoc-776_interface | 1.0 | 889.610649 | 0 | unknown | `runs/final-v2/A-olofk__fusesoc-776_interface` |
| A | pyinfra-dev__pyinfra-1679_interface | 0.0 | 355.947008 | 0 | unknown | `runs/final-v2/A-pyinfra-dev__pyinfra-1679_interface` |
| A | sigma67__ytmusicapi-909_interface | 0.0 | 277.948891 | 0 | unknown | `runs/final-v2/A-sigma67__ytmusicapi-909_interface` |
| B | copier-org__copier-2646 | 0.0 | 244.052798 | 0 | unknown | `runs/final-v2/B-copier-org__copier-2646` |
| B | nesquena__hermes-webui-330_interface | 0.0 | 1973.220842 | 0 | unknown | `runs/final-v2-infrastructure-replacement/B-nesquena__hermes-webui-330_interface` |
| B | olofk__fusesoc-776_interface | 0.0 | 1964.932546 | 0 | unknown | `runs/final-v2/B-olofk__fusesoc-776_interface` |
| B | pyinfra-dev__pyinfra-1679_interface | 0.0 | 218.469955 | 0 | 0.7132653684146267 | `runs/final-v2/B-pyinfra-dev__pyinfra-1679_interface` |
| B | sigma67__ytmusicapi-909_interface | 0.0 | 267.416967 | 0 | 0.826792340402481 | `runs/final-v2/B-sigma67__ytmusicapi-909_interface` |
| Best | copier-org__copier-2646 | 0.0 | 338.030487 | 0 | unknown | `runs/final-v2-best-setup-recovery/Best-copier-org__copier-2646` |
| Best | nesquena__hermes-webui-330_interface | 0.0 | 225.410817 | 0 | unknown | `runs/final-v2/Best-nesquena__hermes-webui-330_interface` |
| Best | olofk__fusesoc-776_interface | 1.0 | 286.076579 | 0 | 0.9392561068219213 | `runs/final-v2/Best-olofk__fusesoc-776_interface` |
| Best | pyinfra-dev__pyinfra-1679_interface | 0.0 | 378.244877 | 0 | 0.8671497985108041 | `runs/final-v2/Best-pyinfra-dev__pyinfra-1679_interface` |
| Best | sigma67__ytmusicapi-909_interface | 0.0 | 312.792025 | 0 | unknown | `runs/final-v2-best-ytmusic-setup-recovery/Best-sigma67__ytmusicapi-909_interface` |

Best and A passed the same single FuseSoC task. Best did not improve quality or establish cost savings. No original task showed an actual model handoff or child delegation. Per-task native usage, model mix, receipts, verifier outcomes and cleanup are in the selected JSON and corresponding raw job/traces.

Completed post-development v1 is separate in `POST-DEVELOPMENT-RESULTS.md`: A 1/5, B 0/5, Best 1/5. Partial v2 is separate in `PARTIAL-V2.md`. Neither is an independent blind evaluation.

Detailed per-task token completeness, observed model mix and cost interpretation: [RESULTS-ACCOUNTING.md](RESULTS-ACCOUNTING.md).

## Interpretation discipline

This table describes the recorded original cohort only. Best's equality with A on one passing task is not a statistically established equivalence, and B's zero passes makes its cost-per-pass denominator zero. Delivered-call timing is not an all-attempt latency metric. A complete task outcome does not imply a complete token ledger. See [docs/EVALUATION-METHODOLOGY.md](docs/EVALUATION-METHODOLOGY.md) for cohort boundaries, selection and denominator definitions.


# Original-cohort aggregate metrics: feedback correction

These figures are computed from the unchanged original selected-outcomes.json, not v1/v2 repeats. Missing token accounting stays missing. Fees reflect local deployment only.

| Configuration | Passes | Uncached input fee | Cached input fee | Output fee | API cost/pass | Whole-cohort cache hit rate | Complete-trial subset cache hit rate | Task wall total (s) | Median task wall (s) | Logical switches | Physical switches |

|---|---:|---:|---:|---:|---|---|---|---:|---:|---:|---:|

| A | 1/5 | $0 | $0 | $0 | $0 API only | unknown | 0.874601 (2/5 complete trials) | 2165.054148 | 355.947008 | 0 | 0 |

| B | 0/5 | $0 | $0 | $0 | undefined: no passes | unknown | 0.791903 (2/5 complete trials) | 4668.093108 | 267.416967 | 0 | 0 |

| Best | 1/5 | $0 | $0 | $0 | $0 API only | unknown | 0.915969 (2/5 complete trials) | 1540.554785 | 312.792025 | 0 | 0 |

The subset rate is a token-weighted ratio over complete trials, not an average of per-task rates and not an estimate of the missing whole cohort. Task-wall totals sum sequential trial intervals, not the total elapsed campaign including pauses/setup outside those intervals. No additional task execution is implied.

## Explicit paired Best-versus-A comparison

There is no original task where A passes and Best fails: both pass only FuseSoC. Therefore a quality-underperformance example cannot honestly be supplied. There are operational underperformance examples below. Longer wall time does not prove routing caused the difference; there were no observed original handoffs.

| Task | A reward | Best reward | A wall seconds | Best wall seconds | Best minus A seconds |

|---|---:|---:|---:|---:|---:|

| copier-org__copier-2646 | 0.0 | 0.0 | 497.833272 | 338.030487 | -159.802785 |

| nesquena__hermes-webui-330_interface | 0.0 | 0.0 | 143.714328 | 225.410817 | 81.696489 |

| olofk__fusesoc-776_interface | 1.0 | 1.0 | 889.610649 | 286.076579 | -603.534070 |

| pyinfra-dev__pyinfra-1679_interface | 0.0 | 0.0 | 355.947008 | 378.244877 | 22.297869 |

| sigma67__ytmusicapi-909_interface | 0.0 | 0.0 | 277.948891 | 312.792025 | 34.843134 |

Current versus frozen pre-run status is explicitly reconciled in [EVALUATION-STATUS.md](EVALUATION-STATUS.md). Frozen intake statements are historical, not current execution status.
