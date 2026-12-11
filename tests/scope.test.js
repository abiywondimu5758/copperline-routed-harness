import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {snapshot,scopedPath,proposedChanges,applyProposal} from '../src/scope.js';
test('scoped proposal detects parent conflicts and never writes outside scope',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'scope-test-'));fs.mkdirSync(path.join(root,'docs'));fs.writeFileSync(path.join(root,'docs/a'),'old');
 try{const before=snapshot(root,['docs']);fs.writeFileSync(path.join(root,'docs/a'),'new');const changes=proposedChanges(before,snapshot(root,['docs']));fs.writeFileSync(path.join(root,'docs/a'),'concurrent');assert.throws(()=>applyProposal(root,['docs'],changes),/Parent changed/);assert.equal(fs.readFileSync(path.join(root,'docs/a'),'utf8'),'concurrent');
  fs.writeFileSync(path.join(root,'docs/a'),'old');assert.deepEqual(applyProposal(root,['docs'],changes),['docs/a']);assert.equal(fs.readFileSync(path.join(root,'docs/a'),'utf8'),'new');
  assert.throws(()=>scopedPath(root,'../x',['docs']));fs.symlinkSync('/tmp',path.join(root,'docs/link'));assert.throws(()=>snapshot(root,['docs']),/Symlink/);
 }finally{fs.rmSync(root,{recursive:true});}
});
