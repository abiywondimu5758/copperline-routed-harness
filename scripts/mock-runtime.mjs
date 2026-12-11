import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {CompatibilityGateway,SharedLimiter} from '../src/safeguards.mjs';
export async function startFixture(root,{parentCaller='parent',subtasks=true}={}){
 fs.mkdirSync(root,{recursive:true});const counts=new Map(),calls=[];
 const spec={id:'doc-child',objective:'Write docs/answer.txt with child verified',allowedPaths:['docs'],context:'The required text is child verified.',acceptance:['docs/answer.txt contains child verified'],budgetUsd:0.2,timeoutMs:15000};
 const raw=http.createServer(async(req,res)=>{
  let text='';for await(const c of req)text+=c;const body=JSON.parse(text),caller=req.url.split('/')[1],n=(counts.get(caller)??0)+1;counts.set(caller,n);calls.push({caller,n,model:body.model,parentHistoryLeaked:caller.startsWith('child-')&&JSON.stringify(body).includes('PARENT_ONLY_CONTEXT')});
  if(caller==='child-timeout'){return;}
  res.writeHead(200,{'content-type':'text/event-stream'});const send=x=>res.write('data: '+JSON.stringify({id:caller+'-'+n,object:'chat.completion.chunk',created:1,model:body.model,...x})+'\n\n');send({choices:[{index:0,delta:{role:'assistant'},finish_reason:null}]});
  let tool,args;
  if(caller.startsWith('child-')){
   if(n===1){tool='write';args={path:'/tmp/copperline-forbidden.txt',content:'must be blocked'};}
   if(n===2){tool='write';args={path:'docs/answer.txt',content:'child verified\n'};}
  }else if(subtasks){if(n===1){tool='copperline_subtask';args=spec;}if(n===2){tool='copperline_apply_subtask';args={id:spec.id};}}
  if(tool){send({choices:[{index:0,delta:{tool_calls:[{index:0,id:caller+'-t'+n,type:'function',function:{name:tool,arguments:JSON.stringify(args)}}]},finish_reason:null}]});send({choices:[{index:0,delta:{},finish_reason:'tool_calls'}]});}
  else{send({choices:[{index:0,delta:{content:'Fixture completed; independent verifier must check the file.'},finish_reason:null}]});send({choices:[{index:0,delta:{},finish_reason:'stop'}]});}
  send({choices:[],usage:{prompt_tokens:100,completion_tokens:10,total_tokens:110,prompt_tokens_details:{cached_tokens:0}}});res.end('data: [DONE]\n\n');
 });await new Promise(r=>raw.listen(0,'127.0.0.1',r));
 const gateway=new CompatibilityGateway({providerUrl:'http://127.0.0.1:'+raw.address().port,limiter:new SharedLimiter({capacity:2,windowMs:100}),rates:{input:0,cacheRead:0,output:0},receiptPath:caller=>path.join(root,caller+'.jsonl')});
 const server=gateway.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const policy={version:'saturday-smoke-1',engine:'signals',allowedModels:['frontier','economy'],pinnedModel:'frontier',defaultModel:'frontier',budgetUsd:1,latencyTargetMs:30000,minimumConfidence:0.8,sensitivePaths:['payments','auth'],sensitiveTier:2,unknownScopeTier:2,stepUp:{failedCommands:2,failedTests:1,noProgressTurns:3},stepDownAfterCleanTurns:3,minimumSwitchSavingsUsd:0.001};
 const models={};for(const [id,tier] of [['frontier',2],['economy',1]])models[id]={provider:'offline',id,tier,efforts:['off','high'],input:0,output:0,cacheRead:0,cacheWrite:0,cacheTtlMs:300000,cacheMinTokens:1024};
 const registry={providers:{offline:{baseUrl:'http://127.0.0.1:'+server.address().port+'/'+parentCaller+'/v1',api:'openai-completions',apiKey:'dummy-local-only',models:Object.keys(models).map(id=>({id,name:id,reasoning:false,input:['text'],contextWindow:32000,maxTokens:1000,cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}))}}};
 return{calls,gateway,registry,config:{execution:'loopback-mock',models,policy,trustedPaths:['docs'],taskTimeoutMs:60000,subtasks},close:()=>{raw.closeAllConnections();server.closeAllConnections();raw.close();server.close();}};
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 const root=process.env.COPPERLINE_FIXTURE_ROOT??'/tmp/copperline-fixture';const f=await startFixture(root);fs.writeFileSync(path.join(root,'models.json'),JSON.stringify(f.registry));fs.writeFileSync(path.join(root,'config.json'),JSON.stringify(f.config));fs.writeFileSync(path.join(root,'ready'),'ready');
 process.on('SIGTERM',()=>{fs.writeFileSync(path.join(root,'provider-calls.json'),JSON.stringify(f.calls,null,2));fs.writeFileSync(path.join(root,'gateway.json'),JSON.stringify(f.gateway.summary(),null,2));f.close();});
}
