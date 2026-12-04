import {LoaderCircle,Gamepad2,WifiOff} from 'lucide-react';
import type {ReactNode} from 'react';
import styles from './ExperienceState.module.css';
export function ExperienceState({kind,title,description,action}:{kind:'loading'|'empty'|'error';title:string;description?:string;action?:ReactNode}){
 const Icon=kind==='loading'?LoaderCircle:kind==='error'?WifiOff:Gamepad2;
 return <div className={styles.state} data-kind={kind} role={kind==='error'?'alert':kind==='loading'?'status':undefined} aria-live={kind==='loading'?'polite':undefined}>
  <Icon aria-hidden="true" size={28}/><strong>{title}</strong>{description&&<p>{description}</p>}{action&&<div>{action}</div>}
 </div>;
}
