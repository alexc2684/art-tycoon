'use strict';
const {createHash,timingSafeEqual} = require('node:crypto');
const {sameOrigin,readBody,account,betaKey,hasBeta,issueCookie} = require('../server/access.cjs');

function createHandler({env=process.env,fetch:fetchImpl=globalThis.fetch}={}) {
  // A short per-account cooldown on each warm instance limits repeated guesses.
  const failures = new Map();
  return async (req,res)=>{
    function send(status,cookie,ok=status===200) {
      if (res.destroyed || res.writableEnded) return;
      const headers = {'content-type':'application/json; charset=utf-8',
        'cache-control':'no-store','x-content-type-options':'nosniff'};
      if (cookie) headers['set-cookie'] = cookie;
      res.writeHead(status,headers);
      res.end(JSON.stringify({ok}));
    }
    if (req.method!=='POST') return send(405);
    if (!sameOrigin(req.headers)) return send(403);
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json') return send(415);
    try {
      const key = betaKey(env);
      const body = await readBody(req);
      if (!body || typeof body!=='object' || Array.isArray(body) ||
          Object.keys(body).some(k=>k!=='password')) return send(400);
      const user = await account(req.headers.authorization,env,fetchImpl,AbortSignal.timeout(5000));
      // A session inquiry succeeds even when the next step is a password.
      if (!Object.hasOwn(body,'password')) return send(200,null,hasBeta(req.headers,user,key));
      if (typeof body.password!=='string' || !body.password || body.password.length>256) return send(400);
      const now = Date.now();
      for (const [id,entry] of failures) if (entry.until<=now) failures.delete(id);
      const entry = failures.get(user.id) || {count:0,until:now+60000};
      if (entry.count>=8) return send(429);
      const digest = createHash('sha256').update(body.password).digest();
      if (!timingSafeEqual(digest,key)) {
        entry.count++;
        failures.set(user.id,entry);
        return send(403);
      }
      failures.delete(user.id);
      return send(200,issueCookie(user,key));
    } catch (e) {
      return send(e instanceof SyntaxError ? 400 : [401,413].includes(e?.status) ? e.status : 503);
    }
  };
}
module.exports = createHandler();
module.exports.createHandler = createHandler;
