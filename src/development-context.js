// Keep the full session on disk; bound only text tool results sent to the model.
// User instructions, assistant tool calls, result IDs and nontext blocks survive.
export function boundedContext(messages,{recentResults=2,olderChars=1200,recentChars=6000}={}) {
 const indices=messages.flatMap((m,i)=>m.role==='toolResult'?[i]:[]);
 const recent=new Set(indices.slice(-recentResults));let trimmed=0;
 const projected=messages.map((m,i)=>{
  if(m.role!=='toolResult'||!Array.isArray(m.content))return m;
  const limit=recent.has(i)?recentChars:olderChars;
  const content=m.content.map(b=>{
   if(b.type!=='text'||typeof b.text!=='string'||b.text.length<=limit)return b;
   trimmed++;const side=Math.floor(limit/2);
   return {...b,text:b.text.slice(0,side)+`\n[Copperline omitted ${b.text.length-2*side} characters from this tool result in model context. Full result remains in the session; reread a narrow range if needed.]\n`+b.text.slice(-side)};
  });
  return {...m,content};
 });
 // Long edit/retry histories also contain large assistant tool arguments. Keep
 // complete recent call/result groups and all user instructions; summarize only
 // older assistant/tool exchanges, with explicit provenance and no success claim.
 const assistants=projected.flatMap((m,i)=>m.role==='assistant'?[i]:[]);
 if(JSON.stringify(projected.map(m=>({role:m.role,content:m.content}))).length>24000&&assistants.length>6){
  const cutoff=assistants.at(-6),old=projected.slice(0,cutoff),recent=projected.slice(cutoff);
  const calls=old.filter(m=>m.role==='assistant').flatMap(m=>(m.content??[]).filter(b=>b.type==='toolCall'));
  const ids=new Set(calls.map(c=>c.id));
  // Never remove a call whose result has not arrived yet.
  const results=new Set(old.filter(m=>m.role==='toolResult').map(m=>m.toolCallId));
  if([...ids].every(id=>results.has(id))){
   const notes=calls.slice(-12).map(c=>({tool:c.name,path:c.arguments?.path??null}));
   const failures=old.filter(m=>m.role==='toolResult'&&m.isError).slice(-3).map(m=>({tool:m.toolName,text:m.content?.find(b=>b.type==='text')?.text?.slice(0,400)}));
   const summary={role:'user',content:[{type:'text',text:'[Copperline context checkpoint: older tool exchanges were omitted from model input; full session is preserved. This is an operational summary, not a success claim. Inspect current repository files before further edits. Recent older calls: '+JSON.stringify(notes)+'. Recent older errors: '+JSON.stringify(failures)+'. All original user instructions and the six most recent assistant/tool exchanges follow or remain above.]'}],timestamp:0};
   return {messages:[...old.filter(m=>!['assistant','toolResult'].includes(m.role)),summary,...recent],trimmed:trimmed+1};
  }
 }
 return {messages:projected,trimmed};
}

export function estimateContextTokens(systemPrompt,messages) {
 // Pi details, timing and UI sections are not provider message content. Counting
 // them can double-count a full read result preserved in tool rendering details.
 const wire=boundedContext(messages).messages.filter(m=>m.role!=='system').map(m=>({role:m.role,content:m.content,toolCallId:m.toolCallId,toolName:m.toolName}));
 return Math.ceil((systemPrompt.length+JSON.stringify(wire).length)/3);
}

export class VerificationGuard {
 constructor(){this.dirty=false;this.verified=false;this.reminders=0;this.calls=new Map();}
 call(event){
  const command=event.input?.command??'';
  const check=event.toolName==='bash'&&/(?:\b(?:pytest|unittest)\b|\bnpm\s+(?:test|run\s+test)\b|\bnode\s+(?:--test|[^\n;&|]*(?:test|verify)[^\n;&|]*\.(?:m?js)))/i.test(command);
  const shellMutation=event.toolName==='bash'&&!check&&/(?:\b(?:python\d*|perl|patch|apply_patch|cp|mv|rm|touch)\b|\bsed\s+-i\b|(?:^|\s)(?:cat|printf|echo)\b[^\n]*>)/.test(command);
  this.calls.set(event.toolCallId,{mutation:shellMutation||['edit','write','copperline_apply_subtask'].includes(event.toolName),check});
 }
 end(event){
  const call=this.calls.get(event.toolCallId);this.calls.delete(event.toolCallId);
  if(call?.mutation&&!event.isError){this.dirty=true;this.verified=false;}
  const text=JSON.stringify(event.result?.content??[]);
  const reportedFailure=/(?:\b[1-9]\d*\s+(?:failed|errors?)\b|AssertionError|FAILED\s+\(|Traceback \(most recent call last\))/i.test(text);
  if(call?.check&&this.dirty)this.verified=!event.isError&&!reportedFailure;
 }
 reminder({outcome,canContinue,remainingMs,haltReason,truncated}){
  // A settled assistant alone is not runnable yet; the returned custom message
  // creates runnable context. Pi validates that context after adding the draft.
  if(outcome!=='completed'||haltReason||remainingMs<5000||this.reminders>=2)return null;
  if(!truncated&&(!this.dirty||this.verified))return null;
  this.reminders++;
  return 'Continue briefly. '+(truncated?'Your previous response reached its output limit. ':'')+(this.dirty&&!this.verified?'Run focused executable tests for the latest edits, inspect failures and repair within scope. ':'')+'Report what actually passed and any remaining limitations; do not infer acceptance from edits alone.';
 }
}
