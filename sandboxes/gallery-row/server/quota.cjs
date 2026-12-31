'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');

// Every attempted provider call reserves one slot before any OpenAI traffic.
// A timeout, refusal or post-generation rejection does not restore its slot.
const limit = (n, fallback) => n === undefined ? fallback :
  (/^\d{1,6}$/.test(n) ? Number(n) : 0);
function quota(env, deployed, fetchImpl, now = Date.now, baseDir = os.tmpdir()) {
  const daily = limit(env.DIALOGUE_DAILY_LIMIT, 250);
  const perSession = limit(env.DIALOGUE_SESSION_LIMIT, 90);
  const perMinute = limit(env.DIALOGUE_MINUTE_LIMIT, 20);
  if (deployed && env.VERCEL_ENV==='production' && env.DIALOGUE_QUOTA==='regional' &&
      !env.KV_REST_API_URL && !env.KV_REST_API_TOKEN) {
    return require('./hosted-quota.cjs').regionalQuota({daily,perSession,perMinute,now,
      cache:()=>require('@vercel/functions').getCache({namespace:'alder'})});
  }
  const sessions = new Map();
  let currentDay = '';
  return async function reserve(session, signal) {
    const t = now(), day = new Date(t).toISOString().slice(0,10);
    const minute = Math.floor(t / 60000);
    if (!daily || !perSession || !perMinute) return 'quota_exhausted';
    if (deployed) {
      // Share the budget across isolates, redeploys and regions. An absent
      // or failed counter must never silently open up unlimited generation.
      const url = env.KV_REST_API_URL, token = env.KV_REST_API_TOKEN;
      if (!url || !token || new URL(url).protocol !== 'https:') return 'quota_unavailable';
      const root = '{alder-dialogue-' + day + '}';
      const sid = createHash('sha256').update(day + session).digest('hex');
      const key = root + ':' + sid;
      const script = [
        "for i=1,3 do",
        " if tonumber(redis.call('GET',KEYS[i]) or '0') >= tonumber(ARGV[i]) then return i end",
        "end",
        "for i=1,3 do",
        " if redis.call('INCR',KEYS[i]) == 1 then redis.call('EXPIRE',KEYS[i],i == 3 and 120 or 90000) end",
        "end",
        "return 0"
      ].join('\n');
      const r = await fetchImpl(url, {
        method:'POST', redirect:'error', signal,
        headers:{authorization:'Bearer '+token, 'content-type':'application/json'},
        body:JSON.stringify(['EVAL',script,3,root,key,key+':'+minute,daily,perSession,perMinute])
      });
      if (!r.ok) return 'quota_unavailable';
      const body = await r.json();
      switch (body?.result) {
        case 0: return null;
        case 1: return 'daily_limit';
        case 2: return 'session_limit';
        case 3: return 'rate_limit';
        default: return 'quota_unavailable';
      }
    }
    if (currentDay !== day) { sessions.clear(); currentDay = day; }
    const row = sessions.get(session) || {requests:0};
    if (row.minute !== minute) { row.minute = minute; row.recent = 0; }
    if (row.recent >= perMinute) return 'rate_limit';
    if (row.requests >= perSession) return 'session_limit';
    // The private local file contains only one anonymous byte per attempted
    // request. O_APPEND plus post-write size check keeps concurrent launches
    // within the daily count, even if both see one remaining slot.
    const dir = path.join(baseDir, 'alder-dialogue-'+(process.getuid?.() ?? 'local'));
    fs.mkdirSync(dir, {recursive:true, mode:0o700});
    const info = fs.lstatSync(dir);
    if (!info.isDirectory() || (process.getuid && (info.uid !== process.getuid() || (info.mode & 0o077)))) return 'quota_unavailable';
    const mode = fs.constants.O_APPEND | fs.constants.O_CREAT | fs.constants.O_WRONLY | fs.constants.O_NOFOLLOW;
    const fd = fs.openSync(path.join(dir,day+'.count'),mode,0o600);
    try {
      const file = fs.fstatSync(fd);
      if (!file.isFile() || file.nlink !== 1 || (process.getuid && file.uid !== process.getuid())) return 'quota_unavailable';
      if (file.size >= daily) return 'daily_limit';
      fs.writeSync(fd,'.');
      if (fs.fstatSync(fd).size > daily) return 'daily_limit';
    } finally { fs.closeSync(fd); }
    row.recent++; row.requests++; sessions.set(session,row);
    return null;
  };
}
module.exports = {quota};

