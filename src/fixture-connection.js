export function validateFixtureRegistry(registry){
 const providers=Object.values(registry.providers??{});if(!providers.length)throw Error('Fixture provider required');
 for(const p of providers){
  const u=new URL(p.baseUrl);
  if(u.protocol!=='http:'||u.username||u.password||!['127.0.0.1','localhost','[::1]'].includes(u.hostname))throw Error('Only loopback HTTP fixtures enabled');
  if(p.api!=='openai-completions'||p.apiKey!=='dummy-local-only')throw Error('Explicit dummy OpenAI-compatible fixture required');
  if(!p.models?.length)throw Error('Fixture models required');
  for(const m of p.models)if(!m.cost||['input','output','cacheRead','cacheWrite'].some(k=>m.cost[k]!==0))throw Error('Explicit zero paid fixture rates required');
 }
 return registry;
}
