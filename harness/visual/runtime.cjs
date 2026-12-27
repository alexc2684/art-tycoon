// The local graphics adapter needs a canvas and a compiler, never a display.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {createRequire}=require('node:module');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');

function compile(){
  const include=path.resolve(path.dirname(process.execPath),'../include/node');
  if(!fs.existsSync(path.join(include,'node_api.h')))throw Error('Install the Node development headers in '+include);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gallery-visual-'));
  try{
    const target=path.join(dir,'raster.node');
    const platform=process.platform==='darwin'?['-bundle','-undefined','dynamic_lookup']:['-fPIC','-shared'];
    execFileSync('clang++',['-std=c++17','-O3','-ffp-contract=off',...platform,'-I'+include,
      path.join(__dirname,'raster.cpp'),'-o',target],{timeout:60000});
    return require(target).run;
  } finally {fs.rmSync(dir,{recursive:true,force:true})}
}

module.exports=async function runtime(gameDir,includeCatalogue=false){
  const local=createRequire(path.join(gameDir,'package.json'));
  const cached=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node');
  const canvas=local.resolve('@napi-rs/canvas',{paths:[gameDir,__dirname,cached]});
  const {createCanvas,loadImage}=require(canvas);
  const T=await import(pathToFileURL(path.join(path.dirname(local.resolve('three')),'three.module.js')).href);
  const render=require('./raster.cjs')(T,createCanvas,compile());

  // Decoded images are supplied through the same texture paths as the game.
  const records=new Map(),art={};
  global.window={artPack:{}};
  global.document={
    createElement:()=>createCanvas(1,1),
    createElementNS(_,name){
      const o=createCanvas(1,1);
      if(name!=='img')return o;
      let loaded;
      o.addEventListener=(ev,cb)=>{if(ev==='load')loaded=cb};
      o.removeEventListener=()=>{};
      Object.defineProperty(o,'src',{set(url){
        const a=records.get(url);
        if(!a)throw Error('Missing texture '+String(url).slice(0,80));
        o.width=a.width;o.height=a.height;o.getContext('2d').drawImage(a,0,0);
        loaded?.call(o,{target:o});
      }});
      return o;
    }
  };
  for(const [id,n] of Object.entries({bay:'window',boat:'boat',fruit:'fruit'})){
    const file=path.join(gameDir,'Content/Gallery/art/cove-'+n+'.webp');
    const data=fs.readFileSync(file),url='data:image/webp;base64,'+data.toString('base64');
    const img=await loadImage(data);
    Object.defineProperty(img,'src',{value:url});
    records.set(url,img);window.artPack['cove-'+n]=url;
    art[id]=new T.Texture(img);art[id].colorSpace=T.SRGBColorSpace;
  }
  if(includeCatalogue){
    const dir=path.join(gameDir,'Content/Gallery/art');
    for(const file of fs.readdirSync(dir).filter(n=>/^w[0-9]+\.webp$/.test(n)).sort()){
      const bytes=fs.readFileSync(path.join(dir,file)),url='data:image/webp;base64,'+bytes.toString('base64');
      records.set(url,await loadImage(bytes));window.artPack[path.parse(file).name]=url;
    }
  }
  let seed=0x524f57;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {RowGame}=await import(pathToFileURL(path.join(gameDir,'World/quarry/play.js')).href);
  return {game:new RowGame(art),render,createCanvas,loadImage,T};
};
