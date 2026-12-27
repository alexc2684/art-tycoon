// A real first sale, made only with visible UI. The test reads the game's
// persisted state after actions. It never sets money, art, RNG or visit state.
'use strict';
module.exports=async function firstSale({action,close,hasText,save,mark,check}){
  await action('open');
  await action('talk:bob',95000);
  await action('ask:bob:need');
  await mark('conversation');
  await action('recommend:bob');
  await action('show:bob:boat');
  check('Inspection',await hasText(/Red Sail/i),'The Red Sail in Bob’s recommendation');
  await mark('inspection');
  await action('pitch:bob:boat:personal');
  await mark('offer');
  await action('deal:bob:full');
  await close();
  const sold=await save(s=>s.art?.boat?.status==='sold');
  const price=sold.art.boat.price;
  const singleSale=s=>s.art.boat.owner==='bob' && s.art.boat.status==='sold' && !s.wall.includes('boat')
    && s.people.bob.buys.filter(b=>b.work==='boat'&&b.amount===price).length===1
    && s.ledger.filter(e=>e.work==='boat'&&e.type==='Sale'&&e.amount===price).length===1;
  check('Sale',singleSale(sold)&&sold.cash===sold.rules.startingCash+price,
    'Bob bought The Red Sail for $'+price+'. Balance $'+sold.cash);
  await action('journal');
  check('Discovery',await hasText(/Bob/i)&&sold.people.bob.notes.length>0,
    'Bob is in the journal with '+sold.people.bob.notes.length+' learned details');
  await mark('journal');
  await close();
  await action('clock');
  await action('sleep');
  await action('tomorrow');
  const next=await save(s=>s.day>sold.day);
  check('Calendar',next.day===sold.day+1 && singleSale(next) && next.cash===sold.cash,
    'Advanced day '+sold.day+' to '+next.day+' with one sale and unchanged proceeds');
  await mark('morning');
  return next;
};
