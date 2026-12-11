# Selected evaluation pool — not enabled for live execution

A: Qwen 3.8 27B, Cerebras, high reasoning. B: GPT-OSS 20B, Groq, low reasoning. Best: signals engine over this same pool. These are the selected candidates, not an empirically proven best pair. Qwen is selected for its documented agentic coding and tool-use focus; GPT-OSS 20B supplies a smaller reasoning/tool-use baseline. Both use OpenAI-compatible APIs, which avoids a second native-protocol adapter. Confirm effort translation and tool calls before freezing the evaluation.

Published standard rates per million text tokens: A input $0.99 / output $1.49; B input $0.17 / output $0.36. Input spread 5.8235×, output spread 4.1389×. Providers and model authors both differ. These reference rates establish the nominal spread; actual free/trial cash costs must be recorded separately. Zero divided by zero is not a price spread. No savings or quality results are claimed.

Cerebras requires an active promotional trial. Its pricing page says adding a payment method grants $5 for 30 days, without automatic paid enrollment; access pauses at expiry/exhaustion unless PayGo credits are separately purchased. Do not add a payment method or purchase credits automatically. Groq must remain on Free. Verify both accounts before any inference, and stop at exhaustion/429 rather than upgrading or falling back. Keys are absent from the current environment. Do not put keys in this package or chat.

`model-pool.json` is the authoritative selection record and gate list. `pi-models.staged.json` is a Pi provider-registry template, not an execution config. Its cost fields use list rates. Cache prices have not been verified: registry cache fields conservatively use the full input rate and do not claim discounts. Pool cache fields stay null until verified; no TTL warming claim is enabled. Do not feed this template directly to the current fixture-only extension.

Live integration is still required: hosted paid/free-provider execution remains blocked; the separate local Ollama transport now supports parent/child development runs; the existing Harbor adapter is a fixture adapter. Keeping those blocks preserves the zero-spend requirement. A JSON flag alone does not prove a provider account cannot bill. A real launcher must verify account access, isolate credentials behind the gateway, enforce the exact pool, and retain provider usage receipts. No held-out tasks have been run.

Groq currently publishes 8K tokens/minute and 200K tokens/day for this model on Free, despite a 131K model context. A single large prompt can exceed this allowance. Set scheduling from account limits; do not bypass limits or label truncated tasks equivalent to the shared evaluation. Cerebras trial Qwen has 64K context. Trial balance and real task token demand may prevent completion at zero spend; disclose incomplete runs.

Rejected alternatives: Gemini 2.5 Flash-Lite has attractive rates but Google now limits access to prior active users, so it is not a reliable new-account choice. Newer Google Flash-Lite / Groq pairs did not establish a 3× spread on both input and output. Two Groq-hosted models would not satisfy two inference providers.

Run `node scripts/check-evaluation-pool.mjs` for an offline selection check. This does not contact providers, install credentials, or certify live readiness.

Sources checked 2026-12-11:
- https://inference-docs.cerebras.ai/models/qwen-3.8-27b.md
- https://www.cerebras.ai/pricing
- https://console.groq.com/docs/models
- https://console.groq.com/docs/rate-limits
- https://console.groq.com/docs/billing-faqs
- https://aistudio.google.com/docs/models/gemini-2.5-flash-lite
