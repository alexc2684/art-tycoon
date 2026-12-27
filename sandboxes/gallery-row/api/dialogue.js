'use strict';
const {dialogue} = require('../server/dialogue-service.cjs');
const maxBody = 16384;
function sameOrigin(headers) {
  const host = headers.host;
  if (!host || !headers.origin) return false;
  if (headers['sec-fetch-site'] && headers['sec-fetch-site']!=='same-origin') return false;
  // Loopback is the only HTTP host. Never construct a URL from forwarded headers.
  const protocol = /^(?:127\.0\.0\.1|localhost)(?::[0-9]+)?$/.test(host) ? 'http:' : 'https:';
  try {
    const u = new URL(headers.origin);
    return u.protocol===protocol && u.host===host && headers.origin===u.origin;
  } catch { return false; }
}
const error = status=>Object.assign(new Error('Invalid request'),{status});
async function readBody(req) {
  if (Number(req.headers['content-length']) > maxBody) throw error(413);
  // Vercel supplies parsed JSON. Node's HTTP server supplies a readable body.
  if (req.body!==undefined) {
    const raw = typeof req.body==='string' || Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(raw)>maxBody) throw error(413);
    return JSON.parse(raw);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += Buffer.byteLength(chunk);
    if (size>maxBody) throw error(413);
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function createHandler(service=dialogue) {
  return async (req,res)=>{
    function send(status,payload) {
      if (res.destroyed || res.writableEnded) return;
      res.writeHead(status,{'content-type':'application/json; charset=utf-8',
        'cache-control':'no-store','x-content-type-options':'nosniff'});
      res.end(JSON.stringify(payload));
    }
    const fail = (status,reason)=>send(status,{line:'',fallback:true,reason});
    if (req.method!=='POST') return fail(405,'method_not_allowed');
    if (!sameOrigin(req.headers)) return fail(403,'wrong_origin');
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json') return fail(415,'json_required');
    const controller = new AbortController();
    const cancel = ()=>controller.abort();
    res.once('close',cancel);
    try {
      const body = await readBody(req);
      if (res.destroyed || controller.signal.aborted) return;
      const out = await service(body,{signal:controller.signal});
      send(200,out);
    } catch (e) {
      if (e?.status===413) return fail(413,'request_too_large');
      if (e?.status===400 || e instanceof SyntaxError) return fail(400,'invalid_request');
      return fail(503,'service_unavailable');
    } finally { res.removeListener('close',cancel); }
  };
}
module.exports = createHandler();
module.exports.createHandler = createHandler;

