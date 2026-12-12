import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {OllamaGateway} from '../src/ollama-gateway.mjs';
import {validateExecutionRegistry} from '../src/ollama-connection.js';
import {finalizeRequestAccounting} from '../src/request-accounting.js';
export function localConfig(baseUrl,{trustedPaths=['docs'],pinnedModel}={}){
 const ids={frontier:'qwen3.8:27b',economy:'gpt-oss:20b'},models={};
 const versionedPolicy=JSON.parse(fs.readFileSync(new URL('../policy.json',import.meta.url),'utf8'));
 for(const [alias,id] of Object.entries(ids))models[alias]={provider:'copperline-local',id,tier:alias==='frontier'?2:1,efforts:alias==='frontier'?['off','high']:['low','medium','high'],input:0,output:0,cacheRead:0,cacheWrite:0,cacheTtlMs:0,cacheMinTokens:Number.MAX_SAFE_INTEGER};
 const config={execution:'ollama-local',purpose:'local-development-only; no official heldout evaluation',models,trustedPaths,subtasks:true,taskTimeoutMs:600000,outputForecastTokens:2048,
  policy:{...versionedPolicy,version:versionedPolicy.version+'-ollama-zero-1',budgetUsd:0,liveSpendingLimitUsd:0,latencyTargetMs:180000,minimumSwitchSavingsUsd:0}};
 if(pinnedModel){
  const alias=Object.keys(ids).find(k=>ids[k]===pinnedModel);if(!alias)throw Error('Unsupported local pin');
  config.routingDisabled=true;config.policy.defaultModel=alias;config.policy.pinnedModel=alias;config.singleModelOnly=pinnedModel;
  config.pinnedEffort=alias==='frontier'?'high':'medium';
 }
 const registry={providers:{'copperline-local':{baseUrl,api:'openai-completions',apiKey:'dummy-local-only',models:Object.entries(ids).map(([alias,id])=>({id,name:id,reasoning:true,input:['text'],contextWindow:16384,maxTokens:2048,cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}))}}};
 validateExecutionRegistry(config,registry);return{config,registry};
}
async function main(){
 if(!fs.existsSync('/.dockerenv'))throw Error('Run local Pi only inside its pinned container');
 const [workspaceArg,scope,promptFile,outputArg]=process.argv.slice(2);
 if(!workspaceArg||!scope||!promptFile||!outputArg)throw Error('Usage: node scripts/ollama-local-runtime.mjs WORKSPACE TRUSTED_RELATIVE_SCOPE PROMPT_FILE NEW_OUTPUT_DIR');
 if(!scope||path.posix.isAbsolute(scope)||scope.includes('\\')||scope.split('/').some(s=>['','..','.'].includes(s)))throw Error('Explicit relative trusted scope required');
 const workspace=fs.realpathSync(workspaceArg),output=path.resolve(outputArg);
 if(output===workspace||output.startsWith(workspace+path.sep))throw Error('Keep runtime config and receipts outside the task workspace');
 fs.mkdirSync(output,{recursive:true});if(fs.readdirSync(output).length)throw Error('Output directory must be new or empty');
 const runtime=path.join(output,'runtime');fs.mkdirSync(runtime,{mode:0o700});
 const token=process.env.COPPERLINE_OLLAMA_TOKEN;
 const pinnedModel=process.env.COPPERLINE_LOCAL_PIN;if(pinnedModel&&!['qwen3.8:27b','gpt-oss:20b'].includes(pinnedModel))throw Error('Unsupported local pin');
 const sequentialResidency=process.env.COPPERLINE_OLLAMA_SEQUENTIAL==='1';
 const gateway=new OllamaGateway({structuredToolModels:process.env.COPPERLINE_STRUCTURED_TOOLS==='1'?['gpt-oss:20b']:[],sequentialResidency,residencyEvent:row=>fs.appendFileSync(path.join(output,'residency.jsonl'),JSON.stringify(row)+'\n'),allowedModels:pinnedModel?[pinnedModel]:undefined,baseUrl:process.env.COPPERLINE_OLLAMA_URL,token,allowTailnetHttp:process.env.COPPERLINE_OLLAMA_TAILNET_HTTP==='1',allowHostBridge:process.env.COPPERLINE_OLLAMA_HOST_BRIDGE==='1',receiptPath:caller=>path.join(runtime,caller+'.jsonl')});
 const inventory=await gateway.inspect();gateway.inventory=inventory;
 fs.writeFileSync(path.join(output,'ollama-inventory.json'),JSON.stringify(inventory,null,2));
 const server=gateway.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
 const {config,registry}=localConfig(`http://127.0.0.1:${server.address().port}/parent/v1`,{trustedPaths:[scope],pinnedModel});
 if(process.env.COPPERLINE_DEV_ACCEPTANCE_CHECKS)config.acceptanceChecks=JSON.parse(process.env.COPPERLINE_DEV_ACCEPTANCE_CHECKS);
 gateway.timeoutMs=config.policy.latencyTargetMs;
 fs.writeFileSync(path.join(runtime,'models.json'),JSON.stringify(registry,null,2));fs.writeFileSync(path.join(runtime,'config.json'),JSON.stringify(config,null,2));
 const source=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../src/extension.js');
 const stdout=fs.openSync(path.join(output,'pi-events.jsonl'),'wx'),stderr=fs.openSync(path.join(output,'pi-stderr.txt'),'wx');
 const smokeTools=process.env.COPPERLINE_LOCAL_QUALITY==='1'?['--tools','read,write,bash,copperline_protocol_error']:process.env.COPPERLINE_LOCAL_ADAPTIVE_SMOKE==='1'?['--tools','read,write']:process.env.COPPERLINE_LOCAL_SMOKE==='1'?['--tools','read,copperline_subtask,copperline_apply_subtask']:[];
 const child=spawn('pi',['--no-extensions','--no-skills','--no-prompt-templates','--no-session','--mode','json','--provider','copperline-local','--model',pinnedModel??'qwen3.8:27b',...smokeTools,'--extension',source,'--print'],{cwd:workspace,env:{PATH:process.env.PATH,HOME:runtime,PI_CODING_AGENT_DIR:runtime,COPPERLINE_CONFIG:path.join(runtime,'config.json'),COPPERLINE_RECEIPTS:path.join(runtime,'parent.jsonl'),COPPERLINE_TRACE:path.join(output,'decisions.jsonl')},stdio:['pipe',stdout,stderr],detached:true});
 const kill=()=>{try{process.kill(-child.pid,'SIGKILL');}catch{}};
 const timer=setTimeout(kill,config.taskTimeoutMs);const stop=()=>kill();process.once('SIGTERM',stop);process.once('SIGINT',stop);
 child.stdin.on('error',()=>{});child.stdin.end(fs.readFileSync(promptFile));
 const exit=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);}).finally(()=>{clearTimeout(timer);fs.closeSync(stdout);fs.closeSync(stderr);process.removeListener('SIGTERM',stop);process.removeListener('SIGINT',stop);});
 fs.writeFileSync(path.join(output,'run-status.json'),JSON.stringify({purpose:config.purpose,piExitCode:exit,semanticAcceptance:'not established; independent tests required',apiCashSpendUsd:0,hardwareElectricityCost:'not measured',officialHeldout:false},null,2));
 process.exitCode=exit===0?0:1;
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));await gateway.tail;if(sequentialResidency)await gateway.releaseOwned();finalizeRequestAccounting(runtime);}
}
if(process.argv[1]===fileURLToPath(import.meta.url))main().catch(()=>{console.error('Local runtime failed. Check endpoint, inventory, private credential and output directory. No hosted fallback was used.');process.exitCode=1;});
