const test=require('node:test');
const assert=require('node:assert/strict');
const {createLinkChallenges}=require('../application/linkChallenges');
const {makeDefaultState}=require('../infrastructure/db');
const {createService}=require('../application/service');
function setup(){let db=makeDefaultState(),now=100000;const store={read:()=>structuredClone(db),write:(d)=>{db=structuredClone(d);}};
    const service=createService(store),a=service.joinSession('Host','ca').userId,b=service.joinSession('Friend','cb').userId;
    const api=createLinkChallenges(store,()=>now),host={userId:a,clientId:'ca'},friend={userId:b,clientId:'cb'};
    return {store,api,host,friend,advance:(n)=>{now+=n;},restart:()=>createLinkChallenges(store,()=>now)};}
function finish(f,id,user){let data=f.api.playLinkChallenge(id,'start',user);
    for(let i=0;i<3;i++){
        f.advance(2000);data=f.api.playLinkChallenge(id,'state',user);
        const target=data.party.drawing.target;
        if(data.challenge.gameId==='trace'){f.advance(2000);data=f.api.playLinkChallenge(id,'state',user);}
        data=f.api.playLinkChallenge(id,'action',{...user,action:'lock',turn:data.party.turn,points:target.path||(target.axis==='diagonal'?[[0,0],[1,1]]:[[.5,0],[.5,1]]),side:1});
        assert.equal(data.ok,true);f.advance(2800);data=f.api.playLinkChallenge(id,'state',user);
    }return data;}
for(const gameId of ['trace','decoupe'])test(`${gameId} link scores are server-owned, persisted, private until completion, and wallet-neutral`,()=>{
    const f=setup(),before=f.store.read().users.map(u=>u.wallet);
    const {challenge}=f.api.createLinkChallenge({...f.host,gameId});
    assert.equal(f.api.playLinkChallenge(challenge.id,'start',f.friend).code,409);
    const host=finish(f,challenge.id,f.host);assert.equal(host.party.phase,'done');assert.equal(host.result.isHost,true);
    const publicInfo=f.api.getLinkChallenge(challenge.id);assert.equal(publicInfo.challenge.published,true);
    assert.equal(JSON.stringify(publicInfo).includes('Score'),false);assert.equal(JSON.stringify(publicInfo).includes('targets'),false);
    const friend=f.api.playLinkChallenge(challenge.id,'start',f.friend);assert.equal(friend.result,undefined);
    assert.equal(friend.party.drawing.target,undefined);assert.deepEqual(friend.party.drawing.history,[]);
    const end=finish(f,challenge.id,f.friend);assert.equal(end.result.hostScore,host.result.ownScore);
    assert.deepEqual(end.result.hostHistory.map(e=>e.target),end.result.ownHistory.map(e=>e.target));
    assert.deepEqual(f.restart().playLinkChallenge(challenge.id,'start',f.friend).result,end.result);
    assert.deepEqual(f.store.read().users.map(u=>u.wallet),before);
});
test('link sessions reject impersonation, unsupported games, duplicates, stale input, and expired invitations',()=>{
    const f=setup();assert.equal(f.api.createLinkChallenge({...f.host,clientId:'cb',gameId:'trace'}).code,403);
    assert.equal(f.api.createLinkChallenge({...f.host,gameId:'bounce'}).code,400);
    const {challenge}=f.api.createLinkChallenge({...f.host,gameId:'trace'});
    const first=f.api.playLinkChallenge(challenge.id,'start',f.host);f.advance(1000);
    const second=f.api.playLinkChallenge(challenge.id,'start',f.host);assert.ok(second.party.remaining<first.party.remaining);
    f.advance(4000);const draw=f.api.playLinkChallenge(challenge.id,'state',f.host);
    assert.equal(f.api.playLinkChallenge(challenge.id,'action',{...f.host,turn:draw.party.turn-1,action:'lock',points:[[0,0],[1,1]],score:99999}).code,409);
    f.advance(7*86400000);assert.equal(f.api.getLinkChallenge(challenge.id).code,410);
    assert.equal(f.api.playLinkChallenge(challenge.id,'start',f.host).code,410);
});
test('an unattended link attempt expires on original deadlines even after a process restart',()=>{
    const f=setup(),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'trace'});
    f.api.playLinkChallenge(challenge.id,'start',f.host);f.advance(60000);
    const result=f.restart().playLinkChallenge(challenge.id,'state',f.host);
    assert.equal(result.party.phase,'done');assert.equal(result.result.ownScore,0);
    assert.equal(result.result.ownHistory.length,3);
});
test('challenge creation is bounded per session',()=>{
    const f=setup();for(let i=0;i<20;i++)assert.equal(f.api.createLinkChallenge({...f.host,gameId:'trace'}).ok,true);
    assert.equal(f.api.createLinkChallenge({...f.host,gameId:'trace'}).code,429);
});

