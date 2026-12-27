import {STORIES} from './collection-stories.js';

// The first three settled purchases ARE the collection. Unlike the event log
// and mailbox, these records never expire, including on pre-collection saves.
const chapters=['why','personal','thanks'];
export const COLLECTION_SIZE=chapters.length;
export const completed=person=>person.buys.length>=COLLECTION_SIZE;

// A later visit is for a gift. Don't describe a fourth space on the buyer's wall.
export function giftResponse(id,line){
 if(line==='buy')return STORIES[id].giftBuy;
 if(line==='hold')return 'Please set it aside for a day. I want to check that it’ll be right for them.';
 if(line==='decline')return 'It’s lovely, but I had something else in mind for them.';
 if(line==='another')return 'I’d like to see another piece before I choose a gift.';
 if(line==='counter')return 'I put aside {price} for the gift. That’s what I can offer.';
}

export function collection(game,id){
 const buyer=game.s.people[id],story=STORIES[id];
 const frames=buyer.buys.slice(0,COLLECTION_SIZE).map(({work,day,amount},i)=>({
  work,day,amount,stage:i+1,
  quote:story[chapters[i]](game.works[work].title,game.works[buyer.buys[0].work].title)
 }));
 const complete=completed(buyer);
 return {count:frames.length,complete,frames,gift:complete?story.gift:'',description:complete?story.description:''}
}
