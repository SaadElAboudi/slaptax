import {test,expect} from '@playwright/test';

for(const language of ['fr','en'] as const)test(`friend-first home starts a score challenge without signup in ${language}`,async({page},info)=>{
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(lang=>localStorage.setItem('slaptax_lang',lang),language);
    await page.goto('/');
    const home=page.getByTestId('club-home');
    await expect(home.locator('#games article:visible')).toHaveCount(3);
    for(const id of ['table','onemore','decoupe'])await expect(home.locator(`article[data-game="${id}"]`)).toBeVisible();
    await expect(home.getByRole('link',{name:/SLAP \/ ZONE/})).not.toBeVisible();
    await page.screenshot({path:`/tmp/slaptax-social-home-${info.project.name}-${language}.png`,fullPage:true});
    await home.getByRole('button',{name:language==='fr'?'Voir les autres jeux':'Explore other games'}).click();
    await expect(home.locator('#games article:visible')).toHaveCount(6);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await home.getByRole('link',{name:language==='fr'?'Jouer puis défier un ami':'Play and challenge a friend'}).click();
    await expect(page.getByTestId('link-challenge')).toBeVisible();
    await page.getByRole('button',{name:language==='fr'?'Jouer ma manche':'Play my round'}).click();
    await expect(page).toHaveURL(/link=[a-f0-9-]{36}/);
    // Creating the link starts the host's attempt with the same click.
    await expect(page.getByText(language==='fr'?'SCORE RIVAL MASQUE':'RIVAL SCORE HIDDEN',{exact:true})).toBeVisible();
    expect(errors).toEqual([]);
});

test('completed friend challenge shows the series and starts a linked rematch',async({page},info)=>{
    await page.addInitScript(()=>localStorage.setItem('slaptax_lang','fr'));
    await page.goto('/');
    await expect(page.getByTestId('club-home')).toBeVisible();
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('slaptax_user_id'))).toBeTruthy();
    const host=await page.evaluate(()=>({userId:localStorage.getItem('slaptax_user_id')!,clientId:localStorage.getItem('slaptax_client_id')!}));
    const clientId=`social-friend-${info.project.name}-${Date.now()}`;
    const joined=await (await page.request.post('/api/session/join',{data:{playerName:'Ami du test',clientId}})).json();
    const friend={userId:joined.userId,clientId};
    async function post(path:string,user:typeof host,extra:object={}){
        const response=await page.request.post(path,{headers:{'X-SlapTax-User':user.userId,'X-SlapTax-Client':user.clientId},data:{...user,...extra}});
        expect(response.ok()).toBe(true);return response.json();
    }
    const created=await post('/api/link-challenges',host,{gameId:'onemore'});
    const id=created.challenge.id,path=`/api/link-challenges/${id}`;
    for(const user of [host,friend]){
        const started=await post(`${path}/start`,user);
        await new Promise(resolve=>setTimeout(resolve,350));
        const dropped=await post(`${path}/action`,user,{action:'drop',turn:started.party.turn});
        expect(dropped.party.runs[user.userId].level).toBe(1);
        await post(`${path}/action`,user,{action:'bank',turn:dropped.party.turn});
    }
    await page.goto(`/?tab=training&link=${id}&game=onemore`);
    const rivalry=page.getByTestId('challenge-rivalry');
    await expect(rivalry).toContainText('Ami du test');
    await expect(rivalry).toContainText('0 – 0');
    await page.screenshot({path:`/tmp/slaptax-social-result-${info.project.name}.png`,fullPage:true});
    const rematch=rivalry.getByRole('link',{name:'Prendre ma revanche'});
    await expect(rematch).toHaveAttribute('href',new RegExp(`rematch=${id}`));
    await rematch.click();
    await page.getByRole('button',{name:'Jouer ma manche'}).click();
    await expect(page.getByText('SCORE RIVAL MASQUE',{exact:true})).toBeVisible();
    const nextId=new URL(page.url()).searchParams.get('link');
    expect(nextId).not.toBe(id);
    const state=await post(`/api/link-challenges/${nextId}/state`,host);
    expect(state.challenge.round).toBe(2);
});
