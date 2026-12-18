const test=require('node:test'),assert=require('node:assert/strict');
const {createParty,beginParty,publicParty}=require('../games/partyGames');
const {drawingTarget}=require('../games/drawing');
test('all generated arena configurations are shared and keep mirrored human starts',()=>{
 const boxes=new Set(),pie=new Set(),speeds=new Set();
 for(let variation=0;variation<13;variation++){
  const random=(min,max)=>min+variation%(max-min);
  for(const id of ['table','snack','pie','onemore']){
   const g=createParty(id,['a','b'],random);beginParty(g,1000);
   if(id==='snack'){boxes.add(g.snack.box.y);assert.equal(g.snack.box.x,450);assert.equal(Math.abs(g.snack.bodies[0].x-450),Math.abs(g.snack.bodies[1].x-450));}
   if(id==='pie'){pie.add(g.carnival.bodies[0].x);assert.equal(g.carnival.bodies[0].variant,g.carnival.bodies[1].variant);}
   if(id==='onemore'){const a=publicParty(g,'a',1000).runs.a.motion.speed,b=publicParty(g,'b',1000).runs.b.motion.speed;assert.equal(a,b);assert.ok(a>=.58&&a<=.70);speeds.add(a);}
  }
 }
 assert.equal(boxes.size,3);assert.equal(pie.size,9);assert.equal(speeds.size,13);
});
test('Chef Couic produces many playable shapes while keeping recipe constraints',()=>{
 const shapes=new Set();let state=42;const random=(min,max)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return min+Math.floor(state/4294967296*(max-min));};
 for(let i=0;i<200;i++){const t=drawingTarget('decoupe',1+i%3,random);shapes.add(JSON.stringify(t));assert.ok(t.percent>=25&&t.percent<=75);for(const [x,y] of t.polygon)assert.ok(x>0&&x<1&&y>0&&y<1);}
 assert.equal(shapes.size,200);
});

test('a mutual arena rematch changes the configuration only after both players agree',()=>{
 const {actParty}=require('../games/partyGames');for(const id of ['table','snack','pie','onemore']){const g=createParty(id,['a','b'],min=>min);beginParty(g,1000);g.phase='draw';const before=id==='onemore'?g.stackSpeed:g.variant;assert.equal(actParty(g,'a',{action:'retry',turn:g.turn},2000),true);assert.equal(id==='onemore'?g.stackSpeed:g.variant,before);assert.equal(actParty(g,'b',{action:'retry',turn:g.turn},2000),true);assert.notEqual(id==='onemore'?g.stackSpeed:g.variant,before);}
});

test('pie bots aim using the real varied trajectory rather than the old fixed wave',()=>{
 const {tickParty}=require('../games/partyGames'),{position}=require('../games/carnival');const g=createParty('pie',['a'],(min,max)=>min+8%(max-min));beginParty(g,1000);tickParty(g,1700);const shot=g.carnival.shots.find(s=>s.id==='carnival-bot');assert.ok(shot);const target=g.carnival.bodies.find(p=>p.id===shot.target);const actual=position(target.slot,shot.landsAt-g.carnival.startedAt,target.variant);assert.ok(Math.abs(shot.aim-actual)<=.190001);
});
