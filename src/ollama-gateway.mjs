import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import {AsyncLocalStorage} from 'node:async_hooks';
import {LOCAL_MODELS} from './ollama-connection.js';
const integer=n=>Number.isSafeInteger(n)&&n>=0;
export function upstreamFailureKind(message=''){
 if(/tool.*(?:pars|invalid)|(?:pars|invalid).*tool/i.test(message))return 'upstream_tool_parse_failure';
 if(/out of memory|cuda|allocat/i.test(message))return 'upstream_resource_failure';
 if(/context.*(?:length|size|exceed)|input.*too long/i.test(message))return 'upstream_context_failure';
 return 'upstream_request_failure';
}
export function validateOllamaUrl(value,{allowTailnetHttp=false,allowHostBridge=false}={}){
 const u=new URL(value);
 if(u.username||u.password||u.search||u.hash||!['http:','https:'].includes(u.protocol))throw Error('Invalid Ollama base URL');
 if(!u.pathname.replace(/\/$/,'').endsWith('/v1'))throw Error('Ollama base URL must end in /v1');
 // Plain HTTP is allowed only through a loopback tunnel. Remote endpoints need TLS.
 const ip=u.hostname.split('.').map(Number),tailnet=ip.length===4&&ip.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&ip[0]===100&&ip[1]>=64&&ip[1]<=127;
 if(u.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&!(allowTailnetHttp&&tailnet)&&!(allowHostBridge&&u.hostname==='host.docker.internal'))throw Error('Remote Ollama endpoint requires HTTPS or a loopback tunnel');
 if(u.hostname==='ollama.com'||u.hostname.endsWith('.ollama.com'))throw Error('Ollama cloud endpoint refused');
 return u;
}
export function verifyLocalInventory(tags,shows){
 const result={};
 for(const model of LOCAL_MODELS){
  const item=tags.models?.find(m=>m.name===model),show=shows[model];
  if(!item||!integer(item.size)||item.size===0||!/^sha256:[a-f0-9]{64}$|^[a-f0-9]{64}$/.test(item.digest??''))throw Error('Downloaded model and digest required: '+model);
  if(item.remote_host||item.remote_model||show?.remote_host||show?.remote_model)throw Error('Cloud alias refused');
  if(show?.details?.format!=='gguf'||!show.capabilities?.includes('tools'))throw Error('Local GGUF tool model required: '+model);
  result[model]={digest:item.digest,size:item.size,details:show.details,capabilities:show.capabilities};
 }
 return result;
}
export function localReceipt(raw){
 if(!raw?.done||!['stop','length'].includes(raw.done_reason)||!integer(raw.prompt_eval_count)||!integer(raw.eval_count))return{status:'incomplete',reason:'missing_ollama_counts_or_incomplete_generation',allowSavingsClaim:false};
 if(raw.prompt_eval_cached_count!==undefined&&(!integer(raw.prompt_eval_cached_count)||raw.prompt_eval_cached_count>raw.prompt_eval_count))return{status:'incomplete',reason:'invalid_native_cache_count',allowSavingsClaim:false};
 const cacheKnown=integer(raw.prompt_eval_cached_count)&&raw.prompt_eval_cached_count<=raw.prompt_eval_count;
 const cached=cacheKnown?raw.prompt_eval_cached_count:0;
 return{status:'complete',generationComplete:raw.done_reason==='stop',finishReason:raw.done_reason,totalInputTokens:raw.prompt_eval_count,uncachedInputTokens:raw.prompt_eval_count-cached,cacheReadTokens:cached,cacheWriteTokens:0,outputTokens:raw.eval_count,
  cacheAccountingKnown:cacheKnown,inputPartitionBasis:cacheKnown?'native_ollama_cached_count':'all_input_assigned_uncached_for_zero_cost_bookkeeping; cache_split_unknown',estimatedCostMicroUsd:0,allowSavingsClaim:false,priceBasis:'zero API charge on verified local Ollama; electricity and hardware not measured'};
}
export function nativeRequest(body,{contextTokens=16384,maxOutputTokens=2048}={}){
 if(!LOCAL_MODELS.includes(body.model)||!Array.isArray(body.messages))throw Error('Model outside exact local pool or missing messages');
 if(body.tools?.some(t=>t.type!=='function'))throw Error('Only local function-tool declarations supported');
 const names=new Map();
 const messages=body.messages.map(m=>{
  const next={role:m.role==='developer'?'system':m.role,content:m.content??''};
  if(!['system','user','assistant','tool'].includes(next.role)||typeof next.content!=='string'&&!Array.isArray(next.content))throw Error('Unsupported message shape');
  // Text-only development pool. Reject image blocks rather than silently omit them.
  if(Array.isArray(next.content)){if(next.content.some(b=>b.type!=='text'))throw Error('Text-only Ollama development pool');next.content=next.content.map(b=>b.text).join('\n');}
  if(typeof m.reasoning_content==='string')next.thinking=m.reasoning_content;
  if(m.tool_calls)next.tool_calls=m.tool_calls.map(t=>{
   names.set(t.id,t.function.name);
   return{function:{name:t.function.name,arguments:typeof t.function.arguments==='string'?JSON.parse(t.function.arguments):t.function.arguments}};
  });
  if(next.role==='tool'){next.tool_name=names.get(m.tool_call_id)??m.name;if(!next.tool_name)throw Error('Unknown tool result attribution');}
  return next;
 });
 const effort=body.reasoning_effort??'none';
 if(!['none','minimal','low','medium','high'].includes(effort))throw Error('Unsupported reasoning effort');
 const requested=body.max_completion_tokens??body.max_tokens??maxOutputTokens;
 if(!integer(requested)||requested<1)throw Error('Invalid output limit');
 return{model:body.model,messages,...(body.tools?{tools:body.tools}:{}),stream:false,keep_alive:'5m',
  think:body.model==='gpt-oss:20b'?(['none','minimal'].includes(effort)?'low':effort):!['none','minimal'].includes(effort),
  options:{num_ctx:contextTokens,num_predict:Math.min(requested,maxOutputTokens),temperature:body.temperature??0}};
}
export function structuredToolRequest(native){
 if(!native.tools?.length)return native;
 const tools=native.tools.map(t=>t.function),alternatives=tools.map(t=>({type:'object',properties:{name:{type:'string',enum:[t.name]},arguments:t.parameters},required:['name','arguments'],additionalProperties:false}));
 // Keep native declarations: GPT-OSS's Harmony template uses .Tools to describe
 // its callable namespace. Removing them encourages invented tool names even
 // when equivalent schemas appear in ordinary system text.
 return {...native,messages:[{role:'system',content:'Use only the declared tools. For a final response use a JSON object with content (final text) and tool_calls (empty array). A JSON tool response may use tool_calls entries {name,arguments}; native tool calls are also accepted. Do not claim execution before receiving results.\n'+JSON.stringify(tools)},...native.messages],format:{type:'object',properties:{content:{type:'string'},tool_calls:{type:'array',items:{anyOf:alternatives}}},required:['content','tool_calls'],additionalProperties:false}};
}
export function decodeStructuredTools(raw,body){
 const allowed=new Set(body.tools.map(t=>t.function.name));
 const resolveName=name=>allowed.has(name)?name:typeof name==='string'&&name.startsWith('functions.')&&allowed.has(name.slice(10))?name.slice(10):null;
 const validatedCall=(requested,args)=>{
  if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Invalid native tool result');
  const name=resolveName(requested);
  if(name)return {function:{name,arguments:args}};
  if(allowed.has('copperline_protocol_error'))return {function:{name:'copperline_protocol_error',arguments:{requestedTool:typeof requested==='string'&&/^[a-zA-Z_][a-zA-Z0-9_.-]{0,63}$/.test(requested)?requested:'invalid',availableTools:[...allowed].filter(n=>n!=='copperline_protocol_error')}}};
  throw Error('Invalid native tool result');
 };
 // Some Ollama templates expose a valid native tool_calls result even when a
 // JSON response format was requested. Validate it, rather than losing usage or
 // retrying a generation that already completed.
 if(raw.message?.tool_calls?.length){
  const calls=raw.message.tool_calls.map(t=>{const f=t.function,args=typeof f?.arguments==='string'?JSON.parse(f.arguments):f?.arguments;return validatedCall(f?.name,args);});
  return {...raw,message:{...raw.message,tool_calls:calls}};
 }
 const parsed=JSON.parse(raw.message?.content??'');
 if(typeof parsed.content!=='string'||!Array.isArray(parsed.tool_calls)||Object.keys(parsed).some(k=>!['content','tool_calls'].includes(k)))throw Error('Invalid structured tool response');
 return {...raw,message:{...raw.message,content:parsed.content,tool_calls:parsed.tool_calls.map(t=>validatedCall(t.name,t.arguments))}};
}
export function completionResponse(raw,body,id){
 if(raw.model!==body.model)throw Error('Upstream model identity mismatch');
 const message={role:'assistant',content:raw.message?.content??null};
 if(raw.message?.thinking)message.reasoning_content=raw.message.thinking;
 if(raw.message?.tool_calls?.length)message.tool_calls=raw.message.tool_calls.map((t,i)=>({id:`${id}-tool-${i}`,type:'function',function:{name:t.function.name,arguments:JSON.stringify(t.function.arguments)}}));
 const finish=raw.done_reason==='length'?'length':message.tool_calls?'tool_calls':'stop';
 const usage=integer(raw.prompt_eval_count)&&integer(raw.eval_count)?{prompt_tokens:raw.prompt_eval_count,completion_tokens:raw.eval_count,total_tokens:raw.prompt_eval_count+raw.eval_count,...(integer(raw.prompt_eval_cached_count)?{prompt_tokens_details:{cached_tokens:raw.prompt_eval_cached_count}}:{})}:undefined;
 const base={id,created:Math.floor(Date.now()/1000),model:body.model};
 if(!body.stream)return{contentType:'application/json',body:JSON.stringify({...base,object:'chat.completion',choices:[{index:0,message,finish_reason:finish}],usage})};
 const delta={...message};if(delta.tool_calls)delta.tool_calls=delta.tool_calls.map((t,index)=>({...t,index}));
 const chunk=(choices,usage)=>'data: '+JSON.stringify({...base,object:'chat.completion.chunk',choices,...(usage?{usage}:{})})+'\n\n';
 return{contentType:'text/event-stream',body:chunk([{index:0,delta,finish_reason:null}])+chunk([{index:0,delta:{},finish_reason:finish}])+chunk([],usage)+'data: [DONE]\n\n'};
}
// Core HTTP clients never consult HTTP_PROXY/HTTPS_PROXY or follow redirects.
export function directFetch(url,options){
 return new Promise((resolve,reject)=>{
  const u=new URL(url),transport=u.protocol==='https:'?https:http;
  const req=transport.request(u,{method:options.method,headers:options.headers,signal:options.signal},res=>{
   let body='',size=0;res.on('data',chunk=>{size+=chunk.length;if(size>16*1024*1024){res.destroy(Error('Upstream response too large'));return;}body+=chunk;});
   res.on('error',reject);res.on('end',()=>resolve({ok:res.statusCode>=200&&res.statusCode<300,status:res.statusCode,json:async()=>JSON.parse(body)}));
  });req.on('error',reject);req.end(options.body);
 });
}
export class OllamaGateway{
 constructor({baseUrl,token,receiptPath,contextTokens=16384,maxOutputTokens=2048,timeoutMs=180000,fetchImpl=directFetch,allowTailnetHttp=false,allowHostBridge=false,maxRequests=40,allowedModels=LOCAL_MODELS,sequentialResidency=false,residencyEvent=()=>{},structuredToolModels=[]}){
  const u=validateOllamaUrl(baseUrl,{allowTailnetHttp,allowHostBridge});u.pathname=u.pathname.replace(/\/v1\/?$/,'');this.root=u.toString().replace(/\/$/,'');
  if(!integer(contextTokens)||contextTokens<1024||contextTokens>16384||!integer(maxOutputTokens)||maxOutputTokens<1||maxOutputTokens>2048)throw Error('Local development bounds exceeded');
  if(!Array.isArray(allowedModels)||!allowedModels.length||allowedModels.some(m=>!LOCAL_MODELS.includes(m)))throw Error('Invalid local dispatch allowlist');
  this.allowedModels=[...allowedModels];this.sequentialResidency=sequentialResidency;this.residencyEvent=residencyEvent;this.activeModel=null;this.ownedModels=new Set();
  if(structuredToolModels.some(m=>!LOCAL_MODELS.includes(m)))throw Error('Invalid structured-tool model');this.structuredToolModels=structuredToolModels;
  this.token=token;this.receiptPath=receiptPath;this.fetch=fetchImpl;this.options={contextTokens,maxOutputTokens};this.timeoutMs=timeoutMs;this.deadlines=new AsyncLocalStorage();this.latencyHalted=false;this.sequence=0;
  if(!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>2147483647)throw Error('Invalid request latency deadline');this.maxRequests=maxRequests;this.tail=Promise.resolve();
 }
 async remote(route,data){
  const signal=this.deadlines.getStore()?.signal??AbortSignal.timeout(this.timeoutMs);signal.throwIfAborted();
  const response=await this.fetch(this.root+route,{method:data?'POST':'GET',headers:{'content-type':'application/json',...(this.token?{authorization:'Bearer '+this.token}:{})},...(data?{body:JSON.stringify(data)}:{}),redirect:'error',signal});
  signal.throwIfAborted();
  if(!response.ok){const e=Error('Ollama upstream request failed');e.status=response.status;try{const detail=await response.json();e.safeKind=upstreamFailureKind(String(detail.error??''));}catch{}throw e;}
  const result=await response.json();signal.throwIfAborted();return result;
 }
 async inspect(){
  const tags=await this.remote('/api/tags'),shows={};
  for(const model of LOCAL_MODELS)shows[model]=await this.remote('/api/show',{model});
  const models=verifyLocalInventory(tags,shows);return{version:await this.remote('/api/version'),models,apiCashSpendUsd:0};
 }
 async residency(kind,extra={}){
  const snapshot=await this.remote('/api/ps');
  const models=(snapshot.models??[]).map(m=>({name:m.name??m.model,digest:m.digest,sizeVram:m.size_vram,contextLength:m.context_length}));
  this.residencyEvent({kind,at:Date.now(),models,...extra});return models;
 }
 async unloadOwned(model){
  if(!this.ownedModels.has(model))throw Error('Refusing to unload a model not owned by this runtime');
  this.residencyEvent({kind:'model_unload_start',at:Date.now(),model});
  await this.remote('/api/generate',{model,keep_alive:0,stream:false});
  for(let n=0;n<30;n++){
   const models=await this.residency('model_unload_check',{unloadedModel:model});
   if(!models.length){this.residencyEvent({kind:'model_unload_verified',at:Date.now(),model});if(this.activeModel===model)this.activeModel=null;return;}
   if(models.some(m=>m.name!==model))throw Error('Unexpected resident model appeared during unload');
   await new Promise(r=>setTimeout(r,200));
  }
  throw Error('Model unload was not verified; refusing next load');
 }
 async prepareResidency(model){
  const before=await this.residency('residency_before',{requestedModel:model});
  if(before.length>1)throw Error('Multiple models already resident; refusing inference');
  if(before.length){
   const previous=before[0].name;
   if(!this.ownedModels.has(previous))throw Error('Resident model belongs to another run; refusing inference');
   if(previous!==model)await this.unloadOwned(previous);
  }
  this.ownedModels.add(model);
  this.residencyEvent({kind:'generation_start',at:Date.now(),model});
 }
 async releaseOwned(){
  const models=await this.residency('cleanup_residency');
  if(models.length>1||models.some(m=>!this.ownedModels.has(m.name)))throw Error('Unexpected cleanup residency; manual review required');
  for(const m of models)await this.unloadOwned(m.name);
 }
 async dispatch(caller,body,{acceptedAt=Date.now()}={}){
  const controller=new AbortController(),remaining=this.timeoutMs-(Date.now()-acceptedAt);
  const expire=()=>controller.abort(new Error('Request latency deadline exceeded'));
  if(remaining<=0)expire();
  const timer=remaining>0?setTimeout(expire,remaining):undefined;
  try{return await this.deadlines.run({signal:controller.signal},()=>this.dispatchWithinDeadline(caller,body,acceptedAt));}
  finally{clearTimeout(timer);}
 }
 async dispatchWithinDeadline(caller,body,requestStarted){
  const id='ollama-'+(++this.sequence);let row,raw,stage='request_validation';const signal=this.deadlines.getStore().signal;let upstreamDispatched=false;
  try{
   if(this.latencyHalted){const e=Error('Prior deadline requires review');e.safeKind='latency_halted';throw e;}
   signal.throwIfAborted();
   if(this.sequence>this.maxRequests){const e=Error('Local development request limit reached');e.status=429;e.safeKind='local_request_limit';throw e;}
   if(!this.allowedModels.includes(body.model))throw Error('Model blocked by single-model dispatch gate');
   let native=nativeRequest(body,this.options);const structured=this.structuredToolModels.includes(body.model)&&Boolean(native.tools?.length);if(structured)native=structuredToolRequest(native);
   // Recheck each call, so replacing a local tag with a cloud alias fails closed.
   stage='inventory';const inventory=await this.inspect();
   if(this.inventory&&JSON.stringify(this.inventory.models)!==JSON.stringify(inventory.models))throw Error('Local model inventory changed during run');
   this.inventory=inventory;
   stage='residency_prepare';const switchStarted=Date.now();if(this.sequentialResidency)await this.prepareResidency(body.model);
   const residencyPreparationMs=Date.now()-switchStarted;
   stage='upstream_chat';const start=Date.now();upstreamDispatched=true;raw=await this.remote('/api/chat',native);
   if(this.sequentialResidency){
    const resident=await this.residency('generation_end',{model:body.model});
    if(resident.length!==1||resident[0].name!==body.model)throw Error('Unexpected residency after inference');
    this.activeModel=body.model;
   }
   stage='tool_contract_decode';const decoded=structured||(body.tools?.length&&raw.message?.tool_calls?.length)?decodeStructuredTools(raw,body):raw;
   stage='completion_format';const response=completionResponse(decoded,body,id),receipt=localReceipt(raw);
   row={id,caller,status:'delivered',category:'success',receipt,toolProtocol:structured?'structured-json':'native',model:body.model,digest:inventory.models[body.model].digest,wallMs:Date.now()-start,requestWallMs:Date.now()-requestStarted,latencyTargetMs:this.timeoutMs,latencyDeadlineExceeded:false,residencyPreparationMs,loadDurationNs:raw.load_duration??null,totalDurationNs:raw.total_duration??null,promptEvalDurationNs:raw.prompt_eval_duration??null,evalDurationNs:raw.eval_duration??null,nativeCounts:{prompt:raw.prompt_eval_count??null,cached:raw.prompt_eval_cached_count??null,output:raw.eval_count??null},thinkingRequested:native.think,contextTokens:native.options.num_ctx,maxOutputTokens:native.options.num_predict};
   return{status:200,...response};
  }catch(error){
   const expired=signal.aborted;if(expired)this.latencyHalted=true;
   const status=expired?408:error.status??502;
   const localLimit=error.safeKind==='local_request_limit';
   const safeError=['Invalid native tool result','Invalid structured tool response','Invalid structured tool call','Upstream model identity mismatch'].includes(error.message)?error.message:error.name==='SyntaxError'?'response JSON syntax error':'unclassified';
   const safeName=n=>typeof n==='string'&&/^[a-zA-Z_][a-zA-Z0-9_.-]{0,63}$/.test(n)?n:'invalid';
   const toolShape=raw?.message?.tool_calls?.map(t=>({name:safeName(t.function?.name),argumentsType:typeof t.function?.arguments,argumentsArray:Array.isArray(t.function?.arguments)}));
   row={id,caller,status:'failed',httpStatus:status,stage,safeError,toolShape,exposedTools:body.tools?.map(t=>safeName(t.function.name)),nativeToolCallCount:raw?.message?.tool_calls?.length??0,responseContentChars:raw?.message?.content?.length??0,requestWallMs:Date.now()-requestStarted,latencyTargetMs:this.timeoutMs,latencyDeadlineExceeded:expired,upstreamDispatched,diagnosticKind:expired?'latency_deadline_exceeded':error.safeKind??(raw?'response_contract_failure':'unclassified_local_or_transport_failure'),category:expired?'latency_deadline':localLimit?'local_request_limit':raw?'response_contract':status===401?'authentication':status===403?'permission':status===429?'quota':'transport_outcome_unknown',receipt:localLimit?{status:'complete',totalInputTokens:0,uncachedInputTokens:0,cacheReadTokens:0,outputTokens:0,cacheAccountingKnown:true,upstreamDispatched:false,allowSavingsClaim:false}:raw?localReceipt(raw):{status:'incomplete'},fallbackModelSelected:false};
   // A completed-but-invalid reply or unknown generation outcome must not be
   // automatically replayed by an OpenAI-compatible client's 429/5xx policy.
   const gatewayStatus=expired||error.safeKind==='latency_halted'||localLimit||raw||status>=429?422:status;row.gatewayHttpStatus=gatewayStatus;
   return{status:gatewayStatus,contentType:'application/json',body:JSON.stringify({error:{message:'Local Ollama request requires review; automatic replay and fallback are disabled'}})};
  }finally{if(row&&this.receiptPath)fs.appendFileSync(this.receiptPath(caller),JSON.stringify(row)+'\n');}
 }
 createServer(){return http.createServer(async(req,res)=>{
  try{
   const match=/^\/(parent|child-[a-zA-Z0-9_-]+)\/v1\/chat\/completions$/.exec(req.url);
   if(req.method!=='POST'||!match){res.writeHead(404);res.end();return;}
   let body='',size=0;for await(const chunk of req){size+=chunk.length;if(size>16*1024*1024)throw Error('Request too large');body+=chunk;}
   const parsed=JSON.parse(body);nativeRequest(parsed,this.options);const acceptedAt=Date.now();
   const pending=this.tail.then(()=>this.dispatch(match[1],parsed,{acceptedAt}));this.tail=pending.catch(()=>{});
   const r=await pending;res.writeHead(r.status,{'content-type':r.contentType});res.end(r.body);
  }catch{res.writeHead(400,{'content-type':'application/json'});res.end(JSON.stringify({error:{message:'Invalid local gateway request'}}));}
 });}
}
