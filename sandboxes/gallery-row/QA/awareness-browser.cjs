'use strict';
// Offline UI regression check for the reconciled Awareness build.
// node sandboxes/gallery-row/QA/awareness-browser.cjs .quality/release/reconciled.html
// Set CHROMIUM_PATH if Chromium is installed outside /usr/bin/chromium.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright-core');
const {isolateGame}=require('../../../harness/browser-network.cjs');
const {installCloud}=require('../../../harness/cloud-fixture.cjs');
const hosted=require('./night-fixture.cjs');


const input=process.argv[2];
if(!input){console.error('Usage: node sandboxes/gallery-row/QA/awareness-browser.cjs <reconciled.html>');process.exit(2)}
const html=fs.readFileSync(path.resolve(input));
const out=path.resolve('.quality/awareness-browser',new Date().toISOString().replace(/:/g,'-'));
fs.mkdirSync(out,{recursive:true});
const {Career}=hosted(input);
const trace={build:require('node:crypto').createHash('sha256').update(html).digest('hex'),onDemand:process.argv.includes('--on-demand'),views:[],issues:[],ok:false};
const hit=(page,el,touch)=>touch?el.tap():el.click();

async function runView(browser,{name,width,height,touch},scene){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
    offline:true,serviceWorkers:'block'});
  const issues=[];
  if(process.argv.includes('--on-demand'))await context.addInitScript(()=>{
    for(const fn of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const actual=WebGL2RenderingContext.prototype[fn];
      WebGL2RenderingContext.prototype[fn]=function(...args){if(window.allowDrawing)return actual.apply(this,args)}
    }
  });
  await context.addInitScript(()=>localStorage.setItem('harborlight.dialogue.live','0'));
  const page=await context.newPage();
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>issues.push(String(e)));
  const step=async label=>trace.views.push({view:name,scene,step:label});
  const action=async id=>{
    if(!['here','close'].includes(id))console.log(name,scene,id);
    const el=page.locator('[data-career="'+id+'"]:visible').first();
    await el.waitFor(); await hit(page,el,touch); await step(id);
  };
  const panel=page.locator('#folio[open]');
  const capture=async label=>{
    await panel.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
    if(process.argv.includes('--on-demand'))await page.evaluate(()=>new Promise(r=>{
      window.allowDrawing=true;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{r()}))
    }));
    await page.screenshot({path:path.join(out,name+'-'+label+'.png'),fullPage:false});
    if(process.argv.includes('--on-demand'))await page.evaluate(()=>{window.allowDrawing=false});
    await step('capture '+label);
  };
  try{
    const game=new Career(scene==='gallery'?6:1708);
    game.s.location=scene;
    if(scene==='gallery'){
      game.s.minute=540;game.open();
      for(let t=0;t<44;t++)game.visitTick(true);
      assert.match(game.s.visit.remark,/Last Light/);
    }else if(scene==='tavern'){
      game.s.day=7;game.s.minute=1150;
    }else game.s.minute=690;
    const url=await isolateGame(context,html,e=>issues.push(String(e)));
    const cloud=await installCloud(page,html,touch,e=>issues.push(String(e)),JSON.parse(game.snapshot()));
    await page.goto(url,{waitUntil:'load'});
    await page.waitForFunction(()=>document.querySelector('#intro')?.hidden);
    assert(cloud);await cloud.enter('load');
    const meet=async id=>{
      for(let i=0;i<40;i++){
        await action('here');
        if(await panel.locator('[data-career="walk:talk:'+id+'"]').count())break;

        await action('close');
        await page.waitForTimeout(650);
      }
      await action('walk:talk:'+id);
      await panel.locator('h2',{hasText:id==='kit'?'Kit Doyle':'Inés'}).waitFor();
    };
    const askTyped=async(id,text)=>{
      await panel.locator('#replyText').fill(text);
      await action('typed:'+id);
      await panel.locator('.utterance').last().waitFor();
    };

    if(scene==='gallery'){
      await page.locator('[data-career="talk:bob"]:visible').waitFor();
      await action('talk:bob');
      await panel.locator('.utterance',{hasText:'Last Light'}).waitFor();
      assert.match(await panel.locator('.reply-grid').innerText(),/Last Light/);
      await askTyped('bob','What are you looking at?');
      assert.match(await panel.locator('.utterance').innerText(),/Last Light/);
      assert.match(await panel.locator('.reply-grid').innerText(),/Last Light/);
      await capture('bob-comparison');
      await hit(page,panel.getByRole('button',{name:/medium for Last Light/}),touch);
      assert.match(await panel.locator('.utterance').innerText(),/Last Light.*gouache.*May Lin/);
    }else if(scene==='tavern'){
      await meet('ines');
      await action('close');
      await page.locator('#nudge:visible',{hasText:'Pick a low vase'}).waitFor({timeout:110000});
      await step('saw pub line');await meet('ines');
      const choice=panel.getByRole('button',{name:/Why a low vase/});
      await choice.waitFor({timeout:3000});
      await hit(page,choice,touch);
      assert.match(await panel.locator('.utterance').innerText(),/laugh|faces/);
      await capture('ines-vase');
    }else{
      // Kit easel recognition, then practice and a two-work portfolio browse.

      await page.locator('#name',{hasText:'Cove Insurance'}).waitFor();
      await meet('kit');
      await askTyped('kit','What are you showing me?');
      assert.match(await panel.locator('.utterance').last().innerText(),/Last Bus Home/i,
        'Kit did not answer the easel question with Last Bus Home');
      await capture('kit-easel');
      await action('ask:kit:practice');
      await panel.locator('.utterance').last().waitFor();
      assert.match(await panel.innerText(),/shadow|shoulders|photograph/i,
        'Kit practice response was not visible');
      await capture('kit-practice');
      // The easel question and practice cost two replies together.
      await panel.getByRole('button',{name:'Yes, show me'}).waitFor();
      await hit(page,panel.getByRole('button',{name:'Yes, show me'}),touch);
      const track=panel.locator('.works-track');
      await track.waitFor();
      for(let index=0;index<2;index++){
        const slide=track.locator('.work-slide').nth(index);
        await slide.waitFor();
        await page.waitForFunction(i=>{
          const t=document.querySelector('#folio .works-track');
          return t&&Math.abs(t.scrollLeft-i*t.clientWidth)<3;
        },index);
        assert(await slide.locator('.artist-comment').count(),
          'Portfolio slide '+(index+1)+' is missing .artist-comment');
        assert.match(await slide.locator('.artist-comment').innerText(),index?/traveler/i:/green/i);
        await capture('kit-work-'+(index+1));
        if(index===0){
          if(touch)await hit(page,panel.locator('[data-step="1"]'),true);
          else{await track.hover();await page.mouse.wheel(0,140)}
        }
      }
      await hit(page,panel.locator('.quit'),touch);
      await page.locator('[data-career="here"]:visible').waitFor();
    }
    assert.deepEqual(issues,[]);
    trace.views.push({view:name,scene,result:'passed'});console.log(name,scene,'passed');
  }catch(error){
    console.error(trace.views.at(-1),issues,await panel.innerText({timeout:1000}).catch(()=>null));
    issues.push(String(error));
    await page.screenshot({path:path.join(out,name+'-failure.png'),timeout:10000}).catch(()=>{});
    trace.issues.push(...issues.map(message=>({view:name,message})));
    throw error;
  }finally{await context.close()}
}

(async()=>{
  const browser=await chromium.launch({headless:true,chromiumSandbox:true,
    executablePath:process.env.CHROMIUM_PATH||undefined,args:['--host-resolver-rules=MAP * ~NOTFOUND']});
  try{
    const layout=process.argv.find(x=>x.startsWith('--layout='))?.slice(9);
    const only=process.argv.find(x=>x.startsWith('--scene='))?.slice(8);
    for(const scene of only?[only]:['gallery','insurance','tavern']){
      if(!layout||layout==='desktop')await runView(browser,{name:'desktop',width:1440,height:810,touch:false},scene);
      if(!layout||layout==='portrait')await runView(browser,{name:'portrait',width:390,height:844,touch:true},scene);
    }
    assert(trace.views.some(v=>v.result==='passed'));trace.ok=true;
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
  .finally(()=>fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(trace,null,2)+'\n'));
