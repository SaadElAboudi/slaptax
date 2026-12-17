import {paintSnack} from './Snack/paintSnack';
import {paintAbsurd} from './Absurd/paintAbsurd';
import {paintTable} from './Table/paintTable';
import {chaosRecap} from '../../gameplay/chaosRecap';
import {paintCarnival} from './Carnival/paintCarnival';
import {paintToilet} from './Toilet/paintToilet';
import { useEffect, useRef, useState } from 'react';
import { Download, ImageDown, Pause, Play, Share2 } from 'lucide-react';
import { gameLabel } from '../../gameplay/catalog';
import { paintTower, type PartyMoment, type PartyState } from '../../gameplay/party';
import styles from './MomentReplay.module.css';
import {paintRicochet} from '../../gameplay/ricochet';
import {paintDrawing} from '../../gameplay/drawing';
import {gardeLabel} from './Garde';
import { CHESS_PATHS } from '../../gameplay/chessPieces';

interface Props { moment: PartyMoment; userId: string; playerName: string; rivalName: string; isFr: boolean; challengeLink?: string }

function renderMoment(canvas: HTMLCanvasElement, moment: PartyMoment, state: PartyState | undefined, names: string[], isFr: boolean) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = 720;
    const accent = moment.gameId === 'falsestart' ? '#f4d26a' : moment.gameId === 'onesecond' ? '#9ad9fa' : '#aff2b4';
    ctx.fillStyle = '#151a17'; ctx.fillRect(0, 0, w, 900);
    ctx.fillStyle = accent; ctx.textAlign = 'left'; ctx.font = '900 30px sans-serif'; ctx.fillText('SLAP$TAX', 42, 64);
    ctx.fillStyle = '#a5b1a8'; ctx.textAlign = 'right'; ctx.font = '14px monospace'; ctx.fillText(moment.players.length===1?'SOLO':isFr ? 'FACE A FACE' : 'HEAD TO HEAD', w - 42, 58);
    ctx.textAlign = 'left'; ctx.font = 'bold 44px sans-serif'; ctx.fillStyle = '#f2f5ef'; ctx.fillText(gameLabel(moment.gameId, isFr), 42, 136);
    ctx.fillStyle = '#364a3a'; ctx.fillRect(42, 164, w - 84, 2);
    const players = moment.players;
    players.forEach((id, index) => {
        const x = players.length===1 ? 360 : index ? 520 : 200;
        ctx.textAlign = 'center'; ctx.fillStyle = '#bdc8bf'; ctx.font = 'bold 18px sans-serif';
        let name = names[index] || (index ? 'RIVAL' : 'PLAYER');
        while (ctx.measureText(name).width > 240 && name.length > 2) name = name.slice(0, -2) + '…';
        ctx.fillText(name, x, 214);
        const score = state?.scores[id] ?? moment.scores[id] ?? 0;
        ctx.font = 'bold 42px monospace'; ctx.fillStyle = index ? '#ffa49c' : accent;
        const r=state?.mat?.results?.[id];
        ctx.fillText(moment.gameId==='toilet'?`${state?.toilet?.bodies.find(p=>p.id===id)?.loot||0} ${isFr?'canards':'ducks'}`:moment.gameId==='mat' ? r?.mate?`${((r.ms||0)/1000).toFixed(2)} s`:r?(isFr?'MANQUE':'MISSED'):'--' : `${['trace','decoupe'].includes(moment.gameId) ? `${(score/30).toFixed(1)}%` : moment.gameId === 'ricochet' ? score ? ((10000-score)/10).toFixed(1) : '--' : moment.gameId === 'chroma' ? (Math.abs(score)/1000).toFixed(1) : Math.abs(score)}${moment.gameId === 'onesecond' ? ' ms' : moment.gameId === 'chroma' ? ' RGB' : ''}`, x, 274);
    });
    if(state?.snack){const surface=document.createElement('canvas');surface.width=900;surface.height=600;const c=surface.getContext('2d');if(c)paintSnack(c,state.snack,players[0],{x:450,y:300,zoom:1},isFr,state.snack.elapsed,true);ctx.drawImage(surface,30,320,660,440);
    }else if(state?.absurd){const surface=document.createElement('canvas');surface.width=600;surface.height=440;const c=surface.getContext('2d');if(c)paintAbsurd(c,state.absurd,players[0],isFr,true);ctx.drawImage(surface,60,315,600,440);
    }else if(state?.table){const surface=document.createElement('canvas');surface.width=600;surface.height=600;const c=surface.getContext('2d');if(c)paintTable(c,state.table,players[0],null,state.table.elapsed,isFr,true);ctx.drawImage(surface,160,315,400,400);
    }else if(state?.carnival){const surface=document.createElement('canvas');surface.width=600;surface.height=420;const c=surface.getContext('2d');if(c)paintCarnival(c,state.carnival,players[0],isFr);ctx.drawImage(surface,60,340,600,420);
    }else if(moment.gameId==='toilet'&&state?.toilet){const surface=document.createElement('canvas');surface.width=600;surface.height=600;const c=surface.getContext('2d');if(c)paintToilet(c,state.toilet,players[0],state.toilet.elapsed,isFr,true);ctx.drawImage(surface,160,315,400,400);
    } else if (moment.gameId === 'mat' && state?.mat) {
        const mat=state.mat,files=mat.turn==='w'?'abcdefgh':'hgfedcba',ranks=mat.turn==='w'?'87654321':'12345678';
        [...ranks].forEach((rank,row)=>[...files].forEach((file,col)=>{
            const square=file+rank,x=176+col*46,y=312+row*46;
            ctx.fillStyle=mat.solution?.slice(0,2)===square||mat.solution?.slice(2,4)===square?'#e9ce68':(row+col)%2?'#638777':'#d3dfd7';ctx.fillRect(x,y,46,46);
            const piece=mat.board.find(p=>p.square===square);if(!piece)return;
            ctx.save();ctx.translate(x+2,y+2);ctx.scale(42/48,42/48);ctx.fillStyle=piece.color==='w'?'#fffdf3':'#25292d';ctx.strokeStyle=piece.color==='w'?'#393e42':'#e1e6e3';ctx.lineWidth=1.6;ctx.lineJoin='round';ctx.lineCap='round';const path=new Path2D(CHESS_PATHS[piece.type]);ctx.fill(path);ctx.stroke(path);ctx.restore();
        }));
        ctx.textAlign='center';ctx.fillStyle='#f1d36e';ctx.font='bold 18px monospace';
        if(mat.solution)ctx.fillText(`SOLUTION ${mat.solution.slice(0,2)} > ${mat.solution.slice(2,4)}${mat.solution[4]?` = ${mat.solution[4].toUpperCase()}`:''}`,360,710);
    } else if (moment.gameId === 'garde') {
        ctx.textAlign='left';ctx.font='bold 14px sans-serif';ctx.fillStyle='#bdc8bf';
        ctx.fillText(isFr?'TOUR':'TURN',55,330);ctx.fillText(isFr?'CHOIX / PV':'PICK / HP',150,330);ctx.fillText(isFr?'CHOIX / PV':'PICK / HP',430,330);
        for(const [index,entry] of (state?.garde?.history||[]).entries()) {
            const y=368+index*36;ctx.fillStyle='#bdc8bf';ctx.font='16px monospace';ctx.fillText(String(entry.exchange),60,y);
            players.forEach((id,side)=>{ctx.fillStyle=side?'#ff91a7':'#bdf182';ctx.fillText(`${gardeLabel(entry.actions[id],isFr)}${entry.actions[id]==='attack'&&entry.chargedBefore[id]?' x2':''} / ${entry.hp[id]}`,side?430:150,y);});
        }
    } else if (['trace','decoupe'].includes(moment.gameId)) {
        for (const [index, entry] of (state?.drawing?.history || []).entries()) {
            const surface=document.createElement('canvas');surface.width=190;surface.height=190;
            const c=surface.getContext('2d');if(c)paintDrawing(c,{history:[entry]},players[0],190,'done');
            ctx.drawImage(surface,55+index*210,360);
            ctx.textAlign='center';ctx.fillStyle='#f5cc73';ctx.font='bold 15px sans-serif';
            ctx.fillText(entry.target.percent ? `${entry.target.percent}%` : `0${index+1}`,150+index*210,340);
            players.forEach((id,side)=>{
                const result=entry.results[id];ctx.fillStyle=side?'#ff91a7':'#bdf182';ctx.font='bold 19px monospace';
                ctx.fillText(result?.expired?'--':moment.gameId==='trace'?`${((result?.score||0)/10).toFixed(1)}%`:`${result?.percent??'--'}%`,150+index*210,585+side*32);
            });
        }
    } else if (moment.gameId === 'contrepied') {
        for (const [index, entry] of (state?.contrepied?.history || []).entries()) {
            const x = 63 + index * 120;
            ctx.fillStyle = '#b9eaff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`+${entry.reward}`, x + 55, 370);
            players.forEach((id, side) => {
                ctx.fillStyle = side ? '#ff929d' : '#d7f48b'; ctx.fillRect(x + 10, 392 + side * 108, 90, 90);
                ctx.fillStyle = '#17231a'; ctx.font = 'bold 42px sans-serif';
                ctx.fillText(String(entry.cards[id] || '-'), x + 55, 453 + side * 108);
                if (entry.expired.includes(id)) {
                    ctx.strokeStyle = '#17231a'; ctx.lineWidth = 2; ctx.beginPath();
                    ctx.moveTo(x + 34, 439 + side * 108); ctx.lineTo(x + 76, 439 + side * 108); ctx.stroke();
                    ctx.font = 'bold 10px sans-serif'; ctx.fillText(isFr ? 'EXPIRE' : 'EXPIRED', x + 55, 474 + side * 108);
                }
            });
            ctx.fillStyle = '#dce7dc'; ctx.font = 'bold 14px sans-serif';
            ctx.fillText(entry.winnerId === null ? '0' : entry.winnerId === players[0] ? `+${entry.reward}` : `-${entry.reward}`, x + 55, 642);
        }
    } else if (moment.gameId === 'ricochet') {
        const surface=document.createElement('canvas');surface.width=360;surface.height=360;
        const c=surface.getContext('2d');if(c)paintRicochet(c,state?.board,players[0],360,360);
        ctx.drawImage(surface,180,330);
    } else if (moment.gameId === 'onemore') {
        players.forEach((id, index) => {
            const offscreen = document.createElement('canvas'); offscreen.width = 270; offscreen.height = 350;
            const c = offscreen.getContext('2d')!;
            paintTower(c, state?.runs[id], 270, 350, index ? '#ffa49c' : accent);
            ctx.drawImage(offscreen, index ? 392 : 58, 334);
        });
    } else if (moment.gameId === 'chroma') {
        const colors = [state?.feedback.color, ...players.map((id) => state?.feedback.colors?.[id])];
        colors.forEach((rgb,i) => {
            ctx.fillStyle = rgb ? `rgb(${rgb.join(',')})` : '#383d40';
            ctx.fillRect(55+i*210,370,190,230);
            ctx.fillStyle = '#f2f5ef'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(i === 0 ? (isFr ? 'CIBLE' : 'TARGET') : `PLAYER ${i}`,150+i*210,634);
        });
    } else if (moment.gameId === 'falsestart') {
        const signal = state?.signal || 'wait';
        ctx.fillStyle = signal === 'go' ? '#aff2b4' : signal === 'trap' ? '#573037' : '#2e3830';
        ctx.fillRect(145, 358, 430, 230);
        ctx.fillStyle = signal === 'go' ? '#17231a' : '#f2f5ef'; ctx.font = '900 76px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(state?.phase === 'done' ? 'FINISH' : signal.toUpperCase(), 360, 498);
    } else {
        ctx.strokeStyle = accent; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(360, 490, 128, 0, Math.PI * 2); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = accent; ctx.font = 'bold 47px monospace'; ctx.fillText(`${((state?.targetMs || moment.targets?.[moment.targets.length - 1] || 1000) / 1000).toFixed(0)} s`, 360, 507);
        players.forEach((id, index) => {
            const durations = state?.runs[id]?.durations || [];
            ctx.font = '16px monospace'; ctx.fillStyle = '#dbe4dc';
            ctx.fillText(durations.map((v) => v === null ? '--' : `${(v / 1000).toFixed(3)}s`).join(' / '), index ? 520 : 200, 672);
        });
    }
    ctx.fillStyle = '#f2f5ef'; ctx.textAlign = 'center'; ctx.font = 'bold 32px sans-serif';
    const gap = Math.abs((moment.scores[players[0]] || 0) - (moment.scores[players[1]] || 0));
    ctx.font=chaosRecap(moment,players[0],isFr)?'bold 21px sans-serif':'bold 32px sans-serif';
    ctx.fillText(chaosRecap(moment,players[0],isFr)|| (moment.summary.includes('forfeit') ? (isFr ? 'Victoire par forfait' : 'Won by forfeit') : moment.gameId === 'onesecond' ? `${gap} ms ${isFr ? "d'ecart." : 'apart.'}` : isFr ? 'On remet ca ?' : 'Run it back?'), 360, 759,636);
    ctx.fillStyle = '#b7c5ba'; ctx.font = '17px sans-serif'; ctx.fillText(isFr ? 'La revanche vous appartient.' : 'The rematch is yours.', 360, 804);
    ctx.fillStyle = accent; ctx.fillRect(42, 850, 636, 4);
}

