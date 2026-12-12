# Failures and prediction coverage

Original A and Best each failed four of five tasks; B failed all five. Raw verifier outputs are retained. Native tool parsing, coding quality, timeout/context limits and incomplete receipt attribution contributed. Infrastructure-only setup failures and explicitly selected zero-inference replacements are preserved in the original ledger and selection manifest. Original accounting is complete on only 2/5 tasks per configuration. A task failure is not automatically evidence for a predicted incident.

PREDICTIONS.md and evaluation/predictions.json remain unchanged from the genuine pre-run commit 5cbb4188048f3f23b94daee1fede6ddcfc86c3f6. P2 predicted usage-contract/adapter loss at probability 0.15. Original A length-terminated responses supplied native counts that the original adapter rejected, documented in runs/final-v2/accounting-review-A.json and parent journals. P2 occurred: squared error (0.15 - 1)^2 = 0.7225. P1 stale credentials and P3 shared provider quota remain unresolved across the required observation window because evidence is incomplete. No complete three-event Brier score is claimed. Partial Brier is 0.7225 with 1/3 event coverage.

Development fixes add request-level journals and accounting seals, conservative shell deadlines, tool-name contract validation and a non-retryable parser-error response. Model-native parsing can still fail with unknown usage. Corrected independent development exercises passed 18 dispatch/lifecycle and 10 interface checks for each model, but they do not erase held-out failures. Invalid environment and failed experiments remain in reports.

Completed v1 repeated evaluation still scored A 1/5, B 0/5, Best 1/5. A Copier cleanup failed before independent empty-residency reconciliation; the failure remains recorded. Partial v2 includes an interrupted FuseSoC cleanup record and reconciliation, and incomplete accounting. See PARTIAL-V2.md. Experimental parent-context transformations were incompatible with the brief's default context requirement; release defaults disable them, with no new held-out score claimed.

## Engineering interpretation and remaining work

Protocol compatibility, attribution and coding quality are separate failure dimensions. Preventing a blind parser-error retry avoids an amplification path but does not improve the model's patch. A final accounting seal can detect omissions but cannot recover native counts never returned by the server. A bounded context forecast can stop a doomed call but cannot make a 16k task fit without a changed workflow. Each repair needs a test that targets its own causal mechanism.

The retained failed experiments matter because they distinguish an actual investigation from a success-only demonstration. They also prevent later development claims from implying an uninterrupted improvement in benchmark quality. The extended analysis is in [docs/ACCOUNTING-AND-FAILURES.md](docs/ACCOUNTING-AND-FAILURES.md).

## Current scoring ledger and bounds

Current outcome records are in evaluation/prediction-outcomes.json, separate from the immutable pre-run JSON. P2 is positive; P1 and P3 remain unresolved under their exact evidence rules. A complete score is unavailable. If both unresolved events were negative the full Brier would be 0.2418; if both were positive it would be 0.8618. These are hypothetical sensitivity bounds, not measured scores. Completing the calculation requires evidence, not assigning convenient outcomes.

Deadline-limited evidence recovery: [FAST-EVIDENCE-RECOVERY.md](FAST-EVIDENCE-RECOVERY.md). Six omitted requests have recoverable native counts in a separate reconstruction; original metrics remain unchanged. Recorded-journal completeness does not establish complete capture of every upstream request.
