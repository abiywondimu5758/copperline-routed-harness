import test from 'node:test';import assert from 'node:assert/strict';import {validateFixtureRegistry} from '../src/fixture-connection.js';
const provider={baseUrl:'http://127.0.0.1:9000/parent/v1',api:'openai-completions',apiKey:'dummy-local-only',models:[{id:'fixture',cost:{input:0,output:0,cacheRead:0,cacheWrite:0}}]};
test('fixture execution refuses external URLs, real keys and nonzero or incomplete paid prices',()=>{
 assert.doesNotThrow(()=>validateFixtureRegistry({providers:{local:provider}}));
 for(const change of [{baseUrl:'https://api.openai.com/v1'},{baseUrl:'http://127.0.0.1.evil.test/v1'},{apiKey:'$OPENAI_API_KEY'},{models:[{cost:{input:0.1,output:0,cacheRead:0,cacheWrite:0}}]},{models:[{cost:{input:0,output:0}}]}])assert.throws(()=>validateFixtureRegistry({providers:{local:{...provider,...change}}}));
});
