# Short answers tied to this revision

Use these descriptions only for a submission containing policy 0.1.1. Earlier submitted commits did not enforce the new latency deadline. Exact references are in POLICY-ENFORCEMENT.md and VERIFIED-SWITCH-EXAMPLE.md. These answers distinguish observed execution from offline arithmetic.

## How did Estimate/decide select the cheaper model?

Router.decide quotes the next call for both staying and switching. estimate separates uncached input, cached reads, cache writes and forecast output. The quote uses each model's last observed cache timestamp and lifetime. It then checks scope, progress, confidence, cooldown, minimum saving and remaining budget before applying a model.

One reproducible TTL example has a 60,000-token prefix, 1,000 new input tokens and 100 forecast output tokens. With a 300-second TTL, cache age 299,999 ms gives a $0.02250 frontier stay quote versus $0.02456 for cold economy, so we stay. At age 300,000 ms, the frontier cache expires, the stay quote becomes $0.22950, and economy qualifies. This is an offline test using illustrative rates, not a billed provider run.

The actual controlled run is decision 4 at decisions.jsonl line 9, matched to ollama-4 at parent.jsonl line 4. It switched after three clean turns, forecasting 1,503 prefix and 2,048 output tokens. Both quotes were $0 under the local policy. Its TTL was zero, so that real switch demonstrates the signal path, not a priced saving or a TTL transition.

## How does each policy rule choose model and effort?

The engine only advises. Router.decide checks allowed model and finite confidence of at least 0.8, then trusted scope: auth/payments and unknown scope require tier two in adaptive mode. Two command failures, one failed test or three stalled turns create pressure. A downgrade needs three clean progress turns and the configured minimum saving, which is $0.001 in the reference policy. An incomplete raw receipt holds a downgrade.

The controller blocks a forecast above the remaining task budget rather than lowering the required tier. Reference budget is $2; actual local execution explicitly sets it to $0, with zero prices and zero minimum monetary saving. Effort must be supported by the chosen model; sensitive or pressured adaptive calls use high where available. The extension applies explicit baseline efforts and configured effort floors before setThinkingLevel.

Policy 0.1.1 also enforces latency as a stop deadline: 30 seconds reference, 180 seconds resolved local. The Pi watchdog aborts and halts; the local gateway shares one deadline across queue, inventory, residency and generation, with no replay or fallback after expiry. /route explains the result and /route off pins the configured model. Fresh children have bounded scope, reservation and deadline. POLICY-ENFORCEMENT.md maps these clauses to exact functions, including the explicitly configured fixed B baseline exception.

## What does a child receive, and what do the two compactions change?

A child gets a fresh Pi process, its written objective, supplied context, acceptance criteria, allowed paths and a snapshot of those files, plus Pi's own system and tool context. It does not inherit the parent conversation. Information the child needs from that conversation must be written into its specification.

Pi session compaction summarizes the parent's working conversation. Copperline leaves that transformation to Pi and responds to session_compact by clearing router cache assumptions. Router.compact itself only clears the cache map: it does not summarize or replace messages, reset progress signals, or erase accumulated costs.

A model switch can lose provider-specific thinking and cache compatibility. A fresh child is cold for estimating purposes. Its proposed edits return to the parent, where path and snapshot hashes are checked before application; applying edits does not establish that acceptance tests passed.

## What remains unresolved?

The historical matrix is still A 1/5, B 0/5 and Best 1/5. Recovered native counts are separately sourced, but some cache partitions and complete request capture remain unverified. P2 occurred, giving squared error 0.7225; P1 and P3 remain unresolved under their frozen definitions, so there is no complete Brier score. A new deadline test or clearer documentation does not change those observations.
