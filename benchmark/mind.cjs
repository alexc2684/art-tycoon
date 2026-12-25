// Side-effect-free simulation core for the benchmark branch. Only the host
// supplies verified events, work IDs, day, and money. Never parse a purchase
// out of generated dialogue. State is plain JSON so visits can be resumed.
const fs=require('node:fs'),path=require('node:path');
const load=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'));
const minds=load('minds.json'),catalog=load('catalog.json');
const cast=['orchard','neighborhood','collectors','clients'].flatMap(f=>load('personas/'+f+'.json'));
module.exports=require('../Content/Gallery/life-mind.js')(cast,catalog,minds);
