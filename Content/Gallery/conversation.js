'use strict';
// Each row pairs with the same character's authored answers in backstories.js.
// Once a subject comes up it stays out of the menu on future visits.
const personalQuestions=[
 ['What do you teach?','Where would you hang it?','What do you remember about your grandmother’s kitchen?'],
 ['What’s the best part of advising?','Where does your client want it?','How did you get so good with contracts?'],
 ['What’s running a hotel like?','Where would you put this one?','Why do you watch the entrance?'],
 ['How do you make a film sound real?','Where will people see it?','Do you ever switch off your ears?'],
 ['What do you do for clients?','Who’ll be looking at it?','Is it always this much of a rush?'],
 ['How long did you print here?','Which wall would you use?','Did you keep anything from the shop?'],
 ['Is looking this closely part of the job?','Will this go near your books?','Do you keep the covers you make?'],
 ['Is this your first gallery?','Which wall are you thinking of?','How long have you been saving?'],
 ['What do you do at the studio?','Who works late in the studio?','What makes a wet sidewalk worth a second look?'],
 ['What kind of law do you practice?','Who’s going to live with this?','Do you always start with the fine print?'],
 ['What do you do when you’re away from here?','Which table gets the view?','Does your father still have the keys?'],
 ['How do you work with silence?','Where do you listen together?','How does your sister tell you she likes a song?'],
 ['What does a coach see in a picture?','Where would your team put it?','Why keep the gym open late?'],
 ['What do registrars actually do?','Is the piece for a museum?','What’s in the coat pocket?'],
 ['What do you do in the studio?','Where would this go in the studio?','When does the cap come off?'],
 ['What did you take away from nursing?','Is the picture a gift?','Which shoreline do you remember?'],
 ['Is editing anything like curating?','Where will it go after the edits?','Do you keep the drafts?'],
 ['What do you make at the shop?','Where will people try them on?','How did your husband tie his?'],
 ['What do you look for in a building?','Who passes that wall?','What was your first drawing?'],
 ['What’s keeping you busy these days?','Could your apprentices use it?','Did you really fix the lights?'],
 ['How do you write about a taste?','Where do you test recipes?','Who gets the first bite?'],
 ['What’s it like running the school?','Who waits in that hallway?','Anything left from your first classroom?'],
 ['What do you listen for in a watch?','Where do you want to see it?','Did anyone learn the trade from you?'],
 ['How do you choose a photo?','Who gets to critique the work?','Do you still mark up prints by hand?']
];
const studioQuestions=[
 ['Where do you stand to paint these?','Did your mother watch the windows too?'],
 ['How do you get such a straight cut?','Whose line gauge was it?'],
 ['What happens to the fruit on Sundays?','How does your aunt choose an orange?'],
 ['Where did all the faces go?','What keeps you in the darkroom?'],
 ['How did you make Full Reach?','What made you pick up the tape?'],
 ['Who checks the routes on the quilt?','Do the conductors ever disagree?'],
 ['How do you draw a knot?','Who taught you to tie one?'],
 ['Why paint the empty room?','Who gets the first look?'],
 ['Where do you find those reflections?','What do you remember from the ride home?'],
 ['How do you mix that color?','What would you do with a storefront?'],
 ['Do you sketch the birds first?','Who taught you to sharpen the block?'],
 ['Where do the dancers meet the boxers?','What’s happening at your sister’s gym?'],
 ['When do you have time to carve?','Who’s watching the seawall?'],
 ['Where do the fabrics come from?','What did you buy after the last sale?'],
 ['How long do you get with a wall?','Why does that studio matter?'],
 ['Where do you draw the staircases?','Why save so many landings?'],
 ['How do you make the blue print?','What have the kids taught you?'],
 ['Where do you find these mountains?','What do you make of the missing addresses?'],
 ['Where do the broken pieces go?','What does the repair club do?'],
 ['How long do you get to draw a train?','Who’s the print shop for?'],
 ['How do you fit these fragments together?','Why does she call it a calendar?'],
 ['What time do you paint the harbor?','How do you know that stretch of water?'],
 ['Do you paint the birds from life?','Who will read the book first?'],
 ['Where do you bend the metal?','What did your father leave in the shop?']
];
const studioPriorities=[
 "What did the landlord want?",
 "What went wrong with the last gallery?",
 "Who helped make this possible?",
 "What stays private?",
 "What happened with your last dealer?",
 "Who else worked on these routes?",
 "Why does Friday matter?",
 "Who would you like in that room?",
 "What would your mother notice first?",
 "What would settle it for you?",
 "How much should we say about the bird?",
 "Who else uses the rehearsal room?",
 "What should visitors know about the waves?",
 "How does the family split the work?",
 "Who’s going to the hearing?",
 "What do you keep with the plans?",
 "What do you call the specimens?",
 "What’s on the back of the card?",
 "Who would you bring to the opening?",
 "What will get the print shop open?",
 "What does your aunt remember?",
 "How do you tell the boats apart?",
 "Who would you trust to write about these?",
 "Where does the power come from?"
];
const buyerBriefs=[
 ['Who’s making the call?','The partners, in theory. In practice the receptionist sees the wall eight hours a day. I’m sending her the shortlist first.','Did the last one work out?','The receptionist moved her chair so she could see it. That’s a yes.'],
 ['What’s the room like?','It’s where you wait for the doctor to call you in. Imagine sitting there for forty minutes with no phone.','How did the patients take it?','One of them asked if they could buy the print. The doctor changed the subject.'],
 ['Can I see the floor plan?','See that pencil line? That was supposed to be a wall. The architect put a thermostat right in the middle of it.','Where did the thermostat end up?','On the other wall. Getting it moved cost me three meetings and a lunch.'],
 ['Is this for a new place?','I own two plates, a mattress and fourteen feet of blank wall. My sister thinks I should buy a table first.','Did you buy the table?','Found one on the curb. Dinner under the print looks quite grand from the right angle.'],
 ['What are you collecting?','Street scenes. Give it a year and half the signs will be gone. I found my old tailor in the background of one.','Did you show your tailor?','He pointed out that the guy in the suit was standing on the hem. Typical.'],
 ['Will anyone else be looking at it?','My sister. We buy together and switch apartments every six months. The pictures, I mean.','Whose turn is it this time?','Hers. I got a postcard yesterday with a drawing of an empty nail.']
];
function lineChoices(game,key){
 const role=key[0],id=Number(key.slice(1)),prior=game.stories?.[key]||{};
 const v=role==='v'?game.visitors.find(v=>v.id===id):null;
 const occasion=v?v.serial:game.month;
 let questions,lines;
 if(role==='v'){
  if(!v)return null;
  questions=personalQuestions[id];lines=visitorLines[id];
 }else if(role==='a'){
  questions=[...studioQuestions[id],studioPriorities[id]];
  lines=studioLines[id];
 }else{
  const b=buyerBriefs[id];
  questions=[b[0],b[2]];lines=[b[1],b[3]];
 }
 const heard=prior.heard||[];
 const used=prior.at===occasion?heard.at(-1):null;
 const order=role==='v'?[1,0,2]:role==='a'?[0,2,1]:[0,1];
 // A follow-up about a client's purchase only makes sense after a sale.
 const available=order.filter(n=>!heard.includes(n)&&(role!=='b'||n===0||game.dealHistory?.[key]?.status==='signed'));
 return {questions,lines,occasion,used,heard,available:available.slice(0,role==='b'?1:2)};
}
function tellStory(game,key,n){
 const options=lineChoices(game,key);
 if(!options||options.used!=null||!options.available.includes(n))return false;
 game.stories??={};
 game.stories[key]={at:options.occasion,heard:[...options.heard,n]};
 if(key[0]==='v'){
  const i=Number(key.slice(1)),v=game.visitors.find(v=>v.id===i);
  v.spoken=true;
  if(!game.contacts[i].known){game.contacts[i].known=true;reputation(game,1)}
 }
 return true;
}
function dialogue(key){
 const t=lineChoices(s,key);
 if(!t||t.used==null&&!t.available.length)return '';
 const body=t.used!=null?
  `<small>${esc(t.questions[t.used])}</small><p class="asideReply">“${esc(t.lines[t.used])}”</p>`:
  t.available.map(n=>btn('aside:'+key+':'+n,`<span>${esc(t.questions[n])}</span>`+icon('arrow',14))).join('');
 return `<div class="asideTalk" id="aside-${key}" aria-live="polite">${body}</div>`;
}

