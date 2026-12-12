# Frozen held-out results

All 15 task/configuration outcomes are recorded. Original setup failures remain in their original folders; three inference-free setup recoveries are selected explicitly in runs/final-v2/selected-outcomes.json. No performance run was repeated. Source commit: `6822a3a032cf4848bc91c781890b7c5bf6e9a177`.

| Configuration | Verifier passes | Complete accounting |
|---|---:|---:|
| A | 1/5 | 2/5 |
| B | 0/5 | 2/5 |
| Best | 1/5 | 2/5 |

Local API inference spend was $0. Hardware/electricity were not measured. Incomplete accounting is not zero usage; raw native counts remain preserved. No savings or quality advantage is established. Best failed no task that A passed, but both passed only FuseSoC. No held-out child delegation or model switch was observed.

Infrastructure disclosures: initial A NVM bootstrap failure; B Hermes tunnel failure; Best Copier connection failure and application-update interruption; Best ytmusicapi Node/Pi installation timeout. Each occurred before inference; originals were retained.

Development fixes after this evaluation must be reported separately. Original token totals, verifier results, failures and timestamps are not rewritten.
