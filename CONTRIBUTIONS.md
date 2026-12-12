# Contributions and upstream boundaries

Copperline-owned implementation is in src/: pure policy/router economics, deterministic engines, Pi event integration and route commands, compatibility safeguards, local Ollama transport and request accounting, written-spec child execution and proposal guards. Copperline-owned Harbor orchestration and fixtures are in copperline_harbor/, scripts/, harbor/ and tests/.

Pi is the upstream @earendil-works/pi-coding-agent package, pinned to 1.8.0 in Dockerfile.pi. Its implementation is installed in the container, not vendored as project source. The integration consumes its public extension hooks. Harbor is upstream Harbor 0.28.0 from requirements-harbor.lock. The evaluation adapter subclasses harbor.agents.installed.pi.Pi; inherited upstream behavior is not claimed as original Copperline work.

The five evaluation task repositories and verifier artifacts are benchmark evidence, not claims of authorship of those projects. Qwen and GPT-OSS weights, Ollama and model-native parsing are upstream components. Source/test files and committed raw outputs distinguish implementation from measurements. Historical source hashes in old reports identify the code tested at that time and do not imply every current file has that old hash.

Development was assisted by Codex. The author must understand and explain policy decisions, costs, context boundaries and limitations in the interview. Generated explanations are not substitutes for actual evidence or authorship understanding.

## Reviewable ownership boundaries

The [architecture document](docs/ARCHITECTURE.md) maps each owned module to its role. The upstream Pi model registry, message formatting and compaction are consumed rather than reimplemented as Copperline source. Harbor's verifier supplies task outcomes independently of the extension's receipts. The native model parser belongs to the model/server path even where Copperline changes how its failure is surfaced. Correct attribution avoids claiming upstream functionality as an original contribution while still making integration work reviewable.
