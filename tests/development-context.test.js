import test from 'node:test';import assert from 'node:assert/strict';
import {boundedContext,estimateContextTokens,VerificationGuard} from '../src/development-context.js';
test('large tool histories shrink without mutating sessions, losing instructions or breaking tool IDs',()=>{
 const user={role:'user',content:[{type:'text',text:'Preserve exact task instructions'}]};
 const input=[user,...Array.from({length:8},(_,i)=>({role:'toolResult',toolCallId:'t'+i,isError:i===0,content:[{type:'text',text:'HEAD'+('x'.repeat(20000))+'TAIL'}]}))];
 const original=JSON.stringify(input),result=boundedContext(input);
 assert.equal(JSON.stringify(input),original);assert.equal(result.messages[0],user);assert.equal(result.trimmed,8);
 assert.ok(JSON.stringify(result.messages).length<25000);
 for(let i=1;i<result.messages.length;i++){assert.equal(result.messages[i].toolCallId,'t'+(i-1));assert.match(result.messages[i].content[0].text,/HEAD.*omitted/s);assert.ok(result.messages[i].content[0].text.endsWith('TAIL'));}
 assert.equal(result.messages[1].isError,true);
});
test('context estimator ignores duplicated rendering details while counting actual instructions and tool arguments',()=>{
 const messages=[{role:'toolResult',content:[{type:'text',text:'abc'}],details:{rendered:'x'.repeat(100000)}}];
 const small=[{...messages[0],details:{}}];
 assert.equal(estimateContextTokens('system',messages),estimateContextTokens('system',small));
 assert.ok(estimateContextTokens('system'+'x'.repeat(300),messages)>estimateContextTokens('system',messages));
});
test('verification must follow latest edits, failed tests do not count, and continuations are bounded',()=>{
 const v=new VerificationGuard(),state={outcome:'completed',canContinue:true,remainingMs:10000};
 const call=(id,name,input,isError=false)=>{v.call({toolCallId:id,toolName:name,input});v.end({toolCallId:id,isError});};
 call('pre','bash',{command:'node --test'});assert.equal(v.reminder(state),null);
 call('edit','edit',{});assert.match(v.reminder(state),/executable tests/);
 call('bad','bash',{command:'npm test'},true);assert.match(v.reminder(state),/executable tests/);assert.equal(v.reminder(state),null);
 call('good','bash',{command:'node --test'});assert.equal(v.verified,true);
 call('edit2','write',{});assert.equal(v.verified,false);
 const length=new VerificationGuard();assert.match(length.reminder({...state,truncated:true}),/output limit/);
 assert.equal(new VerificationGuard().reminder({...state,truncated:true,outcome:'error'}),null);
 assert.equal(new VerificationGuard().reminder({...state,truncated:true,remainingMs:100}),null);
});
test('rolling checkpoints preserve user requirements and recent complete tool-call groups',()=>{
 const messages=[{role:'user',content:[{type:'text',text:'exact requirement'}]}];
 for(let i=0;i<18;i++){messages.push({role:'assistant',content:[{type:'toolCall',id:'c'+i,name:'write',arguments:{path:'src/a.js',content:'x'.repeat(3000)}}]});messages.push({role:'toolResult',toolCallId:'c'+i,content:[{type:'text',text:'written'}],isError:false});}
 const result=boundedContext(messages);assert.equal(result.messages[0],messages[0]);
 assert.ok(result.messages.some(m=>m.role==='user'&&m.content[0].text.includes('context checkpoint')));
 const ids=result.messages.filter(m=>m.role==='assistant').flatMap(m=>m.content.map(b=>b.id));
 assert.equal(ids.length,6);assert.equal(ids.at(-1),'c17');
 for(const id of ids)assert.ok(result.messages.some(m=>m.role==='toolResult'&&m.toolCallId===id));
 assert.ok(estimateContextTokens('system',messages)<12000);
});
test('shell-based edits invalidate verification and swallowed assertion failures are not acceptance',()=>{
 const v=new VerificationGuard();v.call({toolCallId:'edit',toolName:'bash',input:{command:'python -c "rewrite_file()"'}});v.end({toolCallId:'edit',isError:false});assert.equal(v.dirty,true);
 v.call({toolCallId:'test',toolName:'bash',input:{command:'python -m unittest'}});v.end({toolCallId:'test',isError:false,result:{content:[{type:'text',text:'FAILED (failures=1) AssertionError'}]}});assert.equal(v.verified,false);
});
