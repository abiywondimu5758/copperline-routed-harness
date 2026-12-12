# Post-development rerun results

All 15 trials are recorded separately under `runs/post-development-v1`. The original results and raw evidence remain unchanged. These reruns reused the same five tasks after development exposure; they are not new first-attempt held-out evidence.

| Configuration | Original passes | Post-development passes | Complete accounting |
|---|---:|---:|---:|
| A | 1/5 | 1/5 | 2/5 |
| B | 0/5 | 0/5 | 0/5 |
| Best | 1/5 | 1/5 | 2/5 |

**The changes did not increase pass counts.** A and Best passed FuseSoC only; B passed none. Local API inference spend remained $0. Hardware and electricity were not measured. Final remote residency is empty; recorded snapshots contain at most one model.

The committed rerun configuration is `ba30b74c3b46f5ff923af4b9ab0245d37e63884d`: bounded context and tool deadlines, smaller built-in toolset plus Copperline subtask tools, Qwen high effort, GPT-OSS medium effort and signal-based Best routing with effort floors. Context/output/task limits remained 16K/2048/1800s. No hidden verifier tests were supplied as acceptance feedback.

Original post-rerun A Copier cleanup failed during a tunnel interruption. That failure was preserved. After the user restored the tunnel, independent metadata confirmed empty residency before the remaining 12trials resumed. No completed trial was repeated.

Accounting remains incomplete on multiple trials. Raw receipts, errors, partial token totals and null metrics are retained; neither token completeness nor a savings advantage is claimed. See `runs/post-development-v1/metrics.json` and `completion-review.json` for per-task details.

All 548 frozen original evidence-file hashes were verified unchanged. Original RESULTS.md was not overwritten. No remote publication or platform submission occurred.
