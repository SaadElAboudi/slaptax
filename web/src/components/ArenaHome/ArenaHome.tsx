import {instantGames} from '../../gameplay/instantGames';
import {GamePreview} from '../GamePreview/GamePreview';
import {AppLink} from '../AppLink/AppLink';
import gamePresentation from '../../../../shared/game-presentation.json';
import tokenPolicy from '../../../../shared/token-economy.json';
import {useEffect,useState} from 'react';
import {ArrowRight,Play,Swords,Users,Trophy,History} from 'lucide-react';
import {api} from '../../api/client';
import {useRealtime} from '../../api/realtime';
import {COMPETITIVE_GAMES,gameHook,simpleGoal,type CompetitiveGameId} from '../../gameplay/catalog';
import {hasScoreChallenge,prepareGameMode} from '../../gameplay/gameExperience';
import {GamePoster} from '../LiveGameArena/GamePoster';
import {useGameStore,type Tab} from '../../hooks/useGameStore';
import styles from './ArenaHome.module.css';

const featuredIds=['table','onemore','decoupe'];
const featuredGames=featuredIds.flatMap(id=>COMPETITIVE_GAMES.filter(game=>game.id===id));
const otherGames=COMPETITIVE_GAMES.filter(game=>!featuredIds.includes(game.id));
const homeGames=[...featuredGames,...otherGames];

