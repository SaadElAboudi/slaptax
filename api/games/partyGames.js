const {beginSurvival,actSurvival,tickSurvival,publicSurvival,pauseSurvival}=require('./survivalGames');
const SIMPLE_PLAY=require('../../shared/simple-play.json');
const TOWER=require('../../shared/party-refinement.json').tower;
const {beginSnack,actSnack,tickSnack,publicSnack,pauseSnack}=require('./snack');
const {beginAbsurd,actAbsurd,tickAbsurd,publicAbsurd,pauseAbsurd}=require('./absurd');
const {beginCarnival,actCarnival,tickCarnival,publicCarnival,pauseCarnival}=require('./carnival');
const {beginToilet,actToilet,tickToilet,publicToilet,pauseToilet}=require('./toilet');
const {beginTable,actTable,tickTable,publicTable,pauseTable}=require('./table');
const { randomInt } = require('node:crypto');
const {prepareRicochet,actRicochet,tickRicochet,publicRicochet} = require('./ricochet');
const {beginContrepied,prepareContrepied,actContrepied,tickContrepied,publicContrepied} = require('./contrepied');
const {prepareDrawing,actDrawing,tickDrawing,publicDrawing} = require('./drawing');
const {beginGarde,prepareGarde,actGarde,tickGarde,publicGarde} = require('./garde');
const {prepareMat,actMat,tickMat,publicMat} = require('./mat');

const PARTY_IDS = ['stopgo','fragile','chicken','snack','pigeon','lift','pie','balloon','toilet','table','falsestart', 'onesecond', 'onemore', 'chroma', 'ricochet', 'contrepied', 'trace', 'decoupe', 'garde', 'mat'];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

const defaultPartyRandom=(min,max)=>randomInt(min,max);
function createParty(id, players, random = defaultPartyRandom) {
    if (new Set(players).size!==players.length || id==='snack'&&players.length===3 || !PARTY_IDS.includes(id) || players.length < 1 || players.length > (['snack','table','stopgo','fragile'].includes(id)?4:2)) throw new Error('Invalid party');
    const variations={snack:3,table:5,pie:9}[id]||1;
    const variation=variations>1?random(0,variations):0;
    const tempo=id==='onemore'?random(0,13):0;
    return { id, players, random, variant:Number.isInteger(variation)&&variation>=0&&variation<variations?variation:0, stackSpeed:[.65,.58,.59,.60,.61,.62,.63,.64,.66,.67,.68,.69,.70][Number.isInteger(tempo)&&tempo>=0&&tempo<13?tempo:0], phase: 'ready', turn: 0, attempt: 0, deadline: 0,
        scores: Object.fromEntries(players.map((p) => [p, 0])), runs: {}, feints: {}, traps: {},
        ready: [], replay: [], lastFrame: 0, winnerId: null, summary: '', started: 0 };
}

function beginParty(g, now) {
    if(g.started&&typeof g.random==='function'){
        const count={snack:3,table:5,pie:9}[g.id];
        if(count){const rolled=g.random(0,count),next=Number.isInteger(rolled)&&rolled>=0&&rolled<count?rolled:0;g.variant=next===g.variant?(next+1)%count:next;}
        if(g.id==='onemore'){const speeds=[.65,.58,.59,.60,.61,.62,.63,.64,.66,.67,.68,.69,.70],roll=g.random(0,speeds.length),next=Number.isInteger(roll)&&roll>=0&&roll<speeds.length?roll:0;g.stackSpeed=speeds[next]===g.stackSpeed?speeds[(next+1)%speeds.length]:speeds[next];}
    }
    g.started = now;
    g.attempt = 0;
    g.replay = [];
    g.scores = Object.fromEntries(g.players.map((p) => [p, 0]));
    g.feints = Object.fromEntries(g.players.map((p) => [p, 1]));
    g.targets = [];
    if (['trace','decoupe'].includes(g.id)) g.drawing = { history: [] };
    if (g.id === 'contrepied') beginContrepied(g);
    if (g.id === 'garde') beginGarde(g);
    if(g.id === 'ricochet') {g.pucks=[];g.frames=[];}
    g.runs = Object.fromEntries(g.players.map((p) => [p, { errors: [], durations: [], layers: [{ x: .19, width: .62 }], status: 'playing', level: 0, bank: 0, perfects: 0, perfectStreak:0, buoy:false, rescues:0, repairs:0, motionAt: now }]));
    nextAttempt(g, now);
}

