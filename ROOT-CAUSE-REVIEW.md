# Why the evaluation stayed at 1/5, and what was fixed

The original and post-development results remain A 1/5, B 0/5, Best 1/5. Improvements on short development exercises did not establish that the agents implemented the full behavior required by these larger repositories. Both evaluation rounds remain unchanged.

## Task diagnosis from recorded outputs

| Failed task | Observed failure | General development fix |
|---|---|---|
| Hermes | Four onboarding/key-synchronization checks still failed. The agent did not establish the requested readiness and immediate environment behavior; Best also exhausted its time budget. | Require a full issue-to-test checklist, distinguish behavior from interface constraints, and test configuration/environment effects, not just a new function or final claim. |
| pyinfra | The proxy-channel change was present, but two configuration-timeout propagation checks failed; eleven connector checks passed. | Trace resolved configuration through every layer, defaults/overrides and alternate call paths. Validate propagation on a new offline dispatch library. |
| Copier | Six cleanup checks passed, but interruption during initial cloning still leaked a temporary directory. Transport interruption and Best's agent timeout also occurred. | Test ownership and cleanup on normal return, ordinary exception and BaseException interruption before initialization finishes. |
| ytmusicapi | The agent implemented an enum/interface feature and missed the requested pagination behavior. The verifier also had missing-auth and live-service errors: three failures, 22 passes, 14 errors in the inspected output. | Treat the original issue and interface as simultaneous obligations. Validate continuation handling on deterministic injected providers without credentials or external services. Do not reinterpret environmental errors as a pass. |

These findings use the captured task instructions, agent outputs and verifier output. No reference solutions were used, and no evaluated task repository was patched during this development work.

## Accounting diagnosis

Only 4/15 post-development metrics reconciled completely. Ten trials have complete existing raw gateway receipts, so six incomplete reports had usable raw counts that the routing totals omitted. The routing receipt tracked decisions but omitted auxiliary/maintenance/compaction requests and could precede late requests. Aborted agent turns could also have completed gateway generations. Complete existing journal rows alone do not prove that no in-flight request was lost; originals remain unchanged.

Other gaps were genuine unknowns: native GPT-OSS tool-parser failures and a tunnel interruption returned no usable upstream counts. The local request-cap rejection was also mislabeled as provider quota, although it rejected before upstream dispatch. A local call cap is not the shared-quota incident from the project predictions.

### Implemented accounting fixes

- Account from all raw parent/maintenance/child request journals, not only routing decisions. Count each unique request ID once.
- After the gateway queue drains during shutdown, write final-accounting.json with totals, known/unknown request counts and SHA-256 for every usage journal. Harbor verifies hashes, IDs and totals before accepting completeness.
- Emit settled receipts as well as intermediate agent-end receipts. Final sealed accounting remains authoritative for late auxiliary work.
- Keep successful-generation usage even when its response cannot be parsed into a tool call. Usage completeness and task success are separate.
- Local request-limit refusals have explicit known-zero upstream usage and local_request_limit classification. Genuine unknown upstream usage remains unknown.
- Return a non-auto-retryable gateway 422 for outcomes needing reconciliation, retaining the actual upstream status in the journal. This avoids blind compatible-client 429/5xx replays. Authentication/permission statuses remain explicit. No provider fallback is introduced.

The old metrics are not retroactively rewritten. reports/root-cause-diagnosis.json is a separately labeled read-only audit.

## Tool and coding-workflow fixes

- Normalize only the exact exposed tool name or its functions namespace; validate argument objects/JSON strings. An unavailable tool never becomes an alias for a real command.
- GPT-OSS requested a nonexistent repo_browser.print_tree tool in the experimental transport. A read-only error-feedback tool now explains the refusal; after three such errors the task stops. It executes no command and takes its available-tool list from the actual registry.
- The structured-JSON transport experiment did not solve compatibility and remains disabled in the final development runner. Native declared tools plus validation and bounded feedback are the validated path. Server-side parser failures remain possible; they are reported with unknown usage rather than hidden or automatically retried.
- Detect shell-based source edits when deciding whether verification is stale. Detect assertion/failed-test text even if a test wrapper exits zero.
- Require testing the whole behavioral issue plus interface, configuration precedence, forwarded calls and early interruption. Tests must exercise behavior rather than change expected outputs to match an implementation.

## Development validation

Two new authored Python exercises reproduce the failure families without reusing evaluated repositories or reference solutions:

| Model | Dispatch, configuration and lifecycle | Pagination plus interface |
|---|---:|---:|
| Qwen3.8 27B | 18 checks passed | 10 checks passed |
| GPT-OSS 20B | 18 checks passed | 10 checks passed |

All four selected successful cases have complete sealed request accounting with zero unknown-usage requests. Qwen's pagination case reached its local call cap even though external code acceptance passed; this limitation is retained. See reports/root-cause-validation-review.json for selected evidence, all failed/invalid development rounds, token totals and journal hashes. These are repeated development exercises, not an unbiased new benchmark or proof of a higher five-task pass rate.

An initial test image lacked Python, then its minimal installation lacked the required standard library. Those rounds are explicitly infrastructure-invalid; they are not model-accuracy results. The corrected image uses Python 3.11.2, preserves Pi 1.8.0, and executes verifiers offline. Seed assertions must run and fail on a code assertion before inference begins. Image build logs and unsuccessful protocol experiments are retained.

API inference spend remained $0. Hardware/electricity were not measured. Real models were serialized and unloaded between cases. Original 548-file evidence hashes and 462 post-development evidence blobs were verified unchanged. No new held-out evaluation or platform submission was performed.
