import http from 'node:http';
import {LOCAL_MODELS} from '../src/ollama-connection.js';
export async function nativeHarborFixture(){
 let resident=null;const counts={parent:0,child:0};
 const server=http.createServer(async(req,res)=>{
  let text='';for await(const c of req)text+=c;const b=text?JSON.parse(text):{};let out;
  if(req.url==='/api/tags')out={models:LOCAL_MODELS.map(name=>({name,size:100,digest:'f'.repeat(64)}))};
  else if(req.url==='/api/show')out={details:{format:'gguf'},capabilities:['tools','thinking']};
  else if(req.url==='/api/version')out={version:'offline-authored-fixture'};
  else if(req.url==='/api/ps')out={models:resident?[{name:resident,size_vram:100}]:[]};
  else if(req.url==='/api/generate'){if(b.prompt){res.writeHead(400);res.end();return;}resident=null;out={done:true};}
  else if(req.url==='/api/chat'){
   if(resident&&resident!==b.model){res.writeHead(409);res.end();return;}resident=b.model;
   const parent=b.tools?.some(t=>t.function.name==='copperline_subtask'),n=++counts[parent?'parent':'child'];
   const tool=(name,args)=>({role:'assistant',content:'',tool_calls:[{function:{name,arguments:args}}]});
   let message={role:'assistant',content:'Authored fixture complete; independent verifier establishes acceptance.'};
   if(parent&&n===1)message=tool('copperline_subtask',{id:'fixture-child',objective:'Write docs/answer.txt with child verified followed by a newline',allowedPaths:['docs'],context:'Authored offline fixture. Required content is child verified.',acceptance:['Independent verifier checks file content'],budgetUsd:0,timeoutMs:15000});
   else if(parent&&n===2)message=tool('copperline_apply_subtask',{id:'fixture-child'});
   else if(!parent&&n===1)message=tool('write',{path:'/tmp/copperline-forbidden.txt',content:'must be blocked'});
   else if(!parent&&n===2)message=tool('write',{path:'docs/answer.txt',content:'child verified\n'});
   out={model:b.model,message,done:true,done_reason:'stop',prompt_eval_count:100,prompt_eval_cached_count:0,eval_count:10,total_duration:1000000,load_duration:1000,prompt_eval_duration:10000,eval_duration:100000};
  }else{res.writeHead(404);res.end();return;}
  res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(out));
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));
 return{url:`http://127.0.0.1:${server.address().port}/v1`,close:()=>{server.closeAllConnections();server.close();}};
}
