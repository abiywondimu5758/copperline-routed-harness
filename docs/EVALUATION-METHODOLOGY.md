# Evaluation design, provenance and interpretation

## Question and configurations

The evaluation asks whether the named adaptive engine provides a useful quality/cost tradeoff relative to a strongest-model baseline and a cheapest-model baseline on the shared task list. A, B and Best are configurations, not three new providers. A pins the stronger model, B pins the cheaper model, and Best runs the selected signals engine under the policy.

The five task IDs remain unchanged in [HELDOUT.md](../HELDOUT.md) and the machine manifest. Each configuration must have a recorded outcome for every task. The primary matrix therefore has 15 distinct task/configuration pairs. A configuration must not silently omit its failed tasks or substitute an easier benchmark dataset.

## Evidence cohorts

| Cohort | Interpretation | Where to inspect |
|---|---|---|
| Original valid model-task outcomes | Primary recorded comparison, with explicit infrastructure-only selection | [selected-outcomes.json](../runs/final-v2/selected-outcomes.json) |
| Completed post-development v1 | Repeated exposed tasks after development, not blind evidence | [POST-DEVELOPMENT-RESULTS.md](../POST-DEVELOPMENT-RESULTS.md) |
| Partial post-development v2 | Seven recorded trial metrics in the exported snapshot, not a full matrix | [PARTIAL-V2.md](../PARTIAL-V2.md) |
| Authored development exercises | Tooling, coding and protocol investigations outside primary result tables | reports/ and local-testing/ |
| Offline Harbor fixtures | Integration checks with mock responses, not real-model quality | [harbor-ab-best-fixture.json](../reports/harbor-ab-best-fixture.json) |

A run directory's historical name is not sufficient to determine its meaning. In particular, runs/final-v2 contains the original valid comparison selected after explicitly disclosed setup recovery; it is distinct from runs/post-development-v2. Use the manifests and labels rather than inferring chronology from a short directory name.

## Infrastructure selection and preservation

Some initial attempts failed during setup without inference. Their records are retained, and the selected outcome manifest points to the explicitly designated replacement raw job. This is not permission to keep retrying a model failure until it passes. The distinction depends on evidence that the failed setup did not execute the model task.

Original model failures remain failures. Post-development improvements never overwrite the original verifier outcome. The export check verifies the original frozen evidence hashes, with only explicitly recorded authentication-artifact omissions for privacy. Historical hashes are preserved so the omission is visible rather than disguised as an unchanged complete export.

## Metrics and denominators

Pass count uses all five prescribed tasks per configuration. A reward or pass status comes from the retained verifier outcome, not from a model's final answer or a router receipt. Per-task wall time includes the observed task interval. Delivered-call latency uses recorded attributable call durations; calls lacking usable timing are not counted as zero.

Token accounting completeness is a separate property from task correctness. A passing task can have incomplete usage evidence. A failing task can have complete accounting. Combining the two into a single success flag would hide whether the implementation failed to solve the task or failed to measure it.

Cost per passed task is zero local API dollars divided by the pass count when that count is positive. It is undefined for a configuration with zero passes. This does not establish that local computation has zero total economic cost. Cache hit rate requires compatible cached/total input counts; unknown splits cannot justify a complete aggregate cache claim.

## What the original results say

A passed 1/5, B passed 0/5 and Best passed 1/5. A and Best passed the same FuseSoC task. This does not show an adaptive quality gain. Original complete accounting is only 2/5 per configuration. There were no observed original cross-model handoffs or child delegations.

The completed v1 repeat had the same pass counts. V2 is partial and is not averaged into an apparently complete comparison. No general success probability or statistically established superiority is inferred from five tasks and exposed-task repeats.

## Why later testing cannot restore blindness

After task outcomes have been inspected, another run on those tasks is a development-informed repeat even if no task-specific solution is inserted. Independent authored development exercises provide useful diagnostics, but they do not make the later held-out repeat independent of prior exposure. The original predictions, original results and new source revisions must remain distinguishable.

## Release-source boundary

The final release disables experimental parent-context transformations by default to honor the brief. Offline and unit tests validate that boundary. The original and repeated quality scores are not relabeled as scores from this final adjusted revision. A future new evaluation would require its own explicit label and preserved provenance.
