import {AppLink} from '../AppLink/AppLink';
import styles from './TopBar.module.css';
export function Brand({onHome,isFr=true}:{onHome?:()=>void;isFr?:boolean}){
 const content=<>SLAP<span className={styles.dollar}>$</span>TAX</>;
 const label=isFr?'Accueil SLAP$TAX':'SLAP$TAX home';
 return onHome?<AppLink href="/" className={styles.brand} onNavigate={onHome} aria-label={label}>{content}</AppLink>:<a href="/" className={styles.brand} aria-label={label}>{content}</a>;
}
