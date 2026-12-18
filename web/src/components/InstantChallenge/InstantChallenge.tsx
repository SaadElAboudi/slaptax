import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {instantGames,spotRound,trackRound,trackPositions,flashRound,flashLit,observationMs,instantScore,type InstantGameId} from '../../gameplay/instantGames';
import {freshSeed,rememberChallenge} from '../../gameplay/freshChallenge';
import {spotSeed} from '../../gameplay/spot';
import {publicUrl} from '../../platform/environment';
import {shareLink} from '../../platform/sharing';
import {useSfx} from '../../hooks/useSfx';
import {hapticPulse} from '../../hooks/useFeedbackPreferences';
import {Brand} from '../TopBar/Brand';
import chrome from '../TopBar/TopBar.module.css';
import {GamePreview} from '../GamePreview/GamePreview';
import './instant.css';
type Phase='intro'|'observe'|'answer'|'feedback'|'result';
function savedBest(game:InstantGameId,version:number){try{return Number((localStorage.getItem(`slaptax:instant:${game}:v${version}:best`)||(version===1?localStorage.getItem(`slaptax:instant:${game}:best`):null)))||0;}catch{return 0;}}
export default function InstantChallenge({game}:{game:InstantGameId}){
 const sfx=useSfx();
 const config=instantGames.find(g=>g.id===game)!;
 const initial=new URLSearchParams(location.search);
 const [version,setVersion]=useState(()=>initial.has('v')?Number(initial.get('v')):initial.has('seed')?1:config.version);
 const [seed,setSeed]=useState(()=>initial.has('seed')?spotSeed(initial.get('seed')):freshSeed(game,config.version));
 const [phase,setPhase]=useState<Phase>('intro');
 const [index,setIndex]=useState(0),[scores,setScores]=useState<number[]>([]);
 const [elapsed,setElapsed]=useState(0),[picks,setPicks]=useState<number[]>([]);
 const [message,setMessage]=useState(''),[best,setBest]=useState(()=>savedBest(game,version));
 const [rival,setRival]=useState(()=>{const s=new URLSearchParams(location.search).get('score');return s&&/^\d{1,4}$/.test(s)&&Number(s)<=5000?Number(s):null;});
 const unsupported=version!==1&&version!==2;
 const started=useRef(0),locked=useRef(true),picksRef=useRef<number[]>([]),phaseRef=useRef<Phase>('intro');
 const total=scores.reduce((a,b)=>a+b,0);
 const spot=spotRound(seed,index,version),track=trackRound(seed,index,version),flash=flashRound(seed,index,version);
 const observing=phase==='observe',answering=phase==='answer';
 function transition(next:Phase){phaseRef.current=next;setPhase(next);}
 function start(next:number){if(next===0)rememberChallenge(game,seed,version);void sfx.activateAudio();setIndex(next);setPicks([]);picksRef.current=[];setElapsed(0);setMessage('');locked.current=true;transition(game==='spot'?'answer':'observe');}
 function finish(correct:boolean,time:number){
  if(locked.current)return;locked.current=true;if(correct){sfx.playColor('reveal');hapticPulse(12);}else sfx.playLoss();
  setScores(s=>[...s,instantScore(game,correct,time)]);transition('feedback');
 }
 function choose(cell:number){
  if(locked.current||phaseRef.current!=='answer')return;
  const time=performance.now()-started.current;
  if(time>=config.answerMs){finish(false,time);return;}
  const next=[...picksRef.current,cell];picksRef.current=next;setPicks(next);
  if(game==='flash'){
   if(cell!==flash.expected[next.length-1])finish(false,time);
   else if(next.length===flash.sequence.length)finish(true,time);
   else{sfx.playColor('lock');hapticPulse(8);}
  }else finish(cell===(game==='spot'?spot.target:track.target),time);
 }
 useLayoutEffect(()=>{
  if(phase==='observe'||phase==='answer'){started.current=performance.now();setElapsed(0);locked.current=phase!=='answer';}
 },[phase,index]);
 useEffect(()=>{
  if(phase!=='observe'&&phase!=='answer')return;
  let frame=0;
  const tick=()=>{
   if(phaseRef.current!==phase)return;
   const time=performance.now()-started.current;setElapsed(time);
   if(phase==='observe'&&time>=observationMs(game,seed,index,version)){transition('answer');return;}
   if(phase==='answer'&&time>=config.answerMs){finish(false,time);return;}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  const interrupt=()=>{if(document.hidden||phaseRef.current==='observe'){
   if(phaseRef.current==='observe'){locked.current=false;finish(false,config.answerMs);}else if(phaseRef.current==='answer')finish(false,config.answerMs);
  }};
  const hidden=()=>{if(document.hidden)interrupt();};
  const nativeState=(event:Event)=>{if(!(event as CustomEvent<{isActive:boolean}>).detail.isActive&&(phaseRef.current==='observe'||phaseRef.current==='answer')){if(phaseRef.current==='observe')locked.current=false;finish(false,config.answerMs);}};
  document.addEventListener('visibilitychange',hidden);window.addEventListener('slaptax:app-state',nativeState);
  return()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('slaptax:app-state',nativeState);};
 },[phase,index,seed,game,version]);
 useEffect(()=>{const url=new URL(location.href);url.searchParams.set('seed',String(seed));url.searchParams.set('v',String(version));history.replaceState(null,'',url);},[seed,version]);
 useEffect(()=>{setBest(savedBest(game,version));},[game,version]);
 useEffect(()=>{if(phase!=='result')return;setBest(previous=>{const value=Math.max(previous,total);try{localStorage.setItem(`slaptax:instant:${game}:v${version}:best`,String(value));}catch{/* Optional on private browsers. */}return value;});},[phase,total,game,version]);
 function replay(fresh:boolean){
  if(fresh){const url=new URL(location.href);url.searchParams.delete('score');history.replaceState(null,'',url);setRival(null);setVersion(config.version);setSeed(freshSeed(game,config.version));}
  setScores([]);setIndex(0);setPicks([]);picksRef.current=[];setMessage('');transition('intro');
 }
 async function share(){
  const link=new URL(publicUrl(`/${game}`));link.searchParams.set('seed',String(seed));link.searchParams.set('score',String(total));link.searchParams.set('v',String(version));
  try{await shareLink({title:`Bats mon score sur ${config.name}`,text:`${total}/5 000 sur ${config.name}. À toi de jouer !`,url:link.toString()});setMessage('Défi prêt à partager.');}
  catch(error){if(error instanceof Error&&error.name==='AbortError')return;setMessage(link.toString());}
 }
 if(unsupported)return <main className="instant"><h1>Version de défi indisponible</h1><p>Ce lien utilise une autre version du jeu.</p><a href={`/${game}`}>Créer un nouveau défi</a></main>;
 const correct=scores[index]>0,selected=picks[picks.length-1];
 const lit=observing?flashLit(seed,index,elapsed,version):null;
 const positions=trackPositions(seed,index,observing?elapsed:track.revealMs+track.movementMs,version);
 const remaining=Math.max(0,config.answerMs-elapsed);
 return <main className={`instant instant-${game}`} data-testid="instant-challenge" data-focus={phase==='observe'||phase==='answer'?'true':undefined}>
 <header className={chrome.topbar}><Brand/><a className="instant-home" href="/#games">← Tous les jeux</a></header>
 {phase==='intro'?<section><div className="instant-preview"><GamePreview gameId={game} label={config.name} isFr/></div><p className="instant-kicker">{config.skill.toUpperCase()} · 5 MANCHES</p><h1>{config.hook}</h1><p>{config.description}</p>{game==='flash'&&version>=2&&<p className="instant-card">Même ordre ou ordre inverse : lis la consigne avant chaque manche.</p>}{rival!==null&&<p className="instant-card">Ton ami annonce <strong>{rival} / 5 000</strong>. Peux-tu faire mieux ?</p>}<button className="instant-primary" onClick={()=>start(0)}>C’est parti →</button><p className="instant-small">Sans compte · Un doigt suffit<br/>{game==='track'?'La précision prime : 1 000 points par bille retrouvée.':`Bonne réponse : 700 points et jusqu’à 300 points de rapidité. ${game==='flash'?'Huit secondes pour reproduire toute la séquence.':'Cinq secondes pour trouver l’intrus.'}`}</p>{best>0&&<p>Ton meilleur score : {best} / 5 000</p>}</section>:
 phase==='result'?<section><p className="instant-kicker">{config.name} · DÉFI TERMINÉ</p><h1>{total.toLocaleString('fr-FR')}<small> / 5 000</small></h1><p>{scores.filter(s=>s>0).length} {game==='spot'?'intrus trouvés':game==='track'?'billes retrouvées':'séquences réussies'} sur 5.</p>{rival!==null&&<p>{total>rival?'Tu passes devant !':total===rival?'Égalité !':'Ton ami garde l’avantage.'}</p>}<div className="instant-rounds" aria-label="Résultats par manche">{scores.map((s,i)=><span key={i}>M{i+1}<strong>{s}</strong></span>)}</div><button className="instant-primary" onClick={()=>void share()}>Défier un ami ↗</button><button onClick={()=>replay(true)}>Nouveau défi</button><button onClick={()=>replay(false)}>Rejouer les mêmes {game==='track'?'trajectoires':game==='flash'?'séquences':'grilles'}</button><p className="instant-small">Défi amical : score déclaré, sans classement officiel. Rejouer permet de mémoriser les réponses.</p><p role="status" className="instant-link">{message}</p><a href="/#games">Essayer un autre jeu →</a></section>:
 <section><div className="instant-meta"><strong>Manche {index+1} / 5</strong><span>{total} pts</span></div><h1 className="instant-prompt">{phase==='feedback'?(correct?'Bien joué !':picks.length?'Raté !':'Manche terminée'):game==='spot'?'Où est l’intrus ?':game==='track'?(observing?(elapsed<1500?'Repère la bille verte':'Suis-la des yeux…'):'Où est la bille ?'):(observing?(flash.reverse?'Mémorise à l’envers…':'Mémorise…'):'À toi de jouer !')}</h1>
 <p className="instant-instruction" role="status">{game==='flash'?(observing?(flash.reverse?'Tu devras répondre dans l’ordre inverse.':'Tu devras répondre dans le même ordre.'):answering?`${flash.reverse?'Ordre inverse':'Même ordre'} · ${picks.length} / ${flash.sequence.length} cases reproduites`:'La réponse attendue était : '+flash.expected.map(c=>c+1).join(' → ')):game==='track'?(observing?'Les réponses s’ouvrent après le mélange.':'Touche la bille que tu suivais.'):'Une seule tentative.'}</p>
 <progress aria-label={observing?'Observation':'Temps restant'} max={observing?observationMs(game,seed,index,version):config.answerMs} value={observing?Math.min(elapsed,observationMs(game,seed,index,version)):remaining}/>
 {game==='track'?<div className="track-board" aria-label="Billes en mouvement">{positions.map((position,ball)=><button key={ball} aria-label={`Bille ${ball+1}`} disabled={!answering} className={`track-ball ${(observing&&elapsed<1500&&ball===track.target)||(phase==='feedback'&&ball===track.target)?'is-target':''} ${phase==='feedback'&&ball===selected&&!correct?'is-wrong':''}`} style={{left:`${position.x}%`,top:`${position.y}%`}} onClick={()=>choose(ball)} />)}</div>:
 <div className="instant-grid" style={{gridTemplateColumns:`repeat(${game==='spot'?spot.size:flash.size},1fr)`}}>{Array.from({length:(game==='spot'?spot.size:flash.size)**2},(_,cell)=><button key={cell} disabled={!answering} aria-label={`Case ${cell+1}${game==='spot'?` : ${cell===spot.target?spot.odd:spot.normal}`:''}`} className={`${lit===cell?'is-lit':''} ${phase==='feedback'&&game==='spot'&&cell===spot.target?'is-target':''} ${phase==='feedback'&&cell===selected&&!correct?'is-wrong':''}`} onClick={()=>choose(cell)}>{game==='spot'?(cell===spot.target?spot.odd:spot.normal):<>{cell+1}{answering&&picks.map((p,i)=>p===cell?<i key={i}>{i+1}</i>:null)}</>}</button>)}</div>}
 {phase==='feedback'&&<><p role="status">{correct?`+${scores[index]} points`:game==='flash'?'Prends ton temps pour mémoriser la prochaine.':'La bonne réponse est en vert.'}</p><button className="instant-primary" onClick={()=>index===4?transition('result'):start(index+1)}>{index===4?'Voir mon score':'Manche suivante →'}</button></>}</section>}
 <footer><button className="instant-sound" onClick={sfx.toggleSound} aria-pressed={sfx.soundOn}>Son {sfx.soundOn?'activé':'coupé'}</button><br/>{config.name} · Défi #{seed} · v{version}</footer></main>;
}
