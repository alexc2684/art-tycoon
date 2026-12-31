'use strict';
const {dialogue, validate} = require('../server/dialogue-service.cjs');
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
async function account(authorization, env, fetchImpl, signal) {
  if (typeof authorization!=='string' || !/^Bearer [\w.-]{1,8192}$/.test(authorization)) throw error(401);
  const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:apikey} = env;
  if (!apikey || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) throw error(503);
  const result = await fetchImpl(new URL('/auth/v1/user',url),{
    method:'GET',headers:{apikey,authorization},cache:'no-store',redirect:'error',
    signal:AbortSignal.any([signal,AbortSignal.timeout(2500)])
  });
  if (!result.ok) throw error([401,403].includes(result.status) ? 401 : 503);
  const user = await result.json().catch(()=>null);
  if (user?.role!=='authenticated' || !user.email_confirmed_at || user.is_anonymous ||
      !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(user.id)) throw error(401);
  return user.id;
}
function createHandler(service=dialogue,{env=process.env,fetch:fetchImpl=globalThis.fetch,local=false}={}) {
  return async (req,res)=>{
    function send(status,payload) {
      if (res.destroyed || res.writableEnded) return;
      res.writeHead(status,{'content-type':'application/json; charset=utf-8',
        'cache-control':'no-store','x-content-type-options':'nosniff'});
      res.end(JSON.stringify(payload));
    }
    const fail = (status,reason)=>send(status,{line:'',fallback:true,reason});
    // Non-billable configuration probe for releases. Never return credentials,
    // query a player session, reserve quota or contact a model on GET.
    // A deployment alias may append its own query parameters. Vercel has
    // already routed this handler to /api/dialogue. Only POST can generate.
    if (!local && req.method==='GET') {
      let configured = false;
      try {
        configured = !!(env.VERCEL_ENV==='production' && env.DIALOGUE_ENABLED==='1' &&
          env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY &&
          (env.DIALOGUE_QUOTA==='regional' || (env.KV_REST_API_URL && env.KV_REST_API_TOKEN)) &&
          (env.OPENAI_API_KEY?.trim() || require('@vercel/functions/oidc').getVercelOidcTokenSync()));
      } catch { /* No deployment identity. */ }
      return send(200,{configured,generationTested:false});
    }
    if (req.method!=='POST') return fail(405,'method_not_allowed');
    if (!sameOrigin(req.headers)) return fail(403,'wrong_origin');
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json') return fail(415,'json_required');
    const controller = new AbortController();
    const cancel = ()=>controller.abort();
    res.once('close',cancel);
    try {
      const body = validate(await readBody(req));
      if (res.destroyed || controller.signal.aborted) return;
      if (!local) {
        if (env.VERCEL_ENV!=='production' || env.DIALOGUE_ENABLED!=='1') return fail(503,'disabled');
        // Only the loopback launcher opts out. A Host header or client session
        // can never turn the deployed endpoint into an anonymous model proxy.
        body.session = await account(req.headers.authorization,env,fetchImpl,controller.signal);
      }
      const {issue,...out} = await service(body,{signal:controller.signal});
      // Keep hosted failures diagnosable without logging the player or the conversation.
      if (!local && out.fallback) console.warn('Dialogue fallback',out.reason,issue||'-',out.latencyMs);
      send(200,out);
    } catch (e) {
      if (e?.status===401) return fail(401,'sign_in_required');
      if (e?.status===413) return fail(413,'request_too_large');
      if (e?.status===400 || e instanceof SyntaxError) return fail(400,'invalid_request');
      return fail(503,'service_unavailable');
    } finally { res.removeListener('close',cancel); }
  };
}
module.exports = createHandler();
module.exports.createHandler = createHandler;

