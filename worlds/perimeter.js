/* Perimeter Park: KS2 perimeter, built from worksheet pages 44-45 (Section Four, Measurement). */
(function () {
  var U = NA.util, rint = U.rint, pick = U.pick, esc = U.esc;
  var NAMES = ['Dinah', 'Sam', 'Priya', 'Leo', 'Amara', 'Finn', 'Isla', 'Kai'];

  /* ---------- drawing helpers ---------- */
  // Rectangle l x w. opts: grid (draw unit squares), labels, unit, max (px for longest side), notToScale
  function rectSvg(l, w, o) {
    o = o || {};
    var max = o.max || 260, s = Math.min(max / l, 160 / w, 40), W = l * s, H = w * s, pad = 34;
    var padR = 70; // room for the side label ("12 cm")
    var svg = '<svg viewBox="0 0 ' + (W + pad + padR) + ' ' + (H + pad * 2) + '" width="' + (W + pad + padR) + '" role="img" aria-label="Rectangle ' + l + ' by ' + w + '">';
    svg += '<rect x="' + pad + '" y="' + pad + '" width="' + W + '" height="' + H + '" fill="var(--soft-green)" stroke="var(--ink)" stroke-width="3"/>';
    if (o.grid) { for (var i = 1; i < l; i++) svg += '<line x1="' + (pad + i * s) + '" y1="' + pad + '" x2="' + (pad + i * s) + '" y2="' + (pad + H) + '" stroke="var(--line)" stroke-width="1.5"/>'; for (var j = 1; j < w; j++) svg += '<line x1="' + pad + '" y1="' + (pad + j * s) + '" x2="' + (pad + W) + '" y2="' + (pad + j * s) + '" stroke="var(--line)" stroke-width="1.5"/>'; }
    if (o.labels !== false && !o.grid) {
      svg += '<text x="' + (pad + W / 2) + '" y="' + (pad - 10) + '" text-anchor="middle" font-size="18" font-weight="700" fill="var(--ink)">' + (o.top || l + ' ' + (o.unit || 'cm')) + '</text>';
      if (o.side !== null) svg += '<text x="' + (pad + W + 8) + '" y="' + (pad + H / 2 + 6) + '" font-size="18" font-weight="700" fill="var(--ink)">' + (o.side || w + ' ' + (o.unit || 'cm')) + '</text>';
    }
    if (o.grid) svg += '<text x="' + (pad + W / 2) + '" y="' + (H + pad * 2 - 6) + '" text-anchor="middle" font-size="14" fill="var(--muted)">each square is 1 cm long</text>';
    if (o.notToScale) svg += '<text x="' + pad + '" y="' + (H + pad * 2 - 6) + '" font-size="13" fill="var(--muted)">not to scale</text>';
    return svg + '</svg>';
  }
  // Block of a x b tiles of side t, optional split line
  function tilesSvg(a, b, t) {
    var s = Math.min(240 / a, 120 / b, 50), pad = 20, W = a * s, H = b * s;
    var svg = '<svg viewBox="0 0 ' + (W + pad * 2) + ' ' + (H + pad * 2 + 16) + '" width="' + (W + pad * 2) + '" role="img" aria-label="' + (a * b) + ' square tiles in a ' + a + ' by ' + b + ' block">';
    for (var i = 0; i < a; i++) for (var j = 0; j < b; j++) svg += '<rect x="' + (pad + i * s) + '" y="' + (pad + j * s) + '" width="' + s + '" height="' + s + '" fill="var(--soft-blue)" stroke="var(--ink)" stroke-width="2"/>';
    svg += '<text x="' + (pad + W / 2) + '" y="' + (H + pad * 2 + 10) + '" text-anchor="middle" font-size="14" fill="var(--muted)">each tile has sides of ' + t + ' cm</text>';
    return svg + '</svg>';
  }
  function barSvg(L, Wd, split) {
    var s = Math.min(260 / L, 120 / Wd), pad = 34, W = L * s, H = Wd * s, gap = split ? 14 : 0;
    var svg = '<svg viewBox="0 0 ' + (W + pad * 2 + gap) + ' ' + (H + pad * 2) + '" width="' + (W + pad * 2 + gap) + '" role="img" aria-label="Chocolate bar ' + L + ' by ' + Wd + ' centimetres' + (split ? ', broken in half' : '') + '">';
    if (split) { svg += '<rect x="' + pad + '" y="' + pad + '" width="' + W / 2 + '" height="' + H + '" rx="4" fill="#8B5A2B" stroke="var(--ink)" stroke-width="3"/><rect x="' + (pad + W / 2 + gap) + '" y="' + pad + '" width="' + W / 2 + '" height="' + H + '" rx="4" fill="#8B5A2B" stroke="var(--ink)" stroke-width="3"/>'; svg += '<line x1="' + (pad + W / 2) + '" y1="' + pad + '" x2="' + (pad + W / 2) + '" y2="' + (pad + H) + '" stroke="var(--accent)" stroke-width="4"/><line x1="' + (pad + W / 2 + gap) + '" y1="' + pad + '" x2="' + (pad + W / 2 + gap) + '" y2="' + (pad + H) + '" stroke="var(--accent)" stroke-width="4"/>'; }
    else svg += '<rect x="' + pad + '" y="' + pad + '" width="' + W + '" height="' + H + '" rx="4" fill="#8B5A2B" stroke="var(--ink)" stroke-width="3"/><line x1="' + (pad + W / 2) + '" y1="' + pad + '" x2="' + (pad + W / 2) + '" y2="' + (pad + H) + '" stroke="#F5DEB3" stroke-width="2" stroke-dasharray="6 4"/>';
    svg += '<text x="' + (pad + W / 2) + '" y="' + (pad - 10) + '" text-anchor="middle" font-size="18" font-weight="700" fill="var(--ink)">' + L + ' cm</text><text x="' + (pad + W + gap + 6) + '" y="' + (pad + H / 2 + 6) + '" font-size="18" font-weight="700" fill="var(--ink)">' + Wd + ' cm</text>';
    return svg + '</svg>';
  }
  function polySvg(n, labels) {
    var r = 80, cx = 120, cy = 105, pts = [];
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    var svg = '<svg viewBox="0 0 240 210" width="240" role="img" aria-label="A shape with ' + n + ' sides"><polygon points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '" fill="var(--soft-violet)" stroke="var(--ink)" stroke-width="3"/>';
    for (var k = 0; k < n; k++) { var p = pts[k], q = pts[(k + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = mx - cx, dy = my - cy, d = Math.sqrt(dx * dx + dy * dy); svg += '<text x="' + (mx + dx / d * 18) + '" y="' + (my + dy / d * 18 + 5) + '" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ink)">' + labels[k] + '</text>'; }
    return svg + '</svg>';
  }
  function frameSvg(pl, pw, f) {
    return '<svg viewBox="0 0 300 200" width="300" role="img" aria-label="Photo frame"><rect x="20" y="20" width="230" height="160" fill="var(--line)" stroke="var(--ink)" stroke-width="3"/><rect x="40" y="40" width="190" height="120" fill="var(--surface)" stroke="var(--ink)" stroke-width="2"/><text x="135" y="105" text-anchor="middle" font-size="16" font-weight="700" fill="var(--ink)">photo ' + pl + ' mm by ' + pw + ' mm</text><text x="135" y="34" text-anchor="middle" font-size="14" fill="var(--ink)">frame ' + f + ' cm wide</text><text x="255" y="196" text-anchor="end" font-size="12" fill="var(--muted)">not to scale</text></svg>';
  }

  /* ---------- interactive explorers ---------- */
  // Tap every outside edge of a grid rectangle; counter grows.
  function edgeWalker(host, l, w) {
    var s = Math.min(36, 280 / l), pad = 16, W = l * s, H = w * s, total = 2 * (l + w), done = {};
    var padR = 70; // room for the side label ("12 cm")
    var svg = '<svg viewBox="0 0 ' + (W + pad + padR) + ' ' + (H + pad * 2) + '" width="' + (W + pad + padR) + '" role="img" aria-label="Tap each outside edge">';
    for (var i = 0; i < l; i++) for (var j = 0; j < w; j++) svg += '<rect x="' + (pad + i * s) + '" y="' + (pad + j * s) + '" width="' + s + '" height="' + s + '" fill="var(--soft-green)" stroke="var(--line)"/>';
    var segs = [];
    for (i = 0; i < l; i++) { segs.push([pad + i * s, pad, pad + (i + 1) * s, pad]); segs.push([pad + i * s, pad + H, pad + (i + 1) * s, pad + H]); }
    for (j = 0; j < w; j++) { segs.push([pad, pad + j * s, pad, pad + (j + 1) * s]); segs.push([pad + W, pad + j * s, pad + W, pad + (j + 1) * s]); }
    segs.forEach(function (g, k) { svg += '<g class="seg" data-k="' + k + '" style="cursor:pointer"><line x1="' + g[0] + '" y1="' + g[1] + '" x2="' + g[2] + '" y2="' + g[3] + '" stroke="transparent" stroke-width="18"/><line class="vis" x1="' + g[0] + '" y1="' + g[1] + '" x2="' + g[2] + '" y2="' + g[3] + '" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/></g>'; });
    svg += '</svg>';
    host.innerHTML = '<div class="visual">' + svg + '</div><p class="big" style="text-align:center">🐜 <span class="cnt">0</span> cm walked</p><p class="msg" style="text-align:center;font-weight:700"></p><div class="actions"><button type="button" class="pillbtn auto">Walk it for me</button></div>';
    var cnt = host.querySelector('.cnt'), msg = host.querySelector('.msg');
    function tap(k, g) { if (done[k]) return; done[k] = 1; g.querySelector('.vis').setAttribute('stroke', 'var(--accent)'); g.querySelector('.vis').setAttribute('stroke-width', '7'); var n = Object.keys(done).length; cnt.textContent = n; NA.sound.good(); if (n === total) msg.innerHTML = '✅ All the way round! The perimeter is <b>' + total + ' cm</b>.'; }
    [].forEach.call(host.querySelectorAll('.seg'), function (g) { g.addEventListener('click', function () { tap(g.getAttribute('data-k'), g); }); });
    host.querySelector('.auto').onclick = function () { var gs = host.querySelectorAll('.seg'), k = 0; (function step() { if (k < gs.length) { tap(gs[k].getAttribute('data-k'), gs[k]); k++; setTimeout(step, 120); } })(); };
  }
  // Join or split two/eight tiles and watch the outside edges
  function joinSplit(host) {
    var mode = 'apart';
    host.innerHTML = '<div class="visual tiles"></div><p class="big" style="text-align:center" aria-live="polite"></p><div class="actions"><button type="button" class="pillbtn j">Push together</button><button type="button" class="pillbtn a">Pull apart</button></div>';
    function draw() {
      var gap = mode === 'apart' ? 30 : 0, s = 70;
      var svg = '<svg viewBox="0 0 ' + (2 * s + gap + 40) + ' ' + (s + 40) + '" width="' + (2 * s + gap + 40) + '">';
      svg += '<rect x="20" y="20" width="' + s + '" height="' + s + '" fill="var(--soft-blue)" stroke="var(--ink)" stroke-width="4"/><rect x="' + (20 + s + gap) + '" y="20" width="' + s + '" height="' + s + '" fill="var(--soft-blue)" stroke="var(--ink)" stroke-width="4"/>';
      if (mode === 'together') svg += '<line x1="' + (20 + s) + '" y1="20" x2="' + (20 + s) + '" y2="' + (20 + s) + '" stroke="var(--accent)" stroke-width="6" stroke-dasharray="6 5"/>';
      host.querySelector('.tiles').innerHTML = svg + '</svg>';
      host.querySelector('.big').innerHTML = mode === 'apart' ? 'Two tiles, 1 cm sides: 4 cm + 4 cm = <b>8 cm</b> of outside edge' : 'Pushed together: the two middle edges are now <b>inside</b>. Outside edge = <b>6 cm</b>, not 8!';
    }
    host.querySelector('.j').onclick = function () { mode = 'together'; draw(); NA.sound.good(); };
    host.querySelector('.a').onclick = function () { mode = 'apart'; draw(); };
    draw();
  }

  /* ---------- question generators ---------- */
  function rectGrid(rng) {
    var l = rint(rng, 3, 8), w = rint(rng, 2, 5); if (w >= l) w = l - 1; var P = 2 * (l + w);
    return { kind: 'number', unit: 'cm', decimal: false, prompt: 'What is the perimeter of this rectangle?', visual: rectSvg(l, w, { grid: true }), answer: P,
      hint: 'Count the edges all the way round the outside, not the squares inside.', cue: 'Count the outside edges one by one, starting at a corner.',
      worked: 'Top ' + l + ' + right ' + w + ' + bottom ' + l + ' + left ' + w + ' = <b>' + P + ' cm</b>.',
      mistakes: [{ test: function (v) { return +v === l + w; }, tag: 'two sides only', say: 'You added just two sides. A rectangle has four.' }, { test: function (v) { return +v === l * w; }, tag: 'area not perimeter', say: 'That counts the squares inside (the area). Perimeter is the edge.' }, { test: function (v) { return +v === P - 4; }, tag: 'counted border squares', say: 'You counted the border squares. Count the edges instead: corner squares have two outside edges.' }] };
  }
  function rectLabelled(rng) {
    var l = rint(rng, 4, 15), w = rint(rng, 2, l - 1), P = 2 * (l + w);
    return { kind: 'number', unit: 'cm', decimal: false, prompt: 'Find the perimeter of the rectangle.', visual: rectSvg(l, w, { notToScale: true }), answer: P,
      hint: 'Opposite sides are the same length. Add all four sides.', cue: 'How many sides does a rectangle have?',
      worked: l + ' + ' + w + ' + ' + l + ' + ' + w + ' = <b>' + P + ' cm</b>. (Or double ' + (l + w) + '.)',
      mistakes: [{ test: function (v) { return +v === l + w; }, tag: 'two sides only', say: 'That is only two sides: the other two are hiding opposite them.' }, { test: function (v) { return +v === l * w; }, tag: 'area not perimeter', say: 'Multiplying gives the area. Perimeter means adding the sides.' }] };
  }
  function spotTwoSides(rng) {
    var who = pick(rng, NAMES), l = rint(rng, 5, 12), w = rint(rng, 2, l - 1);
    return { kind: 'spot', prompt: who + ' worked out the perimeter of a ' + l + ' cm by ' + w + ' cm rectangle. Tap the step where it goes wrong.', lines: ['The length is ' + l + ' cm.', 'The width is ' + w + ' cm.', l + ' + ' + w + ' = ' + (l + w) + ', so the perimeter is ' + (l + w) + ' cm.'], answer: 2,
      hint: 'How many sides did ' + who + ' add up?', cue: 'Check: how many sides does a rectangle have?', worked: who + ' only added two sides. The perimeter is ' + l + ' + ' + w + ' + ' + l + ' + ' + w + ' = <b>' + 2 * (l + w) + ' cm</b>.', answerText: 'step 3', tag: 'two sides only' };
  }
  function missingSide(rng) {
    var w = rint(rng, 2, 9), l = rint(rng, w + 1, 14), P = 2 * (l + w);
    return { kind: 'number', unit: 'cm', decimal: false, prompt: 'A rectangle has a perimeter of ' + P + ' cm. Its width is ' + w + ' cm. How long is it?', paperPrompt: 'A rectangle has a perimeter of ' + P + ' cm and a width of ' + w + ' cm. Find its length.', visual: rectSvg(l, w, { top: '? cm', side: w + ' cm', notToScale: true }), answer: l,
      hint: 'Half of the perimeter is one length + one width.', cue: 'What is half of ' + P + '?',
      worked: 'Half of ' + P + ' is ' + (P / 2) + '. That is one length + one width. ' + (P / 2) + ' − ' + w + ' = <b>' + l + ' cm</b>. Check: ' + l + ' + ' + w + ' + ' + l + ' + ' + w + ' = ' + P + ' ✔',
      mistakes: [{ test: function (v) { return +v === P - w; }, tag: 'took away one side only', say: 'You took away one width, but there are two widths and two lengths in the perimeter.' }, { test: function (v) { return +v === P - 2 * w; }, tag: 'forgot to halve', say: 'That is both lengths together. Halve it to get one length.' }, { test: function (v) { return +v === P / 4; }, tag: 'divided by 4', say: 'Dividing by 4 only works for squares.' }] };
  }
  function decimalRect(rng) {
    var w = rint(rng, 2, 9) / 10, l = Math.round((w * 2) * 10) / 10; if (rng() < 0.5) l = Math.round((w + rint(rng, 1, 6) / 10) * 10) / 10;
    var P = Math.round(2 * (l + w) * 10) / 10;
    return { kind: 'number', unit: 'm', prompt: 'A flag is ' + l + ' m long and ' + w + ' m tall. What is its perimeter?', visual: rectSvg(Math.max(l * 10, 3), Math.max(w * 10, 2), { top: l + ' m', side: w + ' m', notToScale: true }), answer: P,
      hint: 'Add all four sides. Line up the decimal points when you add.', cue: 'Double the length, double the height, then add.',
      worked: l + ' + ' + l + ' = ' + (Math.round(l * 20) / 10) + ' and ' + w + ' + ' + w + ' = ' + (Math.round(w * 20) / 10) + '. Together: <b>' + P + ' m</b>.',
      mistakes: [{ test: function (v) { return Math.abs(+v - (l + w)) < 1e-9; }, tag: 'two sides only', say: 'That is only two of the four sides.' }] };
  }
  function joinedBlock(rng) {
    var a = rint(rng, 2, 5), b = rint(rng, 1, 3), t = rint(rng, 1, 4), P = 2 * (a + b) * t, wrong = a * b * 4 * t;
    return { kind: 'number', unit: 'cm', decimal: false, prompt: (a * b) + ' square tiles are pushed together like this. What is the perimeter of the whole shape?', visual: tilesSvg(a, b, t), answer: P,
      hint: 'Only count the edges on the outside. Edges where two tiles touch are inside.', cue: 'Run your finger round the outside only.',
      worked: 'The whole shape is ' + (a * t) + ' cm by ' + (b * t) + ' cm. ' + (a * t) + ' + ' + (b * t) + ' + ' + (a * t) + ' + ' + (b * t) + ' = <b>' + P + ' cm</b>. Not ' + wrong + ' cm: the inside edges do not count.',
      mistakes: [{ test: function (v) { return +v === wrong; }, tag: 'counted inside edges', say: 'That counts every tile\'s edges, including the hidden inside ones.' }] };
  }
  function splitBar(rng) {
    var Wd = rint(rng, 3, 9), L = 2 * rint(rng, Wd + 1, 12), half = L / 2, P1 = 2 * (half + Wd), total = 2 * P1, orig = 2 * (L + Wd);
    return { kind: 'number', unit: 'cm', decimal: false, prompt: 'A chocolate bar is ' + L + ' cm by ' + Wd + ' cm. It is broken into two equal halves along the middle of the long side. What is the <b>total</b> perimeter of the two halves?', paperPrompt: 'A chocolate bar is ' + L + ' cm by ' + Wd + ' cm. It is broken into two equal halves along the middle of the longest side. What is the total perimeter of the two halves?', visual: barSvg(L, Wd, false), answer: total,
      hint: 'Draw one half. How long and wide is it? Breaking the bar makes a brand new edge on each piece.', cue: 'What size is one half?',
      worked: 'Each half is ' + half + ' cm by ' + Wd + ' cm, so its perimeter is ' + half + ' + ' + Wd + ' + ' + half + ' + ' + Wd + ' = ' + P1 + ' cm. Two halves: ' + P1 + ' + ' + P1 + ' = <b>' + total + ' cm</b>.' + barSvg(L, Wd, true),
      mistakes: [{ test: function (v) { return +v === orig; }, tag: 'split keeps same perimeter', say: 'That is the whole bar. Breaking it adds a new ' + Wd + ' cm edge on each half.' }, { test: function (v) { return +v === orig / 2; }, tag: 'split halves the perimeter', say: 'Halving the bar does not halve the perimeter: each half gets a new edge.' }, { test: function (v) { return +v === P1; }, tag: 'only one half', say: 'That is one half. The question asks for both halves together.' }] };
  }
  function spotTiles(rng) {
    var who = pick(rng, NAMES), n = pick(rng, [4, 6, 8]), a = n / 2;
    return { kind: 'spot', prompt: who + ' joins ' + n + ' square tiles into a ' + a + ' by 2 block and works out the perimeter. Tap the step where it goes wrong.', visual: tilesSvg(a, 2, 1), lines: ['One tile has sides of 1 cm.', 'One tile has a perimeter of 4 cm.', 'So ' + n + ' tiles have a perimeter of ' + n + ' × 4 = ' + (n * 4) + ' cm.'], answer: 2,
      hint: 'Are all the edges of every tile on the outside of the block?', cue: 'Look at where the tiles touch.', worked: 'Edges where tiles touch are inside the block, so they are not perimeter. The block is ' + a + ' cm by 2 cm, perimeter <b>' + 2 * (a + 2) + ' cm</b>.', answerText: 'step 3', tag: 'counted inside edges' };
  }
  function regularPoly(rng) {
    var n = pick(rng, [3, 4, 5, 6, 8]), s = rint(rng, 3, 12), names = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 8: 'octagon' };
    var labels = []; for (var i = 0; i < n; i++) labels.push(s + ' cm');
    return { kind: 'number', unit: 'cm', decimal: false, prompt: 'This regular ' + names[n] + ' has ' + n + ' equal sides of ' + s + ' cm. What is its perimeter?', visual: polySvg(n, labels), answer: n * s,
      hint: 'Every side is the same, so add ' + s + ' cm ' + n + ' times (or multiply).', cue: 'How many sides are there?', worked: n + ' × ' + s + ' = <b>' + n * s + ' cm</b>.',
      mistakes: [{ test: function (v) { return +v === s * (n - 1); }, tag: 'missed a side', say: 'You missed one side. Count them with your finger.' }] };
  }
  function irregularHex(rng) {
    var a = rint(rng, 3, 9), b = rint(rng, a + 1, 14), P = 3 * a + 3 * b;
    return { kind: 'number', unit: 'cm', decimal: false, prompt: 'A hexagon has half its sides measuring ' + a + ' cm each. The other sides each measure ' + b + ' cm. What is the perimeter?', visual: polySvg(6, [a, b, a, b, a, b].map(function (x) { return x + ' cm'; })), answer: P,
      hint: 'A hexagon has 6 sides. Half of them is 3 sides.', cue: 'How many sides does a hexagon have? How many is half?',
      worked: '3 sides of ' + a + ' cm = ' + 3 * a + ' cm. 3 sides of ' + b + ' cm = ' + 3 * b + ' cm. Total <b>' + P + ' cm</b>.',
      mistakes: [{ test: function (v) { return +v === a + b; }, tag: 'two sides only', say: 'That is just two sides. A hexagon has six.' }, { test: function (v) { return +v === 6 * a || +v === 6 * b; }, tag: 'used one length for all', say: 'Half the sides are ' + a + ' cm and the other half are ' + b + ' cm.' }] };
  }
  function frame(rng) {
    var pl = pick(rng, [100, 120, 150, 180, 200]), pw = pick(rng, [60, 80, 100]); if (pw >= pl) pw = pl - 40; var f = pick(rng, [1, 2]), fm = f * 10, L = pl + 2 * fm, W = pw + 2 * fm, P = 2 * (L + W);
    return { kind: 'number', unit: 'mm', decimal: false, prompt: 'A photo frame holds a photo ' + pl + ' mm by ' + pw + ' mm. The frame is ' + f + ' cm wide all round. What is the perimeter of the outside of the frame, in millimetres?', visual: frameSvg(pl, pw, f), answer: P,
      hint: 'Change ' + f + ' cm into mm first (1 cm = 10 mm). The frame is on both sides, so it adds to each length twice.', cue: 'How many mm is ' + f + ' cm?',
      worked: f + ' cm = ' + fm + ' mm. Outside length = ' + pl + ' + ' + fm + ' + ' + fm + ' = ' + L + ' mm. Outside width = ' + pw + ' + ' + fm + ' + ' + fm + ' = ' + W + ' mm. Perimeter = ' + L + ' + ' + W + ' + ' + L + ' + ' + W + ' = <b>' + P + ' mm</b>.',
      mistakes: [{ test: function (v) { return +v === 2 * (pl + pw); }, tag: 'forgot the frame', say: 'That is the photo. Add the frame on each side.' }, { test: function (v) { return +v === 2 * (pl + fm + pw + fm); }, tag: 'frame added once', say: 'The frame is on both ends of each side, so add it twice.' }, { test: function (v) { return +v === 2 * (pl + 2 * f + pw + 2 * f); }, tag: 'mixed units', say: 'Change cm to mm before adding: ' + f + ' cm is ' + fm + ' mm.' }] };
  }

  /* ---------- the world ---------- */
  NA.world({
    id: 'perimeter', order: 4, title: 'Perimeter Park', icon: 'tree', emoji: '🌳', colour: 'green', summary: 'Walk round the edge of shapes', garden: ['🌳', '🌷', '🐞', '🦋', '🌻'],
    intro: 'Perimeter is the distance <b>all the way round the outside</b> of a shape. Let\'s go for a walk! 🐜',
    lessons: [
      { id: 'edge', title: 'Walk the edge', intro: 'Imagine an ant walking all the way around the edge of a shape. 🐜 The distance it walks is the <b>perimeter</b>. Today you will measure it.', icon: '🐜', goal: 'Find the perimeter of a rectangle', can: 'find the perimeter of any rectangle', badge: { icon: '🐜', name: 'Edge Explorer' },
        explain: 'why a 5 by 3 rectangle has a perimeter of 16 cm, not 8 cm and not 15.',
        learn: [
          { title: 'What is perimeter?', html: '<p>Perimeter is how far it is <b>all the way round the outside</b> of a shape.</p><p>Help the ant walk round this field. Tap every edge. Each edge is 1 cm.</p>', mount: function (h) { edgeWalker(h, 5, 3); } },
          { title: 'Edges, not squares', html: '<p>Count the <b>edges</b> on the outside, not the squares. A corner square has <b>two</b> outside edges.</p>' + NA.buddy('A rectangle has 4 sides. The two long sides match and the two short sides match.'), try: rectGrid },
          { title: 'Add all four sides', html: '<p>When the sides are labelled, you do not need to count. Add all four sides:</p><div class="rule">length + width + length + width</div><p>Opposite sides are the same, so you only need two numbers.</p>', try: rectLabelled }
        ],
        realWorld: '<p>🏡 A fence round a garden, 🎀 ribbon round a cake, ⚽ the white line round a football pitch, 🖼️ the frame round a picture. All of these are perimeters!</p>',
        worked: { problem: '<p>Find the perimeter of a rectangle 7 cm long and 4 cm wide.</p>', visual: rectSvg(7, 4, {}), steps: ['A rectangle has 4 sides: 2 lengths and 2 widths.', 'Lengths: 7 cm and 7 cm. Widths: 4 cm and 4 cm.', '7 + 4 + 7 + 4 = <b>22 cm</b>.'], why: { prompt: 'Why did we use 7 twice?', options: ['Because the opposite side is the same length', 'Because we multiply by 2 to get area', 'Because 7 is the biggest number'], answer: 0, explain: 'Yes! Opposite sides of a rectangle match, so each length appears twice.' } },
        practice: [rectGrid, rectLabelled, spotTwoSides, rectLabelled], check: [rectLabelled, rectGrid] },
      { id: 'missing', title: 'Missing sides', intro: 'What if a side has no label? If you know the perimeter, you can work out the missing side, like a detective.', icon: '🔍', goal: 'Find a missing side from the perimeter', can: 'find a missing side when you know the perimeter', badge: { icon: '🔍', name: 'Side Detective' },
        explain: 'how you found the length when the perimeter was 24 cm and the width was 7 cm.',
        learn: [
          { title: 'Half the perimeter', html: '<p>The perimeter is length + width + length + width.</p><p>So <b>half</b> of the perimeter is just <b>one length + one width</b>.</p><div class="rule">Perimeter 24 cm → half is 12 cm → length + width = 12</div><p>If the width is 7 cm, the length is 12 − 7 = <b>5 cm</b>.</p>', try: missingSide },
          { title: 'Metres and decimals', html: '<p>Sides can be decimals, like 1.4 m. Add them the same way, lining up the decimal points.</p><div class="rule">1.4 + 0.7 + 1.4 + 0.7 = 4.2 m</div>', try: decimalRect }
        ],
        realWorld: '<p>🧵 If you have 24 cm of ribbon to go round a card, how long can the card be? Builders and gardeners work backwards like this all the time.</p>',
        worked: { problem: '<p>A rectangle has a perimeter of 30 cm and a width of 6 cm. How long is it?</p>', steps: ['Half the perimeter: 30 ÷ 2 = 15 cm.', 'That is one length + one width: length + 6 = 15.', 'Length = 15 − 6 = <b>9 cm</b>.', 'Check: 9 + 6 + 9 + 6 = 30 ✔'], why: { prompt: 'Why did we halve 30 first?', options: ['Because half the perimeter is one length plus one width', 'Because rectangles have two halves', 'Because 30 is even'], answer: 0 } },
        practice: [missingSide, decimalRect, missingSide, rectLabelled], check: [missingSide, decimalRect] },
      { id: 'joinsplit', title: 'Join and split', intro: 'What happens to the perimeter when you push two shapes together, or cut one in half? Today you will find out, and the answer might surprise you!', icon: '🍫', goal: 'See what happens to the edge when shapes join or break', can: 'find the perimeter when shapes are joined or broken apart', badge: { icon: '🍫', name: 'Chocolate Breaker' },
        explain: 'why breaking a chocolate bar in half makes the total perimeter bigger.',
        learn: [
          { title: 'Joining hides edges', html: '<p>Push two tiles together. The edges that touch go <b>inside</b>. Inside edges are not perimeter.</p>', mount: joinSplit },
          { title: 'A block of tiles', html: '<p>For a block of tiles, look at the <b>outside shape</b>. It is just a rectangle!</p>' + NA.buddy('8 tiles together do <b>not</b> have 8 times the perimeter of one tile. Most of the edges are hidden inside.'), try: joinedBlock },
          { title: 'Breaking makes new edges', html: '<p>Break a chocolate bar in half and each piece gets a <b>new edge</b> where it broke. So the two halves together have <b>more</b> perimeter than the whole bar.</p>', mount: function (h) { var on = false; h.innerHTML = '<div class="visual bar"></div><div class="actions"><button type="button" class="pillbtn">Snap it! 🍫</button></div><p class="msg" style="text-align:center;font-weight:700"></p>'; var v = h.querySelector('.bar'), m = h.querySelector('.msg'); function d() { v.innerHTML = barSvg(18, 8, on); m.innerHTML = on ? 'Whole bar: 52 cm. Two halves (9 by 8 each): 34 + 34 = <b>68 cm</b>. The two new 8 cm edges add 16 cm.' : 'Whole bar: 18 + 8 + 18 + 8 = <b>52 cm</b>.'; } h.querySelector('button').onclick = function () { on = !on; d(); NA.sound.good(); }; d(); }, try: splitBar }
        ],
        realWorld: '<p>🧩 When you join paving slabs, only the outside edge needs a border. ✂️ When you cut a sheet of paper, each piece gets a new edge.</p>',
        worked: { problem: '<p>A bar is 12 cm by 6 cm. It is broken in half along the middle of the long side. What is the total perimeter of both halves?</p>', visual: barSvg(12, 6, true), steps: ['Each half is 6 cm by 6 cm.', 'One half: 6 + 6 + 6 + 6 = 24 cm.', 'Two halves: 24 + 24 = <b>48 cm</b>.', 'The whole bar was only 36 cm. The new edges added 12 cm.'], why: { prompt: 'Why is the total more than 36 cm?', options: ['Breaking makes a new edge on each piece', 'The chocolate got bigger', 'We counted the corners twice'], answer: 0 } },
        practice: [joinedBlock, splitBar, spotTiles, splitBar, joinedBlock], check: [splitBar, joinedBlock, spotTiles] },
      { id: 'polygons', title: 'Many sides and frames', intro: 'Not every shape is a rectangle. Today you will find the perimeter of shapes with lots of sides, and of picture frames.', icon: '⬡', goal: 'Perimeter of any shape, and changing units', can: 'find the perimeter of any shape, even when the units are mixed', badge: { icon: '🖼️', name: 'Frame Maker' },
        explain: 'why you change cm into mm before adding up the frame.',
        learn: [
          { title: 'Any shape: add every side', html: '<p>For <b>any</b> shape with straight sides, add up every side.</p><p>A <b>regular</b> shape has all sides the same, so you can multiply: 6 sides of 5 cm = 6 × 5 = 30 cm.</p>', try: regularPoly },
          { title: 'Halves of the sides', html: '<p>"Half the sides" of a hexagon means 3 of its 6 sides.</p>', try: irregularHex },
          { title: 'Same units first', html: '<p>Before adding, make all the units the same.</p><div class="rule">1 cm = 10 mm</div><p>A frame goes round <b>both</b> ends of each side, so it adds its width <b>twice</b> to the length and twice to the width.</p>', try: frame }
        ],
        realWorld: '<p>🖼️ Picture framers measure in millimetres. 🛹 Skate parks, 🏊 pools and 🛤️ running tracks are all about measuring round the edge.</p>',
        worked: { problem: '<p>A photo is 150 mm by 100 mm. Its frame is 1 cm wide. What is the outside perimeter in mm?</p>', visual: frameSvg(150, 100, 1), steps: ['1 cm = 10 mm.', 'Outside length: 150 + 10 + 10 = 170 mm.', 'Outside width: 100 + 10 + 10 = 120 mm.', '170 + 120 + 170 + 120 = <b>580 mm</b>.'], why: { prompt: 'Why did we add 10 twice to 150?', options: ['The frame is on both ends of the long side', 'Because 1 cm is 20 mm', 'To make the numbers even'], answer: 0 } },
        practice: [regularPoly, irregularHex, frame, irregularHex, frame], check: [irregularHex, frame, regularPoly] }
    ],
    worksheet: {
      title: 'Worksheet pages 44-45', intro: 'These are the real questions from your perimeter pages. You have practised every one of them!',
      items: [
        function () { return { label: 'Page 44 · Q1', kind: 'number', unit: 'cm', decimal: false, prompt: 'A rectangle has a perimeter of 24 cm and a width of 7 cm. How long is it? (Then draw it on paper and label it.)', answer: 5, remind: 'Half the perimeter is one length + one width.', hint: 'Half of 24 is 12. 12 − 7 = ?', worked: '24 ÷ 2 = 12, and 12 − 7 = <b>5 cm</b>. Draw a rectangle 7 cm by 5 cm.' }; },
        function () { return { label: 'Page 44 · Q2', kind: 'spot', prompt: 'Dinah put eight square tiles together in a 4 by 2 block. Tap what Dinah gets wrong.', visual: tilesSvg(4, 2, 1), lines: ['Each tile has a perimeter.', 'The eight tiles together have a perimeter eight times bigger than one tile.'], answer: 1, remind: 'Joining hides edges.', hint: 'Where tiles touch, are those edges on the outside?', worked: 'Where the tiles touch, the edges are inside the shape, so they are not part of the perimeter. Write: "The edges where the tiles touch are inside, so they don\'t count."', answerText: 'step 2' }; },
        function () { return { label: 'Page 44 · Q3', kind: 'number', unit: 'm', prompt: 'George\'s flag is 1.4 m wide and 0.7 m tall. What is the perimeter of the flag?', answer: 4.2, hint: '1.4 + 0.7 + 1.4 + 0.7', worked: '1.4 + 1.4 = 2.8, 0.7 + 0.7 = 1.4, 2.8 + 1.4 = <b>4.2 m</b>.' }; },
        function () { return { label: 'Page 45 · Q4', kind: 'number', unit: 'cm', decimal: false, prompt: 'Trisha\'s chocolate bar is 18 cm by 8 cm. She breaks it into two equal rectangles along the middle of the longest side. What is the total perimeter of the two halves?', visual: barSvg(18, 8, false), answer: 68, remind: 'Breaking makes new edges.', hint: 'Each half is 9 cm by 8 cm.', worked: 'Each half: 9 + 8 + 9 + 8 = 34 cm. Both: 34 + 34 = <b>68 cm</b>.', mistakes: [{ test: function (v) { return +v === 52; }, tag: 'split keeps same perimeter', say: '52 cm is the whole bar. Each half gets a new 8 cm edge.' }] }; },
        function () { return { label: 'Page 45 · Q5', kind: 'number', unit: 'cm', decimal: false, prompt: 'An irregular hexagon has half its sides measuring 7 cm each. The other sides each measure 11 cm. What is the perimeter?', answer: 54, hint: '3 sides of 7 and 3 sides of 11.', worked: '21 + 33 = <b>54 cm</b>.' }; },
        function () { return { label: 'Page 45 · Q6', kind: 'number', unit: 'mm', decimal: false, prompt: 'A photo frame holds a photo 150 mm by 100 mm. The frame is 1 cm wide. What is the perimeter of the outside of the frame in mm?', visual: frameSvg(150, 100, 1), answer: 580, hint: '1 cm = 10 mm, added on both ends.', worked: '170 + 120 + 170 + 120 = <b>580 mm</b>.' }; }
      ]
    },
    bonus: [
      { id: 'kaito', title: 'Kaito\'s rectangles', intro: 'Kaito draws rectangles with whole-number sides and a perimeter of <b>32 cm</b>. How many different ones can you find? Is there a rule?', mount: function (host, done) {
        var l = 10, w = 6, found = {};
        host.innerHTML = '<div class="visual k"></div><div class="actions"><button type="button" class="pillbtn" data-d="l-">length −</button><button type="button" class="pillbtn" data-d="l+">length +</button><button type="button" class="pillbtn" data-d="w-">width −</button><button type="button" class="pillbtn" data-d="w+">width +</button></div><p class="big" style="text-align:center" aria-live="polite"></p><div class="actions"><button type="button" class="primary add">Add to my list</button></div><p class="list"></p><p class="msg" style="font-weight:700"></p>';
        var vis = host.querySelector('.k'), out = host.querySelector('.big'), list = host.querySelector('.list'), msg = host.querySelector('.msg'), add = host.querySelector('.add');
        function draw() { var P = 2 * (l + w); vis.innerHTML = rectSvg(l, w, { grid: true, max: 300 }); out.innerHTML = l + ' cm by ' + w + ' cm → perimeter <b>' + P + ' cm</b>' + (P === 32 ? ' 🎯' : ''); add.disabled = P !== 32; }
        host.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { var d = b.getAttribute('data-d'); if (d === 'l-' && l > 1) l--; if (d === 'l+' && l < 16) l++; if (d === 'w-' && w > 1) w--; if (d === 'w+' && w < 16) w++; draw(); }; });
        add.onclick = function () { var k = Math.max(l, w) + ' by ' + Math.min(l, w); if (found[k]) { msg.textContent = 'You already have that one (turning it round makes the same rectangle).'; return; } found[k] = 1; NA.sound.good(); var ks = Object.keys(found); list.innerHTML = '📋 ' + ks.join(' · ') + ' (' + ks.length + ' found)'; msg.textContent = ks.length >= 3 ? 'Look at length + width each time. What do you notice?' : ''; if (ks.length === 8) { msg.innerHTML = 'All 8! The rule: <b>length + width = 16</b>, half of 32.'; done('All 8 rectangles found!'); } };
        draw(); } },
      { id: 'lshape', title: 'The L-shape surprise', intro: 'Cut a square out of the corner of a rectangle. Does the perimeter go down? Predict first, then try!', mount: function (host, done) {
        var c = 0, seen = {};
        host.innerHTML = '<div class="visual ls"></div><div class="actions"><button type="button" class="pillbtn m">smaller cut</button><button type="button" class="pillbtn p">bigger cut</button></div><p class="big" style="text-align:center" aria-live="polite"></p>';
        function draw() { var L = 8, W = 5, s = 30, pad = 20; var pts = [[0, 0], [L - c, 0], [L - c, c], [L, c], [L, W], [0, W]].map(function (p) { return (pad + p[0] * s) + ',' + (pad + p[1] * s); }).join(' '); host.querySelector('.ls').innerHTML = '<svg viewBox="0 0 280 200" width="280"><rect x="' + pad + '" y="' + pad + '" width="' + L * s + '" height="' + W * s + '" fill="none" stroke="var(--line)" stroke-dasharray="5 4" stroke-width="2"/><polygon points="' + pts + '" fill="var(--soft-green)" stroke="var(--ink)" stroke-width="4"/></svg>'; host.querySelector('.big').innerHTML = 'Cut ' + c + ' cm square → perimeter <b>' + (2 * (L + W)) + ' cm</b>'; seen[c] = 1; if (Object.keys(seen).length >= 4) done('The perimeter never changes! The two new edges are exactly as long as the bits you cut away.'); }
        host.querySelector('.m').onclick = function () { if (c > 0) c--; draw(); }; host.querySelector('.p').onclick = function () { if (c < 4) c++; draw(); };
        draw(); } }
    ]
  });
})();
