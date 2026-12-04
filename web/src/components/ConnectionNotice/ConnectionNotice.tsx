import {useEffect,useState} from 'react';
import {useGameStore} from '../../hooks/useGameStore';
import styles from './ConnectionNotice.module.css';
export function ConnectionNotice(){
 const online=useGameStore(s=>s.apiOnline),fr=useGameStore(s=>s.language==='fr'),[visible,setVisible]=useState(false);
 useEffect(()=>{
  if(online){setVisible(false);return;}
  let stopped=false,retry=0;
  const reveal=window.setTimeout(()=>setVisible(true),2500);
  async function connect(){if(!document.hidden){await useGameStore.getState().bootstrap();}if(!stopped&&!useGameStore.getState().apiOnline)retry=window.setTimeout(connect,8000);}
  retry=window.setTimeout(connect,8000);
  return()=>{stopped=true;clearTimeout(reveal);clearTimeout(retry);};
 },[online]);
 if(!visible||online)return null;
 return <aside className={styles.notice} role="status"><strong>{fr?'Connexion au serveur…':'Connecting to the server…'}</strong><p>{fr?'Le serveur gratuit peut mettre environ une minute à se réveiller. La connexion sera réessayée automatiquement. Le combat solo reste disponible.':'The free server may take about a minute to wake. We will retry automatically. Solo combat remains available.'}</p><button onClick={()=>void useGameStore.getState().bootstrap()}>{fr?'Réessayer la connexion':'Retry connection'}</button></aside>;
}
