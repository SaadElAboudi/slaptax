import {test,expect} from '@playwright/test';
test('new visitors get French, one primary entry, a free friend challenge and real navigation links',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await expect(page.getByRole('heading',{level:1,name:'Tu peux faire mieux ?'})).toBeVisible();
 const start=page.getByRole('link',{name:'Jouer puis défier un ami',exact:true});await expect(start).toHaveAttribute('href','/?tab=training&link=new&game=decoupe');await expect(start).toBeInViewport();
 await expect(page.getByText('Sans inscription · Sans mise · Un lien à partager après ta partie',{exact:true})).toBeVisible();
 expect(await page.locator('[data-testid=club-home]').evaluate(el=>el.firstElementChild?.tagName)).toBe('HEADER');
 const more=page.locator('details').filter({has:page.locator('summary').filter({hasText:'Autres modes et résultats'})}).first();await expect(more).not.toHaveAttribute('open');
 const cards=page.locator('#games article:visible');await expect(cards).toHaveCount(3);
 for(const card of await cards.all()){await expect(card.getByRole('link').first()).toHaveAttribute('href',/tab=training&game=/);await expect(card.getByRole('img',{name:/aperçu animé/})).toBeVisible();await expect(card).toContainText(/s (maximum|·)|≈/);}
 await expect(page.getByText('Des jetons pour les duels, jamais de l’argent.')).toBeVisible();
 await page.screenshot({path:'/private/tmp/slaptax-home-mobile.png',animations:'disabled'});
 await page.screenshot({path:info.outputPath('home-feedback-mobile.png'),fullPage:true,animations:'disabled'});
 await start.click();await expect(page.getByRole('button',{name:'Jouer ma manche',exact:true})).toBeVisible();
});
test('preview animations honor reduced motion and keyboard navigation preserves hrefs',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 const preview=page.locator('#games [data-game=onemore] svg').first();await expect(preview).toBeVisible();
 const names=await preview.locator('*').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).animationName));expect(names.every(name=>name==='none')).toBe(true);
 const score=page.getByRole('navigation',{name:'Navigation principale'}).getByRole('link',{name:'Défis de score',exact:true});await expect(score).toHaveAttribute('href','/?tab=challenges');await score.focus();await page.keyboard.press('Enter');
 await expect(page.getByTestId('my-challenges')).toBeVisible();expect(new URL(page.url()).searchParams.get('tab')).toBe('challenges');
});
test('initial HTML already contains an accessible waiting screen without the JavaScript bundle',async({request})=>{
 const html=await(await request.get('/')).text();expect(html).toContain('Préparation du jeu…');expect(html).toContain('role="status"');expect(html).toContain('window.location.reload()');expect(html).toContain('noscript');
});
test('English invitations carry their language into the app while saved preferences win',async({page})=>{
 await page.goto('/?tab=team&room=ABC123&lang=en');
 await expect(page.getByRole('link',{name:'Open this invitation in the app'})).toHaveAttribute('href','slaptax://play/?tab=team&room=ABC123&lang=en');
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await page.evaluate(()=>localStorage.setItem('slaptax_lang','fr'));await page.goto('/?lang=en');
 await expect(page.getByRole('heading',{level:1,name:'Tu peux faire mieux ?'})).toBeVisible();await expect(page.locator('html')).toHaveAttribute('lang','fr');
});
