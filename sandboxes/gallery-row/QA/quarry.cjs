// Package only this isolated part of Alder Cove. Only configured hosted builds can start a campaign.
const path=require('node:path'),fs=require('node:fs'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'..');
function sdkGzip(){
 const sdk=esbuild.buildSync({stdin:{contents:"export {createClient} from '@supabase/supabase-js'",resolveDir:root},
   bundle:true,minify:true,write:false,platform:'browser',target:'es2021',format:'esm'}).outputFiles[0].contents;
 return require('node:zlib').gzipSync(sdk,{level:9}).toString('base64');
}
function build(dest=path.join(root,'dist/Gallery-Row-3D.html'),env=process.env){
 const url=env.SUPABASE_URL?.trim().replace(/\/$/,'')||'';
 const key=env.SUPABASE_PUBLISHABLE_KEY?.trim()||'';
 // These two values are embedded in the public HTML. Never accept a secret or a service-role JWT.
 if((url||key)&&(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!/^sb_publishable_[\w-]+$/.test(key))){
   throw Error('Set both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (sb_publishable_…), or omit both for a menu-only build.');
 }
 const dir=path.join(root,'World/quarry'),assets=path.join(root,'Content/Gallery/art');
 const data=(name,type)=>'data:'+type+';base64,'+fs.readFileSync(path.join(assets,name)).toString('base64');
 const songs={cafe:data('cafe.mp3','audio/mpeg'),tavern:data('tavern.mp3','audio/mpeg')};
 const pics={};for(const file of fs.readdirSync(assets).sort()){
   if(/^(cove-(boat|fruit|window)|w[0-9]+)\.webp$/.test(file))pics[file.slice(0,-5)]=data(file,'image/webp');
 }
 const gzip=url?sdkGzip():'';
 const define={__AUTH_GZIP__:JSON.stringify(gzip),__GALLERY_URL__:JSON.stringify(url),__GALLERY_KEY__:JSON.stringify(key)};
 const js=esbuild.buildSync({entryPoints:[path.join(dir,'main.js')],define,bundle:true,charset:'utf8',minify:true,write:false,platform:'browser',target:'es2021',legalComments:'inline',format:'iife'}).outputFiles[0].text;
 const license=fs.readFileSync(path.join(root,'Content/Gallery/THREE-LICENSE.txt'),'utf8');
 // Keep the configured edition within the single-page budget without
 // reducing image quality or removing dialogue.
 const css=esbuild.transformSync(fs.readFileSync(path.join(dir,'career.css'),'utf8'),
   {loader:'css',minify:true,charset:'utf8',target:['chrome100','safari15']}).code;
 const source=fs.readFileSync(path.join(dir,'index.html'),'utf8')
   .replace('@@CLOUD@@',url)
   .replace('/*CAREER*/',()=>css)
   .replace('@@DM@@',data('dm-sans.woff2','font/woff2')).replace('@@FRAUNCES@@',data('fraunces.woff2','font/woff2'))
   .replace('<!--BUNDLE-->',()=>'<!-- Three.js\n'+license+'-->\n<script>window.artSong='+JSON.stringify(data('score.mp3','audio/mpeg'))+
     ';window.shopSongs='+JSON.stringify(songs)+';window.artPack='+JSON.stringify(pics)+';</script>\n<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
 fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,source);
 console.log('Built',dest,fs.statSync(dest).size,'bytes');
}
if(require.main===module)build(process.argv[2]);
module.exports={build,sdkGzip};
