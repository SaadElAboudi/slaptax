import {test,expect} from '@playwright/test';
import {spotRound} from '../src/gameplay/spot';
test('SPOT works without account, rejects double taps and retains the challenge',async({page})=>{
 await page.goto('/spot?seed=42&score=100');
 await page.getByRole('button',{name:'C’est parti'}).click();
 for(let i=0;i<5;i++){
  const target=spotRound(42,i).target;
  await page.getByRole('button',{name:new RegExp(`^Case ${target+1} :`)}).click();
  await expect(page.locator('.instant-grid button:enabled')).toHaveCount(0);
  await page.getByRole('button',{name:i===4?'Voir mon score':'Manche suivante'}).click();
 }
 await expect(page.getByText('5 intrus trouvés sur 5.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Défier un ami'})).toBeVisible();
 await page.getByRole('button',{name:'Rejouer les mêmes grilles'}).click();
 await expect(page).toHaveURL(/seed=42/);
 await expect(page.getByRole('button',{name:'C’est parti'})).toBeVisible();
});
