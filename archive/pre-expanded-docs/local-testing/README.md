# Copperline local Ollama development

Status: implemented and tested against a scripted native Ollama service using real Pi 1.8.0 parent/child processes. Two real sequential single-model development smokes have now passed; see reports/OLLAMA-DEVELOPMENT-SMOKE.md. The direct tailnet Serve endpoint refused connections; the user established an SSH tunnel instead. Read-only metadata verification now passes from both the Mac and pinned Pi container, with both digests matching the server report. Official held-out evaluation remains untouched.

## Connection

Copy the values in endpoint.env.example into the environment of the container running Copperline. A private <PRIVATE_IP>/10 HTTP endpoint is accepted only with explicit `COPPERLINE_OLLAMA_TAILNET_HTTP=1`. This flag relies on the deployment's actual Tailscale route and ACL; the code does not establish or audit a VPN. Normal remote endpoints require HTTPS. Native core HTTP clients bypass proxy environment variables and refuse redirects. No public endpoint or hosted fallback is configured.

The base URL identifies the service, but the transport calls native `/api/chat` for explicit context limits, reasoning settings and native usage counts. It also needs `/api/tags`, `/api/show` and `/api/version` on the same service prefix. A reverse proxy exposing only `/v1` is insufficient. The existing `/v1` endpoint can remain available for other OpenAI-compatible clients.

On <PRIVATE_SERVER_HOST>, after the authorized administrator enables the supplied /v1 Serve route, add the native route if it is missing:

```bash
sudo tailscale serve --bg --http=11434 --set-path=/api \
  http://127.0.0.1:11434/api
sudo tailscale serve status
```

Do not reset Serve, use Funnel, change tailnet ACLs, or restart Ollama. This workspace has not executed server administration commands. Tailscale CLI syntax: https://tailscale.com/docs/reference/tailscale-cli/serve

From the intended development environment on the tailnet:

```bash
curl --noproxy '*' --connect-timeout 5 -fsS http://<PRIVATE_SERVER_IP>:11434/v1/models
curl --noproxy '*' --connect-timeout 5 -fsS http://<PRIVATE_SERVER_IP>:11434/api/tags
```

Then run a metadata-only validation in the environment that will run Pi:

```bash
export COPPERLINE_OLLAMA_URL='http://<PRIVATE_SERVER_IP>:11434/v1'
export COPPERLINE_OLLAMA_TAILNET_HTTP=1
node scripts/check-ollama-endpoint.mjs
```

Docker Desktop networking may not inherit the host's Tailscale route. Validate from the actual container. If it cannot reach the server, provide a tunnel/private proxy reachable by that container; do not switch to a paid provider. This check requests no inference and never downloads models.

## Run an authored development task later

Pi remains container-only. Use the existing pinned copperline-pi:1.8.0 image. Mount this package read-only at /project, a disposable task checkout at /workspace, an authored non-heldout prompt at /prompts/task.txt and a writable results directory at /results. Supply the two environment variables above to the container. Start the runtime with:

```bash
node /project/scripts/ollama-local-runtime.mjs \
  /workspace docs /prompts/task.txt /results/dev-001
```

`docs` is an example trusted relative scope. Replace it deliberately for each development task. The output directory must be new or empty and outside the task workspace. This command can edit the disposable workspace using Pi tools, so it is not a metadata check. No such task has been launched against the real endpoint yet.

The runtime creates a private local gateway, validates downloaded GGUF files and exact digests, and starts Pi with only the local provider registry. It rechecks inventory before every call and refuses cloud aliases or changed inventories. Actual server origin and administrative integrity remain trusted. No runtime credentials go into Pi, child environments or packaged model config.

## Routing and accounting

