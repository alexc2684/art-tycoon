'use strict';
const {createHash, randomUUID} = require('node:crypto');

// For the small, single-region, email-verified deployment. Serialize updates on
// a warm instance, then confirm the reservation in the regional runtime cache.
// Cache eviction and concurrent isolates preclude a transactional spending cap.
// For public signups use the atomic Redis path in quota.cjs instead.
function regionalQuota({daily,perSession,perMinute,cache,now}) {
  let tail = Promise.resolve();
  let lastDay, local = {};
  async function take(user,signal) {
    if (signal?.aborted) return 'cancelled';
    if (!daily || !perSession || !perMinute) return 'quota_exhausted';
    const time = now(), day = new Date(time).toISOString().slice(0,10);
    const minute = Math.floor(time / 60000);
    const key = 'gallery-dialogue-'+day;
    const id = createHash('sha256').update(day+user).digest('hex');
    const store = cache();
    if (lastDay!==day) { local={}; lastDay=day; }
    const current = await store.get(key);
    if (current!=null && (!Number.isSafeInteger(current.total) || !current.players))
      return 'quota_unavailable';
    const total = Math.max(current?.total??0,local.total??0);
    const prior = current?.players[id], seen = local.players?.[id];
    const count = Math.max(prior?.count??0,seen?.count??0);
    const recent = Math.max(prior?.minute===minute?prior.recent:0,seen?.minute===minute?seen.recent:0);
    if (total>=daily) return 'daily_limit';
    if (count>=perSession) return 'session_limit';
    if (recent>=perMinute) return 'rate_limit';
    if (signal?.aborted) return 'cancelled';
    const next = {total:total+1,claim:randomUUID(),players:{...local.players,...current?.players,
      [id]:{count:count+1,minute,recent:recent+1}}};
    await store.set(key,next,{ttl:90000,name:'dialogue-quota'});
    local = next;
    if ((await store.get(key))?.claim!==next.claim) return 'quota_unavailable';
    return null;
  }
  return (user,signal)=>{
    const checked = tail.then(()=>take(user,signal)).catch(()=>'quota_unavailable');
    tail = checked;
    return checked;
  };
}
module.exports = {regionalQuota};
