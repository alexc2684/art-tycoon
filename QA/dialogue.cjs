// Check the text and available actions in every social branch, including saved
// conversations and later visits. Exercise the shipped templates without WebGL.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir='Content/Gallery/';
const read=file=>fs.readFileSync(dir+file,'utf8');
const scripts=[...read('classic.html').matchAll(/<script src="(.+?)"><\/script>/g)].map(m=>m[1]);
const code=scripts.filter(f=>!['gallery3d.js','sound.js','walk-loader.js'].includes(f)).map(read).join('\n');
assert.doesNotMatch(code+read('game.css'),/my notes|\bmyNotes\b|data-note|share (a treat|coffee|your coffee)|shareTreat|I love cut paper/i);
function checks(){
 const start=()=>startGame(1,'Test',[0,2,4,6,1]);
 const restore=()=>{s=loadCampaign(JSON.parse(JSON.stringify(s)));assert(s)};
 const run=action=>{const [k,...args]=action.split(':');assert(outingAction(k,args,...args.map(Number)))};
 const rendered=()=>document.getElementById('overlay').innerHTML;
 const clean=text=>assert.doesNotMatch(text,/undefined|\bnull\b|\{title\}|\bNaN\b|\bmy notes\b|catch up another day|share a treat|data-note/i);
 const says=line=>{const html=rendered();clean(html);assert(html.includes(esc(line)),line);assert.equal((html.match(/class="[^"]*\bquote\b/g)||[]).length,1)};
 const action=k=>assert(rendered().includes('data-act="'+k+'"'),k);
 for(const id of regulars)for(const venue of ['cafe','grocery','fair'])for(const choice of [0,1]){
  s=start();
  if(venue==='fair'){s.meeting=s.fair=true;s.fairGuests=[id]}
  else{
   while(!aroundTown(s,venue).includes(id)&&s.day<15)s.day++;
   assert(visitShop(s,venue));
  }
  const story=neighborStories[id],row=story.options[choice];
  run('chat:'+id);says(story.question);action('reply:'+id+':'+choice);
  run('reply:'+id+':'+choice);says(row[1]);action('continueChat:'+id);
  assert(!rendered().includes(buyerVoices[id].art));
  assert(!rendered().includes('showcard:'));assert(!rendered().includes('taste:'));
  // An unfinished exchange must not invent the player's follow-up on return.
  if(venue==='grocery'){leaveVenue(s);advanceDay(s);s.meeting=true;s.fairGuests=[id]}
  restore();run('chat:'+id);says(row[1]);action('continueChat:'+id);assert(!askAboutArt(s,id));
  run('continueChat:'+id);says(row[3]);action('taste:'+id);assert(!rendered().includes(buyerVoices[id].art));
  assert.equal(s.cash,18000);
  run('taste:'+id);says(buyerVoices[id].art);
  const w=s.wall.find(k=>compatible(s,id,works[k]));action('showcard:'+id+':'+w);
  run('showcard:'+id+':'+w);action('bring:'+id);clean(rendered());
  leaveVenue(s);advanceDay(s);s.meeting=true;s.fairGuests=[id];
  restore();run('chat:'+id);says(row[4]);assert(!rendered().includes(buyerVoices[id].art));
  s.day++;run('chat:'+id);says(story.friend);
  s.contacts[id].bought=[w];run('chat:'+id);says(story.collector.replace('{title}',works[w].name));
 }
 for(let i=0;i<people.length;i++){
  const p=people[i];
  for(const turn of [1,2,3,4,5,6]){
   for(const topic of ['pace','art','price']){
    s=start();s.open=true;s.contacts[i].seen=turn;
    const v={id:i,kind:'browse',place:0,variant:turn%5,turn,focus:0,ttl:8};
    s.visitors=[v];talk(i);clean(rendered());
    const [question,reply]=interview(v)[topic];assert(question.endsWith('?'));assert(rendered().includes(question));
    assert(listen(s,i,topic));talk(i);says(reply);restore();talk(i);says(reply);
   }
  }
  const valid=unlocked(s).find(w=>compatible(s,i,w));assert(valid);
  for(const kind of ['offer','hold','hunt','pair','favor']){
   s=start();s.contacts[i].seen=1;
   const v={kind,id:i,place:0,focus:valid.id,turn:1,ttl:5,variant:0,bid:2000,occurrence:1};
   if(kind==='pair')v.mate=works.find(w=>w.a===valid.a&&w.id!==valid.id).id;
   s.visitors=[v];s.wall[0]=v.focus;talk(i);clean(rendered());
   if(kind==='favor'){
    says(cameos[i].line);assert(rendered().includes(cameos[i].help));
    assert(promiseVisit(s,v));advanceDay(s);advanceDay(s);assert.equal(s.inbox[0].body,cameos[i].later);
   }
  }
  s=start();s.wall[0]=valid.id;s.visitors=[{id:i,kind:'browse',turn:2,familiar:true}];assert(listen(s,i));
  assert.equal(pitch(s,i,valid.id,p.style)[0],'Sold');assert(s.contacts[i].bought.includes(valid.id));
 }
 for(const [i,a] of artists.entries()){
  s=start();s.meeting=true;s.booths=[i];meet(i);says(a.quote);
  s.fairConvos={[i]:1};meet(i);says(fairReplies[i]);action('pitchFair:'+i+':'+a.want);
  for(const n of [0,1,2])for(const option of fairLines(a,n))clean(option);
  for(const text of studioAsks[i])clean(text);
 }
 for(const chapter of chapters){for(const k of [0,1]){clean(chapter[2+3*k]);clean(chapter[8+k]);assert(chapter[8+k].length>5)}}
 console.log('Passed 72 neighborhood paths, 504 interview paths, 140 special visits, 28 sales, 24 booths and 12 chapters.');
}
const elements=new Map();
const document={documentElement:{classList:{toggle(){}}},body:{classList:{remove(){},toggle(){}}},addEventListener(){},
 getElementById(id){if(!elements.has(id))elements.set(id,{innerHTML:'',classList:{remove(){}},querySelector:()=>null});return elements.get(id)}};
vm.runInNewContext(code+'\n;('+checks.toString()+')()',{document,assert,console,window:{addEventListener(){}},ATSound:{dialogue(){}},location:{search:''},navigator:{},matchMedia:()=>({matches:false}),setInterval(){},clearTimeout(){},scrollTo(){},localStorage:{getItem:()=>null}});
