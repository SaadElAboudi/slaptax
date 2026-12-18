import catalog from '../../../shared/instant-games.json' with {type:'json'};
import {spotRound,spotScore} from './spot.ts';
export const instantGames=catalog;
export type InstantGameId='spot'|'track'|'flash';
export function randomFor(seed:number,round:number){
 let state=(seed^Math.imul(round+1,0x9e3779b9))>>>0;
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
export function trackRound(seed:number,index:number,version=1){
 const random=randomFor(seed,index),count=index+3,target=Math.floor(random()*count);
 const layout=version>=2?Math.floor(random()*4):0,rotation=version>=2?random()*Math.PI*2:0;
 const durations=Array.from({length:4+index*2},()=>version>=2?0.8+random()*0.4:1);
 const sum=durations.reduce((a,b)=>a+b,0);
 const timings=durations.map(d=>d/sum*4000);
 const order=Array.from({length:count},(_,i)=>i),swaps:[number,number][]=[];
 let last=-1;
 for(let i=0;i<4+index*2;i++){
  let first=Math.floor(random()*count);
  if(first===last)first=(first+1)%count;
  const second=(first+(version>=2?(random()>.5?1:count-1):1))%count;
  swaps.push([first,second]);
  [order[first],order[second]]=[order[second],order[first]];last=first;
 }
 return {count,target,swaps,order,layout,rotation,timings,revealMs:1500,movementMs:4000};
}
export function trackPositions(seed:number,index:number,elapsed:number,version=1){
 const round=trackRound(seed,index,version),order=Array.from({length:round.count},(_,i)=>i);

 const movement=Math.max(0,elapsed-round.revealMs);
 let completed=0,passed=0;
 while(completed<round.swaps.length&&movement>=passed+round.timings[completed]-1e-8){passed+=round.timings[completed];completed++;}
 for(let i=0;i<completed;i++){const [a,b]=round.swaps[i];[order[a],order[b]]=[order[b],order[a]];}
 const slots=Array.from({length:round.count},(_,i)=>({x:50+(round.layout===2?25:round.layout===3?30:34)*Math.cos(-Math.PI/2+round.rotation+i*2*Math.PI/round.count),y:50+(round.layout===1?25:round.layout===2?38:34)*Math.sin(-Math.PI/2+round.rotation+i*2*Math.PI/round.count)}));
 const positions=Array.from({length:round.count},()=>({x:0,y:0}));
 order.forEach((ball,slot)=>{positions[ball]={...slots[slot]};});
 if(elapsed>=round.revealMs&&completed<round.swaps.length){
  const [a,b]=round.swaps[completed],t=Math.min(1,(movement-passed)/round.timings[completed]),smooth=t*t*(3-2*t);
  const from=slots[a],to=slots[b],dx=to.x-from.x,dy=to.y-from.y;
  const bend=Math.sin(Math.PI*smooth)*0.4;
  positions[order[a]]={x:from.x+dx*smooth-dy*bend,y:from.y+dy*smooth+dx*bend};
  positions[order[b]]={x:to.x-dx*smooth+dy*bend,y:to.y-dy*smooth-dx*bend};
 }
 return positions;
}
export function flashRound(seed:number,index:number,version=1){
 const random=randomFor(seed,index),size=index<3?3:4,length=index+3,sequence:number[]=[];
 const reverse=version>=2&&(seed+index)%2===1;
 for(let i=0;i<length;i++){let cell=Math.floor(random()*size*size);if(version>=2){while(sequence.includes(cell))cell=(cell+1)%(size*size);}else if(cell===sequence[i-1])cell=(cell+1)%(size*size);sequence.push(cell);}
 return {size,sequence,expected:reverse?[...sequence].reverse():sequence,reverse,lightMs:[700,600,500,450,400][index]+(version>=2?Math.floor(random()*3)*25:0),gapMs:160,leadMs:500};
}
export function observationMs(game:InstantGameId,seed:number,index:number,version=1){
 if(game==='track'){const r=trackRound(seed,index,version);return r.revealMs+r.movementMs;}
 if(game==='flash'){const r=flashRound(seed,index,version);return r.leadMs+r.sequence.length*(r.lightMs+r.gapMs);}
 return 0;
}
export function flashLit(seed:number,index:number,elapsed:number,version=1){
 const r=flashRound(seed,index,version),time=elapsed-r.leadMs,step=r.lightMs+r.gapMs;
 const position=Math.floor(time/step);
 return time>=0&&position<r.sequence.length&&time%step<r.lightMs?r.sequence[position]:null;
}
export function instantScore(game:InstantGameId,correct:boolean,elapsed:number){
 if(!correct||!Number.isFinite(elapsed))return 0;
 if(game==='track')return 1000;
 return game==='spot'?spotScore(true,elapsed):700+Math.round(300*(1-Math.max(0,Math.min(8000,elapsed))/8000));
}
export {spotRound};
