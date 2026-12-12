# Operational behavior and tradeoffs

## Starting recommendation

Use Copperline as an inspectable research prototype. The current evidence does not justify enabling adaptive routing for reliability-sensitive production work on the assumption it improves quality or saves money. The practical default for such work is to pin A with /route off until independent evidence supports a different choice.

## What an engineer sees

The /route command exposes the latest controller explanation: selected model, policy rule, scope, estimates and accounting state. This is useful when a cheaper-model recommendation is refused by a floor or when incomplete usage holds a downgrade. An engineer should not have to infer the rule from a final answer alone.

/route off waits for idle and resolves the pinned model through Pi's registry before disabling adaptation. If the model cannot be selected, the command fails instead of falsely announcing a completed change. Children inherit pinned behavior so delegation cannot silently re-enable economy routing. /route on is an explicit subsequent action.

## Strong scope floors can reduce adaptation

Sensitive and unknown scope require the configured higher tier. This is intentional: task text cannot downgrade an operation that the trusted path inventory classifies differently. However, broad inventories containing unrelated sensitive paths may conservatively retain the stronger model even for ordinary work.

The original Best cohort's absence of cross-model handoffs is therefore a real behavioral result to explain, not a fact to hide. A future improvement could narrow trusted scope evidence through an auditable mechanism. It must not simply trust a ticket's claim that a change is harmless.

## Serial model residency

The user's hardware requirement was one model at a time. The transport serializes its requests, unloads the resident model before loading another, and verifies reported empty residency. This can prevent concurrent residency within the controlled workflow but introduces cold-load latency.

The controlled adaptive smoke recorded ten calls and three transitions, with about 52.58 seconds of model loading in about 100.89 seconds total. That authored result is an operational warning: loading can dominate a short task. It is not a benchmark-wide latency average and not a reason to assume zero-dollar API prices make switching free.

## Limits of controller confidence

Engine confidence is an advice field checked against the policy threshold. It is not a calibrated probability that the generated patch will pass. Likewise, a clean progress streak means the observed loop made progress without the tracked errors; it is not equivalent to independently verified correctness.

Policy 0.1.1 enforces the latency target as a cancellation deadline and halts later dispatch after expiry. It does not predict model speed or guarantee completion; see ../LATENCY-ENFORCEMENT.md. Budget quotes are forecasts. Native usage can remain unknown after errors. These limitations constrain the recommendation even when the controller's decisions are internally consistent.

## Deployment boundary

The implementation is designed for container Pi and explicitly supported local inference. It does not provide a generalized paid-provider failover service, a durable distributed request queue, a global server lock or an independently hardened child sandbox. Private tunnel and deployment settings are kept outside the public repository.

A deployment owner still needs server access control, resource monitoring, a supported model/tool protocol, adequate context capacity and operational recovery procedures. None of those responsibilities disappears because the extension records JSONL traces.

## What would change the recommendation

The next persuasive evidence would be independent development tests that eliminate protocol/accounting failures, followed by a clearly labeled evaluation on suitable new tasks with complete receipts and enough actual handoffs to study routing. A useful claim would need measured quality, latency and cost tradeoffs, not merely a longer explanation of the existing low pass counts.
