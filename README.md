# Copperline: Week 1 final

**Reviewer start:** [GRADER-GUIDE.md](GRADER-GUIDE.md) maps every full-brief criterion to source, tests, raw results and limitations. [CONTRIBUTIONS.md](CONTRIBUTIONS.md) distinguishes original work from upstream Pi/Harbor. [INTERVIEW-DECISIONS.md](INTERVIEW-DECISIONS.md) explains five real original Best decisions. The source directory is [src/](src/), at this repository root.

**Latest feedback fixes:** [POLICY-ENFORCEMENT.md](POLICY-ENFORCEMENT.md) maps every clause; [VERIFIED-SWITCH-EXAMPLE.md](VERIFIED-SWITCH-EXAMPLE.md) gives exact raw trace lines and a separate TTL boundary proof; [LATENCY-ENFORCEMENT.md](LATENCY-ENFORCEMENT.md) documents the tested stop deadline. [LAST-TRY-INTERVIEW.md](LAST-TRY-INTERVIEW.md) gives short answers tied to those records. Incomplete historical cache metrics and P1/P3 remain unresolved.

A container-only Pi routing extension, explicit policy, fresh-context subtask executor and Harbor adapter. Read RESULTS.md first: original A 1/5, B 0/5, Best 1/5. V1 is a completed post-development repeat; v2 is partial. No production-readiness or savings claim is made.

## Install and reproduce

Pinned Pi 1.8.0, Node 24.11.1, Harbor 0.28.0. Exact platform pins and image evidence are in reports/platform-pins.json and the lock files. From this repository, install the extension in pinned container Pi with:

```bash
docker run --rm --network none -v "$PWD:/project:ro" -v copperline-pi-agent:/home/node/.pi/agent --entrypoint sh copperline-pi:1.8.0 -lc 'pi install /project'
```

The named volume preserves the installed Pi package registration after this one-shot install container exits. Later manual Pi containers must mount the same volume and repository at the same /project path; Harbor uses its own isolated runtime configuration instead. This volume is dedicated to Copperline, not a mount of personal Pi credentials.

Use Dockerfile.pi and requirements-harbor.lock to build/install the pinned environment first. Host dependencies and private endpoint credentials are not included. Ollama must be reachable through the user's private tunnel. Connection settings belong outside the repository in a mode-0600 file, selected by COPPERLINE_PRIVATE_CONFIG. Never place paid credentials in a task container.

The matrix runner selects A, B and Best and the exact ID list from the committed configuration:

```bash
python scripts/run-post-development-matrix.py --execute --run-id post-development-v3 --parameters-file post-development-v2-configurations.json
```

Inspect runner --help and configuration before executing: this command runs inference and is provided for reproduction only. The package preparation did not run it. Run IDs must be new so old evidence is preserved. Source, adapter and fixture evidence are included. The Python environment must contain the pinned Harbor dependencies.

## Evidence and provenance

RESULTS.md contains the original comparison. POST-DEVELOPMENT-RESULTS.md is completed v1. PARTIAL-V2.md identifies the incomplete snapshot. runs/ and traces/ preserve recorded outcomes and receipts; reports/ contains controlled development and fixture evidence. PREDICTIONS.md and HELDOUT.md retain their original bytes. POLICY.md and policy files describe the hard constraints. DESIGN.md and MEMO.md are concise design and recommendation documents. RUBRIC-CHECK.md lists limitations rather than promising a grade.

Published reference rates support the user-reported coordinator exception for local model authors and 3x spread. Actual execution used local Qwen and GPT-OSS through Ollama, no paid provider calls. Historical reference rates are in evaluation/model-pool.json; hardware and electricity are not measured.

Final defaults preserve Pi parent context. Three historical experimental development flags are now rejected when true: experimentalContextProjection, experimentalCodingGuidance and experimentalVerificationContinuations. Recorded older experiments are not measurements of this release adjustment.

