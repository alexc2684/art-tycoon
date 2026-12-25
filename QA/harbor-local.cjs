// Reproduce the interrupted first conversation from Alder Cove v2.0.0, then
// follow both branches in isolated contexts. No access to the player's saves.
const assert=require('node:assert/strict');
const {webkit}=require('playwright-core');
const url=process.argv[2],live=process.argv.includes('--live');
if(!url)throw Error('Supply a game URL.');
(async()=>{
 const browser=await webkit.launch({headless:true,executablePath:process.env.WEBKIT_PATH});
 try{
  for(const i of [1,0]){
   const page=await browser.newPage({viewport:i?{width:1512,height:850}:{width:375,height:812},hasTouch:!i,isMobile:!i});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   if(!live)await page.route('**/api/dialogue',r=>r.fulfill({status:200,json:{fallback:true}}));
   page.setDefaultTimeout(16500);
   const press=async a=>{await page.locator('[data-act="'+a+'"]:visible').last().click();await page.waitForFunction(()=>!Bay.busy)};
   const say=async act=>{
    const k=await page.evaluate(act=>Bay.chat.options.findIndex(o=>o.action===act),act);
    assert(k>=0,act);await press('say:'+k)
   };
   const check=async()=>{
    const out=await page.evaluate(()=>({line:Bay.chat.line,options:[...document.querySelectorAll('[data-act^="say:"]')].filter(b=>b.offsetHeight>0).map(b=>b.textContent.trim()),model:Bay.chat.source}));
    assert(!out.options.some(o=>out.line.includes(o)),'Visitor echoed a future player option');
    assert.doesNotMatch(JSON.stringify(out),/spoons|tennis balls|bass shaker|undefined|\{name\}/i);
    console.log(out);return out;
   };
   await page.goto(url);await press('new');await press('begin');await press('dismiss');await press('map');await press('go:town');
   if(i){
    await page.evaluate(()=>{
      const s=Bay.s;
      Bay.S.turn(s,11,{action:'greet',place:'town'});
      Bay.S.remember(s,11,'Hello.','The upstairs neighbor’s spoons are dancing.');
      s.social[11].topic='story';s.hour=9.38;Bay.save()
    });
    await page.reload();await press('resume');
   }
   await press('neighbors');await press('chat:11');
   const initial=await check();assert.equal(initial.options.length,2);assert.match(initial.line,/Ravi.*gallery/);
   await page.waitForTimeout(420);await page.screenshot({path:'QA/proofs/harbor/ravi-'+(i?'desktop':'mobile')+'.png'});
   await press('say:'+i);
   const response=await check();
   assert.match(response.line,i?/bell|record/i:/sister|ferry/i);
   if(live)assert.equal(response.model,'gpt-6-luna');
   await say('follow');const end=await check();
   assert.match(end.line,i?/radio|play|shop/i:/print|woodcut|etch/i);
   if(i){
    await say('personal');await check();await say('ask');await check();await say('finish');await check();
    assert.equal(await page.locator('[data-act="topics"]:visible').count(),1);
    await press('topics');await page.getByText('What kind of art do you like?',{exact:true}).waitFor({state:'visible'});
    await press('dismiss');await press('sleep');await press('wake');await page.reload();await press('resume');
    await press('map');await press('go:town');await press('neighbors');await press('chat:11');
    const callback=await check();assert.match(callback.line,/sister|record|album|skip/i);
    if(live){
     await press('write');
     await page.locator('#writeText').fill('How did your sister react when she heard it?');
     await press('sendLine');const answer=await check();
     assert.equal(answer.model,'gpt-6-luna');
     assert.match(answer.line,/she|sister|her|we/i);
    }
   }
   assert.deepEqual(errors,[]);
   await page.close()
  }
 }finally{await browser.close()}
 console.log('PASS both Ravi introductions and the next-day callback with a legacy greeting and a new save');
})().catch(e=>{console.error(e);process.exitCode=1})
