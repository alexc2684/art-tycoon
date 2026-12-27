import {start,reply,request,limit,scenes} from './dialogue.js';
import {stage} from './stage.js';
const $=id=>document.getElementById(id);
const images=window.BOB_ASSETS;
$('room').style.backgroundImage='url("'+images.gallery+'")';
$('art').src=images.sail;
const pose=stage(images);
const local=location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)&&/^\/s\/[\w-]+\/Bob-Sandbox\.html$/.test(location.pathname);
let s=start(),history=[],controller,base=s;
const text=$('text'),form=$('compose');
const title=t=>t[0].toUpperCase()+t.slice(1);
const set=(id,v)=>$(id).textContent=v;
function draw(speak=true){
  const pending=!!controller;
  $('scenario').value=s.mode;
  $('game').classList.toggle('pending',pending);
  set('mood',title(s.mood));
  set('progress',s.done?'Ended':'Reply '+(s.turn+1)+' of '+limit);
  $('dots').innerHTML=Array.from({length:limit},(_,i)=>'<i class="'+(i<s.turn+(s.done?0:1)?'lit':'')+'"></i>').join('');
  $('play').hidden=s.done;
  $('finished').hidden=!s.done;
  const last=history.at(-1)?.source;
  if(!pending){
    set('line',s.line);
    $('line').classList.remove('say');
    void $('line').offsetWidth;
    $('line').classList.add('say');
    pose(s,speak?'bob':'');
    set('mode',last==='fallback'?'Written reply · live unavailable':local?(last?'Live dialogue':'Live dialogue enabled'):'Written dialogue');
    $('status').classList.toggle('on',!!local&&last!=='fallback');
  }
  set('result',s.outcome);
  $('next').innerHTML=({first:'Return visit',return:'Try negotiation',offer:'First visit'})[s.mode]+' <svg><use href="#arrow"/></svg>';
  $('choices').replaceChildren();
  for(const [i,item] of s.choices.entries()){
    const b=document.createElement('button');
    const badge=document.createElement('kbd'),label=document.createElement('span');
    b.type='button';b.className='answer';badge.textContent=i+1;badge.setAttribute('aria-hidden','true');
    label.textContent=item.label;b.append(badge,label);
    b.addEventListener('click',()=>submit(item.label,item.id));
    b.disabled=pending;$('choices').append(b);
  }
  text.disabled=pending||s.done;$('sendBtn').disabled=text.disabled||!text.value.trim();
  $('undo').disabled=!pending&&!history.length;
}
function cancel(){
  controller?.abort();controller=null;
  text.value='';
}
function reset(scenario=s.mode,prior=null){
  cancel();history=[];
  s=base=start(scenario,prior);draw();
}
function undo(){
  if(controller){cancel();draw(false);return}
  if(!history.length)return;
  const recent=history.pop();
  cancel();s=recent.before;draw(false);
  if(recent.typed){text.value=recent.text;$('sendBtn').disabled=false;text.focus()}
}
async function speak(packet,signal){
  const r=await fetch('./api/dialogue',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(packet)});
  if(!r.ok)return null;
  const data=await r.json();
  if(data.fallback||!data.line?.trim()||data.line.length>500||(!packet.options.length&&/[?？]/.test(data.line)))return null;
  return data;
}
async function submit(line,id){
  if(controller||s.done)return;
  const d=reply(s,line,id);
  if(!d)return;
  const before=s,ctl=new AbortController();
  controller=ctl;text.value='';
  draw(false);
  set('line','You: '+d.text);
  pose(s,'you');
  set('mode',local?'Waiting for Bob…':'Bob is thinking…');
  const i=s.choices.findIndex(a=>a.id===id);
  if(i!==-1)$('choices').children[i].classList.add('picked');
  const timeout=setTimeout(()=>ctl.abort(),12500);
  let live=null;
  try{
    const wait=new Promise(resolve=>setTimeout(resolve,Math.min(1200,430+d.text.length*7)));
    [live]=await Promise.all([local?speak(request(before,d,history),ctl.signal).catch(()=>null):null,wait]);
  }finally{clearTimeout(timeout)}
  if(controller!==ctl)return;
  controller=null;
  const source=live?'live':local?'fallback':'written';
  s=d.next;
  if(live)s={...s,line:live.line};
  history.push({text:d.text,line:s.line,source,model:live?.model||'',before,after:s,typed:!id});
  draw();
}
function log(){
  const notes=$('notes');
  notes.replaceChildren();
  const add=(speaker,words,you=false)=>{
    const p=document.createElement('p'),h=document.createElement('b');h.textContent=speaker;
    if(you)p.className='you';p.append(h,document.createTextNode(words));notes.append(p);
  };
  const top=document.createElement('h3');top.textContent=scenes[s.mode]+' · '+history.length+' of 3 replies';notes.append(top);
  add('Bob',s.opening);
  for(const h of history){
    add('You',h.text,true);
    const delta=h.after.trust-h.before.trust;
    const src=h.source==='live'?h.model||'Live':h.source==='fallback'?'Written fallback':'Written';
    add('Bob · '+title(h.after.mood)+(delta?' · Trust '+(delta>0?'+':'')+delta:'')+' · '+src,h.line);
  }
  if(s.done)add('Outcome',s.outcome);
  set('copy','Copy log');
  $('journal').showModal();notes.scrollTop=notes.scrollHeight;
}
async function copyLog(){
  const words=$('notes').innerText;
  try {await navigator.clipboard.writeText(words);set('copy','Copied')}
  catch {
    const t=document.createElement('textarea');t.value=words;t.style.position='fixed';t.style.left='-4000px';
    $('journal').append(t);t.select();let ok=false;
    try {ok=document.execCommand('copy')}catch{}
    t.remove();if(!ok){const sel=getSelection();sel.selectAllChildren($('notes'))}
    set('copy',ok?'Copied':'Text selected');
  }
}
$('log').onclick=log;
$('copy').onclick=copyLog;
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>$('journal').close());
$('journal').onclick=e=>{if(e.target===$('journal')&&e.target.getBoundingClientRect){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
$('scenario').onchange=e=>reset(e.target.value);
$('next').onclick=()=>reset(({first:'return',return:'offer',offer:'first'})[s.mode],s.mode==='first'?s:null);
$('reset').onclick=$('replay').onclick=()=>{cancel();history=[];s=base;draw()};
$('undo').onclick=undo;
form.onsubmit=e=>{e.preventDefault();submit(text.value)};
text.oninput=()=>{$('sendBtn').disabled=!text.value.trim()};
document.addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||$('journal').open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
  if(/^[123]$/.test(e.key)){const option=s.choices[Number(e.key)-1];if(option){e.preventDefault();submit(option.label,option.id)}}
});
draw();

