import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import spotRules from '../../shared/spot.json' with {type:'json'};
import legacy from './fixtures/instant-v1.json' with {type:'json'};
import {spotRound,trackRound,trackPositions,flashRound,observationMs,flashLit} from '../src/gameplay/instantGames.ts';
import {fingerprint,freshSeed,rememberChallenge} from '../src/gameplay/freshChallenge.ts';
test('all already-shared version-one challenges keep their original content',()=>{
 for(let i=0;i<5;i++){
  const old=legacy[i];assert.deepEqual(spotRound(42,i,1),old.spot);
  const track=trackRound(42,i,1);for(const field of ['count','target','swaps','order','revealMs','movementMs'] as const)assert.deepEqual(track[field],old.track[field]);
  const flash=flashRound(42,i,1);for(const field of ['size','sequence','lightMs','gapMs','leadMs'] as const)assert.deepEqual(flash[field],old.flash[field]);
  trackPositions(42,i,5500,1).forEach((p,b)=>assert.ok(Math.hypot(p.x-old.positions[b].x,p.y-old.positions[b].y)<1e-8));
 }
});
test('SPOT varies the actual symbols and never repeats a symbol family within a party',()=>{
 const parties=new Set<string>(),families=new Set<string>();
 for(let seed=0;seed<1000;seed++){
  const pairs=new Set<string>(),categories=new Set<number>();for(let i=0;i<5;i++){const r=spotRound(seed,i,2),pair=[r.normal,r.odd].sort().join('|');pairs.add(pair);families.add(pair);categories.add(spotRules.categoriesV2.findIndex(indices=>indices.some(n=>[...spotRules.familiesV2[n]].sort().join('|')===pair)));assert.notEqual(r.normal,r.odd);assert.ok(r.target>=0&&r.target<r.size*r.size);}
  assert.equal(pairs.size,5);assert.equal(categories.size,5);assert.ok(!categories.has(-1));const signature=fingerprint('spot',seed,2);assert.ok(!parties.has(signature));parties.add(signature);
 }
 assert.equal(families.size,30);
});
test('TRACK varies readable layouts and timing while keeping continuous deterministic trajectories',()=>{
 const layouts=new Set<number>(),parties=new Set<string>();
 for(let seed=0;seed<300;seed++){
  const signature=fingerprint('track',seed,2);assert.ok(!parties.has(signature));parties.add(signature);
  for(let i=0;i<5;i++){
   const r=trackRound(seed,i,2);layouts.add(r.layout);assert.deepEqual(r,trackRound(seed,i,2));assert.ok(Math.abs(r.timings.reduce((a,b)=>a+b,0)-4000)<1e-6);
   let boundary=1500;for(const duration of r.timings){boundary+=duration;const a=trackPositions(seed,i,boundary-.001,2),b=trackPositions(seed,i,boundary+.001,2);a.forEach((p,n)=>assert.ok(Math.hypot(p.x-b[n].x,p.y-b[n].y)<.01));}
   for(let time=0;time<=5500;time+=250)for(const p of trackPositions(seed,i,time,2))assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>0&&p.x<100&&p.y>0&&p.y<100);
  }
 }
 assert.equal(layouts.size,4);
});
test('FLASH clearly defines both response orders and leaves dark gaps',()=>{
 const parties=new Set<string>();for(let seed=0;seed<500;seed++){
  const signature=fingerprint('flash',seed,2);assert.ok(!parties.has(signature));parties.add(signature);const orders=new Set<boolean>();
  for(let i=0;i<5;i++){const r=flashRound(seed,i,2);orders.add(r.reverse);assert.deepEqual(r.expected,r.reverse?[...r.sequence].reverse():r.sequence);assert.equal(new Set(r.sequence).size,r.sequence.length);assert.equal(flashLit(seed,i,r.leadMs,2),r.sequence[0]);assert.equal(flashLit(seed,i,r.leadMs+r.lightMs,2),null);assert.equal(flashLit(seed,i,observationMs('flash',seed,i,2),2),null);}
  assert.equal(orders.size,2);
 }
});
test('new-party generation rejects recent content even if the RNG repeatedly collides',()=>{
 for(const game of ['spot','track','flash'] as const){const recent=[fingerprint(game,42,2)],seed=freshSeed(game,2,recent,()=>42);assert.notEqual(seed,42);assert.ok(!recent.includes(fingerprint(game,seed,2)));}
});
test('history survives reload, stays bounded and does not prevent play when storage is denied',()=>{
 const data=new Map<string,string>();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)||null,setItem:(k:string,v:string)=>data.set(k,v)}});
 for(let seed=0;seed<150;seed++)rememberChallenge('spot',seed,2);
 const saved=JSON.parse(data.get('slaptax:recent:spot:2')!);assert.equal(saved.length,128);assert.ok(!saved.includes(fingerprint('spot',freshSeed('spot',2,undefined,()=>149),2)));
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>{throw new Error('denied');},setItem:()=>{throw new Error('denied');}}});
 assert.doesNotThrow(()=>rememberChallenge('flash',42,2));assert.equal(freshSeed('flash',2,undefined,()=>123),123);
});

test('published version-two content is pinned so future generation changes require a new version',()=>{
 const hashes={spot:'2bd379d08d8564fdb50234261af6f37c84d7ec9c517d7fda98f582cdfe6bf26f',track:'b67a0efac0fcc940405bb7074bfd8a06f9f4483d671a2cb6542b9f06d874ca8e',flash:'5c103419b323dd3d4531b45a8c33ef790264cf174d00e835b56149da3bf6fe1f'};
 for(const game of ['spot','track','flash'] as const)assert.equal(createHash('sha256').update(fingerprint(game,42,2)).digest('hex'),hashes[game]);
});

test('new SPOT parties also avoid every round shown during the last ten parties',()=>{
 const history:string[]=[];let source=1;const random=()=>{source=(Math.imul(source,1664525)+1013904223)>>>0;return source;};
 for(let i=0;i<100;i++){const seed=freshSeed('spot',2,history,random),signature=fingerprint('spot',seed,2),rounds=JSON.parse(signature).map((r:unknown)=>JSON.stringify(r)),recent=new Set(history.slice(-10).flatMap(s=>JSON.parse(s).map((r:unknown)=>JSON.stringify(r))));assert.ok(rounds.every((r:string)=>!recent.has(r)));history.push(signature);}
});
