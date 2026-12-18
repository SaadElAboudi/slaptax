import {spotRound,trackRound,flashRound,type InstantGameId} from './instantGames.ts';
const LIMIT=128;
export function fingerprint(game:InstantGameId,seed:number,version:number){
 return JSON.stringify(Array.from({length:5},(_,i)=>game==='spot'?spotRound(seed,i,version):game==='track'?trackRound(seed,i,version):flashRound(seed,i,version)));
}
function history(game:InstantGameId,version:number):string[]{
 try{const data=JSON.parse(localStorage.getItem(`slaptax:recent:${game}:${version}`)||'[]');return Array.isArray(data)?data.filter(v=>typeof v==='string').slice(-LIMIT):[];}catch{return [];}
}
function rounds(signature:string):string[]{
 try{const value=JSON.parse(signature);return Array.isArray(value)?value.slice(0,5).map(v=>JSON.stringify(v)):[];}catch{return [];}
}
export function rememberChallenge(game:InstantGameId,seed:number,version:number){
 try{const key=`slaptax:recent:${game}:${version}`,signature=fingerprint(game,seed,version),recent=history(game,version).filter(s=>s!==signature);localStorage.setItem(key,JSON.stringify([...recent,signature].slice(-LIMIT)));}catch{/* Playing stays possible without storage. */}
}
export function freshSeed(game:InstantGameId,version:number,recent=history(game,version),random=()=>crypto.getRandomValues(new Uint32Array(1))[0]){
 let seed=random();const seen=new Set(recent);
 const recentRounds=new Set(version>=2?recent.slice(-10).flatMap(rounds):[]);
 for(let attempt=0;attempt<4096;attempt++){
  const signature=fingerprint(game,seed,version);
  if(!seen.has(signature)&&!rounds(signature).some(r=>recentRounds.has(r)))return seed;
  seed=attempt<16?random():(seed+1)>>>0;
 }
 throw new Error('Unable to generate a fresh challenge');
}
