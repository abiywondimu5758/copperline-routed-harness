# Extended submission documentation

This directory provides the detailed reasoning behind the concise mandatory documents. The two-page DESIGN.md and one-page MEMO.md remain compact; these companion documents carry the extended discussion. No document in this directory changes frozen predictions or adds a new benchmark result.

| Question | Detailed document |
|---|---|
| Where does the router live, and how does a decision become a request? | [Architecture](ARCHITECTURE.md) |
| Why stay on a model that has a higher list price? | [Switch economics](SWITCH-ECONOMICS.md) |
| What exactly is preserved in parent context and supplied to children? | [Context and subtask contracts](CONTEXT-AND-SUBTASKS.md) |
| What was evaluated, and which comparisons are legitimate? | [Evaluation methodology](EVALUATION-METHODOLOGY.md) |
| How are raw counts reconciled, and what does unknown mean? | [Accounting and failure analysis](ACCOUNTING-AND-FAILURES.md) |
| What do the tests establish, and how can a reviewer reproduce checks? | [Validation and reproduction](VALIDATION-AND-REPRODUCTION.md) |
| How should an engineer operate the system and interpret its limitations? | [Operational decisions](OPERATIONS-AND-TRADEOFFS.md) |
| How should interview explanations connect mechanisms and measurements? | [Interview study guide](INTERVIEW-STUDY-GUIDE.md) |

The primary grader entry remains [GRADER-GUIDE.md](../GRADER-GUIDE.md). Original results are in [RESULTS.md](../RESULTS.md), with per-task accounting in [RESULTS-ACCOUNTING.md](../RESULTS-ACCOUNTING.md). Read [KNOWN_GAPS.md](../KNOWN_GAPS.md) before interpreting any positive mechanism claim.
