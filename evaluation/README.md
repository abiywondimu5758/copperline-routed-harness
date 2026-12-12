# Evaluation configuration and historical price material

## Actual execution

The recorded comparison ran Qwen3.8 27B and GPT-OSS 20B locally through Ollama, not through paid hosted APIs. Actual API fees were zero; hardware and electricity were unmeasured. evaluation/eligibility.json records the user's confirmation that the coordinator approved different local model authors for the provider requirement and published reference prices for the three-times comparison. The direct coordinator message was not independently captured.

A and B pin their baseline models; Best uses the named signals engine. evaluation/configurations.json describes the original common bounds. Post-development configuration files describe subsequent exposed-task rounds. Their efforts or other settings must not be assumed identical to the original cohort. Per-run manifests and resolved runtime policy are the authority for what was executed.

## Historical selection material

model-pool.json and pi-models.staged.json preserve the earlier hosted selection and registry template. Their “not enabled” staging labels refer to that hosted candidate stage, not to whether the later local evaluation occurred. They are not the live local server registry. Do not copy staged hosted keys or provider settings into a zero-spend execution environment.

The archived selection rates were A input $0.99/M and output $1.49/M, versus B input $0.17/M and output $0.36/M. These imply approximately 5.8235 times input and 4.1389 times output spread. They are historical selection values, not a fresh price quote, measured local cost or provider invoice. Actual zero-versus-zero API fees do not define a price ratio.

The original source references are preserved in model-pool.json. This README makes no claim that those hosted offerings, limits or trial terms remain current. Hosted inference is not needed to inspect or reproduce the offline checks, and no paid fallback is authorized.

## Frozen evaluation inputs

heldout-manifest.json fixes the exact five shared task IDs and the prediction commit. predictions.json and root PREDICTIONS.md preserve the original three probabilities and their event definitions. They must not be rewritten after viewing task outcomes. HELDOUT.md is likewise byte-checked against its pre-run version.

Original outcomes are selected explicitly in runs/final-v2/selected-outcomes.json. Completed post-development v1 and partial v2 are separate evidence. Read root RESULTS.md, RESULTS-ACCOUNTING.md and docs/EVALUATION-METHODOLOGY.md for denominators, unknown usage and the limits of comparison.

## Reproduction and interpretation

Run the offline submission checker before publishing. A real matrix run requires the pinned Harbor/Pi environment, external private local connection settings and a fresh explicit round ID. A planning command or a JSON approved flag is not evidence that an execution succeeded. Native journals, verifier output, cleanup and exact source revision must support any resulting claim.
