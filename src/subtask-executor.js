import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {validateExecutionRegistry} from './ollama-connection.js';
import {engines,estimate,sensitiveScope} from './router.js';
import {buildSubtaskPrompt,validateSubtask} from './subtask-spec.js';import {snapshot,proposedChanges} from './scope.js';
const here=path.dirname(fileURLToPath(import.meta.url));
export class SubtaskExecutor{
 constructor({root,config,trace,modelsFile}){this.root=root;this.config=config;this.trace=trace;this.modelsFile=modelsFile;this.active=false;this.usedIds=new Set();}
 async run(spec,parent,{signal}={}){
  if(signal?.aborted)throw Error('Subtask cancelled before launch');
  if(!fs.existsSync('/.dockerenv'))throw Error('Pi child execution requires a container');
  if(this.active)throw Error('Child execution serialized; reservation already active');
  const clean=validateSubtask(spec,parent);if(this.usedIds.has(clean.id))throw Error('Subtask ID already used');
  if(!['loopback-mock','ollama-local'].includes(this.config.execution))throw Error('Only zero-spend fixture or local Ollama execution enabled');
  const registry=validateExecutionRegistry(this.config,JSON.parse(fs.readFileSync(this.modelsFile)));
  for(const p of Object.values(registry.providers??{})){
   const u=new URL(p.baseUrl);if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname))throw Error('Child provider must be loopback');
   for(const m of p.models??[])if(!m.cost||['input','output','cacheRead','cacheWrite'].some(k=>m.cost[k]!==0))throw Error('Child fixture model must have explicit zero paid rates');
  }
  const before=snapshot(this.root,clean.allowedPaths);
  const childCaller='child-'+clean.id;
  for(const provider of Object.values(registry.providers)){const u=new URL(provider.baseUrl);if(!/^\/[^/]+\/v1\/?$/.test(u.pathname))throw Error('Child requires caller-scoped gateway URL');u.pathname='/'+childCaller+'/v1';provider.baseUrl=u.toString();}
  const childReceipt=path.join(path.dirname(process.env.COPPERLINE_RECEIPTS),childCaller+'.jsonl');
  const engineName=this.config.engine??this.config.policy.engine,engine=engines[engineName];if(!engine)throw Error('Unknown child decision engine');
  const advice=engine({failedCommands:0,failedTests:0,noProgressTurns:0,cleanTurns:0,pressured:false});
  const evidence=this.config.scopeEvidencePaths?.filter(p=>clean.allowedPaths.some(root=>p===root||p.startsWith(root+'/')));
  const policy=this.config.policy,scope=sensitiveScope(evidence??clean.allowedPaths,policy.sensitivePaths),floor=scope==='ordinary'?1:scope==='sensitive'?policy.sensitiveTier:policy.unknownScopeTier;
  let initial=policy.allowedModels.includes(advice.model)&&Number.isFinite(advice.confidence)&&advice.confidence>=policy.minimumConfidence&&advice.confidence<=1?advice.model:policy.defaultModel;
  let dispatchRule='fresh_context_engine_advice';
  if(parent.routingEnabled===false){initial=policy.pinnedModel;dispatchRule='fresh_context_pinned';}
  if(this.config.models[initial].tier<floor){initial=policy.allowedModels.find(k=>this.config.models[k].tier>=floor);dispatchRule='fresh_context_scope_floor';}
  if(!initial)throw Error('No child model meets scope floor');
  const prompt=buildSubtaskPrompt(clean,parent),forecast={prefixTokens:0,newInputTokens:Math.ceil((prompt.length+Object.values(before).reduce((n,f)=>n+f.bytes.length,0))/3),outputTokens:this.config.outputForecastTokens??512};
  const stay=estimate(this.config.models[policy.defaultModel],forecast),selectedQuote=estimate(this.config.models[initial],forecast);
  if(selectedQuote.usd>clean.budgetUsd)throw Error('Child initial forecast exceeds reservation');
  this.trace({kind:'subtask_dispatch',id:clean.id,engine:engineName,engineInput:{scope,cleanTurns:0,freshContext:true},advice,rule:dispatchRule,model:initial,stay,selected:selectedQuote,prefixEstimateMethod:'spec and copied-file bytes/3; Pi tools/system overhead not exact',cacheState:'fresh context, no inherited warm prefix'});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'copperline-child-'));
  try{
  const workspace=path.join(dir,'workspace'),home=path.join(dir,'config');fs.mkdirSync(workspace);fs.mkdirSync(home);
  for(const [rel,f] of Object.entries(before)){const p=path.join(workspace,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,f.bytes);}
  const childConfig={...this.config,trustedPaths:clean.allowedPaths,subtasks:false,routingDisabled:parent.routingEnabled===false,policy:{...this.config.policy,defaultModel:initial,budgetUsd:clean.budgetUsd}};
  const configPath=path.join(home,'config.json'),guardPath=path.join(home,'guard.json'),tracePath=path.join(home,'trace.jsonl');
  fs.writeFileSync(configPath,JSON.stringify(childConfig));fs.writeFileSync(guardPath,JSON.stringify({root:workspace,allowedPaths:clean.allowedPaths}));fs.writeFileSync(path.join(home,'models.json'),JSON.stringify(registry));
  const selected=childConfig.models[childConfig.policy.defaultModel];
  this.active=true;this.usedIds.add(clean.id);this.trace({kind:'subtask_start',id:clean.id,spec:clean,historyIncluded:false,budgetReservationUsd:clean.budgetUsd,contextMethod:'written spec + scoped file snapshot + Pi own system/tools',paidSpendLimitUsd:0});
  const started=Date.now();let stdout='',stderr='',timedOut=false,overflow=false;
  try{
   const p=spawn('pi',['--no-extensions','--no-skills','--no-prompt-templates','--no-session','--mode','json','--provider',selected.provider,'--model',selected.id,'--tools','read,edit,write','--extension',path.join(here,'extension.js'),'--extension',path.join(here,'child-guard.js'),'--print'],{cwd:workspace,env:{PATH:process.env.PATH,HOME:home,PI_CODING_AGENT_DIR:home,COPPERLINE_CONFIG:configPath,COPPERLINE_TRACE:tracePath,COPPERLINE_RECEIPTS:childReceipt,COPPERLINE_CHILD_GUARD:guardPath},stdio:['pipe','pipe','pipe'],detached:true});
   const kill=()=>{try{process.kill(-p.pid,'SIGKILL');}catch{}};
   const timer=setTimeout(()=>{timedOut=true;kill();},clean.timeoutMs);const abort=()=>kill();signal?.addEventListener('abort',abort,{once:true});
   p.stdout.on('data',d=>{stdout+=d;if(stdout.length>4*1024*1024){overflow=true;kill();}});p.stderr.on('data',d=>{stderr+=d;if(stderr.length>65536)stderr=stderr.slice(-65536);});
   p.stdin.on('error',()=>{});p.stdin.end(prompt);
   const exitCode=await new Promise((resolve,reject)=>{p.once('error',reject);p.once('close',resolve);}).finally(()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);});
   const events=stdout.split('\n').flatMap(l=>{try{return[JSON.parse(l)];}catch{return[];}}),messages=events.filter(e=>e.type==='message_end'&&e.message?.role==='assistant').map(e=>e.message);
   const decisions=fs.existsSync(tracePath)?fs.readFileSync(tracePath,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
   for(const row of decisions)this.trace({...row,childId:clean.id,routingLevel:'subtask'});
   const final=messages.at(-1),complete=exitCode===0&&!timedOut&&!overflow&&!signal?.aborted&&final?.stopReason==='stop';
   const receipt=decisions.findLast(r=>r.kind==='task_receipt');
   const result={id:clean.id,status:complete?'proposal_ready':'failed',exitCode,timedOut,outputLimitExceeded:overflow,wallMs:Date.now()-started,taskAccepted:false,acceptanceChecksRun:false,receipt,estimatedCostUsd:receipt?.observedCostEstimateSubtotalUsd??null,accountingComplete:receipt?.accountingComplete??false,changes:complete?proposedChanges(before,snapshot(workspace,clean.allowedPaths)):[],output:(final?.content??[]).filter(b=>b.type==='text').map(b=>b.text).join('\n'),failure:complete?null:(final?.errorMessage??stderr.slice(-2000))};
   this.trace({kind:'subtask_end',...result});return result;
  }finally{this.active=false;}
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
 }
}
