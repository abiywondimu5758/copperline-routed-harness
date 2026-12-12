# Harbor runner: current operation and evidence

## Status and source boundary

The original A/B/Best matrix has been run and retained. Completed post-development v1 is a separate exposed-task repeat. Exported v2 is partial with seven recorded metrics, and its active/unstarted remainder is not a completed matrix. The public repository contains this snapshot; it is not a live mirror of any continuing background run. Eligibility is approved according to the user-reported coordinator exception in evaluation/eligibility.json.

The documentation distinguishes the current release default from older measured revisions. The release disables experimental parent-context transformations by default. No original or repeated quality result is relabeled as a result from that final adjustment. No new inference is required to read or validate this submission.

## Pinned components

Use Harbor 0.28.0 from requirements-harbor.lock and Pi 1.8.0 installed inside the Dockerfile.pi container. Historical reports identify the Python/image versions used for their particular runs. The evaluation subclass is copperline_harbor.evaluation:CopperlineEvaluationPi, built on Harbor's upstream installed Pi adapter. Fixture-specific adapter reports describe their own tested integration revisions.

## Read-only planning

```bash
python scripts/harbor-matrix.py --plan --configuration all --ids-file HELDOUT.md
```

This builds the planned configuration without inference. It is not a new evaluation. A, B or Best can be selected by --configuration. The runner rejects an IDs file whose bytes differ from the unchanged shared HELDOUT.md. Read its output as a plan, not evidence that every planned trial succeeded.

## Offline integration fixture

```bash
python scripts/harbor-matrix.py --fixture
```

This runs the authored A/B/Best integration fixture in Docker with scripted model responses and no real inference. Docker and the pinned Harbor Python dependencies must already be available. Fixture outcomes belong in reports/, not in the original benchmark table. Network-none applies to the authored fixture, not a claim that every benchmark task runs without its own required environment networking.

## A new post-development round

```bash
python scripts/run-post-development-matrix.py --execute --run-id post-development-v3 --parameters-file post-development-v2-configurations.json
```

This is a real-inference reproduction command, not an instruction executed during documentation preparation. It requires the external private connection file, server availability, empty verified residency, reviewed committed source and an unused round ID. If v3 already exists, deliberately choose a later accepted run ID. Do not reuse an existing directory to overwrite failed evidence.

The post-development runner iterates all three configurations over the same five IDs, keeps concurrency at one and disallows automatic retries. The parameters file is resolved only under evaluation/. The initial execution manifest records source and parameter hashes. --resume only continues a compatible recorded run under the exact asserted revision/parameters; it does not turn the exported snapshot into a compatible run on arbitrary new source.

The original first-run entry point remains available in scripts/harbor-matrix.py for inspection. Do not rerun it under the historical final-v1 ID or characterize exposed tasks as new blind evidence.

## Configuration interpretation

Original A uses Qwen with its fixed baseline effort; original B uses GPT-OSS with its recorded fixed effort; Best uses signals under policy. Later post-development parameters can differ, including B's effort floor, so use each execution manifest rather than assuming all rounds are identical.

Recorded common limits include a 16k local context window, output cap, request cap, task timeout, single sample, no paid fallback and serial residency. Limits are configuration choices, not proofs they are optimal for the benchmark. policy.json is resolved with explicit local zero-fee overrides; its reference dollar budget is not authority to spend money.

## Raw artifact structure

Each round records execution.json and an append-only ledger. Started, finished and error events preserve ordering. Each completed pair has metrics and a raw Harbor job with verifier outputs and agent/runtime artifacts. traces/ contains exported decision JSONL where recorded. The original selected-outcomes.json resolves setup-recovery locations explicitly.

A task receipt is not the verifier. Raw native usage and request identities are checked separately from reward. Incomplete receipts remain incomplete even when the verifier supplies a definite task result. A cleanup failure remains visible even if a later independent reconciliation observes empty residency.

## Privacy and integrity

Private settings are read from a restricted file outside the repository. No private endpoint is required in a checked-in command. Never scrub a live run tree concurrently with its writer. Perform redaction in an isolated finished export, then audit and hash it. The published snapshot omits specified auth.json artifacts; its frozen evidence check makes that exact exception visible and still requires all other hashes to match.

Before publishing a new source revision, run python3 scripts/verify-submission.py --commit HEAD. This validates the repository tree and evidence without inference. The publication workflow additionally audits reachable history and verifies public source access. Neither a push nor a passing local checker submits anything to Tenx.

See docs/VALIDATION-AND-REPRODUCTION.md and docs/EVALUATION-METHODOLOGY.md for the interpretation limits of each check.
