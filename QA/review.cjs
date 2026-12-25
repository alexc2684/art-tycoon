
// Validate the independent ratings against the shipped lines. A rewritten or
// new line needs a fresh review. This script never assigns its own scores.
const fs=require('node:fs'),assert=require('node:assert/strict');
const rows=require('./dialogue-ratings.json');
const source=['cast','ensemble','neighbors','voices','sim','block','backstories','encounters','campaign','deals-ui','negotiation','cameos','ui','conversation','outing-ui']
  .map(f=>fs.readFileSync('Content/Gallery/'+f+'.js','utf8')).join('\n');
assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
for(const row of rows){
 assert(Number.isInteger(row.score)&&row.score>=7&&row.score<=10,row.id);
 if(row.first<7)assert(row.before&&row.before!==row.text,row.id);
 const expression=row.text.replace(/\$\{([^}]*)\}/g,(_,expr)=>"'+"+expr+"+'");
 assert(source.includes(row.text)||source.includes(expression),`Review changed dialogue at ${row.id}`);
}
const rewrites=rows.filter(r=>r.first<7).length;
console.log(`Verified ${rows.length} rated lines and templates, including ${rewrites} rewrites below the original threshold. Minimum ${Math.min(...rows.map(x=>x.score))}/10.`);
