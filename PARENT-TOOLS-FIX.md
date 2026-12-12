# Parent tool-list preservation: second-submission correction

The second-submission feedback identified a genuine context-integrity problem: session_start could call pi.setActiveTools from a configured parent override. Earlier fixes blocked prompt/history transformation flags but did not remove this separate path. The deep audit should have caught it.

## Code correction

- src/extension.js no longer calls pi.setActiveTools. It rejects any configuration containing activeTools before registering tools or event hooks, including empty or null override values.
- scripts/harbor-ollama-runtime.mjs no longer forwards historical post-development activeTools into the extension config. It records historicalParentToolOverrideIgnored when the old parameters contain that field. Old configuration artifacts remain unchanged as historical evidence.
- Existing Pi parent tools retain their availability. Copperline's required subtask/application/protocol-feedback extension tools still register; preserving existing tools does not remove the plugin's explicit delegation interface.
- The read/edit/write restriction in subtask-executor.js applies only to the fresh child, the permitted separate scope. It does not narrow the parent tool list.

## Regression evidence

The extension integration test supplies a setActiveTools method that fails immediately if called. It exercises session startup, routing turns and pinned mode. A second test verifies legacy overrides are rejected before any hook/tool registration. The suite passes 46/46 tests. The offline Harbor fixture separately checks current adapter integration with mock responses; it is not a new model-quality benchmark.

## Interpretation

This fixes a specific remaining parent tool-list mutation. It does not change original task scores, historical toolsets, unresolved prediction outcomes or incomplete original usage. Previous original/v1/v2 artifacts remain bound to their recorded source. New benchmark results must be labeled separately if later authorized. No Tenx resubmission follows from publishing this correction.
