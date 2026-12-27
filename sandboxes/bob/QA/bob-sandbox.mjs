// An offline sandbox contains all scenes, fonts and a static non-WebGL fallback.
// This file has no dependency on the campaign bundle, user data, or any key.
import {buildSync} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {snapshots} from './bob-frames.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=path.join(root,'World/bob-sandbox');
const game=path.join(root,'Content/Gallery');
const asset=(file,type='image/webp')=>'data:'+type+';base64,'+fs.readFileSync(file).toString('base64');
export function build(dest=path.join(root,'dist/Bob-Sandbox.html')){
  const images={
    gallery:asset(path.join(root,'World/gallery-row/art/gallery.webp')),
    sail:asset(path.join(game,'art/cove-boat.webp')),
    ...snapshots()
  };
  const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
  const css=read('style.css').replace(/url\(([\w-]+\.woff2)\)/g,(_,name)=>'url('+asset(path.join(game,'art',name),'font/woff2')+')');
  const js=buildSync({entryPoints:[path.join(dir,'app.js')],bundle:true,format:'iife',target:'es2022',platform:'browser',minify:true,write:false}).outputFiles[0].text;
  const copyright=['THREE-LICENSE.txt','art/dm-sans-LICENSE.txt','art/fraunces-LICENSE.txt'].map(n=>fs.readFileSync(path.join(game,n),'utf8')).join('\n');
  const html=read('sandbox.html').replace('/*ASSETS*/',()=>'window.BOB_ASSETS='+JSON.stringify(images)+';')
    .replace('/*STYLE*/',()=>css).replace('/*CODE*/',()=>js.replace(/<\/script/gi,'<\\/script'))
    .replace('</html>',()=>'<!-- '+copyright.replaceAll('--','—')+' -->\n</html>');
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,html);
  return dest;
}
if(path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) console.log(build(process.argv[2]));
