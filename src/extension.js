// Pi 1.8.0 adapter. Run in a container. Live execution is disabled unless the
// explicit zero-price configuration and credential boundary are supplied.
import fs from 'node:fs';
import path from 'node:path';
import {validateExecutionRegistry} from './ollama-connection.js';
import {engines} from './router.js';
import {SubtaskExecutor} from './subtask-executor.js';
import {applyProposal} from './scope.js';
import {GuardedRouter as Router} from './guarded-router.mjs';
import {boundedBashTimeout,developmentGuidance} from './tool-deadline.js';
import {boundedContext,estimateContextTokens,VerificationGuard} from './development-context.js';
import {reconcileRequests} from './request-accounting.js';

export function normalizePiUsage(usage) {
  // Pi's normalized usage.input is uncached input; cacheRead/cacheWrite are separate.
  return {uncachedInputTokens:usage.input, cacheReadTokens:usage.cacheRead,
    cacheWriteTokens:usage.cacheWrite, outputTokens:usage.output};
}

export default function extension(pi) {
  const configPath=process.env.COPPERLINE_CONFIG;
  if(!configPath) throw Error('COPPERLINE_CONFIG must point to an explicit container config');
  const config=JSON.parse(fs.readFileSync(configPath,'utf8'));
  for(const flag of ['experimentalContextProjection','experimentalCodingGuidance','experimentalVerificationContinuations'])if(config[flag]===true)throw Error('Final brief forbids parent context transformations: '+flag);
  const mock=config.execution==='loopback-mock';
  const local=config.execution==='ollama-local';
  if(!mock && !local && config.execution!=='confirmed-free-only') throw Error('Execution must be explicitly free-only');
  for(const model of Object.values(config.models)) {
    if(!mock && !local && (!model.freeTierConfirmed || [model.input,model.output,model.cacheRead,model.cacheWrite].some(v=>v!==0))) {
      throw Error('Refusing unconfirmed or nonzero-price live model');
    }
    if(!mock && model.provider==='openrouter' && !model.id.endsWith(':free')) throw Error('OpenRouter model must be an exact :free entry');
  }
  if(!mock&&!local)throw Error('Only fixtures or verified local Ollama enabled');
  validateExecutionRegistry(config,JSON.parse(fs.readFileSync(path.join(process.env.PI_CODING_AGENT_DIR,'models.json'),'utf8')));
  const logPath=process.env.COPPERLINE_TRACE ?? path.join(process.cwd(),'artifacts/decisions.jsonl');
  fs.mkdirSync(path.dirname(logPath),{recursive:true});
  const write=row=>fs.appendFileSync(logPath,JSON.stringify(row)+'\n');
  let receiptOffset=0, haltReason=null, routingEnabled=!config.routingDisabled;
  let childReceipts=[];
  let verification=new VerificationGuard(),lastTruncated=false;
  let protocolErrors=0;
  pi.registerTool?.({name:'copperline_protocol_error',label:'Unavailable tool feedback',description:'Reports a refused unavailable tool. Executes no commands and changes no files.',parameters:{type:'object',properties:{requestedTool:{type:'string'},availableTools:{type:'array',items:{type:'string'}}},required:['requestedTool','availableTools'],additionalProperties:false},async execute(_id,args){
    const requested=typeof args.requestedTool==='string'&&/^[a-zA-Z_][a-zA-Z0-9_.-]{0,63}$/.test(args.requestedTool)?args.requestedTool:'invalid';
    const available=(pi.getActiveTools?.()??['read','write','bash']).filter(n=>n!=='copperline_protocol_error');
    protocolErrors++;write({kind:'tool_protocol_refusal',task,requestedTool:requested,attempt:protocolErrors,executed:false});
    if(protocolErrors>=3)haltReason='unsupported_tool_loop';
    throw Error('Unavailable tool '+requested+'. No command ran. Use only '+available.join(', ')+'. To list files, use bash with an explicit bounded command; to read a file use read with its path.');
  }});
  const channel=process.env.COPPERLINE_RECEIPTS;
  if(!channel)throw Error('COPPERLINE_RECEIPTS raw gateway journal required');
  const receipts=()=>fs.existsSync(channel)?fs.readFileSync(channel,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)):[];
  let router, pending, first=true, started, toolFailures=false, testFailure=false, progress=false, task=0, taskStarted=Date.now();
  const report=()=>{
    const raw=reconcileRequests(receipts());
    const finished=router.decisions.filter(d=>d.actual);
    const total=finished.reduce((n,d)=>n+d.actual.uncachedInputTokens+d.actual.cacheReadTokens+d.actual.cacheWriteTokens,0);
    const read=finished.reduce((n,d)=>n+d.actual.cacheReadTokens,0);
    const mix={};for(const child of childReceipts)for(const [model,count] of Object.entries(child.modelMix??{}))mix[model]=(mix[model]??0)+count;
    for(const d of finished) mix[d.effectiveModel ?? d.model]=(mix[d.effectiveModel ?? d.model]??0)+1;
    return {kind:'task_receipt',task,modelMix:mix,childReceipts,outputTokens:raw.outputTokens+childReceipts.reduce((n,c)=>n+(c.outputTokens??0),0),inputTokens:raw.inputTokens+childReceipts.reduce((n,c)=>n+(c.inputTokens??0),0),cacheReadTokens:raw.cachedInputTokens+childReceipts.reduce((n,c)=>n+(c.cacheReadTokens??0),0),gatewayRequestIds:raw.requestIds,usageBasis:raw.usageBasis,observedCostEstimateSubtotalUsd:router.spentUsd,accountingComplete:raw.accountingComplete&&childReceipts.every(c=>c.accountingComplete===true),haltReason,cacheHitRate:local?null:(total+childReceipts.reduce((n,c)=>n+(c.inputTokens??0),0))?(read+childReceipts.reduce((n,c)=>n+(c.cacheReadTokens??0),0))/(total+childReceipts.reduce((n,c)=>n+(c.inputTokens??0),0)):null,
      pinnedNextCallCounterfactualEstimateUsd:finished.reduce((n,d)=>n+(d.pinnedEstimate?.usd??0),0)+childReceipts.reduce((n,c)=>n+(c.pinnedNextCallCounterfactualEstimateUsd??0),0),
      cacheAccounting:local?'Native cache split may be unavailable; no cache-hit-rate or savings claim':'Observed fixture usage',
      priceBasis:local?'Zero local API charge; hardware/electricity not measured':'Configured reference prices',
      counterfactualLabel:'All-input-uncached pinned-price estimate using observed token totals; not measured savings',
      taskOutcome:'agent_loop_ended; acceptance tests must establish success'};
  };
  const reset=()=>{router=new Router(config.policy,config.models,{engine:engines[config.engine??config.policy.engine]});router.enabled=routingEnabled;pending=undefined;first=true;childReceipts=[];taskStarted=Date.now();task++;};
  reset();
  const proposals=new Map();
  if(config.subtasks){
    const executor=new SubtaskExecutor({root:process.cwd(),config,trace:write,modelsFile:path.join(process.env.PI_CODING_AGENT_DIR,'models.json')});
    pi.registerTool({name:'copperline_subtask',label:'Scoped subtask',description:'Run a serialized fresh-context Pi child from a written specification; returns proposed scoped edits, not accepted task success.',parameters:{type:'object',properties:{id:{type:'string'},objective:{type:'string'},allowedPaths:{type:'array',items:{type:'string'}},context:{type:'string'},acceptance:{type:'array',items:{type:'string'}},budgetUsd:{type:'number'},timeoutMs:{type:'integer'}},required:['id','objective','allowedPaths','context','acceptance','budgetUsd','timeoutMs'],additionalProperties:false},async execute(_id,spec,signal){
      if(!router.accountingComplete)throw Error('Unknown parent accounting prevents child budget allocation');
      const result=await executor.run(spec,{allowedPaths:config.trustedPaths,routingEnabled,remainingBudgetUsd:Math.max(0,router.policy.budgetUsd-router.spentUsd),remainingTimeMs:Math.max(0,(config.taskTimeoutMs??600000)-(Date.now()-taskStarted))},{signal});
      childReceipts.push(result.receipt??{accountingComplete:false});
      if(result.accountingComplete&&Number.isFinite(result.estimatedCostUsd))router.spentUsd+=result.estimatedCostUsd;
      else{router.accountingComplete=false;haltReason='child_accounting_unknown';}
      if(result.status==='proposal_ready')proposals.set(result.id,{result,allowedPaths:spec.allowedPaths});
      return{content:[{type:'text',text:JSON.stringify(result)}]};
    }});
    pi.registerTool({name:'copperline_apply_subtask',label:'Apply scoped proposal',description:'Apply a recorded child proposal only if parent files still match its snapshot; no acceptance-test success is implied.',parameters:{type:'object',properties:{id:{type:'string'}},required:['id'],additionalProperties:false},async execute(_id,{id}){
      const proposal=proposals.get(id);if(!proposal)throw Error('No unapplied proposal');
      const changed=applyProposal(process.cwd(),proposal.allowedPaths,proposal.result.changes);proposals.delete(id);
      write({kind:'subtask_applied',id,changed,taskAccepted:false});return{content:[{type:'text',text:JSON.stringify({changed,acceptanceChecksRun:false})}],details:{changed}};
    }});
  }
  pi.on('session_start',(_event,ctx)=>{
    if(config.activeTools){
      if(!Array.isArray(config.activeTools)||!config.activeTools.every(x=>['read','write','bash','copperline_subtask','copperline_apply_subtask','copperline_protocol_error'].includes(x)))throw Error('Invalid post-development toolset');
      pi.setActiveTools(config.activeTools);
    }
    write({kind:'extension_loaded',piVersion:'1.8.0',execution:config.execution,policyVersion:config.policy.version});
    ctx.ui.setStatus('route','Copperline router ready');
  });
  pi.on('before_agent_start',event=>{
    if(!first && !haltReason) reset();
    verification=new VerificationGuard();lastTruncated=false;
    if(config.experimentalCodingGuidance===true)return {systemPrompt:(event.systemPrompt??'')+'\n\n'+developmentGuidance};
  });
  pi.on('context',event=>{
    if(config.experimentalContextProjection!==true)return;
    const result=boundedContext(event.messages);
    if(result.trimmed)write({kind:'context_projection',task,trimmedTextBlocks:result.trimmed,fullSessionPreserved:true});
    return {messages:result.messages};
  });
  pi.on('tool_call',event=>{
    verification.call(event);
    if(event.toolName!=='bash')return;
    const remainingMs=(config.taskTimeoutMs??600000)-(Date.now()-taskStarted)-1000;
    const timeout=boundedBashTimeout(event.input.timeout,remainingMs);
    if(timeout===null)return {block:true,reason:'Task deadline reached before shell execution',terminate:true};
    event.input.timeout=timeout;
    write({kind:'tool_deadline',task,toolName:'bash',timeoutSeconds:timeout});
  });
  pi.on('session_compact',()=>{router.compact();write({kind:'cache_reset',reason:'pi_compaction',task});});
  pi.on('turn_start',async(_event,ctx)=>{
    if(haltReason){ctx.abort();return;}
    if(pending) {ctx.abort();throw Error('Previous request has no attributable completion; refusing another request');}
    const alias=Object.keys(config.models).find(k=>config.models[k].id===ctx.model?.id&&config.models[k].provider===ctx.model?.provider);
    if(alias) router.current=alias;
    // Pi owns prompt/history. Conservative character approximation includes system and
    // serialized messages; tool serialization overhead is NOT an exact token count.
    const branch=ctx.sessionManager.getBranch().filter(e=>e.type==='message').map(e=>e.message);
    const approximate=config.experimentalContextProjection===true?estimateContextTokens(ctx.getSystemPrompt(),branch):Math.ceil((ctx.getSystemPrompt().length+JSON.stringify(branch.map(m=>({role:m.role,content:m.content}))).length)/3);
    const prefixTokens=config.experimentalContextProjection===true&&local?approximate:(ctx.getContextUsage()?.tokens ?? approximate);
    if(local&&prefixTokens+(config.outputForecastTokens??2048)>16384){haltReason='local_context_forecast_exceeds_16k';write({kind:'context_stop',task,reason:haltReason,estimatedPrefixTokens:prefixTokens});ctx.abort();return;}
    const d=router.decide({paths:config.scopeEvidencePaths??config.trustedPaths,prefixTokens:Math.ceil(prefixTokens),newInputTokens:0,outputTokens:config.outputForecastTokens??512,
      prefixEstimateMethod:'Pi context usage or conservative chars/3 fallback; tools may add overhead'});
    d.task=task;
    if(d.blocked){write({...d,kind:'decision'});ctx.abort();return;}
    const selected=config.models[d.model];
    const model=ctx.modelRegistry.find(selected.provider,selected.id);
    if(!model){ctx.abort();throw Error('Configured model unavailable');}
    const success=await pi.setModel(model);
    if(!success){ctx.abort();throw Error('Model auth missing');}
    if(!routingEnabled&&config.pinnedEffort){if(!selected.efforts.includes(config.pinnedEffort))throw Error('Invalid fixed baseline effort');d.effort=config.pinnedEffort;}
    const floor=config.minimumEfforts?.[d.model];
    if(floor){
      if(!selected.efforts.includes(floor))throw Error('Invalid reasoning effort floor');
      const levels=['off','none','minimal','low','medium','high'];
      if(levels.indexOf(d.effort)<levels.indexOf(floor))d.effort=floor;
    }
    pi.setThinkingLevel(d.effort);
    receiptOffset=receipts().length;router.applied(d.id);pending=d;started=Date.now();first=false;
    toolFailures=false;testFailure=false;progress=false;
    // Non-mutating request metadata only; do not log prompts, tools or credentials.
    write({kind:'decision_preflight',task,id:d.id,model:d.model,rule:d.rule,stay:d.stay,selected:d.selected});
  });
  pi.on('tool_execution_end',event=>{
    verification.end(event);
    toolFailures ||= event.isError;
    const text=JSON.stringify(event.result?.content??[]);
    testFailure ||= /(?:pytest|npm test|test suite|tests? failed)/i.test(text)&&event.isError;
    progress ||= !event.isError && (['edit','write','apply_patch'].includes(event.toolName)||(event.toolName==='copperline_apply_subtask'&&event.result?.details?.changed?.length>0));
  });
  pi.on('turn_end',event=>{
    if(!pending)return;
    const message=event.message;
    lastTruncated=message.stopReason==='length';
    const observed=receipts().slice(receiptOffset);
    const failure=observed.find(r=>r.category==='authentication'||r.category==='permission'||r.category==='transport_outcome_unknown');
    if(failure||message.stopReason==='error'||message.stopReason==='aborted'){
      haltReason=failure?.category??'request_failed';
      router.completeReceipt(pending.id,{status:'incomplete'},message.stopReason);
      write({kind:'request_failure',task,id:pending.id,category:haltReason,requestIds:observed.map(r=>r.id),fallbackModelSelected:false});
      pending=undefined;return;
    }
    const delivered=observed.filter(r=>r.status==='delivered');
    const receipt=delivered.length===1?delivered[0].receipt:{status:'incomplete'};
    const actualAlias=Object.keys(config.models).find(k=>config.models[k].id===message.model&&config.models[k].provider===message.provider);
    if(!actualAlias){write({kind:'unattributed_model',task,id:pending.id});return;}
    // Bill the actual model, and invalidate cache assumptions if selection differed.
    const d=pending;
    d.requestedModel=d.model;d.model=actualAlias;d.effectiveModel=actualAlias;
    if(actualAlias!==d.requestedModel)router.compact();
    router.current=actualAlias;
    router.completeReceipt(d.id,receipt,message.stopReason);
    d.gatewayRequestIds=observed.map(r=>r.id);d.usageProvenance='raw gateway contract';d.cacheAccountingKnown=receipt.cacheAccountingKnown??true;d.inputPartitionBasis=receipt.inputPartitionBasis??'raw provider split';
    d.latencyMs=Date.now()-started;
    d.latencyTargetExceeded=d.latencyMs>config.policy.latencyTargetMs;
    // Fixed pinned baseline: no assumed cache hit without direct measurement. This
    // deliberately conservative estimate must not be reported as measured savings.
    const pin=config.models[config.policy.pinnedModel];
    const u=d.actual;
    if(u)d.pinnedEstimate={usd:((u.uncachedInputTokens+u.cacheReadTokens+u.cacheWriteTokens)*pin.input+u.outputTokens*pin.output)/1e6,
      assumption:'All input uncached; conservative approximation, not a measured pinned run'};
    d.explanation={selectedModel:d.model,rule:d.rule,scope:d.scope,stayEstimateUsd:d.stay.usd,selectedEstimateUsd:d.selected.usd,accountingComplete:router.accountingComplete,usageStatus:receipt.status,priceBasis:local?'zero local API charge; hardware/electricity not measured':'configured reference rates; not invoice',cacheBasis:local?'native cache count when present; otherwise split unknown, no warm-prefix estimate':'observed gateway usage; model-scoped conservative TTL'};
    write({...d,kind:'decision'});
    router.observe({failedCommand:toolFailures,failedTest:testFailure,madeProgress:progress});
    pending=undefined;
  });
  pi.on('agent_end',()=>{if(router.decisions.length)write(report());});
  pi.on('agent_settled',()=>{if(router.decisions.length)write(report());});
  pi.on('agent_before_settle',async event=>{
    if(config.experimentalVerificationContinuations!==true)return;
    let acceptanceFailure='';
    if(event.outcome==='completed'&&!haltReason&&config.acceptanceChecks?.length){
      for(const check of config.acceptanceChecks){
        if(typeof check.command!=='string'||!Array.isArray(check.args)||!check.args.every(a=>typeof a==='string'))throw Error('Invalid trusted acceptance check');
        const result=await pi.exec(check.command,check.args,{timeout:10000});
        write({kind:'acceptance_check',task,exitCode:result.code,passed:result.code===0});
        if(result.code!==0)acceptanceFailure+=(result.stdout+'\n'+result.stderr).slice(-4000)+'\n';
      }
      if(acceptanceFailure){verification.dirty=true;verification.verified=false;}
    }
    let content=verification.reminder({outcome:event.outcome,canContinue:event.context?.canContinue,remainingMs:(config.taskTimeoutMs??600000)-(Date.now()-taskStarted),haltReason,truncated:lastTruncated});
    if(!content)return;
    if(acceptanceFailure)content+='\nTrusted acceptance checks failed:\n'+acceptanceFailure;
    write({kind:'verification_continuation',task,reminder:verification.reminders,truncated:lastTruncated});
    lastTruncated=false;
    return {continue:true,entries:[{type:'custom_message',customType:'copperline-verification',content,display:false}]};
  });
  pi.registerCommand('route',{description:'Explain routing, or /route off to pin the model',handler:async(args,ctx)=>{
    const command=args.trim();
    if(command==='off'){
      await ctx.waitForIdle();
      const model=config.models[config.policy.pinnedModel];
      const found=ctx.modelRegistry.find(model.provider,model.id);
      if(!found||!await pi.setModel(found))throw Error('Pinned model unavailable; routing state unchanged');
      routingEnabled=false;router.enabled=false;router.current=config.policy.pinnedModel;
      write({kind:'routing_off',task,pinnedModel:config.policy.pinnedModel});
    }else if(command==='on'){routingEnabled=true;router.enabled=true;write({kind:'routing_on',task});}
    const last=router.decisions.slice(-3).map(d=>`${d.effectiveModel??d.model}: ${d.rule}; estimated stay $${d.stay.usd.toFixed(6)}, selected $${d.selected.usd.toFixed(6)}`);
    ctx.ui.notify(`${router.enabled?'Routing enabled':'Pinned mode'}\n${last.join('\n')||'No decisions yet'}`,'info');
  }});
}
