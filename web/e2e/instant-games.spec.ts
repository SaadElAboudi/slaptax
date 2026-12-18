import {test,expect} from '@playwright/test';
import {trackRound,flashRound,observationMs} from '../src/gameplay/instantGames';
for(const game of ['track','flash'] as const){
 test(`${game}: five rounds, identical scenario, share and new challenge`,async({page},info)=>{
  await page.clock.install();
  await page.addInitScript(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async(data:{url:string})=>{(window as Window&{shared?:string}).shared=data.url;}});});
  await page.goto(`/${game}?seed=42&score=100`);
  await expect(page.getByText('Ton ami annonce')).toBeVisible();
  await page.getByRole('button',{name:'C’est parti'}).click();
  for(let i=0;i<5;i++){
   await expect(page.locator('.track-board button:enabled,.instant-grid button:enabled')).toHaveCount(0);
   if(i===0){await page.clock.runFor(600);await page.screenshot({path:info.outputPath(`${game}-observation.png`)});}
   await page.clock.fastForward(observationMs(game,42,i)+50);
   await expect(page.getByRole('heading',{name:game==='track'?'Où est la bille ?':'À toi de jouer !'})).toBeVisible();
   if(game==='track')await page.getByRole('button',{name:`Bille ${trackRound(42,i).target+1}`,exact:true}).click();
   else for(const cell of flashRound(42,i).sequence)await page.getByRole('button',{name:`Case ${cell+1}`,exact:true}).click();
   await expect(page.locator('.track-board button:enabled,.instant-grid button:enabled')).toHaveCount(0);
   await expect(page.getByText('Bien joué !')).toBeVisible();
   await page.getByRole('button',{name:i===4?'Voir mon score':'Manche suivante'}).click();
  }
  await expect(page.getByText(game==='track'?'5 billes retrouvées sur 5.':'5 séquences réussies sur 5.')).toBeVisible();
  await page.getByRole('button',{name:'Défier un ami'}).click();
  const shared=await page.evaluate(()=>(window as Window&{shared?:string}).shared!);const url=new URL(shared);
  expect(url.pathname).toBe(`/${game}`);expect(url.searchParams.get('seed')).toBe('42');expect(url.searchParams.get('v')).toBe('1');
  expect(Number(url.searchParams.get('score'))).toBeGreaterThan(3500);
  await page.getByRole('button',{name:'Nouveau défi'}).click();await expect(page).not.toHaveURL(/seed=42(?:&|$)/);await expect(page.getByText('Ton ami annonce')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
 });
 test(`${game}: expired answer and hidden observation count as a single failure`,async({page})=>{
  await page.clock.install();await page.goto(`/${game}?seed=42`);await page.getByRole('button',{name:'C’est parti'}).click();
  await page.clock.fastForward(observationMs(game,42,0)+50);await page.clock.fastForward(8050);
  await expect(page.getByRole('button',{name:'Manche suivante'})).toBeVisible();await expect(page.getByText('0 pts',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Manche suivante'}).click();
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new CustomEvent('slaptax:app-state',{detail:{isActive:false}}));});
  await expect(page.getByRole('button',{name:'Manche suivante'})).toBeVisible();
  await expect(page.getByText('Manche 2 / 5')).toBeVisible();
 });
}
test('FLASH rejects the first wrong input and supports a 320px phone',async({page})=>{
 await page.setViewportSize({width:320,height:680});await page.clock.install();await page.goto('/flash?seed=42');await page.getByRole('button',{name:'C’est parti'}).click();
 await page.clock.fastForward(observationMs('flash',42,0)+50);
 const wrong=(flashRound(42,0).sequence[0]+1)%9;await page.getByRole('button',{name:`Case ${wrong+1}`,exact:true}).click();
 await expect(page.getByText('Raté !')).toBeVisible();await expect(page.getByText('0 pts',{exact:true})).toBeVisible();
 const sizes=await page.locator('.instant-grid button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
test('the legacy hub opens the unified home and direct challenges stay account-free',async({page})=>{
 const calls:string[]=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))calls.push(r.url());});
 await page.goto('/play');await expect(page).toHaveURL(/\/#games$/);await expect(page.locator('#games article:visible')).toHaveCount(9);await page.getByRole('link',{name:'Jouer en solo : TRACK',exact:true}).click();await expect(page.getByRole('button',{name:'C’est parti'})).toBeVisible();
 calls.length=0;await page.goto('/track?seed=42&v=999');await expect(page.getByText('Version de défi indisponible')).toBeVisible();expect(calls).toEqual([]);
});