The Git bundle preserves local history and the pre-run prediction commit. FINAL-COMMIT.txt identifies the packaged source commit. The publication destination is [https://github.com/abiywondimu5758/copperline-routed-harness](https://github.com/abiywondimu5758/copperline-routed-harness). See PUBLICATION.md and SUBMISSION.md. The commit supplied with the repository link identifies the exact submission revision.

Historical release validation: 43/43 unit tests and 3/3 offline fixtures; reports/final-release-check.json is an earlier snapshot. The final-check evidence is audit/final-submission-check.json. The repository publication destination is recorded in PUBLICATION.md; no Tenx submission is performed by publishing.

Before submitting a published commit, run `python3 scripts/verify-submission.py --commit HEAD`. Then verify the same commit exposes `src/extension.js` in GitHub. The grader receives the GitHub link, not a local filesystem path or bundle URL. See SUBMISSION.md.

## Extended technical documentation

For a detailed review, use [docs/README.md](docs/README.md). It explains the complete request lifecycle, worked switch-cost arithmetic, parent/child context contracts, evaluation selection, accounting failure modes, validation boundaries and operating tradeoffs. These explanations accompany the original records; they do not change the measured result.

### Reading paths

- **Grader:** GRADER-GUIDE.md → RESULTS.md → KNOWN_GAPS.md → linked code/tests and raw jobs.
- **Implementer:** docs/ARCHITECTURE.md → POLICY.md → docs/CONTEXT-AND-SUBTASKS.md → src/ and tests/.
- **Evaluation reviewer:** docs/EVALUATION-METHODOLOGY.md → RESULTS-ACCOUNTING.md → selected-outcomes.json → each raw verifier job.
- **Interview preparation:** INTERVIEW-DECISIONS.md → docs/INTERVIEW-STUDY-GUIDE.md → relevant trace and policy line.
- **Operator:** MEMO.md → docs/OPERATIONS-AND-TRADEOFFS.md → RUNNER.md and the explicit local connection requirements.

### What completeness means here

A complete submission tree is not the same as a complete accounting ledger or a successful benchmark. The root source and required documents are committed and discoverable. The original matrix covers all 15 required pairs. Several original usage ledgers are incomplete, task pass rates are low, and exported v2 has only seven recorded trial metrics. The documentation deliberately retains those distinctions.

### Important configuration distinctions

policy.json is the versioned reference policy; runtime local configuration records resolved zero-price overrides. models.example.json is an illustrative arithmetic/test fixture, not the actual local model registry. evaluation/model-pool.json retains historical provider-price selection material; eligibility.json records the user-reported exception. Per-run configuration and source hashes are authoritative for what a historical trial actually executed.

Current versus frozen pre-run status is explicitly reconciled in [EVALUATION-STATUS.md](EVALUATION-STATUS.md). Frozen intake statements are historical, not current execution status.

Post-interview feedback corrections are tracked in [FEEDBACK-RESPONSE.md](FEEDBACK-RESPONSE.md). The now-visible six-row portal rubric and weights are recorded in [RUBRIC-CHECK.md](RUBRIC-CHECK.md), superseding earlier assumptions about separately scored prediction/ownership rows. Numeric analysis: [ECONOMICS-VALIDATION.md](ECONOMICS-VALIDATION.md).

Full user-supplied brief audit: [BRIEF-DEEP-AUDIT.md](BRIEF-DEEP-AUDIT.md). The input is preserved with a nonempty-line register under audit/. Remaining baseline, cache-identity, calibration and measurement gaps are explicitly disclosed in KNOWN_GAPS.md.

Deadline-limited evidence recovery: [FAST-EVIDENCE-RECOVERY.md](FAST-EVIDENCE-RECOVERY.md). Six omitted requests have recoverable native counts in a separate reconstruction; original metrics remain unchanged. Recorded-journal completeness does not establish complete capture of every upstream request.

Parent-tool preservation correction: [PARENT-TOOLS-FIX.md](PARENT-TOOLS-FIX.md). The final extension removes parent setActiveTools calls and rejects activeTools overrides before registration. Historical parameter files and results are preserved; their parent tool-list changes are not relabeled as compliant new runs. Child scope restrictions remain child-only.

Final implementation clarification: production extension.js physically removes the historical system-prompt/context-projection/settle-continuation implementations, in addition to rejecting their legacy flags. Parent context hooks return no replacement. Historical development helpers and artifacts are retained separately for provenance. Current prediction reporting contains only the observed P2 partial score, with P1/P3 explicitly unresolved and no hypothetical full-score result.
