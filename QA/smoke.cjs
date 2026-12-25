
require('fs').mkdirSync('QA/proofs',{recursive:true});const {chromium}=require('playwright-core'),path=require('path');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(9000);
 p.on('pageerror',err=>console.log("error",err));p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())});
 await p.goto('file://'+path.resolve(process.argv[2]||'Content/Gallery/classic.html'));await p.evaluate(()=>document.fonts.ready);
 const pic=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'QA/proofs/'+name+'.png',fullPage:true})};
 const click=async name=>p.locator(`[data-act="${name}"]`).first().click();
 const assertNoNotes=async()=>{if(await p.locator('.myNotes').count())throw new Error('My notes control is present');if(await p.locator('textarea[data-note]').count())throw new Error('My notes field is present');const text=await p.locator('body').innerText();if(/My notes|What did you notice\?|Keep your own notes|notebook/i.test(text))throw new Error('My notes copy is present');};
 await pic('home');await click('start');await click('autopick');await pic('pick');await click('hang');await pic('gallery');await click('door');await p.waitForTimeout(500);await pic('open');await click('talk:0');await p.waitForSelector('.conversation');await click('listen:0');await assertNoNotes();await click('offer:0:0');await pic('talk');await click('pitch:0:0:0');await pic('sale');await assertNoNotes();
 await p.locator('header [data-act=dismiss]').click();await click('staff');await assertNoNotes();await p.locator('header [data-act=dismiss]').click();await click('story');await pic('choice');await click('choice:0');await p.locator('header [data-act=dismiss]').click();await click('fair');await click('attend');await pic('fair');console.log("passed");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
