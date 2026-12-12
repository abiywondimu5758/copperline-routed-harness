import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
import {OllamaGateway} from '../src/ollama-gateway.mjs';import {localConfig} from './ollama-local-runtime.mjs';
import {nativeHarborFixture} from './native-harbor-fixture.mjs';
import {finalizeRequestAccounting} from '../src/request-accounting.js';
const [base,requestFile]=process.argv.slice(2);let gateway,server,fixture;
async function main(){
 if(!fs.existsSync('/.dockerenv'))throw Error('Container required');
 const request=JSON.parse(fs.readFileSync(requestFile));if(!['A','B','Best'].includes(request.configuration))throw Error('Unknown configuration');
 const params=request.parameters;
 const append=(name,row)=>fs.appendFileSync(path.join(base,name),JSON.stringify(row)+'\n');
 let url=process.env.COPPERLINE_OLLAMA_URL,token=process.env.COPPERLINE_OLLAMA_TOKEN;
 if(request.fixture){fixture=await nativeHarborFixture();url=fixture.url;token=undefined;}
 const pin=request.configuration==='A'?'qwen3.8:27b':request.configuration==='B'?'gpt-oss:20b':undefined;
 gateway=new OllamaGateway({baseUrl:url,token,allowHostBridge:process.env.COPPERLINE_OLLAMA_HOST_BRIDGE==='1',allowTailnetHttp:process.env.COPPERLINE_OLLAMA_TAILNET_HTTP==='1',allowedModels:pin?[pin]:undefined,sequentialResidency:true,contextTokens:params.contextTokens,maxOutputTokens:params.maxOutputTokens,maxRequests:params.maxRequestsPerTask,residencyEvent:row=>append('residency.jsonl',row),receiptPath:caller=>path.join(base,caller+'.jsonl')});
 delete process.env.COPPERLINE_OLLAMA_URL;delete process.env.COPPERLINE_OLLAMA_TOKEN;url=undefined;token=undefined;
 gateway.inventory=await gateway.inspect();fs.writeFileSync(path.join(base,'inventory.json'),JSON.stringify(gateway.inventory,null,2));
 const existing=await gateway.remote('/api/ps');if(existing.models?.length)throw Error('A model is already resident; refusing to disturb another run');
 const workspace=fs.realpathSync(request.workspace);
 const paths=fs.readdirSync(workspace,{withFileTypes:true}).filter(e=>!['.git','node_modules','.venv','venv','.cache','target'].includes(e.name)).map(e=>e.name);
 let evidencePaths=paths;try{evidencePaths=execFileSync('git',['ls-files','-z'],{cwd:workspace,encoding:'utf8',maxBuffer:2*1024*1024}).split('\0').filter(Boolean);}catch{}
 if(!evidencePaths.length)evidencePaths=paths;
 server=gateway.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const {config,registry}=localConfig(`http://127.0.0.1:${server.address().port}/parent/v1`,{trustedPaths:paths,pinnedModel:pin});
 gateway.timeoutMs=config.policy.latencyTargetMs;
 config.scopeEvidencePaths=evidencePaths;config.engine=params.configurations.Best.engine;config.policy.engine=config.engine;
 config.taskTimeoutMs=params.taskTimeoutSeconds*1000;config.outputForecastTokens=params.maxOutputTokens;
 if(pin)config.pinnedEffort=params.configurations[request.configuration].effort;
 if(params.purpose==='post-development rerun'){
  config.minimumEfforts=params.minimumEfforts;
  config.historicalParentToolOverrideIgnored=Object.prototype.hasOwnProperty.call(params,'activeTools');
 }
 config.configuration=request.configuration;config.purpose=request.fixture?'authored offline A/B/Best integration fixture':params.purpose==='post-development rerun'?'post-development rerun; prior held-out exposure; not original first-attempt evidence':'official heldout, explicitly authorized after pre-run gates';
 fs.writeFileSync(path.join(base,'config.json'),JSON.stringify(config,null,2));fs.writeFileSync(path.join(base,'models.json'),JSON.stringify(registry,null,2));
 fs.writeFileSync(path.join(base,'settings.json'),JSON.stringify({extensions:['/copperline/src/extension.js']},null,2));
 fs.writeFileSync(path.join(base,'ready'),JSON.stringify({configuration:request.configuration,fixture:request.fixture,privateConnectionLogged:false}));
}
let stopping=false;
async function stop(){
 if(stopping)return;stopping=true;let status='passed';
 try{if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}if(gateway){await gateway.tail;await gateway.releaseOwned();}finalizeRequestAccounting(base);}catch{status='failed';}
 if(fixture)fixture.close();
 fs.writeFileSync(path.join(base,'cleanup.json'),JSON.stringify({status,ownedModelsReleased:status==='passed',apiCashSpendUsd:0}));process.exit(status==='passed'?0:1);
}
process.once('SIGTERM',stop);process.once('SIGINT',stop);
main().catch(()=>{fs.writeFileSync(path.join(base,'startup-error.json'),JSON.stringify({status:'failed',message:'Local runtime startup failed; inspect private connection outside public logs. No fallback used.'}));stop();});
