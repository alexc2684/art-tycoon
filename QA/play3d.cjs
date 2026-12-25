require('node:fs').mkdirSync('QA/proofs',{recursive:true});

const {chromium}=require('playwright-core'),path=require('path'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});const p=await b.newPage({viewport:{width:1500,height:900}});
 const errors=[];p.on('pageerror',e=>{console.error('ERROR',e.message);errors.push(e.message)});p.on('response',r=>{if(r.status()>=400)errors.push(r.url().slice(-34))});p.setDefaultTimeout(7900);
 const res=await p.goto(process.argv[2]||'file://'+path.resolve('Content/Gallery/classic.html'));assert.ok(res.ok());
 const a=async key=>p.locator('[data-act="'+key+'"]').first().click();
 const r=async key=>p.locator('[data-room="'+key+'"]').first().click();
 const x=()=>p.keyboard.press('Escape');
 const pic=async (n,m=370)=>{await p.waitForTimeout(m);await p.screenshot({path:'QA/proofs/'+n+'.png'})};
 const key=async(k,t)=>{await p.keyboard.down(k);await p.waitForTimeout(t);await p.keyboard.up(k);await p.waitForTimeout(220)};
 const assertNoNotes=async()=>{assert.equal(await p.locator('.myNotes').count(),0);assert.equal(await p.locator('textarea[data-note]').count(),0);const text=await p.locator('body').innerText();assert(!/My notes|What did you notice\?|Keep your own notes|notebook/i.test(text),text)};
 const log=async()=>console.log(await p.evaluate(()=>({room:world?.state(),layout:s.loft?.furniture,cash:s.cash,wait:s.clock})));
 try{
 await p.evaluate(()=>document.fonts.ready);await a('start');await a('autopick');await a('hang');await p.waitForSelector('#loft canvas');await pic('startwalk');
 await key('w',365);assert(await p.evaluate(()=>s.loft.p.z<1.1));await p.keyboard.press('b');await p.waitForSelector('.isPlan');
 await r('picture:3');await pic('freestanding');
 await r('place');await a('shop');await a('buy:0');await r('rotate');await pic('arrange');
 await r('place');assert.equal(await p.evaluate(()=>s.cash),16900);
 await a('shop');await a('buy:3');await r('cancel');assert.equal(await p.evaluate(()=>s.cash),16900);await pic('placed');
 await r('walk');await a('door');await pic('walkopen',2150);
 await a('talk:0');await p.locator('.conversation').waitFor();await a('ask:0:art');await pic('encounter');
 await assertNoNotes();await a('offer:0:0');await a('pitch:0:0:0');
 assert.equal(await p.locator('h2').innerText(),'Sold');await assertNoNotes();await x();await p.reload();await a('resume');await p.waitForSelector('#loft canvas');
 await a('staff');await assertNoNotes();await x();
 assert.deepEqual(await p.evaluate(()=>[s.items,s.loft.furniture[0].r,s.loft.furniture[7].z,s.contacts[0].note,s.sold]),[[0],1,-2.5,'',1]);
 await a('fair');await a('attend');await pic('walkfair');
 await p.locator('.actor-artist:visible').first().click();await p.waitForSelector('.dialog.speaker');await pic('pitchartist');
 await a('pitchFair:4:0');await pic('signed');await x();assert.equal(await p.evaluate(()=>s.roster.length),5);
 await log();assert.deepEqual(errors,[]);console.log('3D floor, build, sale, save, fair OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
