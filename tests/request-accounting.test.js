import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {reconcileRequests,finalizeRequestAccounting} from '../src/request-accounting.js';
const row=(id,n)=>({id,status:'delivered',receipt:{status:'complete',totalInputTokens:n,outputTokens:2,cacheReadTokens:1,cacheAccountingKnown:true}});
test('all parent, maintenance and child requests are counted exactly once after settlement',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'request-ledger-'));
 try{fs.writeFileSync(path.join(dir,'parent.jsonl'),[row('parent',10),row('compaction-after-agent-end',20)].map(JSON.stringify).join('\n')+'\n');fs.writeFileSync(path.join(dir,'child-1.jsonl'),JSON.stringify(row('child',5))+'\n');fs.writeFileSync(path.join(dir,'trace.jsonl'),'{}\n');const r=finalizeRequestAccounting(dir);assert.equal(r.inputTokens,35);assert.equal(r.outputTokens,6);assert.equal(r.accountingComplete,true);assert.equal(Object.keys(r.journalSha256).length,2);assert.equal(r.requestIds.length,3);}finally{fs.rmSync(dir,{recursive:true});}
});
test('unknown upstream usage remains unknown while known partial usage is retained',()=>{
 const r=reconcileRequests([row('known',10),{id:'unknown',status:'failed',receipt:{status:'incomplete'}}]);assert.equal(r.accountingComplete,false);assert.equal(r.inputTokens,10);assert.equal(r.unknownUsageRequests,1);
 assert.throws(()=>reconcileRequests([row('duplicate',1),row('duplicate',2)]),/duplicate/);
});
test('local request cap is not provider quota and has known zero upstream usage',async()=>{
 const {OllamaGateway}=await import('../src/ollama-gateway.mjs');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'local-cap-'));let networkCalls=0;
 try{const file=path.join(dir,'parent.jsonl');const gateway=new OllamaGateway({baseUrl:'http://127.0.0.1:1/v1',maxRequests:0,receiptPath:()=>file,fetchImpl:async()=>{networkCalls++;throw Error('must not dispatch');}});const result=await gateway.dispatch('parent',{model:'gpt-oss:20b',messages:[]});assert.equal(result.status,422);assert.equal(networkCalls,0);const row=JSON.parse(fs.readFileSync(file,'utf8'));assert.equal(row.category,'local_request_limit');assert.equal(row.httpStatus,429);assert.equal(row.receipt.upstreamDispatched,false);assert.equal(reconcileRequests([row]).accountingComplete,true);}finally{fs.rmSync(dir,{recursive:true});}
});

test('a complete label cannot turn absent or invalid native counts into known zero',()=>{
 for(const receipt of [
  {status:'complete',outputTokens:2,cacheReadTokens:0},
  {status:'complete',totalInputTokens:10,outputTokens:-1,cacheReadTokens:0},
  {status:'complete',totalInputTokens:10,outputTokens:2,cacheReadTokens:11},
  {status:'complete',totalInputTokens:10,outputTokens:NaN,cacheReadTokens:0}
 ]){const result=reconcileRequests([row('valid',10),{id:'malformed',receipt}]);assert.equal(result.accountingComplete,false);assert.equal(result.unknownUsageRequests,1);assert.equal(result.inputTokens,10);}
});
