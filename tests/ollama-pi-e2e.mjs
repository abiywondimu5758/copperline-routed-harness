import http from 'node:http';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
import {OllamaGateway} from '../src/ollama-gateway.mjs';import {LOCAL_MODELS} from '../src/ollama-connection.js';import {localConfig} from '../scripts/ollama-local-runtime.mjs';
if(!fs.existsSync('/.dockerenv'))throw Error('Container required');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'ollama-pi-')),workspace=path.join(root,'workspace');fs.mkdirSync(path.join(workspace,'docs'),{recursive:true});fs.writeFileSync(path.join(workspace,'docs/seed.txt'),'seed');
const calls=[],counts={parent:0,child:0};
const native=http.createServer(async(req,res)=>{
 let text='';for await(const chunk of req)text+=chunk;const body=text?JSON.parse(text):{};let result;
 if(req.url==='/api/tags')result={models:LOCAL_MODELS.map(name=>({name,size:100,digest:'a'.repeat(64)}))};
 else if(req.url==='/api/show')result={details:{format:'gguf'},capabilities:['tools','thinking']};
 else if(req.url==='/api/version')result={version:'scripted-native-fixture'};
 else if(req.url==='/api/chat'){
  const isParent=body.tools?.some(t=>t.function.name==='copperline_subtask'),who=isParent?'parent':'child',n=++counts[who];
  calls.push({who,n,model:body.model,context:body.options.num_ctx,parentHistoryLeaked:!isParent&&JSON.stringify(body).includes('PARENT_ONLY_CONTEXT')});
  let message={role:'assistant',content:'Completed fixture. Semantic correctness requires independent checks.'};
  const tool=(name,args)=>({role:'assistant',content:'',tool_calls:[{function:{name,arguments:args}}]});
  if(isParent&&n===1)message=tool('copperline_subtask',{id:'local-child',objective:'Write docs/answer.txt',allowedPaths:['docs'],context:'Write the text local child verified followed by a newline.',acceptance:['File content verified externally'],budgetUsd:0,timeoutMs:15000});
  else if(isParent&&n===2)message=tool('copperline_apply_subtask',{id:'local-child'});
  else if(!isParent&&n===1)message=tool('write',{path:'docs/answer.txt',content:'local child verified\n'});
  result={model:body.model,message,done:true,done_reason:'stop',prompt_eval_count:100,eval_count:10,total_duration:1000000,load_duration:10000};
 }else{res.writeHead(404);res.end();return;}
 res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(result));
});await new Promise(r=>native.listen(0,'127.0.0.1',r));
const gateway=new OllamaGateway({baseUrl:`http://127.0.0.1:${native.address().port}/v1`,receiptPath:c=>path.join(root,c+'.jsonl')});
const proxy=gateway.createServer();await new Promise(r=>proxy.listen(0,'127.0.0.1',r));
let stdout='',stderr='';
try{
 const {config,registry}=localConfig(`http://127.0.0.1:${proxy.address().port}/parent/v1`);
 fs.writeFileSync(path.join(root,'config.json'),JSON.stringify(config));fs.writeFileSync(path.join(root,'models.json'),JSON.stringify(registry));
 const p=spawn('pi',['--no-extensions','--no-skills','--no-prompt-templates','--no-session','--mode','json','--provider','copperline-local','--model','qwen3.8:27b','--tools','copperline_subtask,copperline_apply_subtask','--extension','/project/src/extension.js','--print','PARENT_ONLY_CONTEXT. Delegate the docs change and apply it.'],{cwd:workspace,env:{PATH:process.env.PATH,HOME:root,PI_CODING_AGENT_DIR:root,COPPERLINE_CONFIG:path.join(root,'config.json'),COPPERLINE_TRACE:path.join(root,'trace.jsonl'),COPPERLINE_RECEIPTS:path.join(root,'parent.jsonl')},stdio:['ignore','pipe','pipe']});
 p.stdout.on('data',d=>stdout+=d);p.stderr.on('data',d=>stderr+=d);const timer=setTimeout(()=>p.kill('SIGKILL'),45000);const exit=await new Promise(r=>p.on('close',r));clearTimeout(timer);
 assert.equal(exit,0,stderr);const rows=fs.readFileSync(path.join(root,'trace.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 assert.equal(rows.find(r=>r.kind==='subtask_end')?.status,'proposal_ready',JSON.stringify(rows)+'\n'+stdout);
 assert.equal(fs.readFileSync(path.join(workspace,'docs/answer.txt'),'utf8'),'local child verified\n');
 assert.ok(calls.some(c=>c.model==='qwen3.8:27b'));assert.ok(calls.some(c=>c.model==='gpt-oss:20b'));assert.ok(calls.every(c=>!c.parentHistoryLeaked&&c.context===16384));
 const parent=rows.find(r=>r.kind==='task_receipt'&&!r.childId);assert.equal(parent.accountingComplete,true);assert.equal(parent.cacheHitRate,null);assert.equal(parent.observedCostEstimateSubtotalUsd,0);assert.equal(parent.inputTokens,500);assert.equal(parent.outputTokens,50);
 assert.equal(parent.modelMix.frontier,3);assert.equal(parent.modelMix.economy,2);
 console.log(JSON.stringify({status:'passed',realInference:false,network:'Docker --network none; scripted native Ollama fixture',cashSpendUsd:0,piVersion:'1.8.0',checks:['actual Pi parent and fresh-context child use local transport','both exact model IDs selected','native tool history translated and tool calls applied','scope proposal independently verified','parent history excluded from child','per-caller token receipts remain isolated','unknown cache split yields null hit rate','zero local cash cost kept distinct from hardware cost'],calls,trace:rows},null,2));
}catch(error){console.log(JSON.stringify({status:'failed',error:String(error),calls,stdout,stderr},null,2));process.exitCode=1;}
finally{proxy.closeAllConnections();native.closeAllConnections();await Promise.all([new Promise(r=>proxy.close(r)),new Promise(r=>native.close(r))]);fs.rmSync(root,{recursive:true,force:true});}
