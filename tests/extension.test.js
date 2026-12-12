import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import extension from '../src/extension.js';

test('adapter selects at turn boundary, records actual usage, and pins on off command',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'copperline-adapter-'));
  const config=path.join(dir,'config.json'),trace=path.join(dir,'trace.jsonl');
  const policy=JSON.parse(fs.readFileSync(new URL('../policy.json',import.meta.url)));
  const models=JSON.parse(fs.readFileSync(new URL('../models.example.json',import.meta.url))).models;
  for(const key of Object.keys(models)){models[key].provider='offline';models[key].id=key;}
  fs.writeFileSync(config,JSON.stringify({execution:'loopback-mock',policy,models,trustedPaths:['payments/a.js'],acceptanceChecks:[{command:'node',args:['check.mjs']}]}));
  const old={config:process.env.COPPERLINE_CONFIG,trace:process.env.COPPERLINE_TRACE,receipts:process.env.COPPERLINE_RECEIPTS,agentDir:process.env.PI_CODING_AGENT_DIR};
  process.env.COPPERLINE_CONFIG=config;process.env.COPPERLINE_TRACE=trace;process.env.COPPERLINE_RECEIPTS=path.join(dir,'receipts.jsonl');process.env.PI_CODING_AGENT_DIR=dir;
  fs.writeFileSync(path.join(dir,'models.json'),JSON.stringify({providers:{offline:{baseUrl:'http://127.0.0.1:1/parent/v1',api:'openai-completions',apiKey:'dummy-local-only',models:[{id:'frontier',cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}]}}}));
  try{
    const hooks={},commands={};let selected,aborted=false;
    extension({setActiveTools:()=>{assert.fail("Parent tool list must remain owned by Pi");},on:(n,f)=>hooks[n]=f,registerCommand:(n,c)=>commands[n]=c,setModel:async m=>{selected=m;return true;},setThinkingLevel:()=>{},exec:async(command,args,options)=>{assert.equal(command,'node');assert.deepEqual(args,['check.mjs']);assert.equal(options.timeout,10000);return{code:1,stdout:'',stderr:'trusted check failed'};}});
    const ctx={model:{provider:'offline',id:'frontier'},modelRegistry:{find:(provider,id)=>({provider,id})},
      ui:{setStatus:()=>{},notify:()=>{}},getSystemPrompt:()=>'',getContextUsage:()=>({tokens:10}),
      sessionManager:{getBranch:()=>[]},abort:()=>{aborted=true;},waitForIdle:async()=>{}};
    hooks.session_start({},ctx);
    const prompt=hooks.before_agent_start({systemPrompt:'Original instructions'},ctx);
    assert.equal(prompt,undefined);
    const messages=[{role:'toolResult',content:[{type:'text',text:'x'.repeat(50000)}]}];
    const before=JSON.stringify(messages);
    assert.equal(hooks.context({messages}),undefined);
    assert.equal(JSON.stringify(messages),before);
    assert.equal(await hooks.agent_before_settle({outcome:'completed',context:{canContinue:true}},ctx),undefined);
    const shell={toolName:'bash',input:{command:'sleep 500'}};
    hooks.tool_call(shell,ctx);assert.equal(shell.input.timeout,30);
    const oversized={toolName:'bash',input:{command:'sleep 500',timeout:1800}};
    hooks.tool_call(oversized,ctx);assert.equal(oversized.input.timeout,120);
    const read={toolName:'read',input:{path:'a'}};hooks.tool_call(read,ctx);
    assert.deepEqual(read.input,{path:'a'});
    await hooks.turn_start({},ctx);assert.equal(selected.id,'frontier');assert.equal(aborted,false);
    fs.writeFileSync(process.env.COPPERLINE_RECEIPTS,JSON.stringify({id:'test-1',status:'delivered',category:'success',receipt:{status:'complete',uncachedInputTokens:20,cacheReadTokens:0,outputTokens:5}})+'\n');
    hooks.turn_end({message:{role:'assistant',provider:'offline',model:'frontier',usage:{input:20,cacheRead:0,cacheWrite:0,output:5},stopReason:'stop'}},ctx);
    hooks.agent_end({},ctx);
    const boundary=await hooks.agent_before_settle({outcome:'completed',context:{canContinue:false}},ctx);
    assert.equal(boundary,undefined);
    await commands.route.handler('off',ctx);
    const rows=fs.readFileSync(trace,'utf8').trim().split('\n').map(JSON.parse);
    assert.ok(rows.some(r=>r.kind==='extension_loaded'));
    assert.equal(rows.find(r=>r.kind==='decision').actual.uncachedInputTokens,20);
    assert.equal(rows.find(r=>r.kind==='task_receipt').modelMix.frontier,1);
    assert.ok(rows.some(r=>r.kind==='routing_off'));
    hooks.before_agent_start({systemPrompt:''},ctx);await hooks.turn_start({},ctx);assert.equal(selected.id,'frontier');
    const pre=fs.readFileSync(trace,'utf8').trim().split('\n').map(JSON.parse).filter(r=>r.kind==='decision_preflight').at(-1);assert.equal(pre.rule,'routing_off');hooks.session_shutdown();
  }finally{
    for(const [key,value] of [['COPPERLINE_CONFIG',old.config],['COPPERLINE_TRACE',old.trace],['COPPERLINE_RECEIPTS',old.receipts],['PI_CODING_AGENT_DIR',old.agentDir]]){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
    fs.rmSync(dir,{recursive:true});
  }
});

