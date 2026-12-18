const test=require('node:test'),assert=require('node:assert/strict');
const {challengePreview,renderSharePreview}=require('../http/sharePreview');
function fixture(){return {users:[{id:'host',playerName:'Ami <img src=x onerror=alert(1)> & toi'}],linkChallenges:[{id:'published',gameId:'decoupe',hostId:'host',expiresAt:2000,targets:['PRIVATE_TARGET'],attempts:{host:{phase:'done',scores:{host:987654}}}}]};}
test('only completed, unexpired score challenges get a personalized public preview',()=>{
 const db=fixture();assert.equal(challengePreview(db,'new','https://example.com','fr',1000),null);
 const preview=challengePreview(db,'published','https://example.com','fr',1000);assert.match(preview.title,/Chef Couic/);assert.equal(preview.image,'https://example.com/brand/challenges/decoupe.png');assert.match(preview.url,/game=decoupe&lang=fr/);
 assert.ok(!JSON.stringify(preview).includes('PRIVATE_TARGET'));assert.ok(!JSON.stringify(preview).includes('987654'));
 assert.equal(challengePreview(db,'published','https://example.com','fr',2000),null);db.linkChallenges[0].attempts.host.phase='playing';assert.equal(challengePreview(db,'published','https://example.com','fr',1000),null);
});
test('metadata escapes player text, replaces generic tags once and supports English',()=>{
 const preview=challengePreview(fixture(),'published','https://example.com','en',1000);
 const html=renderSharePreview('<html><head><title>SLAP$TAX</title><meta property="og:title" content="Generic" /><meta property="og:image" content="old.png" /></head></html>',preview);
 assert.match(html,/challenges you at Chef Snip/);assert.match(html,/&lt;img/);assert.ok(!html.includes('<img src=x'));assert.equal((html.match(/property="og:title"/g)||[]).length,1);assert.equal((html.match(/property="og:image"/g)||[]).length,1);
 assert.match(html,/https:\/\/example.com\/\?tab=training&amp;link=published/);
});
test('public challenge page renders social tags without creating a session and HEAD stays empty',async()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const {createServer}=require('../server'),{createFileStore}=require('../infrastructure/store');
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'slaptax-share-'));fs.writeFileSync(path.join(directory,'index.html'),'<html><head><title>SLAP$TAX</title></head><body>Game</body></html>');
 const store=createFileStore(path.join(directory,'db.json')),db=store.read(),host=db.users[0];host.playerName='PreviewHost';db.linkChallenges=[{id:'preview-id',gameId:'chroma',hostId:host.id,expiresAt:Date.now()+60000,targets:['SECRET'],attempts:{[host.id]:{phase:'done',scores:{[host.id]:999888}}}}];store.write(db);
 const server=createServer({store,webDistPath:directory,publicSiteUrl:'https://example.com'});await server.ready;await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{const base=`http://127.0.0.1:${server.address().port}`,response=await fetch(base+'/?tab=training&link=preview-id');assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');const html=await response.text();assert.match(html,/PreviewHost te défie sur CHROMA/);assert.match(html,/brand\/challenges\/chroma.png/);assert.ok(!html.includes('SECRET'));assert.ok(!html.includes('999888'));assert.deepEqual(store.read().clientSessions,{});assert.equal(store.read().users.length,1);
 const head=await fetch(base+'/?link=preview-id',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
 }finally{await new Promise(resolve=>server.close(resolve));await store.close();fs.rmSync(directory,{recursive:true,force:true});}
});

test('instant game previews preserve only valid versioned scenarios and declared scores',()=>{
 const {instantPreview}=require('../http/sharePreview');
 for(const game of ['spot','track','flash']){
  const preview=instantPreview('/'+game,new URLSearchParams('seed=0&score=4200&v=1&token=private'),'https://example.com');
  assert.match(preview.title,/Un ami annonce 4200/);assert.match(preview.url,/seed=0/);assert.ok(!preview.url.includes('private'));
 }
 assert.equal(instantPreview('/track',new URLSearchParams('v=99'),'https://example.com'),null);
 const invalid=instantPreview('/flash',new URLSearchParams('seed=bad&score=5000'),'https://example.com');assert.ok(!invalid.title.includes('5000'));assert.equal(invalid.url,'https://example.com/flash');
 assert.equal(instantPreview('/admin',new URLSearchParams(),'https://example.com'),null);
});

test('version-two instant share previews retain their generation version',()=>{
 const {instantPreview}=require('../http/sharePreview');for(const game of ['spot','track','flash']){const preview=instantPreview('/'+game,new URLSearchParams('seed=42&v=2&score=4200'),'https://example.com');assert.ok(preview);assert.equal(new URL(preview.url).searchParams.get('v'),'2');}
});
