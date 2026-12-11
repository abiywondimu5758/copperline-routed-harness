// Read-only metadata check. No chat, generate, pull or model mutation endpoints.
import {OllamaGateway} from '../src/ollama-gateway.mjs';
try{
 const gateway=new OllamaGateway({baseUrl:process.env.COPPERLINE_OLLAMA_URL,token:process.env.COPPERLINE_OLLAMA_TOKEN,allowTailnetHttp:process.env.COPPERLINE_OLLAMA_TAILNET_HTTP==='1',allowHostBridge:process.env.COPPERLINE_OLLAMA_HOST_BRIDGE==='1',timeoutMs:5000});
 const inventory=await gateway.inspect();console.log(JSON.stringify({status:'passed',inferenceRequests:0,inventory},null,2));
}catch{console.error('Endpoint metadata check failed. No inference was requested. Check tailnet reachability and /api/tags, /api/show, /api/version routes.');process.exitCode=1;}