test('adapter refuses a paid live configuration before registering hooks',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'copperline-deny-'));
  const config=path.join(dir,'config.json');
  fs.writeFileSync(config,JSON.stringify({execution:'confirmed-free-only',models:{x:{freeTierConfirmed:true,input:1,output:0,cacheRead:0,cacheWrite:0}}}));
  const previous=process.env.COPPERLINE_CONFIG;process.env.COPPERLINE_CONFIG=config;
  try{assert.throws(()=>extension({}),/nonzero-price/);}finally{
    if(previous===undefined)delete process.env.COPPERLINE_CONFIG;else process.env.COPPERLINE_CONFIG=previous;
    fs.rmSync(dir,{recursive:true});
  }
});

test('final release refuses every historical parent-context transformation flag',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'copperline-context-deny-'));const config=path.join(dir,'config.json');const old=process.env.COPPERLINE_CONFIG;
 try{process.env.COPPERLINE_CONFIG=config;for(const flag of ['experimentalContextProjection','experimentalCodingGuidance','experimentalVerificationContinuations']){fs.writeFileSync(config,JSON.stringify({[flag]:true}));assert.throws(()=>extension({}),/forbids parent context transformations/);}}
 finally{if(old===undefined)delete process.env.COPPERLINE_CONFIG;else process.env.COPPERLINE_CONFIG=old;fs.rmSync(dir,{recursive:true});}
});

test('parent tool overrides fail before any extension hook or tool is registered',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'copperline-tools-deny-'));const config=path.join(dir,'config.json');const old=process.env.COPPERLINE_CONFIG;let touched=false;
 try{process.env.COPPERLINE_CONFIG=config;for(const activeTools of [[],['read','write','bash'],null]){fs.writeFileSync(config,JSON.stringify({activeTools}));assert.throws(()=>extension({on:()=>{touched=true;},registerTool:()=>{touched=true;},setActiveTools:()=>{touched=true;}}),/Parent tool-list overrides are forbidden/);assert.equal(touched,false);}}
 finally{if(old===undefined)delete process.env.COPPERLINE_CONFIG;else process.env.COPPERLINE_CONFIG=old;fs.rmSync(dir,{recursive:true});}
});

test('production extension has no parent context-rewrite or tool-list mutation implementation',()=>{
 const source=fs.readFileSync(new URL('../src/extension.js',import.meta.url),'utf8');
 for(const forbidden of ['pi.setActiveTools','boundedContext(','developmentGuidance','verification.reminder','return {systemPrompt:'])assert.equal(source.includes(forbidden),false,forbidden);
});
