# Request accounting and failure analysis

## Why request identity matters

A single agent task can create parent calls, child calls and maintenance activity. A final assistant message is not necessarily a complete record of all provider work. The request journal and reconciliation layer identify requests separately so repeated, missing or unattributable work can be detected.

The latest development accounting code writes a final seal after the gateway queue drains. The evaluation measurement checks the recorded IDs, totals and seal rather than assuming a normal process exit proves complete usage. This improves measurement discipline, but it does not reconstruct usage that the upstream server never returned.

## Known zero, unknown and partial subtotal

These meanings must remain distinct:

- Known zero: evidence establishes that a category consumed zero units, or deployment pricing establishes no API fee.
- Unknown: the required provider field, compatible receipt or completed request outcome is absent.
- Partial subtotal: some known records can be summed, but unresolved requests mean the subtotal is not a complete task total.

For example, zero API fee from local inference does not imply zero generated tokens. An empty model-mix object can mean the ledger lacks attributable completions, not that no work occurred. A model-generated claim of completion cannot fill missing native usage fields.

## The observed adapter-loss failure

Original A records include length-terminated responses whose native counts existed but were rejected by the earlier receipt handling. This is a usage-adapter loss, matching prediction P2's contract rather than a stale credential or quota incident. Evidence is summarized in [accounting-review-A.json](../runs/final-v2/accounting-review-A.json).

The engineering response was to strengthen raw request journals, acceptance of attributable completion categories, reconciliation and final accounting seals. The original incomplete totals remain incomplete. Backfilling the original measured result with a later implementation's assumptions would erase the very failure the evaluation exposed.

## Protocol failures and retry discipline

A native model/tool parser may fail before a usable tool response is returned. Some such failures have unknown usage. Retrying automatically can multiply work while still leaving incomplete counts. Later development makes certain gateway parser failures non-retryable to avoid blind client replay and retains the upstream status for diagnosis.

Unknown tool names are not treated as arbitrary shell aliases. The protocol-error tool executes no command and gives bounded feedback; repeated unsupported-tool behavior can halt the loop. This makes failure explicit rather than pretending the requested operation succeeded.

A non-retryable protocol response is not a proof that all server computation stopped immediately, nor a cure for model coding quality. The raw request and cleanup state still matter.

## Authentication, quota and availability are different incidents

A 401 can indicate authentication trouble; a generic task timeout does not prove stale credentials. A provider quota incident requires evidence about shared account capacity; a local request cap or a GPU loading delay does not prove it. A compatibility example in a fixture is not evidence that the same incident occurred in the original benchmark.

These distinctions are why P1 and P3 remain unresolved for full-window prediction scoring. The partial P2 squared error is (0.15 - 1)^2 = 0.7225, with only one of three events resolved. Calling that a complete Brier score would overstate coverage.

## Cleanup and interrupted runs

A successful cleanup record means the workflow observed its expected cleanup condition at that time. It does not prove another user cannot later load a model. Where a cleanup failed or a tunnel interrupted the process, the failed record is preserved and a later independent reconciliation is recorded separately.

For local serial operation, the gateway unloads the previously resident model and checks empty residency before loading another. This is stronger than merely asking for one request at a time, but still depends on connectivity and the server's reported residency state. It is not a global lock across all users.

## Root-cause priorities

The remaining weaknesses span native parsing, failure-path accounting, context limits and coding quality. Passing a small independently authored exercise can show a specific repair works. It cannot establish that every failing SWE task now passes. The current recommendation is to maintain explicit unknowns and continue independent diagnostic testing rather than transform weak benchmark evidence into stronger prose claims.
