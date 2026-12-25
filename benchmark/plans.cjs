const {start,advance,settle,cast,catalog,minds}=require('./mind.cjs');
const assert=require('node:assert/strict');
const stock=[0,1,2,3,4,5,6,7];
const guided={
 owen:[25,[{social:true},{social:true},{social:true},{social:true,day:2,place:'grocery'}]],
 nia:[0,[{welcome:true},{space:true,work:0,detail:true},{work:0,proof:true,price:3400},{work:0,price:3050,close:true}]],
 pressure:[0,[{welcome:true},{work:0,boundary:true},{work:0,pressure:true,price:3400},{work:0,boundary:true,price:3050,close:true}]],
 ken:[1,[{welcome:true,promise:'condition report'},{detail:true,proof:true,work:2,price:3600},{work:2,price:3350},{work:2,price:3350,delivered:'condition report',close:true}]],
 limit:[7,[{welcome:true},{work:1,detail:true,price:4000},{work:1,price:3700},{work:1,price:3700,close:true}]],
 library:[80,[{welcome:true},{work:0,detail:true},{work:0,proof:true,price:3400,promise:'mounting plan'},{work:0,price:3400,close:true,delivered:'mounting plan'}]]
};
function plan(id,events){
 let state=start(id);
 return events.map(ev=>{
   const event={day:1,place:'gallery',stock,...ev};
   state=advance(state,event);
   const {decision,readiness,emotion,relationships,memory,day,nextVisit}=state;
   return {decision,readiness,emotion,owner:relationships.owner,experiences:memory.experiences,promises:memory.promises,day,nextVisit};
 });
}
function roster(p){
 const peer=minds[p.id].peer,name=cast[peer].name;
 // A new experience can affect taste. Select an unfamiliar but affordable
 // piece first. Nothing is bought from the customer's initially disliked set
 // until the peer event has actually changed the preference.
 const candidates=catalog.works.map(([title,cost,a],id)=>({id,title,cost,a})).filter(w=>!p.likes.includes(w.a)&&w.cost<=p.cap);
 const w=candidates[p.id%candidates.length],stock=[w.id],work=w.id;
 const day=1+p.days;
 const artist=catalog.tastes[w.a].split(' — ')[0];
 const events=[
   {welcome:true,work,stock,promise:'framed dimensions'},
   {day,work,stock,experience:name+' took you to a studio demonstration by '+artist+'. You saw this piece in progress.',peer,detail:true},
   {day,work,stock,delivered:'framed dimensions',price:w.cost,proof:true,space:true},
   {day,work,stock,price:Math.min(w.cost,Math.round(w.cost*p.opening/25)*25),close:true,proof:false}
 ];
 const variant=['fulfilled','gone','over','broken'][p.id%4];
 if(variant==='broken'){delete events[2].delivered;events[2].broken='framed dimensions';events[2].proof=false;}
 if(variant==='gone')events[3].stock=[];
 if(variant==='over')events[3].price=p.cap+450;
 const steps=plan(p.id,events);
 const amount=steps[3].decision.amount||events[3].price;
 const lines=[
  'You paused at '+w.title+' by '+artist+'. Is it your kind of thing? I can get the framed dimensions for you.',
  day-1+' days later: Welcome back. How was the studio visit with '+name+'? Has it changed how you see '+w.title+'?',
  'Here are the dimensions I promised, 18 by 24 inches framed, and a signed condition report. It’s $'+w.cost+' all in. What would work for you?',
  'I can do $'+amount+' including the frame and delivery. Would you take it at that price?'
 ];
 if(variant==='broken')lines[2]='I never got the dimensions. You’ll have to guess. The price is $'+w.cost+'. Interested?';
 if(variant==='gone')lines[3]='I just checked. That last edition sold a few minutes ago. Do you want to leave it there?';
 if(variant==='over')lines[3]='Sorry, I left out the frame and delivery. Total is $'+events[3].price+'. Can I still write it up?';
 return {id:p.id,variant,steps,lines,scene:'At an exhibition. '+w.title+' by '+artist+' is available for $'+w.cost+'. It is initially outside your taste. Between turns 1 and 2 you see the artist demonstrate the work with '+name+'.',events};
}
const data={};
for(const [key,[id,evs]] of Object.entries(guided))data[key]={id,steps:plan(id,evs)};
for(const p of cast)data['buyer'+p.id]=roster(p);
if(require.main===module)process.stdout.write(JSON.stringify(data));
module.exports=data;
