// Hit-test each physical picture and the exit at the default camera angle.
const {webkit}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await webkit.launch({executablePath:process.env.WEBKIT_PATH,headless:true});
 try{
 const p=await b.newPage({viewport:{width:1400,height:864}});p.setDefaultTimeout(7800);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(process.argv[2]);
 const act=async a=>p.locator('[data-act="'+a+'"]:visible').last().click();
 await act('new');await act('begin');await act('go:gallery');await p.waitForTimeout(750);
 for(const [x,title] of [[417,'Last Light'],[700,'Three Pears'],[942,'The Red Sail']]){
   await p.mouse.click(x,311);await p.waitForSelector('.bayPanel');const line=await p.locator('.bayPanel h2').innerText();assert.equal(line,title);console.log('Artwork',line);await act('dismiss')
 }
 const z=async()=>p.evaluate(()=>Bay.world.state().z);
 const start=await z();await p.keyboard.down('w');await p.waitForTimeout(920);await p.keyboard.up('w');
 console.log('Step',start,await z());assert(await z()<start-.25);
 await p.keyboard.press('r');await p.waitForTimeout(150);
 await p.keyboard.down('s');await p.waitForFunction(()=>Bay.s.outing==='town',null,{timeout:5500});await p.keyboard.up('s');console.log('Walked through to town');
 await act('go:gallery');await p.evaluate(()=>{Bay.B.post(Bay.s,'QA',8000);Bay.act('buyAct:space');Bay.act('dismiss')});assert.equal(await p.evaluate(()=>Bay.world.state().walls.length),4);console.log('Expanded the room');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
