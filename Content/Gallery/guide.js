
'use strict';
// Guidance lives in the player's actual gallery. Skipping never changes a
// guest, a price, or the availability of a feature.
let guiding=true;
function openingAdvice(){
 const n=selection.length;
 if(!guiding)return '';
 const distinct=new Set(selection.map(id=>works[id].a)).size;
 const cut=total(selection.map(id=>works[id].price/2));
 const message=[
   'Pick an original you like. A lower price puts it within reach of more visitors.',
   `You keep ${cash(cut)} if this work sells. The artist gets the other half. Try a second artist.`,
   distinct===1?'Two works by the same artist make a pair. Try another artist to reach different buyers.':'Two artists give visitors a choice. Look for a different subject or medium next.',
   'Some visitors have less than $4,000 to spend. Leave room for an affordable work.',
   'Choose one more. When an original sells, you’ll need another piece for its wall.',
   `If all five sell, your share will be ${cash(cut)}. Your first bills total ${cash(rent+utilities)}. Hang the show when you’re ready.`
 ][n];
 return `<div class="openingAdvice"><div aria-live="polite"><b>First show · 1/5</b> ${message}</div>${btn('skipLesson','Skip guide','textbtn')}</div>`;
}
function lessonBox(){
 const lesson=s.lesson;
 if(!lesson||s.meeting||s.outing||s.state!=='playing')return '';
 const empty=s.wall.indexOf(null),guest=s.visitors.find(v=>v.kind==='browse')||s.visitors[0];
 let number,heading,text,act,label;
 if(empty>=0&&reserveStock(s).length===0&&s.roster.length<artists.length){
  number=4;heading="Find more work";text="Check artist proposals in Mail or sign someone at the fair. Two sales by one artist also unlock their next pair.";
  act="works";label="View collection";
 }else if(empty>=0){
  number=4;heading='Fill the empty frame';
  text='A sold original leaves for good. Pick another work on consignment.';
  act='replace:'+empty;label='Fill wall '+(empty+1);
 }else if(lesson.sold&&lesson.rehung){
  number=5;heading='Find out what sells';
  text='Compare artists by interest, sales and your share. Give slow sellers a different wall.';
  act='performance';label='Compare artists';
 }else if(!s.open){
  number=2;heading='Welcome your first visitors';
  text='Open the gallery to start the clock. Conversations pause it.';
  act='door';label='Open gallery';
 }else if(guest){
  number=3;heading=guest.kind==='browse'?'Get to know '+shortName(guest.id):'Listen to the request';
  text=guest.kind==='browse'?'Ask about taste, budget or pace. Match your offer to the answer.':'A visitor has a request. Read the terms before you decide.';
  act='talk:'+guest.id;label='Talk to '+shortName(guest.id);
 }else{
  number=3;heading='Build a relationship';
  text=s.speed?'Give visitors time to return. Invite people you’ve met or find a neighbor in town.':'Resume the clock to let visitors arrive.';
  act=s.speed?'staff':'speed:1';label=s.speed?'Open People':'Resume time';
 }
 return `<div class="lessonTop"><span class="micro">First show · ${number}/5</span>${btn('skipLesson','Skip guide','textbtn')}</div>
  <strong>${esc(heading)}</strong><p>${text}</p>${btn(act,esc(label)+icon('arrow',16),'lessonNext')}`;
}
function lessonInTalk(v){
 if(!s.lesson)return '';
 let text;
 if(v.welcome&&!v.heard)text='Nia has time for two questions. Find out what she likes and how much she can spend.';
 else if(v.welcome&&!v.second&&focusArt===null)text=v.topic==='price'?'You can still ask what she likes before you choose.':'One more question is available. Check her budget before you choose.';
 else if(!v.heard)text='Choose one question. Listen for a subject, a price range or how much help they want.';
 else if(focusArt===null)text='Pick a work that fits. Learn more by asking a different question on their next visit.';
 else text='Choose how to offer it. Pressure can cost you this buyer for good.';
 return `<p class="lessonTip">${text}</p>`;
}
function vacancyButtons(){
 const open=s.wall.flatMap((id,i)=>id===null?[i]:[]);
 if(!open.length)return '';
 return `<div class="vacancies">${open.map(i=>btn('replace:'+i,icon('plus',16)+' Fill wall '+(i+1),'outline')).join('')}</div>`;
}
function inventoryActions(){
 if(unlocked(s).length)return '';
 return s.roster.length>=artists.length?
  '<p>Every original in the catalog has sold. View your sales archive to see where the works went.</p>':
  `<p>Sign an artist to bring in new work.</p><div class="actions">${btn('mail','Check Mail','outline')}${btn('fair','Visit the fair','outline')}</div>`;
}
function performanceReport(){
 const earned=s.lesson?.sold&&s.lesson?.rehung;
 if(earned){s.lesson=null;save()}
 const ranking=s.roster.map(a=>({a,...artistStats(s,a)})).sort((a,b)=>b.sold-a.sold||b.interest-a.interest||b.net-a.net);
 const rows=ranking.map(r=>`<tr><th scope="row">${esc(artists[r.a].name)}</th><td>${r.days}</td><td>${r.interest}</td><td>${r.passes}</td><td><b>${r.sold}</b></td><td>${cash(r.net)}</td></tr>`).join('');
 const result=earned?`<div class="lessonTip"><b>First show · 5/5</b><p>Use these numbers to choose your next works. Invite visitors back in People. Learn a second detail about them and they may make an offer.</p>${btn('dismiss','Run my gallery '+icon('arrow',16),'primary')}</div>`:'';
 modal('Collection','Artist results',saleTabs('artists')+result+
 `<p class="hint">Compare days on view with buyer interest and sales. A pass means someone walked away from an offer.</p>
 <div class="resultsWrap"><table class="results"><thead><tr><th>Artist</th><th>Days</th><th>Interest</th><th>Passes</th><th>Sold</th><th>Your share</th></tr></thead><tbody>${rows}</tbody></table></div>
 <p class="hint">Your share is sales income after artist payments. Interest counts visits, postcards and inquiries about the work.</p>
 ${s.legacyActivity?'<p class="hint">Days, interest and passes start with this update. Income includes recorded receipts.</p>':''}`+btn('works','Choose works '+icon('arrow',16),'listen'),'wide')
}
