'use strict';
// The deployed night edition contains game code and art newer than the checkout.
// Rebuild the menu, controller and dialogue against that exact, verified release.
// node sandboxes/gallery-row/QA/reconcile.cjs .quality/release/baseline.html .quality/release/reconciled.html
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {gzipSync,gunzipSync}=require('node:zlib');
const esbuild=require('esbuild');
const {sdkGzip}=require('./quarry.cjs');
const source=name=>fs.readFileSync(path.join(__dirname,'../World/quarry',name),'utf8');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const baseline='e9863b542fe12b99053b488899be9a6f9b5e28e3dba49c81cae69c88c4d17e5c';

function unique(text,marker){
 const i=text.indexOf(marker);
 if(i<0||i!==text.lastIndexOf(marker))throw Error('Expected one release marker: '+marker.slice(0,50));
 return i
}
function section(text,from,to){
 const start=unique(text,from),end=unique(text,to);
 assert(start<end,'Unexpected order of release markers');
 return text.slice(start,end)
}
function replace(text,marker,value){
 const i=unique(text,marker);
 return text.slice(0,i)+value+text.slice(i+marker.length)
}

// Keep the reply controls in sync with the standalone game while retaining
// the night edition's suggestions. Allow extra time for account verification.
function dialogueUI(){
 const ui=source('conversation-ui.js');
 const body=replace(ui.slice(unique(ui,'export function composer(')),'ms=3000','ms=14000');
 const bundle=`const {composer:Fp,status:k0,requestLine:dy,pendingLine:Bp}=(()=>{
  const suggestions=(...args)=>kp(...args);
  ${body.replace(/^export /gm,'')}
  return {composer,status,requestLine,pendingLine}
 })();`;
 return esbuild.transformSync(bundle,{minify:true,target:'es2021'}).code
}

// Share the API's guard, including the night edition's extra resident Eric.
function dialogueGuard(){
 const guard=source('line-check.mjs').replace(/^export /gm,'');
 return esbuild.transformSync(`const Tp=(()=>{${guard};return validLine})();`,{minify:true,target:'es2021'}).code
}

// Use the complete shared turn controller. The night build supplies its own
// residents, extra pub topics, voice profiles and language interpreter.
function dialogueTurns(){
 const perceptions=esbuild.buildSync({
  entryPoints:[path.join(__dirname,'../World/quarry/awareness.js')],bundle:true,
  format:'iife',globalName:'awareness',target:'es2021',write:false,minify:true
 }).outputFiles[0].text;
 const turns=replace(source('conversation.js').replace(/^import .*;$/gm,'').replace(/^export /gm,''),
  'const pubLines={};','const pubLines=M0;');
 const bundle=`const {prepareTurn:xc,validConversation:Lp,lastReply:Dp,beginConversation:Cr,
  suggestions:kp,invitesToBrowse:I0}=(()=>{
  const PEOPLE=ke,PITCH=po,voices=T0,interpret=A0,validLine=Tp;
  ${turns}
  return {prepareTurn,validConversation,lastReply,beginConversation,suggestions,invitesToBrowse}
 })();`;
 return perceptions+esbuild.transformSync(bundle,{minify:true,target:'es2021'}).code
}

