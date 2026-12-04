import {useEffect,useRef,useState} from 'react';
import styles from './GamePreview.module.css';
/** Lightweight illustrations of the real gesture; no video download or render loop. */
export function GamePreview({gameId,label,isFr}:{gameId:string;label:string;isFr:boolean}){
 const element=useRef<HTMLDivElement>(null),[playing,setPlaying]=useState(false);
 useEffect(()=>{let visible=false;const sync=()=>setPlaying(visible&&!document.hidden);const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});if(element.current)observer.observe(element.current);document.addEventListener('visibilitychange',sync);return()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync);};},[]);
 return <div ref={element} className={styles.preview} data-playing={playing} data-game={gameId} role="img" aria-label={`${label} · ${isFr?'aperçu animé du geste':'animated move preview'}`}>
  <svg viewBox="0 0 300 170" aria-hidden="true"><rect width="300" height="170" rx="12" fill="#243f79"/>
   {gameId==='decoupe'&&<><circle cx="145" cy="85" r="58" fill="#e9b675" stroke="#101a38" strokeWidth="5"/><path className={styles.cut} d="M145 27V143" stroke="#fff" strokeWidth="5" strokeDasharray="8 5"/><path className={styles.slice} d="M145 27a58 58 0 0 1 0 116Z" fill="#ffda4b" stroke="#101a38" strokeWidth="4"/><text x="245" y="94">50%</text></>}
   {gameId==='chroma'&&<><rect x="46" y="35" width="85" height="100" rx="14" fill="#59d3f4" stroke="#101a38" strokeWidth="4"/><rect className={styles.color} x="169" y="35" width="85" height="100" rx="14" stroke="#101a38" strokeWidth="4"/><path d="m142 86 8-8 9 8-9 8Z" fill="#ffda4b"/></>}
   {gameId==='onemore'&&<><path d="M58 147h184" stroke="#c8dcff" strokeWidth="4"/>{[0,1,2].map(n=><rect key={n} x="104" y={122-n*26} width="92" height="23" rx="5" fill={n%2?'#59d3f4':'#ffda4b'} stroke="#101a38" strokeWidth="3"/>)}<rect className={styles.block} x="104" y="44" width="92" height="23" rx="5" fill="#ff9baf" stroke="#101a38" strokeWidth="3"/></>}
   {gameId==='snack'&&<><rect x="216" y="45" width="62" height="88" rx="14" fill="#ffda4b" stroke="#101a38" strokeWidth="4"/><path d="M30 90h175" stroke="#829ac7" strokeWidth="4" strokeDasharray="8 8"/><g className={styles.delivery}><circle cx="50" cy="86" r="22" fill="#59d3f4" stroke="#101a38" strokeWidth="4"/><rect x="41" y="58" width="26" height="17" rx="5" fill="#e9b675" stroke="#101a38" strokeWidth="3"/></g></>}
   {gameId==='table'&&<><ellipse cx="150" cy="88" rx="115" ry="60" fill="#e9b675" stroke="#101a38" strokeWidth="5"/><circle cx="100" cy="90" r="18" fill="#59d3f4" stroke="#101a38" strokeWidth="4"/><circle className={styles.bump} cx="155" cy="90" r="18" fill="#ff9baf" stroke="#101a38" strokeWidth="4"/><path d="m120 90 12-7v14Z" fill="#101a38"/></>}
   {gameId==='pie'&&<><rect x="25" y="68" width="45" height="66" rx="16" fill="#59d3f4" stroke="#101a38" strokeWidth="4"/><rect x="230" y="68" width="45" height="66" rx="16" fill="#ff9baf" stroke="#101a38" strokeWidth="4"/><ellipse className={styles.pie} cx="85" cy="85" rx="16" ry="9" fill="#fff1d1" stroke="#e9b675" strokeWidth="5"/><path d="M42 87h12m190 0h12" stroke="#101a38" strokeWidth="5"/></>}
  </svg><span>{isFr?'Aperçu animé':'Animated preview'}</span>
 </div>;
}
