'use strict';
// node QA/hosted-browser.cjs <reconciled.html> [--touch] [--render]
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright-core');
const {isolateGame}=require('../../../harness/browser-network.cjs');
const {installCloud,waitForSave,player,token}=require('../../../harness/cloud-fixture.cjs');
const {checkDialoguePanel}=require('../../../harness/web-dialogue.cjs');
const touch=process.argv.includes('--touch'), render=process.argv.includes('--render');
const gift='Is this a gift for someone special?';
const line='A housewarming gift for my kid’s first home. I’ve carried enough boxes up those stairs.';
// The shared fixture returns this user only after successful OTP verification.
Object.assign(player,{email_confirmed_at:'2026-01-01T00:00:00Z',role:'authenticated',is_anonymous:false});

async function exercise(browser,html){
  const context=await browser.newContext({offline:true,serviceWorkers:'block',hasTouch:touch,isMobile:touch,
    viewport:touch?{width:390,height:844}:{width:800,height:480}});
  const errors=[],issue=e=>errors.push(e);
  let calls=0;
  let releaseFirst;
  const firstResponse=new Promise(resolve=>{releaseFirst=resolve});
  try{
    const url=await isolateGame(context,html,issue);
    const page=await context.newPage();
    page.on('pageerror',issue);
    // This is a DOM and transport check. Skip expensive software rasterization unless requested.
    if(!render)await page.addInitScript(()=>{
      for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
        WebGL2RenderingContext.prototype[name]=function(){};
    });
    const cloud=await installCloud(page,html,touch,issue);
    assert(cloud,'Expected the required login menu');
    await page.route(new URL('/api/dialogue',url).href,async route=>{
      try{
        const req=route.request(),packet=req.postDataJSON();
        assert(cloud.read(),'Dialogue before authenticated slot selection');
        assert(++calls<=2,'Unexpected dialogue request');
        assert.equal(req.method(),'POST');
        assert.equal(req.headers().origin,new URL(url).origin);
        assert.equal(req.headers().authorization,'Bearer mock-player');
        assert.match(req.headers()['content-type'],/application\/json/i);
        for(const secret of ['mock-player','mock-refresh',player.email,player.id])
          assert(!req.postData().includes(secret),'Account details in dialogue packet');
        assert.equal(packet.id,'bob');
        assert.equal(packet.scene,'gallery');
        assert.equal(packet.turn,calls);
        assert.equal(packet.topic,calls===1?'need':'taste');
        if(calls===1)assert.equal(packet.message,gift);
        else assert.equal(packet.history[0].reply,line);
        if(calls===1)await firstResponse;
        await route.fulfill(calls===1?{json:{line,model:'qa-fixture',fallback:false}}
          :{status:503,json:{line:'',fallback:true,reason:touch?'timeout':'provider_verification_required',model:'qa-fixture'}});
      }catch(e){issue(e);await route.abort('blockedbyclient')}
    });
    const panel=page.locator('#folio[open]'),toggle=panel.locator('#voiceMode');
    const action=(id,timeout=30000)=>{
      const button=page.locator('[data-career="'+id+'"]:visible').first();
      return touch?button.tap({timeout}):button.click({timeout});
    };
    const turn=async(n,source)=>{
      const state=panel.locator('[data-turns="'+n+'"][data-source="'+source+'"]');
      await state.waitFor();
      await checkDialoguePanel(panel,state);
    };
    await page.goto(url,{waitUntil:'load'});
    await page.locator('#intro').waitFor({state:'hidden'});
    await panel.locator('[data-career="new"]').waitFor();
    for(const key of ['Escape','2','o'])await page.keyboard.press(key);
    assert.equal(await toggle.count(),0);
    await action('settings');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true','Expected live on by default');
    assert.match(await panel.innerText(),/Live dialogue/i);
    assert.match(await panel.innerText(),/your replies and scene details/i);
    await page.keyboard.press('Escape');
    await panel.locator('[data-career="new"]').waitFor();
    assert.equal(await toggle.count(),0);
    await action('load');
    await panel.locator('#cloudEmail').waitFor();
    assert.equal(await page.locator('[data-career="here"]:visible,[data-career^="slot:"]:visible').count(),0);
    assert.equal(cloud.store.reads,0);
    assert.equal(calls,0);
    await page.keyboard.press('Escape');
    await cloud.enter('new');
    assert.equal(cloud.store.betaUnlocks,1);
    assert.deepEqual(cloud.store.row.save.slots.slice(1),[null,null]);
    await action('travel:gallery');
    await action('open',render?140000:30000);
    await action('talk:bob',render?360000:100000);
    await turn(0,'opening');
    await panel.locator('#replyText').fill(gift);
    await action('typed:bob');
    await turn(0,'pending');
    releaseFirst();
    await turn(1,'live');
    assert((await panel.innerText()).includes(line));
    await action('ask:bob:taste');
    await turn(2,'fallback');
    assert.match(await panel.locator('.utterance').innerText(),/sea|trap|fishing/i);
    const note=touch?'AI timed out':'AI provider needs verification';
    const second=await waitForSave(cloud.read,s=>s.people.bob.conversation?.turns===2);
    for(const detail of [note,'provider_verification_required','timeout','qa-fixture'])assert(!JSON.stringify(second).includes(detail));
    await action('close');
    await action('clock');
    await action('settings');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await action('voice');
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    assert.equal(await page.evaluate(()=>localStorage.getItem('harborlight.dialogue.live')),'0');
    await page.keyboard.press('Escape');
    await panel.locator('[data-career="save"]').waitFor();
    await action('close');
    await action('talk:bob');
    await turn(2,'fallback');
    await action('ask:bob:mitten');
    await turn(3,'written');
    assert.equal(await panel.locator('.dialog-status [role="status"]').count(),0);
    const saved=await waitForSave(cloud.read,s=>s.people.bob.conversation?.turns===3);
    assert.match(saved.people.bob.conversation.last,/mitten/i);
    const finalLine=await panel.locator('.utterance').last().innerText();
    assert.match(finalLine,/mitten/i,'Final reply was not visible in the panel');
    assert.doesNotMatch(await panel.innerText(),/Conversation complete/,'Generic completion label leaked into the final reply');
    await action('close');
    await action('talk:bob');
    await turn(3,'written');
    assert.equal(await panel.locator('.dialog-status').count(),0,'Reopened completed dialogue showed a generic status label');
    assert.equal(await panel.locator('.utterance').last().innerText(),finalLine,'Final reply changed after reopening the conversation');
    assert(!JSON.stringify(saved).includes(gift),'Raw typed question persisted in cloud save');
    assert.equal(calls,2,'Unexpected request after opting out');

    // Account-level beta access survives sign-out. The same account can
    // re-enter from a fresh login without a second password prompt.
    await action('close');
    await action('clock');
    await action('menu');
    await action('cloud:logout');
    const relogReads=cloud.store.reads;
    await action('load');
    await page.fill('#cloudEmail',player.email);
    await action('cloud:send');
    await page.fill('#cloudCode',token);
    await action('cloud:verify');
    await page.locator('[data-career="slot:1"]:visible').waitFor();
    assert.equal(await page.locator('#cloudBeta').count(),0,'Same-account re-login prompted for beta access again');
    assert.equal(cloud.store.reads,relogReads+1,'Same-account re-login did not automatically read slots');
    assert.equal(cloud.store.betaUnlocks,1,'Same-account re-login changed account beta access');
    await cloud.selectSlot(1,relogReads);
    assert.deepEqual(errors,[]);
    console.log(touch?'Touch':'Desktop','passed mock login, slot selection, quiet dialogue, hidden fallback and Settings opt-out.');
  }catch(e){throw errors[0]||e}
  finally{await context.close()}
}

(async()=>{
  const html=fs.readFileSync(process.argv[2]);
  const browser=await chromium.launch({chromiumSandbox:true,headless:true,
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--host-resolver-rules=MAP * ~NOTFOUND']});
  try{await exercise(browser,html)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
