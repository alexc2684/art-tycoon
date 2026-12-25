const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
fs.mkdirSync('QA/proofs',{recursive:true});
(async()=>{
 const browser=await (process.env.WEBKIT_PATH?webkit.launch({executablePath:process.env.WEBKIT_PATH,headless:true}):chromium.launch({channel:'chrome',headless:true}));
 try{
  const modes=process.argv.length>3?process.argv.slice(3):['walk','phone','illustrated'];
  for(const mode of modes){
    const touch=mode==='phone',classic=mode==='illustrated';
    const page=await browser.newPage(touch?{isMobile:true,hasTouch:true,viewport:{width:360,height:720}}:{viewport:{width:1350,height:820}});
    page.setDefaultTimeout(8500);
    const errors=[];
    page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))});
    const click=sel=>page.locator(sel+':visible').first()[touch?'tap':'click']();
    const a=k=>click('[data-act="'+k+'"]'),r=k=>click('[data-room="'+k+'"]');
    const shot=async name=>{await page.waitForTimeout(340);await page.screenshot({path:'QA/proofs/'+mode+'-'+name+'.png'})};
    try{
      const target=process.argv[2]||'Content/Gallery/index.html';
      await page.goto(/^https?:/.test(target)?target:'file://'+path.resolve(target));
      // Exercise the visible buttons without waiting for every sheet animation.
      await page.addInitScript(()=>localStorage.setItem('at-motion','false'));
      await page.evaluate(()=>{motion=false;motionPref()});
      if(classic)await page.evaluate(()=>classicSession=true);
      for(const k of ['start','autopick','hang','nearby'])await a(k);
      await shot('map');
      assert(await page.evaluate(async()=>{
        const src=getComputedStyle(document.querySelector('.neighborFace')).backgroundImage;
        if(!src.startsWith('url('))return false;
        const image=new Image();image.src=src.slice(4,-1).replace(/^"|"$/g,'');await image.decode();return image.naturalWidth>0;
      }),'The neighborhood portrait atlas failed to load');
      await a('visit:cafe');
      if(!classic){
        await page.waitForSelector('.loft.atFair');
        await shot('cafe');
        await r('counter');
      }
      await a('biscuit');await a('neighbors');await a('treat');
      assert.deepEqual(await page.evaluate(()=>[s.day,s.cash,s.stamps]),[1,17996,1]);
      await shot('order');
      await page.reload();await a('resume');
      if(!classic){
        await r('to:guest:24');await page.waitForSelector('.dialog.outing');
      }else{
        await page.evaluate(()=>{if(world)act('changeView')});
        await a('chat:24');
      }
      await shot('conversation');await a('reply:24:1');
      assert.equal(await page.locator('[data-act="taste:24"],[data-act^="showcard:"],textarea').count(),0);
      await a('continueChat:24');await a('taste:24');
      await a('showcard:24:4');
      assert.equal(await page.evaluate(()=>s.contacts[24].social.wish),undefined);
      await a('showcard:24:0');await shot('wish');await a('bring:24');
      await shot('viewing');await a('wrap:24:0');await shot('sold');
      assert.deepEqual(await page.evaluate(()=>[s.sold,s.cash,s.saleBook[0].buyer,s.contacts[24].social.choice]),[1,19696,'Mara Quill',1]);
      await a('dismiss');await a('pause');await a('staff');
      assert((await page.locator('.contact').first().innerText()).includes('No. 6, Rear'));
      await a('dismiss');await a('nearby');await a('visit:grocery');
      if(!classic){await shot('grocery');await r('neighbors')}
      await a('chat:25');await a('reply:25:1');await shot('owen');
      const scene=await page.locator('.dialog').innerText();
      assert.match(scene,/Can it wink/);assert.doesNotMatch(scene,/collage|cut paper|catch up|share coffee|my notes/i);
      await a('continueChat:25');assert.match(await page.locator('.dialog').innerText(),/curtain/);
      await a('neighbors');await a('chat:26');await a('reply:26:0');await a('neighbors');await a('home');
      await a('fair');await a('attend');
      if(!classic){await shot('fair');await r('booths')}
      await shot('guide');await a('chat:24');
      assert.match(await page.locator('.dialog').innerText(),/meowed once/);
      await a('neighbors');await a('chat:25');
      assert.match(await page.locator('.dialog').innerText(),/winked back/);
      await a('taste:25');await page.waitForSelector('[data-act="showcard:25:4"]');
      await a('neighbors');await a('exitfair');
      const pass=()=>page.evaluate(()=>[s.cash,s.day,s.booths,s.fairGuests]);
      const ticket=await pass();
      await a('fair');await a('reenter');assert.deepEqual(await pass(),ticket);
      if(!classic)await r('booths');
      await a(classic?'meet:4':'booth:4');await a('artistChat:4');await a('pitchFair:4:0');
      assert.deepEqual(await page.evaluate(()=>[s.meeting,s.fairPitched,s.roster.includes(4)]),[true,true,true]);
      await a('exitfair');await a('fair');await a('reenter');
      if(!classic)await r('booths');
      await a(classic?'meet:4':'booth:4');
      assert.equal(await page.locator('[data-act^="pitchFair"]').count(),0);
      await a('fairboard');
      for(const id of ticket[2].slice(1)){
        await a((classic?'meet:':'booth:')+id);
        await a('artistChat:'+id);await a('fairboard');
      }
      await a('ballot');await a('ribbon:4');await shot('ribbon');
      assert.equal(await page.evaluate(()=>s.ribbon.artist),4);
      assert.deepEqual(await pass(),ticket);
      await a('exitfair');await a('mail');
      assert((await page.locator('.dialog').innerText()).includes('I described No. 6, Rear'));
      await a('dismiss');
      if(mode==='walk'){
        // Walk through the gallery entrance to a storefront, then use
        // physical targets in the shop rather than its quick menu.
        await page.evaluate(()=>world.approach('grocery'));
        await page.waitForFunction(()=>s.outing==='grocery',null,{timeout:18000});
        await page.evaluate(()=>world.approach('counter'));
        await page.waitForSelector('[data-act="treat"]');
        await a('treat');await a('dismiss');
        await page.evaluate(()=>world.approach('back'));
        await page.waitForFunction(()=>!s.outing);await shot('sidewalk');
      }
      if(classic){
        const imported=await page.evaluate(()=>{
          const old=startGame(1,'Earlier gallery',[0,2,4,6,1]);
          old.contacts.length=24;old.contacts[0].note='Window light';old.contacts[0].seen=1;
          localStorage.setItem('arttycoon-les-save-2',JSON.stringify(old));
          act('load:2');s.contacts[0].note='New note';save();
          const legacy=JSON.parse(localStorage.getItem('arttycoon-les-save-2'));
          const current=readGame();
          return [legacy.contacts.length,legacy.contacts[0].note,current.contacts.length,current.contacts[0].note];
        });
        assert.deepEqual(imported,[24,'Window light',28,'New note']);
      }
      assert.deepEqual(errors,[]);
      console.log(mode,'passed shops, follow-up, sale, reload, fair, reentry and one pitch');
    }catch(e){console.error(mode,errors,e);if(!page.isClosed())await shot('error').catch(()=>{});throw e}
    finally{await page.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
