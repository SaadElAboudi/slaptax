import test from 'node:test';
import assert from 'node:assert/strict';
import {spotRound,spotScore,spotSeed} from '../src/gameplay/spot.ts';
test('friends receive identical valid grids for every round',()=>{for(const seed of [0,42,4294967295])for(let i=0;i<5;i++){const a=spotRound(seed,i);assert.deepEqual(a,spotRound(seed,i));assert.ok(a.target>=0&&a.target<a.size*a.size);assert.notEqual(a.normal,a.odd);assert.ok(a.size<=6);}});
test('score rewards only correct answers and bounds speed bonus',()=>{assert.equal(spotScore(false,0),0);assert.equal(spotScore(true,0),1000);assert.equal(spotScore(true,2500),850);assert.equal(spotScore(true,5000),700);assert.equal(spotScore(true,9000),700);assert.equal(spotScore(true,-100),1000);});
test('challenge seeds preserve zero and reject malformed values',()=>{assert.equal(spotSeed('0'),0);assert.equal(spotSeed('4294967295'),4294967295);for(const input of ['-1','abc','4294967296',null]){const n=spotSeed(input);assert.ok(n>=0&&n<=4294967295);}});
