// Offline arithmetic/repricing validation only. Never calls a model or provider.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {estimate,actualCost,Router} from '../src/router.js';
const models=JSON.parse(fs.readFileSync(new URL('../models.example.json',import.meta.url))).models;
const policy=JSON.parse(fs.readFileSync(new URL('../policy.json',import.meta.url)));
const request={paths:['docs/readme.md'],prefixTokens:60000,newInputTokens:1000,outputTokens:100};
const raw='reports/local-adaptive-smoke-20261211T125341Z/results/run/decisions.jsonl';
const recorded=fs.readFileSync(raw,'utf8');const replay=[];
for(const [i,line] of recorded.trim().split('\n').entries()){
 const d=JSON.parse(line);if(d.kind!=='decision'||!d.actual)continue;
 const model=models[d.model];assert(model);
 const quote=estimate(model,d.input);
 const repriced=actualCost(model,d.actual);
 replay.push({decision:d.id,sourceLine:i+1,selectedModel:d.model,observedUsage:d.actual,originalLocalQuoteUsd:d.selected.usd,illustrativeReferenceQuoteUsd:quote.usd,illustrativeReferenceObservedUsageCostUsd:repriced,driftUsd:repriced-quote.usd});
}
assert.equal(replay.length,10);
const cases=[];
for(const warm of [true,false])for(const outputTokens of [100,500]){
 const router=new Router(policy,models,{now:()=>100});router.cleanTurns=3;
 if(warm)router.cache.set('frontier',{at:99,tokens:60000});
 const d=router.decide({...request,outputTokens});
 cases.push({warm,outputTokens,model:d.model,rule:d.rule,stay:d.stay.usd,proposed:d.proposed.usd,saving:d.stay.usd-d.proposed.usd});
}
assert.equal(cases[0].model,'frontier');assert.equal(cases[1].model,'economy');assert.equal(cases[2].model,'economy');
// With this fixed prefix/new-input example, warm frontier's non-output cost is .021;
// cold economy's is .0244. Output-rate difference is 13.4 dollars per million.
const equalCostOutputTokens=(.0244-.021)/(13.4/1e6);
const minimumSavingsOutputTokens=(.0244-.021+policy.minimumSwitchSavingsUsd)/(13.4/1e6);
for(const outputTokens of [328,329]){
 const router=new Router(policy,models,{now:()=>100});router.cleanTurns=3;router.cache.set('frontier',{at:99,tokens:60000});
 assert.equal(router.decide({...request,outputTokens}).model,outputTokens===328?'frontier':'economy');
}
const ttlCases=[];
for(const now of [300000,300001]){
 const router=new Router(policy,models,{now:()=>now});router.cleanTurns=3;router.cache.set('frontier',{at:1,tokens:60000});
 const d=router.decide(request);ttlCases.push({now,...d.cacheAssumptions.frontier,model:d.model,rule:d.rule,stay:d.stay,proposed:d.proposed});
}
assert.equal(ttlCases[0].ageMs,299999);assert.equal(ttlCases[0].warmTokens,60000);assert.equal(ttlCases[0].model,'frontier');
assert.equal(ttlCases[1].ageMs,300000);assert.equal(ttlCases[1].warmTokens,0);assert.equal(ttlCases[1].model,'economy');
const report={status:'passed',inferenceRequests:0,actualApiSpendUsd:0,purpose:'Offline numeric validation and illustrative repricing of observed controlled-development usage; NOT priced provider execution or held-out results',rateSource:'models.example.json illustrative fixture rates, not provider invoices',sourceTrace:raw,sourceTraceSha256:createHash('sha256').update(recorded).digest('hex'),equalCostOutputTokens,minimumSavingsOutputTokens,firstIntegerOutputMeetingMinimumSaving:329,cases,ttlCases,replay,limitations:['Original local quote and actual fee remain zero','Repricing is retrospective; rates did not drive the recorded decisions','No alternative-model output trajectory or paid invoice is observed','No claim of realized savings or complete priced real-provider validation']};
fs.writeFileSync('reports/switch-economics-numeric-validation.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,observedRecords:replay.length,equalCostOutputTokens,firstIntegerOutputMeetingMinimumSaving:329,inferenceRequests:0}));
