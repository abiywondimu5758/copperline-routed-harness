import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Router} from '../src/router.js';
const policy=JSON.parse(fs.readFileSync(new URL('../policy.json',import.meta.url)));
const models=JSON.parse(fs.readFileSync(new URL('../models.example.json',import.meta.url))).models;
const request={paths:['docs/readme.md'],prefixTokens:0,newInputTokens:1000,outputTokens:100};
test('signal engine respects configured command threshold rather than a hidden earlier threshold',()=>{
 const r=new Router({...policy,stepUp:{failedCommands:4,failedTests:2,noProgressTurns:10}},models);r.current='economy';
 for(let n=0;n<3;n++)r.observe({failedCommand:true});
 assert.equal(r.decide(request).model,'economy');
 r.observe({failedCommand:true});assert.equal(r.decide(request).model,'frontier');
});
test('signal engine respects independent test and stalled-progress thresholds',()=>{
 for(const [event,count] of [[{failedTest:true},2],[{},4]]){
  const r=new Router({...policy,stepUp:{failedCommands:10,failedTests:2,noProgressTurns:4}},models);r.current='economy';
  for(let n=0;n<count-1;n++)r.observe(event);
  assert.equal(r.decide(request).model,'economy');r.observe(event);assert.equal(r.decide(request).model,'frontier');
 }
});
test('invalid confidence or disallowed advice cannot authorize a downgrade',()=>{
 for(const advice of [
  ...[0.79,NaN,Infinity,1.01,undefined].map(confidence=>({model:'economy',effort:'off',confidence})),
  {model:'outside-pool',effort:'off',confidence:1}
 ]){
  const r=new Router(policy,models,{engine:()=>advice});r.cleanTurns=3;
  assert.equal(r.decide(request).model,'frontier');
 }
 const r=new Router(policy,models,{engine:()=>({model:'economy',effort:'off',confidence:0.8})});r.cleanTurns=3;
 assert.equal(r.decide(request).model,'economy');
});
