
const {chromium,webkit}=require('playwright-core'),path=require('path'),assert=require('node:assert/strict'),fs=require('fs');
const target=process.argv[2]||'Content/Gallery/classic.html',run=process.argv[3]||'flow',wk=process.argv.includes("wk");
const dir='QA/proofs/'+run+'/';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await (wk?webkit.launch({executablePath:process.env.WEBKIT_PATH||undefined,headless:true}):chromium.launch({channel:"chrome",headless:true}));
 const ctx=await b.newContext({isMobile:true,hasTouch:true,viewport:{width:360,height:690},deviceScaleFactor:1.5});
 const p=await ctx.newPage();p.setDefaultTimeout(6400);let errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url().slice(-65))});
 const size=async(w,h)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200)};
 const pic=async n=>{await p.waitForTimeout(260);await p.screenshot({path:dir+n+'.png'})};
 const tap=async s=>{await p.locator(s+':visible').first().tap();await p.waitForTimeout(125)};
 const a=n=>tap('[data-act="'+n+'"]'),r=n=>tap('[data-room="'+n+'"]'),x=()=>tap('header [aria-label="Close"]');
 const assertNoNotes=async()=>{assert.equal(await p.locator('.myNotes').count(),0);assert.equal(await p.locator('textarea[data-note]').count(),0);const text=await p.locator('body').innerText();assert(!/My notes|What did you notice\?|Keep your own notes|notebook/i.test(text),text)};
 try{
  await p.goto(target.startsWith("http")?target:"file://"+path.resolve(target));await p.evaluate(()=>document.fonts.ready);
  await p.locator('#newName').fill('A long gallery name in NYC');
  await a('start');for(let i of [0,2,4,6,1])await a('select:'+i);
  await a('hang');await p.waitForSelector('#loft canvas');await pic('begin');
  await r('build');await r('shop');await a('buy:0');await r('rotate');await pic('bench');await r('place');
  await r('walk');await r('open');await a('pause');await size(812,375);
  await a('talk:0');await p.waitForSelector('.conversation');await pic('ask');await a('listen:0');
  await assertNoNotes();await pic('typed');await a('offer:0:0');await pic('pitch');
  await a('pitch:0:0:0');await pic('sale');assert.equal(await p.locator('h2').textContent(),'Sold');await assertNoNotes();await x();await a('staff');await assertNoNotes();await a('group:2');await a('hire:1');await pic('team');await x();
  await a('fair');await a('attend');await r('reset');await r('booths');await pic('artists');await tap('.booths button');await pic('artist');
  await x();await size(320,568);await pic('smallfair');await r('exitfair');await a('exitfair');await pic('320');
  await a('story');await pic('chapter');await a('choice:1');await x();
  await tap('#when');await pic('end');await a('settle');await a('nextmonth');await p.reload();await a('resume');await a('staff');await assertNoNotes();
  assert.equal(await p.evaluate(()=>s.month),2);
  assert(!errors.length,errors.toString());console.log('PASS touch only. Curate, build, interview, note removal, sale, staff, fair, story, end month, reload. Engine:',wk?'WebKit':'Chrome');
 }catch(e){console.log(e.message.slice(-570),errors);await pic('failure');throw e}finally{await b.close()}
})().catch(()=>process.exit(1));
