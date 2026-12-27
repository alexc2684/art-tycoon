import '../../gallery-row/QA/mock-only.cjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {start,reply,request,scenes} from '../World/bob-sandbox/dialogue.js';
import service from '../server/dialogue-service.cjs';

let leaves=0;
function walk(s,history=[]){
  assert(s.turn<=3);
  if(s.done){
    assert.equal(s.choices.length,0);
    assert.equal(reply(s,'ask again'),null);
    assert.doesNotMatch(s.line,/[?？]/);
    leaves++;
    return;
  }
  assert.equal(s.choices.length,3);
  for (const {id,label} of s.choices){
    const result=reply(s,label,id), packet=request(s,result,history);
    assert.equal(result.next.turn,s.turn+1);
    assert.equal(!!packet.facts.includes('This is the last line.'),result.next.done);
    service.validate(packet);
    walk(result.next,[...history,{text:label,line:result.next.line}]);
  }
}
for(const mode of Object.keys(scenes))walk(start(mode));
const step=(s,id)=>reply(s,s.choices.find(a=>a.id===id).label,id).next;
const first=step(step(step(start(),'coffee'),'sea'),'mitten');
assert.equal(first.memory,'mitten');assert(first.done);
const revisit=start('return',first);
assert.equal(step(step(revisit,'mitten'),'rod').prop,'rod');
assert.equal(reply(revisit,'Was that a green mitten?').next.trust,-1);
assert.equal(reply(start(),'How much do you want to spend?').next.amount,2200);
assert.equal(reply(start('offer'),'How about $2,400?').next.outcome,'Sold for $2,400');
const finalBid=reply(start('offer'),'Can you do 2.7k?').next;
assert.equal(finalBid.amount,2500);
assert.equal(reply(finalBid,'OK').next.outcome,'Sold for $2,500');
assert.equal(reply(finalBid,'$2,700').next.outcome,'No sale');
assert.equal(reply(start(),'   '),null);
assert.equal(reply(start(),'Goodbye!').next.done,true);
console.log(leaves+' complete choice branches verified. Custom messages, memory, and counteroffers passed.');

// Run the complete offline build with no browser privileges. Exercise the same
// click/keyboard handlers and the no-WebGL path in small and desktop viewports.
const bundle=readFileSync(new URL('../dist/Bob-Sandbox.html',import.meta.url),'utf8');
assert.doesNotMatch(bundle,/<script src=|localStorage|sessionStorage|sk-proj-|sk-svcacct-|\.alder-key-location/);
const scripts=[...bundle.matchAll(/<script>([\s\S]+?)<\/script>/g)].map(m=>new vm.Script(m[1]));
assert.equal(scripts.length,2);
const ids=[...bundle.matchAll(/\bid="([\w-]+)"/g)].map(m=>m[1]);
function mock(w,h,live){
  class Element{
    constructor(){
      this.children=[];this.events={};this.style={};this.value='';
      this.classList={add(){},remove(){},toggle(){}};
    }
    showModal(){this.open=true}
    close(){this.open=false}
    focus(){}
    setAttribute(k,v){this[k]=v}
    getContext(){return null}
    append(...kids){this.children.push(...kids)}
    replaceChildren(...kids){this.children=kids}
    addEventListener(n,fn){this.events[n]=fn}
    get clientWidth(){return w}
    get clientHeight(){return h}
  }
  const el=Object.fromEntries(ids.map(id=>[id,new Element()]));
  const doc=new Element(),calls=[];
  Object.assign(doc,{getElementById:id=>el[id],querySelector:sel=>el[sel.slice(1)],querySelectorAll:()=>[],createElement:()=>new Element(),createTextNode:s=>s});
  const env=vm.createContext({
    document:doc,window:{matchMedia:()=>({matches:true})},performance,console,
    location:{protocol:live?'http:':'file:',hostname:live?'127.0.0.1':'',pathname:'/s/mytest/Bob-Sandbox.html'},
    AbortController,setTimeout:(fn,ms)=>setTimeout(fn,ms===12500?ms:0),clearTimeout,
    ResizeObserver:class{observe(){}},requestAnimationFrame:fn=>fn(1),
    fetch:async(url,options)=>{
      assert.equal(url,'./api/dialogue');
      const packet=JSON.parse(options.body);service.validate(packet);calls.push(packet);
      const response=calls.length===1?{line:'Black, as always.',model:'mock'}:{fallback:true};
      return {ok:true,json:async()=>response};
    }
  });
  for(const script of scripts)script.runInContext(env);
  return {el,doc,calls};
}
const settle=()=>new Promise(r=>setTimeout(r,12));
for(const [w,h,live] of [[390,400,false],[1280,460,true]]){
  const {el,doc,calls}=mock(w,h,live);
  const choose=async i=>{el.choices.children[i].events.click();await settle()};
  const scene=val=>el.scenario.onchange({target:{value:val}});
  const send=msg=>{el.text.value=msg;el.text.oninput();el.compose.onsubmit({preventDefault(){}})};
  assert.match(el.art.src,/^data:image\/webp/);
  assert.match(el.customer.src,/^data:image\/png/);
  assert.equal(el.choices.children.length,3);
  const hero=parseFloat(el.customer.style.width);
  assert(hero>0&&hero<=w);
  await choose(0);
  if(live) assert.equal(el.line.textContent,'Black, as always.');
  else assert.equal(calls.length,0);
  await choose(0);await choose(0);
  assert.equal(el.finished.hidden,false);assert.equal(el.play.hidden,true);
  if(live)assert.equal(calls[2].history.length,2);
  el.log.onclick();assert(el.journal.open);assert.equal(el.notes.children.length,9);
  el.journal.close();
  el.undo.onclick();assert(!el.play.hidden);assert.equal(el.progress.textContent,'Reply 3 of 3');
  await choose(0);el.next.onclick();assert.equal(el.scenario.value,'return');
  await choose(0);await choose(0);assert.match(el.result.textContent,/fishing rod/);
  el.replay.onclick();assert.equal(el.progress.textContent,'Reply 1 of 3');
  scene('offer');send('Can you do $2,450?');await settle();
  assert.equal(el.result.textContent,'Sold for $2,450');
  el.undo.onclick();assert.equal(el.text.value,'Can you do $2,450?');
  el.reset.onclick();send('I can do that.');el.reset.onclick();await settle();
  assert.equal(el.progress.textContent,'Reply 1 of 3');assert.equal(el.text.value,'');
  scene('first');doc.events.keydown({key:'2',target:el.game,preventDefault(){}});await settle();
  assert.match(el.line.textContent,/mitten/);
  console.log(w+'px bundle, '+(live?'mocked server':'offline')+': controls, dialogue, undo, restart, history, keyboard, gift, and stale response guards passed.');
}