function finishChroma(f,id,user) {
    let data=f.api.playLinkChallenge(id,'start',user);
    for(let i=0;i<3;i++) {
        assert.equal(data.party.color,undefined);
        f.advance(3000);data=f.api.playLinkChallenge(id,'state',user);
        const rgb=data.party.color;assert.equal(rgb.length,3);
        assert.equal(data.result,undefined);
        f.advance(2000);data=f.api.playLinkChallenge(id,'state',user);
        assert.equal(data.party.color,undefined);
        assert.equal(f.api.playLinkChallenge(id,'action',{...user,action:'lock',turn:data.party.turn,rgb:[300,0,0]}).code,409);
        data=f.api.playLinkChallenge(id,'action',{...user,action:'lock',turn:data.party.turn,rgb});
        assert.equal(data.ok,true);
        f.advance(3500);data=f.api.playLinkChallenge(id,'state',user);
    }
    return data;
}
test('CHROMA link uses identical private targets, server scoring and persistent single entries',()=>{
    const f=setup(),before=f.store.read().users.map(u=>u.wallet);
    const {challenge}=f.api.createLinkChallenge({...f.host,gameId:'chroma'});
    const host=finishChroma(f,challenge.id,f.host);
    assert.equal(host.result.ownScore,0);
    assert.equal(host.result.ownColors.length,3);
    const metadata=f.api.getLinkChallenge(challenge.id);
    assert.equal(metadata.challenge.published,true);
    assert.equal(JSON.stringify(metadata).includes('color'),false);
    const guest=finishChroma(f,challenge.id,f.friend);
    assert.equal(guest.result.ownScore,0);
    assert.deepEqual(guest.result.ownColors.map(r=>r.color),host.result.ownColors.map(r=>r.color));
    assert.deepEqual(f.restart().playLinkChallenge(challenge.id,'start',f.friend).result,guest.result);
    assert.deepEqual(f.store.read().users.map(u=>u.wallet),before);
});
test('CHROMA server restart and late visitor catch up abandoned attempts without extending deadlines',()=>{
    const f=setup(),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'chroma'});
    f.api.playLinkChallenge(challenge.id,'start',f.host);
    f.advance(100000);f.api=f.restart();
    const guest=f.api.playLinkChallenge(challenge.id,'start',f.friend);
    assert.equal(guest.party.phase,'prepare');assert.equal(guest.result,undefined);
    const host=f.api.playLinkChallenge(challenge.id,'start',f.host);
    assert.equal(host.party.phase,'done');assert.equal(host.result.ownColors.length,3);
    f.advance(1000);
    assert.equal(f.api.playLinkChallenge(challenge.id,'start',f.friend).party.remaining,2000);
});

test('CHROMA draft survives reconnect, stale actions fail and timeout scores the last server draft',()=>{
    const f=setup(),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'chroma'});
    f.api.playLinkChallenge(challenge.id,'start',f.host);f.advance(3000);
    const target=f.api.playLinkChallenge(challenge.id,'state',f.host).party.color;
    f.advance(2000);
    const mix=f.api.playLinkChallenge(challenge.id,'state',f.host),rgb=[10,20,30];
    assert.equal(f.api.playLinkChallenge(challenge.id,'action',{...f.host,turn:mix.party.turn-1,action:'color',rgb}).code,409);
    assert.equal(f.api.playLinkChallenge(challenge.id,'action',{...f.host,turn:mix.party.turn,action:'color',rgb}).ok,true);
    f.advance(1000);f.api=f.restart();
    const resumed=f.api.playLinkChallenge(challenge.id,'start',f.host);
    assert.deepEqual(resumed.party.draft,rgb);assert.equal(resumed.party.remaining,9000);
    f.advance(9000);
    const reveal=f.api.playLinkChallenge(challenge.id,'state',f.host);
    assert.equal(reveal.party.scores[f.host.userId],-Math.round(Math.hypot(...target.map((c,i)=>c-rgb[i]))*1000));
    assert.equal(f.api.playLinkChallenge(challenge.id,'action',{...f.host,turn:mix.party.turn,action:'lock',rgb:target}).code,409);
});

test('My challenges is private, hides scores before completion, and ranks ties without exposing targets',()=>{
    const f=setup(),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'chroma'});
    assert.equal(f.api.listLinkChallenges({...f.host,clientId:'cb'}).code,403);
    assert.deepEqual(f.api.listLinkChallenges(f.friend).challenges,[]);
    finishChroma(f,challenge.id,f.host);
    f.api.playLinkChallenge(challenge.id,'start',f.friend);
    const pending=f.api.listLinkChallenges(f.friend);
    assert.deepEqual(pending.challenges[0].standings,[]);
    assert.deepEqual(pending.history,[]);
    finishChroma(f,challenge.id,f.friend);
    const host=f.api.listLinkChallenges(f.host);
    assert.equal(host.challenges[0].finishedCount,2);
    assert.deepEqual(host.challenges[0].standings.map(p=>p.rank),[1,1]);
    assert.equal(JSON.stringify(host.challenges).includes('targets'),false);
    assert.equal(JSON.stringify(host.challenges).includes('color'),false);
    assert.equal(host.history.length,2);
    assert.equal(host.history.find(h=>h.opponentName==='Friend').outcome,'draw');
    assert.equal(f.api.listLinkChallenges(f.friend).history.length,1);
});

