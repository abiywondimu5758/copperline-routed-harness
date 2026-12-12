# Policy 0.1.1 and resolved local execution

`policy.json` describes the baseline core rules. The tested smoke config is generated explicitly in `scripts/mock-runtime.mjs`; its differences, including zero paid prices and local model aliases, are recorded in each raw job. Do not substitute it for final provider policy.

- Allowed aliases are frontier/economy. Default and pinned alias are frontier; in adaptive mode sensitive `payments` or `auth` path segments require tier2, and unknown scope requires tier2. Parent-supplied trusted paths are authoritative, not ticket text. Child scope must be a subset.
- Engine confidence must be finite in[0.8,1]; disallowed advice is not binding. `config.engine` selects an engine outside the policy; `policy.engine` remains a legacy default.
- Step up at2 command failures,1 test failure, or3 turns without progress. Signals now obey these exact thresholds. The conservative engine may advise frontier until5 clean turns; policy still owns hard floors.
- Downgrade requires3 clean progress turns. A same/lower-tier model switch needs at leastUSD0.001 next-call savings. These are reference economics, not authorization to spend.
- Task reference ceiling isUSD2; next-call estimate above the remaining ceiling stops rather than lowering a floor. The reference latency target is30seconds. A parent watchdog aborts an overdue assistant request and halts further turns. The local gateway enforces the resolved target as one abort deadline across queue wait, inventory, residency and chat; it refuses later dispatch after expiry. Missing usage remains unknown and no automatic replay or fallback occurs. See LATENCY-ENFORCEMENT.md.
- Unknown usage holds a downgrade. Accounting remains incomplete even if a later call reports valid usage. Child allocation is refused while parent accounting is incomplete.
- Child initial assignment starts cold, applies engine advice and scope floors, quotes the written spec/file snapshot and output forecast, and refuses a forecast above its reservation. Child execution is serialized, budget cannot exceed the parent's remainder, and its deadline cannot exceed the parent's remaining task time. The parent receipt charges the child's observed estimate subtotal. Estimate limits are not exact billing caps.
- `/route off` returns to the pinned model and remains off across task resets; children inherit pinned mode. `/route on` explicitly enables routing again. Explicit A/B evaluation pins are operator-selected baseline configurations: the lower B pin can remain economy even on sensitive tasks; the ordinary frontier pin is tier2. This exception is not task-text authority and is not an adaptive floor test.
- Scope controls reject path traversal, symlinks and parent conflicts; deletion proposals require separate review. Acceptance criteria are not executable authorization. Child bash and arbitrary commands are disabled.
- Cash-spend authority remains USD0. Execution permits explicit loopback fixtures or verified local Ollama only. Local evaluation has been performed; hosted free-tier and paid provider execution are disabled. Private connection settings are external to the repository. Dummy local credentials are not paid API credentials.

## Evaluation configuration
Local evaluation now derives safeguard thresholds, trusted sensitive roots, allowed aliases and cooldown from the versioned policy.json file. The local runtime explicitly overrides the API budget to zero, the minimum monetary switching saving to zero and the latency target to 180 seconds, using version suffix -ollama-zero-1. The full resolved policy is saved in each trial. A/B/Best mode, fixed baseline efforts and shared resource bounds are in evaluation/configurations.json; the plan records both file hashes. No paid-price claim is inferred from these local zero prices.

## Parent context and experimental flags

The submission defaults do not replace Pi parent context, system prompt or settle behavior. experimentalContextProjection, experimentalCodingGuidance and experimentalVerificationContinuations now cause an explicit startup refusal if set true. Earlier experimental reruns are archived separately and are not evidence for the default-context release adjustment. See tests/extension.test.js and GRADER-GUIDE.md.

## Rule precedence and interpretation

An engine recommendation is considered only after validating the model pool and advice fields. Trusted scope establishes a minimum tier; observed pressure can raise it. A proposed downgrade must satisfy the clean-turn cooldown and monetary threshold, and incomplete prior usage can hold the current model. A budget stop blocks execution rather than overriding a required floor. Routing-off mode explicitly pins A, with registry selection checked before the mode change is announced.

The reference thresholds are two failed commands, one failed test or three no-progress turns for pressure, and three clean progress turns for downgrade eligibility. The conservative engine's five-clean-turn advice condition is an engine choice, not a relaxation of policy. The signals engine and policy therefore remain separable.

A confidence of 0.9 is an advice value, not a measured 90% patch-success probability. A latency target is not a guaranteed completion SLA. A child budget is a forecast allocation, not an exact invoice cap. See [docs/SWITCH-ECONOMICS.md](docs/SWITCH-ECONOMICS.md) and [docs/OPERATIONS-AND-TRADEOFFS.md](docs/OPERATIONS-AND-TRADEOFFS.md) for worked consequences.

Full user-supplied brief audit: [BRIEF-DEEP-AUDIT.md](BRIEF-DEEP-AUDIT.md). The input is preserved with a nonempty-line register under audit/. Remaining baseline, cache-identity, calibration and measurement gaps are explicitly disclosed in KNOWN_GAPS.md.

Parent-tool preservation correction: [PARENT-TOOLS-FIX.md](PARENT-TOOLS-FIX.md). The final extension removes parent setActiveTools calls and rejects activeTools overrides before registration. Historical parameter files and results are preserved; their parent tool-list changes are not relabeled as compliant new runs. Child scope restrictions remain child-only.

Final implementation clarification: production extension.js physically removes the historical system-prompt/context-projection/settle-continuation implementations, in addition to rejecting their legacy flags. Parent context hooks return no replacement. Historical development helpers and artifacts are retained separately for provenance. Current prediction reporting contains only the observed P2 partial score, with P1/P3 explicitly unresolved and no hypothetical full-score result.

Complete clause-to-code map: [POLICY-ENFORCEMENT.md](POLICY-ENFORCEMENT.md). Policy 0.1.1 adds executable latency stop semantics; historical saved policies and results are not changed. The deadline is a cancellation rule, not a model-speed prediction or guaranteed completion SLA.
