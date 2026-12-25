const assert=require('node:assert/strict'),fs=require('node:fs'),{webkit}=require('playwright-core');
const url=process.argv[2],live=process.argv.includes('--live');
if(!url)throw Error('Supply a test URL.');
(async()=>{
const browser=await webkit.launch({headless:true,executablePath:process.env.WEBKIT_PATH});
try{
 const page=await browser.newPage({viewport:{width:1390,height:860}});
 const failures=[],models=[];
 page.on('pageerror',e=>{failures.push(e.message);console.log(e.message)});
 page.setDefaultTimeout(17500);
 if(!live)await page.route('**/api/dialogue',r=>r.fulfill({status:200,json:{fallback:true}}));
 const act=async a=>{await page.locator('[data-act="'+a+'"]:visible').last().click();await page.waitForFunction(()=>!Bay.busy)};
 const say=async action=>{
  const index=await page.evaluate(x=>Bay.chat.options.findIndex(o=>o.action===x),action);
  assert(index>=0,'Missing action '+action);await act('say:'+index)
 };
 const record=async()=>{const r=await page.evaluate(()=>[Bay.chat?.source,Bay.chat?.decision.intent,Bay.chat?.line,Bay.chat?.decision.readiness]);models.push(r[0]);console.log(r.join(' / '))};
 const shot=async name=>{await page.waitForTimeout(330);await page.screenshot({path:'QA/proofs/harbor/'+name+'.png'})};
 await page.goto(url);await act('new');await act('begin');await act('go:gallery');await act('door');await act('chat:0');await record();
 await say('space');await record();await say('art');await record();await say('proof');await record();
 await act('price:0');await act('makeOffer:0');await record();await shot('negotiation');await act('acceptBid');await record();await act('sell');await shot('first-sale');
 assert.deepEqual(await page.evaluate(()=>[Bay.s.volumes[0],Bay.s.wall[0],Bay.s.saleBook.length,Bay.s.social[0].memory.purchases.length]),[1,null,1,1]);
 await act('works');await act('piece:0');await page.locator('[data-act^="hang:0:"]').first().click();assert(await page.evaluate(()=>Bay.s.wall[0]!==null));
 await act('map');await act('go:cafe');await act('counter');await act('order');await act('chat:25');await record();
 await act('say:1');await record();await shot('owen');await say('follow');await record();await act('dismiss');
 await act('map');await act('go:fair');await act('attend');await act('fairboard');await act('meet:4');await act('askArtist:4');await act('pitchArtist:4:0');assert(await page.evaluate(()=>Bay.s.roster.includes(4)));
 if(live){assert(models.includes('gpt-6-luna'));assert(models.includes('gpt-6.2-sol'))}
 assert.deepEqual(failures,[]);console.log('PASS booking, original removal, rehang, café conversation, fair agreement',models)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
