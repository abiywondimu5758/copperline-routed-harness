import fs from 'node:fs';import path from 'node:path';import {scopedPath} from './scope.js';
export default function guard(pi){
 const config=JSON.parse(fs.readFileSync(process.env.COPPERLINE_CHILD_GUARD,'utf8'));
 pi.on('tool_call',event=>{
  if(!['read','write','edit'].includes(event.toolName))return{block:true,reason:'Child supports scoped read/write/edit only'};
  try{const input=event.input??event.args??{};const raw=input.path??input.file_path;
   const rel=path.isAbsolute(raw??'')?path.relative(config.root,raw):raw;
   scopedPath(config.root,rel,config.allowedPaths);
  }catch(e){return{block:true,reason:String(e)};}
 });
}