test('link history backfills existing results idempotently, survives invitation cleanup and leaves ranked stats untouched',()=>{
    const f=setup(),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'trace'});
    finish(f,challenge.id,f.host);finish(f,challenge.id,f.friend);
    const db=f.store.read();for(const user of db.users)delete user.linkHistory;f.store.write(db);
    const service=createService(f.store);
    const first=service.getHistory(f.host.userId,f.host.clientId);
    assert.equal(first.history.length,0);assert.equal(first.linkHistory.length,2);
    assert.deepEqual(service.getHistory(f.host.userId,f.host.clientId),first);
    assert.deepEqual(service.getHistory(f.host.userId,'wrong').linkHistory,[]);
    f.advance(8*86400000);f.api.createLinkChallenge({...f.host,gameId:'chroma'});
    assert.equal(f.store.read().linkChallenges.some(c=>c.id===challenge.id),false);
    assert.deepEqual(f.restart().listLinkChallenges(f.host).history,first.linkHistory);
    assert.deepEqual(f.store.read().users.find(u=>u.id===f.host.userId).history,[]);
});

test('renaming an anonymous player preserves wallet, histories and challenge ownership',()=>{
    const f=setup(),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'trace'});
    finish(f,challenge.id,f.host);finish(f,challenge.id,f.friend);
    const db=f.store.read(),user=db.users.find(u=>u.id===f.host.userId);
    user.wallet=17.25;user.history=[{id:'past-match',type:'DUEL',result:'WIN',net:2}];f.store.write(db);
    const history=f.api.listLinkChallenges(f.host).history;
    const result=createService(f.store).joinSession('New nickname',f.host.clientId);
    assert.equal(result.userId,f.host.userId);assert.equal(result.user.wallet,17.25);
    assert.deepEqual(result.user.history,user.history);
    assert.deepEqual(f.api.listLinkChallenges(f.host).history,history);
    assert.equal(f.api.listLinkChallenges(f.host).challenges[0].hostName,'New nickname');
    assert.equal(f.store.read().users.length,db.users.length);
});
test('tower challenges calculate server scores, hide the rival, persist the tower and keep wallets unchanged',()=>{
 const f=setup(),before=f.store.read().users.map(u=>u.wallet),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'onemore'});
 assert.equal(f.api.playLinkChallenge(challenge.id,'start',f.friend).code,409);
 let host=f.api.playLinkChallenge(challenge.id,'start',f.host);const sharedSpeed=host.party.runs[f.host.userId].motion.speed;assert.equal(host.party.phase,'stack');assert.equal(host.result,undefined);
 // First moving block reaches the starting layer at this server timestamp.
 f.advance(344);host=f.api.playLinkChallenge(challenge.id,'action',{...f.host,action:'drop',turn:host.party.turn,score:999999});assert.equal(host.party.runs[f.host.userId].level,1);
 host=f.api.playLinkChallenge(challenge.id,'action',{...f.host,action:'bank',turn:host.party.turn});assert.equal(host.result.ownScore,1);assert.equal(host.result.ownRun.bank,1);assert.equal(f.api.getLinkChallenge(challenge.id).challenge.published,true);
 const guest=f.api.playLinkChallenge(challenge.id,'start',f.friend);assert.equal(guest.party.runs[f.friend.userId].motion.speed,sharedSpeed);assert.equal(guest.result,undefined);assert.equal(JSON.stringify(guest).includes('hostRun'),false);
 f.advance(31000);const end=f.restart().playLinkChallenge(challenge.id,'state',f.friend);assert.equal(end.party.phase,'done');assert.equal(end.result.ownScore,0);assert.equal(end.result.hostScore,1);assert.equal(end.result.hostRun.layers.length,2);assert.deepEqual(f.store.read().users.map(u=>u.wallet),before);
 assert.equal(f.api.playLinkChallenge(challenge.id,'action',{...f.friend,action:'bank',turn:1,score:999}).code,409);
 const list=f.api.listLinkChallenges(f.host);assert.equal(list.challenges[0].standings[0].score,1);assert.ok(list.history.every(h=>h.completedAt<=131344));
});
test('tower shared challenge preserves automatic protection and score without manual repairs',()=>{
 const f=setup(),before=f.store.read().users.map(u=>u.wallet),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'onemore'});let data=f.api.playLinkChallenge(challenge.id,'start',f.host);
 const run=()=>data.party.runs[f.host.userId],action=a=>{data=f.api.playLinkChallenge(challenge.id,'action',{...f.host,action:a,turn:data.party.turn});assert.equal(data.ok,true);};
 for(let i=0;i<3;i++){f.advance(500/(.65+run().level*.07));action('drop');}
 assert.equal(run().buoy,true);const base=run().layers.at(-1);f.advance((base.x+.08)/(1-base.width)/(.65+run().level*.07)*1000);action('drop');assert.equal(run().level,4);const width=run().layers.at(-1).width;const denied=f.api.playLinkChallenge(challenge.id,'action',{...f.host,action:'repair',turn:data.party.turn});assert.ok(denied.code>=400);assert.equal(run().layers.at(-1).width,width);assert.equal(run().repairs,0);assert.equal(run().buoy,true);action('bank');assert.equal(data.result.ownScore,4);assert.equal(data.result.ownRun.repairs,0);
 const restored=f.restart().playLinkChallenge(challenge.id,'state',f.host);assert.equal(restored.result.ownRun.repairs,0);assert.deepEqual(f.store.read().users.map(u=>u.wallet),before);
});

