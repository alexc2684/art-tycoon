'use strict';
const {dialogue, validate} = require('../server/dialogue-service.cjs');
const {sameOrigin,readBody,account,betaKey,hasBeta} = require('../server/access.cjs');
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
          env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY && betaKey(env) &&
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
        const user = await account(req.headers.authorization,env,fetchImpl,controller.signal);
        if (!hasBeta(req.headers,user,betaKey(env))) return fail(403,'beta_required');
        body.session = user.id;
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

