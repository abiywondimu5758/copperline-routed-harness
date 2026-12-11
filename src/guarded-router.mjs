import {Router} from './router.js';
import {guardDecision} from './safeguards.mjs';

// Integrates the compatibility guard with the actual archived offline Router.
// Transport must supply a validated RAW receipt; Pi-normalized zero cannot prove completeness.
export class GuardedRouter extends Router {
 reset(){super.reset();this.lastReceipt={status:'incomplete'};this.accountingComplete=true;}
 decide(input){
  const d=super.decide(input);
  const guarded=guardDecision(d,this.models,this.lastReceipt);
  Object.assign(d,guarded);
  // Holding the more expensive model must not bypass budget or effort constraints.
  if(!this.models[d.model].efforts.includes(d.effort))d.effort=this.models[d.model].efforts[0];
  d.blocked=d.blocked||this.spentUsd+d.selected.usd>this.policy.budgetUsd;
  if(d.blocked){d.rule='budget_stop';this.pending.delete(d.id);}
  d.accountingComplete=this.accountingComplete;
  return d;
 }
 completeReceipt(id,receipt,outcome='stop'){
  this.lastReceipt=receipt;
  if(receipt.status!=='complete'){
   const d=this.pending.get(id);if(!d)throw Error('Missing or already completed decision');
   d.outcome=outcome;d.actual=null;d.accountingStatus='incomplete';
   this.accountingComplete=false;this.cache.delete(d.model);this.pending.delete(id);
   return d;
  }
  return super.complete(id,{uncachedInputTokens:receipt.uncachedInputTokens,cacheReadTokens:receipt.cacheReadTokens,cacheWriteTokens:0,outputTokens:receipt.outputTokens},outcome);
 }
}