test('friend rematches preserve series scores, reject premature and foreign entries, and survive restart',()=>{
    const f=setup(),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'decoupe'});
    finish(f,challenge.id,f.host);
    assert.equal(f.api.createLinkChallenge({...f.host,gameId:'decoupe',rematchOf:challenge.id}).code,409);
    const first=finish(f,challenge.id,f.friend);
    assert.equal(first.rivalry.completedRounds,1);
    assert.equal(first.rivalry.canRematch,true);
    const body={...f.friend,gameId:'decoupe',rematchOf:challenge.id,rivalId:f.host.userId};
    const next=f.api.createLinkChallenge(body);
    assert.equal(next.challenge.round,2);
    assert.equal(f.api.createLinkChallenge(body).challenge.id,next.challenge.id);
    assert.equal(f.api.createLinkChallenge({...body,rivalId:'stranger'}).code,403);
    assert.equal(f.api.createLinkChallenge({...body,gameId:'chroma'}).code,400);
    const third=createService(f.store).joinSession('Stranger','cc');
    assert.equal(f.api.playLinkChallenge(next.challenge.id,'start',{userId:third.userId,clientId:'cc'}).code,403);
    finish(f,next.challenge.id,f.friend);finish(f,next.challenge.id,f.host);
    const end=f.restart().playLinkChallenge(next.challenge.id,'state',f.friend);
    assert.equal(end.rivalry.completedRounds,2);
    assert.equal(end.rivalry.ownWins+end.rivalry.rivalWins+end.rivalry.draws,2);
    const repeated=f.restart().playLinkChallenge(next.challenge.id,'state',f.friend);
    assert.deepEqual(repeated.rivalry,end.rivalry);
    const listed=f.api.listLinkChallenges(f.friend).challenges.find(c=>c.id===next.challenge.id);
    assert.deepEqual(listed.rivalry,end.rivalry);
});

test('social funnel distinguishes host attempts, invited players, copy actions and rematches',()=>{
    const f=setup(),service=createService(f.store),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'decoupe'});
    finish(f,challenge.id,f.host);finish(f,challenge.id,f.friend);
    service.trackProductEvent('share_link_copied',f.host.userId,{challengeId:challenge.id});
    service.trackProductEvent('share_link_copied',f.host.userId,{challengeId:challenge.id});
    service.trackProductEvent('share_opened',f.host.userId,{challengeId:challenge.id});
    f.api.createLinkChallenge({...f.friend,gameId:'decoupe',rematchOf:challenge.id});
    assert.deepEqual(service.getAnalyticsKpi().kpi.socialChallenges,{
        created:1,rematchesCreated:1,hostStarted:1,hostCompleted:1,guestStarted:1,guestCompleted:1,linksCopied:1,shareActions:1,
    });
});

test('legacy tower links keep the original speed after a server restart',()=>{
 const f=setup(),{challenge}=f.api.createLinkChallenge({...f.host,gameId:'onemore'}),db=f.store.read();delete db.linkChallenges.find(c=>c.id===challenge.id).stackSpeed;f.store.write(db);
 const restarted=f.restart(),host=restarted.playLinkChallenge(challenge.id,'start',f.host);assert.equal(host.party.runs[f.host.userId].motion.speed,.65);f.advance(31000);restarted.playLinkChallenge(challenge.id,'state',f.host);const friend=f.restart().playLinkChallenge(challenge.id,'start',f.friend);assert.equal(friend.party.runs[f.friend.userId].motion.speed,.65);
});
