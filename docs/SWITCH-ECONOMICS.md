# Switch economics, cache assumptions and counterfactuals

## The decision is about the next request

Comparing model list prices alone is insufficient. A next call may include a large reused prefix, newly added input and forecast output. A warm prefix on the current model may be cheaper than reconstructing that prefix on a different model. Conversely, a larger output forecast can make the cheaper-output model attractive despite cold-prefix cost.

The implementation in [router.js](../src/router.js) uses four disjoint token categories:

`cost = (uncached_input × input_rate + cache_read × read_rate + cache_write × write_rate + output × output_rate) / 1,000,000`

Rates are dollars per million tokens. A token assigned to cache write is not also assigned to uncached input in this model. Provider adapters must normalize their actual billing contract into disjoint categories; a provider's field called input cannot automatically be assumed to include or exclude cached tokens.

## An explicit illustrative calculation

The following is a reproducible arithmetic example using [models.example.json](../models.example.json), not a claim about paid evaluation rates. Prefix is 60,000 tokens, new input is 1,000 tokens and output forecast is 100 tokens.

| Choice | Categories | Illustrative next-call cost |
|---|---|---:|
| Stay on warm frontier | 60,000 reads at 0.30/M; 1,000 new input at 3/M; 100 output at 15/M | $0.02250 |
| Switch to cold economy | 60,000 writes at 0.40/M; 1,000 new input at 0.40/M; 100 output at 1.60/M | $0.02456 |

Under these assumptions, switching would cost $0.00206 more for the next call, although economy has a lower headline input price. The test named “warm frontier can be cheaper than cold economy despite cheaper base price” exercises this case in [router.test.js](../tests/router.test.js).

Now hold input assumptions fixed and increase forecast output to 500 tokens. Staying costs $0.02850; switching costs $0.02520, a forecast difference of $0.00330 in favor of economy. The output-forecast test covers this reversal. This is sensitivity analysis, not a measured production saving.

## What establishes cache warmth

A prior estimate never establishes a cache hit. The router records model-specific cache state after observed read/write usage and uses a conservative TTL. A hit on one model is not transferred to another. At the TTL boundary, the prefix becomes cold. A Pi compaction event clears the router's cache assumptions because the prompt representation has changed.

This cache model is deliberately simpler than a complete provider cache implementation. It does not prove exact prefix identity across every provider-side representation. Cache minimum size, write/read charging, provider TTL behavior and tool formatting must be supported by the actual adapter contract. Unknown provider cache fields are not silently converted into a claim that caching worked.

## Quote, actual and drift

The decision stores stay, proposed and selected quotes before execution. The eventual receipt stores attributable actual usage. Drift can arise because forecast output differs from actual output, the prefix approximation is inaccurate, a cache assumption fails, tool serialization adds input, or the response fails before complete usage arrives.

A defensible explanation identifies the changing term. “The estimate was wrong” is less useful than “the output forecast was smaller than the generated output” or “the supposed warm prefix expired before the request.” When the raw ledger is incomplete, the magnitude of drift cannot be reliably computed; unknown must remain explicit.

## Pinned-A counterfactual

The receipt's pinned-A value is a price-based counterfactual estimate using observed token totals under its stated assumptions. It is not a separately executed pinned-A request with identical hidden state. Different models may generate different tool calls, output lengths and future prefixes, so repricing the observed trajectory is not a causal estimate of what A would have done.

The implementation labels this an all-input-uncached estimate. It must not be presented as a measured invoice reduction or a matched experimental baseline. The actual A benchmark is separately recorded; it still does not create a paired per-call counterfactual for Best's hypothetical trajectory.

## Actual local execution and historical reference rates

The recorded deployment used local Ollama with zero API fees. Both models therefore have zero actual API price, and their actual cash-price ratio is undefined rather than three. The historical published reference comparison supports only the user-reported coordinator exception described in [eligibility.json](../evaluation/eligibility.json).

Hardware, electricity, model loading and engineering effort remain real costs but are not measured in dollars here. The controlled adaptive smoke showed substantial model-load time. Monetary quotes at zero cannot by themselves justify switching; quality, scope and operational constraints still matter. No measured savings percentage is claimed.
