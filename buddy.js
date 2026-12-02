/* Mochi, the kawaii study buddy: SVG art, moods, and the wardrobe catalogue.
   Pure drawing + data; coins, buying and wearing live in engine.js. */
(function () {
  'use strict';
  var NA = (window.NA = window.NA || {});
  var INK = '#3B2F4A';
  var ST = ' stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  var ST2 = ' stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';

  function star(cx, cy, R, r) {
    var d = '';
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + k * Math.cos(a)).toFixed(1) + ' ' + (cy + k * Math.sin(a)).toFixed(1); }
    return d + 'Z';
  }
  function heart(cx, cy, s) {
    return 'M' + cx + ' ' + (cy + s * 0.9) + 'C' + (cx - s * 1.6) + ' ' + (cy - s * 0.1) + ' ' + (cx - s * 0.6) + ' ' + (cy - s * 1.3) + ' ' + cx + ' ' + (cy - s * 0.4) + 'C' + (cx + s * 0.6) + ' ' + (cy - s * 1.3) + ' ' + (cx + s * 1.6) + ' ' + (cy - s * 0.1) + ' ' + cx + ' ' + (cy + s * 0.9) + 'Z';
  }
  function mirror(svg) { return svg + '<g transform="scale(-1 1)">' + svg + '</g>'; }
  function flower(x, y, col) {
    var p = '';
    for (var i = 0; i < 5; i++) { var a = i * 2 * Math.PI / 5; p += '<circle cx="' + (x + 4 * Math.cos(a)).toFixed(1) + '" cy="' + (y + 4 * Math.sin(a)).toFixed(1) + '" r="3.6" fill="' + col + '"/>'; }
    return p + '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="#FFD45E"/>';
  }

  /* Seasons are month lists (1 = January). A seasonal item is only in the shop during its months; once bought it is kept. */
  var SEASONS = {
    christmas: { label: '🎄 Christmas', months: [12] },
    winter: { label: '❄️ Winter', months: [12, 1, 2] },
    valentine: { label: '💝 Valentine’s', months: [2] },
    easter: { label: '🐣 Easter', months: [3, 4] },
    spring: { label: '🌸 Spring', months: [3, 4, 5] },
    summer: { label: '☀️ Summer', months: [6, 7, 8] },
    autumn: { label: '🍂 Autumn', months: [9, 10, 11] },
    halloween: { label: '🎃 Halloween', months: [10] }
  };
  var SLOTS = [
    { id: 'hat', title: '🎩 Hats' },
    { id: 'eyes', title: '👓 Glasses' },
    { id: 'neck', title: '🎀 Neck' },
    { id: 'hand', title: '🎈 Hold' },
    { id: 'colour', title: '🎨 Colour' }
  ];

  // Each item is drawn around its slot's anchor (see ANCHOR); `body` items set the fill colour instead.
  var ITEMS = [
    // hats: anchor = top of the head
    { id: 'party', slot: 'hat', name: 'Party hat', price: 100, svg: '<path d="M-16 4 L0 -32 L16 4 Z" fill="#7FC8F8"' + ST + '/><path d="M-11 -6 H11 M-6 -18 H6" stroke="#FF5C8A" stroke-width="3.5"/><circle cx="0" cy="-33" r="5" fill="#FFD45E"' + ST2 + '/>' },
    { id: 'clever', slot: 'hat', name: 'Clever cap', price: 300, needs: { badges: 5 }, svg: '<path d="M-17 -4 V4 Q0 10 17 4 V-4 Z" fill="#5B4B8A"' + ST + '/><path d="M-32 -10 L0 -22 L32 -10 L0 2 Z" fill="#6E5CA8"' + ST + '/><path d="M0 -11 Q20 -12 24 -4 V8" stroke="#FFD45E" stroke-width="2.5" fill="none"/><circle cx="0" cy="-11" r="2.6" fill="#FFD45E"/><rect x="21" y="6" width="6" height="8" rx="2" fill="#FFD45E"/>' },
    { id: 'crown', slot: 'hat', name: 'Royal crown', price: 1500, needs: { world: 1 }, svg: '<path d="M-22 4 L-25 -20 L-12 -8 L0 -26 L12 -8 L25 -20 L22 4 Z" fill="#FFD45E"' + ST + '/><circle cx="0" cy="-5" r="3.6" fill="#E84A6A"/><circle cx="-13" cy="-1" r="2.6" fill="#4FA3F7"/><circle cx="13" cy="-1" r="2.6" fill="#4FA3F7"/>' },
    { id: 'wizard', slot: 'hat', name: 'Maths wizard hat', price: 1200, needs: { badges: 10 }, svg: '<path d="M-20 2 L0 -44 L20 2 Z" fill="#2E6FD0"' + ST + '/><path d="' + star(-5, -12, 5, 2.2) + star(5, -26, 4, 1.8) + '" fill="#FFD45E"/><text x="-4" y="-1" font-size="9" font-family="Fredoka,sans-serif" font-weight="700" fill="#fff">+÷</text><ellipse cx="0" cy="3" rx="30" ry="6" fill="#2E6FD0"' + ST + '/>' },
    { id: 'beanie', slot: 'hat', name: 'Cosy beanie', price: 150, season: 'winter', svg: '<path d="M-27 4 C-27 -30 27 -30 27 4 Z" fill="#4FA3F7"' + ST + '/><rect x="-29" y="-3" width="58" height="11" rx="5" fill="#2E7BD1"' + ST + '/><circle cx="0" cy="-25" r="7" fill="#fff"' + ST2 + '/>' },
    { id: 'santa', slot: 'hat', name: 'Santa hat', price: 300, season: 'christmas', svg: '<path d="M-24 0 C-22 -22 -4 -34 14 -30 C24 -28 30 -20 32 -10 L26 -8 C22 -16 16 -20 10 -18 C16 -10 20 -4 24 0 Z" fill="#E8413A"' + ST + '/><rect x="-28" y="-4" width="56" height="11" rx="5.5" fill="#fff"' + ST + '/><circle cx="30" cy="-8" r="6" fill="#fff"' + ST2 + '/>' },
    { id: 'antlers', slot: 'hat', name: 'Reindeer antlers + nose', price: 350, season: 'christmas', svg: mirror('<path d="M-12 2 C-14 -8 -20 -16 -26 -26 M-17 -10 C-22 -12 -28 -12 -32 -10 M-22 -18 C-20 -24 -18 -28 -14 -32" stroke="#8B5A2B" stroke-width="5" stroke-linecap="round" fill="none"/>') + '<circle cx="0" cy="42" r="4.5" fill="#E8413A"/><circle cx="-1.5" cy="40.5" r="1.3" fill="#fff"/>' },
    { id: 'witch', slot: 'hat', name: 'Witch hat', price: 300, season: 'halloween', svg: '<path d="M-18 0 Q-6 -20 2 -40 Q8 -30 15 -29 Q10 -26 8 -23 L18 0 Z" fill="#5B3FB0"' + ST + '/><rect x="-16" y="-8" width="33" height="6" fill="#FF9B3D"/><ellipse cx="0" cy="1" rx="34" ry="6" fill="#5B3FB0"' + ST + '/>' },
    { id: 'bunny', slot: 'hat', name: 'Bunny ears', price: 250, season: 'easter', svg: mirror('<g transform="translate(-13 2) rotate(-14)"><ellipse cx="0" cy="-18" rx="8" ry="19" fill="#fff"' + ST + '/><ellipse cx="0" cy="-16" rx="4" ry="12" fill="#FFB3C7"/></g>') },
    { id: 'flowers', slot: 'hat', name: 'Flower crown', price: 200, season: 'spring', svg: '<path d="M-26 6 Q0 -6 26 6" stroke="#4CAF50" stroke-width="3" fill="none"/>' + flower(-22, 3, '#FF8FAB') + flower(-11, -1, '#FFFFFF') + flower(0, -2, '#C9A7FF') + flower(11, -1, '#FFFFFF') + flower(22, 3, '#FF8FAB') },
    { id: 'straw', slot: 'hat', name: 'Sunny straw hat', price: 200, season: 'summer', svg: '<path d="M-18 0 C-18 -24 18 -24 18 0 Z" fill="#F2C76E"' + ST + '/><rect x="-18" y="-7" width="36" height="6" fill="#E8413A"/><ellipse cx="0" cy="1" rx="38" ry="8" fill="#F5D58A"' + ST + '/>' + flower(12, -5, '#fff') },
    { id: 'leafhat', slot: 'hat', name: 'Acorn cap', price: 150, season: 'autumn', svg: '<path d="M-26 4 C-26 -20 26 -20 26 4 Z" fill="#A86B3C"' + ST + '/><path d="M-20 -6 L20 -6 M-14 -13 L14 -13" stroke="#7A4A26" stroke-width="2.5"/><path d="M0 -15 Q2 -24 8 -26" stroke="#7A4A26" stroke-width="4" stroke-linecap="round" fill="none"/>' },

    // glasses: anchor = between the eyes
    { id: 'round', slot: 'eyes', name: 'Round specs', price: 80, svg: '<circle cx="-16" cy="0" r="10" fill="rgba(255,255,255,.25)"' + ST + '/><circle cx="16" cy="0" r="10" fill="rgba(255,255,255,.25)"' + ST + '/><path d="M-6 -1 Q0 -5 6 -1" fill="none"' + ST + '/>' },
    { id: 'stars', slot: 'eyes', name: 'Star shades', price: 500, svg: '<path d="' + star(-16, 0, 13, 6.5) + star(16, 0, 13, 6.5) + '" fill="#FF5C8A"' + ST2 + '/><path d="M-6 -2 Q0 -5 6 -2" fill="none"' + ST2 + '/>' },
    { id: 'hearts', slot: 'eyes', name: 'Heart glasses', price: 200, season: 'valentine', svg: '<path d="' + heart(-16, 1, 8) + heart(16, 1, 8) + '" fill="#FF5C8A" fill-opacity=".9"' + ST2 + '/><path d="M-6 -2 Q0 -5 6 -2" fill="none"' + ST2 + '/>' },
    { id: 'snowgoggles', slot: 'eyes', name: 'Snow goggles', price: 250, season: 'winter', svg: '<rect x="-30" y="-9" width="60" height="18" rx="9" fill="#8EE3FF" fill-opacity=".75"' + ST + '/><path d="M-20 -4 L-14 -4" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>' },

    // neck: anchor = under the mouth
    { id: 'bow', slot: 'neck', name: 'Red bow', price: 60, svg: '<path d="M0 0 L-14 -8 L-14 8 Z M0 0 L14 -8 L14 8 Z" fill="#E8413A"' + ST + '/><circle r="4" fill="#E8413A"' + ST2 + '/>' },
    { id: 'medal', slot: 'neck', name: 'Gold medal', price: 600, needs: { gold: 3 }, svg: '<path d="M-12 -8 L0 8 L12 -8" stroke="#4FA3F7" stroke-width="5" fill="none" stroke-linejoin="round"/><circle cx="0" cy="12" r="8" fill="#FFD45E"' + ST2 + '/><path d="' + star(0, 12, 4.5, 2) + '" fill="#E0A100"/>' },
    { id: 'scarf', slot: 'neck', name: 'Stripy scarf', price: 150, season: 'winter', svg: '<path d="M-42 -6 Q0 10 42 -6 V4 Q0 20 -42 4 Z" fill="#E8413A"' + ST + '/><path d="M-26 0 V9 M-9 4 V13 M9 4 V13 M26 0 V9" stroke="#fff" stroke-width="3"/><path d="M16 8 L20 24 L30 22 L27 5 Z" fill="#E8413A"' + ST + '/>' },
    { id: 'spookybow', slot: 'neck', name: 'Spooky bow', price: 100, season: 'halloween', svg: '<path d="M0 0 L-15 -9 L-15 9 Z M0 0 L15 -9 L15 9 Z" fill="#FF9B3D"' + ST + '/><circle cx="-9" cy="-1" r="1.8" fill="' + INK + '"/><circle cx="9" cy="2" r="1.8" fill="' + INK + '"/><circle r="4" fill="' + INK + '"/>' },
    { id: 'lei', slot: 'neck', name: 'Flower necklace', price: 150, season: 'summer', svg: (function () { var s = ''; for (var i = 0; i <= 8; i++) { var t = i / 8, x = -38 + 76 * t, y = -4 + 40 * t * (1 - t); s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5.5" fill="' + ['#FF8FAB', '#FFD45E', '#C9A7FF'][i % 3] + '"' + ST2 + '/>'; } return s; })() },

    // hold: anchor = the right hand
    { id: 'pencil', slot: 'hand', name: 'Lucky pencil', price: 40, svg: '<g transform="rotate(25)"><rect x="-4" y="-26" width="8" height="26" fill="#FFD45E"' + ST2 + '/><path d="M-4 -26 L0 -35 L4 -26 Z" fill="#F5D9B0"' + ST2 + '/><rect x="-4" y="0" width="8" height="5" rx="1.5" fill="#FF8FAB"' + ST2 + '/></g>' },
    { id: 'balloon', slot: 'hand', name: 'Balloon', price: 90, svg: '<path d="M0 0 Q8 -16 4 -34" stroke="' + INK + '" stroke-width="1.5" fill="none"/><ellipse cx="4" cy="-46" rx="11" ry="13" fill="#FF5C8A"' + ST2 + '/><ellipse cx="0" cy="-51" rx="3" ry="4" fill="#fff" opacity=".6"/>' },
    { id: 'wand', slot: 'hand', name: 'Magic wand', price: 800, needs: { gold: 5 }, svg: '<path d="M0 2 L12 -20" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><path d="' + star(13, -25, 9, 4) + '" fill="#FFD45E"' + ST2 + '/>' },
    { id: 'candycane', slot: 'hand', name: 'Candy cane', price: 120, season: 'christmas', svg: '<path d="M0 6 V-20 Q0 -30 8 -30 Q16 -30 16 -22" stroke="' + INK + '" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M0 6 V-20 Q0 -30 8 -30 Q16 -30 16 -22" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M0 6 V-20 Q0 -30 8 -30 Q16 -30 16 -22" stroke="#E8413A" stroke-width="6" stroke-dasharray="4 4" fill="none"/>' },
    { id: 'pumpkin', slot: 'hand', name: 'Pumpkin bucket', price: 150, season: 'halloween', svg: '<path d="M-9 4 Q0 -12 9 4" stroke="' + INK + '" stroke-width="2.5" fill="none"/><ellipse cx="0" cy="10" rx="11" ry="9" fill="#FF9B3D"' + ST2 + '/><path d="M-5 8 L-3 5 L-1 8 Z M1 8 L3 5 L5 8 Z M-5 13 Q0 16 5 13" fill="' + INK + '" stroke="' + INK + '" stroke-width="1"/>' },
    { id: 'egg', slot: 'hand', name: 'Easter egg', price: 120, season: 'easter', svg: '<ellipse cx="0" cy="-6" rx="9" ry="12" fill="#C9B8FF"' + ST2 + '/><path d="M-8 -6 L-4 -10 L0 -6 L4 -10 L8 -6" stroke="#FFD45E" stroke-width="2.5" fill="none"/>' },
    { id: 'icecream', slot: 'hand', name: 'Ice cream', price: 150, season: 'summer', svg: '<path d="M-7 -4 L7 -4 L0 14 Z" fill="#E9B872"' + ST2 + '/><circle cx="0" cy="-9" r="7.5" fill="#FFB3C7"' + ST2 + '/><circle cx="0" cy="-19" r="6.5" fill="#B8F0D8"' + ST2 + '/><circle cx="2" cy="-27" r="2.5" fill="#E8413A"/>' },
    { id: 'lolly', slot: 'hand', name: 'Heart lollipop', price: 120, season: 'valentine', svg: '<path d="M0 4 V-14" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/><path d="' + heart(0, -22, 8) + '" fill="#FF5C8A"' + ST2 + '/>' },
    { id: 'leaf', slot: 'hand', name: 'Autumn leaf', price: 80, season: 'autumn', svg: '<path d="M0 4 C-14 -4 -10 -22 0 -28 C10 -22 14 -4 0 4 Z" fill="#E8743A"' + ST2 + '/><path d="M0 4 V-22" stroke="' + INK + '" stroke-width="1.5"/>' },

    // colours
    { id: 'cream', slot: 'colour', name: 'Classic cream', price: 0, body: '#FFF4E0' },
    { id: 'strawberry', slot: 'colour', name: 'Strawberry', price: 250, body: '#FFC7D6' },
    { id: 'mint', slot: 'colour', name: 'Mint', price: 250, body: '#C9F2DF' },
    { id: 'lemon', slot: 'colour', name: 'Lemon', price: 250, body: '#FFF0A0' },
    { id: 'sky', slot: 'colour', name: 'Sky blue', price: 350, body: '#CDE4FF' },
    { id: 'lavender', slot: 'colour', name: 'Lavender', price: 350, body: '#E2D4FF' },
    { id: 'snow', slot: 'colour', name: 'Snowball', price: 300, season: 'christmas', body: '#FFFFFF' },
    { id: 'pumpkinbody', slot: 'colour', name: 'Pumpkin', price: 300, season: 'halloween', body: '#FFC48A' },
    { id: 'golden', slot: 'colour', name: 'Golden Mochi', price: 2000, needs: { gold: 10 }, body: '#FFD45E' }
  ];
  // Price sets the tier; the best items also need an achievement (badges, gold badges, a finished world), not just coins.
  var TIERS = [{ id: 'common', label: 'Common', max: 120 }, { id: 'rare', label: 'Rare', max: 350 }, { id: 'epic', label: 'Epic', max: 800 }, { id: 'legendary', label: 'Legendary', max: Infinity }];
  function tier(it) { for (var i = 0; i < TIERS.length; i++) if (it.price <= TIERS[i].max) return TIERS[i]; }
  var byId = {}; ITEMS.forEach(function (it) { byId[it.id] = it; });

  // Where each slot's item is drawn, in the 120x120 body space (the hand follows the arm up when cheering).
  var ANCHOR = { hat: [60, 32], eyes: [60, 68], neck: [60, 92] };

  function draw(outfit, mood, opts) {
    outfit = outfit || {}; mood = mood || 'happy'; opts = opts || {};
    var fill = (byId[outfit.colour] || byId.cream).body;
    var up = mood === 'cheer' || mood === 'wow';
    var arm = up ? [[13, 58], [107, 58]] : [[16, 82], [104, 82]];
    var o = '<svg class="bud ' + mood + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="-10 -24 140 144" role="img" aria-label="' + (opts.label || 'Mochi') + '">';
    o += '<ellipse cx="60" cy="110" rx="36" ry="5" fill="rgba(0,0,0,.13)"/>';
    o += '<ellipse cx="44" cy="104" rx="10" ry="6" fill="' + fill + '"' + ST + '/><ellipse cx="76" cy="104" rx="10" ry="6" fill="' + fill + '"' + ST + '/>';
    o += '<path d="M60 30 C92 30 106 52 106 74 C106 96 88 106 60 106 C32 106 14 96 14 74 C14 52 28 30 60 30 Z" fill="' + fill + '"' + ST + '/>';
    o += '<ellipse cx="32" cy="80" rx="7" ry="4" fill="#FF8FAB" opacity=".75"/><ellipse cx="88" cy="80" rx="7" ry="4" fill="#FF8FAB" opacity=".75"/>';
    if (mood === 'cheer') o += '<path d="M38 70 Q44 61 50 70 M70 70 Q76 61 82 70" stroke="' + INK + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
    else if (mood === 'think') o += '<ellipse cx="45" cy="67" rx="4.5" ry="5.5" fill="' + INK + '"/><ellipse cx="77" cy="67" rx="4.5" ry="5.5" fill="' + INK + '"/><circle cx="46.5" cy="65" r="1.6" fill="#fff"/><circle cx="78.5" cy="65" r="1.6" fill="#fff"/><path d="M38 57 Q44 54 50 57" stroke="' + INK + '" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
    else if (mood === 'wow') o += '<circle cx="44" cy="68" r="7.5" fill="' + INK + '"/><circle cx="76" cy="68" r="7.5" fill="' + INK + '"/><circle cx="46.5" cy="65" r="2.8" fill="#fff"/><circle cx="78.5" cy="65" r="2.8" fill="#fff"/><circle cx="41.5" cy="71" r="1.4" fill="#fff"/><circle cx="73.5" cy="71" r="1.4" fill="#fff"/>';
    else o += '<ellipse cx="44" cy="68" rx="5.5" ry="6.5" fill="' + INK + '"/><ellipse cx="76" cy="68" rx="5.5" ry="6.5" fill="' + INK + '"/><circle cx="46" cy="65.5" r="2" fill="#fff"/><circle cx="78" cy="65.5" r="2" fill="#fff"/><circle cx="42.5" cy="70" r="1" fill="#fff"/><circle cx="74.5" cy="70" r="1" fill="#fff"/>';
    if (mood === 'cheer') o += '<path d="M53 77 Q60 91 67 77 Z" fill="#7A2E3F"' + ST2 + '/><path d="M56 83 Q60 81 64 83 Q62 87 60 87 Q58 87 56 83 Z" fill="#FF8FAB"/>';
    else if (mood === 'think') o += '<path d="M54 81 Q57 79 60 81 Q63 83 66 81" stroke="' + INK + '" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
    else if (mood === 'wow') o += '<ellipse cx="60" cy="82" rx="4" ry="5" fill="#7A2E3F"' + ST2 + '/>';
    else o += '<path d="M54 78 Q57 82 60 78 Q63 82 66 78" stroke="' + INK + '" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
    function at(slot, x, y) { var it = byId[outfit[slot]]; return it && it.svg && it.slot === slot ? '<g transform="translate(' + x + ' ' + y + ')">' + it.svg + '</g>' : ''; }
    o += at('neck', ANCHOR.neck[0], ANCHOR.neck[1]);
    o += at('eyes', ANCHOR.eyes[0], ANCHOR.eyes[1]);
    o += '<ellipse cx="' + arm[0][0] + '" cy="' + arm[0][1] + '" rx="9" ry="7.5" fill="' + fill + '"' + ST + '/><ellipse cx="' + arm[1][0] + '" cy="' + arm[1][1] + '" rx="9" ry="7.5" fill="' + fill + '"' + ST + '/>';
    o += at('hand', arm[1][0], arm[1][1] - 2);
    if (outfit.hat && byId[outfit.hat]) o += at('hat', ANCHOR.hat[0], ANCHOR.hat[1]);
    else o += '<path d="M60 31 V19" stroke="#3B8C4A" stroke-width="3" stroke-linecap="round"/><path d="M60 22 C52 12 42 16 45 23 C51 26 57 25 60 22 Z M60 20 C66 10 77 12 75 19 C70 23 64 23 60 20 Z" fill="#7ED37E"' + ST2 + '/>';
    if (mood === 'wow') o += '<path d="' + star(10, 36, 6, 2.4) + star(112, 30, 7, 2.8) + star(108, 100, 4, 1.6) + '" fill="#FFD45E"/>';
    return o + '</svg>';
  }

  function month(day) { return new Date(day * 864e5).getUTCMonth() + 1; }
  function inSeason(it, day) { return !it.season || SEASONS[it.season].months.indexOf(month(day)) > -1; }
  function backIn(it, day) {
    var m = month(day), ms = SEASONS[it.season].months, names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    for (var k = 1; k <= 12; k++) { var n = ((m - 1 + k) % 12) + 1; if (ms.indexOf(n) > -1) return names[n - 1]; }
    return '';
  }

  NA.mochi = { draw: draw, tier: tier, items: ITEMS, item: function (id) { return byId[id]; }, slots: SLOTS, seasons: SEASONS, inSeason: inSeason, backIn: backIn, month: month };
})();
