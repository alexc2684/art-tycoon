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
      !uuid.test(user.id)) throw error(401);
  // Only read claims after Auth has verified this exact bearer token.
  // The session ID survives token refresh, but changes with each new login.
  let claims;
  try { claims = JSON.parse(Buffer.from(authorization.split('.')[1],'base64url')); }
  catch { throw error(401); }
  if (claims?.sub!==user.id || !uuid.test(claims.session_id)) throw error(401);
  return {id:user.id, sessionId:claims.session_id};
}

const cookieName = '__Host-art-beta';
function betaKey(env) {
  const hash = env.BETA_PASSWORD_SHA256;
  if (!/^[a-f0-9]{64}$/i.test(hash)) throw error(503);
  return Buffer.from(hash,'hex');
}

// Never send the password or its verifier back. Rotating the secret also
// invalidates all grants. Each grant needs the matching verified session.
function signature(user,expires,key) {
  return createHmac('sha256',key).update(['beta-v1',user.id,user.sessionId,expires].join(':')).digest();
}
function issueCookie(user,key) {
  const age = 30*24*60*60;
  const expires = Math.floor(Date.now()/1000)+age;
  const value = expires+'.'+signature(user,expires,key).toString('hex');
  return cookieName+'='+value+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Strict';
}
function hasBeta(headers,user,key) {
  const cookie = headers.cookie?.split(/;\s*/).find(pair=>pair.startsWith(cookieName+'='));
  const match = cookie?.slice(cookieName.length+1).match(/^([0-9]{10})\.([a-f0-9]{64})$/);
  return !!match && Number(match[1])*1000>Date.now() &&
    timingSafeEqual(Buffer.from(match[2],'hex'),signature(user,match[1],key));
}
module.exports = {sameOrigin,readBody,account,betaKey,issueCookie,hasBeta};