function nextAttempt(g, now) {
    g.turn++;
    g.attempt++;
    g.responses = {};
    g.traps = {};
    g.feedback = {};
    if(['stopgo','fragile'].includes(g.id)){beginSurvival(g,now);
    }else if(['snack','chicken'].includes(g.id)){beginSnack(g,now);
    }else if(['pigeon','lift'].includes(g.id)){beginAbsurd(g,now);
    }else if(['pie','balloon'].includes(g.id)){beginCarnival(g,now);
    } else if(g.id==='toilet'){beginToilet(g,now);
    } else if (g.id === 'table') {
        beginTable(g,now);
    } else if (g.id === 'mat') {
        prepareMat(g,now);
    } else if (g.id === 'garde') {
        prepareGarde(g,now);
    } else if (['trace','decoupe'].includes(g.id)) {
        prepareDrawing(g,now);
    } else if (g.id === 'contrepied') {
        prepareContrepied(g,now);
    } else if (g.id === 'ricochet') {
        prepareRicochet(g,now);
    } else if (g.id === 'falsestart') {
        g.phase = 'wait';
        g.goAt = now + g.random(1800, 4200);
        g.decoyAt = now + 750;
        g.deadline = g.goAt + 2000;
    } else if (g.id === 'onesecond') {
        g.targetMs = g.random(2, 11) * 1000;
        g.targets.push(g.targetMs);
        prepareClock(g, now);
    } else if (g.id === 'chroma') {
        g.color = g.colorTargets?.[g.attempt - 1] || [g.random(24, 232), g.random(24, 232), g.random(24, 232)];
        prepareChroma(g, now);
    } else {
        g.phase = 'stack';
        g.deadline = now + 30000;
    }
}

function prepareClock(g, now) {
    g.phase = 'prepare';
    g.responses = {};
    g.clockAt = now + 3000;
    g.deadline = g.clockAt;
}

function prepareChroma(g, now) {
    g.phase = 'prepare';
    g.responses = {};
    g.drafts = Object.fromEntries(g.players.map((p) => [p, [128, 128, 128]]));
    g.deadline = now + 3000;
}

function settleChroma(g, now) {
    const colors = {};
    for (const p of g.players) {
        colors[p] = [...(g.responses[p] || g.drafts[p])];
        const error = Math.round(Math.hypot(...g.color.map((c, i) => c - colors[p][i])) * 1000);
        g.runs[p].errors.push(error);
        g.scores[p] -= error;
    }
    g.feedback = { color: [...g.color], colors };
    if (g.colorTargets) (g.colorHistory ||= []).push({ attempt: g.attempt, ...g.feedback });
    endAttempt(g, now);
    g.deadline = now + 3500;
}

function endAttempt(g, now) {
    g.phase = 'reveal';
    g.deadline = now + 1800;
}

function conclude(g, summary) {
    g.summary = summary;
    const [a, b] = g.players;
    if (!b) {
        g.winnerId = a;
        g.phase = 'done';
    } else if (g.scores[a] === g.scores[b]) {
        g.phase = 'draw';
        g.ready = [];
    } else {
        g.winnerId = g.scores[a] > g.scores[b] ? a : b;
        g.phase = 'done';
    }
}

function movingBlock(g, id, now) {
    const run = g.runs[id];
    if (!run) return { x: .19, width: .62 };
    const width = run.layers.at(-1).width;
    const wave = ((Math.max(0, now - run.motionAt) / 1000) * ((g.stackSpeed??.65) + run.level * .07)) % 2;
    return { x: (wave <= 1 ? wave : 2 - wave) * (1 - width), width };
}

