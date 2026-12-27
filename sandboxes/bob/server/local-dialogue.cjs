'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const service = require('./dialogue-service.cjs');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.resolve(ROOT,'dist');
const token = crypto.randomBytes(18).toString('base64url');
const limit = 16000;
function sameOrigin(req) {
  const host = req.headers.host;
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host || '')) return false;
  return !req.headers.origin || req.headers.origin === `http://${host}`;
}
function send(res, status, type, body) { res.writeHead(status, {'content-type': type, 'cache-control':'no-store'}); res.end(body); }
const server = http.createServer((req,res) => {
  if (!sameOrigin(req)) return send(res,403,'application/json',JSON.stringify({error:'forbidden',reason:'local same-origin only'}));
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === `/s/${token}/api/dialogue`) {
    if (req.method !== 'POST') return send(res,405,'application/json',JSON.stringify({error:'method_not_allowed'}));
    let raw=''; req.on('data',chunk => { raw += chunk; if (raw.length > limit) req.destroy(); });
    req.on('end', async () => { try { const out=await service.dialogue(JSON.parse(raw),{rateKey:req.socket.remoteAddress}); send(res,200,'application/json',JSON.stringify(out)); } catch(e) { send(res,e.status||400,'application/json',JSON.stringify({error:e.code||'dialogue_error',reason:e.message||'Dialogue unavailable.'})); } });
    return;
  }
  if (req.method !== 'GET' || !url.pathname.startsWith(`/s/${token}/`)) return send(res,404,'text/plain','Not found');
  const rel=url.pathname.slice(`/s/${token}/`.length)||'index.html'; const file=path.resolve(DIST,rel);
  if (!file.startsWith(DIST+path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res,404,'text/plain','Not found');
  const type=({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json'})[path.extname(file)]||'application/octet-stream'; send(res,200,type,fs.readFileSync(file));
});
server.listen(Number(process.env.BAY_PORT??52919),'127.0.0.1',()=>{
  const bob=process.argv.includes('--bob-sandbox');
  const url=`http://127.0.0.1:${server.address().port}/s/${token}/`+(bob?'Bob-Sandbox.html':'');
  console.log(url);
  if(bob && process.platform==='darwin') {
    require('node:child_process').execFile('/usr/bin/open',[url],err=>{
      if(err)console.error('Open the address above in your browser.');
    });
  }
});
