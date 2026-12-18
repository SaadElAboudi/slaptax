import rules from '../../../shared/spot.json' with {type:'json'};
export {rules as spotRules};
export function spotRound(seed:number, index:number,version=1){
 let state=(seed ^ Math.imul(index+1,0x9e3779b9))>>>0;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const size=rules.sizes[index];
 const pairs=[['●','◆'],['↑','→'],['O','Q'],['8','6'],['＋','×']];
 const pool=rules.familiesV2;
 let mix=(seed^0x85ebca6b)>>>0;
 mix=Math.imul(mix^(mix>>>16),0x7feb352d)>>>0;mix=Math.imul(mix^(mix>>>15),0x846ca68b)>>>0;mix^=mix>>>16;
 const next=()=>{mix=(Math.imul(mix,1664525)+1013904223)>>>0;return mix;};
 const shuffled=version>=2?rules.categoriesV2.map(indices=>[...pool[indices[Math.floor(next()/4294967296*indices.length)]]]):[];
 if(version>=2)for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(next()/4294967296*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
 const pair=version>=2?shuffled[index]:pairs[index];
 if(version>=2&&random()>.5)pair.reverse();
 return {size,target:Math.floor(random()*size*size),normal:pair[0],odd:pair[1]};
}
export function spotScore(correct:boolean,elapsed:number){return correct?700+Math.round(300*(1-Math.min(5000,Math.max(0,elapsed))/5000)):0;}
export function spotSeed(value:string|null){return value&&/^[0-9]{1,10}$/.test(value)&&Number(value)<=4294967295?Number(value):crypto.getRandomValues(new Uint32Array(1))[0];}
