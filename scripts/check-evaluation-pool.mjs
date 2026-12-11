import fs from 'node:fs';
import assert from 'node:assert/strict';
const pool=JSON.parse(fs.readFileSync(new URL('../evaluation/model-pool.json',import.meta.url)));
const registry=JSON.parse(fs.readFileSync(new URL('../evaluation/pi-models.staged.json',import.meta.url)));
const {frontier:a,economy:b}=pool.models;
assert.notEqual(a.provider,b.provider);
for(const field of ['input','output']) assert(a[field]/b[field]>=3,`${field} spread below 3x`);
assert.equal(pool.cashSpendingLimitUsd,0); assert.equal(pool.allowPaidFallback,false);
assert.equal(pool.comparison.cashRatio,null);
for(const m of [a,b]) {
 const p=registry.providers[m.provider]; assert.equal(p.baseUrl,m.baseUrl);
 assert.equal(p.models[0].id,m.id); assert.equal(p.apiKey,m.apiKeyEnv);
 assert.equal(m.accountVerified,false);
 assert.equal(m.cacheTtlMs,0);
 assert.equal(m.cacheRead,null);
}
console.log(JSON.stringify({selectionCheck:'passed',providers:[a.provider,b.provider],inputSpread:a.input/b.input,outputSpread:a.output/b.output,credentialsPresent:Object.fromEntries([a,b].map(m=>[m.apiKeyEnv,Boolean(process.env[m.apiKeyEnv])])),liveReady:false,reason:pool.remainingGates,networkRequests:0},null,2));
