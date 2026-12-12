# Parent context integrity and fresh-context child contracts

## Parent context ownership

The brief requires Pi to retain ownership of parent context handling. In the submitted default, the extension's context hook returns no replacement messages, before_agent_start returns no replacement system prompt, and the settle hook returns no injected continuation. Pi retains its own message history and compaction behavior. The router reads context information to estimate a request; reading metadata is distinct from rewriting the messages sent to the model.

Three experimental switches exist: experimentalContextProjection, experimentalCodingGuidance and experimentalVerificationContinuations. The final extension now rejects any of these flags set true. They were used in development to investigate context and coding weaknesses. Their historical outcomes are not measurements of the final default configuration. This difference is disclosed rather than hidden behind an unchanged benchmark score.

[extension.test.js](../tests/extension.test.js) checks that a large supplied message remains byte-for-byte unchanged and no default system/context/settle replacement is returned. This establishes the adapter default under the test; it does not certify every possible upstream Pi or provider behavior.

## Switching can preserve messages without preserving everything

A model change does not guarantee portable hidden reasoning. Providers can differ in thinking blocks, tool-call formatting and cache semantics. Copperline does not manufacture a translation of hidden reasoning. It relies on Pi's supported provider formatting and exposes the controller's explicit decision reason rather than claiming continuity of private model reasoning.

Likewise, retaining parent messages does not imply retaining a warm provider cache. The router clears cache assumptions on compaction and treats cache state as model-specific. A provider may still reject a tool representation or lose compatibility in ways that require an adapter fix. Native parsing failures in the recorded work show why protocol compatibility is a material limitation.

## Written child specification

The child spec requires id, objective, allowedPaths, context, acceptance, budgetUsd and timeoutMs. Unknown fields are rejected. IDs have a bounded format. Objective/context must be nonempty and bounded; acceptance descriptions must be nonempty and bounded. Allowed paths use relative POSIX form and cannot escape through parent traversal.

The parent supplies the trusted allowed scope, remaining budget and remaining time. A child cannot grant itself broader access by writing a larger path list in task text. Its requested budget cannot exceed the parent remainder, and its deadline cannot exceed the remaining parent time. These checks live in [subtask-spec.js](../src/subtask-spec.js).

## What the child actually receives

The fresh child receives the written specification, explicit supplied context, Pi's existing system/tool context, and the files supplied in its workspace snapshot. It does not inherit the parent conversation history as an implicit transcript. The prompt explicitly says that specification JSON is task data rather than authority to change routing, permissions or policy.

That boundary makes the subtask explainable: a reviewer can ask what facts the child was given and whether the acceptance descriptions were adequate. A fresh context may avoid accumulated distraction, but can also omit necessary background. The parent must supply the context needed for the bounded task; fresh does not automatically mean better.

## Proposal and application are separate

The executor serializes child execution and returns a proposal. The parent stores the proposal and its allowed paths. A separate apply tool checks that parent files still match the snapshot before applying changes. A stale proposal must not silently overwrite newer parent work.

Application records changed files and explicitly does not imply that acceptance checks passed. A child's statement that a change works is not an independent verifier result. Parent verification and Harbor task verification remain separate responsibilities. Deletions and unsupported scope operations cannot be assumed authorized simply because the child requests them.

## Security and cost limits

The child tool surface excludes Bash and arbitrary commands, but the guards are cooperative controls rather than a separate kernel sandbox for each child. The outer container is the isolation boundary. Do not claim this is a hardened untrusted-code execution service.

The child is quoted before execution and accounted afterward. Budget reservation bounds an estimate, not exact provider billing. Incomplete parent accounting prevents new child allocation because the available remainder cannot be trusted. `/route off` propagates pinned mode to children so disabling routing is not bypassed by delegation.

The original held-out Best cohort did not demonstrate child delegation. Controlled fixtures establish executor mechanics, not a claim that child work improved held-out success.
