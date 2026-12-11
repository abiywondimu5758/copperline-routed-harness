#!/usr/bin/env bash
set -euo pipefail
# Run ON the V100 server. No service changes, upgrades, or cloud inference.
export OLLAMA_HOST=127.0.0.1:11434
command -v ollama >/dev/null
command -v python3 >/dev/null
ollama --version
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv
nvidia-smi topo -m
ollama list
python3 - <<'PY'
import urllib.request
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
with opener.open('http://127.0.0.1:11434/api/version',timeout=10) as r:
 print(r.read().decode())
PY
ollama pull qwen3.8:27b
ollama pull gpt-oss:20b
python3 "$(dirname "$0")/check_local.py" inventory
