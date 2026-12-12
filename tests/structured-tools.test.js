import test from 'node:test';import assert from 'node:assert/strict';
import {structuredToolRequest,decodeStructuredTools,completionResponse} from '../src/ollama-gateway.mjs';
const body={model:'gpt-oss:20b',tools:[{type:'function',function:{name:'read',parameters:{type:'object',properties:{path:{type:'string'}},required:['path']}}}],messages:[{role:'user',content:'read the file'}]};
test('structured tool mode preserves native declarations and exact tool schemas',()=>{
 const n=structuredToolRequest(body);assert.equal(n.tools,body.tools);assert.ok(n.format);assert.equal(n.format.properties.tool_calls.items.anyOf[0].properties.arguments,body.tools[0].function.parameters);assert.equal(n.messages[1],body.messages[0]);
 const raw={model:body.model,done:true,done_reason:'stop',message:{content:JSON.stringify({content:'',tool_calls:[{name:'read',arguments:{path:'src/a.py'}}]})}};
 const decoded=decodeStructuredTools(raw,body);assert.equal(decoded.message.tool_calls[0].function.name,'read');const out=JSON.parse(completionResponse(decoded,body,'call-1').body);assert.equal(out.choices[0].finish_reason,'tool_calls');assert.deepEqual(JSON.parse(out.choices[0].message.tool_calls[0].function.arguments),{path:'src/a.py'});
 assert.throws(()=>decodeStructuredTools({...raw,message:{content:JSON.stringify({content:'',tool_calls:[{name:'unexposed',arguments:{}}]})}},body));
 assert.throws(()=>decodeStructuredTools({...raw,message:{content:'unfinished JSON'}},body));
});
test('structured transport accepts only validated native compatibility results',()=>{
 const raw={message:{tool_calls:[{function:{name:'read',arguments:'{"path":"src/a.py"}'}}]}};
 const decoded=decodeStructuredTools(raw,body);assert.deepEqual(decoded.message.tool_calls[0].function.arguments,{path:'src/a.py'});
 assert.throws(()=>decodeStructuredTools({message:{tool_calls:[{function:{name:'unknown',arguments:{}}}]}},body));
});
test('only the exact exposed functions namespace is normalized, not arbitrary tool names',()=>{
 const raw={message:{tool_calls:[{function:{name:'functions.read',arguments:{path:'src/a.py'}}}]}};assert.equal(decodeStructuredTools(raw,body).message.tool_calls[0].function.name,'read');assert.throws(()=>decodeStructuredTools({message:{tool_calls:[{function:{name:'other.read',arguments:{}}}]}},body));
});
test('unexposed tools can only produce explicit nonexecuting error feedback, never a command alias',()=>{
 const exposed={...body,tools:[...body.tools,{type:'function',function:{name:'copperline_protocol_error',parameters:{type:'object'}}}]};
 const raw={message:{tool_calls:[{function:{name:'repo_browser.print_tree',arguments:{path:'/arbitrary'}}}]}};
 const call=decodeStructuredTools(raw,exposed).message.tool_calls[0].function;assert.equal(call.name,'copperline_protocol_error');assert.equal(call.arguments.requestedTool,'repo_browser.print_tree');assert.equal(call.arguments.path,undefined);assert.deepEqual(call.arguments.availableTools,['read']);
});
