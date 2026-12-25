
const {chromium,webkit}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const browser=await (process.env.WEBKIT_PATH?webkit.launch({executablePath:process.env.WEBKIT_PATH,headless:true}):chromium.launch({channel:'chrome',headless:true}));
 const errors=[];
 const run=async(style)=>{
   const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>{if(!r.failure().errorText.includes("ABORTED"))errors.push([r.url(),r.failure()])});
   await p.goto(process.argv[2]||'file://'+path.resolve('Content/Gallery/classic.html'));
   await p.evaluate(()=>{classicSession=true}); // Test accelerated campaign rules in the illustrated interface.
   const out=await p.evaluate((style)=>{
    const click=selector=>{let e=document.querySelector(selector);if(!e||e.disabled)throw Error(selector+' missing in '+(document.querySelector('h2')?.textContent||'room')+' '+(s?.month||0)+' '+(s?.day||0));e.click()};
    const a=k=>click(`[data-act="${k}"]`);const dismiss=()=>click('header [data-act="dismiss"]');
    a('mode:2');a('start');a('autopick');a('hang');
    const isSold=id=>Number.isInteger(id)&&Number(s.volumes?.[id]||0)>0;
    const stock=()=>unlocked(s).filter(w=>w&&Number.isInteger(w.id)&&!isSold(w.id)&&!s.wall.includes(w.id));
    const wallIds=()=>s.wall.filter(Number.isInteger);
    const reserved=slot=>Number.isInteger(s.wall[slot])&&promisedPiece(s,s.wall[slot]);
    const activeNeeds=()=>new Set(s.visitors.flatMap(v=>[v.focus,v.mate].filter(Number.isInteger)));
    const workScore=(w,ids=[])=>{
      const targetIds=new Set(ids);
      let score=(countBy(s,w.a)===1?120:countBy(s,w.a)===0?25:0)+(s.roster.includes(w.a)?10:0);
      for(const i of ids){
        const p=people[i];
        if(!p||!p.likes.includes(w.a))continue;
        score+=w.price<=p.cap?55:5;
      }
      for(const v of s.visitors){
        if(targetIds.has(v.id)&&people[v.id].likes.includes(w.a)&&w.price<=people[v.id].cap)score+=90;
        if(v.focus===w.id)score+=70;
        if(v.mate===w.id)score+=45;
      }
      return score-w.price/10000;
    };
    const chooseWork=(ids=[])=>{
      const fit=stock().filter(w=>ids.length===0||ids.some(i=>people[i]?.likes.includes(w.a)&&w.price<=people[i].cap));
      return fit.sort((x,y)=>workScore(y,ids)-workScore(x,ids)||x.id-y.id)[0]||stock().sort((x,y)=>workScore(y,ids)-workScore(x,ids)||x.id-y.id)[0];
    };
    const chooseSlot=()=>{
      const needs=activeNeeds();
      const holes=[0,1,2,3,4].filter(i=>s.wall[i]===null||s.wall[i]===undefined);
      if(holes.length)return holes[0];
      return [0,1,2,3,4].filter(i=>!reserved(i)).sort((x,y)=>{
        const wx=works[s.wall[x]],wy=works[s.wall[y]];
        const sx=(needs.has(s.wall[x])?1000:0)+(wx&&isSold(wx.id)?-100:0);
        const sy=(needs.has(s.wall[y])?1000:0)+(wy&&isSold(wy.id)?-100:0);
        return sx-sy||x-y;
      })[0];
    };
    const place=(id,preferred)=>{
      if(!Number.isInteger(id)||!works[id]||isSold(id)||s.wall.includes(id)||!unlocked(s).some(w=>w.id===id))return false;
      let slot=Number.isInteger(preferred)&&preferred>=0&&preferred<5&&!reserved(preferred)?preferred:chooseSlot();
      if(!Number.isInteger(slot)||reserved(slot))return false;
      a('works');
      const replace=`[data-act="replace:${slot}"]`,piece=`[data-act="piece:${slot}"]`,available=`[data-act="available:${id}"]`;
      if(document.querySelector(replace))a('replace:'+slot);
      else if(document.querySelector(piece)){a('piece:'+slot);a('replace:'+slot)}
      else if(document.querySelector(available))a('available:'+id);
      else throw Error('No collection action for wall '+slot+' and work '+id);
      a('swap:'+slot+':'+id);
      return s.wall[slot]===id;
    };
    const refill=()=>{
      for(let n=0;n<5;n++){
        const hole=[0,1,2,3,4].find(i=>s.wall[i]===null||s.wall[i]===undefined);
        if(hole===undefined)break;
        const w=chooseWork(s.visitors.map(v=>v.id));
        if(!w||!place(w.id,hole))break;
      }
    };
    const preparePair=(v)=>{
      if(!Number.isInteger(v.focus)||!Number.isInteger(v.mate)||isSold(v.focus)||isSold(v.mate))return;
      let fi=s.wall.indexOf(v.focus),mi=s.wall.indexOf(v.mate);
      if(fi!==-1&&mi!==-1&&Math.abs(fi-mi)===1)return;
      const pairs=[[0,1],[1,2],[2,3],[3,4]].filter(([x,y])=>!reserved(x)&&!reserved(y)).sort((a,b)=>{
        const as=(fi!==-1&&a.includes(fi)?1:0)+(mi!==-1&&a.includes(mi)?1:0);
        const bs=(fi!==-1&&b.includes(fi)?1:0)+(mi!==-1&&b.includes(mi)?1:0);
        return bs-as;
      });
      const pair=pairs[0];if(!pair)return;
      const position=(id,slot)=>{
        if(s.wall[slot]===id)return;
        if(!s.wall.includes(id)){place(id,slot);return}
        a('works');
        if(s.wall[slot]===null)a('replace:'+slot);
        else{a('piece:'+slot);a('replace:'+slot)}
        a('swap:'+slot+':'+id);
      };
      position(v.focus,pair[0]);position(v.mate,pair[1]);
    };
    const prepare=(v)=>{
      if(v.kind==='pair')preparePair(v);
      else if((v.kind==='hunt'||v.kind==='offer'||v.kind==='hold')&&Number.isInteger(v.focus)&&!s.wall.includes(v.focus)&&!isSold(v.focus))place(v.focus);
      if(v.kind==='browse'&&!wallIds().some(id=>compatible(s,v.id,works[id]))){
        const w=chooseWork([v.id]);if(w)place(w.id);
      }
    };
    for(let month=1;month<=12;month++){
      a('story');a('choice:'+(style===1?month%2:style===2?1:0));dismiss();
      if(month===1){a('works');a('submit');dismiss()}
      a('fair');a('attend');const f=s.booths[0];a('meet:'+f);a('pitchFair:'+f+':'+artists[f].want);a('exitfair');
      a('door');
      while(s.day<28){
        for(const v of [...s.visitors]){
          const i=v.id;
          prepare(v);refill();
          a('talk:'+i);
          if(v.kind==='favor'){a('favor:'+i);dismiss();refill();continue}
          if(v.kind==='hold'){a('pass:'+i);refill();continue}
          if(v.kind==='offer'){a('finishBid:'+i);dismiss();refill();continue}
          if(v.kind==='hunt'||v.kind==='pair'){if(!readyHang(s,v))throw Error('Incomplete pair '+JSON.stringify([s.wall,v.focus,v.mate]));a('match:'+i);dismiss();refill();continue}
          const w=s.wall.filter(Number.isInteger).map(k=>works[k]).find(w=>compatible(s,i,w));
          if(!w){a('pass:'+i);continue}
          const question=document.querySelector('.askBlock button');if(question)question.click();
          a('offer:'+i+':'+w.id);a('pitch:'+i+':'+w.id+':'+people[i].style);dismiss();
          refill();
        }
        if(s.day>12&&s.day<16&&month===1&&s.items.length===0){a('shop');a('buy:0');a('buy:2');dismiss()}
        if(s.day===20&&month===2){a('staff');a('group:2');a('hire:0');a('hire:1');dismiss()}
        advanceDay(s);housekeep();
      }
      for(let m of [...s.inbox])if(m.m===s.month&&!m.done&&m.buyer){
        a('mail');a('accept:'+m.id);refill();
      }
      if(document.querySelector('[data-act="dismiss"]'))dismiss();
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
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errors.push(e.message));await p.goto(process.argv[2]||'file://'+path.resolve('Content/Gallery/classic.html'));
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
