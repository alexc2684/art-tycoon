'use strict';
function staffLine(s,i){
 const hold=s.followups.find(t=>t.kind==='hold');
 const waiting=s.visitors.find(v=>(v.kind==='hunt'||v.kind==='pair')&&readyHang(s,v));
 const offer=s.visitors.find(v=>v.kind==='offer');
 if(i===0){
  const recent=s.visitors.find(v=>v.findings);
  if(recent)return `I’ve been watching ${shortName(recent.id)}. Here’s what I noticed.`;
  if(waiting)return `${shortName(waiting.id)} noticed the new piece. Go over before they head out.`;
  if(hold)return `A reminder about ${works[hold.w].name}. We told ${shortName(hold.i)} we’d keep it up until day ${1+(hold.due-1)%30}.`;
  if(!s.open)return 'We’re closed. I’ll be by the desk when you open up.';
  const guest=s.visitors.find(v=>canObserve(s,v));
  if(guest)return `I’m keeping an eye on ${shortName(guest.id)}. Let’s give them a little time.`;
  return s.visitors.length?'I’m waiting for a chance to speak to someone.':'It’s quiet. I’ll stay by the door.';
 }
 if(s.staffSales>=2)return 'That’s two sales for me this month. I need to get both pieces packed before I take on anything else.';
 const warm=s.visitors.find(v=>canFollowUp(s,v));
 if(warm)return `${shortName(warm.id)} is still here. Want me to follow up with them?`;
 if(offer)return `${shortName(offer.id)} has made an offer. I’ll let you handle that one.`;
 if(s.day>=27)return 'Rent’s nearly due. Anything in the mail we could close today?';
 if(!s.open)return s.sold?'I’ll check that the artist payments match the ledger.':'Let’s get a few people through the door first.';
 return s.staffSales?'I can take one more sale this month. Who should I meet?':'Give me an introduction and I’ll follow up as they head out.';
}
