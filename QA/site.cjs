// Stage the static, browser-ready files separately from desktop and engine source.
const {cpSync, mkdirSync} = require('node:fs');
const dir = 'Content/Gallery';
mkdirSync('dist', {recursive:true});
for(const name of [
  'classic.html','life.css','hanging.css','life-data.js','life-social.js','life-mind.js','life-business.js','life-portraits.js','life.js','life-scenes.js','life-conversations.js','life-town.js','life-gallery.js','life-play.js',
  'index.html','game.css','cast.js','sim.js','ensemble.js','voices.js','neighbors.js','block.js','outing-ui.js','sound.js',
  'campaign.js','cameos.js','negotiation.js','encounters.js','backstories.js','conversation.js','deals-ui.js','walk-loader.js','gallery3d.js','guide.js','ui.js','THREE-LICENSE.txt',
  'app.webmanifest','touch-icon.png','icon192.png','icon512.png','art'
]) cpSync(dir+'/'+name,'dist/'+name,{recursive:true,filter:p=>!p.split(/[\\/]/).at(-1).startsWith('.')});
