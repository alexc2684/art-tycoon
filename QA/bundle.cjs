
const fs=require('fs'), path=require('path');
const dir='Content/Gallery/';
const read=n=>fs.readFileSync(dir+n,'utf8');
const uri=(n,mime)=>'data:'+mime+';base64,'+fs.readFileSync(dir+n).toString('base64');
let pack={};for(const x of fs.readdirSync(dir+'art'))if(/\.(jpg|png|webp)$/.test(x)){
  pack[path.parse(x).name]=uri('art/'+x,x.endsWith('.jpg')?'image/jpeg':x.endsWith('.webp')?'image/webp':'image/png')
}
// The portrait atlas belongs in the stylesheet even for file:// builds.
const fonts=read('game.css').replace('url(art/neighbors.png)',()=>'url('+pack.neighbors+')').replace(/url\((art\/[a-z-]+\.woff2)\)/g,(_,url)=>'url('+uri(url,'font/woff2')+')');
delete pack.neighbors;
const copyright=read('THREE-LICENSE.txt')+'\n'+['fraunces','dm-sans'].map(n=>read(`art/${n}-LICENSE.txt`)).join('\n');
let page=read('index.html')
 .replace('<link rel="stylesheet" href="hanging.css">',()=>`<style>${read('hanging.css')}</style>`)
 .replace('<link rel="stylesheet" href="life.css">',()=>`<style>${read('life.css')}</style>`)
 .replace(/<link rel="preload"[^>]*>/g,'')
 .replace(/<link rel="manifest"[^>]*>/g,'')
 .replace('href="touch-icon.png"',()=>'href="'+uri('touch-icon.png','image/png')+'"')
 .replace('<link rel="stylesheet" href="game.css">',()=>`<style>${fonts}</style>\n<!-- ${copyright} -->`)
 .replace(/<body\b[^>]*>/,tag=>`${tag}<script>window.artSong=${JSON.stringify(uri("art/score.mp3","audio/mpeg"))};window.artPack=${JSON.stringify(pack)}</script>`)
 .replace(/<script src="(.*?)"><\/script>/g,(_,src)=>`<script>\n${read(src)}\n</script>`);
if(!page.includes('window.artPack=')||!page.includes('window.BayData='))throw Error('Missing offline data');
fs.writeFileSync('Art Tycoon.html',page);console.log('Packed assets',Object.keys(pack).length);
