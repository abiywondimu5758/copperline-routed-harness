# Policy 0.1.0 and resolved local execution

`policy.json` describes the baseline core rules. The tested smoke config is generated explicitly in `scripts/mock-runtime.mjs`; its differences, including zero paid prices and local model aliases, are recorded in each raw job. Do not substitute it for final provider policy.

- Allowed aliases are frontier/economy. Default and pinned alias are frontier; sensitive `payments` or `auth` path segments require tier2, and unknown scope requires tier2. Parent-supplied trusted paths are authoritative, not ticket text. Child scope must be a subset.
- Engine confidence must be finite in[0.8,1]; disallowed advice is not binding. `config.engine` selects an engine outside the policy; `policy.engine` remains a legacy default.
- Step up at2 command failures,1 test failure, or3 turns without progress. Signals now obey these exact thresholds. The conservative engine may advise frontier until5 clean turns; policy still owns hard floors.
- Downgrade requires3 clean progress turns. A same/lower-tier model switch needs at leastUSD0.001 next-call savings. These are reference economics, not authorization to spend.
- Task reference ceiling isUSD2; next-call estimate above the remaining ceiling stops rather than lowering a floor. The latency target is30seconds and is reported, not presently enforced by the parent call path.
- Unknown usage holds a downgrade. Accounting remains incomplete even if a later call reports valid usage. Child allocation is refused while parent accounting is incomplete.
- Child initial assignment starts cold, applies engine advice and scope floors, quotes the written spec/file snapshot and output forecast, and refuses a forecast above its reservation. Child execution is serialized, budget cannot exceed the parent's remainder, and its deadline cannot exceed the parent's remaining task time. The parent receipt charges the child's observed estimate subtotal. Estimate limits are not exact billing caps.
- `/route off` returns to the pinned model and remains off across task resets; children inherit pinned mode. `/route on` explicitly enables routing again.
- Scope controls reject path traversal, symlinks and parent conflicts; deletion proposals require separate review. Acceptance criteria are not executable authorization. Child bash and arbitrary commands are disabled.
- Cash-spend authority remains USD0. Execution permits explicit loopback fixtures or verified local Ollama only. Local evaluation has been performed; hosted free-tier and paid provider execution are disabled. Private connection settings are external to the repository. Dummy local credentials are not paid API credentials.

## Evaluation configuration
Local evaluation now derives safeguard thresholds, trusted sensitive roots, allowed aliases and cooldown from the versioned policy.json file. The local runtime explicitly overrides the API budget to zero, the minimum monetary switching saving to zero and the latency target to 180 seconds, using version suffix -ollama-zero-1. The full resolved policy is saved in each trial. A/B/Best mode, fixed baseline efforts and shared resource bounds are in evaluation/configurations.json; the plan records both file hashes. No paid-price claim is inferred from these local zero prices.

## Parent context and experimental flags

The submission defaults do not replace Pi parent context, system prompt or settle behavior. experimentalContextProjection, experimentalCodingGuidance and experimentalVerificationContinuations each require explicit true to activate development behavior. Earlier experimental reruns are archived separately and are not evidence for the default-context release adjustment. See tests/extension.test.js and GRADER-GUIDE.md.
