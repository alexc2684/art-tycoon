
const fs=require('node:fs'),esbuild=require('esbuild');
const folder='Content/Gallery/';
esbuild.buildSync({
 nodePaths:[require('node:path').resolve(require.resolve('three'),'../../..')],
 entryPoints:['World/entry.js'],outfile:folder+'gallery3d.js',globalName:'Orchard3D',
 format:'iife',platform:'browser',target:'es2021',bundle:true,minify:true,legalComments:'inline'
});
const prints={};
for(let id=0;id<96;id++)prints[id]='data:image/jpeg;base64,'+fs.readFileSync(folder+'art/w'+id+'.jpg').toString('base64');
fs.writeFileSync(folder+'prints.js','window.galleryPrints='+JSON.stringify(prints)+';');
fs.copyFileSync(require.resolve('three').replace(/build[/\\]three\.cjs$/,'LICENSE'),folder+'THREE-LICENSE.txt');
console.log('Bundled 3D scene and local textures.');

// Bundle public game content separately from private benchmark captures and server configuration.
const readJson=name=>JSON.parse(fs.readFileSync('benchmark/'+name+'.json','utf8'));
const groups=['orchard','neighborhood','collectors','clients'];
const buyers=groups.flatMap(f=>readJson('personas/'+f));
const lines=groups.flatMap(f=>JSON.parse(fs.readFileSync(folder+'dialogue/'+f+'.json','utf8')));
const fields=['day','ask','answer','follow','reply','later','gallery','taste'];
if(lines.length!==buyers.length||lines.some((entry,i)=>entry.id!==i||fields.some(key=>typeof entry[key]!=='string'||!entry[key].trim())))throw Error('Missing buyer exchange');
const bayData={buyers,lines,minds:readJson('minds'),cast:readJson('supporting-cast'),catalog:readJson('catalog')};
if(buyers.length!==108||buyers.some((p,i)=>p.id!==i))throw Error('Bad cast ordering');
fs.writeFileSync(folder+'life-data.js','window.BayData='+JSON.stringify(bayData)+';');
