'use strict';
// Terms are locked when a deal is signed. Receipts always use the rate on that day.
const studioRate=(s,a)=>s.contracts?.[a]?.share??50;
const galleryCut=(s,w,price=w.price)=>price-Math.round(price*studioRate(s,w.a)/100);
const inMoney=n=>Math.max(0,Math.round(n/25)*25);
const dealNow=(s,m)=>m&&!m.done&&(m.type==='artist'?!s.roster.includes(m.a):!!m.buyer&&m.m===s.month&&saleable(s,m.w));
const artistTerms=m=>m.terms||{freight:900,share:50};
const whoBuys=['Ira Bloom · Advisory','Ada Li · Advisory','Mika West · Advisory','June Farrow · Collector','Wes Hall · Collector','Ari Sanz · Collector'];
const dealParty=m=>m.buyer?'b'+Math.max(0,whoBuys.indexOf(m.buyer)):'a'+m.a;
const pctof=(amount,pct)=>Math.round(amount*pct/100);
function declineOffer(s,m){
 if(!dealNow(s,m))return false;
 if(m.buyer)trackArt(s,m.w,'passes');
 m.done=true;m.read=true;m.status='Declined';
 const key=dealParty(m);
 s.dealHistory??={};s.dealHistory[key]={status:'declined',month:s.month};
 return true;
}
function closeDeal(s,m){
 if(!dealNow(s,m))return false;
 const ok=m.buyer?mailSale(s,m):signArtist(s,m.a,false,artistTerms(m));
 if(!ok)return false;
 m.done=true;m.status=m.buyer?'Sold':'Signed';
 s.dealHistory??={};s.dealHistory[dealParty(m)]={status:'signed',month:s.month,w:m.w};
 return true;
}
function counterArtist(s,m,shipping,share){
 if(!dealNow(s,m)||m.type!=='artist'||m.final||!Number.isInteger(shipping)||shipping<0||shipping>900||![45,50,55,60,65].includes(share))return false;
 const artist=artists[m.a],old=artistTerms(m);
 if(shipping===old.freight&&share===old.share)return false;
 const rounds=(m.rounds||0)+1;
 const weight=[59,35,51][artist.want];
 const flex=[130,60,105][artist.want]+Math.min(140,s.rep*2)+(m.a%4)*20;
 const target=900-flex;
 const effective=shipping+(share-50)*weight;
 m.rounds=rounds;m.lastAsk={freight:shipping,share};
 if(effective>=target){
  m.terms={freight:shipping,share};m.status='Agreed';m.final=true;
  m.answer=studioAsks[m.a][1];
 }else{
  const offerShare=share<=50?55:Math.min(65,share+5);
  const minFreight=Math.max(0,Math.ceil((target-(offerShare-50)*weight)/25)*25);
  m.terms={freight:Math.min(900,minFreight),share:offerShare};
  m.final=rounds>=2;
  m.status=m.final?'Final offer':'Counteroffer';
  m.answer=m.final?'I’ve gone over the quote again. These are the last terms I can manage.':studioAsks[m.a][2];
 }
 return true;
}
function counterBuyer(s,m,price){
 if(!dealNow(s,m)||!m.buyer||m.final||!Number.isInteger(price)||price<=m.amount||price>50000)return false;
 const ix=whoBuys.indexOf(m.buyer),list=works[m.w].price,ceiling=Math.max(m.amount,inMoney(list*([1.02,.985,1.06,1.1,1.04,1.085][ix]||1)+s.rep*1.5));
 m.lastAsk=price;m.rounds=(m.rounds||0)+1;m.final=true;
 if(price<=ceiling){m.amount=price;m.status='Agreed';m.answer=['The partners signed off. Shall I have the receptionist call you?','The clinic approved it. Can you send the invoice today?','The architects found room in the budget. Let’s finish this.','I guess the table can wait. Put my name on it.','Fair. I’ve wanted this one since I saw it.','My sister just texted a thumbs-up. We can do that.'][ix]}
 else if(price>ceiling*1.18){
   m.done=true;m.status='Withdrawn';m.answer=['The partners just took it off the shortlist. I’m sorry.','I can’t get the clinic to approve that. We’ll pass.','That’s a whole wall of built-ins. We’ll leave it.','That’s my security deposit. I’m out.','I’ll stick with the collection I have for now.','At that price we’d both have to sell something. We’ll pass.'][ix];
 }else{
   m.amount=ceiling;m.status='Final offer';m.answer='That’s beyond my reach. This is the best I can do today.';
 }
 return true;
}
function mailIntro(s,m){
 if(m.type==='artist')return studioAsks[m.a][0];
 const w=works[m.w],r=s.dealHistory?.[dealParty(m)];
 if(r?.status==='signed'&&r.w!==m.w&&works[r.w])return `After ${works[r.w].name}, I’m ready for another. Can we agree on ${w.name}?`;
 if(r?.status==='declined'&&r.month<s.month)return `We couldn’t agree last time. Would you consider this offer for ${w.name}?`;
 return [
  `My client keeps coming back to ${w.name}. Would you sell it for this amount?`,
  `I showed ${w.name} at the planning meeting. We can move today, within budget.`,
  `Our shortlist is down to two. Where could we land on ${w.name}?`,
  `I measured the wall twice. I’d like to make an offer on ${w.name}.`,
  `Could I buy ${w.name} before the show changes?`,
  `I’m still thinking about ${w.name}. Here’s my opening bid.`
 ][Math.max(0,whoBuys.indexOf(m.buyer))];
}