function staffLine(s,i){
 const hold=s.followups.find(t=>t.kind==='hold');
 const waiting=s.visitors.find(v=>(v.kind==='hunt'||v.kind==='pair')&&readyHang(s,v));
 const offer=s.visitors.find(v=>v.kind==='offer');
 if(i===0){
  const recent=s.visitors.find(v=>v.findings);
  if(recent)return `I got a moment with ${shortName(recent.id)}. I wrote it down while it was fresh.`;
  if(waiting)return `${shortName(waiting.id)} spotted the new hang. Go over before they head out.`;
  if(hold)return `A reminder about ${works[hold.w].name}. We promised ${shortName(hold.i)} it would stay up through day ${1+(hold.due-1)%30}.`;
  if(!s.open)return 'The door’s shut. I can go over my notes with you if you’ve got a minute.';
  const guest=s.visitors.find(v=>canObserve(s,v));
  if(guest)return `I’m keeping an eye on ${shortName(guest.id)}. Let’s give them a little time.`;
  return s.visitors.length?'I’ve put everything I saw in the address book.':'It’s quiet. I’ll stay by the door.';
 }
 if(s.staffSales>=2)return 'Two sales this month. I’ve got to get those editions packed before I take on another.';
 const warm=s.visitors.find(v=>v.kind==='browse'&&(v.heard||v.spoken||v.daysWithHost>=2));
 if(warm)return `${shortName(warm.id)} is still here. Want me to pick up where you left off?`;
 if(offer)return `${shortName(offer.id)} has a bid for you. I’ll let you handle that one.`;
 if(s.day>=27)return 'Rent’s nearly due. Anything in the mail we could close today?';
 if(!s.open)return s.sold?'I’ll check that the artist payments match the ledger.':'Let’s get a few people through the door first.';
 return s.staffSales?'One more sale and I’m at capacity. Who should I meet?':'Give me an introduction and I’ll follow up as they head out.';
}
