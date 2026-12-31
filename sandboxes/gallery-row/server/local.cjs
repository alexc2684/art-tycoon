'use strict';
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');
const beta = require('../api/beta.js');
const handler = require('../api/dialogue.js').createHandler(undefined,{local:true});

function createServer(dialogueHandler=handler) {
  const html = fs.readFileSync(path.join(__dirname,'..','dist','Gallery-Row-3D.html'));
  return http.createServer({headersTimeout:10000,requestTimeout:15000}, (req,res)=>{
    const port = req.socket.localPort;
    const host = req.headers.host;
    if (host!=='127.0.0.1:'+port && host!=='localhost:'+port) {
      res.writeHead(403); res.end(); return;
    }
    if (req.url==='/api/beta') return beta(req,res);
    if (req.url==='/api/dialogue') return dialogueHandler(req,res);
    if (req.url!=='/' || !['GET','HEAD'].includes(req.method)) {
      res.writeHead(404); res.end(); return;
    }
    res.writeHead(200,{
      'content-type':'text/html; charset=utf-8','cache-control':'no-store',
      // The HTML's additional policy restricts cloud connections to the configured project.
      'content-security-policy':"connect-src 'self' data: blob: https://*.supabase.co; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
      'x-content-type-options':'nosniff','referrer-policy':'no-referrer'
    });
    res.end(req.method==='GET'?html:undefined);
  });
}

if (require.main===module) {
  const port = Number(process.env.PORT || process.env.BAY_PORT || 52920);
  const server = createServer();
  server.on('error', e=>{
    console.error('Unable to start the local game ('+e.code+'). Try PORT=0 to choose an available port.');
    process.exitCode=1;
  });
  server.listen(port,'127.0.0.1',()=>{
    const url = 'http://127.0.0.1:'+server.address().port+'/';
    console.log(url);
    if (process.argv.includes('--open') && process.platform==='darwin') {
      require('node:child_process').execFile('/usr/bin/open',[url],err=>{
        if (err) console.error('Open the address above in a browser.');
      });
    }
  });
}
module.exports = {createServer};

