# Grader evidence guide

Start with this guide, RESULTS.md and KNOWN_GAPS.md. This repository intentionally exposes src/ at its top level. Every link below is relative to the submitted repository root and can be inspected at the final commit.

## What the portal screenshots establish

Assignment 12856 is TRP2 Week 1 Final: Codebase Submission. It requests a GitHub link and the supplied announcement says to commit the plugin and surrounding files, not Pi source. The visible deadline is Saturday 12 December 2026, 11 PM EAT. The screenshots also show another student reporting an evidence-gathering failure locating src/; that is a discoverability warning, not proof of how this submission will be graded. The visible portal shows six truncated rubric row labels; the saved full brief also specifies prediction and ownership requirements. All eight brief dimensions are mapped here, without assuming unseen portal scoring details.

## Evidence classes and source versions

Original valid model-task matrix: source 6822a3a032cf4848bc91c781890b7c5bf6e9a177, preserved selected outcomes. Completed post-development v1: source ba30b74c3b46f5ff923af4b9ab0245d37e63884d. V2 snapshot: partial 7/15, excluded from primary aggregate. Final release defaults disable experimental parent-context transformations, with the current JavaScript/Python tests and 3 offline Harbor fixtures, not a new held-out score. Pre-run predictions were committed at 5cbb4188048f3f23b94daee1fede6ddcfc86c3f6.

Latest 68/100 feedback response: [POLICY-ENFORCEMENT.md](POLICY-ENFORCEMENT.md), [VERIFIED-SWITCH-EXAMPLE.md](VERIFIED-SWITCH-EXAMPLE.md), [LATENCY-ENFORCEMENT.md](LATENCY-ENFORCEMENT.md). These revisions add tested mechanisms and exact evidence navigation; missing historical measurements and full Brier remain unresolved.

## Fast review order

1. Confirm src/extension.js, src/router.js and policy.json exist at the supplied commit.
2. Review RESULTS.md and open raw jobs through runs/final-v2/selected-outcomes.json.
3. Inspect policy, economics, context defaults and guards through the linked source and tests below.
4. Compare claims with KNOWN_GAPS.md, FAILURES.md and the partial-v2 label.
5. Run python3 scripts/verify-submission.py --commit HEAD. Run npm test for the local mechanism checks; some tests need permission to bind loopback.
6. Inspect the five original Best decisions in INTERVIEW-DECISIONS.md.

## Switch economics

The next-call comparison includes the full estimated prefix, forecast output, model-specific cache state and cache TTL. Cached reads, cache writes, uncached input and output are disjoint categories, charged once. A cheap list-price model is not automatically the cheapest next call: a warm expensive model can beat a cold cheap one. A cost ceiling blocks a call rather than lowering a security floor.

