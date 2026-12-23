
const {chromium}=require('playwright-core'),path=require('path'),assert=require('node:assert/strict');
const file=process.argv[2]||'Content/Gallery/index.html',dir='QA/proofs/touch/';
require('node:fs').mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 const p=await b.newPage({viewport:{width:390,height:760},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const cdp=await p.context().newCDPSession(p);const errors=[];p.setDefaultTimeout(6500);
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const wait=t=>p.waitForTimeout(t);
 const tap=async sel=>{const thing=p.locator(sel).first();await thing.tap();await wait(128)};
 const a=k=>tap(`[data-act="${k}"]:visible`),r=k=>tap(`[data-room="${k}"]:visible`);
 const go=async (type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({id,x,y}))});
 const state=()=>p.evaluate(()=>world.state());
 const shot=async n=>{await wait(230);await p.screenshot({path:dir+n+'.png'})};
 const tapPinch=async (x,y,from,to,mx=0,my=0)=>{
  await go('touchStart',[[x-from,y],[x+from,y]]);
  for(let j=1;j<=10;j++){const w=from+(to-from)*j/10;await go('touchMove',[[x+mx*j/10-w,y+my*j/10],[x+mx*j/10+w,y+my*j/10]]);await wait(21)}
  await go('touchEnd');await wait(230);
 };
 try{
 await p.goto(file.startsWith('http')?file:'file://'+path.resolve(file));await p.evaluate(()=>document.fonts.ready);
 await a('start');await a('autopick');await a('hang');await p.waitForSelector('canvas');await wait(280);
 let start=await state();const joystick=await p.locator('.moveDisk').boundingBox();
 const x=joystick.x+joystick.width/2,y=joystick.y+joystick.height/2;
 await go('touchStart',[[x,y],[151,350]]);for(let i=1;i<=8;i++){await go('touchMove',[[x,y-41],[151+7*i,350]]);await wait(55)}await go('touchEnd');await wait(240);
 let walk=await state();console.log('walk + turn',walk.z,walk.yaw);assert(walk.z<start.z-.38&&walk.yaw>.26);
 await tapPinch(195,385,42,90);let zoom=await state();console.log('pinch',zoom.distance);assert(zoom.distance<3);
 await r('center');await r('build');await shot('plan1');
 await tapPinch(170,402,40,79,30,-15);let two=await state();console.log('plan',two.zoom,two.panX,two.panZ);
 assert(two.zoom>1.6&&Math.abs(two.panX)>.2);assert(!(await p.evaluate(()=>world.editing)));
 await r('center');await r('picture:3');await shot('editing');await r('place');await r('walk');await a('door');
 assert.equal(await p.locator('[data-room="open"]:visible').count(),0);
 await a('cycle');assert.equal(await p.locator('[data-act="cycle"]').innerText(),'2×');
 await a('pause');await a('pause');assert.equal(await p.evaluate(()=>s.speed),2);
 await a('talk:0');await p.waitForSelector('.conversation');await a('ask:0:art');await tap('.myNotes summary');
 const note=p.locator('textarea[data-note="0"]');await note.tap();await note.fill('Kitchen window light');
 await p.setViewportSize({width:390,height:420});await shot('keyboard');
 const input=await note.boundingBox();const ih=await p.evaluate(()=>window.visualViewport.height);console.log('notebook',input,ih);assert(input.y>=0&&input.y+input.height<=ih+1);
 await p.setViewportSize({width:390,height:760});await wait(220);await a('offer:0:0');await shot('offered');await a('pitch:0:0:0');
 assert.equal(await p.locator('h2').innerText(),'Sold');await tap('header [aria-label=Close]');
 await p.setViewportSize({width:812,height:375});await a('fair');await a('attend');await shot('fairWide');
 await r('reset');await r('booths');await shot('boothWide');await tap('.booths button');
 await shot('artistWide');await tap('header [aria-label=Close]');await p.setViewportSize({width:360,height:700});await shot('fairSmall');
 await r('reset');await r('exitfair');await a('exitfair');
 await p.reload();await a('resume');await a('staff');await tap('.myNotes summary');
 assert.equal(await p.locator('textarea[data-note="0"]').inputValue(),'Kitchen window light');
 assert.equal(await p.evaluate(()=>s.sold),1);assert.deepEqual(errors,[]);
 console.log('Passed 3D touch, dual input, build, talk, calendar controls, note persistence, sale and fair recovery.');
 }catch(e){console.log('QA issue',e.message.slice(-650),errors);await shot('stopped');throw e}finally{await b.close()}
})().catch(()=>process.exit(1))