function actParty(g, id, action, now) {
    if(SIMPLE_PLAY[g.id]?.disabledActions?.includes(action.action))return false;
    if (!g.players.includes(id) || action.turn !== g.turn) return false;
    if (g.phase === 'draw') {
        if (action.action !== 'retry' || g.ready.includes(id)) return false;
        g.ready.push(id);
        if (g.ready.length === g.players.length) beginParty(g, now);
        return true;
    }
    if (['done', 'ready', 'reveal', 'prepare'].includes(g.phase)) return false;
    if (now >= g.deadline) { tickParty(g, now); return false; }
    if(['stopgo','fragile'].includes(g.id))return actSurvival(g,id,action,now);
    if(['snack','chicken'].includes(g.id))return actSnack(g,id,action,now);
    if(['pigeon','lift'].includes(g.id))return actAbsurd(g,id,action,now);
    if(['pie','balloon'].includes(g.id))return actCarnival(g,id,action,now);
    if(g.id==='toilet')return actToilet(g,id,action,now);
    if(g.id === 'table') return actTable(g,id,action,now);
    if(g.id === 'ricochet') return actRicochet(g,id,action,now);
    if(g.id === 'contrepied') return actContrepied(g,id,action,now);
    if(g.id === 'garde') return actGarde(g,id,action,now);
    if(g.id === 'mat') return actMat(g,id,action,now);
    if(['trace','decoupe'].includes(g.id)) return actDrawing(g,id,action,now);
    if (g.id === 'falsestart') {
        if (action.action === 'feint' && g.feints[id] && now < g.goAt - 600) {
            const rival = g.players.find((p) => p !== id);
            if (!rival) return false;
            g.feints[id] = 0;
            g.traps[rival] = now + 450;
            return true;
        }
        if (action.action !== 'hit') return false;
        const falseStart = now < g.goAt;
        const point = falseStart ? g.players.find((p) => p !== id) : id;
        if (point) g.scores[point]++;
        g.feedback = { actor: id, falseStart, reaction: falseStart ? null : now - g.goAt, trapped: falseStart && (g.traps[id] || 0) > now };
        endAttempt(g, now);
    } else if (g.id === 'onesecond') {
        if (g.responses[id] !== undefined) return false;
        if (action.action === 'stop') g.responses[id] = clamp(now - g.clockAt, 0, g.targetMs + 5000);
        else if (action.action === 'cancel') g.responses[id] = null;
        else return false;
        if (g.players.every((p) => g.responses[p] !== undefined)) settleSecond(g, now);
    } else if (g.id === 'chroma') {
        if (g.phase !== 'mix' || g.responses[id] !== undefined) return false;
        if (!['color', 'lock'].includes(action.action) || !Array.isArray(action.rgb)
            || action.rgb.length !== 3 || !action.rgb.every((v) => Number.isInteger(v) && v >= 0 && v <= 255)) return false;
        g.drafts[id] = [...action.rgb];
        if (action.action === 'lock') g.responses[id] = [...action.rgb];
        if (g.players.every((p) => g.responses[p] !== undefined)) settleChroma(g, now);
    } else {
        const run = g.runs[id];
        if (run.status !== 'playing') return false;
        if (action.action === 'bank') {
            if (!run.level) return false;
            run.status = 'banked';
            run.bank = run.level;
            g.scores[id] = run.bank;
        } else if (action.action === 'drop' && now - run.motionAt >= 180) {
            const moving = movingBlock(g, id, now);
            const base = run.layers.at(-1);
            const x = Math.max(moving.x, base.x);
            const overlap = Math.min(moving.x + moving.width, base.x + base.width) - x;
            if(overlap < TOWER.minOverlap && run.buoy){
                run.buoy=false;run.rescues++;run.perfectStreak=0;run.motionAt=now;
            } else if (overlap < TOWER.minOverlap) {
                run.status = 'crashed';
                run.bank = 0;
                g.scores[id] = 0;
            } else {
                const perfect = Math.abs(moving.x - base.x) < TOWER.perfectTolerance;
                run.layers.push(perfect ? { ...base } : { x, width: overlap });
                run.level++;
                if (perfect) run.perfects++;
                run.perfectStreak=perfect?(run.perfectStreak||0)+1:0;
                if(run.perfectStreak>=TOWER.perfectsForBuoy&&!run.rescues&&!run.repairs)run.buoy=true;
                run.motionAt = now;
                if (run.level === 20) { run.status = 'banked'; run.bank = 20; g.scores[id] = 20; }
            }
        } else return false;
        if (g.players.every((p) => g.runs[p].status !== 'playing')) conclude(g, 'stack-banked');
    }
    return true;
}

