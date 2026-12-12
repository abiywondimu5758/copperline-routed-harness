# Validation scope and reproduction

## Validation hierarchy

A useful test report states both what was exercised and what was outside the test. This project has four evidence levels: deterministic unit tests, offline Pi/Harbor fixtures, controlled authored real-model development and prescribed benchmark outcomes. They answer different questions and cannot be substituted for one another.

| Level | What it can establish | What it cannot establish |
|---|---|---|
| Unit tests | Arithmetic, policy boundaries, path validation and default hook behavior | General model coding ability or production economics |
| Offline Harbor fixtures | Extension loads in actual container Pi and the adapter records expected lifecycle evidence | Real-model success or independent benchmark quality |
| Controlled local-model exercises | The tested model/tool path performs the authored task under recorded conditions | Generalization to the five exposed benchmark tasks |
| Original benchmark | The recorded configurations' outcomes on the exact prescribed tasks | Broad statistical superiority or a complete ledger where fields are missing |

The release recorded 43 passing JavaScript unit tests and three passing offline A/B/Best fixtures. Their evidence is in [final-release-check.json](../reports/final-release-check.json) and [harbor-ab-best-fixture.json](../reports/harbor-ab-best-fixture.json). These statements do not mean 43 benchmark tasks passed.

## Safe static check

From the repository root:

```bash
python3 scripts/verify-submission.py --commit HEAD
```

This is an offline discoverability/evidence check. It verifies required root files, local documentation links, the exact original matrix, pre-run prediction bytes and ancestry, frozen evidence hashes and privacy findings. It never runs inference. The --commit argument checks that the paths are actually committed, addressing the risk of files existing locally but being absent from the grader's checkout.

The checker intentionally permits only the recorded omitted auth.json paths to be absent. It does not grant a general exception for missing evidence. GitHub accessibility is a separate publication check, because a valid local tree does not prove that a grader can access a remote repository.

## Unit tests

```bash
npm test
```

Some tests open loopback fixture servers. A restricted environment may deny loopback binds, producing EPERM before the behavior under test runs. That is an environment limitation, not a reason to suppress the test output or report a pass. Run in an environment that permits local fixture networking. The tests use mocks and do not require paid credentials or real inference.

Useful test files include router.test.js for quote/cache/policy boundaries; policy-thresholds.test.js for signal thresholds; extension.test.js for integration hooks and default context preservation; subtask-spec.test.js and scope.test.js for child bounds; and request-accounting.test.js for receipt reconciliation. Source paths and additional evidence are mapped in the root grader guide.

## Container and adapter pins

Pi 1.8.0 is installed from its upstream package in Dockerfile.pi, based on pinned Node 24.11.1. Harbor 0.28.0 is pinned in requirements-harbor.lock. Historical platform records identify the image and adapter used for their particular fixtures. Do not interpret an old source hash as a hash of every current release file.

The README supplies the installation and run commands. Private connection settings belong outside the repository with restricted file permissions. Never place a real paid provider key in a benchmark task container. The public repository contains source and evidence, not the private SSH configuration required to reach the user's server.

## Reproducing model evaluation is a separate action

A real matrix run creates model work, consumes GPU time and can take hours. It should use a fresh round ID and preserve prior output directories. The local-only settings prohibit paid fallback and require serial residency. The reproduction command is not a background instruction to run another evaluation during a documentation review.

Do not resume the exported partial v2 snapshot under a different source commit and call it the same frozen run. Source/parameter assertions exist to prevent that. A later code revision needs a new explicit run label and its own provenance.

## Interpreting a failed validation

A missing committed src file is a packaging/publication issue. A failed hash is an evidence-integrity issue. A privacy finding must be inspected before publication. A model protocol error requires transport/tool diagnosis. A verifier reward of zero is a solution failure even if all controller unit tests pass. Keeping these failure classes separate prevents an attractive test summary from obscuring a weak task result.
