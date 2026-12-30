// Package only this isolated part of Alder Cove. Standalone offline play plus optional same-origin dialogue service.
const path=require('node:path'),fs=require('node:fs'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'..');
function build(dest=path.join(root,'dist/Gallery-Row-3D.html')){
 const dir=path.join(root,'World/quarry'),assets=path.join(root,'Content/Gallery/art');
 const data=(name,type)=>'data:'+type+';base64,'+fs.readFileSync(path.join(assets,name)).toString('base64');
 const songs={cafe:data('cafe.mp3','audio/mpeg'),tavern:data('tavern.mp3','audio/mpeg')};
 const pics={};for(const file of fs.readdirSync(assets).sort()){
   if(/^(cove-(boat|fruit|window)|w[0-9]+)\.webp$/.test(file))pics[file.slice(0,-5)]=data(file,'image/webp');
 }
 const js=esbuild.buildSync({entryPoints:[path.join(dir,'main.js')],bundle:true,minify:true,write:false,platform:'browser',target:'es2021',legalComments:'inline',format:'iife'}).outputFiles[0].text;
 const license=fs.readFileSync(path.join(root,'Content/Gallery/THREE-LICENSE.txt'),'utf8');
 const source=fs.readFileSync(path.join(dir,'index.html'),'utf8')
   .replace('/*CAREER*/',()=>fs.readFileSync(path.join(dir,'career.css'),'utf8'))
   .replace('@@DM@@',data('dm-sans.woff2','font/woff2')).replace('@@FRAUNCES@@',data('fraunces.woff2','font/woff2'))
   .replace('<!--BUNDLE-->',()=>'<!-- Three.js\n'+license+'-->\n<script>window.artSong='+JSON.stringify(data('score.mp3','audio/mpeg'))+
     ';window.shopSongs='+JSON.stringify(songs)+';window.artPack='+JSON.stringify(pics)+';</script>\n<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
 fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,source);
 console.log('Built',dest,fs.statSync(dest).size,'bytes');
}
if(require.main===module)build(process.argv[2]);
module.exports={build};