- Frontier candidate: qwen3.8:27b; economy candidate: gpt-oss:20b. These labels are hypotheses, not measured rankings.
- Separate local policy uses zero API prices and a zero cash budget. Paid/reference prices in evaluation/ remain unchanged. There is no claim that local models meet the official two-provider/3x requirements.
- Signal/cooldown/scope rules remain active. The local minimum monetary switch saving is zero so equal zero cash prices do not suppress signal-based switching. This is a development choice, not a measured cost optimization.
- Requests are serialized across parent and children; up to 40 inference requests per runtime, 16K context, 2,048 output-token cap, 180-second upstream timeout and 10-minute parent deadline. Child requests share the same gateway. A fresh child specification must use budgetUsd:0.
- Qwen's Pi high effort maps to native think:true; off maps to false. This does not imply a separate native high-depth setting. GPT-OSS supports low/medium/high; an omitted/off-style setting maps to low. Receipts record the actual native setting.
- OpenAI-shaped Pi messages are translated into native text/tool messages and native responses into buffered OpenAI SSE. Tool IDs/names and available reasoning content are mapped. Images and non-function tools are refused. Pi still owns history, compaction and model-transition decisions.
- Parent context is stopped when its forecast plus output allowance exceeds 16K. Forecasts are not exact tokenization, especially for tools and copied child files; long-context quality/truncation tests remain necessary.
- Native prompt/output counts and any explicit cached count are journaled per caller before response delivery. Missing totals or incomplete generation invalidate accounting. Missing cached counts remain unknown: cash bookkeeping assigns input to the uncached bucket, marks that assumption, disables warm-cache forecasts, and reports cache-hit rate null. No zero-hit or savings claim is inferred.
- Local API charges are zero. Electricity, hardware and network costs are not measured. No automatic retry or fallback occurs on errors. If a client dies during a call, server work may continue until the upstream timeout; outcome reconciliation is not implemented.
- The proxy buffers a complete native reply before emitting SSE. This verifies Pi streaming-format compatibility, not live token-by-token latency. Model unload/residency is managed by Ollama with a five-minute keep-alive; the gateway does not stop existing models or jobs.

## Evidence

`reports/ollama-pi-e2e.json`: real parent/child Pi calls through the native-to-OpenAI bridge in Docker --network none; independently verified scoped file edit; both exact model IDs; history isolation; 500 input and 50 output scripted tokens; unknown-cache reporting. `reports/unit-tests.txt`: regression and local connection/transport tests. All model responses in those tests are scripted, not evidence of Qwen/GPT-OSS reasoning quality.

`prepare.sh` and `check_local.py` are optional server-side download and tiny smoke scripts. They are not invoked by the Copperline runtime. The existing server AI can perform setup independently.

## Verified SSH connection (2026-12-11)

The user opened this tunnel on the Mac, with its terminal left running:

```bash
ssh -N -T -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -L 127.0.0.1:11435:127.0.0.1:11434 <SSH_USER>@<PRIVATE_SERVER_IP>
```

Mac metadata base URL is http://127.0.0.1:<TUNNEL_PORT>/v1. Docker Desktop's verified bridge is http://host.docker.internal:<TUNNEL_PORT>/v1 with explicit COPPERLINE_OLLAMA_HOST_BRIDGE=1. Default Docker networking works; --network host did not reach the tunnel in this environment. No public bind, server sudo or Tailscale Serve is needed. See ssh-tunnel.env.example for container environment values.

To repeat only the container metadata check from the package directory:

```bash
docker run --rm \
  --mount type=bind,source="${PWD}",target=/project,readonly \
  -e COPPERLINE_OLLAMA_URL=http://host.docker.internal:<TUNNEL_PORT>/v1 \
  -e COPPERLINE_OLLAMA_HOST_BRIDGE=1 \
  --entrypoint node copperline-pi:1.8.0 \
  /project/scripts/check-ollama-endpoint.mjs
```

Evidence: reports/ollama-ssh-container-metadata.json. Ollama 0.40.15; Qwen Q4_K_M and GPT-OSS MXFP4, both GGUF with tools/thinking and no remote backend descriptors. This is connection/metadata evidence only. No inference or official held-out evaluation ran. The tunnel must remain open, and later sessions must revalidate it.

## Sequential real smoke option
Set COPPERLINE_LOCAL_PIN to either exact model ID to pin both parent and child and restrict gateway dispatch to that single model. COPPERLINE_LOCAL_SMOKE=1 limits parent tools to read and the two subtask tools. `scripts/run-ollama-development-smoke.py --model MODEL` is an explicit inference command for the authored fixture only. It requires empty server residency, uses a fresh disposable workspace, runs the independent verifier, unloads its model and checks empty residency. Run model invocations sequentially. It is not an official evaluation runner. Raw receipts now include native eval/prompt-eval durations for performance analysis.

## Adaptive unload-before-load mode
Set COPPERLINE_OLLAMA_SEQUENTIAL=1 for single-coordinator residency control across adaptive parent and child requests. Before loading another model the gateway unloads only models it owns, polls /api/ps until empty, and appends residency.jsonl events. Multiple or unexpected resident models and failed unloads stop dispatch. Runtime cleanup releases its remaining owned model after its queue settles. Native inventory remains verified before inference. The new controlled parent-turn smoke passed all three adaptive transitions; raw evidence and timing are in reports/OLLAMA-ADAPTIVE-ROUTING-SMOKE.md. Run its dedicated script only when real development inference is intended.
