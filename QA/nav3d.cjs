require('node:fs').mkdirSync('QA/proofs',{recursive:true});
const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{let b=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await b.newPage({viewport:{width:1440,height:850}});p.setDefaultTimeout(6400);let errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(process.argv[2]||'file://'+path.resolve('Content/Gallery/classic.html'));
const step=(k)=>p.locator('[data-act="'+k+'"]').first().click(),r=k=>p.locator('[data-room="'+k+'"]').first().click(),esc=()=>p.keyboard.press('Escape');
await step('start');await step('autopick');await step('hang');await p.waitForSelector('#loft canvas');
await p.mouse.move(720,440);await p.mouse.down();await p.mouse.move(913,411,{steps:12});await p.mouse.up();assert(await p.evaluate(()=>world.state().yaw>1));
await p.keyboard.press('c');await r('build');await step('shop');await step('buy:2');await p.mouse.click(720,637);
assert(await p.locator('[data-room="place"]').isDisabled());await p.mouse.click(900,435);await r('place');
let a=await p.evaluate(()=>({...s.loft.furniture[2]}));assert.notEqual(a.x,-5.5);
await p.mouse.move(900,415);await p.mouse.down();await p.mouse.move(840,530,{steps:10});await p.mouse.up();
await r('place');assert.notEqual(await p.evaluate(()=>s.loft.furniture[2].z),a.z);
await r('picture:0');await r('place');await r('picture:0');await r('restore');assert(await p.evaluate(()=>!s.loft.furniture[4]));
await r('walk');await step('menu');await step('avatarMenu');await step('avatar:3');await p.waitForTimeout(210);await step('menu');await step('changeView');await p.waitForSelector('.room:visible');await step('menu');await step('changeView');await p.waitForSelector('#loft canvas');
console.log(await p.evaluate(()=>[s.loft,s.cash,world.state()]));assert.deepEqual(errs,[]);console.log('Rotation, blocked exit, drag, rehang and 2D/3D toggle passed');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
