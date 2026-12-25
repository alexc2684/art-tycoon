// Exercise the same player actions as the Alder Cove conversation panel.
// QA/dialogue.cjs covers the separate Orchard Street campaign.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const runtime={console,structuredClone,location:{protocol:'file:',hostname:''},AbortController,setTimeout,clearTimeout};
runtime.window=runtime;
const context=vm.createContext(runtime);
function load(name){vm.runInContext(fs.readFileSync('Content/Gallery/'+name+'.js','utf8'),context,{filename:name+'.js'})}
for(const name of ['life-data','life-mind','life-business','life-social','life-scenes'])load(name);
const {LifeBusiness:B,LifeSocial:S,BayData:D}=runtime;
let person,place;
const noop=()=>'';
const actions={};
const h=runtime.Bay={
 S,B,D,ticket:0,register:map=>Object.assign(actions,map),choicesHere:()=>[person],
 place:()=>place,locationName:()=>place,city:()=> 'Alder Cove',who:id=>D.buyers[id],
 work:i=>D.catalog.works[i]&&{name:D.catalog.works[i][0],a:D.catalog.works[i][2]},
 btn:noop,face:noop,esc:x=>x,icon:noop,panel:()=>{h.ticket++},money:String,image:noop
};
load('life-conversations');
const fresh=()=>B.init({owner:'Jess',wall:[0,4,null,null,null]});
const bad=/bass shaker|spoons downstairs|tennis balls|share coffee|my notes|glass eye|\{(?:title|name|owner)\}|\b(?:undefined|null|NaN)\b/i;
let turns=0,branches=0;
function view(){
 const {line,options}=h.chat;
 assert(line?.trim());assert.doesNotMatch(line,bad);
 for(const o of options){
  assert(o.label?.trim());assert.doesNotMatch(o.label,bad);assert.notEqual(o.label,line);
 }
 turns++;return line;
}
async function choose(action){
 const i=h.chat.options.findIndex(o=>o.action===action);
 assert(i>=0,'Missing '+action+' for '+person+' in '+place);
 await actions.say(i);return view()
}
(async()=>{
 assert.equal(D.lines.length,108);
 for(const field of ['day','gallery','later','taste']){
   assert.equal(new Set(D.lines.map(t=>t[field])).size,108,'Repeated '+field);
 }
 for(const t of D.lines){
   person=t.id;
   const locations=['town','cafe','grocery','fair'];
   for(const city of B.cities(fresh())){
    const i=S.locals({city:city.id}).indexOf(person);
    if(i!==-1)locations.push('house'+i);
   }
   for(place of locations)for(const k of [0,1]){
     h.s=fresh();await actions.chat(person);view();
     const options=h.chat.options;assert.equal(options.length,2);
     assert.notEqual(options[0].label,options[1].label);
     const branch=options[k].k;
     await actions.say(k);assert.equal(view(),branch.line);
     h.s=B.init(JSON.parse(JSON.stringify(h.s)));
     await actions.chat(person);assert.equal(view(),branch.line);
     assert.equal(await choose('follow'),branch.answer);
     assert.equal(await choose('personal'),t.day);
     assert.equal(h.chat.options[0].label,t.ask);
     assert.equal(await choose('ask'),t.answer);
     assert.equal(h.chat.options[0].label,t.follow);
     assert.equal(await choose('finish'),t.reply);
     assert.equal(h.s.social[person].memory.conversations.length,6);
     h.s=B.init(JSON.parse(JSON.stringify(h.s)));h.s.day++;
     await actions.chat(person);assert.equal(view(),t.later);
     await actions.chat(person);assert.notEqual(view(),t.later);
     await actions.say(k);view();assert.equal(await choose('chat'),t.taste);
     assert.equal(h.s.cash,1250);assert.equal(h.s.saleBook.length,0);
     branches++;
   }
   h.s=fresh();place='gallery';await actions.chat(person);assert.equal(view(),t.gallery);
   assert.equal(await choose('chat'),t.taste);
 }
 // Force a generated reply that parrots the future question and reverses its
 // choices. The authored branch must win. No future line is sent to the model.
 person=11;place='town';h.s=fresh();runtime.location.protocol='http:';
 let packet;
 runtime.fetch=async(_,opts)=>{
   packet=JSON.parse(opts.body);
   return {ok:true,json:async()=>({model:'gpt-6-luna',line:'I recorded the doorbell. What was the recording for?',choices:['Change the subject.']})};
 };
 await actions.chat(11);assert.match(view(),/Ravi.*gallery/);
 await actions.say(1);assert.match(view(),/bell over the door/);
 assert.doesNotMatch(view(),/recording for\?/);assert.doesNotMatch(JSON.stringify(packet),/recording for\?/);
 assert.equal(h.chat.options[0].label,'What was the recording for?');
 console.log('PASS '+branches+' location and reply paths, '+turns+' turns, 108 gallery introductions, callbacks, and model drift guard.');
})().catch(error=>{console.error(error);process.exitCode=1})
