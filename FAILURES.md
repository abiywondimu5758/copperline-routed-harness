# Failures and prediction scoring

Historical pre-run note (superseded by RESULTS.md and the post-evaluation update below): No official held-out task had started. The frozen pre-run predictions are P1=0.05, P2=0.15 and P3=0.02. Outcomes and Brier score are **unscored**, with coverage 0/3. The authored development smokes and deliberately injected missing-file errors predate this prediction window and are not prediction hits.

## Development/integration issues retained as evidence

- Earlier Harbor setup failures and unsupported Docker Desktop dynamic egress controls remain in reports/harbor-smoke and KNOWN_GAPS.md. Offline fixtures use explicit static network_mode:none; this does not prove official task network policies will work on this host.
- Initial A/B/Best adapter validation rejected undeclared custom option fields. The adapter now supplies a PiOptions-derived schema. This was an authored fixture setup error, not a held-out or provider failure. The launch records are retained; no real inference was involved.
- The privacy scrub initially also changed a synthetic address expectation and placeholder test port. The unit case was corrected to use generated synthetic addresses and a generic fixture port, with no private server value retained.

The official runner stores first-attempt raw Harbor exceptions, verifier outcomes, native request failures and usage receipts. It stops on missing accounting, verifier or cleanup evidence instead of silently retrying. Every task_started record is retained, and resume does not re-run an already started pair. Pending or ambiguous prediction outcomes stay unknown. Review causal evidence before assigning an occurrence to P1/P2/P3; a generic 401 or 429 alone is insufficient. Compute the mean of (p-y)^2 only for fully resolved outcomes, report coverage, and do not claim a complete three-event score until the evaluation window is complete.

## Official infrastructure setup failure, final-v1
The first A environment built successfully but adapter configure could not find NVM-installed Pi in a fresh shell PATH. No agent execution, inference request or verifier outcome occurred. The original trial and ledger are retained under runs/final-v1. This is an adapter bootstrap failure, not a model pass/fail or a P1/P2/P3 hit. The correction loads the existing NVM environment before each adapter exec; it does not change model, policy, prompt/task data or resource limits. The full comparable matrix will run under final-v2. This setup failure is explicitly excluded from model-performance counts and must remain visible alongside them. Prediction probabilities and their original pre-evaluation commit are unchanged.

## Completed frozen evaluation and post-run development
All 15 valid task outcomes are now recorded: A 1/5, B 0/5, Best 1/5. Sanitized original evidence was committed as 78b0cb4 before development edits. Inference-free infrastructure failures and replacements remain separately labeled. Six length-terminated A/Best responses supplied counts that the original accounting rejected; two B tasks exhausted their agent timeout while shell commands waited; A Hermes reached the context guard. Other task correctness failures remain failures. See DEVELOPMENT-REVIEW.md for causal boundaries, fixes and separate development validation. No original outcome was overwritten or performance attempt silently retried.

## Context/quality development rounds
Five repeated authored development rounds are retained. The first exposed a UI-metadata context-estimation bug; later rounds exposed GPT-OSS requirement misinterpretation, repair loops and upstream failures. The final narrower read/write/bash configuration passed both tasks on both models. These are debugging results, not new held-out outcomes. See CONTEXT-QUALITY-DEVELOPMENT.md for configuration changes and limits.

## Root-cause accounting and behavioral review
See ROOT-CAUSE-REVIEW.md and reports/root-cause-diagnosis.json. Six incomplete post-development reports had complete raw receipt rows but omitted auxiliary/late usage in routing totals. Other failures include genuine unknown upstream counts, native tool parsing, local cap misclassification, incomplete behavioral implementations and early-interruption cleanup. New request-journal sealing and behavior-focused development tests do not overwrite any evaluation result. Infrastructure-invalid Python test rounds and unsuccessful structured-tool experiments remain explicit.
