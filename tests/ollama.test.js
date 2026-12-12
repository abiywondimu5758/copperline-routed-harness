import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import {validateOllamaUrl,verifyLocalInventory,localReceipt,nativeRequest,completionResponse,OllamaGateway,upstreamFailureKind} from '../src/ollama-gateway.mjs';
import {localConfig} from '../scripts/ollama-local-runtime.mjs';
import {validateExecutionRegistry,LOCAL_MODELS} from '../src/ollama-connection.js';
const tags={models:LOCAL_MODELS.map(name=>({name,size:100,digest:'a'.repeat(64)}))};
const shows=Object.fromEntries(LOCAL_MODELS.map(name=>[name,{details:{format:'gguf'},capabilities:['tools','thinking']}])) ;
test('upstream diagnostics use fixed categories without copying response bodies',()=>{
 assert.equal(upstreamFailureKind('error parsing tool call: private body'),'upstream_tool_parse_failure');
 assert.equal(upstreamFailureKind('CUDA allocation failed'),'upstream_resource_failure');
 assert.equal(upstreamFailureKind('context length exceeded'),'upstream_context_failure');
 assert.equal(upstreamFailureKind('arbitrary private server response'),'upstream_request_failure');
});
test('local config has exact zero-cost pool and refuses remote Pi connections or nonzero prices',()=>{
 const {config,registry}=localConfig('http://127.0.0.1:123/parent/v1');assert.doesNotThrow(()=>validateExecutionRegistry(config,registry));
 const bad=structuredClone(config);bad.models.frontier.input=.1;assert.throws(()=>validateExecutionRegistry(bad,registry));
 const remote=structuredClone(registry);remote.providers['copperline-local'].baseUrl='https://api.openai.com/v1';assert.throws(()=>validateExecutionRegistry(config,remote));
 const unknown=structuredClone(config);unknown.models.frontier.id='paid-cloud-model';assert.throws(()=>validateExecutionRegistry(unknown,registry));
});
test('upstream URL and inventory reject cloud, redirects-in-URL and remote cleartext',()=>{
 for(const url of ['https://ollama.com/v1','http://server/v1','https://user:secret@server/v1','https://server/v1?key=x'])assert.throws(()=>validateOllamaUrl(url));
 assert.equal(validateOllamaUrl('http://'+[100,64,0,1].join('.')+':11434/v1',{allowTailnetHttp:true}).hostname,[100,64,0,1].join('.'));
 assert.throws(()=>validateOllamaUrl('http://host.docker.internal:9001/v1'));
 assert.equal(validateOllamaUrl('http://host.docker.internal:9001/v1',{allowHostBridge:true}).hostname,'host.docker.internal');
 assert.throws(()=>validateOllamaUrl('http://host.docker.internal.evil.test:9001/v1',{allowHostBridge:true}));
 assert.throws(()=>validateOllamaUrl('http://'+[100,64,0,1].join('.')+':11434/v1'));
 assert.throws(()=>validateOllamaUrl('http://'+[100,128,0,1].join('.')+'/v1',{allowTailnetHttp:true}));
 assert.equal(validateOllamaUrl('https://private.example/ollama/v1').pathname,'/ollama/v1');
 assert.doesNotThrow(()=>verifyLocalInventory(tags,shows));
 const cloud=structuredClone(tags);cloud.models[0].remote_host='https://ollama.com';assert.throws(()=>verifyLocalInventory(cloud,shows));
 const missing=structuredClone(tags);missing.models[0].size=0;assert.throws(()=>verifyLocalInventory(missing,shows));
});
test('native usage keeps cache absence unknown and accounts for length-terminated responses',()=>{
 const raw={done:true,done_reason:'stop',prompt_eval_count:100,eval_count:5};
 assert.equal(localReceipt(raw).cacheAccountingKnown,false);assert.equal(localReceipt(raw).allowSavingsClaim,false);
 const known=localReceipt({...raw,prompt_eval_cached_count:40});assert.equal(known.uncachedInputTokens,60);assert.equal(known.cacheReadTokens,40);
 const truncated=localReceipt({...raw,done_reason:'length'});
 assert.equal(truncated.status,'complete');assert.equal(truncated.generationComplete,false);
 assert.equal(truncated.outputTokens,5);assert.equal(truncated.allowSavingsClaim,false);
 assert.equal(localReceipt({...raw,done:false,done_reason:'length'}).status,'incomplete');
 assert.equal(localReceipt({...raw,done_reason:'unexpected'}).status,'incomplete');
 assert.equal(localReceipt({...raw,eval_count:undefined}).status,'incomplete');
});
test('transport maps effort, tool history and caps output without changing prompt content',()=>{
 const body={model:'gpt-oss:20b',reasoning_effort:'high',max_tokens:9999,messages:[{role:'assistant',content:null,tool_calls:[{id:'abc',function:{name:'read',arguments:'{"path":"docs/a"}'}}]},{role:'tool',tool_call_id:'abc',content:'result'}]};
 const n=nativeRequest(body);assert.equal(n.think,'high');assert.equal(n.options.num_predict,2048);assert.equal(n.messages[1].tool_name,'read');assert.equal(n.messages[1].content,'result');
 assert.equal(nativeRequest({...body,model:'qwen3.8:27b'}).think,true);
 assert.throws(()=>nativeRequest({...body,model:'gpt-oss:20b-cloud'}));
 const response=completionResponse({model:body.model,done:true,done_reason:'stop',prompt_eval_count:10,eval_count:2,message:{tool_calls:[{function:{name:'read',arguments:{path:'docs/a'}}}]}},{...body,stream:true},'id');
 assert.match(response.body,/tool_calls/);assert.match(response.body,/\[DONE\]/);assert.doesNotMatch(response.body,/cached_tokens/);
});
test('HTTP gateway serializes parent and child, attributes receipts, never forwards credentials into request body',async()=>{
 let active=0,maxActive=0,calls=0;const rows=[];
 const fetchImpl=async(url,options)=>{
  assert.equal(options.redirect,'error');assert.equal(options.headers.authorization,'Bearer private-secret');assert.ok(!options.body?.includes('private-secret'));
  let data;
  if(url.endsWith('/api/tags'))data=tags;
  else if(url.endsWith('/api/show'))data=shows[JSON.parse(options.body).model];
  else if(url.endsWith('/api/version'))data={version:'test'};
  else{active++;maxActive=Math.max(active,maxActive);await new Promise(r=>setTimeout(r,10));calls++;active--;data={model:JSON.parse(options.body).model,done:true,done_reason:'stop',prompt_eval_count:20,eval_count:2,message:{content:'ok'}};}
  return{ok:true,json:async()=>data};
 };
 const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ollama-test-'));
 const g=new OllamaGateway({baseUrl:'https://private.example/v1',token:'private-secret',fetchImpl,receiptPath:c=>path.join(dir,c+'.jsonl')});const server=g.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
 const base='http://127.0.0.1:'+server.address().port;
 const request=caller=>fetch(base+'/'+caller+'/v1/chat/completions',{method:'POST',body:JSON.stringify({model:'gpt-oss:20b',messages:[{role:'user',content:'hi'}],stream:true})});
 const responses=await Promise.all([request('parent'),request('child-a')]);for(const r of responses){assert.equal(r.status,200);assert.match(await r.text(),/\[DONE\]/);}
 assert.equal(maxActive,1);assert.equal(calls,2);
 for(const caller of ['parent','child-a']){const row=JSON.parse(fs.readFileSync(path.join(dir,caller+'.jsonl')));assert.equal(row.caller,caller);assert.equal(row.receipt.status,'complete');}
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
});

