export function recoveryReceipt(summary,originalIds,{taskAccepted=false}={}){
 if(new Set(originalIds).size!==originalIds.length)throw Error('Original cohort contains duplicate IDs');
 const jobs=new Map(summary.requests.map(j=>[j.id,j]));
 const delivered=[],retained=[],missing=[],duplicates=[],unknown=[];
 for(const id of originalIds){const j=jobs.get(id);if(!j){missing.push(id);continue;}
  if(j.deliveries>1)duplicates.push(id);
  if(j.status==='delivered'&&j.deliveries===1)delivered.push(id);
  else if(j.status==='outcome_unknown')unknown.push(id);else retained.push(id);
 }
 const accountingComplete=delivered.every(id=>jobs.get(id).receipt?.status==='complete');
 return {originalIds,delivered,retained,missing,duplicates,unknown,cohortConserved:missing.length===0,transportRecoveryComplete:delivered.length===originalIds.length&&!duplicates.length&&!unknown.length,accountingComplete,observedEstimateSubtotalMicroUsd:delivered.reduce((n,id)=>n+(jobs.get(id).receipt?.estimatedCostMicroUsd??0),0),taskAccepted,interpretation:'Transport delivery, accounting completeness and task acceptance are separate. Subtotal excludes unknown usage; no invoice or savings claim.'};
}
