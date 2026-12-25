const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {webkit}=require('playwright-core');

const url=process.argv[2];
if(!url)throw new Error('Usage: node QA/harbor-ui.cjs http://127.0.0.1:PORT/');
const proofDir=path.resolve('QA/proofs/harbor');
fs.mkdirSync(proofDir,{recursive:true});

async function runViewport(browser,kind,viewport){
  const context=await browser.newContext({viewport,isMobile:kind==='mobile',hasTouch:kind==='mobile',deviceScaleFactor:kind==='mobile'?2:1});

  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  const errors=[],failed=[];
  page.on('pageerror',error=>errors.push({type:'pageerror',message:error.message,stack:error.stack}));
  page.on('console',message=>{if(message.type()==='error')errors.push({type:'console',message:message.text()})});
  page.on('requestfailed',request=>failed.push({url:request.url(),failure:request.failure()?.errorText||'failed'}));
  await page.route('**/api/dialogue',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({fallback:true})}));
  const shot=async name=>{await page.waitForTimeout(360);return page.screenshot({path:path.join(proofDir,`${kind}-${name}.png`),fullPage:true})};
  const act=async action=>page.evaluate(action=>window.Bay.act(action),action);
  const state=async()=>page.evaluate(()=>window.Bay.s&&JSON.parse(JSON.stringify(window.Bay.s)));
  const waitLocation=async name=>page.waitForFunction(expected=>document.querySelector('#where')?.textContent.includes(expected),name);
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('[data-act="new"]');
    await shot('title');
    await page.locator('[data-act="new"]').first().click();
    await page.locator('#newOwner').fill('Harbor QA');
    await page.locator('#newGallery').fill('Harbor QA Gallery');
    await page.locator('[data-act="pickLook:2"]').click();
    assert.equal(await page.locator('[data-act="pickLook:2"]').getAttribute('aria-pressed'),'true');
    await page.locator('[data-act="begin"]').click();
    await page.waitForSelector('#loft canvas');
    assert(await page.locator('#loft canvas').isVisible(),'WebGL canvas is not visible');
    await shot('home');

    await page.locator('[data-act="go:gallery"]').first().click();
    await waitLocation('Gallery');
    assert(await page.locator('#loft canvas').isVisible(),'gallery canvas is not visible');
    await shot('gallery');
    await page.locator('[data-act="door"]').first().click();
    await page.waitForTimeout(500);
    await page.locator('[data-act="chat:0"]').first().click();
    await page.waitForSelector('[role="dialog"]');
    assert(await page.locator('[role="dialog"]').innerText());
    await shot('chat');
    const close=page.locator('[role="dialog"] [data-act="dismiss"], [role="dialog"] [aria-label="Close"]').first();
    if(await close.count())await close.click();else await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.querySelector('[role="dialog"]'));

    for(const [place,label] of [['town','Alder Cove'],['cafe','Half Moon Coffee'],['grocery','Lucky Pear Grocery'],['house0','Nia’s house'],['house1','Lenny’s house'],['house2','Owen’s house'],['home','Your cottage']]){
      await act(`go:${place}`);await waitLocation(label);assert(await page.locator('#loft canvas').isVisible(),`${place}: canvas hidden`);await shot(place);
      const saved=await state();assert.equal(saved.outing,place,`${place}: state outing mismatch`);
    }
    await act('go:home');await waitLocation('Your cottage');
    const before=await state();
    await page.locator('[data-act=sleep]').first().click();await page.locator('[data-act=wake]').click();
    const after=await state();assert.equal(after.day,before.day+1,'sleep did not advance day');assert(after.hour>=8&&after.hour<8.1,'sleep did not reset hour');
    await shot('next-day');
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('[data-act=resume]').click();await page.waitForSelector('#loft canvas');
    const resumed=await state();assert.equal(resumed.day,after.day,'reload lost day');
    assert.equal(await page.locator('.myNotes').count(),0,'legacy notes UI is present');
    assert.equal(await page.locator('textarea[data-note]').count(),0,'legacy note field is present');
    assert.doesNotMatch(await page.locator('body').innerText(),/My notes|What did you notice\?/i,'legacy note copy is present');
    const world=await page.evaluate(()=>window.Bay.world?.state());
    assert(world&&Number.isFinite(world.x)&&Number.isFinite(world.z),'world state/bounds unavailable');
    await shot('reload');
    fs.writeFileSync(path.join(proofDir,`${kind}-errors.json`),JSON.stringify({errors,failed},null,2));
    assert.deepEqual(errors,[],`${kind}: browser errors\n${JSON.stringify(errors)}`);
    assert.deepEqual(failed,[],`${kind}: failed requests\n${JSON.stringify(failed)}`);
    return {kind,day:resumed.day,world};
  }catch(error){
    try{await shot('failure')}catch{}
    fs.writeFileSync(path.join(proofDir,`${kind}-errors.json`),JSON.stringify({errors,failed,failure:error.message},null,2));
    throw error;
  }finally{await context.close()}
}

(async()=>{
  const browser=await webkit.launch({executablePath:process.env.WEBKIT_PATH||undefined,headless:true});
  try{
    const results=[];
    results.push(await runViewport(browser,'desktop',{width:1440,height:900}));
    results.push(await runViewport(browser,'mobile',{width:375,height:812}));
    console.log('harbor-ui.cjs passed',JSON.stringify(results));
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