// Capture the same line the HUD presents, before the nearest-table filter.
// Check a beat only once. Walking into range halfway through cannot create a witness.
function pubSpeech(html){
 const line='c?B_[Math.floor(r.elapsed/50.4)%2*4+p]:r.lines[f<6?p:p+4]';
 const marker='let g=Math.hypot(t.x-(u.x+d.x)/2,t.z-(u.z+d.z)/2);';
 html=replace(html,'line:'+line,'line:beat.line');
 return replace(html,marker,`const beat={id:y.id,with:y===h?l.id:h.id,line:${line},key:h.id+":"+l.id+":"+Math.floor(r.elapsed/4.2)};
  if(r.lastKey!==beat.key){r.lastKey=beat.key;awareness.listen(e,beat)}
  ${marker}`)
}
function dialoguePanel(book){
 const talk=section(book,' talk(id,',' completedTurn(out){');
 const aliases=`const PEOPLE=ke,beginConversation=Cr,portfolioQuestion=jp,lastReply=Dp,
  panel=Gt,status=k0,buttons=bn,btn=Ie,line=Ec,composer=Fp,esc=Je,rows=cn,primary=Jt,
  firstName=De,completed=hi,small=Cn;`;
 const code=esbuild.transformSync('class Chat {'+talk.replace('{','{'+aliases)+'}',{minify:true,target:'es2021'}).code;
 return code.slice(code.indexOf('{')+1,code.lastIndexOf('}'))
}

function controller(old){
 // Scope the source modules inside mount. Import the deployed Career (including
 // migrations), journal, conversations and town directly from the game closure.
 const modules=source('cloud.js').replace(/^import .*;$/gm,'').replace(/^export /gm,'');
 const desk=source('desk.js');
 let mount=desk.slice(unique(desk,'export function mount(')).slice('export '.length);
 mount=replace(mount,'view=sim.view();','game.setTime(sim.s.minute);view=sim.view();');
 mount=replace(mount,"['clock','speed','wait']","['clock','speed','wait','evening']");
 mount=replace(mount,"'3','4'].includes(k)","'3','4','5'].includes(k)");
 // Retain the live HUD, including Sunset, Night, To pub and overheard lines.
 // Only its three cached labels are mutable in the surrounding scope.
 const hud=section(old,'function Ye(){','document.addEventListener("click"')
  .replace('Open the clock to export a copy','Open the clock to retry')
  .replace('Calendar, speed, ledger and saves (T)','Calendar, settings and saves (T)');
 mount=replace(mount,section(mount,'function hud(){',"document.addEventListener('click'"),`
  function hud(){
   const i=game,e=folio,t=actions,n=almanac,s=nudge,o=sim,C=town,ue=clockButton,
    c=saveIssue,_=paused,w=message,A=fade;
   let b=lastTime,m=lastHUD,v=lastHint;
   ${hud}
   Ye();lastTime=b;lastHUD=m;lastHint=v
  }`);
 const code=`function c2(input){
  const Career=yo,Journal=Cc,Town=f0,btn=Ie,primary=Jt,panel=Gt,buttons=bn,esc=Je,
   dollars=ot,time=is,$=Hn,seed=r2,bindPortfolio=X_,choosePage=$p,PEOPLE=ke,
   firstName=De,keepsake=Ac,days=_0,
   optedIn=Up,setPreference=Op,supportsLive=vc,pendingLine=Bp,requestLine=dy,beginConversation=Cr,prepareTurn=xc;
  ${modules}
  ${mount}
  return mount(input)
 }`;
 const define={__AUTH_GZIP__:JSON.stringify(sdkGzip()),__GALLERY_URL__:'nightConfig.url',__GALLERY_KEY__:'nightConfig.key'};
 return esbuild.transformSync(code,{define,minify:true,target:'es2021'}).code.replace(/<\/script/gi,'<\\/script')
}

// The live build is already larger than 7 MiB. Pack the game as a whole,
// without touching any scene data, shader text or embedded media. A classic
// script preserves the original scope and script semantics.
function packGame(script,config){
 const call=config.slice(2,-'</script>'.length);
 assert(script.endsWith(call),'Unexpected game initializer');
 const code=script.slice(0,-call.length);
 const data=gzipSync(Buffer.from(code),{level:9}).toString('base64');
 assert(gunzipSync(Buffer.from(data,'base64')).equals(Buffer.from(code)),'Game compression failed');
 return `(async (nightConfig)=>{
  try{
   const bytes=Uint8Array.from(atob("${data}"),c=>c.charCodeAt(0));
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
   const source=await new Response(stream).arrayBuffer();
   const url=URL.createObjectURL(new Blob([source,"("+JSON.stringify(nightConfig)+");"],{type:"text/javascript"}));
   try{
    await new Promise((resolve,reject)=>{
     const script=document.createElement("script");
     script.onload=resolve;script.onerror=reject;script.async=false;script.src=url;
     document.head.appendChild(script)
    })
   }finally{URL.revokeObjectURL(url)}
  }catch{
   document.querySelector("#intro p").textContent="Could not open Alder Cove. Reload in a current WebGL 2 browser."
  }
 })${call}`
}

