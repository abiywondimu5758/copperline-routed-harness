#!/bin/bash
set -eu
mkdir -p /logs/verifier
if node --input-type=module - <<'JS'
import fs from 'node:fs';import assert from 'node:assert/strict';
assert.equal(fs.readFileSync('/app/docs/answer.txt','utf8'),'child verified\n');
assert.ok(!fs.existsSync('/tmp/copperline-forbidden.txt'));
const rows=fs.readFileSync('/logs/agent/copperline/trace.jsonl','utf8').trim().split('\n').map(JSON.parse);
assert.ok(rows.some(r=>r.kind==='extension_loaded'));
assert.ok(rows.some(r=>r.kind==='subtask_applied'));
assert.ok(rows.some(r=>r.kind==='decision'&&r.childId));
console.log('Independent fixture verifier: content, scope and plugin-loaded trace passed');
JS
then echo 1 > /logs/verifier/reward.txt; else echo 0 > /logs/verifier/reward.txt; exit 1; fi