test('single-model local run pins the parent and child policy and rejects cross-model dispatch before network use',async()=>{
 const {config}=localConfig('http://127.0.0.1:123/parent/v1',{pinnedModel:'gpt-oss:20b'});
 assert.equal(config.routingDisabled,true);assert.equal(config.policy.pinnedModel,'economy');assert.equal(config.policy.defaultModel,'economy');
 let requests=0;
 const gateway=new OllamaGateway({baseUrl:'http://127.0.0.1:123/v1',allowedModels:['gpt-oss:20b'],fetchImpl:async()=>{requests++;throw Error('Must not fetch');}});
 const result=await gateway.dispatch('parent',{model:'qwen3.8:27b',messages:[]});assert.equal(result.status,422);assert.equal(requests,0);
});

test('sequential residency unloads and verifies empty before another model generation',async()=>{
 const events=[],operations=[];let resident=null;
 const fake=async(url,options)=>{
  const body=options.body?JSON.parse(options.body):null;let data;
  if(url.endsWith('/api/tags'))data=tags;
  else if(url.endsWith('/api/show'))data=shows[body.model];
  else if(url.endsWith('/api/version'))data={version:'test'};
  else if(url.endsWith('/api/ps')){operations.push('ps:'+resident);data={models:resident?[{name:resident}]:[]};}
  else if(url.endsWith('/api/generate')){operations.push('unload:'+body.model);assert.equal(body.keep_alive,0);assert.equal(body.prompt,undefined);resident=null;data={done:true};}
  else{assert.ok(resident===null||resident===body.model,'no generation may load a second resident model');resident=body.model;operations.push('chat:'+body.model);data={model:body.model,done:true,done_reason:'stop',prompt_eval_count:10,eval_count:2,message:{content:'ok'}};}
  return{ok:true,json:async()=>data};
 };
 const g=new OllamaGateway({baseUrl:'http://127.0.0.1:1/v1',fetchImpl:fake,sequentialResidency:true,residencyEvent:e=>events.push(e)});
 for(const model of ['qwen3.8:27b','gpt-oss:20b','qwen3.8:27b'])assert.equal((await g.dispatch('parent',{model,messages:[]})).status,200);
 const firstUnload=operations.indexOf('unload:qwen3.8:27b'),nextChat=operations.indexOf('chat:gpt-oss:20b');assert.ok(firstUnload<nextChat);assert.ok(operations.slice(firstUnload,nextChat).includes('ps:null'));
 assert.equal(events.filter(e=>e.kind==='model_unload_verified').length,2);await g.releaseOwned();assert.equal(resident,null);
});

