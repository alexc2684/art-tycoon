/* Original cut-paper portraits for the extended Harbor Street cast. */
(function (root) {
  'use strict';

  const skin = ['#f3bd93','#ac6142','#7c432e','#e6a679','#bd7850','#ffceaa','#653726','#c48a64'];
  const hair = ['#261b19','#a44324','#653e2d','#d9a251','#c5bdb0','#244265','#426947','#af346d'];
  const coats = ['#bb692e','#25364d','#202324','#536070','#db612f','#526348','#c2a47c','#3f6382','#ab3328','#195c56','#654770','#984960','#3f4647','#d99118','#b66681'];
  const trim = ['#d74b27','#fcbb35','#327270','#4778b7','#e8dbc3','#f4ecdb'];
  const jobs = new Set(['Music teacher','Retired printer','Theater usher','Pediatric dentist','MTA signal technician','Public school counselor']);
  let serial = 0;
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hash = n => {
    n = (Number(n) || 0) + 104729;
    n = Math.imul(n ^ (n >>> 16), 2246822519);
    n = Math.imul(n ^ (n >>> 13), 3266489917);
    return (n ^ (n >>> 16)) >>> 0;
  };
  const pick = (n, size, salt = 0) => hash(n + salt * 7919) % size;
  const attrs = (id, player) => {
    const n = player ? 7000 + (Number(id) || 0) : Number(id) || 28;
    const p = player ? (Number(id) || 0) % 6 : n - 28;
    return {
      skin: skin[pick(n, skin.length, 1)],
      hair: hair[pick(n, hair.length, 2)],
      coat: coats[pick(n, coats.length, 3)],
      trim: trim[pick(n, trim.length, 4)],
      hairStyle: pick(n, 8, 5),
      face: pick(n, 5, 6),
      glasses: pick(n, 7, 7) === 0,
      beard: pick(n, 9, 8) < 2,
      earring: pick(n, 8, 9) === 0,
      hat: pick(n, 11, 10) === 0,
      stripe: pick(n, 5, 11),
      role: player ? 'player' : (root.BayData?.buyers?.[Number(id)]?.job || '')
    };
  };
  const portrait = (id, size, player) => {
    const a = attrs(id, player), uid = `harbor-portrait-${++serial}-${player ? 'p' : 'b'}-${Number(id) || 0}`;
    const bg = ['#f0c998','#d7e1d5','#e7b49a','#c6d7e5','#e6c67e'][a.face];
    const coat = jobs.has(a.role) ? a.coat : a.coat;
    const hairShape = [
      `<path d="M28 42Q30 16 50 15Q73 16 75 42L68 49H31Z" fill="${a.hair}"/>`,
      `<path d="M27 39Q29 14 50 15Q73 17 76 40L68 34Q63 24 50 25Q37 24 31 36Z" fill="${a.hair}"/>`,
      `<path d="M25 43Q28 14 51 15Q77 18 76 44L69 45Q67 29 52 27Q35 28 32 46Z" fill="${a.hair}"/>`,
      `<path d="M29 42Q31 12 51 15Q71 14 74 41L69 53H31Z" fill="${a.hair}"/><path d="M31 28Q41 18 61 19L68 30Q51 24 31 34Z" fill="#ffffff20"/>`,
      `<path d="M28 42Q30 18 50 17Q71 18 75 42L67 46Q62 32 50 31Q38 31 32 47Z" fill="${a.hair}"/><path d="M29 25Q45 10 62 21" fill="none" stroke="${a.hair}" stroke-width="6" stroke-linecap="round"/>`,
      `<path d="M27 42Q30 17 50 15Q70 17 75 41L67 46Q62 27 50 27Q37 28 32 46Z" fill="${a.hair}"/><path d="M31 19Q50 6 69 21" fill="none" stroke="${a.hair}" stroke-width="7" stroke-linecap="round"/>`,
      `<path d="M27 41Q30 15 51 15Q73 17 75 42L69 47Q65 28 51 28Q36 28 31 47Z" fill="${a.hair}"/><path d="M31 36Q39 22 50 23Q63 22 70 36" fill="none" stroke="#ffffff22" stroke-width="3"/>`,
      `<path d="M28 42Q31 19 50 17Q70 18 75 42L66 45Q61 31 50 30Q38 31 33 46Z" fill="${a.hair}"/><circle cx="37" cy="21" r="7" fill="${a.hair}"/><circle cx="62" cy="21" r="7" fill="${a.hair}"/>`
    ][a.hairStyle];
    const accessory = a.hat
      ? `<path d="M28 24Q50 7 72 24L75 29H25Z" fill="${a.trim}"/><path d="M34 18Q50 8 66 18" fill="none" stroke="#fff3dc88" stroke-width="2"/>`
      : '';
    const glasses = a.glasses
      ? `<g fill="none" stroke="#20262b" stroke-width="2"><rect x="34" y="44" width="12" height="9" rx="3"/><rect x="54" y="44" width="12" height="9" rx="3"/><path d="M46 47h8"/></g>`
      : '';
    const beard = a.beard
      ? `<path d="M38 61Q50 70 62 61L59 72Q50 79 41 72Z" fill="${a.hair}" opacity=".94"/>`
      : '';
    const earring = a.earring ? `<circle cx="31" cy="55" r="2" fill="#f6c45c"/><circle cx="69" cy="55" r="2" fill="#f6c45c"/>` : '';
    const bgShape = ['<circle cx="50" cy="50" r="49" fill="'+bg+'"/>','<path d="M0 73Q28 58 50 69T100 70V100H0Z" fill="#ffffff20"/>'][a.face % 2];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${esc(size)}" height="${esc(size)}" viewBox="0 0 100 100" role="img" aria-label="Illustrated portrait" style="display:block;flex:none;border-radius:50%;overflow:hidden"><defs><clipPath id="${uid}"><circle cx="50" cy="50" r="49"/></clipPath></defs><g clip-path="url(#${uid})">${bgShape}<path d="M13 105Q16 77 34 73L50 69L66 73Q84 77 87 105Z" fill="${coat}"/><path d="M31 76L50 91L69 76L64 105H36Z" fill="${a.trim}" opacity=".95"/><path d="M43 72L50 91L57 72" fill="none" stroke="#fff4d466" stroke-width="2"/><path d="M35 43Q50 32 65 43V59Q64 74 50 78Q36 74 35 59Z" fill="${a.skin}"/><ellipse cx="31" cy="55" rx="4" ry="7" fill="${a.skin}"/><ellipse cx="69" cy="55" rx="4" ry="7" fill="${a.skin}"/>${hairShape}${accessory}<path d="M39 57Q50 61 61 57" fill="none" stroke="#703c36" stroke-width="1.8" stroke-linecap="round"/><path d="M47 58L50 63L53 58" fill="none" stroke="#a15c4e" stroke-width="1.3"/><ellipse cx="43" cy="51" rx="2.3" ry="2.7" fill="#252226"/><ellipse cx="57" cy="51" rx="2.3" ry="2.7" fill="#252226"/><circle cx="42.4" cy="50.2" r=".7" fill="#fff8e8"/><circle cx="56.4" cy="50.2" r=".7" fill="#fff8e8"/>${glasses}${beard}${earring}<path d="M26 43Q50 34 74 43" fill="none" stroke="#ffffff26" stroke-width="2"/></g></svg>`;
  };
  root.HarborPortrait = function HarborPortrait(id, size = 56, player = false) {
    return portrait(id, size, !!player);
  };
})(typeof window !== 'undefined' ? window : globalThis);
