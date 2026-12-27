#!/usr/bin/env node
// Usage: node check.cjs GAME_DIR OUTPUT_DIR [APPROVED_PNG_DIR]
const fs=require('node:fs'),path=require('node:path');
const [gameDir,out,baseline]=process.argv.slice(2).map(p=>path.resolve(p));
if(!gameDir||!out)throw Error('Provide the game directory and the visual evidence directory.');
fs.mkdirSync(out,{recursive:true});
if(baseline&&fs.existsSync(baseline)&&fs.realpathSync(out)===fs.realpathSync(baseline))
  throw Error('The review directory must be separate from the baseline.');
const report={ok:false,renderer:'CPU · Three.js scene without HTML overlays',checks:[],shots:[],changed:[],frames:{}};
function check(name,ok,detail){report.checks.push({name,ok:Boolean(ok),detail})}
const round=n=>Math.round(n*1e4)/1e4;
const save=(file,data)=>fs.writeFileSync(path.join(out,file),data);

function measure(canvas,mask,names){
  const pixels=canvas.data(),w=canvas.width,n=mask.length;
  const objects=names.map(()=>({count:0,x0:w,y0:canvas.height,x1:-1,y1:-1}));
  let sum=0,sq=0,clipped=0,edges=0;
  for(let i=0,k=0;i<n;i++,k+=4){
    const luma=.21*pixels[k]+.72*pixels[k+1]+.07*pixels[k+2];
    sum+=luma;sq+=luma*luma;
    if(luma<4||luma>251)clipped++;
    if(i%w&&Math.abs(pixels[k+1]-pixels[k-3])>24)edges++;
    if(!mask[i])continue;
    const o=objects[mask[i]-1],x=i%w,y=(i/w)|0;
    o.count++;o.x0=Math.min(o.x0,x);o.y0=Math.min(o.y0,y);
    o.x1=Math.max(o.x1,x);o.y1=Math.max(o.y1,y);
  }
  const mean=sum/n;
  return {luma:round(mean),contrast:round(Math.sqrt(Math.max(0,sq/n-mean*mean))),
    clipped:round(clipped/n),edges:round(edges/n),
    visible:Object.fromEntries(names.map((name,i)=>[name,objects[i]]).filter(([,o])=>o.count))};
}

async function compare(file,canvas,{loadImage,createCanvas}){
  const ref=path.join(baseline,file);
  if(!fs.existsSync(ref))return {ok:false,detail:'Approved image missing'};
  const img=await loadImage(fs.readFileSync(ref));
  const w=canvas.width,h=canvas.height;
  if(w!==img.width||h!==img.height)return {ok:false,detail:'Reference dimensions differ'};
  const refCanvas=createCanvas(w,h);
  refCanvas.getContext('2d').drawImage(img,0,0);
  const a=refCanvas.data(),b=canvas.data();
  const tilesWide=Math.ceil(w/48),tiles=new Uint16Array(tilesWide*Math.ceil(h/48));
  const diff=createCanvas(w,h),pixels=diff.data();
  let changed=0,sum=0,peak=0;
  for(let i=0;i<w*h;i++){
    const k=i*4,r=Math.abs(a[k]-b[k]),g=Math.abs(a[k+1]-b[k+1]),blue=Math.abs(a[k+2]-b[k+2]);
    sum+=r+g+blue;
    const hot=Math.max(r,g,blue)>24;
    if(hot){
      changed++;
      const tile=Math.floor((i%w)/48)+Math.floor(i/w/48)*tilesWide;
      peak=Math.max(peak,++tiles[tile]);
    }
    const grey=Math.round((b[k]+b[k+1]+b[k+2])*.107);
    pixels[k]=hot?255:grey;pixels[k+1]=hot?70:grey;pixels[k+2]=hot?30:grey;pixels[k+3]=255;
  }
  const ratio=changed/(w*h),mae=sum/(w*h*3);
  const ok=ratio<=.003&&mae<=1.25&&peak<=414;
  if(!ok)save('diff-'+file,diff.toBuffer('image/png'));
  return {ok,detail:round(ratio*100)+'% changed · mean Δ '+round(mae)+' · peak 48px tile '+peak,
    changedPixels:changed,meanAbsoluteError:round(mae),worstTilePixels:peak};
}