test('sequential residency fails closed if unload fails or another run owns a resident model',async()=>{
 for(const caseName of ['unload-fails','other-owner']){
  let resident=null,chats=0;
  const fake=async(url,options)=>{
   const b=options.body?JSON.parse(options.body):{};let data;
   if(url.endsWith('/api/tags'))data=tags;else if(url.endsWith('/api/show'))data=shows[b.model];else if(url.endsWith('/api/version'))data={version:'test'};
   else if(url.endsWith('/api/ps'))data={models:resident?[{name:resident}]:[]};
   else if(url.endsWith('/api/generate'))return{ok:false,status:500};
   else{chats++;resident=b.model;data={model:b.model,done:true,done_reason:'stop',prompt_eval_count:1,eval_count:1,message:{content:'ok'}};}
   return{ok:true,json:async()=>data};
  };
  const g=new OllamaGateway({baseUrl:'http://127.0.0.1:1/v1',fetchImpl:fake,sequentialResidency:true});
  if(caseName==='other-owner')resident='qwen3.8:27b';else assert.equal((await g.dispatch('parent',{model:'qwen3.8:27b',messages:[]})).status,200);
  const before=chats;assert.notEqual((await g.dispatch('parent',{model:'gpt-oss:20b',messages:[]})).status,200);assert.equal(chats,before);
 }
});

test('local evaluation derives safeguards from the versioned policy file',async()=>{
 const fs=await import('node:fs');const base=JSON.parse(fs.readFileSync(new URL('../policy.json',import.meta.url)));
 const {config}=localConfig('http://127.0.0.1:1/parent/v1');
 assert.deepEqual(config.policy.stepUp,base.stepUp);assert.equal(config.policy.stepDownAfterCleanTurns,base.stepDownAfterCleanTurns);assert.deepEqual(config.policy.sensitivePaths,base.sensitivePaths);assert.equal(config.policy.budgetUsd,0);assert.match(config.policy.version,new RegExp('^'+base.version));
});
test('upstream tool-parser failure stays unknown and is not exposed as an auto-retryable5xx',async()=>{
 const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'unknown-usage-'));let chats=0;
 try{const file=path.join(dir,'parent.jsonl');const fetchImpl=async(url,options)=>{if(url.endsWith('/api/tags'))return{ok:true,json:async()=>tags};if(url.endsWith('/api/show'))return{ok:true,json:async()=>shows[JSON.parse(options.body).model]};if(url.endsWith('/api/version'))return{ok:true,json:async()=>({version:'test'})};chats++;return{ok:false,status:500,json:async()=>({error:'error parsing tool call: private response content'})};};const gateway=new OllamaGateway({baseUrl:'http://127.0.0.1:1/v1',fetchImpl,receiptPath:()=>file});const response=await gateway.dispatch('parent',{model:'gpt-oss:20b',messages:[]});assert.equal(chats,1);assert.equal(response.status,422);const row=JSON.parse(fs.readFileSync(file,'utf8'));assert.equal(row.httpStatus,500);assert.equal(row.diagnosticKind,'upstream_tool_parse_failure');assert.equal(row.receipt.status,'incomplete');assert.ok(!fs.readFileSync(file,'utf8').includes('private response content'));}finally{fs.rmSync(dir,{recursive:true});}
});