test('new games belong to the same home catalogue and return to it',async({page},info)=>{
 await page.goto('/');
 const background=await page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
 const brand=page.getByRole('link',{name:'Accueil SLAP$TAX',exact:true});
 const brandColor=await brand.evaluate(el=>getComputedStyle(el).color);
 for(const game of ['SPOT','TRACK','FLASH']){
  const card=page.locator(`#games article[data-game="${game.toLowerCase()}"]`);
  await expect(card).toBeVisible();await expect(card.getByRole('img')).toBeVisible();
  await card.getByRole('link',{name:`Jouer en solo : ${game}`,exact:true}).click();
  await expect(page.getByTestId('instant-challenge')).toBeVisible();
  expect(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor)).toBe(background);
  expect(await page.getByRole('link',{name:'Accueil SLAP$TAX',exact:true}).evaluate(el=>getComputedStyle(el).color)).toBe(brandColor);
  await page.screenshot({path:info.outputPath(`unified-${game.toLowerCase()}.png`),fullPage:true});
  await page.getByRole('link',{name:'← Tous les jeux',exact:true}).click();
  await expect(page.locator('#games article:visible')).toHaveCount(9);
 }
 await page.screenshot({path:info.outputPath('unified-home.png'),fullPage:true});
});
for(const game of ['spot','track','flash'] as const)test(`${game}: diverse version-two challenge completes and shares its exact rules`,async({page},info)=>{
 await page.clock.install();await page.addInitScript(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async(data:{url:string})=>{(window as Window&{shared?:string}).shared=data.url;}}));
 await page.goto(`/${game}?seed=43&v=2`);await page.getByRole('button',{name:'C’est parti'}).click();
 for(let i=0;i<5;i++){
  if(game!=='spot')await page.clock.fastForward(observationMs(game,43,i,2)+50);
  if(i===0)await page.screenshot({path:info.outputPath(`variety-${game}-v2.png`)});
  if(game==='track')await page.getByRole('button',{name:`Bille ${trackRound(43,i,2).target+1}`,exact:true}).click();
  else if(game==='flash'){await expect(page.locator('.instant-instruction')).toContainText(flashRound(43,i,2).reverse?'Ordre inverse':'Même ordre');for(const cell of flashRound(43,i,2).expected)await page.getByRole('button',{name:`Case ${cell+1}`,exact:true}).click();}
  else {const {spotRound}=await import('../src/gameplay/instantGames');await page.getByRole('button',{name:new RegExp(`^Case ${spotRound(43,i,2).target+1} :`)}).click();}
  await expect(page.getByText('Bien joué !')).toBeVisible();await page.getByRole('button',{name:i===4?'Voir mon score':'Manche suivante'}).click();
 }
 await page.getByRole('button',{name:'Défier un ami'}).click();const shared=await page.evaluate(()=>(window as Window&{shared?:string}).shared!);expect(new URL(shared).searchParams.get('v')).toBe('2');
 await page.getByRole('button',{name:'Nouveau défi'}).click();await expect(page).not.toHaveURL(/seed=43(?:&|$)/);await expect(page).toHaveURL(/v=2/);
 await page.reload();await page.getByRole('button',{name:'C’est parti'}).click();
 const recent=await page.evaluate(game=>JSON.parse(localStorage.getItem(`slaptax:recent:${game}:2`)||'[]'),game);expect(recent.length).toBe(2);expect(new Set(recent).size).toBe(2);
});
