import assert from 'assert';
import { scheduleRetry } from '../solution.mjs';

function test(name, fn){
  try{fn(); console.log('✓',name);}catch(e){console.error('✗',name); console.error(e);}
}

// Helper to check RangeError
function expectRangeError(fn){
  try{fn(); throw new Error('Expected RangeError');}catch(e){if(!(e instanceof RangeError)) throw e;}
}

// Valid cases
test('basic exponential',()=>{
  const r=scheduleRetry({attempt:2,baseMs:100,maxMs:1000});
  assert.strictEqual(r.delayMs,400);
  assert.strictEqual(r.retryAtMs,400);
});

test('max cap',()=>{
  const r=scheduleRetry({attempt:5,baseMs:200,maxMs:500});
  // 200*2^5=6400 capped to 500
  assert.strictEqual(r.delayMs,500);
});

test('zero base',()=>{
  const r=scheduleRetry({attempt:10,baseMs:0,maxMs:1000});
  assert.strictEqual(r.delayMs,0);
});

test('retryAfterMs floor',()=>{
  const r=scheduleRetry({attempt:1,baseMs:100,maxMs:1000,retryAfterMs:1200,nowMs:100});
  // delay should be min(maxMs, base*2^attempt)=200, but retryAfterMs floor 1200 > maxMs
  // spec: server retryAfterMs is a floor and may exceed maxMs. So delay should be capped to maxMs=1000.
  assert.strictEqual(r.delayMs,1000);
  assert.strictEqual(r.retryAtMs,1100);
});

test('retryAfterMs floor less than maxMs',()=>{
  const r=scheduleRetry({attempt:1,baseMs:100,maxMs:1000,retryAfterMs:300,nowMs:0});
  // expDelay=200, retryAfterMs=300, so delayMs=300
  assert.strictEqual(r.delayMs,300);
  assert.strictEqual(r.retryAtMs,300);
});

test('retryAfterMs floor exceeds maxMs',()=>{
  const r=scheduleRetry({attempt:1,baseMs:100,maxMs:1000,retryAfterMs:1200,nowMs:0});
  // expDelay=200, retryAfterMs=1200>maxMs, so delayMs capped to maxMs=1000
  assert.strictEqual(r.delayMs,1000);
  assert.strictEqual(r.retryAtMs,1000);
});
test('negative attempt',()=>{expectRangeError(()=>scheduleRetry({attempt:-1,baseMs:100,maxMs:200}));});

test('non-integer attempt',()=>{expectRangeError(()=>scheduleRetry({attempt:1.5,baseMs:100,maxMs:200}));});

test('maxMs < baseMs',()=>{expectRangeError(()=>scheduleRetry({attempt:1,baseMs:200,maxMs:100}));});

test('non-finite baseMs',()=>{expectRangeError(()=>scheduleRetry({attempt:1,baseMs:NaN,maxMs:200}));});

console.log('All tests executed');
