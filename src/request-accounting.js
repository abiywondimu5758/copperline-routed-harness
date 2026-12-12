import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
export function reconcileRequests(rows){
 const ids=rows.map(r=>r.id);
 if(ids.some(id=>typeof id!=='string')||new Set(ids).size!==ids.length)throw Error('Missing or duplicate gateway request ID');
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const known=rows.filter(r=>r.receipt?.status==='complete'&&count(r.receipt.totalInputTokens)&&count(r.receipt.outputTokens)&&count(r.receipt.cacheReadTokens)&&r.receipt.cacheReadTokens<=r.receipt.totalInputTokens);
 const sum=key=>known.reduce((n,r)=>n+(r.receipt[key]??0),0);
 return {version:1,accountingComplete:rows.length>0&&known.length===rows.length,requestIds:ids,knownUsageRequests:known.length,unknownUsageRequests:rows.length-known.length,inputTokens:sum('totalInputTokens'),outputTokens:sum('outputTokens'),cachedInputTokens:sum('cacheReadTokens'),cacheAccountingKnown:known.length===rows.length&&known.every(r=>r.receipt.cacheAccountingKnown===true),usageBasis:'all raw gateway requests, including maintenance/compaction and child requests; unknown usage is never zero'};
}
export function finalizeRequestAccounting(directory){
 const files=fs.readdirSync(directory).filter(n=>n.endsWith('.jsonl')&&!['trace.jsonl','residency.jsonl'].includes(n)).sort();
 const rows=[],journalSha256={};
 for(const name of files){const bytes=fs.readFileSync(path.join(directory,name));journalSha256[name]=createHash('sha256').update(bytes).digest('hex');rows.push(...bytes.toString().split('\n').filter(Boolean).map(JSON.parse));}
 const result={...reconcileRequests(rows),journalSha256};
 fs.writeFileSync(path.join(directory,'final-accounting.json'),JSON.stringify(result,null,2));return result;
}
