import {GameSession} from '../LiveGameArena/GameSession/GameSession';
import {challengeUrl} from '../../gameplay/challengeExperience';
import {api} from '../../api/client';
import {publicUrl} from '../../platform/environment';
import {canShareLink,shareLink,copyText} from '../../platform/sharing';
import {apiUrl,sessionHeaders} from '../../platform/environment';
import {StackChallenge} from './StackChallenge';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Copy, Share2 } from 'lucide-react';
import { useGameStore } from '../../hooks/useGameStore';
import { Drawing } from '../LiveGameArena/Drawing';
import { Chroma, colorCss } from '../LiveGameArena/Chroma';
import { GamePoster } from '../LiveGameArena/GamePoster';
import { MomentReplay } from '../LiveGameArena/MomentReplay';
import { gameLabel, getCompetitiveGame } from '../../gameplay/catalog';
import type { DrawingState, PartyState, PartyRun, Point } from '../../gameplay/party';
import styles from './LinkChallenge.module.css';
import { useSfx } from '../../hooks/useSfx';

interface Challenge {id:string;gameId:'trace'|'decoupe'|'chroma'|'onemore';hostName:string;expiresAt:number;published:boolean}
interface ColorRound {attempt:number;color:number[];colors:Record<string,number[]>}
interface Rivalry {round:number;rivalId:string;rivalName:string;ownWins:number;rivalWins:number;draws:number;waitingForRival:boolean;canRematch:boolean}
interface Snapshot {rivalry?:Rivalry|null;challenge:Challenge;party?:PartyState;result?:{hostId:string;ownRun?:PartyRun;hostRun?:PartyRun;ownScore:number;hostScore:number;ownHistory:DrawingState['history'];hostHistory:DrawingState['history'];ownColors:ColorRound[];hostColors:ColorRound[];isHost:boolean}}

