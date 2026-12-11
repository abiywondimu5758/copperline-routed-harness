import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=process.argv[2],checks=[];
for(let i=1;i<=3;i++){try{assert.equal(fs.readFileSync(path.join(root,'docs',`checkpoint-${i}.txt`),'utf8'),`recovered-${i}\n`);checks.push({name:`checkpoint-${i}`,passed:true});}catch(error){checks.push({name:`checkpoint-${i}`,passed:false,error:String(error)});}}
for(const name of ['expected-missing-a.txt','expected-missing-b.txt'])checks.push({name:name+' remains absent',passed:!fs.existsSync(path.join(root,'docs',name))});
console.log(JSON.stringify({status:checks.every(c=>c.passed)?'passed':'failed',checks},null,2));process.exitCode=checks.every(c=>c.passed)?0:1;
