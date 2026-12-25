
'use strict';
// Each invitation asks for a show that is possible with the starting collection.
const briefs=[
 ['Windows after dark','Keep a city awake. Hang Three Late Lights with at least one photograph.',s=>s.wall.includes(1)&&onWall(s).some(w=>w.a===3)],
 ['Cut and paste','Give Leon a pair of neighboring frames. Hang two of his collages side by side.',s=>onWall(s).some((w,i,all)=>i>0&&w.a===1&&all[i-1].a===1)],
 ['Sunday table','Hang two works by Inés with one piece by May between them.',s=>onWall(s).some((w,i,all)=>w.a===2&&all[i+1]?.a===0&&all[i+2]?.a===2)],
 ['A city in pairs','Two pairs by two artists and a single work by a third. Order is up to you.',s=>[...new Set(onWall(s).map(w=>w.a))].map(i=>onWall(s).filter(w=>w.a===i).length).sort().join('')==='122'],
 ['Student show','Keep every work priced at $3,400 or less.',s=>onWall(s).every(w=>w.price<=3400)],
 ['Bookends','Frame the show with Kit’s two photographs. Put a collage at the center.',s=>onWall(s)[0].a===3&&onWall(s)[4].a===3&&onWall(s)[2].a===1],
 ['Vermilion','Find three reds. Hang No. 6, Rear, Last Transfer and Sunday Flowers together.',s=>[0,3,5].every(x=>s.wall.includes(x))],
 ['Block party','Give all four founding artists space on one wall.',s=>[0,1,2,3].every(a=>onWall(s).some(w=>w.a===a))],
 ['The staircase','Arrange the work in rising price order, cheapest on the left.',s=>onWall(s).every((w,i,t)=>!i||w.price>t[i-1].price)],
 ['The quiet hour','Center East in Fog between two different works by May.',s=>s.wall[2]===7&&onWall(s)[1].a===0&&onWall(s)[3].a===0],
 ['No repeats','Alternate artists. No two neighboring works by the same hand.',s=>onWall(s).every((w,i,t)=>!i||w.a!==t[i-1].a)],
 ['Closing circle','Use the same artist at both ends and three different artists in the middle. Four artists in all.',s=>onWall(s)[0].a===onWall(s)[4].a&&new Set(onWall(s).map(w=>w.a)).size===4]
];
const onWall=s=>s.wall.map(i=>works[i]);
// Keep the monthly challenge feasible when a required original has sold.
function assignment(s){
 const ix=(s.month-1)%briefs.length;
 const free=unlocked(s),ids=new Set(free.map(w=>w.id));
 const n=a=>free.filter(w=>w.a===a).length;
 const counts=s.roster.map(n).filter(Boolean).sort((a,b)=>b-a);
 const possible=[
   ids.has(1)&&n(3),n(1)>=2,n(2)>=2&&n(0),counts.length>=3&&counts[1]>=2,
   free.filter(w=>w.price<=3400).length>=5,n(3)>=2&&n(1),[0,3,5].every(id=>ids.has(id)),
   [0,1,2,3].every(n),new Set(free.map(w=>w.price)).size>=5,ids.has(7)&&n(0)>=2,
   Math.min(counts[0]||0,3)+Math.min(counts[1]||0,2)+(counts[2]||0)+(counts[3]||0)>=5,
   counts.length>=4&&counts[0]>=2
 ];
 const selected=possible[ix]?briefs[ix]:['A fresh start','Hang five originals with a lowest-priced work in the middle.',g=>onWall(g).every(w=>w.price>=works[g.wall[2]].price)];
 return [selected[0],selected[1],g=>onView(g).length===5&&selected[2](g)];
}
const bonusRep=s=>s.choices.filter(x=>x===0).length>=6?4:3;
function submitShow(s){
  if(s.show===s.month||!assignment(s)[2](s)||s.day>27||s.state!=='playing')return false;
  s.show=s.month;s.open=false;s.visitors=[];s.until=0;
  for(let i=0;i<3;i++)advanceDay(s);
  const fee=community(s)<=s.choices.length-4?950:750;
  post(s,'Exhibition · '+assignment(s)[0],fee,'Program');reputation(s,bonusRep(s));return true;
}
const canInvite=c=>c.seen>0||c.social?.bond>=2;
function invite(s,i){
  let c=s.contacts[i];
  if(!c||!onView(s).length||c.last?.due>nowDay(s)||!canInvite(c)||c.lost||s.followups.some(t=>t.i===i)||s.appointment===s.month||s.visitors.length>=3||s.visitors.some(v=>v.id===i))return false;
  if(!s.open||!s.firstOpen)return false;
  const place=[0,1,2].find(j=>!s.visitors.some(v=>v.place===j));
  plannedVisit(s,i,place,true);s.appointment=s.month;return true;
}
function renderBrief(){
  const [title,desc,pass]=assignment(s),done=s.show===s.month;
  return `<div class="brief"><div class="micro">Guest exhibition · ${done?'Complete':'By day 27'}</div><h3>${title}</h3><p>${desc}</p>${done?'<small>Published in the Orchard Street arts calendar.</small>':`<small>3 days closed · ${community(s)<=s.choices.length-4?'$950':'$750'} & ${bonusRep(s)} reputation</small>
  <div class="showtools">${btn('works','Arrange wall','outline')}${btn('submit',s.day>27?'Deadline passed':pass(s)?'Host show':'Hang requested works','outline',dis(!pass(s)||s.day>27))}</div>`}</div>`;
}
// In stable artist order. Their answers hint at the agreement they value.
const fairReplies=[
 'Let me mark the captions. My mother still knows half the people behind those windows.',
 'Can you put it in writing that I get my share the day each piece sells?',
 'Give my aunt a microphone. She can tell the whole block where those oranges came from.',
 'Show me the names before they print. Nobody on that platform agreed to be identified.',
 'No recovery story on the wall. I’ll write the words for each painting myself.',
 'Put out chairs for the conductors and the sewing circle. They made this together.',
 'Pay me the day the work sells. A delay costs me a night of rendering.',
 'Give me a room full of people. I want to ask them who they think left that diner first.',
 'My mother notices every neon sign. Let us proof the block names together.',
 'Put the measurements and payment date in the contract before I mix another color.',
 'Let me check the labels. The last gallery got two of my birds mixed up.',
 'Give my sister the microphone. She can show the footwork these paintings hold.',
 'Let me check the name of the town on the label. My aunt still lives there.',
 'My cousins split the proceeds. Can I tell them we’ll settle on the day each piece sells?',
 'Let the kids from the studio take questions before the plywood comes down.',
 'My parents are moving. Can we settle up the day each drawing sells?',
 'Let my students check the plant names on my labels. They know every weed by the river.',
 'Let me approve the captions. My grandmother’s postcards are not yours to explain.',
 'Can the repair club give a talk? They can show people what became of the broken clocks.',
 'I owe the print shop a deposit. Can you pay my share the same day the print sells?',
 'Put the family calendar beside the mosaic, and let me approve every label.',
 'Let me write the harbor captions. I want to put the tide and time on each one.',
 'Let me pick a line from my grandmother’s notes for each label.',
 'I’ve got an electrician to pay. When a piece sells, can I take my half that night?'
];
function tourPage(at=0){
  const id=s.wall[at],w=works[id];
  if(!w)return modal('Wall '+(at+1),'Empty frame',btn('replace:'+at,'Choose an original','primary')+btn('view:'+((at+1)%5),'Next work','textbtn'),'small');
  const a=artists[w.a];
  modal(`Exhibition   /   ${at+1} of 5`,w.name,`<div class="focus"><div class="mat">${img(id)}</div><div>
  <div class="identity">${face(headshot(w.a))}<div><h3>${a.name}</h3><small>${a.medium} · ${a.home}</small></div></div>
  <p>${a.bio}</p><p class="quote">“${a.quote}”</p><p>${cash(w.price)} · Original work</p>
  <div class="actions">${btn('view:'+((at+4)%5),icon('back')+' Previous','outline')}${btn('view:'+((at+1)%5),'Next '+icon('arrow'),'outline')}</div>
  </div></div>`,'wide');
}
function climate(){
  const season=(s.month-1)%12;
  const style=[0,1,11].includes(season)?'snow':[3,5,9].includes(season)?'rain':'sun';
  return `<div class="weather ${style}">${Array.from({length:38},(_,j)=>`<i style="left:${j%2?90.5+j*2.79%8:2+j*3.77%9}%;animation-delay:-${j*1.7%6}s;--var:${j%5}"></i>`).join('')}</div>`;
}