export function LinkChallenge({id}:{id:string}) {
    const {userId,language,playerName}=useGameStore(), isFr=language==='fr';
    const {activateAudio,playDraw}=useSfx();
    const [data,setData]=useState<Snapshot|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
    const [challengeId,setChallengeId]=useState(id==='new'?'':id);
    const sequence=useRef(0), mounted=useRef(true), autoStart=useRef(false);
    const queryGame=new URLSearchParams(location.search).get('game');
    const requested=queryGame==='onemore'?'onemore':queryGame==='chroma'?'chroma':queryGame==='decoupe'?'decoupe':'trace';
    const gameId=data?.challenge.gameId||requested, game=getCompetitiveGame(gameId)!;
    useEffect(()=>{if(['drawpath','reveal'].includes(data?.party?.phase||''))playDraw();},[data?.party?.turn,data?.party?.phase,playDraw]);
    const request=useCallback(async(operation:string,body:object={})=>{
        const current=++sequence.current;
        const response=await fetch(apiUrl(`/api/link-challenges${challengeId?`/${challengeId}/${operation}`:''}`),{
            method:'POST',headers:{'Content-Type':'application/json',...sessionHeaders()},body:JSON.stringify({userId,clientId:localStorage.getItem('slaptax_client_id'),...body}),
        });
        const result=await response.json();
        if(!response.ok)throw new Error(response.status===410?(isFr?'Ce défi a expiré.':'This challenge expired.'):response.status===429?(isFr?'Limite de défis atteinte.':'Challenge limit reached.'):response.status===409?(isFr?'Essai indisponible ou délai dépassé.':'Attempt unavailable or deadline reached.'):(isFr?'Défi indisponible. Réessaie.':'Challenge unavailable. Try again.'));
        if(mounted.current&&current===sequence.current){setData(result);setError('');}
        return result as Snapshot;
    },[challengeId,userId,isFr]);
    useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
    useEffect(()=>{
        if(!challengeId||!userId)return;
        let stopped=false,timer=0;
        const poll=async()=>{
            try{const result=await request('state');if(result.party?.phase==='done'){if(!stopped)timer=window.setTimeout(poll,10000);return;}}
            catch(e){if(!stopped)setError((e as Error).message);}
            if(!stopped)timer=window.setTimeout(poll,gameId==='onemore'?100:300);
        };void poll();return()=>{stopped=true;clearTimeout(timer);++sequence.current;};
    },[challengeId,userId,request,gameId]);
    useEffect(()=>{
        if(!challengeId||!autoStart.current)return;
        autoStart.current=false;
        setBusy(true);
        void request('start').catch(e=>setError((e as Error).message)).finally(()=>setBusy(false));
    },[challengeId,request]);
    async function start() {
        if(busy||!userId)return;setBusy(true);
        void activateAudio();
        try {
            if(!challengeId){const created=await request('',{gameId,...(new URLSearchParams(location.search).get('rematch')?{rematchOf:new URLSearchParams(location.search).get('rematch'),rivalId:new URLSearchParams(location.search).get('rival')}: {})});autoStart.current=true;setChallengeId(created.challenge.id);
                const params=new URLSearchParams(location.search);params.set('link',created.challenge.id);history.replaceState({},'',`/?${params}`);
            }else await request('start');
        }catch(e){setError((e as Error).message);}finally{setBusy(false);}
    }
    async function send(action:string,payload?:{points?:Point[];side?:number;rgb?:number[]}) {
        try {await request('action',{action,turn:data?.party?.turn,...payload});}
        catch(e){setError((e as Error).message);}
    }
    const url=`${publicUrl()}?tab=training&link=${challengeId}&game=${gameId}&lang=${isFr?'fr':'en'}`;
    async function share(native:boolean) {
        try{if(native&&canShareLink())await shareLink({title:`${gameLabel(gameId,isFr)} · SLAP$TAX`,text:isFr?`Mon score : ${data?.result?scoreText(data.result.ownScore):''}. Tu peux faire mieux ?`:`My score: ${data?.result?scoreText(data.result.ownScore):''}. Can you beat this?`,url});
            else {await copyText(url);setMessage(isFr?'Lien copié':'Link copied');}
            if(userId)void api.trackProductEvent(native&&canShareLink()?'share_opened':'share_link_copied',userId,{challengeId,gameId}).catch(()=>undefined);}
        catch(e){if((e as Error).name!=='AbortError')setMessage(isFr?'Copie le lien ci-dessous.':'Copy the link below.');}
    }
    const result=data?.result, party=data?.party;
    const hostId=result?.hostId||'';
    const players=result?.isHost?[userId!]:[userId!,hostId];
    const combined=result?.ownHistory.map((entry,i)=>({...entry,results:{...result.hostHistory[i]?.results,...entry.results}}));
    const scoreText=(score:number)=>gameId==='onemore'?`${score} ${isFr?'blocs':'blocks'}`:gameId==='chroma'?`${(Math.abs(score)/1000).toFixed(1)} RGB`:`${(score/30).toFixed(1)}%`;
    const lastColor=result?.ownColors?.[result.ownColors.length-1], hostColor=result?.hostColors?.[result.hostColors.length-1];
    const challengeScene=(scene:ReactNode)=>error?scene:<GameSession gameId={gameId} title={gameLabel(gameId,isFr)} isFr={isFr}>{scene}</GameSession>;
    return <section data-ui="panel" className={styles.panel} data-testid="link-challenge">
        <header><a href="/?tab=training" aria-label={isFr?'Retour':'Back'} title={isFr?'Retour':'Back'}><ArrowLeft size={20}/></a><div><span>{isFr?'DEFI PAR LIEN · SANS MISE':'LINK CHALLENGE · NO STAKES'}</span><h2>{gameLabel(gameId,isFr)}</h2></div></header>
        {error&&<p role="alert" className={styles.error}>{error}</p>}
        {!data?.party||data.party.phase==='done'?<a className={styles.new} href="/?tab=challenges">{isFr?'Mes defis et resultats':'My challenges and results'}<ArrowRight size={18}/></a>:null}
        {result&&party?<>
            <div className={styles.result}><span>{result.isHost?(isFr?'DEFI PRET':'CHALLENGE READY'):result.ownScore===result.hostScore?(isFr?'ÉGALITÉ':'TIED'):result.ownScore>result.hostScore?(isFr?'DEFI REMPORTE':'CHALLENGE WON'):(isFr?'BIEN TENTE':'GOOD ATTEMPT')}</span>
                <h3>{scoreText(result.ownScore)}</h3>
                {gameId==='chroma'&&<p>{isFr?'Ecart cumule':'Total error'}</p>}
                {!result.isHost&&<p>{data.challenge.hostName} : {scoreText(result.hostScore)}</p>}
            </div>
            {gameId==='chroma'&&<div className={styles.colors} aria-label={isFr?'Comparaison des couleurs':'Color comparison'}>
                {result.ownColors.map((round,i)=><div key={round.attempt}><b>{round.attempt}</b>{[
                    {label:isFr?'Cible':'Target',rgb:round.color},
                    {label:isFr?'Toi':'You',rgb:round.colors[userId!]},
                    ...(!result.isHost?[{label:data.challenge.hostName,rgb:result.hostColors[i].colors[hostId]}]:[]),
                ].map((item,j)=><figure key={j}><span style={{background:colorCss(item.rgb)}}/><figcaption>{item.label}</figcaption></figure>)}</div>)}
            </div>}
            {data.rivalry&&<div className={styles.result} data-testid="challenge-rivalry"><span>{isFr?'VOTRE RIVALITÉ':'YOUR RIVALRY'} · {isFr?'MANCHE':'ROUND'} {data.rivalry.round}</span><h3>{data.rivalry.ownWins} – {data.rivalry.rivalWins}</h3><p>{isFr?'Toi contre':'You vs'} {data.rivalry.rivalName} · {data.rivalry.draws} {isFr?'égalité(s)':'draw(s)'}</p>{data.rivalry.canRematch?<a className={styles.new} href={challengeUrl(gameId,challengeId,data.rivalry.rivalId)}>{isFr?'Prendre ma revanche':'Play the rematch'}<ArrowRight size={20}/></a>:<p>{isFr?'Ton ami doit terminer cette manche. Envoie-lui le lien.':'Your friend needs to finish this round. Send them the link.'}</p>}</div>}
            <div className={styles.actions}><button type="button" onClick={()=>void share(true)}><Share2 size={18}/>{isFr?'Envoie ton score à un ami':'Send your score to a friend'}</button><button type="button" onClick={()=>void share(false)} aria-label={isFr?'Copier le lien':'Copy link'} title={isFr?'Copier le lien':'Copy link'}><Copy size={18}/></button></div>
            <input className={styles.link} readOnly value={url} aria-label={isFr?'Lien du defi':'Challenge link'} onFocus={e=>e.target.select()}/>
            <p role="status">{message}</p>
            <a className={styles.new} href={`/?tab=training&link=new&game=${gameId}`}>{isFr?'Nouveau défi indépendant':'New standalone challenge'}<ArrowRight size={18}/></a>
            <MomentReplay challengeLink={url} moment={{gameId,players,scores:{[userId!]:result.ownScore,...(!result.isHost?{[hostId]:result.hostScore}:{})},runs:{},summary:party.summary,
                replay:[{at:0,state:{...party,...(gameId==='onemore'?{runs:{[userId!]:result.ownRun||{},...(!result.isHost?{[hostId]:result.hostRun||{}}:{})}}:{}),drawing:{history:combined||[]},...(lastColor?{feedback:{color:lastColor.color,colors:{...(!result.isHost?hostColor?.colors:{}),...lastColor.colors}}}:{})}}]}} userId={userId!} playerName={playerName} rivalName={data.challenge.hostName} isFr={isFr}/>
        </>:party?challengeScene(<><div className={styles.round}><span>{isFr?'ESSAI':'ATTEMPT'} {gameId==='onemore'?(isFr?'TOUR UNIQUE':'ONE TOWER'):`${party.attempt}/3`}</span><b>{isFr?'SCORE RIVAL MASQUE':'RIVAL SCORE HIDDEN'}</b></div>{gameId==='onemore'?<StackChallenge party={party} identity={userId||''} active={!error&&!busy} isFr={isFr} send={a=>void send(a)}/>:gameId==='chroma'?<Chroma key={party.turn} party={party} identity={userId||''} active={!error&&!busy} isFr={isFr} send={(a,p)=>void send(a,p)}/>:<Drawing key={party.turn} party={party} identity={userId||''} active={!error&&!busy} isFr={isFr} send={(a,p)=>void send(a,p)}/>}</>):<div className={styles.brief}>
            <GamePoster gameId={gameId}/><h3>{data?.challenge.published?`${data.challenge.hostName} ${isFr?'te defie':'challenges you'}`:(isFr?'A toi de fixer la barre.':'Set the bar.')}</h3>
            <p>{isFr?game.ruleFr:game.ruleEn}</p><span>{gameId==='onemore'?(isFr?'30 SECONDES · UNE TOUR · LIEN VALABLE 7 JOURS':'30 SECONDS · ONE TOWER · LINK VALID FOR 7 DAYS'):(isFr?'3 ESSAIS · UNE PARTICIPATION · LIEN VALABLE 7 JOURS':'3 ATTEMPTS · ONE ENTRY · LINK VALID FOR 7 DAYS')}</span>
            <button type="button" disabled={busy||!userId} onClick={()=>void start()}>{busy?(isFr?'Connexion...':'Connecting...'):challengeId?(isFr?'Entrer dans l’arène':'Enter the arena'):(isFr?'Jouer ma manche':'Play my round')}<ArrowRight size={20}/></button>
        </div>}
    </section>;
}
