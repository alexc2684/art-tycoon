const assert=require('node:assert/strict');
const {webkit}=require('playwright-core');

const target=process.argv[2];
if(!target)throw Error('Supply a test URL.');
const webkitPath=process.env.WEBKIT_PATH;

(async()=>{
  const browser=await webkit.launch({executablePath:webkitPath,headless:true});
  try{
  const context=await browser.newContext();
  await context.route('**/api/dialogue',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({fallback:true})}));
  const page=await context.newPage();page.setDefaultTimeout(9000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const act=key=>page.evaluate(key=>window.Bay.act(key),key);
  const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.Bay.s)));
  await page.goto(target,{waitUntil:'domcontentloaded'});
  await page.locator('[data-act="new"]').first().click();
  await page.locator('#newOwner').fill('Career QA');
  await page.locator('#newGallery').fill('Career QA Gallery');
  await page.locator('[data-act="begin"]').click();
  await page.waitForSelector('#loft canvas');

  await act('go:grocery');await act('order');
  assert.equal((await state()).fruit,true,'grocery order did not stock fruit');

  await act('journal');assert.match(await page.locator('[role="dialog"]').innerText(),/Journal/);
  await act('journal:artists');assert.match(await page.locator('[role="dialog"]').innerText(),/Journal/);
  await act('journal:town');assert.match(await page.locator('[role="dialog"]').innerText(),/Journal/);
  await act('dismiss');

  await act('go:gallery');await act('finish:wall:1');
  assert.equal((await state()).decor.wall,1,'wall finish was not applied');

  await page.evaluate(()=>{window.Bay.B.post(window.Bay.s,'QA',100000);window.Bay.s.rep=70;window.Bay.refresh();window.Bay.save()});
  await act('put:0');
  await page.locator('[data-room="place"]').click();
  await page.locator('[data-room="walk"]').click();
  assert.ok((await state()).loft.furniture[0],'bench was not placed');
  await act('hang:0:2');await act('door');await act('chat:0');await act('discuss:2');
  const studio=await page.evaluate(()=>Bay.chat.options.findIndex(o=>o.action==='studio'));
  assert(studio>=0,'no studio option after a rejection');
  await act('say:'+studio);await act('dismiss');await act('sleep');await act('wake');
  await page.reload();await page.locator('[data-act="resume"]').click();
  assert.equal((await state()).social[0].memory.experiences.length,1);
  await act('go:gallery');await act('door');await act('chat:0');
  assert.match(await page.locator('[role="dialog"]').innerText(),/studio.*Crosstown/s);
  await act('dismiss');await act('door');
  const beforeBoston=await state();
  await act('travel');await act('route:boston');await act('moveCity:boston:keep');
  let moved=await state();assert.equal(moved.city,'boston');assert(moved.branches.haven,'manager branch was not retained');
  await act('go:house1');await act('chat:59');assert.match(await page.locator('[role="dialog"]').innerText(),/Theo March/);
  await act('dismiss');
  await act('go:gallery');
  const persisted=await page.evaluate(()=>window.Bay.read(window.Bay.slot));
  assert.equal(persisted.city,'boston','Boston travel did not save');
  await act('travel');await act('route:haven');await act('moveCity:haven:visit');
  const back=await state();assert.equal(back.city,'haven');assert.deepEqual(back.wall,beforeBoston.wall,'layout did not return with the manager branch');assert.equal(back.decor.wall,beforeBoston.decor.wall);
  assert.deepEqual(back.loft.furniture,beforeBoston.loft.furniture);

  await act('travel');await act('route:boston');await act('sellBranch:boston');await act('closeBranch:boston');
  assert.equal(Object.hasOwn((await state()).branches,'boston'),false,'owned Boston lease was not sold');

  await act('travel');await act('route:chicago');await act('moveCity:chicago:keep');
  assert.equal((await state()).city,'chicago');
  await act('travel');await act('route:nyc');await act('sellLease:nyc');await act('moveCity:nyc:sell');
  assert.equal(Object.hasOwn((await state()).branches,'chicago'),false);
  assert.equal((await state()).city,'nyc','NYC move did not complete through Chicago');
  assert.deepEqual(errors,[],`browser errors: ${JSON.stringify(errors)}`);
  console.log('harbor-career.cjs passed: grocery, journal tabs, finishes, manager save/return, lease sale, Chicago -> NYC');
  await context.close();
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
