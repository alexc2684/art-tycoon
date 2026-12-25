
// The guide is a real first sale. This path uses the visible controls only.
const {chromium,webkit}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const url=process.argv[2]||'file://'+path.resolve('Content/Gallery/classic.html'),mobile=process.argv.includes('phone'),wk=process.argv.includes('wk');
const folder='QA/proofs/first-'+(mobile?'phone':'desktop');
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const browser=await(wk?webkit.launch({executablePath:process.env.WEBKIT_PATH}):chromium.launch({channel:'chrome',headless:true}));
 const p=await browser.newPage({viewport:mobile?{width:390,height:780}:{width:1440,height:860},hasTouch:mobile,isMobile:mobile});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const click=async sel=>{const el=p.locator(sel+':visible').first();await(mobile?el.tap():el.click());await p.waitForTimeout(70)};
 const a=k=>click('[data-act="'+k+'"]');
 const pic=async n=>{await p.waitForTimeout(180);await p.screenshot({path:`${folder}/${n}.png`})};
 p.setDefaultTimeout(8500);
 try{
  await p.goto(url);await p.evaluate(()=>document.fonts.ready);
  await pic('goal');await a('start');await pic('select');
  await a('select:0');assert.match(await p.locator('.openingAdvice').innerText(),/1,700/);
  for(const id of [2,4,6,1])await a('select:'+id);
  await pic('five');await a('hang');await p.waitForSelector('canvas');await pic('first');
  await click('#firstShow .lessonNext');await pic('walk');await click('#firstShow .lessonNext');await p.waitForSelector('.conversation');
  await pic('ask');assert.equal(await p.locator('[data-act^="offer:"]').count(),0);
  await a('ask:0:art');await pic('answer');await a('ask:0:price');assert.match(await p.locator('.earlierClue').innerText(),/window/i);assert.equal(await p.locator('.askBlock').count(),0);await pic('budget');await a('offer:0:0');await pic('approach');await a('pitch:0:0:0');
  await pic('sale');assert.equal(await p.locator('h2').innerText(),'Sold');
  await a('dismiss');await pic('empty');await p.reload();await a('resume');await p.waitForSelector('canvas');await pic('resume');
  assert.equal(await p.evaluate(()=>s.wall[0]),null);await click('#firstShow .lessonNext');await pic('rehang');
  assert.equal(await p.locator('[data-act="swap:0:0"]').count(),0);
  await a('swap:0:3');await pic('replaced');await click('#firstShow .lessonNext');await pic('artists');
  assert.match(await p.locator('.results').innerText(),/1,700/);await a('dismiss');
  assert.equal(await p.locator('#firstShow:visible').count(),0);
  await a('works');await a('archive');assert.match(await p.locator('.soldRow').first().innerText(),/No. 6, Rear/);await pic('archive');
  await a('dismiss');await a('fair');await a('attend');await p.waitForSelector('[data-room=booths]');assert.deepEqual(errors,[]);
  console.log('PASS goal, curation, first interview, sale, empty frame, reload, replacement, artist comparison, archive, fair',mobile?'phone':'desktop');
 }catch(e){await pic('failure');throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
