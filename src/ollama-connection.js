import {validateFixtureRegistry} from './fixture-connection.js';
export const LOCAL_MODELS=['qwen3.8:27b','gpt-oss:20b'];
export function validateExecutionRegistry(config,registry){
 validateFixtureRegistry(registry); // Pi talks only to a dummy-key loopback gateway.
 if(config.execution==='loopback-mock')return registry;
 if(config.execution!=='ollama-local')throw Error('Unsupported execution mode');
 if(config.policy.liveSpendingLimitUsd!==0||config.policy.budgetUsd!==0)throw Error('Ollama local cash budget must be zero');
 const providers=Object.entries(registry.providers??{});
 if(providers.length!==1||providers[0][0]!=='copperline-local')throw Error('Exact local gateway provider required');
 const expected=Object.values(config.models);
 if(expected.length!==2||new Set(expected.map(m=>m.id)).size!==2||expected.some(m=>m.provider!=='copperline-local'||!LOCAL_MODELS.includes(m.id)||['input','output','cacheRead','cacheWrite'].some(k=>m[k]!==0)||m.cacheTtlMs!==0))throw Error('Exact zero-cost local model pool required');
 const declared=providers[0][1].models.map(m=>m.id);
 if(declared.length!==2||new Set(declared).size!==2||declared.some(id=>!LOCAL_MODELS.includes(id)))throw Error('Unexpected registry model');
 return registry;
}
