import styles from './LeaderboardPanel.module.css';
import {ExperienceState} from '../ExperienceState/ExperienceState';
import {api} from '../../api/client';
import { useEffect, useState } from 'react';
import { useGameStore } from '../../hooks/useGameStore';

export function LeaderboardPanel() {
    const { leaderboard, apiOnline, language } = useGameStore();
    const isFr = language === 'fr';

    const [loading,setLoading]=useState(true),[error,setError]=useState(false),[revision,setRevision]=useState(0);
    useEffect(() => {
        let stopped=false;setLoading(true);setError(false);
        void api.getLeaderboard().then(data=>{if(!stopped)useGameStore.setState({leaderboard:data.leaderboard});})
            .catch(()=>{if(!stopped)setError(true);}).finally(()=>{if(!stopped)setLoading(false);});
        return()=>{stopped=true;};
    }, [revision]);
    useEffect(()=>{const retry=()=>setRevision(value=>value+1);window.addEventListener('online',retry);return()=>window.removeEventListener('online',retry);},[]);

    return (
        <section data-ui="panel" className={styles.panel}>
            <div className={styles.head}>
                <div>
                    <h2 className={styles.title}>{isFr ? 'Classement' : 'Leaderboard'}</h2>
                    <p className={styles.sub}>{isFr ? 'Les victoires d’abord, puis le taux de victoire.' : 'Sorted by wins, then win rate.'}</p>
                </div>
                <span className={`${styles.badge} ${apiOnline&&!error ? styles.ok : styles.bad}`}>{error?(isFr?'À ACTUALISER':'REFRESH NEEDED'):apiOnline ? (isFr ? 'DIRECT' : 'LIVE') : (isFr ? 'HORS LIGNE' : 'OFFLINE')}</span>
            </div>

            {loading&&<ExperienceState kind="loading" title={isFr?'Chargement du classement…':'Loading leaderboard…'}/>}
            {error&&<ExperienceState kind="error" title={isFr?'Le classement est indisponible.':'Leaderboard unavailable.'} action={<button onClick={()=>setRevision(v=>v+1)}>{isFr?'Réessayer':'Try again'}</button>}/>}
            <div className={styles.list}>
                {!loading&&!error&&leaderboard.length === 0 ? (
                    <ExperienceState kind="empty" title={isFr?'Le classement commence avec vous.':'The leaderboard starts with you.'} description={isFr?'Joue un duel en direct pour inscrire ta première victoire.':'Play a live duel to record your first win.'} action={<a href="/?tab=defy">{isFr?'Défier un ami':'Challenge a friend'}</a>}/>
                ) : (
                    leaderboard.map((row, index) => (
                        <article key={row.id} className={styles.row}>
                            <div className={styles.rank}>{index + 1}</div>
                            <div className={styles.meta}>
                                <strong>{row.playerName}</strong>
                                <span>{row.matches} {isFr?'parties jouées':'matches played'}</span>
                            </div>
                            <div className={styles.stats}>
                                <span>{row.wins} {isFr?'V':'W'} / {row.losses} {isFr?'D':'L'}</span>
                                <span>{row.winRate}%</span>
                                <span>{Number(row.wallet ?? 0).toLocaleString(isFr?'fr-FR':'en-US',{maximumFractionDigits:2})} {isFr?'jetons':'tokens'}</span>
                            </div>
                        </article>
                    ))
                )}
            </div>
        </section>
    );
}
