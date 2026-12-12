import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const {mergeWindows:f}=await import(pathToFileURL(process.argv[2]));let checks=0;
for(const [input,expected] of [[[],[]],[[[3,8],[1,4],[8,9]],[[1,9]]],[[[1,2],[4,5]],[[1,2],[4,5]]],[[[2,2],[1,3]],[[1,3]]],[[[-4,-1],[-2,0]], [[-4,0]]],[[[1,2],[1,2]],[[1,2]]]]){const original=structuredClone(input);const out=f(input);assert.deepEqual(out,expected);assert.deepEqual(input,original);if(out.length&&input.length)assert.notEqual(out[0],input[0]);checks++;}
for(const input of [null,[[3,1]],[[0,Infinity]],[[1]],[[1,2,3]],[['1',2]]]){assert.throws(()=>f(input),TypeError);checks++;}
console.log(JSON.stringify({status:'passed',checks}));
