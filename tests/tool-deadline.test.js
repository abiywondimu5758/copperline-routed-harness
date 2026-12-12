import test from 'node:test';
import assert from 'node:assert/strict';
import {boundedBashTimeout} from '../src/tool-deadline.js';
test('shell calls receive finite defaults, cannot exceed task remainder, and cannot disable deadline',()=>{
 assert.equal(boundedBashTimeout(undefined,600000),30);
 assert.equal(boundedBashTimeout(0,600000),30);
 assert.equal(boundedBashTimeout(Infinity,600000),30);
 assert.equal(boundedBashTimeout(1800,600000),120);
 assert.equal(boundedBashTimeout(90,4500),4);
 assert.equal(boundedBashTimeout(1,600000),1);
 assert.equal(boundedBashTimeout(undefined,999),null);
});
