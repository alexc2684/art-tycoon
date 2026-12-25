
const {chromium,webkit}=require('playwright-core'),path=require('node:path'),fs=require('node:fs');
const target=process.argv[2]||'Content/Gallery/classic.html',out=process.argv[3]||'before';
const ww=process.argv.includes('wk'),dest='QA/proofs/'+out;
fs.mkdirSync(dest,{recursive:true});
(async()=>{
 const b=await (ww?webkit.launch({executablePath:process.env.WEBKIT_PATH||undefined,headless:true}):chromium.launch({channel:'chrome',headless:true}));
 try{
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:760},deviceScaleFactor:1.2});
 p.setDefaultTimeout(8000);p.on('pageerror',e=>console.log('error',e.message));await p.goto(target.startsWith('https')?target:'file://'+path.resolve(target));
 await p.evaluate(()=>document.fonts.ready);
 const pic=async (n)=>{await p.waitForTimeout(220);await p.screenshot({path:dest+'/'+n+'.png'})};
 const press=async n=>p.locator('[data-act="'+n+'"]').first().tap();
 await pic('title');await press('start');await press('autopick');await pic('pick');await press('hang');await p.waitForSelector('canvas');await pic('phone');
 await p.evaluate(()=>{hire(s,0);hire(s,1);act('door');s.speed=0;for(let i=0;i<6;i++)advanceDay(s);refresh()});
 for(let [w,h] of [[320,568],[360,640],[390,730],[430,841],[568,320],[667,320],[780,360],[844,390],[932,430],[768,1024],[1024,768],[1440,900]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);
  const data=await p.evaluate(()=>{
    const $=sel=>document.querySelector(sel);
    const bounds=sel=>{const b=$(sel)?.getBoundingClientRect();return b?[b.x,b.y,b.width,b.height].map(Math.round):[]};
    const over=[...document.querySelectorAll('button,.loft,.outside,.hud,.dock,.moveDisk')].filter(t=>{
      const b=t.getBoundingClientRect();return b.width&&(b.left<-.01||b.right>innerWidth+.01||b.bottom>innerHeight+.2||b.top<-.01)
    });
    return {invalid:over.map(el=>el.className),size:[innerWidth,innerHeight],hud:bounds('.hud'),dock:bounds('.dock'),play:bounds('.outside'),pause:bounds('[data-act=pause]'),vis:bounds('.galleryGuests'),joy:bounds('.moveDisk'),page:[document.body.scrollWidth,document.body.scrollHeight]};
  });
  if(data.invalid.length || data.page[0]>w+1 || data.page[1]>h+1 || data.pause[2]<42)throw Error(JSON.stringify(data));
  console.log(w+'×'+h+' fits');if(w!==1440)await pic('play'+w)
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
