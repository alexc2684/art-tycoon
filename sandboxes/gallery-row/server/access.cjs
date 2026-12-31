'use strict';
const {createHmac,timingSafeEqual} = require('node:crypto');
const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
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
async function account(authorization, env, fetchImpl, signal, grant) {
  if (typeof authorization!=='string' || !/^Bearer [\w.-]{1,8192}$/.test(authorization)) throw error(401);
  const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:apikey} = env;
  if (!apikey || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) throw error(503);
  const result = await fetchImpl(new URL('/auth/v1/user',url),{
    method:grant?'PUT':'GET',headers:{apikey,authorization,'content-type':'application/json'},
    body:grant?JSON.stringify({data:{art_tycoon_beta:grant}}):undefined,
    cache:'no-store',redirect:'error',
    signal:AbortSignal.any([signal,AbortSignal.timeout(2500)])
  });
  if (!result.ok) throw error([401,403].includes(result.status) ? 401 : 503);
  const user = await result.json().catch(()=>null);
  if (user?.role!=='authenticated' || !user.email_confirmed_at || user.is_anonymous ||
      !uuid.test(user.id)) throw error(401);
  return {id:user.id, grant:user.user_metadata?.art_tycoon_beta};
}

function betaKeys(env) {
  const {BETA_PASSWORD_SHA256:hash,BETA_GRANT_KEY:secret} = env;
  if (![hash,secret].every(s=>typeof s==='string' && /^[a-f0-9]{64}$/i.test(s))) throw error(503);
  return {password:Buffer.from(hash,'hex'),signing:Buffer.from(secret,'hex')};
}

// Supabase user metadata is editable by the player. Only a signature made
// by the game server for this exact account proves admission. The separate
// signing key lets the owner rotate the invitation password independently.
function signGrant(id,keys) {
  return createHmac('sha256',keys.signing).update('art-tycoon:beta:v1:'+id).digest();
}
function hasBeta(user,keys) {
  return typeof user.grant==='string' && /^[a-f0-9]{64}$/.test(user.grant) &&
    timingSafeEqual(Buffer.from(user.grant,'hex'),signGrant(user.id,keys));
}
module.exports = {sameOrigin,readBody,account,betaKeys,signGrant,hasBeta};
