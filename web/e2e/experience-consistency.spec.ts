import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.addInitScript(()=>localStorage.setItem('slaptax_lang','fr'));});
test('launch screens stay readable at 320px with a consistent frame',async({page},info)=>{
 test.setTimeout(60000);await page.setViewportSize({width:320,height:700});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const tab of ['combat','training','defy','challenges','tournament','leaderboard','stats']){
  await page.goto('/?tab='+tab);await expect(page.getByRole('main').first()).toBeVisible();
  await expect(page.getByRole('heading').first()).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  await page.screenshot({path:info.outputPath(`launch-${tab}.png`),fullPage:true,animations:'disabled'});
 }
 for(const path of ['/privacy','support','terms']){await page.goto(path.startsWith('/')?path:'/'+path);await expect(page.getByRole('heading',{level:1})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);}
 expect(errors).toEqual([]);
});
test('settings contain keyboard focus and restore the trigger after dismissal',async({page})=>{
 await page.goto('/');const trigger=page.getByRole('button',{name:'Profil et réglages'});await trigger.click();
 const dialog=page.getByRole('dialog',{name:'Profil et réglages'});await expect(dialog).toBeVisible();
 for(let i=0;i<35;i++){await page.keyboard.press('Tab');expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true);}
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused();
 await page.getByRole('button',{name:'Ouvrir mes jetons'}).click();await expect(page.getByRole('dialog',{name:'Mes jetons'})).toBeVisible();
 await page.getByRole('button',{name:'Fermer les jetons'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('leaderboard distinguishes connection failure from an empty ranking and offers recovery',async({page})=>{
 await page.route('**/api/leaderboard',route=>route.fulfill({status:503,body:'{}'}));await page.goto('/?tab=leaderboard');
 await expect(page.getByRole('alert')).toContainText('Le classement est indisponible');
 await expect(page.getByText('Le classement commence avec vous.')).toHaveCount(0);
 await page.unroute('**/api/leaderboard');await page.getByRole('button',{name:'Réessayer',exact:true}).click();
 await expect(page.getByRole('alert')).toHaveCount(0);await expect(page.getByRole('heading',{name:'Classement',exact:true})).toBeVisible();
});
test('a nickname is confirmed only after the server saves it and can be retried',async({page})=>{
 await page.goto('/');await expect(page.getByTestId('player-wallet')).toBeEnabled();await page.getByRole('button',{name:'Profil et réglages'}).click();
 await page.route('**/api/session/join',route=>route.fulfill({status:503,body:'{}'}));
 const input=page.getByRole('textbox',{name:'Nom du joueur'});await input.fill('LaunchName');await input.press('Tab');
 await expect(page.getByRole('status')).toContainText('Pseudo non enregistré');
 expect(await page.evaluate(()=>localStorage.getItem('slaptax_player_name'))).not.toBe('LaunchName');
 await page.unroute('**/api/session/join');await input.focus();await input.press('Enter');
 await expect(page.getByRole('status')).toContainText('Pseudo enregistré.');
 expect(await page.evaluate(()=>localStorage.getItem('slaptax_player_name'))).toBe('LaunchName');
});
