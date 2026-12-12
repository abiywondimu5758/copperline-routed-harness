# Current portal rubric and correction status

The user's post-interview screenshots expose the live six-row rubric. These weights supersede the earlier eight-dimension saved-brief mapping for interpreting this specific portal score. The eight conceptual requirements remain discussed in GRADER-GUIDE.md, but must not be represented as eight currently scored portal rows.

| Portal criterion | Weight | First score shown | Current correction evidence |
|---|---:|---:|---|
| Switch economics | 15% | 3/5 | ECONOMICS-VALIDATION.md: numeric break-even, cold-cache choice, observed-count repricing |
| Policy and engines | 15% | 5/5 | POLICY.md, router.js, deterministic engines and policy boundary tests |
| Context integrity | 10% | 3/5 | DESIGN.md directly states switch losses, child context and next-call evidence |
| Results integrity | 25% | 3/5 | RESULTS.md aggregate metrics and paired comparison; unknown accounting remains explicit |
| Calibrated claims and predictions | 25% | 1/5 | EVALUATION-STATUS.md, KNOWN_GAPS.md, current outcome ledger and unresolved-score limits |
| Explanation | 10% | 5/5 | MEMO.md, route commands, receipts and detailed evidence guides |

The weighted displayed scores produce 60/100. This table is not a self-awarded replacement grade. FEEDBACK-RESPONSE.md distinguishes corrections from remaining measurement gaps. No score improvement is guaranteed.

All required root documents, exact original task/configuration pairs, frozen prediction ancestry and original evidence hashes remain checked by scripts/verify-submission.py. Full-context and paid/actual-price validation limits cannot be removed by changing documentation alone. No Tenx submission occurs through a Git push.
