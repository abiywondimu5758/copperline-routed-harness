# Claims and confidence

- High confidence: original selected A/B/Best outcomes are 1/5, 0/5, 1/5. Evidence: RESULTS.md, selected-outcomes.json, raw verifier jobs. This supports no quality advantage.
- High confidence: local API cash spend is zero by local-only deployment and configuration. Hardware/electricity are unmeasured; no savings percentage is claimed.
- High confidence: pre-run predictions have genuine Git provenance. Full history is supplied as a bundle; P2 partial score and unresolved coverage are disclosed in FAILURES.md.
- Moderate confidence: policy, quoting, scope guards, child proposals and serial residency work in controlled tests. Unit and offline Harbor fixtures establish mechanisms, not benchmark improvements.
- Low confidence: adaptive routing improves real tasks. Original Best performed no observed cross-model handoffs; offline and controlled smoke results cannot establish production value.
- Unknown: complete original cache efficiency and token costs, absent failed-request receipts. Published reference rates are estimates and eligibility evidence only.
- User-reported approval: coordinator accepted different local model authors and the reference-price comparison for the two-provider and 3x exception. No independently captured coordinator message is supplied.

## Direct evidence navigation

See [GRADER-GUIDE.md](GRADER-GUIDE.md) for exact source and test line references supporting each mechanism claim. [INTERVIEW-DECISIONS.md](INTERVIEW-DECISIONS.md) quotes five real original Best decisions with source JSONL lines. [RESULTS-ACCOUNTING.md](RESULTS-ACCOUNTING.md) states which per-task token partitions are actually complete. Historical controlled smoke results are explicitly attributed to their tested source versions.

## How to evaluate confidence

Mechanism confidence comes from bounded, inspectable tests. Benchmark confidence comes from the specified task outcomes. Operational confidence would require more independent workloads and reliable failure-path accounting. These evidence types are not interchangeable. The guide in [docs/VALIDATION-AND-REPRODUCTION.md](docs/VALIDATION-AND-REPRODUCTION.md) states the scope of each test class, while [docs/OPERATIONS-AND-TRADEOFFS.md](docs/OPERATIONS-AND-TRADEOFFS.md) explains why the current recommendation remains conservative.

The reference-price ratio is not a measured savings ratio. The advice confidence field is not calibrated answer correctness. The absence of a privacy pattern match is not proof against every possible secret format. These distinctions limit how each positive claim should be interpreted.

Current versus frozen pre-run status is explicitly reconciled in [EVALUATION-STATUS.md](EVALUATION-STATUS.md). Frozen intake statements are historical, not current execution status.
