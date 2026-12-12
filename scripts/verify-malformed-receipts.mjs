// Offline regression: compare preserved pre-fix code with current accounting.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
import {reconcileRequests} from '../src/request-accounting.js';
const beforeCommit='c7f29f0ba68f67e0acb9f7182f05bb7ddc58b1d6';
const source=execFileSync('git',['show',beforeCommit+':src/request-accounting.js'],{encoding:'utf8'});
const before=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const rows=[{id:'malformed-complete',receipt:{status:'complete',outputTokens:2,cacheReadTokens:0}}];
const old=before.reconcileRequests(rows),current=reconcileRequests(rows);
assert.equal(old.accountingComplete,true);assert.equal(old.inputTokens,0);assert.equal(current.accountingComplete,false);assert.equal(current.unknownUsageRequests,1);
const report={purpose:'Controlled offline reproduction of accounting bug; not an observed held-out incident',beforeCommit,missingField:'totalInputTokens',before:old,after:current,inferenceRequests:0,paidApiSpendUsd:0};
fs.writeFileSync('audit/malformed-receipt-regression.json',JSON.stringify(report,null,2)+'\n');console.log('Pre-fix false completeness reproduced; current version reports unknown.');
