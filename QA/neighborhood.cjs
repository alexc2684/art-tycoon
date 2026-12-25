const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');

const source=['cast','ensemble','voices','sim','encounters','negotiation','campaign','neighbors','block'].map(f=>fs.readFileSync(`Content/Gallery/${f}.js`,'utf8')).join('\n');

function checks(){
  const originalCount=24;
  const base=()=>startGame(1,'Neighborhood QA',[0,2,4,6,1]);
  const openAt=(s,id)=>{s.pointer=id;switchDoor(s);assert.equal(s.visitors[0]?.id,id);};
  const leaveAndNext=s=>{leaveVenue(s);advanceDay(s);};
  const wallChoice=(s,i)=>s.wall.map(id=>works[id]).find(w=>people[i].likes.includes(w.a)&&w.price<=people[i].cap&&!s.contacts[i].bought.includes(w.id));
  // Old saves have 24 contacts and no neighborhood metadata; migration adds all four buyers.
  const migrated=base();
  migrated.contacts=migrated.contacts.slice(0,originalCount);
  assert.equal(loadCampaign(migrated),migrated);
  assert.equal(migrated.contacts.length,people.length);
  assert.equal(migrated.contacts.length,originalCount+newNeighbors.length);
  assert(migrated.contacts.slice(originalCount).every(c=>c.seen===0&&!c.lost&&Array.isArray(c.observations)));
  assert(visitShop(migrated,'cafe'));
  const restoredNeighbor=aroundTown(migrated,'cafe')[0];
  assert(restoredNeighbor!==undefined);assert(meetNeighbor(migrated,restoredNeighbor));
  assert(replyToNeighbor(migrated,restoredNeighbor,0));
  leaveVenue(migrated);

  // New buyers expose both voice topics through the normal walk-in path.
  assert.equal(people.length,28);
  assert.equal(fairReplies.length,artists.length);
  assert.equal(new Set(regulars).size,12);
  assert.equal(people.length,asks.length);
  assert.equal(people.length,buyerVoices.length);
  for(const id of regulars){
    const story=neighborStories[id];
    assert(story.collector.includes('{title}'));
    assert(story.options.every(row=>row.length===5&&row.every(Boolean)));
    assert(wallChoice(base(),id));
  }
  for(let newcomer=originalCount;newcomer<people.length;newcomer++)for(const topic of ['art','pace','price']){
    const s=base();openAt(s,newcomer);
    assert(listen(s,newcomer,topic));
    assert.equal(s.visitors[0].topic,topic);
    assert.equal(guestReply(s.visitors[0]),newReply(s.visitors[0]));
    assert(guestReply(s.visitors[0]));
  }

  // Counter purchases apply independently: coffee enables one extra question, pears
  // extend the next gallery visit, and neither action shares anything with a neighbor.
  const cafe='cafe',grocery='grocery';
  const c=base();assert(visitShop(c,cafe));c.cash=counterGoods[cafe].price-1;
  assert.equal(buyTreat(c),false);c.cash=100;assert.equal(buyTreat(c),true);assert.equal(buyTreat(c),false);
  const g=base();assert(visitShop(g,grocery));assert.equal(buyTreat(g),true);assert.equal(buyTreat(g),false);
  const free=base();assert(visitShop(free,cafe));free.stamps=4;free.cash=0;
  assert.equal(buyTreat(free),true);assert.equal(free.cash,0);assert.equal(free.stamps,0);

  leaveVenue(c);switchDoor(c);
  assert(listen(c,0));assert(!listen(c,0));assert(listen(c,0,'art'));assert(!listen(c,0,'price'));
  leaveVenue(g);switchDoor(g);assert.equal(g.visitors[0].ttl,10);
  assert(!g.fruitBowl);
  const cat=base();visitShop(cat,cafe);
  assert.equal(catPick(cat).pats,1);assert.equal(catPick(cat).pats,1);
  leaveAndNext(cat);visitShop(cat,grocery);assert.equal(catPick(cat).pats,2);

  // A regular neighborhood contact must meet, choose, continue, ask about art,
  // and explicitly request a postcard before they can return to the gallery.
  const m=base();assert(visitShop(m,cafe));
  const id=aroundTown(m,cafe).find(i=>{const next=base();next.day=2;next.outing=cafe;return aroundTown(next,cafe).includes(i);});
  assert(id!==undefined);assert.equal(replyToNeighbor(m,id,0),false);assert.equal(followConversation(m,id),false);
  assert.equal(askAboutArt(m,id),false);assert.equal(meetNeighbor(m,id),m.contacts[id].social);
  assert.equal(m.contacts[id].social.days,1);assert(replyToNeighbor(m,id,0));assert.equal(m.contacts[id].social.choice,0);
  assert.equal(replyToNeighbor(m,id,1),false);assert(followConversation(m,id));assert.equal(followConversation(m,id),false);
  assert(askAboutArt(m,id));const bond=m.contacts[id].social.bond;assert.equal(askAboutArt(m,id),true);assert.equal(m.contacts[id].social.bond,bond);
  assert.equal(postcard(m,id,999),false);assert.equal(postcard(m,id,m.wall[0]),compatible(m,id,works[m.wall[0]])?true:false);
  assert.equal(m.contacts[id].social.wish,compatible(m,id,works[m.wall[0]])?m.wall[0]:undefined);
  leaveVenue(m);advanceDay(m);assert(visitShop(m,cafe));assert(meetNeighbor(m,id));assert.equal(m.contacts[id].social.days,2);
  assert(neighborMemory(m,id).length>0);

  // Lost contacts never return, and gallery visitors never duplicate.
  const lost=base(),lostId=people.findIndex(p=>p.style!==2);openAt(lost,lostId);assert(lost.visitors.length===1);assert(pitch(lost,lostId,lost.wall[0],2));
  assert.equal(lost.contacts[lostId].lost,true);switchDoor(lost);arrive(lost);
  assert(!lost.visitors.some(v=>v.id===lostId));
  assert(!aroundTown(lost,cafe).includes(lostId));
  assert(!aroundTown(lost,grocery).includes(lostId));
  const noDup=base();switchDoor(noDup);const first=noDup.visitors.map(v=>v.id);arrive(noDup);
  assert.equal(new Set(noDup.visitors.map(v=>v.id)).size,noDup.visitors.length);
  assert.deepEqual(noDup.visitors.map(v=>v.id),first);

  // Returning from the fair is free; the guest set remains available for the resumed visit.
  const fair=base();const before=fair.cash;assert(attend(fair));const charged=before-fair.cash;
  leaveVenue(fair);fairCrowd(fair);const guests=[...(fair.fairGuests||[])];assert(guests.length>0);
  assert(returnToFair(fair));assert.equal(before-fair.cash,charged);assert.equal(fair.meeting,true);
  assert.deepEqual(fair.fairGuests,guests);
  fair.booths=[4,5];fair.fairConvos={4:1};assert(!pinRibbon(fair,4));
  fair.fairConvos[5]=1;assert(!pinRibbon(fair,6));assert(pinRibbon(fair,4));assert(!pinRibbon(fair,5));
  assert.equal(fair.rep,1);assert.equal(fair.day,3);assert.equal(charged,fairFee);
  const old=base();old.fair=true;
  assert(loadCampaign(old).fairPitched);
  assert(returnToFair(old));leaveVenue(old);
  choose(old,0);settle(old);nextMonth(old);assert(!old.fairPitched);assert(!returnToFair(old));

  // Postcard request -> walk back -> eligible sale; title is remembered and the sale cannot repeat.
  const sale=base(), buyer=aroundTown(sale,cafe)[0];assert(visitShop(sale,cafe));assert(meetNeighbor(sale,buyer));
  assert(replyToNeighbor(sale,buyer,0));assert(followConversation(sale,buyer));assert(askAboutArt(sale,buyer));
  const work=wallChoice(sale,buyer);assert(work);assert(postcard(sale,buyer,work.id));assert.equal(sale.contacts[buyer].social.wish,work.id);
  assert(walkBack(sale,buyer));assert.equal(requestedWork(sale,buyer),work);
  assert.equal(walkBack(sale,buyer),false);assert.equal(postcard(sale,buyer,work.id),false);
  const sold=pitch(sale,buyer,work.id,people[buyer].style);assert.equal(sold[0],'Sold');
  assert.equal(sale.saleBook.length,1);assert(sale.contacts[buyer].bought.includes(work.id));
  assert.equal(sale.contacts[buyer].social.letter.work,work.id);
  assert.equal(pitch(sale,buyer,work.id,people[buyer].style),null);
  assert.equal(sale.saleBook.length,1);
  advanceDay(sale);assert.equal(sale.inbox.filter(m=>m.type==='postcard'&&m.guest===buyer&&m.w===work.id).length,1);
  advanceDay(sale);assert.equal(sale.inbox.filter(m=>m.type==='postcard'&&m.guest===buyer&&m.w===work.id).length,1);
  assert.equal(sale.cash,18000+work.price/2);
  console.log('Passed neighborhood migration, buyers, counters, meetings, fair return, and postcard sale checks.');
}

vm.runInNewContext(source+`\n;(${checks.toString()})()`,{assert,console});
