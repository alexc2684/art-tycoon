// Builds an isolated game with the intercepted cloud fixture.
// node harness/artist-portfolio.cjs [--on-demand]
// The optional software-renderer fixture draws 3D scenes only for captures.
// It cannot test frame pacing or replace the full browser gate.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {isolateGame}=require('./browser-network.cjs');
const {testGame,installCloud,waitForSave}=require('./cloud-fixture.cjs');
const {views,rooms}=require('./browser-common.cjs');
const {Career}=require('../sandboxes/gallery-row/World/quarry/career.js');
const {ARTISTS,PEOPLE,WORKS}=require('../sandboxes/gallery-row/World/quarry/content.js');
const {saveKey}=require('../sandboxes/gallery-row/World/quarry/rules.js');

const out=path.resolve('.quality','artist-portfolio',new Date().toISOString().replace(/:/g,'-'));
fs.mkdirSync(out,{recursive:true});
const onDemand=process.argv.includes('--on-demand');
const trace={onDemand,steps:[],issues:[],ok:false};
const issue=error=>trace.issues.push(String(error));
let html=testGame().toString('utf8');
trace.build=require('node:crypto').createHash('sha256').update(html).digest('hex');
if(onDemand){
  // Only change the call site in the in-memory fixture, never the build.
  const render=/\w+\.render\(\w+\.scene,\w+\.cam\)/g;
  assert.equal(html.match(render)?.length,1);
  html=html.replace(render,'(window.drawScene=()=>$&)');
}

async function swipe(page,track){
  const {x,y,width,height}=await track.boundingBox();
  const session=await page.context().newCDPSession(page);
  const gesture=(type,pos)=>session.send('Input.dispatchTouchEvent',{type,
    touchPoints:pos==null?[]:[{x:x+width*pos,y:y+height/3}]});
  await gesture('touchStart',.85);
  // Move over a quarter second. A zero-duration CDP gesture can fling past
  // the second image even though the gesture covers less than one frame.
  for(let i=1;i<=10;i++){
    await page.waitForTimeout(25);
    await gesture('touchMove',.85-i*.07);
  }
  await gesture('touchEnd');
  await session.detach();
}

