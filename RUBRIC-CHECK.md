# Final brief and rubric check

| Requirement / rubric | Included evidence | Assessment |
|---|---|---|
| Switch economics 15% | quotes, receipts, policy, JSONL traces | Mechanism present; incomplete original usage and no demonstrated savings |
| Policy and swappable engines 15% | POLICY.md, policy files, signals/conservative engines, tests | Present; local-provider exception user-reported |
| Context integrity 10% | release defaults, subtask specs, Pi hooks | Parent transformations disabled by default; older development results used experimental transformations |
| Results integrity 20% | original 15 outcomes, five exact IDs, raw verifier jobs, selected replacement manifest | Completed original matrix preserved; v1 separate; v2 explicitly partial |
| Predictions 10% | unchanged pre-run predictions, Git bundle, FAILURES.md | Partial Brier 0.7225, coverage 1/3; full score unavailable |
| Calibrated claims 15% | CLAIMS.md, KNOWN_GAPS.md | Weak results and unknowns disclosed |
| Explanation 10% | DESIGN.md, MEMO.md, /route | Documentation present; measured Best quality matches A only |
| Ownership 5% | source, tests, history, adapter and development artifacts | Reproducibility evidence supplied; no guarantee of rubric score |
| Mandatory documents | README, POLICY, DESIGN, HELDOUT, RESULTS, PREDICTIONS, FAILURES, CLAIMS, KNOWN_GAPS, MEMO | Included |
| Repository URL + final commit | Git bundle and FINAL-COMMIT.txt | Commit included; remote URL still requires user publication |

This is an honest deadline package, not a claim that all brief goals or rubric maxima are achieved. No submission or publication was performed.

Detailed source, test and trace references for each criterion: [GRADER-GUIDE.md](GRADER-GUIDE.md). Repository-root discoverability and exact-commit checks: [PORTAL-SUBMISSION-CHECKLIST.md](PORTAL-SUBMISSION-CHECKLIST.md) and `python3 scripts/verify-submission.py --commit HEAD`.

## Reading this checklist correctly

The checklist maps evidence to requirements; it is not a self-awarded grade. A mechanism can be implemented while a performance objective remains unproven. A complete repository can contain incomplete accounting. The visible portal labels and the saved full brief are both discussed in GRADER-GUIDE.md without inventing unseen rubric details. Extended explanations and their limits are indexed in docs/README.md.
