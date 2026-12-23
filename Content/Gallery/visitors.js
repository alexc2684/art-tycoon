(function (root) {
  'use strict';

  /*
   * Gallery visitors are intentionally drawn as small editorial illustrations.
   * The SVG is self-contained so a button can animate the named limb groups
   * without sharing a style sheet or an id/definition with its neighbours.
   */
  var visitors = [
    { skin: '#75422f', skinHi: '#9b5b40', hair: '#191513', hairHi: '#3b2b25', suit: '#cf6a28', suitHi: '#eb8e3b', shirt: '#f5d9b4', scarf: '#dfb33f', shoe: '#2c2020', hairType: 'afro', accessory: 'hoops', pose: 0 },
    { skin: '#704431', skinHi: '#996044', hair: '#211c1a', hairHi: '#483833', suit: '#273b61', suitHi: '#49658a', shirt: '#dfd0b7', tie: '#bc674d', shoe: '#292b32', hairType: 'locs', accessory: 'glasses', pose: 1 },
    { skin: '#d79672', skinHi: '#eab39a', hair: '#e9e1d0', hairHi: '#fff5e1', suit: '#262a2a', suitHi: '#474a47', shirt: '#e9e2d2', shoe: '#242222', hairType: 'wave', accessory: 'earrings', pose: 2 },
    { skin: '#8c5d43', skinHi: '#b37a57', hair: '#28231f', hairHi: '#49382d', suit: '#304b55', suitHi: '#57727a', shirt: '#d3c29c', shoe: '#251f20', hairType: 'beanie', accessory: 'beard', pose: 3 },
    { skin: '#6a392c', skinHi: '#935744', hair: '#211815', hairHi: '#3c2b24', suit: '#d66a35', suitHi: '#ee9560', shirt: '#f0ceb1', scarf: '#e5be49', shoe: '#2b2322', hairType: 'braid', accessory: 'drop', pose: 4 },
    { skin: '#9b654c', skinHi: '#bc8564', hair: '#d4c2a5', hairHi: '#efe1c9', suit: '#65704b', suitHi: '#899268', shirt: '#252829', shoe: '#292827', hairType: 'silver', accessory: 'goatee', pose: 5 },
    { skin: '#d69b78', skinHi: '#e7b79a', hair: '#563a2e', hairHi: '#805644', suit: '#a79888', suitHi: '#c5b6a4', shirt: '#ede2cc', shoe: '#322c2a', hairType: 'bun', accessory: 'roundglasses', pose: 6 },
    { skin: '#c17b59', skinHi: '#db9c77', hair: '#1c1b1a', hairHi: '#3a302e', suit: '#55758a', suitHi: '#7f9cad', shirt: '#f0e4c9', shoe: '#2a2423', hairType: 'curls', accessory: 'earring', pose: 7 }
  ];

  function esc(value) {
    return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  }

  function head(h, d) {
    var hair = '';
    if (d.hairType === 'afro') hair = '<path d="M24 41 C18 31 19 16 29 9 C39 1 56 7 60 19 C65 30 60 41 55 46 C51 35 29 35 24 41Z" fill="' + d.hair + '"/><path d="M24 24 C27 11 39 5 50 10" stroke="' + d.hairHi + '" stroke-width="2" opacity=".7" fill="none"/>';
    if (d.hairType === 'locs') hair = '<path d="M26 41 C20 32 23 17 30 10 C38 3 52 6 58 15 C63 25 59 39 55 45 L51 30 C44 26 34 27 28 33Z" fill="' + d.hair + '"/><path d="M28 16 L20 24 M31 10 L25 5 M36 9 L34 2 M43 8 L45 1 M50 12 L56 5 M55 18 L63 13" stroke="' + d.hair + '" stroke-width="4" stroke-linecap="round"/>';
    if (d.hairType === 'wave') hair = '<path d="M25 39 C20 29 21 15 32 9 C45 1 59 9 59 22 C58 31 54 37 51 42 L47 29 C39 25 31 29 25 39Z" fill="' + d.hair + '"/><path d="M25 25 C29 13 42 8 54 14 C58 19 58 24 55 28 C51 18 34 17 25 25Z" fill="' + d.hairHi + '" opacity=".7"/>';
    if (d.hairType === 'beanie') hair = '<path d="M23 22 C25 9 35 4 46 6 C57 8 61 16 60 25 L54 28 L27 27Z" fill="#a7383f"/><path d="M23 23 C34 20 49 21 60 24 L59 30 C46 28 34 29 24 28Z" fill="#7d2d35"/><path d="M29 31 C33 28 51 28 56 33 L54 43 C47 48 32 47 27 41Z" fill="' + d.hair + '"/>';
    if (d.hairType === 'braid') hair = '<path d="M24 41 C18 32 20 16 31 9 C44 1 58 10 58 23 C58 30 54 35 52 39 L47 27 C39 23 31 28 24 41Z" fill="' + d.hair + '"/><path d="M55 28 C62 39 59 54 51 58 C47 54 48 49 54 43Z" fill="' + d.hair + '"/><path d="M53 36 L58 40 M52 43 L56 47 M51 50 L54 53" stroke="' + d.hairHi + '" stroke-width="2"/>';
    if (d.hairType === 'silver') hair = '<path d="M24 40 C20 28 23 14 34 8 C45 2 57 9 58 22 L53 33 C48 28 32 29 24 40Z" fill="' + d.hair + '"/><path d="M26 20 C34 9 46 8 55 17 M27 25 C36 15 49 16 57 23" stroke="' + d.hairHi + '" stroke-width="2" fill="none" opacity=".8"/>';
    if (d.hairType === 'bun') hair = '<circle cx="47" cy="8" r="8" fill="' + d.hair + '"/><path d="M24 40 C19 29 22 16 33 9 C45 2 58 10 59 23 C58 31 54 38 51 42 L47 29 C38 23 30 29 24 40Z" fill="' + d.hair + '"/><path d="M28 16 C37 9 48 10 56 18" stroke="' + d.hairHi + '" stroke-width="2" fill="none"/>';
    if (d.hairType === 'curls') hair = '<path d="M23 41 C18 30 21 17 30 10 C39 2 53 6 59 17 C63 26 58 38 54 43 L49 29 C39 24 31 29 23 41Z" fill="' + d.hair + '"/><circle cx="25" cy="18" r="4" fill="' + d.hairHi + '"/><circle cx="33" cy="10" r="4" fill="' + d.hairHi + '"/><circle cx="43" cy="8" r="3" fill="' + d.hairHi + '"/><circle cx="53" cy="14" r="4" fill="' + d.hairHi + '"/>';
    var face = '<path d="M29 20 C35 14 49 14 55 21 L53 38 C50 47 36 49 30 40Z" fill="' + d.skin + '"/><path d="M31 23 C37 19 46 18 53 22" stroke="' + d.skinHi + '" stroke-width="2" fill="none" opacity=".7"/><path d="M34 28 l5 -1 M45 27 l5 1" stroke="#231c1a" stroke-width="1.5" stroke-linecap="round"/><path d="M35 31 Q39 33 42 31 M46 31 Q49 32 51 30" stroke="#392321" stroke-width="1" fill="none"/><path d="M40 34 Q44 37 48 34" stroke="#9d493f" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M39 40 Q44 42 49 39" stroke="#703b32" stroke-width="1" fill="none" opacity=".65"/>';
    var acc = '';
    if (d.accessory === 'glasses') acc = '<g fill="none" stroke="#252120" stroke-width="1.5"><circle cx="36" cy="28" r="5"/><circle cx="49" cy="28" r="5"/><path d="M41 28 h3"/></g>';
    if (d.accessory === 'roundglasses') acc = '<g fill="none" stroke="#4a3328" stroke-width="1.5"><circle cx="36" cy="28" r="5"/><circle cx="49" cy="28" r="5"/><path d="M41 28 h3"/></g>';
    if (d.accessory === 'hoops') acc = '<path d="M29 34 C24 38 29 44 32 39 M54 34 C59 37 55 44 52 39" fill="none" stroke="#d4a33e" stroke-width="2"/>';
    if (d.accessory === 'earrings') acc = '<path d="M29 35 l-1 7 M54 35 l2 7" stroke="#ede0b0" stroke-width="2"/><circle cx="28" cy="43" r="2" fill="#ede0b0"/><circle cx="56" cy="43" r="2" fill="#ede0b0"/>';
    if (d.accessory === 'drop') acc = '<path d="M29 35 C24 39 27 45 30 43 M54 35 C59 39 56 45 53 43" fill="none" stroke="#e6c07d" stroke-width="2"/>';
    if (d.accessory === 'earring') acc = '<circle cx="55" cy="37" r="3" fill="none" stroke="#e6bf61" stroke-width="1.6"/>';
    if (d.accessory === 'beard') acc = '<path d="M31 34 C35 46 49 47 53 34 C50 42 36 43 31 34Z" fill="#3c302a"/><path d="M34 39 Q42 42 50 38" stroke="#6c4a39" stroke-width="1" fill="none"/>';
    if (d.accessory === 'goatee') acc = '<path d="M34 34 Q42 39 51 34 L48 43 Q42 47 37 42Z" fill="#563d32"/><path d="M31 33 Q34 35 37 34 M48 34 Q51 35 53 32" stroke="#563d32" stroke-width="2"/>';
    return '<g class="head"><path d="M35 49 L35 58 L50 59 L50 46" fill="' + d.skin + '"/>' + face + hair + acc + '</g>';
  }

  function outfit(d) {
    var neck = '<path d="M34 53 L42 65 L49 53 L55 64 L47 70 L36 67 L29 62Z" fill="' + d.shirt + '"/>';
    var jacket = '<path d="M31 59 C25 66 22 90 25 117 C31 124 48 125 59 117 C59 92 56 69 50 59 L43 71 L36 68Z" fill="' + d.suit + '"/><path d="M31 61 L40 72 L36 95 L27 83Z" fill="' + d.suitHi + '" opacity=".55"/><path d="M50 60 L43 72 L48 94 L57 83Z" fill="' + d.suitHi + '" opacity=".32"/><path d="M42 73 L47 70 L50 117 L42 122 L36 117 L39 72Z" fill="' + d.shirt + '"/>';
    var details = '<path d="M40 74 L42 114" stroke="#5e4b3c" stroke-width="1" opacity=".55"/>';
    if (d.tie) details += '<path d="M41 71 L45 71 L44 81 L42 81Z" fill="' + d.tie + '"/><path d="M42 81 L44 81 L46 105 L42 108 L40 105Z" fill="' + d.tie + '"/>';
    if (d.scarf) details += '<path d="M30 60 Q41 67 52 60 L50 68 Q41 73 32 67Z" fill="' + d.scarf + '"/><path d="M48 66 L55 87 L50 89 L45 70Z" fill="' + d.scarf + '"/>';
    if (d.hairType === 'beanie') details += '<path d="M29 59 L39 69 L34 75 L27 66Z" fill="#d3c29c"/>';
    return neck + jacket + details;
  }

  function buildVisitor(d) {
    var lean = d.pose % 2 ? 2 : -1;
    var shadow = '<ellipse cx="44" cy="198" rx="24" ry="2.2" fill="#312b28" opacity=".20"/><path d="M23 198 Q44 195 67 198" fill="none" stroke="#aa8466" stroke-width=".7" opacity=".35"/>';
    var backLeg = '<g class="backLeg"><path d="M34 113 C31 132 31 153 29 177 L35 190 L42 188 L40 172 L46 126Z" fill="' + d.suit + '"/><path d="M30 176 L35 190 L29 196 L21 195 L24 188Z" fill="' + d.shoe + '"/><path d="M35 186 L40 190" stroke="#c38c68" stroke-width="1" opacity=".5"/></g>';
    var foreLeg = '<g class="foreLeg"><path d="M44 117 C46 136 47 158 48 179 L45 192 L53 195 L59 187 L57 166 L56 120Z" fill="' + d.suitHi + '"/><path d="M45 190 L53 194 L64 196 Q65 199 61 199 L45 198 L41 195Z" fill="' + d.shoe + '"/><path d="M48 178 L56 177" stroke="#f0c19c" stroke-width="1" opacity=".45"/></g>';
    var backArm = '<g class="backArm"><path d="M29 64 C20 70 17 91 20 104 L28 111 L33 105 L27 98 L35 75Z" fill="' + d.suit + '"/><path d="M20 103 L28 108 L29 117 Q25 121 21 116 L18 108Z" fill="' + d.skin + '"/><path d="M23 106 l5 2" stroke="' + d.skinHi + '" stroke-width="1"/></g>';
    var foreArm = '<g class="foreArm"><path d="M51 65 C58 73 62 91 59 106 L53 120 L47 116 L51 102 L47 81Z" fill="' + d.suitHi + '"/><path d="M53 113 C58 113 61 116 60 120 L55 126 L48 119Z" fill="' + d.skin + '"/><path d="M52 118 l6 1 M51 121 l5 1" stroke="' + d.skinHi + '" stroke-width="1"/></g>';
    var shoes = '<path d="M22 196 Q28 193 35 195 M46 197 Q54 194 62 197" stroke="#171617" stroke-width="1" opacity=".7" fill="none"/>';
    var texture = '<path d="M27 91 l3 1 M53 84 l2 1 M33 108 l2 1 M48 112 l2 1 M37 146 l2 1 M52 151 l2 1" stroke="#f7d6ad" stroke-width=".6" opacity=".25"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 200" width="100%" height="100%" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Gallery visitor">' +
      '<style>.visitor-ink{stroke:#2a2220;stroke-linecap:round;stroke-linejoin:round}.head,.foreLeg,.backLeg,.foreArm,.backArm{transform-box:fill-box;transform-origin:center bottom}</style>' +
      shadow + backLeg + foreLeg + backArm + outfit(d) + foreArm + head(lean, d) + shoes + texture + '</svg>';
  }

  function visitorFigure(id) {
    var index = ((Number(id) || 0) % visitors.length + visitors.length) % visitors.length;
    return buildVisitor(visitors[index]);
  }

  root.visitorFigure = visitorFigure;
}(typeof window !== 'undefined' ? window : globalThis));
