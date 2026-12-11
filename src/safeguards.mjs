import http from 'node:http';
import {createHash} from 'node:crypto';
import fs from 'node:fs';

const integer=x=>Number.isSafeInteger(x)&&x>=0;
export function usageReceipt(raw,rates){
 const details=raw?.prompt_tokens_details;
 const valid=integer(raw?.prompt_tokens)&&integer(raw?.completion_tokens)&&integer(details?.cached_tokens)&&details.cached_tokens<=raw.prompt_tokens;
 if(!valid)return{status:'incomplete',reason:'missing_or_incompatible_usage_contract',estimatedCostMicroUsd:null,allowSavingsClaim:false};
 const uncached=raw.prompt_tokens-details.cached_tokens;
 return{status:'complete',uncachedInputTokens:uncached,cacheReadTokens:details.cached_tokens,outputTokens:raw.completion_tokens,
  estimatedCostMicroUsd:Math.round((uncached*rates.input+details.cached_tokens*rates.cacheRead+raw.completion_tokens*rates.output)),allowSavingsClaim:true};
}
export function classifyStatus(status){
 if(status===401)return'authentication';if(status===403)return'permission';if(status===429)return'quota';
 if(status>=500)return'availability';return status>=400?'request':'success';
}
export function guardDecision(decision,models,receipt){
 if(receipt?.status!=='complete'&&models[decision.model].tier<models[decision.previous].tier){
  return{...decision,model:decision.previous,selected:decision.stay,rule:'incomplete_usage_hold',savingsClaim:null};
 }
 return{...decision,savingsClaim:receipt?.status==='complete'?'estimate_only':null};
}
export class SharedLimiter{
 constructor({capacity,windowMs,clock=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
  this.capacity=capacity;this.windowMs=windowMs;this.clock=clock;this.sleep=sleep;this.slots=new Map();
  if(!Number.isInteger(capacity)||capacity<1||!Number.isFinite(windowMs)||windowMs<=0)throw Error('Invalid limiter configuration');
 }
 async acquire(account){
  while(true){
   const now=this.clock(),window=Math.floor(now/this.windowMs),key=account+':'+window;
   for(const old of this.slots.keys())if(Number(old.slice(old.lastIndexOf(':')+1))<window-1)this.slots.delete(old);
   const n=this.slots.get(key)??0;
   if(n<this.capacity){this.slots.set(key,n+1);return{window,account};}
   await this.sleep((window+1)*this.windowMs-now+3);
  }
 }
}

// Executable HTTP boundary shared by multiple Pi processes, not an in-process per-worker limiter.
// Pending request bodies are held in memory; the metadata journal is not a crash-recovery store.
export class CompatibilityGateway{
 constructor({providerUrl,limiter,credential=()=>({alias:'v1',value:'dummy-local-only'}),rates={input:3,cacheRead:0.3,output:15},receiptPath}){
  this.receiptPath=receiptPath;
  this.providerUrl=providerUrl;this.limiter=limiter;this.credential=credential;this.rates=rates;
  this.jobs=new Map();this.events=[];this.blocked=new Set();this.inFlight=new Set();this.sequence=0;
 }
 record(event){this.events.push({...event,sequence:this.events.length+1});}
 async dispatch(job,{retry=false}={}){
  if(job.status==='delivered')throw Error('Refusing duplicate delivery');
  if(this.inFlight.has(job.id))throw Error('Request already in flight');
  if(job.status==='outcome_unknown')throw Error('Provider outcome must be reconciled before retry');
  this.inFlight.add(job.id);
  try{
  if(this.blocked.has(job.caller)&&!retry){job.status='retained';return{status:401,body:JSON.stringify({error:{message:'Caller awaiting explicit credential review'}}),headers:{'content-type':'application/json'}};}
  await this.limiter.acquire(job.account);
  const credential=this.credential(job.caller);
  this.record({kind:'dispatch',id:job.id,caller:job.caller,credentialAlias:credential.alias,account:job.account});
  const res=await fetch(this.providerUrl+job.path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+credential.value},body:job.body});
  const body=await res.text(),category=classifyStatus(res.status);
  if(category==='authentication'){
   job.status='authentication_blocked';this.blocked.add(job.caller);
   this.record({kind:'failure',id:job.id,category,status:res.status,fallbackModelSelected:false,retained:true});
  }else if(category!=='success'){
   job.status='retained';this.record({kind:'failure',id:job.id,category,status:res.status,fallbackModelSelected:false,retained:true});
  }else{
   job.status='delivered';job.deliveries=(job.deliveries??0)+1;
   let rawUsage;
   for(const line of body.split('\n'))if(line.startsWith('data: ')){try{const item=JSON.parse(line.slice(6));if(item.usage)rawUsage=item.usage;}catch{}}
   job.rawUsage=rawUsage;job.receipt=usageReceipt(rawUsage,typeof this.rates==='function'?this.rates(JSON.parse(job.body).model):this.rates);
   this.record({kind:'delivery',id:job.id,caller:job.caller,receipt:job.receipt});
  }
  return{status:res.status,body,headers:{'content-type':res.headers.get('content-type')??'application/json'}};
  }catch(error){
   job.status='outcome_unknown';this.record({kind:'failure',id:job.id,category:'transport_outcome_unknown',fallbackModelSelected:false,retained:true});
   throw error;
  }finally{this.inFlight.delete(job.id);}
 }
 async retryRetained(id){
  const job=this.jobs.get(id);if(!job||!['retained','authentication_blocked'].includes(job.status))throw Error('No safely retryable retained request');
  this.blocked.delete(job.caller);this.record({kind:'explicit_retry',id,caller:job.caller});
  return this.dispatch(job,{retry:true});
 }
 reconcileUsage(id,correctedRaw,{reason}={}){
  const job=this.jobs.get(id);
  if(!job||job.status!=='delivered'||!reason)throw Error('Delivered receipt and review reason required');
  const replacement=usageReceipt(correctedRaw,this.rates);
  if(replacement.status!=='complete')throw Error('Unsupported correction');
  const previous=job.receipt;job.receipt=replacement;
  this.record({kind:'receipt_correction',id,reason,previous,replacement,providerRequestRepeated:false});
  return replacement;
 }
 createServer(){
  return http.createServer(async(req,res)=>{
   try{
    let body='';for await(const chunk of req)body+=chunk;
    const caller=req.url.split('/').filter(Boolean)[0]??'default';
    const id='job-'+(++this.sequence),job={id,caller,account:'shared-local-account',path:req.url,body,status:'retained',bodySha256:createHash('sha256').update(body).digest('hex')};
    this.jobs.set(id,job);this.record({kind:'retained',id,caller,bodySha256:job.bodySha256});
    const response=await this.dispatch(job);
    if(this.receiptPath){
     const category=classifyStatus(response.status);
     fs.appendFileSync(this.receiptPath(caller),JSON.stringify({id,caller,status:job.status,httpStatus:response.status,category,receipt:job.receipt??{status:'incomplete'}})+'\n');
    }
    res.writeHead(response.status,response.headers);res.end(response.body);
   }catch(error){res.writeHead(502,{'content-type':'application/json'});res.end(JSON.stringify({error:{message:String(error)}}));}
  });
 }
 summary(){return{requests:[...this.jobs.values()].map(({id,caller,status,deliveries=0,receipt,bodySha256})=>({id,caller,status,deliveries,receipt,bodySha256})),events:this.events,
  limits:['Single coordinator process; no cross-host distributed coordination','In-memory retained bodies; crash/restart durability not implemented','Fixed accelerated test windows, not real provider token-bucket parity','Gateway receipts are reference estimates, not vendor billing']};}
}