async function suite(){
  const rt=await require('./runtime.cjs')(gameDir);
  const {game:g,T,render,createCanvas}=rt;
  const names=['Player','Bob','Andy','Julia','Ethan','Last Light','Three Pears','The Red Sail'];
  const roots=names.slice(0,5).map(name=>g.scene.getObjectByName(name));
  roots.push(...g.rooms.gallery.frames.map(f=>f.root));
  const tags=new Map(roots.map((o,i)=>[o,i+1]));
  const tag=o=>{for(let p=o;p;p=p.parent)if(tags.has(p))return tags.get(p);return 0};
  check('Cast and gallery roots',roots.length===8&&roots.every(Boolean)&&tags.size===8,
    names.map((name,i)=>roots[i]?name:name+' missing').join(', '));
  const sheet=createCanvas(1890,2190),ctx=sheet.getContext('2d');
  ctx.fillStyle='#143530';ctx.fillRect(0,0,sheet.width,sheet.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';

  // Required objects are checked against depth-tested sample IDs. A correct
  // scene graph with an occluded actor or invisible material can still fail.
  async function shot(name,required,angle){
    const portrait=name.startsWith('portrait'),w=portrait?450:1024,h=portrait?974:576;
    const cam=g.cam.clone();
    if(angle){
      const [eye,aim,fov]=angle;
      cam.position.set(...eye);cam.lookAt(...aim);cam.fov=fov;cam.updateProjectionMatrix();
    }
    const {canvas,mask}=render(g.scene,cam,w,h,tag);
    const file=name+'.png',index=report.shots.length;
    save(file,canvas.toBuffer('image/png'));report.shots.push(file);
    const data=measure(canvas,mask,names);
    report.frames[name]=data;
    const {contrast,luma,edges,clipped}=data;
    check(name+' / exposure and detail',luma>28&&luma<239&&contrast>18&&edges>.003&&clipped<.24,
      'Mean '+luma+' · contrast '+contrast+' · edges '+edges+' · clipped '+clipped);
    for(const [who,minFraction] of Object.entries(required)){
      const o=data.visible[who],id=names.indexOf(who);
      const coverage=(o?.count||0)/(w*h);
      const safe=o&&o.x0>1&&o.y0>1&&o.x1<w-2&&(angle||o.y1<h-2);
      let face=true;
      if(id<5&&roots[id]){
        const point=roots[id].localToWorld(new T.Vector3(0,1.635,.05)).project(cam);
        const px=Math.round((point.x+1)*w/2),py=Math.round((1-point.y)*h/2);
        face=point.z>-1&&point.z<1&&px>=3&&px<w-3&&py>=3&&py<h-3&&mask[py*w+px]===id+1;
      }
      check(name+' / '+who,coverage>=minFraction&&safe&&face,
        round(coverage*100)+'% visible, minimum '+round(minFraction*100)+'%'+(!safe?' · missing or touches edge':'')+(!face?' · head occluded':''));
    }
    if (name==='gallery'||name==='portrait-gallery'){
      // Render a second ID buffer without the player to distinguish occlusion from framing.
      const shown=roots[0].visible;
      let clear;
      try { roots[0].visible=false;clear=render(g.scene,cam,w,h,tag).mask; }
      finally { roots[0].visible=shown; }
      const lost=[0,0,0];
      for(let i=0;i<clear.length;i++)if(clear[i]>=6&&mask[i]===1)lost[clear[i]-6]++;
      check(name+' / unobstructed exhibition',lost.every(n=>n===0),
        lost.map((n,k)=>names[k+5]+' · '+n+' pixels hidden by player').join(', '));
    }
    if(baseline){
      try{data.comparison=await compare(file,canvas,rt)}
      catch(e){data.comparison={ok:false,detail:String(e.message)}}
      check(name+' / baseline',data.comparison.ok,data.comparison.detail);
      if(!data.comparison.ok)report.changed.push(file);
    }
    const last=index>=12,cell=last?315:630;
    const x=last?(index-12)*cell:index%3*cell,y=last?1560:Math.floor(index/3)*390;
    const scale=Math.min((cell-18)/w,(last?581:344)/h);
    ctx.drawImage(canvas,x+(cell-w*scale)/2,y+9,w*scale,h*scale);
    ctx.fillStyle='#fff0d2';ctx.font='bold 18px Arial';
    ctx.fillText(name.replaceAll('-',' '),x+13,y+(last?615:378));
  }
  const advance=n=>{for(let i=0;i<n;i++)g.update(1/40)};
  const enter=id=>{g.visit(id);advance(400);if(g.place!==id||g.entry)throw Error('Could not enter '+id)};
  const back=()=>{g.action('back');g.reset();advance(16)};
  advance(32);
  await shot('entry',{Player:.003,Bob:.002,Andy:.001});
  g.action('map');advance(1);
  await shot('map',{Player:.0005,Bob:.0005,Andy:.0005});
  g.action('back');g.visit('steps');advance(250);
  await shot('steps',{Player:.006});
  g.reset();advance(20);
  await shot('bob',{Bob:.045},[[-7.48,1.51,8.38],[-9.37,1.09,5.58],43]);
  await shot('andy',{Andy:.04},[[-.2,1.46,6.88],[1.35,1.086,3.86],43]);
  g.resize(450,974);advance(12);
  await shot('portrait',{Player:.002});
  g.resize(1024,576);enter('gallery');
  await shot('gallery',{Player:.03,'Last Light':.009,'Three Pears':.009,'The Red Sail':.009});
  g.orbit(-Math.PI,0);advance(15);
  await shot('gallery-out',{Player:.02});
  back();enter('cafe');
  await shot('cafe',{Player:.025,Julia:.003});
  await shot('julia',{Julia:.035},[[0,1.51,.697],[.574,1.48,-1.733],37]);
  back();enter('insurance');
  await shot('insurance',{Player:.025,Ethan:.003});
  await shot('ethan',{Ethan:.035},[[.08,1.56,.78],[-.59,1.462,-1.705],37]);
  back();g.resize(450,974);g.action('map');advance(1);
  await shot('portrait-map',{Player:.0002,Bob:.0002,Andy:.0002});
  g.action('back');g.visit('steps');advance(250);
  await shot('portrait-steps',{Player:.004});
  g.reset();enter('gallery');
  await shot('portrait-gallery',{Player:.018,'Last Light':.006,'Three Pears':.006,'The Red Sail':.006});
  g.orbit(-Math.PI,0);advance(15);
  await shot('portrait-gallery-out',{Player:.018});
  back();enter('cafe');
  await shot('portrait-cafe',{Player:.018,Julia:.002});
  back();enter('insurance');
  await shot('portrait-insurance',{Player:.018,Ethan:.002});
  save('sheet.jpg',sheet.toBuffer('image/jpeg',93));
  check('Required views',report.shots.length===18,'Captured '+report.shots.length+' of 18 views');
  if(baseline){
    const extra=fs.readdirSync(baseline).filter(f=>f.endsWith('.png')&&!f.startsWith('diff-')&&!report.shots.includes(f));
    check('Reference coverage',!extra.length,extra.length?'Unmatched references '+extra.join(', '):'All reference views present');
  }
}
suite().catch(e=>check('Rendering',false,String(e.stack||e))).finally(()=>{
  report.ok=report.checks.every(c=>c.ok);
  save('result.json',JSON.stringify(report,null,2)+'\n');
  for(const c of report.checks.filter(x=>!x.ok))console.error(c.name+' — '+c.detail);
  console.log(report.shots.length+' views · '+report.checks.length+' checks · '+(report.ok?'PASS':'FAIL'));
  if(!report.ok)process.exitCode=1;
});