export function MomentReplay({ moment, userId, playerName, rivalName, isFr, challengeLink }: Props) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [frame, setFrame] = useState(Math.max(0, moment.replay.length - 1));
    const [playing, setPlaying] = useState(false);
    const [namesOn, setNamesOn] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const mounted = useRef(true);
    const recorder = useRef<MediaRecorder | null>(null);
    const exportFrame = useRef(0);
    const canVideo = typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
    const names = moment.players.map((id, index) => namesOn ? id === userId ? playerName : rivalName : `${isFr ? 'JOUEUR' : 'PLAYER'} ${index + 1}`);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; cancelAnimationFrame(exportFrame.current); if (recorder.current?.state === 'recording') recorder.current.stop(); };
    }, []);
    useEffect(() => {
        if (canvas.current && !busy) renderMoment(canvas.current, moment, moment.replay[frame]?.state, names, isFr);
    }, [moment, frame, namesOn, playerName, rivalName, busy, isFr]);
    useEffect(() => {
        if (!playing) return;
        const firstAt = moment.replay[0]?.at || 0;
        const duration = Math.max(100, (moment.replay[moment.replay.length - 1]?.at || 0) - firstAt);
        const started = performance.now();
        let animation = 0;
        const step = (now: number) => {
            const elapsed = now - started;
            const index = moment.replay.findIndex((entry) => entry.at - firstAt >= elapsed);
            setFrame(index < 0 ? moment.replay.length - 1 : index);
            if (elapsed >= duration) setPlaying(false); else animation = requestAnimationFrame(step);
        };
        animation = requestAnimationFrame(step);
        return () => cancelAnimationFrame(animation);
    }, [playing, moment]);

    function download(blob: Blob, extension: string) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `slaptax-${moment.gameId}.${extension}`; a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    async function snapshot(share: boolean) {
        if (!canvas.current) return;
        setMessage(''); setPlaying(false);
        renderMoment(canvas.current, moment, moment.replay[moment.replay.length - 1]?.state, names, isFr);
        const blob = await new Promise<Blob | null>((resolve) => canvas.current!.toBlob(resolve, 'image/png'));
        if (!blob) { setMessage(isFr ? 'Export indisponible.' : 'Export unavailable.'); return; }
        const file = new File([blob], 'slaptax-moment.png', { type: 'image/png' });
        try {
            if (share && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'SLAP$TAX',text:[chaosRecap(moment,userId,isFr)||gameLabel(moment.gameId,isFr),challengeLink].filter(Boolean).join(' · ') });
            else download(blob, 'png');
        } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) setMessage(isFr ? 'Partage indisponible.' : 'Sharing unavailable.'); }
    }
    function video() {
        if (!canvas.current || !canVideo || busy) return;
        setPlaying(false); setBusy(true); setMessage('');
        const surface = canvas.current;
        const stream = surface.captureStream(30);
        const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/mp4', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type));
        const chunks: BlobPart[] = [];
        try {
            const recording = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
            recorder.current = recording;
            recording.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
            recording.onstop = () => {
                stream.getTracks().forEach((track) => track.stop());
                if (!mounted.current) return;
                if (chunks.length) download(new Blob(chunks, { type: recording.mimeType }), recording.mimeType.includes('mp4') ? 'mp4' : 'webm');
                setBusy(false);
            };
            recording.onerror = () => { stream.getTracks().forEach((track) => track.stop()); if (mounted.current) { setBusy(false); setMessage(isFr ? 'Export video indisponible.' : 'Video export unavailable.'); } };
            recording.start();
            const start = performance.now();
            const base = moment.replay[0]?.at || 0;
            const length = Math.max(500, (moment.replay[moment.replay.length - 1]?.at || base) - base);
            const draw = (now: number) => {
                const index = moment.replay.findIndex((entry) => entry.at - base >= now - start);
                renderMoment(surface, moment, moment.replay[index < 0 ? moment.replay.length - 1 : index]?.state, names, isFr);
                if (now - start > length + 700) recording.stop(); else exportFrame.current = requestAnimationFrame(draw);
            };
            exportFrame.current = requestAnimationFrame(draw);
        } catch { stream.getTracks().forEach((track) => track.stop()); setBusy(false); setMessage(isFr ? 'Export video indisponible.' : 'Video export unavailable.'); }
    }
    return <div className={styles.replay} data-testid="moment-replay">
        <div className={styles.heading}><strong>{isFr ? 'Le moment decisif' : 'The decisive moment'}</strong><span>SLAP$TAX</span></div>
        <canvas ref={canvas} width={720} height={900} aria-label={isFr ? 'Replay du duel' : 'Duel replay'} />
        <div className={styles.timeline}><button type="button" disabled={busy || !moment.replay.length} onClick={() => { setFrame(0); setPlaying(!playing); }} title={playing ? 'Pause' : 'Replay'} aria-label={playing ? 'Pause' : 'Replay'}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
            <input type="range" min={0} max={Math.max(0, moment.replay.length - 1)} value={frame} disabled={busy} aria-label={isFr ? 'Position du replay' : 'Replay position'} onChange={(e) => { setPlaying(false); setFrame(Number(e.target.value)); }} /></div>
        <label className={styles.privacy}><input type="checkbox" checked={namesOn} disabled={busy} onChange={(e) => setNamesOn(e.target.checked)} />{isFr ? 'Inclure les pseudos' : 'Include player names'}</label>
        <div className={styles.tools}>
            <button type="button" disabled={busy} onClick={() => void snapshot(true)}><Share2 size={16} />{isFr ? 'Partager' : 'Share'}</button>
            <button type="button" disabled={busy} onClick={() => void snapshot(false)} title="PNG" aria-label={isFr ? "Telecharger l'image" : 'Download image'}><ImageDown size={18} /></button>
            <button type="button" disabled={busy || !canVideo} onClick={video} title={canVideo ? 'Video' : 'Video export unavailable'} aria-label={isFr ? 'Telecharger le replay' : 'Download replay'}><Download size={18} /></button>
        </div>
        <p role="status">{busy ? (isFr ? 'Export en cours…' : 'Exporting…') : message}</p>
    </div>;
}
