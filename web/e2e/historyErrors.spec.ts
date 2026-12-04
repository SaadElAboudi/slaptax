import {test,expect} from '@playwright/test';

test('history and My challenges expose loading failures instead of a false empty state',async({page,request})=>{
    const clientId=crypto.randomUUID(),response=await request.post('/api/session/join',{data:{clientId,playerName:'History'}});
    const {userId}=await response.json();
    await page.addInitScript(({clientId,userId})=>{
        for(const [key,value] of Object.entries({client_id:clientId,user_id:userId,onboarded:'1',lang:'fr'}))localStorage.setItem(`slaptax_${key}`,value);
    },{clientId,userId});
    await page.route('**/api/history?*',route=>route.fulfill({status:503,body:'{}'}));
    await page.goto('/?tab=stats');await expect(page.getByTestId('history-panel').getByRole('alert')).toContainText('Historique indisponible');
    await expect(page.getByText('Ta première partie t’attend.')).toHaveCount(0);
    await page.unroute('**/api/history?*');await page.getByRole('button',{name:'Actualiser l’historique'}).click();
    await expect(page.getByTestId('history-panel').getByRole('alert')).toHaveCount(0);
    await expect(page.getByText('Ta première partie t’attend.')).toBeVisible();
    await page.route('**/api/link-challenges/mine?*',route=>route.fulfill({status:503,body:'{}'}));
    await page.getByRole('button',{name:'Scores à battre',exact:true}).click();
    await expect(page.getByTestId('my-challenges').getByRole('alert')).toContainText('Défis indisponibles');
    await expect(page.getByText('Le prochain score à battre sera le tien.')).toHaveCount(0);
    await page.unroute('**/api/link-challenges/mine?*');await page.getByRole('button',{name:'Actualiser les défis'}).click();
    await expect(page.getByText('Le prochain score à battre sera le tien.')).toBeVisible();
});