async function exercise(browser,{name,width,height,touch}){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true,serviceWorkers:'block'});
  const url=await isolateGame(context,html,issue);
  const page=await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror',issue);
  const panel=page.locator('#folio[open]'),track=panel.locator('.works-track');
  const hit=el=>touch?el.tap():el.click();
  const action=async route=>{
    trace.steps.push({name,route});
    await hit(page.locator('[data-career="'+route+'"]:visible').first());
  };
  const capture=async(id,stage)=>{
    const filename=name+'-'+id+'-'+stage+'.png';
    await panel.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
    const overflow=await panel.evaluate(el=>[el,...el.querySelectorAll('.body,button,.work-slide,.work-caption')]
      .filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className||n.textContent));
    assert.deepEqual(overflow,[],filename+' has horizontal clipping');
    await page.screenshot({path:path.join(out,filename)});
    trace.steps.push({filename});
  };
  const at=async index=>{
    await page.waitForFunction(i=>{
      const t=document.querySelector('#folio .works-track');
      return t&&Math.abs(t.scrollLeft-i*t.clientWidth)<2&&
        document.querySelector('.work-count').textContent===(i+1)+' of 3'&&
        !t.children[i].inert;
    },index);
    trace.steps.push({name,slide:index+1});
  };
  try {
    // Start with a fresh day-one save during all four artists' working hours.
    const game=new Career(1708);
    game.advance(11*60+30-game.s.minute);
    const cloud=await installCloud(page,html,touch,issue,JSON.parse(game.snapshot()));
    if(!cloud)await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,save)},
      {key:saveKey,save:game.snapshot()});
    const read=cloud?.read||(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey));
    await page.goto(url);
    await page.waitForFunction(()=>document.querySelector('#intro')?.hidden);
    if(cloud)await cloud.enter('load');
    for(const id of ARTISTS){
      const location=game.place(id);
      if(rooms[location]){
        await hit(page.locator('#map'));
        await hit(page.locator('#bar [data-act="go:'+location+'"]'));
        await page.waitForFunction(title=>document.querySelector('#name').textContent===title&&!document.querySelector('#pad').hidden,rooms[location]);
      }
      const meet=async()=>{
        await action('here');await action('walk:talk:'+id);
        await panel.locator('h2',{hasText:PEOPLE[id].name}).waitFor();
      };
      await meet();
      assert.doesNotMatch(await panel.innerText(),/visit the studio|other works/i);
      assert.equal(await panel.locator('[data-career="portfolio:'+id+'"]').count(),0);
      if(touch){
        await panel.locator('#replyText').fill('Tell me about your art.');
        await action('typed:'+id);
      }else await action('ask:'+id+':practice');
      assert.doesNotMatch(await panel.innerText(),/other works\?/i);
      await action('ask:'+id+':goal');
      const invited=await waitForSave(read,s=>s.people[id].conversation?.turns===2);
      assert.equal(invited.people[id].conversation.turns,2);
      assert.equal(invited.people[id].conversation.history[0].topic,'practice');
      assert.match(await panel.locator('.utterance').innerText(),/Do you want to see my other works\?/);
      assert(await panel.getByRole('button',{name:'Yes, show me'}).isVisible());
      if(onDemand)await page.evaluate(()=>window.drawScene());
      await capture(id,'invitation');
      if(id==='ruby'){
        await hit(panel.getByRole('button',{name:'Maybe later'}));
        assert.equal((await read()).people[id].career.studio,false);
        await page.reload();
        await page.waitForFunction(()=>document.querySelector('#intro')?.hidden);
        if(cloud)await cloud.enter('load');
        await meet();
        assert.equal((await read()).people[id].conversation.turns,2);
        if(onDemand)await page.evaluate(()=>window.drawScene());
      }
      const before=await read();
      await action('portfolio:'+id);
      await at(0);
      const images=await track.locator('img').evaluateAll(async nodes=>Promise.all(nodes.map(async img=>{
        await img.decode();return [img.dataset.art,img.alt];
      })));
      const works=Object.values(WORKS).filter(w=>w.artist===id&&w.release===0);
      assert.equal(works.length,3);
      assert.notEqual(images[0][0],WORKS[game.sample(id)].asset,'Show a different work from the easel first');
      trace.steps.push({name,id,works:images.map(([,title])=>title)});
      assert.deepEqual(images,works.map(w=>[w.asset,w.title]));
      assert.deepEqual(await track.locator('h3').allTextContents(),works.map(w=>w.title));
      await capture(id,'first');
      if(touch)await swipe(page,track);
      else{await track.hover();await page.mouse.wheel(0,150)}
      await at(1);
      await capture(id,'second');
      if(touch)await hit(panel.locator('[data-step="1"]'));
      else await page.keyboard.press('ArrowRight');
      await at(2);
      await capture(id,'third');
      const last=track.locator('.work-slide').nth(2);
      const title=await last.locator('h3').innerText();
      await hit(last.locator('.work-frame'));
      assert.equal(await panel.locator('h2').innerText(),title);
      assert.equal(await panel.locator('[data-career^="acquire:"]').count(),2);
      await hit(panel.locator('.prev'));
      await at(2);
      await hit(panel.locator('[data-step="-1"]'));
      await at(1);
      const after=await read();
      for(const key of ['location','minute','ledger','art','cash'])assert.deepEqual(after[key],before[key],key+' changed while browsing');
      await hit(panel.locator('.prev'));
      assert.equal((await read()).people[id].conversation.turns,2);
      if(id==='kit'){
        await action('portfolio:'+id);
        const first=track.locator('.work-frame').first();
        const work=works[0];
        await hit(first);
        const source=touch?'consignment':'direct';
        await action('acquire:'+work.id+':'+source);
        const bought=await waitForSave(read,s=>s.art[work.id].source===source);
        assert.equal(bought.art[work.id].source,source);
        assert.equal(bought.art[work.id].status,'storage');
        assert.equal(bought.cash,after.cash-(touch?0:work.cost));
        await action('portfolio:'+id);
        assert.equal(await track.locator('.work-slide').count(),3);
      }
      await hit(panel.locator('.quit'));
      await page.locator('[data-career="here"]').waitFor();
      console.log(name,id,'passed');
      if(rooms[location]){
        await hit(page.locator('#back'));
        await page.locator('#map:visible').waitFor();
      }
    }
  }catch(e){
    await page.screenshot({path:path.join(out,name+'-failure.png'),timeout:10000}).catch(()=>{});
    throw e;
  }finally{await context.close()}
}

(async()=>{
  console.log(out);
  const browser=await chromium.launch({chromiumSandbox:true,headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    for(const view of views.toReversed())await exercise(browser,view);
    assert.deepEqual(trace.issues,[]);
    trace.ok=true;
  }finally{await browser.close()}
})().catch(error=>{issue(error);console.error(error);process.exitCode=1})
  .finally(()=>fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(trace,null,2)+'\n'));
