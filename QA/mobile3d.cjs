require('node:fs').mkdirSync('QA/proofs',{recursive:true});

const {chromium}=require('playwright-core'),path=require('path');
(async()=>{
let b=await chromium.launch({channel:"chrome",headless:true});
try{
let p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});p.setDefaultTimeout(4300);p.on('pageerror',e=>console.error(e.message));
const shot=async n=>{await p.waitForTimeout(540);await p.screenshot({path:'QA/proofs/m-'+n+'.png'})};
const a=k=>p.locator('[data-act="'+k+'"]').first().tap(),r=k=>p.locator('[data-room="'+k+'"]').first().tap();
await p.goto(process.argv[2]||'file://'+path.resolve('Content/Gallery/classic.html'));
await a('start');await a('autopick');await a('hang');await shot('arrival');
await r('build');await shot('plan');await r('picture:1');await shot('moving');await r('cancel');await r('walk');await a('door');await p.waitForTimeout(2000);await shot('open');await a('talk:0');await p.waitForSelector('.conversation');await shot('talk');await p.keyboard.press("Escape");
await p.setViewportSize({width:844,height:390});await shot('wide');
console.log(await p.evaluate(()=>world.state()));
}finally{await b.close()}
})().catch(e=>{console.log(e);process.exit(1)})
