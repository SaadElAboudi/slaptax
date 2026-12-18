import test from 'node:test';
import assert from 'node:assert/strict';
import {trackRound,trackPositions,flashRound,flashLit,observationMs,instantScore} from '../src/gameplay/instantGames.ts';
test('TRACK preserves every identity and produces identical swaps for friends',()=>{
 for(const seed of [0,42,1234567,4294967295])for(let i=0;i<5;i++){
  const r=trackRound(seed,i);assert.deepEqual(r,trackRound(seed,i));assert.equal(r.count,i+3);assert.equal(r.swaps.length,4+i*2);
  assert.deepEqual([...r.order].sort(),Array.from({length:r.count},(_,n)=>n));
  const expected=Array.from({length:r.count},(_,n)=>n);for(const [a,b] of r.swaps){assert.notEqual(a,b);[expected[a],expected[b]]=[expected[b],expected[a]];}assert.deepEqual(r.order,expected);
  const before=trackPositions(seed,i,0),after=trackPositions(seed,i,5500);
  for(let slot=0;slot<r.count;slot++){assert.deepEqual(after[r.order[slot]],before[slot]);}
  for(let t=0;t<=5500;t+=73){for(const p of trackPositions(seed,i,t)){assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));assert.ok(p.x>0&&p.x<100&&p.y>0&&p.y<100);}}
 }
});
test('TRACK trajectories are continuous across swap boundaries',()=>{
 for(let i=0;i<5;i++){const r=trackRound(42,i);for(let n=0;n<=r.swaps.length;n++){
  const boundary=1500+n*4000/r.swaps.length;
  const left=trackPositions(42,i,boundary-0.01),right=trackPositions(42,i,boundary+0.01);
  left.forEach((p,b)=>assert.ok(Math.hypot(p.x-right[b].x,p.y-right[b].y)<0.02));
 }}
});
test('FLASH sequences grow, stay in bounds and include a dark gap',()=>{
 for(let i=0;i<5;i++){
  const r=flashRound(42,i);assert.deepEqual(r,flashRound(42,i));assert.equal(r.sequence.length,i+3);assert.equal(r.size,i<3?3:4);
  r.sequence.forEach((cell,j)=>{assert.ok(cell>=0&&cell<r.size*r.size);if(j)assert.notEqual(cell,r.sequence[j-1]);});
  assert.equal(flashLit(42,i,0),null);assert.equal(flashLit(42,i,r.leadMs),r.sequence[0]);
  assert.equal(flashLit(42,i,r.leadMs+r.lightMs),null);
  assert.equal(flashLit(42,i,observationMs('flash',42,i)),null);
 }
});
test('each game applies its own scoring and failed answers never receive points',()=>{
 for(const game of ['spot','track','flash'] as const){assert.equal(instantScore(game,false,0),0);assert.equal(instantScore(game,true,NaN),0);assert.equal(instantScore(game,true,0),1000);}
 assert.equal(instantScore('track',true,4999),1000);assert.equal(instantScore('flash',true,4000),850);assert.equal(instantScore('flash',true,9000),700);
});
