Current context/quality development update: see CONTEXT-QUALITY-DEVELOPMENT.md and reports/context-quality-development-review.json. Both models passed two authored development cases with the documented narrower toolset; failed rounds are retained and original held-out scores are unchanged.

# Post-evaluation development review

The frozen evaluation source was `6822a3a032cf4848bc91c781890b7c5bf6e9a177`. Sanitized outcomes and raw evidence were committed as `78b0cb4` before these changes. All 548 recorded evidence-file hashes were checked unchanged. The first valid model-performance outcomes are A 1/5, B 0/5 and Best 1/5. Inference-free infrastructure recoveries are explicitly labeled, with originals retained. See RESULTS.md and reports/development-failure-diagnosis.json.

## Diagnosis

- Six A/Best responses ended with `length`. Native token counts were supplied, but our gateway required `done_reason=stop`, incorrectly rejecting otherwise usable accounting. A length termination also ends Pi's current response; fixing accounting alone does not complete the coding task.
- B Hermes and B FuseSoC exhausted the 1800-second agent limit while shell pipelines waited. Operational process checks showed grep/head waiting, not an ongoing inference request. A shell call had no enforced default deadline.
- A Hermes reached the conservative 16K context guard. The guard prevented another oversized request, but ended work before verifier success. This is a real capacity limitation; it was not removed or raised after seeing results.
- B Copier recorded a gateway request failure followed by an aborted response. The redacted error does not establish its upstream cause. No credential, quota or model-quality explanation is inferred from a generic 500.
- A Copier, B pyinfra, B ytmusicapi and Best pyinfra reached normal response termination but failed verification. Normal termination and successful edits do not establish a correct patch. We did not inspect reference solutions or hidden verifier tests to create task-specific fixes.
- Best made no physical model switches, and no configuration delegated a child on these tasks. Cooldown, pressure and conservative scope-floor behavior kept Best on Qwen. The held-out evidence does not establish a routing advantage. We have not weakened scope safeguards to force a favorable model mix.

## Changes validated on separate development cases

1. Separate usage completeness from generation completeness. A terminal `length` response with valid native counts now has complete usage accounting and `generationComplete=false`. Missing counts, unfinished responses, unknown finish reasons and invalid cache counts remain incomplete. Savings claims remain disabled.
2. Enforce a default 30-second shell deadline, a 120-second upper bound, and the remaining task deadline. Shorter explicit limits are preserved. An exhausted task blocks a new shell call. The hook changes only the timeout, not command content, and records its deadline metadata.
3. Preserve the original system prompt and append generic execution guidance: bounded repository searches, no stdin-waiting commands, concise responses, focused checks and scoped fresh-context subtasks when useful. This is guidance, not proof of improved model accuracy or automatic context recovery.

## Validation and limits

- 29 JavaScript tests passed, including actual extension hook mutation and length-response accounting boundaries.
- 7 Python adapter/runner tests passed.
- Real pinned Pi 1.8.0 ran an authored hung-shell test in a network-disabled container. The one-second deadline fired in approximately 1.02 seconds and a subsequent command succeeded.
- All authored offline Harbor A/B/Best integration fixtures passed after the changes. These use scripted model responses and are not new held-out outcomes.
- Development inference requests: zero. Paid API inference spend: zero. No simultaneous real models were loaded by development tests.

The 16K hard stop, response-length task interruption, absence of held-out delegation/switching, and underlying coding accuracy remain limitations. These development fixes have not been rerun on held-out tasks and cannot be advertised as increasing their pass rate. Further model-quality evaluation needs separate development tasks.