Evidence: [src/router.js](src/router.js#L40), [src/router.js](src/router.js#L50), [src/router.js](src/router.js#L113), [tests/router.test.js](tests/router.test.js#L9), [tests/router.test.js](tests/router.test.js#L34).

Limits: Original local model prices are all zero, so monetary savings cannot distinguish models and no savings percentage is claimed. The published-price exercise is eligibility/reference evidence only. Estimates are not provider invoices; incomplete native receipts remain unknown.

## Policy and engines

The signals and conservative engines both implement the same advice interface: model, effort, confidence and reason. Engine choice is separate from the policy. Trusted paths determine ordinary, sensitive or unknown scope; ticket wording cannot authorize a downgrade. Policy rechecks advice, confidence, tier floor, pressure, clean-turn cooldown, economics and budget before a model is applied. Signals include failed commands, failed tests and stalled progress; clean progress permits step-down.

Evidence: [policy.json](policy.json), [src/router.js](src/router.js#L30), [src/router.js](src/router.js#L103), [src/guarded-router.mjs](src/guarded-router.mjs#L8), [tests/policy-thresholds.test.js](tests/policy-thresholds.test.js), [tests/scope.test.js](tests/scope.test.js).

Limits: Policy 0.1.1 adds an executable parent watchdog and a shared local HTTP deadline; see LATENCY-ENFORCEMENT.md. This is a stop rule, not a completion SLA. Local policy overrides set zero API budget, zero minimum monetary savings and a 180-second latency target. A whole-project sensitive inventory can keep Best on the higher tier and reduce routing opportunities.

## Context integrity

The submitted default returns no replacement for Pi context, system prompt or settle continuation. Pi owns the parent message history, formatting and compaction. Historical experimental transformation flags are rejected when true. Compaction invalidates router cache assumptions. A child receives a new process, its written objective, explicit context, acceptance description and scoped file snapshot; the parent conversation is not silently copied as its context.

Evidence: [src/extension.js](src/extension.js#L91), [src/extension.js](src/extension.js#L95), [src/extension.js](src/extension.js#L104), [src/extension.js](src/extension.js#L182), [src/subtask-spec.js](src/subtask-spec.js), [src/subtask-executor.js](src/subtask-executor.js), [tests/extension.test.js](tests/extension.test.js#L27).

Limits: A model/provider change can lose provider-specific thinking or cache compatibility. The extension does not promise portable hidden reasoning or translate hidden thinking. Original runs contain no cross-model handoff demonstration. Controlled development traces establish switching mechanics only. Experimental post-development scores do not measure the final context-default adjustment.

## Results integrity

The primary comparison uses the exact five shared SWE-rebench tasks, A strongest baseline, B cheapest baseline, and Best signals. The selected outcome manifest points to the actual raw job for each of the 15 pairs. Zero-inference infrastructure replacements are explicit; preceding failed setup records remain. Repeated development v1 and partial v2 do not replace the original comparison.

Evidence: [HELDOUT.md](HELDOUT.md), [runs/final-v2/selected-outcomes.json](runs/final-v2/selected-outcomes.json), [RESULTS.md](RESULTS.md), [POST-DEVELOPMENT-RESULTS.md](POST-DEVELOPMENT-RESULTS.md), [PARTIAL-V2.md](PARTIAL-V2.md), [reports/final-release-check.json](reports/final-release-check.json).

Limits: A 1/5, B 0/5 and Best 1/5 are weak results. Best matched A on the same FuseSoC task and did not demonstrate an adaptive quality benefit. Only 2/5 original trials per configuration have complete token accounting. Cost per pass for B is undefined. Local API cost is zero; hardware/electricity are not measured.

## Failure prediction

The original prediction probabilities and shared task list are unchanged from the genuine pre-run prediction commit. Usage-adapter loss P2 is supported by original valid native counts dropped for length-terminated responses. P2 squared error is 0.7225. Other incident outcomes are unresolved for the full observation window; the partial score has only 1/3 coverage.

Evidence: [PREDICTIONS.md](PREDICTIONS.md), [evaluation/predictions.json](evaluation/predictions.json), [FAILURES.md](FAILURES.md), [runs/final-v2/accounting-review-A.json](runs/final-v2/accounting-review-A.json), [src/request-accounting.js](src/request-accounting.js), [tests/request-accounting.test.js](tests/request-accounting.test.js).

Limits: No complete three-event Brier score is claimed. Ordinary task failure, local request caps, GPU delay and generic errors are not relabeled as stale credentials or shared provider quota. This incomplete outcome coverage limits the prediction evidence.

## Calibrated claims

Each positive claim distinguishes mechanism tests, controlled real-model development, original held-out results and post-exposure repeats. Confidence describes the evidence, not a target grade. Reported local costs do not imply production savings. The coordinator exception is attributed to the user report and not represented as an independently captured official message.

Evidence: [CLAIMS.md](CLAIMS.md), [KNOWN_GAPS.md](KNOWN_GAPS.md), [evaluation/eligibility.json](evaluation/eligibility.json), [reports/local-adaptive-smoke-20261211T125341Z/summary.json](reports/local-adaptive-smoke-20261211T125341Z/summary.json).

Limits: Passing unit tests and an authored fixture does not prove robust SWE task performance. No assertion that the package earns 80 or any specific rubric score is justified.

## Explanation and engineer experience

The recommendation-first memo describes measured tradeoffs. /route exposes model, policy rule, scope, stay estimate, selected estimate and accounting status. /route off waits for idle, selects the pinned model and disables adaptive routing for parent and child. The interview decision guide extracts five genuine Best records with stay costs and provenance.

Evidence: [MEMO.md](MEMO.md), [DESIGN.md](DESIGN.md), [src/extension.js](src/extension.js#L183), [INTERVIEW-DECISIONS.md](INTERVIEW-DECISIONS.md).

Limits: A zero-dollar local stay quote means no local API fee, not free hardware or a proved saving. An interview answer must acknowledge original no-switch behavior rather than inventing a switch.

## Ownership and reproducibility

The src directory contains original Copperline extension, router, guard, gateway and child executor modules at the repository root. Harbor adapter code subclasses the installed upstream Pi adapter; upstream Pi is installed at its pinned version rather than copied into this repository. Source provenance and upstream attribution are explicit.

Evidence: [CONTRIBUTIONS.md](CONTRIBUTIONS.md), [Dockerfile.pi](Dockerfile.pi), [copperline_harbor/evaluation.py](copperline_harbor/evaluation.py), [scripts/install-plugin.sh](scripts/install-plugin.sh), [scripts/verify-submission.py](scripts/verify-submission.py).

Limits: A GitHub URL is still required. A ZIP or Git bundle does not make a private/unpublished repository visible to the grader. The final commit must exist on the submitted remote and expose src/ at that commit.

## Concrete switching evidence without overstating it

The controlled authored real-model smoke recorded frontier to economy at decision 4 after three clean turns, economy to frontier at decision 6 after two intentional command errors, and frontier to economy at decision 9 after recovery. Its summary records 10 calls and three transitions, with unload verified before the next model. It also records about 52.58 seconds of model loading within about 100.89 seconds total. This demonstrates a substantial loading tradeoff, not a savings win. See reports/local-adaptive-smoke-20261211T125341Z/summary.json and its decisions/residency journals. Source hashes in the historical summary bound the claim to that tested version.

## Evidence finding versus model quality

The original grade problems included missing support, stale evidence and insufficient interview coverage. This package addresses those presentation risks with direct links, version distinctions, raw outcomes, explicit unknowns and a multi-criterion interview guide. It cannot turn failed verifier outcomes into passes. Detail improves assessability only when it identifies real evidence and consequences. A target score of 80 is an aspiration, not a measured property of this package.

## Extended explanations available for deeper review

[docs/README.md](docs/README.md) indexes the technical companion documents. They expand request lifecycle, precise cost categories and worked examples, context contracts, accounting failure modes, evaluation methodology, reproducibility and operational consequences. Mandatory short-form DESIGN.md and MEMO.md remain concise. Frozen PREDICTIONS.md, HELDOUT.md, original raw evidence and historical reports are not rewritten for presentation.

Current versus frozen pre-run status is explicitly reconciled in [EVALUATION-STATUS.md](EVALUATION-STATUS.md). Frozen intake statements are historical, not current execution status.

Post-interview feedback corrections are tracked in [FEEDBACK-RESPONSE.md](FEEDBACK-RESPONSE.md). The now-visible six-row portal rubric and weights are recorded in [RUBRIC-CHECK.md](RUBRIC-CHECK.md), superseding earlier assumptions about separately scored prediction/ownership rows. Numeric analysis: [ECONOMICS-VALIDATION.md](ECONOMICS-VALIDATION.md).

Full user-supplied brief audit: [BRIEF-DEEP-AUDIT.md](BRIEF-DEEP-AUDIT.md). The input is preserved with a nonempty-line register under audit/. Remaining baseline, cache-identity, calibration and measurement gaps are explicitly disclosed in KNOWN_GAPS.md.

Deadline-limited evidence recovery: [FAST-EVIDENCE-RECOVERY.md](FAST-EVIDENCE-RECOVERY.md). Six omitted requests have recoverable native counts in a separate reconstruction; original metrics remain unchanged. Recorded-journal completeness does not establish complete capture of every upstream request.

Parent-tool preservation correction: [PARENT-TOOLS-FIX.md](PARENT-TOOLS-FIX.md). The final extension removes parent setActiveTools calls and rejects activeTools overrides before registration. Historical parameter files and results are preserved; their parent tool-list changes are not relabeled as compliant new runs. Child scope restrictions remain child-only.
