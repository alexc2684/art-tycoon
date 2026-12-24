
'use strict';
// Each invitation asks for a show that is possible with the starting collection.
const briefs=[
 ['Windows after dark','Keep a city awake. Hang Three Late Lights with at least one photograph.',s=>s.wall.includes(1)&&onWall(s).some(w=>w.a===3)],
 ['Cut and paste','Give Leon a pair of neighboring frames. Hang two of his collages side by side.',s=>onWall(s).some((w,i,all)=>i>0&&w.a===1&&all[i-1].a===1)],
 ['Sunday table','Hang two works by Inés with one piece by May between them.',s=>onWall(s).some((w,i,all)=>w.a===2&&all[i+1]?.a===0&&all[i+2]?.a===2)],
 ['A city in pairs','Two pairs by two artists and a single work by a third. Order is up to you.',s=>[...new Set(onWall(s).map(w=>w.a))].map(i=>onWall(s).filter(w=>w.a===i).length).sort().join('')==='122'],
 ['Student edition','Keep every work priced at $3,400 or less.',s=>onWall(s).every(w=>w.price<=3400)],
 ['Bookends','Frame the show with Kit’s two photographs. Put a collage at the center.',s=>onWall(s)[0].a===3&&onWall(s)[4].a===3&&onWall(s)[2].a===1],
 ['Vermilion','Find three reds. Hang No. 6, Rear, Last Transfer and Sunday Flowers together.',s=>[0,3,5].every(x=>s.wall.includes(x))],
 ['Block party','Give all four founding artists space on one wall.',s=>[0,1,2,3].every(a=>onWall(s).some(w=>w.a===a))],
 ['The staircase','Arrange the work in rising price order, cheapest on the left.',s=>onWall(s).every((w,i,t)=>!i||w.price>t[i-1].price)],
 ['The quiet hour','Center East in Fog between two different works by May.',s=>s.wall[2]===7&&onWall(s)[1].a===0&&onWall(s)[3].a===0],
 ['No repeats','Alternate artists. No two neighboring works by the same hand.',s=>onWall(s).every((w,i,t)=>!i||w.a!==t[i-1].a)],
 ['Closing circle','Use the same artist at both ends and three different artists in the middle. Four artists in all.',s=>onWall(s)[0].a===onWall(s)[4].a&&new Set(onWall(s).map(w=>w.a)).size===4]
];
const onWall=s=>s.wall.map(i=>works[i]);
const assignment=s=>briefs[(s.month-1)%briefs.length];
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
  if(!c||!canInvite(c)||c.lost||s.appointment===s.month||s.visitors.length>=3||s.visitors.some(v=>v.id===i))return false;
  if(!s.open||!s.firstOpen)return false;
  const place=[0,1,2].find(j=>!s.visitors.some(v=>v.place===j));
  c.seen++;s.visitors.push({id:i,ttl:s.items.includes(0)?11:8,place,heard:false});s.appointment=s.month;return true;
}
function renderBrief(){
  const [title,desc,pass]=assignment(s),done=s.show===s.month;
  return `<div class="brief"><div class="micro">Guest exhibition · ${done?'Complete':'By day 27'}</div><h3>${title}</h3><p>${desc}</p>${done?'<small>Published in the Orchard Street arts calendar.</small>':`<small>3 days closed · ${community(s)<=s.choices.length-4?'$950':'$750'} & ${bonusRep(s)} reputation</small>
  <div class="showtools">${btn('works','Arrange wall','outline')}${btn('submit',s.day>27?'Deadline passed':pass(s)?'Host show':'Hang requested works','outline',dis(!pass(s)||s.day>27))}</div>`}</div>`;
}
// In stable artist order. Their answers hint at the agreement they value.
const fairReplies=[
 'I’ll mark up the captions myself. My mother still knows half the people behind those windows.',
 'Put a copy of the day’s sales in my hand before I get on the bus. My father made me promise to ask.',
 'My aunt wants to bring oranges. Give her a microphone for five minutes and the whole block will come.',
 'I need to see the names you print. Nobody on that platform agreed to sit for a portrait.',
 'No medical history on the wall, please. Let me give you the words for each painting.',
 'Our sewing circle wants to meet the people on the other side of the stitches. Can we put out chairs?',
 'A day’s delay on a check costs me a night of rendering. Can we settle before I head home?',
 'I want to hear two strangers disagree about who left the room first. Let me ask them in person.',
 'Mamá has very definite views on spelling. I promised her we’d proofread everything together.',
 'I spend more time chasing checks than mixing paint. I need my half when the collector pays.',
 'Let me read the labels first. Last time a gallery called my grackle a very small crow.',
 'Give me an audience. My sister will show us the footwork in the paintings.',
 'My parents have a roofer on the way. I’d like to send them my share the night we sell.',
 'I’ll bring fabric. People can ask me things while we unpick a seam.',
 'Could we put the youth studio on a panel? The kids have better questions than the critics.',
 'I want to get the street names right. Send the wall text over before you print it.',
 'Let the kids run a Q and A. They know all the weeds by their proper names.',
 'I’d like the last word on the captions. There’s only so much of my grandmother’s life that’s mine to share.',
 'The repair club’s landlord won’t take a ceramic clock. I need my cut at closing time.',
 'I promised the young printers a crowd. They’re practicing their answers on the train.',
 'I bring the broken tiles home by the pound. I need a clear split and a date on the receipt.',
 'I need the money by the time I catch the last ferry. Half on the day would do it.',
 'My grandmother’s handwriting belongs beside those flowers. Can I choose what goes on the wall?',
 'Give me a roomful of people and one light switch. I’ll tell them what happens when the lights come on.'
];
function tourPage(at=0){
  const id=s.wall[at],w=works[id],a=artists[w.a];
  modal(`Exhibition   /   ${at+1} of 5`,w.name,`<div class="focus"><div class="mat">${img(id)}</div><div>
  <div class="identity">${face(headshot(w.a))}<div><h3>${a.name}</h3><small>${a.medium} · ${a.home}</small></div></div>
  <p>${a.bio}</p><p class="quote">“${a.quote}”</p><p>${cash(w.price)} · Signed edition ${s.volumes[id]+1}</p>
  <div class="actions">${btn('view:'+((at+4)%5),icon('back')+' Previous','outline')}${btn('view:'+((at+1)%5),'Next '+icon('arrow'),'outline')}</div>
  </div></div>`,'wide');
}
function climate(){
  const season=(s.month-1)%12;
  const style=[0,1,11].includes(season)?'snow':[3,5,9].includes(season)?'rain':'sun';
  return `<div class="weather ${style}">${Array.from({length:38},(_,j)=>`<i style="left:${j%2?90.5+j*2.79%8:2+j*3.77%9}%;animation-delay:-${j*1.7%6}s;--var:${j%5}"></i>`).join('')}</div>`;
}
