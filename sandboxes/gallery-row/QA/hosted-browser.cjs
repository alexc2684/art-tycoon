'use strict';
// Usage: node QA/hosted-browser.cjs <HTML file> [--baseline] [--guest | --signed] [--touch]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const flag = x=>process.argv.includes('--'+x);
const baseline = flag('baseline');
const file = path.resolve(process.argv[2]);
const html = fs.readFileSync(file,'utf8');
const supabase = new URL(html.match(/https:\/\/[a-z0-9-]+\.supabase\.co/)[0]);
const app = 'https://gallery.invalid/';
const storeKey = 'sb-'+supabase.hostname.split('.')[0]+'-auth-token';
const user = {id:'11b12a7e-64db-420f-b2c0-52a3c245cf2a',email:'fixture@example.invalid',
  email_confirmed_at:'2026-01-01T00:00:00Z',role:'authenticated',aud:'authenticated',is_anonymous:false,
  user_metadata:{},app_metadata:{provider:'email',providers:['email']}};
const session = {access_token:'mock-header.mock-payload.mock-signature',refresh_token:'mock-refresh-fixture',
  token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const gift='Is this a gift for someone special?';
const modelLine='A housewarming gift for my kid’s first home. I’ve carried enough boxes up those stairs.';
const touch=flag('touch');
async function check(browser,signed){
  const mode = signed?'signed':'guest';
  const expectLive = signed && !baseline;
  const context=await browser.newContext({offline:true,serviceWorkers:'block',
    viewport:touch?{width:390,height:844}:{width:800,height:480},hasTouch:touch,isMobile:touch,
    storageState:{cookies:[],origins:signed?[{origin:new URL(app).origin,
      localStorage:[{name:storeKey,value:JSON.stringify(session)}]}]:[]}});
  const issues=[],calls=[],auth=[];
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    try{
      if(url.href===app && req.method()==='GET' && req.resourceType()==='document'){
        return await route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html});
      }
      if(url.origin===supabase.origin && url.pathname.startsWith('/auth/v1/')){
        const headers={'access-control-allow-origin':new URL(app).origin,
          'access-control-allow-headers':req.headers()['access-control-request-headers']||'authorization,apikey,content-type',
          'access-control-allow-methods':'GET,POST,OPTIONS'};
        if(req.method()==='OPTIONS')return await route.fulfill({status:204,headers});
        auth.push(url.pathname);
        if (url.pathname==='/auth/v1/user' && signed && req.method()==='GET'){
          assert.equal(req.headers().authorization,'Bearer '+session.access_token);
          return await route.fulfill({status:200,headers,json:user});
        }
        if (url.pathname==='/auth/v1/logout' && signed && req.method()==='POST'){
          return await route.fulfill({status:204,headers});
        }
      }
      if(url.href===app+'api/dialogue'){
        const idx=calls.length;
        calls.push(idx+1);
        assert(expectLive,'Unexpected guest dialogue request');
        assert(idx<2,'Unexpected extra dialogue request');
        assert.equal(req.method(),'POST');
        assert.equal(req.headers().authorization,'Bearer '+session.access_token);
        assert.match(req.headers()['content-type']||'',/application\/json/i);
        assert.equal(req.headers().origin,new URL(app).origin);
        const packet=req.postDataJSON();
        assert.deepEqual(Object.keys(packet).sort(),['id','scene','day','turn','final','topic','intent','message','work','mood','memory','history','fallback','clue','session'].sort());
        for(const secret of [session.access_token,session.refresh_token,user.email,user.id])assert(!req.postData().includes(secret),'Account details leaked into packet');
        assert.equal(packet.id,'bob');
        assert.equal(packet.scene,'gallery');
        assert.equal(packet.turn,idx+1);
        assert.equal(packet.topic,idx?'taste':'need');
        assert.equal(packet.intent,'discover');
        if(!idx)assert.equal(packet.message,gift);
        else assert.equal(packet.history[0].reply,modelLine);
        return await route.fulfill({status:200,json:idx?{line:'',model:'qa-fixture',fallback:true,reason:'provider_busy'}:{line:modelLine,model:'qa-fixture',fallback:false}});
      }
      throw new Error('Blocked unplanned request to '+url.pathname.slice(0,80));
    }catch(e){
      issues.push(e.message);
      await route.abort().catch(()=>{});
    }
  });
  const page=await context.newPage();
  // Exercise the production game loop and DOM controls independently of
  // software WebGL rasterization speed. Pass --render for visual rendering.
  if(!flag('render'))await page.addInitScript(()=>{
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      WebGL2RenderingContext.prototype[name]=function(){};
    }
  });
  page.on('pageerror',e=>issues.push(e.message));
  page.on('crash',()=>issues.push('page crash'));
  page.setDefaultTimeout(14000);
  const panel=page.locator('#folio[open]');
  const toggle=panel.locator('#voiceMode');
  const press=(loc,timeout=15000)=>touch?loc.tap({timeout}):loc.click({timeout});
  const action=async(id,timeout=15000)=>{
    console.log(mode,id);
    await press(page.locator('[data-career="'+id+'"]:visible').first(),timeout);
  };
  const turn=async(n,source)=>{
    await panel.locator('[data-turns="'+n+'"][data-source="'+source+'"]').waitFor({state:'visible',timeout:18000});
    assert.deepEqual(issues,[]);
    console.log(mode,'turn',n,source,'dialogue requests',calls.length);
  };
  try{
    await page.goto(app,{waitUntil:'load',timeout:30000});
    await page.waitForFunction(()=>document.querySelector('#intro')?.hidden,null,{timeout:35000});
    assert(await page.evaluate(()=>!!document.querySelector('#world')?.getContext('webgl2')));
    await action('travel:gallery');
    await action('open',flag('render')?140000:25000);
    await action('talk:bob',flag('render')?360000:100000);
    await turn(0,'opening');
    if(expectLive)assert.equal(await toggle.getAttribute('aria-pressed'),'true','Expected live on by default');
    else if(await toggle.count())assert.equal(await toggle.getAttribute('aria-pressed'),'false','Unexpected live default');
    await panel.locator('#replyText').fill(gift);
    await press(panel.locator('#replySend'));
    await turn(1,expectLive?'live':'written');
    assert.equal(calls.length,expectLive?1:0);
    assert.equal((await panel.innerText()).includes(modelLine),expectLive);
    if(expectLive){
      await action('ask:bob:taste');
      await turn(2,'fallback');
      assert.match(await panel.locator('.utterance').innerText(),/sea|trap|fishing/i);
      assert.equal(calls.length,2);
      await press(toggle);
      assert.equal(await toggle.getAttribute('aria-pressed'),'false','Opt-out failed');
      await action('ask:bob:mitten');
      await turn(3,'written');
      assert.equal(calls.length,2,'New API call after opting out');
      assert.match(await panel.locator('.utterance').innerText(),/mitten/i);
    }
    const leak=await page.evaluate(({storeKey,secrets})=>Object.keys(localStorage).some(k=>k!==storeKey&&secrets.some(v=>localStorage.getItem(k).includes(v))),{storeKey,secrets:[session.access_token,session.refresh_token,gift]});
    assert(!leak,'Credential or raw typed question persisted in game storage');
    assert.deepEqual(issues,[]);
    console.log('PASS',mode,touch?'touch':'desktop',path.basename(file),JSON.stringify({dialogueRequests:calls.length,authRequests:auth.length}));
  }catch(e){
    console.error('FAILED',mode,issues,await page.evaluate(()=>({
      intro:document.querySelector('#intro p')?.textContent,
      actions:[...document.querySelectorAll('[data-career]')].filter(e=>e.getClientRects().length).map(e=>e.dataset.career),
      turn:document.querySelector('[data-turns]')?.dataset?.source,
      voice:document.querySelector('#voiceMode')?.textContent,
      panel:document.querySelector('#folio[open]')?.innerText.slice(-450)
    })).catch(()=>null));
    throw e;
  }finally{await context.close()}
}
(async()=>{
  const browser=await chromium.launch({chromiumSandbox:true,headless:true,timeout:20000,
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--host-resolver-rules=MAP * ~NOTFOUND']});
  console.log('Chromium',browser.version());
  try{
    if(!flag('signed'))await check(browser,false);
    if(!flag('guest')&&(!baseline||flag('signed')))await check(browser,true);
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,1400));process.exitCode=1});
