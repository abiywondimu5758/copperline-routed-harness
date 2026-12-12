import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const {scheduleRetry:f}=await import(pathToFileURL(process.argv[2]));let checks=0;
for(const [input,expected] of [
 [{attempt:0,baseMs:10,maxMs:100},{delayMs:10,retryAtMs:10}],
 [{attempt:3,baseMs:10,maxMs:100,nowMs:5},{delayMs:80,retryAtMs:85}],
 [{attempt:20,baseMs:10,maxMs:100},{delayMs:100,retryAtMs:100}],
 [{attempt:2,baseMs:10,maxMs:100,retryAfterMs:75},{delayMs:75,retryAtMs:75}],
 [{attempt:2,baseMs:10,maxMs:100,retryAfterMs:150},{delayMs:150,retryAtMs:150}],
 [{attempt:1000000,baseMs:0,maxMs:100},{delayMs:0,retryAtMs:0}],
]){assert.deepEqual(f(input),expected);checks++;}
for(const input of [{attempt:-1,baseMs:1,maxMs:10},{attempt:1.2,baseMs:1,maxMs:10},{attempt:1,baseMs:NaN,maxMs:10},{attempt:1,baseMs:20,maxMs:10},{attempt:1,baseMs:1,maxMs:10,retryAfterMs:-1},{attempt:1,baseMs:1,maxMs:10,nowMs:Infinity}]){assert.throws(()=>f(input),RangeError);checks++;}
console.log(JSON.stringify({status:'passed',checks}));