function settleSecond(g, now) {
    for (const p of g.players) {
        const duration = g.responses[p] ?? null;
        const error = duration === null ? g.targetMs + 5000 : Math.abs(duration - g.targetMs);
        g.runs[p].durations.push(duration);
        g.runs[p].errors.push(error);
        g.scores[p] -= error;
    }
    g.feedback = { durations: { ...g.responses } };
    endAttempt(g, now);
}

function tickParty(g, now) {
    if (['done', 'draw', 'ready'].includes(g.phase)) return;
    if(['stopgo','fragile'].includes(g.id)){tickSurvival(g,now);return;}
    if(['pigeon','lift'].includes(g.id)){tickAbsurd(g,now,conclude);return;}
    if(['pie','balloon'].includes(g.id)){tickCarnival(g,now,conclude);return;}
    if(g.id==='toilet'){tickToilet(g,now);return;}
    if(['snack','chicken'].includes(g.id)){tickSnack(g,now);return;}
    if(g.id === 'table') {tickTable(g,now);return;}
    if(g.id === 'ricochet') {tickRicochet(g,now,conclude,nextAttempt);return;}
    if(g.id === 'contrepied') {tickContrepied(g,now,conclude,nextAttempt);return;}
    if(g.id === 'garde') {tickGarde(g,now,conclude,nextAttempt);return;}
    if(g.id === 'mat') {tickMat(g,now,conclude);return;}
    if(['trace','decoupe'].includes(g.id)) {tickDrawing(g,now,conclude,nextAttempt);return;}
    if (g.id === 'falsestart' && g.phase === 'wait' && now >= g.goAt) g.phase = 'go';
    if (g.id === 'onesecond' && g.phase === 'prepare' && now >= g.clockAt) {
        g.phase = 'timing';
        g.deadline = g.clockAt + g.targetMs + 5000;
    }
    if (now >= g.deadline) {
        if (g.id === 'chroma' && g.phase === 'prepare') {
            g.phase = 'observe'; g.deadline = now + 2000; return;
        }
        if (g.id === 'chroma' && g.phase === 'observe') {
            g.phase = 'mix'; g.deadline = now + 10000; return;
        }
        if (g.phase === 'reveal') {
            if (['onesecond', 'chroma'].includes(g.id) && g.attempt >= 3) conclude(g, 'precision-three-attempts');
            else if (g.id === 'falsestart' && (Math.max(...Object.values(g.scores)) >= 3 || g.attempt >= 7)) conclude(g, 'reaction-first-to-three');
            else nextAttempt(g, now);
        } else if (g.id === 'chroma') settleChroma(g, now);
        else if (g.id === 'onesecond') settleSecond(g, now);
        else if (g.id === 'falsestart') { g.feedback = { timeout: true }; endAttempt(g, now); }
        else {
            for (const id of g.players) {
                const run = g.runs[id];
                if (run.status === 'playing') { run.status = 'banked'; run.bank = run.level; g.scores[id] = run.level; }
            }
            conclude(g, 'stack-clock-expired');
        }
    }
}

function publicParty(g, viewer, now) {
    const state = {
        id: g.id, phase: g.phase, turn: g.turn, attempt: g.attempt,
        // A countdown during WAIT would disclose GO (deadline minus two seconds).
        remaining: (g.id === 'falsestart' && g.phase === 'wait') || g.phase === 'timing' ? 0 : Math.max(0, g.deadline - now), scores: g.scores,
        targetMs: g.targetMs, targets: g.targets || [],
        clockSignal: g.phase === 'timing' && now - g.clockAt < 700,
        feedback: g.feedback || {}, feints: g.feints, ready: g.ready,
        signal: g.phase === 'go' ? 'go' : (g.traps[viewer] || 0) > now || (now >= g.decoyAt && now < g.decoyAt + 400) ? 'trap' : 'wait',
        answered: Object.keys(g.responses || {}),
        runs: {}, winnerId: g.winnerId, summary: g.summary,
    };
    if(['stopgo','fragile'].includes(g.id))state.survival=publicSurvival(g);
    if (g.id === 'chroma') {
        state.color = g.phase === 'observe' ? [...g.color] : undefined;
        state.draft = g.drafts?.[viewer] ? [...g.drafts[viewer]] : undefined;
    }
    if(['pigeon','lift'].includes(g.id))state.absurd=publicAbsurd(g,now);
    if(['pie','balloon'].includes(g.id))state.carnival=publicCarnival(g,now);
    if(g.id==='toilet')state.toilet=publicToilet(g,now);
    if(['snack','chicken'].includes(g.id))state.snack=publicSnack(g,now);
    if(g.id === 'table') state.table=publicTable(g,now);
    if(g.id === 'ricochet') state.board=publicRicochet(g);
    if(g.id === 'contrepied') state.contrepied=publicContrepied(g,viewer);
    if(g.id === 'garde') state.garde=publicGarde(g,viewer);
    if(g.id === 'mat') state.mat=publicMat(g,viewer);
    if(['trace','decoupe'].includes(g.id)) state.drawing=publicDrawing(g);
    for (const id of g.players) {
        const run = g.runs[id];
        if (!run) continue;
        state.runs[id] = g.id === 'onemore'
            ? { layers: run.layers, level: run.level, bank: run.bank, perfects: run.perfects, perfectStreak:run.perfectStreak,buoy:run.buoy,rescues:run.rescues,repairs:run.repairs,status: run.status, moving: movingBlock(g, id, now), motion: { ageMs: Math.max(0, now - run.motionAt), speed: (g.stackSpeed??.65) + run.level * .07 } }
            : { durations: run.durations, errors: run.errors };
    }
    return state;
}

