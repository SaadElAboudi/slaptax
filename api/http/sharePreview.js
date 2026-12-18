const games=require('../../shared/game-selection.json');
const names=Object.fromEntries(games.map(game=>[game.id,game]));
names.trace={labelFr:'TRACE',labelEn:'TRACE'};
const supported=new Set(['trace','decoupe','chroma','onemore']);
const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function challengePreview(db,id,origin,language='fr',now=Date.now()){
 if(typeof id!=='string'||id.length>80)return null;
 const challenge=db.linkChallenges?.find(item=>item.id===id);
 if(!challenge||!supported.has(challenge.gameId)||challenge.expiresAt<=now||challenge.attempts?.[challenge.hostId]?.phase!=='done')return null;
 const host=db.users?.find(user=>user.id===challenge.hostId)?.playerName||'Un ami';
 const fr=language!=='en',game=names[challenge.gameId][fr?'labelFr':'labelEn'];
 const base=new URL(origin);if(base.protocol!=='https:'&&base.hostname!=='127.0.0.1'&&base.hostname!=='localhost')return null;
 return {title:fr?`${host} te défie sur ${game} · SLAP$TAX`:`${host} challenges you at ${game} · SLAP$TAX`,
  description:fr?'Joue la même épreuve et tente de battre son score. À toi la revanche.':'Play the same challenge and try to beat their score. Run it back.',
  image:new URL(`/brand/challenges/${challenge.gameId}${fr?'':'-en'}.png`,base).href,
  url:new URL(`/?tab=training&link=${encodeURIComponent(id)}&game=${challenge.gameId}&lang=${fr?'fr':'en'}`,base).href};
}
function instantPreview(pathname,searchParams,origin){
 const game=require('../../shared/instant-games.json').find(item=>pathname===`/${item.id}`);
 if(!game||(searchParams.has('v')&&!['1','2'].includes(searchParams.get('v'))))return null;
 const base=new URL(origin);if(base.protocol!=='https:'&&base.hostname!=='127.0.0.1'&&base.hostname!=='localhost')return null;
 const url=new URL(`/${game.id}`,base),seed=searchParams.get('seed'),score=searchParams.get('score');
 const validSeed=seed&&/^\d{1,10}$/.test(seed)&&Number(seed)<=4294967295;
 if(validSeed){url.searchParams.set('seed',seed);url.searchParams.set('v',searchParams.get('v')||'1');}
 const validScore=validSeed&&score&&/^\d{1,4}$/.test(score)&&Number(score)<=5000;
 if(validScore)url.searchParams.set('score',score);
 return {title:validScore?`Un ami annonce ${score}/5 000 sur ${game.name} · SLAP$TAX`:`${game.name} · ${game.hook} · SLAP$TAX`,description:`${game.description} Joue sans compte et défie un ami.`,image:new URL('/brand/share.png',base).href,url:url.href};
}
function renderSharePreview(html,preview){
 if(!preview)return html;
 const tag=(property,value)=>`<meta property="${property}" content="${escapeHtml(value)}" />`;
 return html.replace(/<title>[\s\S]*?<\/title>/i,()=>`<title>${escapeHtml(preview.title)}</title>`)
  .replace(/<meta\s+property="og:(?:title|description|image|image:alt|url)"\s+content="[^"]*"\s*\/?\s*>/g,'')
  .replace('</head>',()=>`${tag('og:title',preview.title)}\n${tag('og:description',preview.description)}\n${tag('og:image',preview.image)}\n${tag('og:image:alt',preview.title)}\n${tag('og:url',preview.url)}\n</head>`);
}
module.exports={challengePreview,instantPreview,renderSharePreview};
