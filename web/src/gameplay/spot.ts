import rules from '../../../shared/spot.json' with {type:'json'};
export {rules as spotRules};
export function spotRound(seed:number, index:number){
 let state=(seed ^ Math.imul(index+1,0x9e3779b9))>>>0;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const size=rules.sizes[index];
 const pairs=[['●','◆'],['↑','→'],['O','Q'],['8','6'],['＋','×']];
 const pair=pairs[index];
 return {size,target:Math.floor(random()*size*size),normal:pair[0],odd:pair[1]};
}
export function spotScore(correct:boolean,elapsed:number){return correct?700+Math.round(300*(1-Math.min(5000,Math.max(0,elapsed))/5000)):0;}
export function spotSeed(value:string|null){return value&&/^[0-9]{1,10}$/.test(value)&&Number(value)<=4294967295?Number(value):crypto.getRandomValues(new Uint32Array(1))[0];}