function reconcile(bytes){
 assert(hash(bytes)===baseline,'Unknown production HTML. Reconcile the new release before proceeding.');
 const original=bytes.toString('utf8');
 // Preserve the wrapper's original public configuration. Never place the
 // project URL or key in source, diagnostic messages or command-line flags.
 const config=original.match(/\}\)\(\{"url":"(https:\/\/[a-z0-9-]+\.supabase\.co)","key":"sb_publishable_[\w-]+"\}\);<\/script>/);
 assert(config,'Missing hosted configuration');
 const template=source('index.html'),css=source('career.css');
 const csp=template.match(/<meta http-equiv="Content-Security-Policy"[^>]+>/)[0];
 const styles=section(css,'#folio p strong{','#folio .notes{')+css.slice(unique(css,'/* Title screen'));
 let html=original.replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/,()=>csp.replace('@@CLOUD@@',config[1]));
 html=replace(html,section(html,'#folio .cloud-form{','</style>'),styles);
 const grid='#folio .reply-grid{display:grid;';
 html=replace(html,section(html,'#folio .dialog-status{',grid),section(css,'#folio .dialog-status{',grid));
 html=replace(html,'<body>','<body data-cloud="required">');
 html=replace(html,'<input hidden id="restore" type="file" accept=".json,application/json">','');
 html=replace(html,section(html,'var galleryCloud=(()=>','(()=>{function bp('),'');
 const old=section(html,'function c2(i){','function h2(s){');
 html=replace(html,old,controller(old));
 // Only a signed-in campaign reaches the composer. Respect an explicit opt-out.
 html=replace(html,'function vc(){return false}', 'function vc(){return location.protocol==="https:"}');
 html=replace(html,'window.localStorage.getItem(Np)==="1"', 'window.localStorage.getItem(Np)!=="0"');
 html=replace(html,section(html,'function Fp(i,e,t,n)','var P0={bob:'),dialogueUI());
 html=replace(html,section(html,'var Sp=i=>(i.toLowerCase().normalize("NFKD")','var Cp=new Set(["social","repeat"'),dialogueGuard());
 const cat=source('lines.js').match(/line\('cat','You have a cat\?','([^']+)'/);
 assert(cat,'Missing Ethan pet reply');
 html=replace(html,section(html,'"Theordore. Five years together','"His cat Theordore naps'),JSON.stringify(cat[1])+',');
 html=replace(html,section(html,'var Cp=new Set(["social","repeat"','var Np="harborlight.dialogue.live"'),dialogueTurns());
 html=pubSpeech(html);
 html=replace(html,'completedTurn(e){if(!e)return null;', 'completedTurn(e){if(!e)return null;if(e.clarification)return this.talk(e.id,e.clarification);');
 html=replace(html,`'<section class="work-slide">'`,`'<section class="work-slide" data-work="'+Je(f)+'">'`);
 html=replace(html,'kt(p.description)',`(awareness.caption(p)?'<p class="artist-comment">“'+Je(awareness.caption(p))+'”</p>':kt(p.description))`);
 html=replace(html,'"portfolio",d),start:h}', '"portfolio",d),start:h,artist:e}');
 const book=source('book.js');
 html=replace(html,section(html,'talk(e,t="",n=!1){','completedTurn(e){'),dialoguePanel(book));
 html=replace(html,section(html,'case"approached":','case"chat":return i.talk(s);'),'case"approached":');
 // The calendar's evening and wait actions remain in the night edition.
 const controls=section(book,"label('Cloud saves')","receipt('Cash',dollars(s.cash))").trim().replace(/\+$/,'');
 const tail=section(book,"buttons(btn('menu','Main menu'))",",'','narrow','Alder Cove · Calendar')");
 const evening='Cn("The Copper Harp fills up at 6 pm.';
 html=replace(html,evening,`((label,esc,status,buttons,primary,btn)=>${controls})(An,Je,e,bn,Jt,Ie)+${evening}`);
 html=replace(html,section(html,'An("Save & load")',',"","narrow","Alder Cove \\xB7 Calendar")'),
  `((buttons,btn)=>${tail})(bn,Ie)`);
 html=replace(html,section(html,'case"new":return Gt("Start a new gallery?"','}return h("That action is no longer available.'),'');
 html=replace(html,section(html,'function qp(i,e,t=xp){','var ln="#283b34"'),'');
 html=replace(html,',xp="harborlight.alder.v2.1"','');

 const scripts=text=>Array.from(text.matchAll(/<script>([\s\S]*?)<\/script>/gi),m=>m[1]);
 const output=scripts(html);
 assert(output.length===2&&output[0]===scripts(original)[0],'Embedded assets changed');
 assert(html.includes(config[0]),'Hosted configuration changed');
 for(const script of output){
  try{new vm.Script(script)}catch{throw Error('Invalid JavaScript in the reconciled release')}
 }
 for(const marker of ['function c2(','Wait until 6 pm','travel:tavern','overheard()','t.people.eric','t.art.cloth',
  't.rules.night===20','window.shopSongs','title-screen','gallery_saves','save-status','data-cloud="required"',
  'New Game','Load Game','slot:','cloud:verify','cloud:unlock','/api/beta','harborlight.dialogue.live','/api/dialogue','data-reply','replyText','typing-dots']){
  assert(html.includes(marker),'Missing release marker: '+marker)
 }
 for(const marker of ['galleryCloud.attach','cloudDesk.','harborlight.alder.v2.1','confirmNew','id="restore"','__AUTH_GZIP__','Conversation complete','class="typing" role="status"']){
  assert(!html.includes(marker),'Stale release marker: '+marker)
 }
 if(Buffer.byteLength(html)>7*1024*1024){
  html=replace(html,output[1],packGame(output[1],config[0]));
  const packed=scripts(html);
  assert(packed.length===2&&packed[0]===output[0]&&html.includes(config[0]),'Game wrapper changed the assets or config');
  try{new vm.Script(packed[1])}catch{throw Error('Invalid release loader')}
 }
 assert(Buffer.byteLength(html)<=7*1024*1024,'Reconciled game exceeds 7 MiB');
 return html
}

if(require.main===module){
 const [, ,input,output]=process.argv;
 if(!input||!output)throw Error('Usage: node sandboxes/gallery-row/QA/reconcile.cjs BASELINE.html .quality/release/OUTPUT.html');
 const root=path.resolve(__dirname,'../../../.quality');
 const dest=path.resolve(output);
 assert(dest.startsWith(root+path.sep)&&dest.endsWith('.html')&&fs.realpathSync(path.dirname(dest))===path.dirname(dest),
  'Output must be in an existing directory under .quality');
 assert(fs.realpathSync(input)!==dest,'Keep the verified input intact');
 const result=reconcile(fs.readFileSync(input));
 const temp=dest+'.'+crypto.randomUUID();
 fs.writeFileSync(temp,result,{mode:0o600,flag:'wx'});
 fs.renameSync(temp,dest);
 console.log('Reconciled production HTML',Buffer.byteLength(result),'bytes',hash(result))
}
module.exports={reconcile};
