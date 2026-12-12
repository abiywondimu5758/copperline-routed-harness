import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {OllamaGateway} from '../src/ollama-gateway.mjs';
import {LOCAL_MODELS} from '../src/ollama-connection.js';
import extension from '../src/extension.js';
const body={model:LOCAL_MODELS[0],messages:[{role:'user',content:'fixture'}]};
async function fixture({metadataDelay=0,chatDelay=0},run){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'copperline-deadline-'));let chats=0,closed=false;
 const server=http.createServer(async(req,res)=>{
  let text='';for await(const chunk of req)text+=chunk;
  const chat=req.url==='/api/chat';if(chat){chats++;res.on('close',()=>{if(!res.writableEnded)closed=true;});}
  let value=req.url==='/api/tags'?{models:LOCAL_MODELS.map(name=>({name,size:100,digest:'a'.repeat(64)}))}:req.url==='/api/show'?{details:{format:'gguf'},capabilities:['tools']}:req.url==='/api/version'?{version:'fixture'}:{model:body.model,done:true,done_reason:'stop',prompt_eval_count:10,eval_count:2,message:{content:'ok'}};
  const timer=setTimeout(()=>{if(!res.destroyed){res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(value));}},chat?chatDelay:metadataDelay);
  res.on('close',()=>clearTimeout(timer));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const create=timeoutMs=>new OllamaGateway({baseUrl:`http://127.0.0.1:${server.address().port}/v1`,timeoutMs,receiptPath:()=>path.join(dir,'receipts.jsonl')});
 try{await run({create,rows:()=>fs.existsSync(path.join(dir,'receipts.jsonl'))?fs.readFileSync(path.join(dir,'receipts.jsonl'),'utf8').trim().split('\n').map(JSON.parse):[],chats:()=>chats,closed:()=>closed});}
 finally{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
}
test('latency deadline aborts a stalled HTTP generation, records unknown usage and prevents another dispatch',async()=>{
 await fixture({chatDelay:2000},async({create,rows,chats,closed})=>{
  const g=create(180),start=Date.now();const response=await g.dispatch('parent',body);
  assert.equal(response.status,422);assert.ok(Date.now()-start<1000);
  const row=rows()[0];assert.equal(row.category,'latency_deadline');assert.equal(row.latencyDeadlineExceeded,true);assert.equal(row.latencyTargetMs,180);assert.equal(row.upstreamDispatched,true);assert.equal(row.receipt.status,'incomplete');assert.equal(row.fallbackModelSelected,false);
  await new Promise(r=>setTimeout(r,20));assert.equal(closed(),true);
  assert.equal((await g.dispatch('child-one',body)).status,422);assert.equal(chats(),1);assert.equal(rows()[1].diagnosticKind,'latency_halted');
 });
});
test('one deadline spans inventory exchanges, rather than restarting at each HTTP request',async()=>{
 await fixture({metadataDelay:55},async({create,rows,chats})=>{
  const response=await create(130).dispatch('parent',body);
  assert.equal(response.status,422);assert.equal(rows()[0].stage,'inventory');assert.equal(rows()[0].latencyDeadlineExceeded,true);assert.equal(chats(),0);
 });
});
test('a request whose queue wait consumed its deadline never reaches upstream',async()=>{
 await fixture({},async({create,rows,chats})=>{
  const response=await create(100).dispatch('child-waited',body,{acceptedAt:Date.now()-200});
  assert.equal(response.status,422);assert.equal(rows()[0].stage,'request_validation');assert.equal(rows()[0].upstreamDispatched,false);assert.equal(chats(),0);
 });
});
test('timely HTTP response remains delivered with complete usage and explicit deadline metadata',async()=>{
 await fixture({},async({create,rows})=>{
  assert.equal((await create(1000).dispatch('parent',body)).status,200);
  assert.equal(rows()[0].receipt.status,'complete');assert.equal(rows()[0].latencyDeadlineExceeded,false);
 });
});
test('Pi watchdog clears after assistant completion, stops an overdue call and preserves halt',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'copperline-watchdog-'));
 const keys=['COPPERLINE_CONFIG','COPPERLINE_TRACE','COPPERLINE_RECEIPTS','PI_CODING_AGENT_DIR'],previous=keys.map(k=>process.env[k]);
 try{
  const policy=JSON.parse(fs.readFileSync(new URL('../policy.json',import.meta.url)));policy.latencyTargetMs=25;
  const models=JSON.parse(fs.readFileSync(new URL('../models.example.json',import.meta.url))).models;
  for(const [alias,m] of Object.entries(models)){m.provider='offline';m.id=alias;}
  fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify({execution:'loopback-mock',policy,models,trustedPaths:['docs']}));
  fs.writeFileSync(path.join(dir,'models.json'),JSON.stringify({providers:{offline:{baseUrl:'http://127.0.0.1:1/parent/v1',api:'openai-completions',apiKey:'dummy-local-only',models:[{id:'frontier',cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}]}}}));
  for(const [key,value] of Object.entries({COPPERLINE_CONFIG:path.join(dir,'config.json'),COPPERLINE_TRACE:path.join(dir,'trace.jsonl'),COPPERLINE_RECEIPTS:path.join(dir,'raw.jsonl'),PI_CODING_AGENT_DIR:dir}))process.env[key]=value;
  const hooks={};let aborted=0,selections=0;
  extension({on:(name,f)=>hooks[name]=f,registerCommand:()=>{},setModel:async()=>{selections++;return true;},setThinkingLevel:()=>{}});
  const ctx={model:{id:'frontier',provider:'offline'},modelRegistry:{find:()=>ctx.model},getSystemPrompt:()=>'',getContextUsage:()=>({tokens:1}),sessionManager:{getBranch:()=>[]},abort:()=>{aborted++;}};
  await hooks.turn_start({},ctx);hooks.message_end({message:{role:'assistant'}});
  await new Promise(r=>setTimeout(r,60));assert.equal(aborted,0,'Tool execution after a timely assistant reply is not part of its latency deadline');
  hooks.turn_end({message:{role:'assistant',provider:'offline',model:'frontier',stopReason:'stop'}});
  await hooks.turn_start({},ctx);await new Promise(r=>setTimeout(r,60));assert.equal(aborted,1);
  hooks.turn_end({message:{role:'assistant',stopReason:'aborted'}});await hooks.turn_start({},ctx);
  assert.equal(aborted,2);assert.equal(selections,2);
  const rows=fs.readFileSync(process.env.COPPERLINE_TRACE,'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows.find(r=>r.kind==='latency_stop').latencyTargetMs,25);
  assert.equal(rows.find(r=>r.kind==='request_failure').category,'latency_deadline');
 }finally{for(let i=0;i<keys.length;i++){if(previous[i]===undefined)delete process.env[keys[i]];else process.env[keys[i]]=previous[i];}fs.rmSync(dir,{recursive:true,force:true});}
});
