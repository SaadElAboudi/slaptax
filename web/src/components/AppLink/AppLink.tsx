import type {AnchorHTMLAttributes,MouseEvent} from 'react';
/** Keep native link behavior for sharing, modifier keys and new tabs. */
export function AppLink({onNavigate,onClick,...props}:AnchorHTMLAttributes<HTMLAnchorElement>&{onNavigate?:()=>void}){
 function click(event:MouseEvent<HTMLAnchorElement>){onClick?.(event);if(!onNavigate||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||props.target==='_blank')return;event.preventDefault();onNavigate();}
 return <a {...props} onClick={click}/>;
}
