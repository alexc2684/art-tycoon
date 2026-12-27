// Standalone, supplemental WebGL check for machines that disallow new
// headless browser processes. Never changes the game or the official result.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const shared=require('./browser-common.cjs'),webTour=require('./web-tour.cjs'),firstSale=require('./web-career.cjs');

function sandbox(){
  const errors=[];
  function report(payload){parent.postMessage(payload,'*')}
  Object.assign(window,{__qaReport:report,__qaErrors:errors});
  addEventListener('error',e=>errors.push(e.message||'Resource error'),true);
  addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
  addEventListener('securitypolicyviolation',e=>errors.push('Blocked '+e.violatedDirective));
  const original=console.error;
  console.error=(...args)=>{errors.push(String(args[0]).slice(0,180));original.apply(console,args)};
  // Unique opaque iframe. There is no connection with the player's own save.
  const storage=new Map();
  Object.defineProperty(window,'localStorage',{value:{
    get length(){return storage.size},
    getItem:k=>storage.get(String(k))??null,key:i=>[...storage.keys()][i]??null,
    setItem:(k,v)=>storage.set(String(k),String(v)),removeItem:k=>storage.delete(String(k)),clear:()=>storage.clear()
  }});
}

function dashboard(html){
  const $=id=>document.getElementById(id);
  const frame=$('world'),notes=$('checks'),shots=$('shots'),status=$('status');
  let width=1440,height=810;
  function resize(){
    const scale=Math.min(1,$('slot').clientWidth/width,(innerHeight*.67)/height);
    frame.style.width=width+'px';frame.style.height=height+'px';
    frame.style.transform='scale('+scale+')';
    $('slot').style.height=height*scale+'px';
  }
  addEventListener('resize',resize);resize();
  addEventListener('message',event=>{
    if(event.source!==frame.contentWindow)return;
    const d=event.data;
    if(d.size){[width,height]=d.size;resize()}
    if(d.phase)status.textContent=d.phase;
    if(d.check||d.note){
      const line=document.createElement('li');
      line.className=d.note?'note':d.check.ok?'pass':'fail';
      line.textContent=d.note||((d.check.ok?'Pass · ':'Fail · ')+d.check.label+' — '+d.check.detail);
      notes.prepend(line);
      if(d.check)$('count').textContent=(d.count-d.fail)+' / '+d.count;
    }
    if(d.image){
      const el=document.createElement('figure'),img=document.createElement('img'),cap=document.createElement('figcaption');
      img.src=d.image;img.alt=d.caption;cap.textContent=d.caption;el.append(img,cap);shots.append(el);
    }
    if(d.done){
      status.textContent='Supplemental run complete · '+d.fail+' failed';
      status.className=d.fail?'fail':'pass';
      $('slot').hidden=true;
      // Release GPU resources and the in-memory save after the run.
      frame.remove();
    }
  });
  frame.srcdoc=html;
}

function build(input,output){
  const html=fs.readFileSync(input,'utf8');
  const hash=crypto.createHash('sha256').update(html).digest('hex');
  if(!html.includes('id="world"')||!html.includes('<head>'))throw Error('Expected the packaged Gallery Row document');
  const src=value=>typeof value==='function'?'('+value.toString()+')':JSON.stringify(value);
  const test={...shared,webTour,firstSale,career:html.includes('harborlight.alder.v2.1')};
  const members=Object.entries(test).map(([k,value])=>k+':'+src(value)).join(',');
  const before='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; connect-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data:; font-src data:"><script>('+sandbox.toString()+')();('+shared.observeAudio.toString()+')();</script>';
  const after='<script>const checks={'+members+',report:window.__qaReport,errors:window.__qaErrors};checks.webTour(checks);</script>';
  const inner=html.replace('<head>',()=>'<head>'+before).replace('</body>',()=>after+'</body>');
  const data=JSON.stringify(inner).replace(/</g,'\\u003c');
  const page=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Harborlight · Local WebGL checks</title>
<style>
:root{background:#142e2e;color:#fff4dc;font:16px system-ui;line-height:1.4}
body{max-width:1280px;margin:auto;padding:12px}h1{font:500 27px Georgia;margin:0}#count{float:right;color:#efcb7f}
p{color:#bcd5ca;font-size:14px;margin:4px 0 12px}#status{margin-bottom:8px}
#slot{overflow:hidden}iframe{border:0;display:block;transform-origin:top left}
ul{list-style:none;padding:0}li{padding:5px 2px;border-bottom:1px solid #ffffff28;font-size:14px;overflow-wrap:anywhere}
.fail{color:#ffb49f}.pass{color:#9ee4c4}.note{color:#efcb7f}
#shots{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
figure{margin:0;text-align:center}img{width:100%;max-height:420px;object-fit:contain}
</style>
<h1>Harborlight · WebGL checks <span id="count"></span></h1>
<p>Build ${hash.slice(0,12)} · Keep this tab visible. The test uses simulated actions and temporary storage. It does not grant release approval.</p>
<div id="status">Starting the packaged game…</div>
<div id="slot"><iframe id="world" title="Test copy of Gallery Row" sandbox="allow-scripts"></iframe></div>
<ul id="checks"></ul><h2>WebGL scene captures</h2><p>The frames below omit HTML controls. The checks above measure controls in the running page.</p>
<div id="shots"></div>
<script>(${dashboard.toString()})(${data});</script></html>`;
  output=output||path.resolve(__dirname,'../.quality/web/WebGL-'+hash.slice(0,12)+'-'+Date.now()+'.html');
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,page,{flag:'wx'});
  return {output,hash,career:test.career};
}
if(require.main===module){
  const input=process.argv[2]||path.resolve(__dirname,'../sandboxes/gallery-row/dist/Gallery-Row-3D.html');
  console.log(build(input,process.argv[3]).output);
}
module.exports={build};
