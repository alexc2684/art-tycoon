'use strict';
(function(h){
 const {B,S,btn,esc,money,icon,art,image,artistFace,work,who,row,panel,hide,toast,place,city,date}=h;
 const card=(a,text,sub,action,disabled=false)=>btn(action,`${a||''}<span class="grow"><b>${esc(text)}</b><small>${esc(sub)}</small></span>${icon('arrow',17)}`,'bayCard',disabled);
 const swatches={wall:[['Chalk','#f5e8d4'],['Sea glass','#adc8b6'],['Blush','#e9b1a1'],['Indigo','#7c8eab']],floor:[['Oak','#cc9460'],['Maple','#ffe0b9'],['Walnut','#7c4836'],['Slate','#7e9094']],lights:[['Daylight','#f1e5b7'],['Amber','#ffb658'],['Cool','#c0d7ee'],['Spotlight','#fffdf7']]};
 const tabs=(list,selected)=>`<div class="bayTabs">${list.map(([id,n])=>btn(id,n,id===selected?'selected':'')).join('')}</div>`;
 let selectedSlot=null,selectionOwner=null;
 function selection(s){
   if(selectionOwner!==s.wall){selectionOwner=s.wall;selectedSlot=null}
   if(selectedSlot!=null&&selectedSlot>=s.capacity)selectedSlot=null;
 }
 function visitorFocus(s){
   for(const v of s.visitors||[])if(!s.wall.includes(v.focus)||v.focus==null){v.focus=S.focus(s,v.id);v.studied=false}
 }
 const origin=(s,id)=>(Array.isArray(s.inherited)?s.inherited:[0,4]).includes(id)||B.rate?.(s,id)===0?'Inherited original':'On consignment';
 function collection(){
   const s=h.s;selection(s);
   const available=B.available(s),selected=selectedSlot!=null&&selectedSlot<s.capacity?selectedSlot:null;
   const slots=s.wall.slice(0,s.capacity).map((id,k)=>{
    const w=id==null?null:work(id),active=selected===k;
    return `<div class="hangSlot${active?' isSelected':''}${w?'':' isEmpty'}" role="listitem"><span class="hangNumber">${String(k+1).padStart(2,'0')}</span>${btn('select:'+k,`<span class="hangFrame">${w?image(id,'hangImage'):`<span class="hangEmpty">${icon('plus',24)}</span>`}</span>`,'hangSelect',false,`aria-label="Select wall ${k+1}${w?' · '+esc(w.name):' · empty'}" aria-pressed="${active}"`)}<span class="hangMeta"><b>${w?esc(w.name):'Empty wall'}</b><small>${active?'Selected':w?esc(w.artist):'Select to place'}</small></span>${w?btn('piece:'+k,'Details','hangDetails'):''}</div>`
   }).join('');
   const shelf=list=>list.map(id=>{const w=work(id);return btn(selected==null?'chooseSlot:'+id:'hang:'+selected+':'+id,`${image(id,'hangThumb')}<span class="hangMeta"><b>${esc(w.name)}</b><small>${esc(w.artist)} · ${origin(s,id)}</small></span>${selected==null?icon('arrow',16):'<span class="hangPlace">Hang</span>'}`,'hangWork',false,`aria-label="${selected==null?'Choose a wall for ':'Hang '}${esc(w.name)}"`)}).join('');
   const own=available.filter(id=>B.owned(s,id)),loans=available.filter(id=>!B.owned(s,id));
   panel('Collection','Hang a show',`${tabs([['works','Wall'],['archive','Sold ('+s.saleBook.length+')'],['artists','Artists']],'works')}<div class="hangEditor">
    <div class="hangTop"><span>${selected==null?'On view':'Swap with another wall or pick a replacement'}</span><b>${s.wall.slice(0,s.capacity).filter(id=>id!=null).length} / ${s.capacity}</b></div>
    <div class="hangWall" role="list" aria-label="Wall positions">${slots}</div>
    <div class="hangActions">${selected!=null&&s.wall[selected]!=null?btn('unhang:'+selected,icon('swap',16)+' Unhang','hangGhost'):''}${s.capacity<5?btn('business','Expand to '+(s.capacity+1),'hangQuiet'):''}${btn('dismiss','Done','hangDone')}</div>
    ${own.length?`<section class="hangSection"><h3>In storage</h3><div class="hangStorage">${shelf(own)}</div></section>`:''}
    ${loans.length?`<details class="loanList" ${selected!=null?'open':''}><summary>Borrow from your artists · ${loans.length} works</summary><div class="hangStorage">${shelf(loans)}</div></details>`:''}
   </div>`,'wide')
 }
 function piece(k){
   const s=h.s;selection(s);const id=s.wall[k];
   if(k>=s.capacity)return;
   if(id==null)return choose(k);
   const w=work(id);
   panel('Wall '+(k+1)+' · '+w.medium,w.name,`<div class="split"><div>${image(id,'heroArt')}</div><div>
     <div class="identity">${artistFace(w.a)}<h3>${esc(w.artist)}</h3></div><p>${artists[w.a].bio}</p>
     ${row('Asking price',money(w.price))}${row('Your share',money(B.take(s,id,w.price)))}
     ${btn('choose:'+k,'Change work '+icon('works'),'primary')}
     ${btn('unhang:'+k,'Unhang','textbtn')}
     ${s.visitors.length&&place()==='gallery'?btn('showTo:'+id,'Show a visitor '+icon('chat'),'listen'):''}</div></div>
     ${btn('works',icon('back')+' Collection','textbtn')}`,'wide')
 }
 function choose(k){
   const s=h.s;selection(s);selectedSlot=k;B.ensureSupply(s);
   const ids=[...B.available(s),...s.wall.filter(id=>id!=null&&id!==s.wall[k])];
   panel(s.name,'Choose a work',`<div class="bayGrid">${ids.map(id=>btn('hang:'+k+':'+id,`${image(id)}<b>${esc(work(id).name)}</b><small>${work(id).artist} · ${money(work(id).price)}</small>${s.wall.includes(id)?'<small>Swap with wall '+(s.wall.indexOf(id)+1)+'</small>':''}`,'bayTile')).join('')}</div>
    ${!ids.length?btn('fair','Meet more artists','primary'):''}${btn('works',icon('back')+' Collection','textbtn')}`,'wide')
 }
 function chooseSlot(id){
    const s=h.s;selection(s);panel(work(id).name,'Where should it hang?',`<div class="displayWall">${s.wall.slice(0,s.capacity).map((w,i)=>btn('hang:'+i+':'+id,(w==null?'<span class="emptyArt">+</span>':image(w))+'<b>Wall '+(i+1)+'</b>','bayTile')).join('')}</div>${btn('works','Back','textbtn')}`)
 }
  function select(k){
   const s=h.s;selection(s);if(!Number.isInteger(k)||k<0||k>=s.capacity)return;
   if(selectedSlot==null){selectedSlot=k;collection();return}
   if(selectedSlot===k){selectedSlot=null;collection();return}
   const from=selectedSlot,to=k;[s.wall[from],s.wall[to]]=[s.wall[to],s.wall[from]];selectedSlot=to;visitorFocus(s);h.world?.sync();collection();
  }
  function unhang(k){
   const s=h.s;selection(s);if(!Number.isInteger(k)||k<0||k>=s.capacity||s.wall[k]==null)return;
   const title=work(s.wall[k]).name;s.wall[k]=null;selectedSlot=k;visitorFocus(s);
   if(document.querySelector('.hangEditor')){h.world?.sync();collection()}else hide();toast(title+' moved to storage.');
  }
 function hang(k,id){
   const s=h.s;selection(s);
   if(k<0||k>=s.capacity||!Number.isInteger(k)||!B.offered(s,id)||!s.wall.includes(id)&&!B.available(s).includes(id))return;
   const old=s.wall[k],other=s.wall.indexOf(id);
   if(other>=0)s.wall[other]=old;s.wall[k]=id;
   selectedSlot=k;visitorFocus(s);
   if(document.querySelector('.hangEditor')){h.world?.sync();collection()}else hide();toast(work(id).name+' is on view.')
 }
 function archive(){
   const s=h.s;panel('Sales','Sold originals',`${tabs([['works','Wall'],['archive','Sold ('+s.saleBook.length+')'],['artists','Artists']],'archive')}
    ${[...s.saleBook].reverse().map(r=>`<div class="bayItem">${image(r.work,'stampArt')}<div class="grow"><h3>${esc(work(r.work).name)}</h3><small>${esc(who(r.id)?.name||r.id)} · Day ${r.day} · ${city(r.city)}</small><small>${money(r.net)} to gallery</small></div><b>${money(r.price)}</b></div>`).join('')||'<p>Sold originals will appear here.</p>'}`)
 }
 function ledger(){
   const s=h.s;
   panel('Accounts','Ledger',`${row('In the till',money(s.cash))}${row('Weekly bills · day '+(7*Math.ceil(s.day/7)),money(B.weekly(s)))}${row('Remaining after bills',money(s.cash-B.weekly(s)))}
    ${btn('archive',s.saleBook.length+' originals sold '+icon('arrow'),'listen')}<h4>Transactions</h4>${[...s.log].reverse().map(t=>row('<small>Day '+t.day+'</small> &nbsp; '+esc(t.label),money(t.value))).join('')||row('Grandma’s savings',money(1250))}`)
 }
 function business(){
   const s=h.s;
   panel(city(s.city)+' · '+money(s.cash),'Manage gallery',`${tabs([['business','Operations'],['shop','Interior'],['travel','Cities'],['ledger','Ledger']],'business')}
    ${row('Next bill · day '+7*Math.ceil(s.day/7),money(B.weekly(s)))}${B.choices(s).map(o=>card('',o.title+(o.cost?' · '+money(o.cost):''),o.detail,'buyAct:'+o.id,o.disabled)).join('')}${btn('artists','Studio relationships '+icon('arrow'),'listen')}`)
 }
 function shop(){
   if(place()!=='gallery')return panel('Interiors','Visit your gallery',btn('go:gallery','Go to gallery','primary'),'small');
   const s=h.s;
   panel('Interiors · '+money(s.cash),'Make it yours',`${tabs([['business','Operations'],['shop','Interior'],['travel','Cities'],['ledger','Ledger']],'shop')}
    <div class="finishes">${Object.entries(swatches).map(([k,list])=>`<h4>${k} · ${s.decor[k]===0?'From $100':list[s.decor[k]][0]}</h4><div class="swatchRow">${list.map(([label,c],i)=>{
      const owned=!i||s.decorPaid?.includes(k+i);
      return btn('finish:'+k+':'+i,`<i style="background:${c}"></i>${label}<small>${s.decor[k]===i?'In use':owned?'Owned':money(i*100)}</small>`,s.decor[k]===i?'selected':'',!owned&&s.cash<i*100)
    }).join('')}</div>`).join('')}</div><h4>Furniture</h4>
    ${fixtures.map((f,i)=>card(`<img class="stampArt" src="${art('d'+i)}" alt="">`,['Walnut bench','Ficus tree','Reading table','Bronze sculpture'][i],s.items.includes(i)?'Move':money(f.cost),'put:'+i,!s.items.includes(i)&&s.cash<f.cost)).join('')}`)
 }
 function furnish(i){
   const s=h.s;
   if(!fixtures[i]||s.items.includes(i)||!B.spend(s,fixtures[i].name,fixtures[i].cost))return false;
   s.items.push(i);return true
 }
 function travel(){
   const s=h.s;
   panel('Travel · '+money(s.cash),'Your galleries',`${B.cities(s).map(c=>card(icon(c.id==='haven'?'home':'gallery',24),c.name,c.id===s.city?'You’re here':c.owned?'Visit · free':c.reason+' · '+money(c.cost),'route:'+c.id,c.id===s.city||!c.unlocked)).join('')}
     ${btn('dismiss','Stay in '+city(s.city),'textbtn')}`)
 }
 function route(id){
   const s=h.s,c=B.cities(s).find(x=>x.id===id);
   if(!c?.unlocked||id===s.city)return;
   const n=city(s.city),rent=B.cities(s).find(x=>x.id===s.city).rent+300+B.roomRent(s.city,s.capacity);
   panel('New address',c.name,`${row(c.owned?'Travel':'Opening cost',c.owned?'Free':money(c.cost))}${row('Local rent',money(c.rent)+' / week')}
    ${c.owned?btn('moveCity:'+id+':visit','Visit '+c.name+' '+icon('arrow'),'primary')+btn('sellBranch:'+id,'Sell this lease · '+money(B.proceeds(s,id)),'textbtn'):
     `<h4>What happens to ${n}?</h4>${card('','Keep it with a manager',money(rent)+' per week including rent · automatic sales','moveCity:'+id+':keep')}
      ${card('','Sell the lease','Receive '+money(B.proceeds(s))+' · furniture stays behind','sellLease:'+id)}`}
    ${btn('travel','Back','textbtn')}`,'small')
 }
 function moveCity(id,mode){
   const s=h.s,from=s.city,out=B.move(s,id,mode);
   if(from===s.city)return toast(out);
   h.mount();toast(out)
 }
 function goals(){
   const s=h.s;
   panel('Career · '+s.rep+' reputation','Your ambitions',B.goals(s).map(g=>`<div class="bayItem ${g.done?'done':''}">${icon(g.done?'check':'goals')}<div class="grow"><h3>${esc(g.title)}</h3><small>${esc(g.detail)}</small></div></div>`).join('')+btn('travel','Explore new cities '+icon('arrow'),'listen'))
 }
 function event(){
   const e=B.event(h.s);if(!e)return;
   panel('Day '+h.s.day,e.title,`<p class="narrative">${esc(e.body)}</p><div class="choices">${e.options.map(o=>btn('resolve:'+o.id,o.label+icon('arrow'),'outline',o.disabled)).join('')}</div>`,'small','')
 }
 function sleep(night=false){
   const s=h.s;
   if(B.event(s))return event();
   panel(date(),night?'Midnight':'Sleep until morning?',`${s.day%7===0?row('Weekly expenses tonight',money(B.weekly(s))):''}${row('Today’s sales',s.saleBook.filter(r=>r.day===s.day).length)}
    ${btn('wake','Sleep '+icon('sleep'),'primary')}${night?'':btn('dismiss','Stay up','textbtn')}`,'small',night?'':'dismiss')
 }
 function wake(){
   const s=h.s;if(s.pending)return event();
   const before=s.cash;B.sleep(s);S.morning(s);h.morning();s.hour=8;s.month=Math.ceil(s.day/28);if(s.day%28===1)s.assisted=0;
   if(s.day===2||s.day===8||s.day===29)B.note(s,'From Grandma’s desk',({2:'If the door sticks, give it a lift. If a customer sticks around, give them a chair.',8:'A busy room won’t tell you who will come back tomorrow. Remember the quiet ones.',29:'I kept the ferry timetable in my desk for years before I bought a ticket. There’s no hurry.'})[s.day]);
   if(s.cash<0)B.note(s,'A short week','A day of framing at the harbor workshop pays $620. Find it on the town map.');
   hide();if(s.pending)return event();
   toast(date()+(s.cash!==before?' · '+money(s.cash-before):''))
 }
 h.register({works:()=>{selectedSlot=null;collection()},piece:k=>piece(+k),select:k=>select(+k),choose:k=>choose(+k),chooseSlot:id=>chooseSlot(+id),hang:(k,id)=>hang(+k,+id),unhang:k=>unhang(+k),ledger,archive,business,shop,travel,route,goals,sleep:()=>sleep(false),night:()=>sleep(true),wake,moveCity,
 sellBranch:id=>panel('Managed gallery','Sell the lease in '+city(id)+'?',`<p>Unsold paintings return to storage. You keep your current gallery.</p>${btn('closeBranch:'+id,'Sell for '+money(B.proceeds(h.s,id)),'primary')}${btn('route:'+id,'Go back','textbtn')}`,'small'),
 closeBranch:id=>{const msg=B.move(h.s,id,'sell');travel();toast(msg)},
 sellLease:id=>panel('Move to '+city(id),'Sell the lease in '+city(h.s.city)+'?',`<p>Unsold paintings return to storage. The room and furnishings are released.</p>${btn('moveCity:'+id+':sell','Sell for '+money(B.proceeds(h.s))+' and move','primary')}${btn('route:'+id,'Go back','textbtn')}`,'small'),
 resolve:id=>{const out=B.resolve(h.s,id);hide();toast(out)},
 buyAct:id=>{const msg=B.act(h.s,id);h.refresh();business();toast(msg)},
 finish:(k,i)=>{const s=h.s,n=+i;if(!swatches[k]?.[n])return;const paid=s.decorPaid??=[];if(!n||paid.includes(k+n)||B.spend(s,swatches[k][n][0],n*100)){if(!paid.includes(k+n))paid.push(k+n);s.decor[k]=n;h.refresh();shop()}},
 put:id=>{hide();if(h.world)h.world.beginPlace(+id);else if(furnish(+id))h.refresh()},
 care:()=>{if(h.s.watered===h.s.day)return toast('The soil is still damp.');h.s.watered=h.s.day;toast('A new leaf has unfurled.')},
 sculpture:()=>toast('A bronze curl of sea foam, cast at low tide.')});
 Object.assign(h,{card,tabs,event,furnish})
})(window.Bay);
