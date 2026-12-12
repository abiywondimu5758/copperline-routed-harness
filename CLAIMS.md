Latest root-cause update: see ROOT-CAUSE-REVIEW.md. Native-tool development cases passed 18+10 checks per model with complete sealed accounting; experimental protocol failures and infrastructure-invalid rounds are retained. Evaluation scores remain unchanged.

Current context/quality development update: see CONTEXT-QUALITY-DEVELOPMENT.md and reports/context-quality-development-review.json. Both models passed two authored development cases with the documented narrower toolset; failed rounds are retained and original held-out scores are unchanged.

# Current status, 2026-12-12

Frozen held-out evaluation is complete: A 1/5, B 0/5, Best 1/5. Historical checkpoint notes below are superseded by RESULTS.md and DEVELOPMENT-REVIEW.md. Post-run fixes pass development tests but have no new held-out performance claim.

# Claims — local integration only

| Claim | Confidence | Evidence | Boundary |
|---|---|---|---|
| Parent Pi invokes a fresh child, receives and applies its scoped proposal | High for scripted fixture | reports/subtask-e2e.json; reports/harbor-integration-verification.json and referenced raw job | No real LLM task quality claim |
| No parent-history marker was transmitted to child requests | High for tested marker | fixture provider calls in both tests | Marker test is not exhaustive information-flow proof |
| Supported child tools reject tested out-of-scope writes and symlink/traversal attempts | High for tested cases | tests/scope.test.js; reports/subtask-e2e.json | Cooperative tool guard, not separate OS sandbox |
| Cancellation before launch makes no provider call; timeout returns no proposal | High for fixture | reports/subtask-e2e.json | Unknown server-side work may require reconciliation |
| Routing off pins both parent and child; fresh ordinary child can use economy | High for fixture | raw dispatch and provider-call records; unit tests | Two aliases share one fake provider; not final pool |
| Harbor0.28.0 loaded our Pi1.8.0 extension through a subclass of upstream Pi | High for recorded job | reports/harbor-integration-verification.json; referenced agent/copperline/trace.jsonl and verifier | Custom fixture preparation, not unchanged stock adapter |
| Parent receipt accounts for parent and child usage | High for controlled token counts | Harbor verification asserts600 input and60 output from six calls | No invoice, real-cache or savings claim |
| No inference spend occurred | High for isolated fixture runs | Dummy zero-price registry, static network:none, loopback addresses/route record | Package download/build bandwidth is not provider inference |
| Better cost/pass rate than pinned baseline | Not established | No held-out evaluation performed | No such improvement claimed |

| Native Ollama bridge works with real Pi parent/child processes | High for scripted service | reports/ollama-pi-e2e.json; tests/ollama.test.js | No real server/model quality or performance claim |

| Pinned Pi container reaches both downloaded model inventories through private SSH tunnel | High for recorded metadata checks | reports/ollama-ssh-container-metadata.json | No generation, latency, task quality or official evaluation result |

| Both real local models perform a fresh subtask and scoped proposal application, one at a time | High for one authored task per model | reports/ollama-real-development-smoke.json and raw referenced evidence | Five independent checks per model; no held-out accuracy or adaptive switching claim |

| Live signal-based downgrade, escalation and recovery downgrade with one model resident at a time | High for the controlled fixture | reports/ollama-adaptive-routing-smoke.json, raw decisions/residency events and independent verifier | Ten successful inference calls; not held-out quality, optimized policy or measured savings |

| General Harbor A/B/Best adapter uses correct baseline efforts, local model pool and parent/child accounting | High for authored offline fixture | reports/harbor-ab-best-fixture.json and referenced raw trials | No official task run, image/network compatibility or held-out performance claim |
| Pre-run prediction definitions are in genuine local Git history | High for local history | evaluation/heldout-manifest.json predictionCommit; runner ancestry/blob checks | Not independently timestamped external publication; no outcomes scored yet |