export function ArenaHome({onEnter}:{onEnter:(tab:Tab)=>void}) {
    const {language,userId}=useGameStore();
    const fr=language==='fr';
    const [resume,setResume]=useState<Tab|null>(null);
    const [incoming,setIncoming]=useState(0);
    const [revision,setRevision]=useState(0);
    const [roomCode,setRoomCode]=useState('');
    // Presence updates do not need a full refresh of matches and invitations.
    useRealtime(userId,event=>{if(event.type==='state.changed'||event.type==='connected')setRevision(v=>v+1);});
    useEffect(()=>{
        if(!userId)return;
        let stopped=false;
        const timer=window.setTimeout(()=>{
            Promise.all([api.getActiveLiveDuel(userId),api.getActiveLiveTournament(userId),api.listChallenges(userId,'pending')])
                .then(([duel,tournament,challenges])=>{
                    if(stopped)return;
                    setResume(duel.match?'defy':tournament.tournament?'tournament':null);
                    setIncoming(challenges.challenges.filter(c=>c.direction==='incoming').length);
                }).catch(()=>undefined);
        },200);
        return()=>{stopped=true;clearTimeout(timer);};
    },[userId,revision]);
    function play(id:CompetitiveGameId){prepareGameMode(id,'training');onEnter('training');}
    function live(id:CompetitiveGameId){prepareGameMode(id,'defy');onEnter('defy');}
    function teams(){const url=new URL(location.href);url.searchParams.delete('mode');url.searchParams.delete('room');window.history.replaceState({},'',url);onEnter('team');}
    function join(){
        if(!/^[A-F0-9]{6}$/.test(roomCode))return;
        const url=new URL(location.href);url.searchParams.set('room',roomCode);url.searchParams.delete('mode');window.history.replaceState({},'',url);onEnter('team');
    }
    function renderArenaCard(game:typeof homeGames[number]){return <article key={game.id} data-game={game.id}>
                    <div className={styles.art}><GamePreview gameId={game.id} label={fr?game.labelFr:game.labelEn} isFr={fr}/></div>
                    <div className={styles.caption}><span className={styles.tag}>{hasScoreChallenge(game.id)?(fr?'DÉFI DE SCORE':'SCORE CHALLENGE'):(fr?'DUEL EN DIRECT':'LIVE DUEL')}</span><h3>{fr?game.labelFr:game.labelEn}</h3><p>{simpleGoal(game.id,fr)||gameHook(game.id,fr)}</p><small className={styles.gameMeta}>{fr?gamePresentation[game.id as keyof typeof gamePresentation].durationFr:gamePresentation[game.id as keyof typeof gamePresentation].durationEn} · {hasScoreChallenge(game.id)?(fr?'1 joueur par essai':'1 player per attempt'):(fr?'Solo ou duel à 2':'Solo or a 2-player duel')}</small>
                    <div className={styles.actions}><AppLink href={`/?tab=training&game=${game.id}`} onNavigate={()=>play(game.id)} aria-label={`${fr?'Jouer en solo :':'Play solo:'} ${fr?game.labelFr:game.labelEn}`}><Play size={16}/>{fr?'Jouer en solo':'Play solo'}</AppLink>
                    {hasScoreChallenge(game.id)?<a href={`/?tab=training&link=new&game=${game.id}`} aria-label={`${fr?'Défi de score':'Score challenge'} : ${fr?game.labelFr:game.labelEn}`}><Swords size={16}/>{fr?'Défi de score':'Score challenge'}</a>:<AppLink href={`/?tab=defy&game=${game.id}`} onNavigate={()=>live(game.id)} aria-label={`${fr?'Duel en direct':'Live duel'} : ${fr?game.labelFr:game.labelEn}`}><Swords size={16}/>{fr?'Duel en direct':'Live duel'}</AppLink>}</div></div>
                </article>;}
    return <section className={styles.home} data-testid="club-home">
        <header className={styles.intro}><span className={styles.eyebrow}>SLAP$TAX · {fr?'LES DÉFIS ENTRE AMIS':'FRIEND CHALLENGES'}</span><h1>{fr?'Tu peux faire mieux ?':'Can you do better?'}</h1><p>{fr?'Joue. Défie un ami. Prends ta revanche.':'Play. Challenge a friend. Run it back.'}</p></header>
        {(resume||incoming>0)&&<div className={styles.resume} role="status"><span>{resume?(fr?'Ta partie t’attend.':'Your match is waiting.'):`${incoming} ${fr?'défi(s) reçu(s)':'incoming challenge(s)'}`}</span><AppLink href={`/?tab=${resume||'defy'}`} onNavigate={()=>onEnter(resume||'defy')}>{fr?'Reprendre':'Resume'}<ArrowRight size={18}/></AppLink></div>}
        <section className={styles.hero} aria-label={fr?'Commencer à jouer':'Start playing'}>
            <div className={styles.heroCopy}><span className={styles.sticker}>{fr?'CHEF COUIC · DÉFI GRATUIT':'CHEF SNIP · FREE CHALLENGE'}</span><h2>{fr?'Ton score. Son ego.':'Your score. Their ego.'}</h2><p>{fr?'Coupe la bonne portion, puis envoie ton défi. Ton ami joue les mêmes épreuves, quand il veut.':'Cut the right portion, then send your challenge. Your friend plays the same rounds, whenever they want.'}</p><a className={styles.heroButton} href="/?tab=training&link=new&game=decoupe"><Play size={21} fill="currentColor"/>{fr?'Jouer puis défier un ami':'Play and challenge a friend'}<ArrowRight size={20}/></a><small>{fr?'Sans inscription · Sans mise · Un lien à partager après ta partie':'No signup · No stakes · Share a link after your round'}</small><AppLink href="/?tab=challenges" onNavigate={()=>onEnter('challenges')}>{fr?'Mes défis et mes revanches':'My challenges and rematches'}<ArrowRight size={16}/></AppLink></div>
            <div className={styles.heroArt} aria-hidden="true"><GamePreview gameId="decoupe" label="Chef Couic" isFr={fr}/></div>
        </section>
        <section className={styles.library} id="games" aria-labelledby="games-heading">
            <header><h2 id="games-heading">{fr?'Tous les jeux pour régler vos comptes.':'All games to settle the score.'}</h2></header>
            <div className={styles.libraryGrid}>
                {featuredGames.map(renderArenaCard)}
                {instantGames.map(game=><article key={game.id} data-game={game.id}>
                    <div className={styles.art}><GamePreview gameId={game.id} label={game.name} isFr={fr}/></div>
                    <div className={styles.caption}><span className={styles.tag}>{fr?'DÉFI DE SCORE':'SCORE CHALLENGE'} · {fr?'NOUVEAU':'NEW'}</span><h3>{game.name}</h3><p>{fr?game.hook:({spot:'Find the odd one out.',track:'Keep your eye on the ball.',flash:'Repeat the sequence.'}[game.id as 'spot'|'track'|'flash'])}</p><small className={styles.gameMeta}>{fr?'5 manches · Solo ou défi entre amis':'5 rounds · Solo or friend challenge'}</small><div className={styles.actions}><a href={`/${game.id}`} aria-label={`${fr?'Jouer en solo :':'Play solo:'} ${game.name}`}><Play size={16}/>{fr?'Jouer en solo':'Play solo'}</a><a href={`/${game.id}`} aria-label={`${fr?'Défi de score':'Score challenge'} : ${game.name}`}><Swords size={16}/>{fr?'Défi de score':'Score challenge'}</a></div></div>
                </article>)}
                {otherGames.map(renderArenaCard)}
            </div>
        </section>
        <details className={styles.tokenGuide} aria-label={fr?'À quoi servent les jetons ?':'What are tokens for?'}><summary>{fr?'Des jetons pour les duels, jamais de l’argent.':'Tokens for duels, never real money.'}</summary><p>{fr?`Le solo et les défis de score sont gratuits. Les jetons servent aux mises des duels en direct. Gagne-en en jouant ou avec le bonus quotidien. La « tax » correspond à ${tokenPolicy.feePercent} % du pot d’un duel. Aucun achat ni retrait.`:`Solo and score challenges are free. Tokens are stakes for live duels. Earn them by playing or claiming the daily bonus. The “tax” is ${tokenPolicy.feePercent}% of a duel pot. No purchases or cash-out.`}</p></details>
        <details className={styles.moreModes}><summary>{fr?'Autres modes et résultats':'More modes and results'}</summary>
        <AppLink className={styles.groupButton} href="/?tab=combat" onNavigate={()=>onEnter('combat')}><Swords size={18}/>{fr?'SLAP / ZONE · combat solo contre des robots':'SLAP / ZONE · solo combat against bots'}<ArrowRight size={18}/></AppLink>
        <details className={styles.trials} data-testid="home-3d-trials"><summary>{fr?'Les épreuves 3D':'3D trials'}</summary>
            <header><span className={styles.eyebrow}>{fr?'LES ÉPREUVES DE L’ARÈNE':'ARENA TRIALS'}</span><h2 id="trials-heading">{fr?'Essaie les scènes 3D.':'Try the 3D arenas.'}</h2><p>{fr?'Choisis une épreuve pour t’entraîner.':'Choose a trial to practice.'}</p></header>
            <div className={styles.trialGrid}>{(['stopgo','table'] as const).map(id=><article key={id}>
                <GamePoster gameId={id}/><div><span className={styles.trialBadge}>3D</span><h3>{id==='stopgo'?(fr?'Avance… STOP !':'Move… STOP!'):(fr?'Dernier sur la table':'Last on the table')}</h3><p>{id==='stopgo'?(fr?'Avance au vert. Lâche avant le rouge.':'Move on green. Release before red.'):(fr?'Vise, propulse-toi, éjecte les robots.':'Aim, dash, knock the robots off.')}</p><AppLink href={`/?tab=training&game=${id}`} onNavigate={()=>play(id)} aria-label={id==='stopgo'?(fr?'Jouer à la course 3D':'Play the 3D race'):(fr?'Jouer à la table 3D':'Play the 3D table')}>{fr?'Jouer en solo':'Play solo'}<ArrowRight size={18}/></AppLink></div>
            </article>)}</div>
        </details>
        <details className={styles.friendsHub}><summary><Users size={20}/>{fr?'Ou jouer en équipes : Braquage 2v2':'Or play in teams: Snack Heist 2v2'}</summary><p>{fr?'Deux équipes s’affrontent au Braquage du Goûter.':'Two teams face off in Snack Heist.'}</p><AppLink className={styles.groupButton} href="/?tab=team" onNavigate={teams}>{fr?'Créer un salon à quatre':'Create a four-player room'}<ArrowRight size={18}/></AppLink>
            <form className={styles.joinForm} onSubmit={e=>{e.preventDefault();join();}}><label htmlFor="home-room-code">{fr?'Rejoindre avec un code':'Join with a code'}</label><div><input id="home-room-code" placeholder="A1B2C3" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={6} value={roomCode} onChange={e=>setRoomCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g,''))}/><button type="submit" disabled={roomCode.length!==6}>{fr?'Rejoindre':'Join'}<ArrowRight size={18}/></button></div></form>
        </details>

        <nav className={styles.footer} aria-label={fr?'Tes résultats':'Your results'}><AppLink href="/?tab=tournament" onNavigate={()=>onEnter('tournament')}><Trophy size={18}/>{fr?'Tournois en duel':'Duel tournaments'}</AppLink><AppLink href="/?tab=leaderboard" onNavigate={()=>onEnter('leaderboard')}><Trophy size={18}/>{fr?'Classement':'Leaderboard'}</AppLink><AppLink href="/?tab=stats" onNavigate={()=>onEnter('stats')}><History size={18}/>{fr?'Historique':'History'}</AppLink></nav>
        </details>
    </section>;
}
