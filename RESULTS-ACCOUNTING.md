# Original per-task accounting detail

This supplement expands RESULTS.md without mixing authored development tasks into the primary evaluation. Token quantities are reported as known only for trials with complete accounting. Partial numeric subtotals in raw files are not promoted to complete totals. Actual local API fees are zero for uncached input, cached input and output; this is a deployment fee basis, not evidence of complete token capture.

| Config | Task | Complete | Input total | Uncached input | Cached input | Output | Delivered-call median seconds | Model mix |

|---|---|---|---|---|---|---|---|---|

| A | copier-org__copier-2646 | True | 132262 | 9742 | 122520 | 3925 | 7.052 | {"qwen3.8:27b": 16} |

| A | nesquena__hermes-webui-330_interface | True | 28991 | 10479 | 18512 | 862 | 8.044 | {"qwen3.8:27b": 5} |

| A | olofk__fusesoc-776_interface | False | unknown | unknown | unknown | unknown | 8.292 | {"qwen3.8:27b": 11} |

| A | pyinfra-dev__pyinfra-1679_interface | False | unknown | unknown | unknown | unknown | 16.304 | {"qwen3.8:27b": 7} |

| A | sigma67__ytmusicapi-909_interface | False | unknown | unknown | unknown | unknown | 6.852 | {"qwen3.8:27b": 9} |

| B | copier-org__copier-2646 | False | unknown | unknown | unknown | unknown | None | {} |

| B | nesquena__hermes-webui-330_interface | False | unknown | unknown | unknown | unknown | 12.406 | {"gpt-oss:20b": 1} |

| B | olofk__fusesoc-776_interface | False | unknown | unknown | unknown | unknown | 3.484 | {"gpt-oss:20b": 5} |

| B | pyinfra-dev__pyinfra-1679_interface | True | 16381 | 4697 | 11684 | 1973 | 5.678 | {"gpt-oss:20b": 5} |

| B | sigma67__ytmusicapi-909_interface | True | 36921 | 6395 | 30526 | 1773 | 3.079 | {"gpt-oss:20b": 8} |

| Best | copier-org__copier-2646 | False | unknown | unknown | unknown | unknown | 6.5025 | {"qwen3.8:27b": 12} |

| Best | nesquena__hermes-webui-330_interface | False | unknown | unknown | unknown | unknown | 8.19 | {"qwen3.8:27b": 5} |

| Best | olofk__fusesoc-776_interface | True | 126416 | 7679 | 118737 | 2807 | 4.918 | {"qwen3.8:27b": 19} |

| Best | pyinfra-dev__pyinfra-1679_interface | True | 60301 | 8011 | 52290 | 2079 | 9.156 | {"qwen3.8:27b": 9} |

| Best | sigma67__ytmusicapi-909_interface | False | unknown | unknown | unknown | unknown | 6.495 | {"qwen3.8:27b": 9} |

## Recompute and interpret

Source: runs/final-v2/selected-outcomes.json rows, which identify each raw Harbor job. Per-task wall seconds and switches are in RESULTS.md. LLM-call latency summarizes only delivered calls with a recorded latency; failed calls without timing are not silently added as zero. Model mix is the observed recorded mix, which can be empty if no attributable receipt survived. See the raw native journal to investigate partial records.

A and Best each passed only the FuseSoC task. Equal pass counts are not proof of equivalent general performance. These five prescribed tasks are a small sample. No confidence interval or general population success estimate is claimed. The original comparison contains no demonstrated model handoff, so switching overhead cannot be inferred from its task averages.

## Why cost per pass is limited

For A and Best, the observed deployment API fee divided by one passed task is $0. For B, zero passes makes cost per pass undefined. Cached-input, uncached-input and output fee components are all $0 because local inference was not billed by a provider. Missing token attribution still prevents reliable token-efficiency and cache-hit comparisons. Hardware, electricity, engineering effort and server opportunity cost are not included. Published rates are historical comparison prices, not a local invoice or a measured financial saving.

## Why unknown partitions are not silently filled

A partial request subtotal can be useful for debugging but cannot support a complete cache-hit denominator. Similarly, an observed zero local fee does not determine how many tokens were generated. The accounting supplement therefore keeps deployment fee facts separate from provider-usage completeness. Detailed request identity, seal behavior and failure attribution are described in [docs/ACCOUNTING-AND-FAILURES.md](docs/ACCOUNTING-AND-FAILURES.md).

Deadline-limited evidence recovery: [FAST-EVIDENCE-RECOVERY.md](FAST-EVIDENCE-RECOVERY.md). Six omitted requests have recoverable native counts in a separate reconstruction; original metrics remain unchanged. Recorded-journal completeness does not establish complete capture of every upstream request.
