require('node:fs').mkdirSync('QA/proofs',{recursive:true});

const {chromium}=require('playwright-core'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage({viewport:{width:1512,height:748}});p.setDefaultTimeout(5200);const errors=[];
p.on('pageerror',e=>errors.push(e.message));
try{
 const click=k=>p.locator(`[data-act="${k}"]`).first().click(),room=k=>p.locator(`[data-room="${k}"]`).first().click(),esc=()=>p.keyboard.press('Escape');
 await p.goto(process.argv[2]||'file://'+path.resolve('Content/Gallery/classic.html'));
 await p.evaluate(()=>{act('start');act('autopick');act('hang');s.month=2;act('fair');act('attend')});
 const snapshot=()=>p.evaluate(()=>[s.name,s.month,s.day,s.cash,s.meeting,s.fair,JSON.stringify(s.booths),s.roster.length]);
 const before=await snapshot();assert.equal(before[4],true);
 await p.keyboard.down('d');await p.waitForTimeout(720);await p.keyboard.up('d');await p.waitForTimeout(150);
 assert(await p.evaluate(()=>world.state().x>.2));await p.keyboard.press('r');
 assert(await p.evaluate(()=>Math.abs(world.state().x+.76)<.02));assert.deepEqual(await snapshot(),before);
 await p.keyboard.down('w');await p.waitForTimeout(390);await p.keyboard.up('w');await room('reset');
 assert.deepEqual(await snapshot(),before);await p.reload();await click('resume');await p.waitForSelector('.loft.atFair');assert.deepEqual(await snapshot(),before);
 await room('booths');await p.locator('.booths button').last().click();await p.locator('.speaker').waitFor();await esc();assert.deepEqual(await snapshot(),before);
 await room('reset');await p.waitForTimeout(260);await p.screenshot({path:'QA/proofs/fair-reset.png'});
 await p.locator('.actor-artist').first().click();await p.locator('.speaker').waitFor();assert.deepEqual(await snapshot(),before);
 console.log('Passed: Gowanus Works, movement, R, reset button, saved fair rejoin, direct booth meeting, walking up to artist. Same cost, day, opportunity, artists.',before);assert.deepEqual(errors,[]);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