function recordParty(g, now, force = false) {
    if ((!force && now - g.lastFrame < 100) || g.phase === 'ready') return;
    g.lastFrame = now;
    const state = publicParty(g, g.players[0], now);
    // Copy snapshots before later actions mutate scores, towers or result arrays.
    g.replay.push(JSON.parse(JSON.stringify({ at: now, state })));
    g.replay = g.replay.filter((frame) => now - frame.at <= (g.id === 'ricochet' ? 8000 : 3000)).slice(g.id === 'ricochet' ? -81 : -31);
}

function pauseParty(g, delta, now = Date.now()) {
    if(['stopgo','fragile'].includes(g.id))pauseSurvival(g,delta);
    if(['pigeon','lift'].includes(g.id))pauseAbsurd(g,delta);
    if(['pie','balloon'].includes(g.id))pauseCarnival(g,delta);
    if(g.id==='toilet')pauseToilet(g,delta);
    if(['snack','chicken'].includes(g.id))pauseSnack(g,delta);
    if(g.id==='table')pauseTable(g,delta);
    if (g.id === 'mat' && g.phase === 'solve') {
        g.turn++;g.responses={};prepareMat(g,now);return;
    }
    if (g.id === 'garde' && g.phase === 'choose') {
        g.turn++; g.responses = {}; prepareGarde(g,now); return;
    }
    if (['trace','decoupe'].includes(g.id) && ['prepare','observe','drawpath'].includes(g.phase)) {
        g.turn++; g.responses = {}; g.phase = 'prepare'; g.deadline = now + 2000; return;
    }
    if(g.id === 'ricochet' && g.shotAt) g.shotAt+=delta;
    if (g.id === 'chroma' && ['prepare', 'observe', 'mix'].includes(g.phase)) {
        g.turn++;
        prepareChroma(g, now);
        return;
    }
    // A hidden clock cannot be resumed fairly after a disconnect. Replay only
    // the unfinished attempt, with the same target and a fresh countdown.
    if (g.id === 'onesecond' && ['prepare', 'timing'].includes(g.phase)) {
        g.turn++;
        prepareClock(g, now);
        return;
    }
    for (const field of ['started', 'deadline', 'goAt', 'decoyAt']) if (g[field]) g[field] += delta;
    for (const key of Object.keys(g.traps || {})) g.traps[key] += delta;
    for (const run of Object.values(g.runs)) run.motionAt += delta;
}

function partyMoment(g) {
    return { gameId: g.id, players: g.players, scores: g.scores, targets: g.targets || [],
        runs: Object.fromEntries(g.players.map((id) => [id, { durations: g.runs[id]?.durations || [], errors: g.runs[id]?.errors || [], bank: g.runs[id]?.bank || 0, level: g.runs[id]?.level || 0 }])),
        replay: g.replay, summary: g.summary };
}

module.exports = { PARTY_IDS, createParty, beginParty, actParty, tickParty, publicParty, recordParty, pauseParty, partyMoment, movingBlock };
