
const {chromium,webkit}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const browser=await (process.env.WEBKIT_PATH?webkit.launch({executablePath:process.env.WEBKIT_PATH,headless:true}):chromium.launch({channel:'chrome',headless:true}));
 const errors=[];
 const run=async(style)=>{
   const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure().errorText.includes("ABORTED"))errors.push([r.url(),r.failure()])});
   await p.goto(process.argv[2]||'file://'+path.resolve('Content/Gallery/index.html'));
   await p.evaluate(()=>{classicSession=true}); // Test accelerated campaign rules in the illustrated interface.
   const out=await p.evaluate((style)=>{
    const click=selector=>{let e=document.querySelector(selector);if(!e||e.disabled)throw Error(selector+' missing in '+(document.querySelector('h2')?.textContent||'room')+' '+(s?.month||0)+' '+(s?.day||0));e.click()};
    const a=k=>click(`[data-act="${k}"]`);const dismiss=()=>click('header [data-act="dismiss"]');
    a('mode:2');a('start');a('autopick');a('hang');
    for(let month=1;month<=12;month++){
      a('story');a('choice:'+(style===1?month%2:style===2?1:0));dismiss();
      if(month===1){a('works');a('submit');dismiss()}
      a('fair');a('attend');const f=s.booths[0];a('meet:'+f);a('pitchFair:'+f+':'+artists[f].want);a('exitfair');
      a('door');
      while(s.day<28){
        for(const v of [...s.visitors]){
          const i=v.id;
          const hang=(piece,slot)=>{
            if(s.wall[slot]===piece)return;
            a('works');
            if(s.wall.includes(piece)){a('piece:'+slot);a('replace:'+slot);a('swap:'+slot+':'+piece)}
            else {a('available:'+piece);a('swap:'+slot+':'+piece)}
          };
          if(v.kind==='hunt')hang(v.focus,1);
          if(v.kind==='pair'){hang(v.focus,0);hang(v.mate,1)}
          a('talk:'+i);
          if(v.kind==='favor'){a('favor:'+i);dismiss();continue}
          if(v.kind==='hold'){a('pass:'+i);continue}
          if(v.kind==='offer'){a('finishBid:'+i);dismiss();continue}
          if(v.kind==='hunt'||v.kind==='pair'){a('match:'+i);dismiss();continue}
          const w=s.wall.map(k=>works[k]).find(w=>compatible(s,i,w));
          if(!w){a('pass:'+i);continue}
          click('.askBlock button');
          a('offer:'+i+':'+w.id);a('pitch:'+i+':'+w.id+':'+people[i].style);dismiss();
        }
        if(s.day>12&&s.day<16&&month===1&&s.items.length===0){a('shop');a('buy:0');a('buy:2');dismiss()}
        if(s.day===20&&month===2){a('staff');a('group:2');a('hire:0');a('hire:1');dismiss()}
        advanceDay(s);housekeep();
      }
      a('mail');for(let m of [...s.inbox])if(m.m===s.month&&!m.done&&m.buyer)a('accept:'+m.id);dismiss();
      a('end');a('settle');if(s.state==='bankrupt')throw Error('Bankrupt month '+s.month);
      if(month<12)a('nextmonth');
    }
    return {state:s.state,sold:s.sold,rep:s.rep,roster:s.roster.length,cash:s.cash,end:ending(s),history:s.history.length,choices:s.choices.length};
   },style);
   assert.equal(out.state,'premier');assert.equal(out.end,style);assert.equal(out.history,12);assert.equal(out.choices,12);console.log('Hard campaign '+style,JSON.stringify(out));
   await p.reload();await p.locator('[data-act="resume"]').click();assert.equal(await p.locator('h2').innerText(),'Premier in NYC');await p.locator('[data-act="nextmonth"]').click();assert.equal(await p.evaluate(()=>s.month),13);await p.close()
 };
 try{
 await Promise.all([0,1,2].map(run));
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errors.push(e.message));await p.goto(process.argv[2]||'file://'+path.resolve('Content/Gallery/index.html'));
 const paths=await p.evaluate(()=>{
   classicSession=true;
   const a=k=>{const b=document.querySelector(`[data-act="${k}"]`);if(!b||b.disabled)throw Error(k);b.click()};
   a('mode:2');a('start');a('autopick');a('hang');a('door');a('talk:0');a('listen:0');a('offer:0:0');a('pitch:0:0:2');a('dismiss');
   const test=[];
   for(let j=0;j<2;j++){a('end');a('settle');a('choice:0');a('end');a('settle');test.push(s.state);if(j===0)a('nextmonth')}
   return [test,s.cash,s.contacts[0].lost];
 });console.log('Forced loss',paths);assert.equal(paths[0][1],'bankrupt');assert(paths[2]);
 const assets=await p.evaluate(async()=>Promise.all([...Array(96).keys()].map(i=>'w'+i).concat([...Array(48).keys()].map(i=>'p'+i),[...Array(24).keys()].map(i=>'v'+i)).map(async id=>{const x=new Image();x.src=art(id);await x.decode();return x.naturalWidth>0})));
 console.log('All art decoded',assets.length);assert(assets.every(Boolean));assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
