const {webkit}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
const dir='QA/proofs/harbor/';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
const browser=await webkit.launch({headless:true,executablePath:process.env.WEBKIT_PATH});
try{
for(const mobile of [false,true]){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1400,height:864},isMobile:mobile,hasTouch:mobile});
 const errors=[];page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text())}});
 page.on('response',r=>{if(r.status()>399)errors.push(r.url())});
 await page.route('**/api/dialogue',r=>r.fulfill({status:200,json:{fallback:true}}));
 page.setDefaultTimeout(10500);
 const act=async a=>{await page.locator('[data-act="'+a+'"]:visible').last().click();await page.waitForFunction(()=>!Bay.busy)};
 const shot=async name=>{await page.waitForTimeout(550);await page.screenshot({path:dir+(mobile?'phone-':'')+'cove-'+name+'.png'})};
 const wall=()=>page.evaluate(()=>Bay.s.wall.slice(0,3));
 await page.goto(process.argv[2]);
 await act('new');await act('begin');await act('go:gallery');await shot('room');
 console.log('Startup',await page.evaluate(()=>Bay.world?.state()));
 assert.equal(await page.evaluate(()=>Bay.world.state().gallery),'cove');
 assert.deepEqual(await wall(),[96,97,98]);
 await act('works');await shot('editor');
 await act('select:0');await act('select:2');assert.deepEqual(await wall(),[98,97,96]);
 await act('select:1');assert.deepEqual(await wall(),[98,96,97]);
 await act('unhang:1');assert.deepEqual(await wall(),[98,null,97]);
 await act('hang:1:96');assert.deepEqual(await wall(),[98,96,97]);
 await act('dismiss');await page.reload();await act('resume');await shot('after');
 assert.deepEqual(await wall(),[98,96,97]);assert.equal(await page.evaluate(()=>Bay.s.cash),1250);
 await act('door');await page.waitForTimeout(3100);await shot('visitors');
 await act('chat:0');await shot('conversation');await act('dismiss');
 await act('map');await act('go:town');await shot('town');
 await act('go:gallery');assert.deepEqual(await wall(),[98,96,97]);
 assert.deepEqual(errors,[]);await page.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
