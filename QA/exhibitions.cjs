const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=['cast','ensemble','voices','neighbors','block','sim','cameos','backstories','negotiation','encounters','conversation','campaign'].map(k=>fs.readFileSync('Content/Gallery/'+k+'.js','utf8')).join('\n');
const test=()=>{
function* walls(placed,stock){
 if(placed.length===5){yield placed;return}
 for(let i of stock)yield* walls([...placed,i],stock.filter(x=>x!==i))
}
let solutions=briefs.map((b,i)=>{
 let v=startGame(1,'Test',[0,1,2,3,4]);v.month=1+i;
 for(let hang of walls([],[0,1,2,3,4,5,6,7])){
   v.wall=hang;
   if(b[2](v)){
    assert(submitShow(v));assert.equal(v.day,4);assert(!submitShow(v));
    return hang
   }
 }
 throw Error('Impossible show '+b[0]);
});
let q=startGame(2,'One',[0,1,2,3,4]);
order(q,'collector');const old=q.inbox[0];choose(q,1);settle(q);nextMonth(q);assert(!mailSale(q,old));
for(let j=0;j<32;j++){order(q,'collector');mailSale(q,q.inbox[0])}
assert.equal(q.placements.length,5);assert.equal(new Set(q.saleBook.map(row=>row.id)).size,5);assert(q.wall.every(id=>id===null));
assert(hangWork(q,0,unlocked(q)[0].id));
switchDoor(q);listen(q,0);depart(q,0);assert(invite(q,0));depart(q,0);assert(!invite(q,0));assert.equal(q.visitors.length,0);
console.log('Passed',solutions.length,'exhibitions, exclusive appointments, expired offers and no duplicate mail purchases');
};
vm.runInNewContext(source+'\n;('+test.toString()+')()',{console,assert});
