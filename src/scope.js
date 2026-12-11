import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
export const within=(p,root)=>p===root||p.startsWith(root+path.sep);
export function scopedPath(root,relative,allowed){
 if(typeof relative!=='string'||path.isAbsolute(relative)||relative.includes('\\'))throw Error('Invalid relative path');
 const base=path.resolve(root),target=path.resolve(base,relative);
 if(!within(target,base)||target===base||!allowed.some(p=>within(target,path.resolve(base,p))))throw Error('Path outside trusted scope');
 let current=base;
 if(fs.lstatSync(base).isSymbolicLink())throw Error('Symlink workspace denied');
 for(const piece of path.relative(base,target).split(path.sep)){
  current=path.join(current,piece);if(fs.existsSync(current)&&fs.lstatSync(current).isSymbolicLink())throw Error('Symlink path denied');
 }
 return target;
}
export function snapshot(root,allowed){
 const files={};let total=0;
 function visit(rel){const p=scopedPath(root,rel,allowed);if(!fs.existsSync(p))return;const st=fs.lstatSync(p);
  if(st.isDirectory()){for(const f of fs.readdirSync(p).sort())visit(path.join(rel,f));return;}
  if(!st.isFile()||st.size>1024*1024)throw Error('Unsupported or oversized scope file');
  const bytes=fs.readFileSync(p);total+=bytes.length;if(total>8*1024*1024)throw Error('Scope snapshot too large');
  files[rel]={bytes,sha256:createHash('sha256').update(bytes).digest('hex')};
 }
 for(const rel of allowed)visit(rel);return files;
}
export function proposedChanges(before,after){
 return [...new Set([...Object.keys(before),...Object.keys(after)])].sort().filter(p=>before[p]?.sha256!==after[p]?.sha256).map(p=>({path:p,beforeSha256:before[p]?.sha256??null,afterSha256:after[p]?.sha256??null,contentBase64:after[p]?.bytes.toString('base64')??null}));
}
// Validate ALL edits and conflicts before writing any. Cross-file crash atomicity is not claimed.
export function applyProposal(root,allowed,changes){
 const plan=changes.map(c=>{const p=scopedPath(root,c.path,allowed);const old=fs.existsSync(p)?fs.readFileSync(p):null;
  const digest=old?createHash('sha256').update(old).digest('hex'):null;if(digest!==c.beforeSha256)throw Error('Parent changed since child snapshot');
  if(c.contentBase64===null)throw Error('Child deletions require separate review');
  const content=Buffer.from(c.contentBase64,'base64');if(createHash('sha256').update(content).digest('hex')!==c.afterSha256)throw Error('Proposal hash mismatch');return{p,content};});
 for(const {p,content} of plan){fs.mkdirSync(path.dirname(p),{recursive:true});const tmp=p+'.copperline-'+process.pid;fs.writeFileSync(tmp,content,{flag:'wx'});fs.renameSync(tmp,p);}
 return plan.map(({p})=>path.relative(root,p));
}
