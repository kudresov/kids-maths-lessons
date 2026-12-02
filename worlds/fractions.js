/* Pizza Fractions: what a fraction is, top and bottom numbers, comparing, the fraction wall, more than one whole.
   Ported from the old Fractions lesson (legacy/number-adventures-2026-11-17.html, sections 1-7). */
(function () {
  var U = NA.util, rint = U.rint, pick = U.pick, shuffle = U.shuffle;
  var NAMES = ['Dinah', 'Sam', 'Priya', 'Leo', 'Amara', 'Finn', 'Isla', 'Kai'];
  var PIZZA = '#F6D58E', PEPPER = '#D9533B', PEPDOT = '#8E2A1A';
  // Fixed colours (not theme tokens) so shaded stays the strong colour in dark mode too.
  var ICING = '#FF8FB8', OUT = '#2B2340', SPRINKLE = ['#FFFFFF', '#FFD166', '#7FD4FF', '#9ADE8A'], CHOC = '#7B4A2E', CHOC_HI = '#9A6240';

  /* ---------- styles (scoped with fr-) ---------- */
  if (!document.getElementById('fr-style')) {
    var st = document.createElement('style'); st.id = 'fr-style';
    st.textContent = [
      '.fr-f{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.1;margin:0 4px;font-family:"Fredoka","Trebuchet MS",system-ui,sans-serif;font-weight:700}',
      '.fr-f .fr-t{padding:0 6px;border-bottom:3px solid var(--ink);color:var(--violet)}',
      '.fr-f .fr-b{padding:0 6px;color:var(--teal)}',
      '.fr-f.xl{font-size:44px}',
      '.fr-play{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:center}',
      '.fr-side{text-align:center;min-width:200px}',
      '.fr-slide{text-align:center;margin-top:10px}',
      '.fr-slide input{width:min(320px,90%);height:36px}',
      '.fr-sl{cursor:pointer}',
      '.fr-sl:hover{opacity:.85}',
      '.fr-ctl{min-height:44px;padding:4px 14px;font-size:20px}',
      '.fr-cmp{display:flex;gap:18px;flex-wrap:wrap;justify-content:center;align-items:flex-start}',
      '.fr-col{text-align:center}',
      '.fr-col .actions{margin:8px 0 0;gap:8px}',
      '.fr-wall{position:relative;margin:10px 0}',
      '.fr-wrow{display:flex;align-items:center;margin-bottom:6px}',
      '.fr-lab{width:40px;margin-right:6px;font-size:14px;font-weight:700;color:var(--muted);text-align:right}',
      '.fr-cells{flex:1;display:flex}',
      '.fr-cell{flex:1;height:34px;border:2px solid var(--ink);margin-left:-2px;background:var(--surface);cursor:pointer;padding:0}',
      '.fr-cell:first-child{margin-left:0}',
      '.fr-cell.on{background:var(--pink)}',
      '.fr-cell.eq{background:var(--green)}',
      '.fr-over{position:absolute;left:46px;right:0;top:0;bottom:0;pointer-events:none}',
      '.fr-line{position:absolute;top:-3px;bottom:-3px;width:4px;margin-left:-2px;background:var(--accent);display:none}',
      '.fr-msg{text-align:center;font-weight:700;min-height:1.6em}',
      '.fr-chipbar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0}',
      '.fr-piece{min-height:44px;padding:4px 12px}',
      '.fr-seg{height:40px;display:flex;border:3px solid var(--ink);border-radius:8px;overflow:hidden;margin:10px 0;background:var(--surface)}',
      '.fr-seg i{flex:1;border-right:1px solid var(--line)}',
      '.fr-seg i.on{background:var(--pink)}',
      '.fr-cut{stroke:#2B2340;stroke-width:3.5;stroke-linecap:round;stroke-dasharray:90;stroke-dashoffset:90;animation:frcut .25s ease-out forwards}',
      '@keyframes frcut{to{stroke-dashoffset:0}}',
      '.fr-wd{transition:transform .45s cubic-bezier(.3,1.5,.5,1)}',
      '.fr-wp{stroke-opacity:0;transition:stroke-opacity .2s}',
      '.apart .fr-wd{transform:translate(var(--dx),var(--dy))}',
      '.apart .fr-wp{stroke-opacity:1}',
      '.apart .fr-cut,.apart .fr-crust{opacity:0;transition:opacity .2s}',
      '.fr-friends{display:flex;flex-wrap:wrap;gap:6px 12px;justify-content:center;min-height:8px}',
      '.fr-friend{display:flex;flex-direction:column;align-items:center;gap:2px;animation:frpop .35s cubic-bezier(.3,1.6,.5,1) both}',
      '.fr-friend .fr-f{font-size:16px}',
      '@keyframes frpop{from{transform:scale(.3);opacity:0}}',
      '.pick .pillbtn.on{border-color:var(--blue);background:var(--soft-blue)}',
      '.jb .pillbtn.on{border-color:var(--good);background:var(--soft-green);opacity:1}',
      '.center{text-align:center}',
      '.fr-eat{animation:freat .6s ease-in forwards}',
      '@keyframes freat{to{opacity:0;transform:translate(var(--ex),var(--ey)) scale(.6)}}',
      '@media (prefers-reduced-motion:reduce){.fr-cut{animation:none;stroke-dashoffset:0}.fr-wd,.fr-friend{transition:none;animation:none}.fr-eat{display:none}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- text helpers ---------- */
  function fr(n, d, cls) { return '<span class="fr-f' + (cls ? ' ' + cls : '') + '"><span class="fr-t">' + n + '</span><span class="fr-b">' + d + '</span></span>'; }
  function plain(html, sep) { return U.strip(html.replace(/<span class="fr-f[^"]*"><span class="fr-t">([^<]*)<\/span><span class="fr-b">([^<]*)<\/span><\/span>/g, '$1' + sep + '$2')); }
  function fin(q) { if (/fr-f/.test(q.prompt || '')) { q.say = q.say || plain(q.prompt, ' over '); q.paperPrompt = q.paperPrompt || plain(q.prompt, '/'); } return q; }
  var PART = { 1: 'whole', 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth' };
  var NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  function words(k, d) {
    var p = PART[d] || (d + 'ths');
    if (d === 2) p = k === 1 ? 'half' : 'halves'; else if (k !== 1) p += 's';
    return (NUM[k] != null ? NUM[k] : k) + ' ' + p;
  }
  function s(n, one, many) { return n === 1 ? one : many; }
  function good() { try { NA.sound.good(); } catch (e) {} }
  function sample(rng, lo, hi, k) { var a = []; for (var i = lo; i <= hi; i++) a.push(i); return shuffle(a, rng).slice(0, k); }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }

  /* ---------- drawing ---------- */
  function f1(x) { return Math.round(x * 10) / 10; }
  function wedgeD(cx, cy, r, a0, a1) {
    var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1), big = a1 - a0 > Math.PI + 1e-9 ? 1 : 0;
    return 'M' + f1(cx) + ' ' + f1(cy) + ' L' + f1(x0) + ' ' + f1(y0) + ' A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + f1(x1) + ' ' + f1(y1) + ' Z';
  }
  function wedge(cx, cy, r, a0, a1, fill, extra) {
    return '<path d="' + wedgeD(cx, cy, r, a0, a1) + '" fill="' + fill + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round" ' + (extra || '') + '/>';
  }
  function dot(cx, cy, r, a0, a1) { var m = (a0 + a1) / 2; return '<circle cx="' + f1(cx + r * 0.58 * Math.cos(m)) + '" cy="' + f1(cy + r * 0.58 * Math.sin(m)) + '" r="' + f1(r * 0.13) + '" fill="' + PEPDOT + '" pointer-events="none"/>'; }
  // d pieces per whole; the first n pieces are shaded (or the ones in o.set). o: shape, pies, click, set
  function crumbs(x, y, k) { var c = ''; [[-6, 3], [5, -4], [1, 7]].forEach(function (p) { c += '<circle cx="' + f1(x + p[0] * k) + '" cy="' + f1(y + p[1] * k) + '" r="' + f1(2.2 * k) + '" fill="var(--muted)" pointer-events="none"/>'; }); return c; }
  var GONE = 'fill="none" stroke="var(--muted)" stroke-width="2.5" stroke-dasharray="6 5"';
  // o.eaten: the n "on" pieces are drawn as eaten (dashed and empty, with crumbs) and the rest as the food itself.
  function piesSvg(d, n, shape, o) {
    o = o || {}; shape = shape || 'pizza';
    var w = o.pies || Math.max(1, Math.ceil(n / d)), svg = '', i, t, j, shaded, eatN = 0;
    function isOn(idx) { return o.set ? !!o.set[idx] : idx < n; }
    function cls(idx) { return o.click ? ' class="fr-sl" data-i="' + idx + '" tabindex="0" role="button" aria-label="Piece ' + (idx + 1) + '"' : ''; }
    var W, H;
    if (shape === 'pizza') {
      var D = w === 1 ? 150 : w === 2 ? 130 : 100, gap = 12, cols = Math.min(w, 3), rows = Math.ceil(w / 3);
      W = cols * D + (cols - 1) * gap + 8; H = rows * D + (rows - 1) * gap + 8;
      for (j = 0; j < w; j++) {
        var cx = 4 + D / 2 + (j % 3) * (D + gap), cy = 4 + D / 2 + Math.floor(j / 3) * (D + gap), r = D / 2 - 2;
        for (t = 0; t < d; t++) {
          i = j * d + t; shaded = isOn(i);
          if (d === 1) { svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (shaded ? PEPPER : PIZZA) + '" stroke="' + OUT + '" stroke-width="3"' + cls(i) + '/>' + (shaded ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(r * 0.13) + '" fill="' + PEPDOT + '" pointer-events="none"/>' : ''); continue; }
          var a0 = -Math.PI / 2 + t * 2 * Math.PI / d, a1 = a0 + 2 * Math.PI / d;
          if (o.eaten && shaded) { var mid = (a0 + a1) / 2; svg += '<path d="' + wedgeD(cx, cy, r, a0, a1) + '" ' + GONE + '/>' + crumbs(cx + r * 0.6 * Math.cos(mid), cy + r * 0.6 * Math.sin(mid), r / 60) + '<g class="fr-eat" style="--ex:' + f1(Math.cos(mid) * 40) + 'px;--ey:' + f1(Math.sin(mid) * 40) + 'px;animation-delay:' + (0.5 + 0.3 * (eatN++)).toFixed(2) + 's">' + wedge(cx, cy, r, a0, a1, PIZZA) + '</g>'; continue; }
          svg += '<g' + cls(i) + '>' + wedge(cx, cy, r, a0, a1, shaded && !o.eaten ? PEPPER : PIZZA) + (shaded && !o.eaten ? dot(cx, cy, r, a0, a1) : '') + '</g>';
        }
      }
    } else {
      var BW = 300, BH = 44, bg = 10; W = BW + 8; H = w * BH + (w - 1) * bg + 8;
      for (j = 0; j < w; j++) for (t = 0; t < d; t++) {
        i = j * d + t; shaded = isOn(i);
        var bx = 4 + t * BW / d, by = 4 + j * (BH + bg), bw = BW / d;
        if (o.eaten) { svg += shaded ? '<rect x="' + f1(bx + 2) + '" y="' + (by + 2) + '" width="' + f1(bw - 4) + '" height="' + (BH - 4) + '" rx="3" ' + GONE + '/>' + crumbs(bx + bw / 2, by + BH / 2, 0.9) + '<g class="fr-eat" style="--ex:0px;--ey:-36px;animation-delay:' + (0.5 + 0.3 * (eatN++)).toFixed(2) + 's"><rect x="' + f1(bx) + '" y="' + by + '" width="' + f1(bw) + '" height="' + BH + '" fill="' + CHOC + '" stroke="' + OUT + '" stroke-width="3"/></g>' : '<rect x="' + f1(bx) + '" y="' + by + '" width="' + f1(bw) + '" height="' + BH + '" fill="' + CHOC + '" stroke="' + OUT + '" stroke-width="3"/><rect x="' + f1(bx + 6) + '" y="' + (by + 6) + '" width="' + f1(Math.max(4, bw - 12)) + '" height="' + (BH - 12) + '" rx="3" fill="' + CHOC_HI + '"/>'; continue; }
        if (shape === 'shape') { svg += '<rect x="' + f1(bx) + '" y="' + by + '" width="' + f1(bw) + '" height="' + BH + '" fill="' + (shaded ? 'var(--blue)' : 'var(--surface)') + '" stroke="var(--ink)" stroke-width="3"' + cls(i) + '/>'; continue; }
        svg += '<g' + cls(i) + '><rect x="' + f1(bx) + '" y="' + by + '" width="' + f1(bw) + '" height="' + BH + '" fill="' + CHOC + '" stroke="' + OUT + '" stroke-width="3"/>';
        if (shaded) {
          svg += '<rect x="' + f1(bx + 3) + '" y="' + (by + 3) + '" width="' + f1(bw - 6) + '" height="' + (BH - 6) + '" rx="5" fill="' + ICING + '" pointer-events="none"/>';
          for (var sp = 0; sp < 3; sp++) { var sx = bx + bw * (0.25 + 0.25 * sp), sy = by + BH * (sp % 2 ? 0.65 : 0.35); svg += '<rect x="' + f1(sx - 4) + '" y="' + f1(sy - 1.5) + '" width="8" height="3" rx="1.5" fill="' + SPRINKLE[(i + sp) % 4] + '" transform="rotate(' + ((i * 37 + sp * 61) % 180) + ' ' + f1(sx) + ' ' + f1(sy) + ')" pointer-events="none"/>'; }
        } else svg += '<rect x="' + f1(bx + 6) + '" y="' + (by + 6) + '" width="' + f1(Math.max(4, bw - 12)) + '" height="' + (BH - 12) + '" rx="3" fill="' + CHOC_HI + '" pointer-events="none"/>';
        svg += '</g>';
      }
    }
    var cnt = 0; for (i = 0; i < w * d; i++) if (isOn(i)) cnt++;
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + cnt + ' of ' + d + ' equal pieces ' + (o.eaten ? 'eaten' : shape === 'bar' ? 'with pink icing' : shape === 'pizza' ? 'with pepperoni' : 'shaded') + (w > 1 ? ', across ' + w + ' wholes' : '') + '">' + svg + '</svg>';
  }
  // A pizza with unequal slices (weights), slice `sh` shaded
  function unfairSvg(weights, sh) {
    var tot = weights.reduce(function (a, b) { return a + b; }, 0), a = -Math.PI / 2, svg = '', cx = 80, cy = 80, r = 74;
    weights.forEach(function (w, i) { var b = a + 2 * Math.PI * w / tot; svg += wedge(cx, cy, r, a, b, i === sh ? PEPPER : PIZZA) + (i === sh || sh < 0 ? dot(cx, cy, r, a, b) : ''); a = b; });
    return '<svg viewBox="0 0 160 160" width="160" role="img" aria-label="A pizza cut into ' + weights.length + (weights.every(function (w) { return w === weights[0]; }) ? ' equal pieces' : ' pieces of different sizes') + '">' + svg + '</svg>';
  }
  // Stacked bars of the same length: list of {n, d, label}
  function barsRow(list) {
    var LW = 54, BW = 250, BH = 28, gap = 8, W = LW + BW + 8, H = list.length * (BH + gap) + 4, svg = '';
    list.forEach(function (f, j) {
      var y = 2 + j * (BH + gap);
      svg += '<text x="' + (LW - 8) + '" y="' + (y + BH / 2 + 6) + '" text-anchor="end" font-size="17" font-weight="700" fill="var(--ink)">' + (f.label || f.n + '/' + f.d) + '</text>';
      for (var t = 0; t < f.d; t++) svg += '<rect x="' + f1(LW + t * BW / f.d) + '" y="' + y + '" width="' + f1(BW / f.d) + '" height="' + BH + '" fill="' + (t < f.n ? 'var(--pink)' : 'var(--soft-pink)') + '" stroke="var(--ink)" stroke-width="2"/>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="Bars comparing ' + list.map(function (f) { return f.n + ' out of ' + f.d; }).join(' and ') + '">' + svg + '</svg>';
  }
  function vis(svg) { return '<div class="visual">' + svg + '</div>'; }

  /* ---------- interactive widgets (learn-step mounts) ---------- */
  // Share one pizza between friends: the cuts are drawn in, the slices slide apart, each friend gets one.
  var FRIEND = ['#FF9EB8', '#8FD3F4', '#FFD166', '#9ADE8A', '#C3A6FF', '#FFB38A'];
  function friendSvg(c) {
    return '<svg viewBox="0 0 44 44" width="44" aria-hidden="true"><circle cx="22" cy="23" r="19" fill="' + c + '" stroke="var(--ink)" stroke-width="2.5"/><circle cx="15" cy="21" r="2.6" fill="#2B2340"/><circle cx="29" cy="21" r="2.6" fill="#2B2340"/><path d="M17 28 Q22 32 27 28" fill="none" stroke="#2B2340" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="27" r="3" fill="#FF6F91" opacity=".45"/><circle cx="33" cy="27" r="3" fill="#FF6F91" opacity=".45"/></svg>';
  }
  function cutPizzaSvg(k) {
    var cx = 100, cy = 100, r = 82, svg = '', cuts = '', t;
    for (t = 0; t < Math.max(k, 1); t++) {
      var a0 = -Math.PI / 2 + t * 2 * Math.PI / Math.max(k, 1), a1 = a0 + 2 * Math.PI / Math.max(k, 1), mid = (a0 + a1) / 2;
      var body = k > 1 ? '<path class="fr-wp" d="' + wedgeD(cx, cy, r, a0, a1) + '" fill="' + PIZZA + '" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' : '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + PIZZA + '"/>';
      svg += '<g class="fr-wd" style="--dx:' + f1(Math.cos(mid) * 9) + 'px;--dy:' + f1(Math.sin(mid) * 9) + 'px">' + body + (k > 1 ? dot(cx, cy, r, a0, a1) : '') + '</g>';
      if (k > 1) cuts += '<line class="fr-cut" x1="' + cx + '" y1="' + cy + '" x2="' + f1(cx + r * Math.cos(a0)) + '" y2="' + f1(cy + r * Math.sin(a0)) + '" style="animation-delay:' + (t * 0.22).toFixed(2) + 's"/>';
    }
    if (k <= 1) [[-30, -20], [25, -30], [-15, 30], [35, 20], [0, 0], [-45, 10]].forEach(function (p) { svg += '<circle cx="' + (cx + p[0]) + '" cy="' + (cy + p[1]) + '" r="10" fill="' + PEPPER + '"/>'; });
    return '<svg viewBox="0 0 200 200" width="200" role="img" aria-label="' + (k > 1 ? 'A pizza cut into ' + k + ' equal slices' : 'One whole pizza') + '">' + svg + '<circle class="fr-crust" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + OUT + '" stroke-width="3"/>' + cuts + '</svg>';
  }
  function shareWidget(host, played) {
    var seen = {}, timer = null;
    host.innerHTML = '<div class="visual fr-share"></div><div class="fr-friends" aria-hidden="true"></div><p class="fr-msg big" aria-live="polite"></p><div class="actions pick"></div><div class="fr-after"></div>';
    var box = host.querySelector('.fr-share'), friends = host.querySelector('.fr-friends'), msg = host.querySelector('.fr-msg'), pickBox = host.querySelector('.pick'), after = host.querySelector('.fr-after');
    box.innerHTML = cutPizzaSvg(1); msg.innerHTML = 'One whole pizza. How many friends are sharing it?';
    [2, 3, 4, 6].forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pillbtn'; b.setAttribute('data-try', ''); b.textContent = k + ' friends';
      b.onclick = function () { go(k); [].forEach.call(pickBox.children, function (x) { x.classList.toggle('on', x === b); }); };
      pickBox.appendChild(b);
    });
    function go(k) {
      clearTimeout(timer); seen[k] = 1;
      box.classList.remove('apart'); box.innerHTML = cutPizzaSvg(k); friends.innerHTML = ''; msg.innerHTML = 'Cutting it into ' + k + ' equal slices…';
      var wait = reduced() ? 0 : k * 220 + 350;
      timer = setTimeout(function () {
        box.classList.add('apart');
        var html = ''; for (var i = 0; i < k; i++) html += '<div class="fr-friend" style="animation-delay:' + (i * 0.08).toFixed(2) + 's">' + friendSvg(FRIEND[i % FRIEND.length]) + fr(1, k) + '</div>';
        friends.innerHTML = html; good();
        msg.innerHTML = k + ' friends, so ' + k + ' slices, all the <b>same size</b>. Everyone gets one <b>' + PART[k] + '</b>. We write it ' + fr(1, k) + '.';
        var n = Object.keys(seen).length;
        if (n >= 2) { after.innerHTML = NA.buddy('That is a <b>fraction</b>: one part of something that was shared out <b>equally</b>. More friends means smaller slices!', 'cheer'); played(); }
        else after.innerHTML = '<p class="muted center">Now try a different number of friends!</p>';
      }, wait);
    }
  }
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  // Judge four pizzas: are the slices equal?
  function judgeWidget(host, played) {
    var ROUNDS = [
      { w: [1, 1, 1, 1], fair: true, yes: 'Yes! 4 slices, all the same size. Each slice is a <b>quarter</b>.' },
      { w: [5, 1, 3, 1], fair: false, yes: 'Good eye! One slice is huge and one is tiny. Someone would go home hungry. 😬 These are <b>not</b> quarters.' },
      { w: [1, 1, 1], fair: true, yes: 'Yes! 3 slices, all the same size. Each slice is a <b>third</b>.' },
      { w: [2, 1, 1], fair: false, yes: 'Tricky one! There are 3 slices, but the big one is half the pizza. So they are <b>not</b> thirds.' }
    ], at = 0;
    host.innerHTML = '<p class="fr-count muted center"></p><div class="visual fr-judge"></div><div class="actions jb"><button type="button" class="pillbtn" data-a="1">👍 Fair</button><button type="button" class="pillbtn" data-a="0">👎 Not fair</button></div><div class="fr-say" aria-live="polite"></div><div class="actions nx"></div>';
    var cnt = host.querySelector('.fr-count'), box = host.querySelector('.fr-judge'), say = host.querySelector('.fr-say'), nx = host.querySelector('.nx'), btns = host.querySelectorAll('.jb button');
    function draw() {
      var r = ROUNDS[at]; cnt.textContent = 'Pizza ' + (at + 1) + ' of ' + ROUNDS.length;
      box.innerHTML = unfairSvg(r.w, -1); say.innerHTML = ''; nx.innerHTML = '';
      [].forEach.call(btns, function (b) { b.disabled = false; b.classList.remove('on'); b.toggleAttribute('data-try', b.getAttribute('data-a') === (r.fair ? '1' : '0')); });
    }
    [].forEach.call(btns, function (b) {
      b.onclick = function () {
        var r = ROUNDS[at], ok = (b.getAttribute('data-a') === '1') === r.fair;
        if (!ok) { say.innerHTML = NA.buddy(r.fair ? 'Look again. Put your finger on each slice: are any bigger than the others?' : 'Look again. Is the biggest slice the same size as the smallest one?', 'think'); return; }
        good(); [].forEach.call(btns, function (x) { x.disabled = true; }); b.classList.add('on');
        say.innerHTML = NA.buddy(r.yes, 'cheer');
        if (at < ROUNDS.length - 1) {
          var n = document.createElement('button'); n.type = 'button'; n.className = 'pillbtn'; n.setAttribute('data-try', ''); n.textContent = 'Next pizza ➜';
          n.onclick = function () { at++; draw(); }; nx.appendChild(n);
        } else { say.innerHTML += NA.buddy('You are a great pizza judge! Remember: it is only a fraction when every piece is the <b>same size</b>.', 'wow'); played(); }
      };
    });
    draw();
  }
  // Pizza with a slice slider and tappable slices
  function pizzaPlay(host) {
    var n = 4, on = {};
    host.innerHTML = '<div class="fr-play"><div class="visual pz"></div><div class="fr-side"><div class="fb"></div><p class="big wd" style="margin:8px 0 4px"></p><p class="muted ex" style="margin:0"></p></div></div><div class="fr-slide"><label>Slices: <b class="nn">4</b></label><br><input type="range" min="1" max="12" value="4" aria-label="How many slices to cut"></div>';
    var box = host.querySelector('.pz'), fb = host.querySelector('.fb'), wd = host.querySelector('.wd'), ex = host.querySelector('.ex'), nn = host.querySelector('.nn');
    function draw() {
      var k = 0; Object.keys(on).forEach(function (i) { if (on[i] && +i < n) k++; });
      box.innerHTML = piesSvg(n, 0, 'pizza', { click: true, set: on });
      fb.innerHTML = fr(k, n, 'xl'); wd.textContent = words(k, n); nn.textContent = n;
      ex.innerHTML = k === 0 ? 'Tap a slice to add pepperoni!' : 'Pepperoni on <b>' + k + '</b> of the <b>' + n + '</b> ' + s(n, 'slice', 'slices') + '.';
      [].forEach.call(box.querySelectorAll('[data-i]'), function (g) {
        function tog() { var i = g.getAttribute('data-i'); on[i] = !on[i]; good(); draw(); }
        g.addEventListener('click', tog); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
      });
    }
    host.querySelector('input').oninput = function () { n = +this.value; Object.keys(on).forEach(function (i) { if (+i >= n) delete on[i]; }); draw(); };
    draw();
  }
  // One slice of an n-slice pizza: watch it shrink
  function unitSlider(host) {
    var n = 2;
    host.innerHTML = '<div class="fr-play"><div class="visual pz"></div><div class="fr-side"><div class="fb"></div><p class="muted ex" style="margin:8px 0 0"></p></div></div><div class="fr-slide"><label>Friends sharing: <b class="nn">2</b></label><br><input type="range" min="2" max="12" value="2" aria-label="How many equal slices"></div><div class="visual bars"></div>';
    var box = host.querySelector('.pz'), fb = host.querySelector('.fb'), ex = host.querySelector('.ex'), nn = host.querySelector('.nn');
    host.querySelector('.bars').innerHTML = barsRow([[2], [3], [4], [6], [8], [12]].map(function (a) { return { n: 1, d: a[0] }; }));
    function draw() { box.innerHTML = piesSvg(n, 1, 'pizza'); fb.innerHTML = fr(1, n, 'xl'); nn.textContent = n; ex.textContent = n + ' ' + s(n, 'friend', 'friends') + ' share one pizza equally. Each friend gets one slice.'; }
    host.querySelector('input').oninput = function () { n = +this.value; draw(); };
    draw();
  }
  // Compare two fractions with + and -
  function compareWidget(host) {
    var A = [3, 8], B = [5, 8];
    host.innerHTML = '<div class="fr-cmp"><div class="fr-col a"></div><div class="fr-col b"></div></div><div class="visual bars"></div><p class="fr-msg big" aria-live="polite"></p>';
    var cols = [host.querySelector('.a'), host.querySelector('.b')], bars = host.querySelector('.bars'), msg = host.querySelector('.fr-msg');
    function draw() {
      [A, B].forEach(function (F, i) {
        cols[i].innerHTML = fr(F[0], F[1], 'xl') + '<div class="actions"><button type="button" class="pillbtn fr-ctl" data-w="t-" aria-label="Top number down">top −</button><button type="button" class="pillbtn fr-ctl" data-w="t+" aria-label="Top number up">top +</button></div><div class="actions"><button type="button" class="pillbtn fr-ctl" data-w="b-" aria-label="Bottom number down">bottom −</button><button type="button" class="pillbtn fr-ctl" data-w="b+" aria-label="Bottom number up">bottom +</button></div>';
        [].forEach.call(cols[i].querySelectorAll('[data-w]'), function (b) {
          b.onclick = function () {
            var w = b.getAttribute('data-w');
            if (w === 't-' && F[0] > 1) F[0]--; if (w === 't+' && F[0] < F[1]) F[0]++;
            if (w === 'b-' && F[1] > 1) { F[1]--; if (F[0] > F[1]) F[0] = F[1]; } if (w === 'b+' && F[1] < 12) F[1]++;
            draw();
          };
        });
      });
      bars.innerHTML = barsRow([{ n: A[0], d: A[1] }, { n: B[0], d: B[1] }]);
      var x = A[0] * B[1], y = B[0] * A[1], m;
      if (x === y) m = 'These are <b>equal</b>! Different names, same amount.';
      else m = (x > y ? fr(A[0], A[1]) : fr(B[0], B[1])) + ' is <b>bigger</b>.';
      var why = '';
      if (x !== y && A[1] === B[1]) why = 'Same bottom number: the pieces are the same size, so more pieces wins.';
      else if (x !== y && A[0] === B[0]) why = 'Same top number: you have the same number of pieces, so the bigger pieces (the smaller bottom number) win.';
      else if (x !== y) why = 'Different top and bottom numbers. Look at the bars to see which is longer.';
      msg.innerHTML = m + (why ? '<br><span class="muted" style="font-weight:400;font-size:17px">' + why + '</span>' : '');
    }
    draw();
  }
  // Fraction wall: tap a piece, see which pieces in other rows are exactly the same amount
  function fractionWall(host) {
    var rows = [1, 2, 3, 4, 5, 6, 8, 10, 12], html = '<div class="fr-wall"><div class="fr-over"><i class="fr-line"></i></div>';
    rows.forEach(function (d) {
      html += '<div class="fr-wrow"><span class="fr-lab">' + (d === 1 ? '1' : '1/' + d) + '</span><div class="fr-cells" data-d="' + d + '">';
      for (var i = 0; i < d; i++) html += '<button type="button" class="fr-cell" data-i="' + i + '" aria-label="' + (i + 1) + ' of ' + d + '"></button>';
      html += '</div></div>';
    });
    host.innerHTML = html + '</div><p class="fr-msg big" aria-live="polite">Tap a piece to start!</p>';
    var line = host.querySelector('.fr-line'), msg = host.querySelector('.fr-msg');
    function choose(d, k) {
      var pos = k / d, eq = [];
      [].forEach.call(host.querySelectorAll('.fr-cells'), function (row) {
        var e = +row.getAttribute('data-d'), cells = row.children, j = (k * e) % d === 0 ? k * e / d : 0;
        for (var c = 0; c < cells.length; c++) { cells[c].classList.remove('on', 'eq'); }
        if (e === d) { for (c = 0; c < k; c++) cells[c].classList.add('on'); eq.push(k + '/' + d); }
        else if (j > 0) { for (c = 0; c < j; c++) cells[c].classList.add('eq'); eq.push(j + '/' + e); }
      });
      line.style.display = 'block'; line.style.left = (pos * 100) + '%';
      eq.sort(function (a, b) { return +a.split('/')[1] - +b.split('/')[1]; });
      msg.innerHTML = eq.length > 1 ? eq.join(' = ') : k + '/' + d + ': nothing else lines up exactly. Try another piece!';
    }
    [].forEach.call(host.querySelectorAll('.fr-cells'), function (row) {
      var d = +row.getAttribute('data-d');
      [].forEach.call(row.children, function (cell, i) { cell.onclick = function () { choose(d, i + 1); good(); }; });
    });
  }
  // Fractions bigger than one whole: change top and bottom
  function improperPlay(host) {
    var n = 5, d = 4;
    host.innerHTML = '<div class="fr-col"></div><div class="visual pz"></div><p class="fr-msg big" aria-live="polite"></p>';
    var col = host.querySelector('.fr-col'), box = host.querySelector('.pz'), msg = host.querySelector('.fr-msg');
    function draw() {
      col.innerHTML = fr(n, d, 'xl') + '<div class="actions"><button type="button" class="pillbtn fr-ctl" data-w="t-">top −</button><button type="button" class="pillbtn fr-ctl" data-w="t+">top +</button><button type="button" class="pillbtn fr-ctl" data-w="b-">bottom −</button><button type="button" class="pillbtn fr-ctl" data-w="b+">bottom +</button></div>';
      [].forEach.call(col.querySelectorAll('[data-w]'), function (b) {
        b.onclick = function () {
          var w = b.getAttribute('data-w');
          if (w === 't-' && n > 1) n--; if (w === 't+' && n < 3 * d) n++;
          if (w === 'b-' && d > 1) { d--; if (n > 3 * d) n = 3 * d; } if (w === 'b+' && d < 8) d++;
          draw();
        };
      });
      box.innerHTML = piesSvg(d, n, 'pizza');
      var w = Math.floor(n / d), r = n % d;
      msg.innerHTML = w === 0 ? 'Less than one whole pizza.' : r === 0 ? fr(n, d) + ' = <b>' + w + ' whole ' + s(w, 'pizza', 'pizzas') + '</b>' : fr(n, d) + ' = <b>' + w + ' whole ' + s(w, 'pizza', 'pizzas') + '</b> and ' + fr(r, d);
    }
    draw();
  }
  // Shared mount for "tap pieces to shade" custom questions. cfg: d, pies, shape, top (html shown above)
  function shadeMount(host, api, cfg) {
    var on = {}, locked = false;
    host.innerHTML = (cfg.top || '') + '<div class="visual sh"></div><p class="fr-msg" aria-live="polite"></p>';
    var box = host.querySelector('.sh'), msg = host.querySelector('.fr-msg');
    function draw() {
      var k = Object.keys(on).filter(function (i) { return on[i]; }).length;
      box.innerHTML = piesSvg(cfg.d, 0, cfg.shape, { click: true, set: on, pies: cfg.pies });
      msg.textContent = k + ' ' + s(k, 'piece', 'pieces') + ' ' + (cfg.mark || 'shaded');
      if (k) api.set(k, true); else api.unset();
      [].forEach.call(box.querySelectorAll('[data-i]'), function (g) {
        function tog() { if (locked) return; var i = g.getAttribute('data-i'); on[i] = !on[i]; if (!on[i]) delete on[i]; good(); draw(); }
        g.addEventListener('click', tog); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
      });
    }
    draw();
    return { reset: function () { on = {}; draw(); }, lock: function () { locked = true; } };
  }

  /* ---------- question generators ---------- */
  var SHAPES = { pizza: 'pizza', bar: 'chocolate bar', shape: 'shape' };
  // How each picture talks about its counted pieces. The plain shape keeps the test wording ("shaded").
  var LOOK = {
    pizza: { ask: 'has pepperoni', put: 'Put pepperoni on', mark: 'with pepperoni', tap: 'Tap the slices to add pepperoni.' },
    bar: { ask: 'has pink icing', put: 'Put pink icing on', mark: 'with icing', tap: 'Tap the pieces to ice them.' },
    shape: { ask: 'is shaded', put: 'Shade', mark: 'shaded', tap: 'Tap the pieces you want to shade.' }
  };
  var FUNNY = {
    pizza: ['{who}\'s dog Biscuit jumped on the table and gobbled some slices! 🐶', 'A sneaky seagull swooped down and stole some slices! 🐦', '{who} said "just one slice"… then had a few more.', 'Mochi was on pizza guard but fell asleep. Some slices vanished! 😴'],
    bar: ['{who} only meant to have one square of chocolate. Oops!', 'A hungry mouse nibbled some of the chocolate bar! 🐭', '{who}\'s little brother found the chocolate bar first…', 'The chocolate bar was left in the sun, so {who} had to eat some quickly!']
  };

  function fracShaded(rng) {
    var shape = pick(rng, ['pizza', 'bar', 'shape']), d = rint(rng, 3, 10), n = rint(rng, 1, d - 1), L = LOOK[shape];
    return fin({ kind: 'fraction', prompt: 'What fraction of the ' + SHAPES[shape] + ' ' + L.ask + '?', visual: piesSvg(d, n, shape), answer: [n, d],
      hint: 'Count all the equal pieces for the bottom number. Count the pieces ' + L.mark + ' for the top number.', cue: 'How many equal pieces altogether? How many ' + L.mark + '?',
      worked: n + ' pieces ' + L.mark + ' out of ' + d + ' equal pieces: ' + fr(n, d) + ', "' + words(n, d) + '".',
      mistakes: [
        { test: function (v) { return +v[0] === d && +v[1] === n; }, tag: 'top and bottom swapped', say: 'The top and bottom are the wrong way round. The bottom is how many equal pieces the whole is cut into.' },
        { test: function (v) { return +v[0] === n && +v[1] === d - n; }, tag: 'bottom counts unshaded only', say: 'The bottom number counts <b>all</b> the pieces, not just the ones ' + L.mark + '.' },
        { test: function (v) { return +v[0] === d - n && +v[1] === d; }, tag: 'wrote the unshaded part', say: 'That is the pieces <b>without</b> it. Count the pieces ' + L.mark + ' for the top.' }
      ] });
  }
  function fracEaten(rng) {
    var shape = pick(rng, ['pizza', 'bar']), d = rint(rng, 4, 10), n = rint(rng, 1, d - 1), who = pick(rng, NAMES), thing = shape === 'pizza' ? 'pizza' : 'chocolate bar', left = d - n;
    var story = pick(rng, FUNNY[shape]).replace(/\{who\}/g, who);
    return fin({ kind: 'fraction', prompt: story + ' The dashed ' + (shape === 'pizza' ? 'slices' : 'pieces') + ' are gone. What fraction of the ' + thing + ' is <b>left</b>?', paperPrompt: who + ' ate ' + n + ' out of ' + d + ' equal pieces of the ' + thing + '. What fraction is left?', visual: piesSvg(d, n, shape, { eaten: true }), answer: [left, d],
      hint: 'Count the pieces that are still there. The bottom number is still all the pieces, the eaten ones too.', cue: 'How many pieces are still there?',
      worked: 'There are ' + d + ' equal pieces. ' + n + ' were eaten, so ' + d + ' − ' + n + ' = ' + left + ' are left: ' + fr(left, d) + '.',
      mistakes: [
        { test: function (v) { return +v[0] === n && +v[1] === d; }, tag: 'gave the eaten part', say: 'That is the fraction that was <b>eaten</b>. The question asks what is left.' },
        { test: function (v) { return +v[0] === left && +v[1] === n; }, tag: 'bottom counts eaten only', say: 'The bottom number is all the equal pieces in the whole, not just the eaten ones.' }
      ] });
  }
  function writeFrac(rng) {
    var d = rint(rng, 3, 12), n = rint(rng, 1, d - 1), who = pick(rng, NAMES);
    return fin({ kind: 'fraction', prompt: 'A pizza is cut into ' + d + ' equal slices. ' + who + ' eats ' + n + ' ' + s(n, 'slice', 'slices') + '. Write the fraction of the pizza ' + who + ' ate.', answer: [n, d],
      hint: 'Which number is how many pieces the whole was cut into? That goes on the bottom.', cue: 'Bottom: pieces in the whole. Top: pieces you have.',
      worked: 'Cut into ' + d + ' pieces, so the bottom is ' + d + '. ' + who + ' has ' + n + ', so the top is ' + n + ': ' + fr(n, d) + '.',
      mistakes: [{ test: function (v) { return +v[0] === d && +v[1] === n; }, tag: 'top and bottom swapped', say: 'The top and bottom are swapped. The pizza was cut into ' + d + ' pieces, so ' + d + ' goes on the bottom.' }] });
  }
  function readOne(rng, which) {
    var d = rint(rng, 3, 12), n = rint(rng, 1, d - 1), w = which || pick(rng, ['top', 'bottom']), isTop = w === 'top';
    return fin({ kind: 'number', decimal: false, prompt: 'In the fraction ' + fr(n, d) + ', ' + (isTop ? 'how many pieces do you <b>have</b>?' : 'how many equal pieces was the whole <b>cut into</b>?'), answer: isTop ? n : d,
      hint: isTop ? 'The top number is how many pieces you have.' : 'The bottom number is how many equal pieces the whole was cut into. Down = denominator.', cue: isTop ? 'Top: how many you have.' : 'Bottom: how many pieces in the whole.',
      worked: fr(n, d) + ': the whole is cut into <b>' + d + '</b> equal pieces and you have <b>' + n + '</b>.',
      mistakes: [{ test: function (v) { return +v === (isTop ? d : n); }, tag: 'top and bottom swapped', say: isTop ? 'That is the bottom number: the pieces in the whole. The top number is how many you have.' : 'That is the top number: how many you have. The bottom number is how many pieces the whole is cut into.' }] });
  }
  function readBottom(rng) { return readOne(rng, 'bottom'); }
  function readTop(rng) { return readOne(rng, 'top'); }
  function readParts(rng) { return readOne(rng); }

  function shadeFrac(rng) {
    var shape = pick(rng, ['pizza', 'bar', 'shape']), d = rint(rng, 3, 10), n = rint(rng, 1, d - 1), thing = SHAPES[shape], L = LOOK[shape];
    return fin({ kind: 'custom', prompt: L.put + ' ' + fr(n, d) + ' of the ' + thing + '. ' + L.tap, paperPrompt: 'Shade ' + n + '/' + d + ' of a ' + thing + ' cut into ' + d + ' equal pieces.', answerText: n + ' of the ' + d + ' pieces ' + L.mark,
      mount: function (host, api) { return shadeMount(host, api, { d: d, shape: shape, mark: L.mark }); },
      check: function (v) { return v === n; }, selfTestValue: n,
      hint: 'The bottom number says how many equal pieces. The top number says how many to shade.', cue: 'Top number = how many to shade.',
      worked: 'The ' + thing + ' has ' + d + ' equal pieces. The top number is ' + n + ', so shade <b>' + n + '</b> of them.' + vis(piesSvg(d, n, shape)),
      mistakes: [
        { test: function (v) { return v === d; }, tag: 'shaded the bottom number', say: 'You shaded all ' + d + ' pieces. The bottom number is how many pieces there are. The top number, ' + n + ', is how many to shade.' },
        { test: function (v) { return v === d - n; }, tag: 'shaded the unshaded part', say: 'You shaded ' + (d - n) + ', which is the rest. Shade the number on top: ' + n + '.' }
      ] });
  }
  function shadeEqual(rng) {
    var base = pick(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5]]), k = rint(rng, 2, 3), n1 = base[0], d1 = base[1], d2 = d1 * k, n2 = n1 * k;
    if (d2 > 12) { k = 2; d2 = d1 * 2; n2 = n1 * 2; }
    return fin({ kind: 'custom', prompt: 'The top bar shows ' + fr(n1, d1) + '. Shade the <b>same amount</b> on the bottom bar, which is cut into ' + d2 + ' pieces.', paperPrompt: 'A bar shows ' + n1 + '/' + d1 + '. Shade the same amount on a bar cut into ' + d2 + ' pieces.', answerText: n2 + ' of the ' + d2 + ' pieces',
      mount: function (host, api) { return shadeMount(host, api, { d: d2, shape: 'shape', top: '<div class="visual">' + piesSvg(d1, n1, 'shape') + '</div><p class="fr-msg">This much is shaded. ⬇️ Now shade the same amount below.</p>' }); },
      check: function (v) { return v === n2; }, selfTestValue: n2,
      hint: 'The pieces on the bottom bar are smaller. Shade until you reach the same place as the top bar.', cue: 'How many small pieces fit in one big piece?',
      worked: 'Each big piece is cut into ' + k + ' small pieces. ' + n1 + ' × ' + k + ' = <b>' + n2 + '</b> small pieces. ' + fr(n1, d1) + ' = ' + fr(n2, d2) + '.' + vis(barsRow([{ n: n1, d: d1 }, { n: n2, d: d2 }])),
      mistakes: [{ test: function (v) { return v === n1; }, tag: 'same number of pieces', say: 'You shaded the same number of pieces, but these pieces are smaller. Shade up to the same place as the top bar.' }] });
  }
  function shadeImproper(rng) {
    var d = rint(rng, 2, 6), n = rint(rng, d + 1, 3 * d - 1), w = Math.ceil(n / d);
    return fin({ kind: 'custom', prompt: 'Shade ' + fr(n, d) + '. Each pizza is cut into ' + d + ' equal slices. You will need more than one pizza!', paperPrompt: 'Shade ' + n + '/' + d + ' using pizzas cut into ' + d + ' equal slices.', answerText: n + ' slices shaded',
      mount: function (host, api) { return shadeMount(host, api, { d: d, shape: 'pizza', pies: w }); },
      check: function (v) { return v === n; }, selfTestValue: n,
      hint: 'The top number is how many slices to shade in all. Start with the first pizza, then move to the next.', cue: 'How many slices altogether?',
      worked: 'Shade ' + n + ' slices in all: ' + Math.floor(n / d) + ' whole ' + s(Math.floor(n / d), 'pizza', 'pizzas') + ' (' + Math.floor(n / d) * d + ' slices) and ' + (n % d) + ' more.' + vis(piesSvg(d, n, 'pizza')),
      mistakes: [{ test: function (v) { return v === d; }, tag: 'stopped at one whole', say: 'That is one whole pizza. ' + fr(n, d) + ' is more than one whole, so keep shading on the next pizza.' }] });
  }

  /* spot-the-mistake */
  var UNFAIR = { 3: [[2, 1, 1], [3, 2, 1], [4, 1, 1]], 4: [[5, 1, 2, 2], [3, 1, 3, 1], [4, 2, 1, 1], [1, 3, 1, 1]], 5: [[3, 1, 1, 2, 1], [2, 2, 1, 4, 1]], 6: [[3, 1, 1, 2, 1, 1], [2, 1, 2, 1, 3, 1]] };
  function fairOrNot(rng) {
    var who = pick(rng, NAMES), d = rint(rng, 3, 6), fair = rng() < 0.5, part = PART[d], i, w = [];
    if (fair) for (i = 0; i < d; i++) w.push(1); else w = pick(rng, UNFAIR[d]).slice();
    var sh = rint(rng, 0, d - 1);
    return fin({ kind: 'choice', prompt: who + ' cut this pizza into ' + d + ' slices and put pepperoni on one. Is the pepperoni slice <b>one ' + part + '</b> of the pizza?', paperPrompt: who + ' cut a pizza into ' + d + ' slices. Is each slice one ' + part + ' (1/' + d + ')?', visual: unfairSvg(w, sh),
      options: ['Yes, all the slices are the same size', 'No, the slices are different sizes'], answer: fair ? 0 : 1,
      hint: 'Compare the slices with each other. Are they all the same size?', cue: 'Are all the slices the same size?', tag: fair ? 'thought equal parts were unequal' : 'missed unequal parts',
      worked: fair ? 'All ' + d + ' slices are the same size, so each one is one ' + part + ': ' + fr(1, d) + '.' : 'The slices are <b>not</b> the same size. A slice is only one ' + part + ' when all ' + d + ' slices are equal, so this one is not ' + fr(1, d) + '.' });
  }
  function spotSwapped(rng) {
    var who = pick(rng, NAMES), d = rint(rng, 4, 10), n = rint(rng, 2, d - 1);
    return { kind: 'spot', prompt: who + ' wrote the fraction for the shaded pizza. Tap the step where ' + who + ' goes wrong.', visual: piesSvg(d, n, 'pizza'),
      lines: ['The pizza is cut into ' + d + ' equal slices.', who + ' put pepperoni on ' + n + ' slices.', 'So ' + who + ' writes ' + d + '/' + n + ', with ' + d + ' on top.'], answer: 2,
      hint: 'Which number goes on top: the slices you have, or the slices in the whole?', cue: 'Top: how many you have.', answerText: 'step 3', tag: 'top and bottom swapped',
      worked: 'The top number is the slices you have (' + n + '). The bottom number is the slices in the whole (' + d + '). So it is ' + fr(n, d) + '.' };
  }
  function spotBigBottom(rng) {
    var who = pick(rng, NAMES), a = rint(rng, 2, 6), b = a + rint(rng, 2, 6);
    return { kind: 'spot', prompt: who + ' is comparing 1/' + a + ' and 1/' + b + ' of a pizza. Tap the step where ' + who + ' goes wrong.',
      lines: [who + ' cuts one pizza into ' + a + ' slices and another into ' + b + ' slices.', 'The second pizza has more slices.', 'More slices means bigger slices, so 1/' + b + ' is bigger than 1/' + a + '.'], answer: 2,
      hint: 'If you share a pizza between more people, does each person get more or less?', cue: 'More slices: are they bigger or smaller?', answerText: 'step 3', tag: 'bigger denominator = bigger fraction',
      worked: 'More slices means <b>smaller</b> slices. ' + b + ' is bigger than ' + a + ', so 1/' + b + ' is the <b>smaller</b> fraction.' + vis(barsRow([{ n: 1, d: a }, { n: 1, d: b }])) };
  }
  function spotSameTop(rng) {
    var who = pick(rng, ['Leo', 'Amara', 'Sam', 'Isla']), n = rint(rng, 1, 3), a = rint(rng, n + 1, 5), b = a + rint(rng, 2, 5);
    return { kind: 'spot', prompt: who + ' compares ' + n + '/' + a + ' and ' + n + '/' + b + '. Tap the step where ' + who + ' goes wrong.',
      lines: ['Both fractions have ' + n + ' on top.', 'So both have ' + n + ' ' + s(n, 'piece', 'pieces') + '.', 'So ' + n + '/' + a + ' and ' + n + '/' + b + ' are the same size.'], answer: 2,
      hint: 'The number of pieces is the same. What about the size of each piece?', cue: 'Are the pieces the same size?', answerText: 'step 3', tag: 'ignored the bottom number',
      worked: 'Same number of pieces, but the pieces are different sizes. Cut into ' + a + ' gives bigger pieces than ' + b + ', so ' + n + '/' + a + ' is bigger.' + vis(barsRow([{ n: n, d: a }, { n: n, d: b }])) };
  }
  function spotAddBoth(rng) {
    var who = pick(rng, NAMES), base = pick(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]), k = rint(rng, 1, 2), n = base[0], d = base[1];
    return { kind: 'spot', prompt: who + ' tries to find a fraction equal to ' + n + '/' + d + '. Tap the step where ' + who + ' goes wrong.',
      lines: [n + '/' + d + ' means ' + n + ' out of ' + d + ' equal pieces.', who + ' adds ' + k + ' to the top and ' + k + ' to the bottom.', 'So ' + n + '/' + d + ' = ' + (n + k) + '/' + (d + k) + '.'], answer: 1,
      hint: 'To keep the same amount you cut every piece into the same number of smaller pieces. Is that adding or multiplying?', cue: 'Cutting every piece in two: add or multiply?', answerText: 'step 2', tag: 'added instead of multiplied',
      worked: 'Adding changes the amount. To keep it equal, <b>multiply</b> the top and the bottom by the same number. For example ' + n + '/' + d + ' = ' + (n * 2) + '/' + (d * 2) + '.' };
  }
  function spotNotEqual(rng) {
    var who = pick(rng, NAMES), base = pick(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]), k = rint(rng, 2, 3), n = base[0], d = base[1];
    return { kind: 'spot', prompt: who + ' compares ' + n + '/' + d + ' with ' + (n * k) + '/' + (d * k) + '. Tap the step where ' + who + ' goes wrong.',
      lines: [(n * k) + '/' + (d * k) + ' is ' + n + '/' + d + ', with every piece cut into ' + k + ' smaller pieces.', who + ' says: "' + (d * k) + ' is bigger than ' + d + '."', 'So ' + who + ' says ' + (n * k) + '/' + (d * k) + ' is the bigger amount.'], answer: 2,
      hint: 'Cut every piece into smaller pieces, then take more of them. Do you have more pizza?', cue: 'Smaller pieces, more of them: same amount?', answerText: 'step 3', tag: 'bigger denominator = bigger fraction',
      worked: 'They are <b>equal</b>. The pieces are ' + k + ' times smaller but you take ' + k + ' times as many.' + vis(barsRow([{ n: n, d: d }, { n: n * k, d: d * k }])) };
  }
  function spotLeftover(rng) {
    var who = pick(rng, NAMES), d = rint(rng, 3, 6), r = rint(rng, 1, d - 1), n = d + r;
    return { kind: 'spot', prompt: who + ' changes ' + n + '/' + d + ' into whole pizzas and slices. Tap the step where ' + who + ' goes wrong.',
      lines: [d + ' slices make 1 whole pizza.', who + ' has ' + n + ' slices. ' + d + ' of them make 1 whole pizza.', 'The other ' + n + ' slices are left over, so ' + n + '/' + d + ' = 1 whole and ' + n + '/' + d + '.'], answer: 2,
      hint: 'You used up ' + d + ' slices to make the whole pizza. How many are left?', cue: 'Take away the slices you used.', answerText: 'step 3', tag: 'forgot to take away the whole',
      worked: n + ' − ' + d + ' = ' + r + ' slices are left over. So ' + fr(n, d) + ' = 1 whole and ' + fr(r, d) + '.' };
  }

  /* ordering (smallest first) */
  function orderQ(fracs, prompt, hint, tag, say, cue) {
    var items = fracs.map(function (f) { return fr(f[0], f[1]); }), rev = JSON.stringify(items.slice().reverse());
    return { kind: 'order', prompt: prompt, items: items, answer: items, sep: '<', answerText: fracs.map(function (f) { return f[0] + '/' + f[1]; }).join(' < '), hint: hint, cue: cue || hint,
      worked: 'Smallest to biggest: ' + fracs.map(function (f) { return fr(f[0], f[1]); }).join(' &lt; ') + '.' + vis(barsRow(fracs.map(function (f) { return { n: f[0], d: f[1] }; }))),
      mistakes: [{ test: function (v) { return JSON.stringify(v) === rev; }, tag: tag, say: say }] };
  }
  function orderUnit(rng) {
    var ds = sample(rng, 2, 12, rint(rng, 3, 4)).sort(function (a, b) { return b - a; });
    return orderQ(ds.map(function (d) { return [1, d]; }), 'Tap the fractions in order, <b>smallest first</b>.', 'Remember: the bigger the bottom number, the smaller each piece.', 'bigger denominator = bigger fraction', 'You put the biggest first. The bigger the bottom number, the <b>smaller</b> the piece, so the biggest bottom number is the smallest fraction.', 'Which bottom number makes the tiniest slices?');
  }
  function orderSameBottom(rng) {
    var d = rint(rng, 5, 12), ns = sample(rng, 1, d - 1, 3).sort(function (a, b) { return a - b; });
    return orderQ(ns.map(function (n) { return [n, d]; }), 'Tap the fractions in order, <b>smallest first</b>.', 'The bottom numbers match, so the pieces are the same size. Count the pieces.', 'ordered biggest first', 'That is biggest first. We want smallest first: fewest pieces first.', 'Same pieces: who has the fewest?');
  }
  function orderSameTop(rng) {
    var n = rint(rng, 1, 4), ds = sample(rng, n + 1, 12, 3).sort(function (a, b) { return b - a; });
    return orderQ(ds.map(function (d) { return [n, d]; }), 'Tap the fractions in order, <b>smallest first</b>.', 'The top numbers match, so you have the same number of pieces. Which pieces are the smallest?', 'bigger denominator = bigger fraction', 'You put the biggest first. Same number of pieces: the biggest bottom number gives the tiniest pieces, so that is the smallest fraction.', 'Same number of pieces: who has the tiniest ones?');
  }
  function orderMix(rng) { return rng() < 0.5 ? orderSameBottom(rng) : orderSameTop(rng); }
  var WALLPOOL = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6], [1, 8], [3, 8], [5, 8], [7, 8], [1, 10], [3, 10], [1, 12], [5, 12], [7, 12], [11, 12]];
  function orderWall(rng) {
    var f = shuffle(WALLPOOL, rng).slice(0, 4).sort(function (a, b) { return a[0] / a[1] - b[0] / b[1]; });
    return orderQ(f, 'Tap the fractions in order, <b>smallest first</b>. Picture the fraction wall.', 'Is it less than a half or more than a half? Sort them into those two groups first.', 'ordered biggest first', 'That is biggest first. Smallest first means the shortest bar on the wall first.', 'Less than a half, or more?');
  }
  var BIGPOOL = [[9, 8], [7, 6], [5, 4], [4, 3], [3, 2], [11, 8], [5, 3], [7, 4], [9, 4], [5, 2], [8, 3], [3, 4]];
  function orderMixedWhole(rng) {
    var f = shuffle(BIGPOOL, rng).slice(0, 4).sort(function (a, b) { return a[0] / a[1] - b[0] / b[1]; });
    return orderQ(f, 'Tap the fractions in order, <b>smallest first</b>.', 'Work out how many wholes are in each one first.', 'ordered biggest first', 'That is biggest first. Smallest first: the one with the fewest wholes comes first.', 'Which has the fewest wholes?');
  }

  /* cards */
  function makeSmallest(rng) {
    var c = sample(rng, 1, 9, 4), mn = Math.min.apply(null, c), mx = Math.max.apply(null, c);
    return { kind: 'cards', prompt: 'Use two of the cards to make the <b>smallest</b> fraction you can. Tap a card to drop it into the next box.', paperPrompt: 'Using two of the digits ' + c.join(', ') + ', make the smallest fraction you can.', cards: c, slots: [{ label: 'Top number', after: ' over ' }, { label: 'Bottom number' }], answer: [mn, mx], answerText: mn + '/' + mx,
      hint: 'Which card gives the fewest pieces for the top? Which gives the tiniest pieces for the bottom?', cue: 'Smallest on top, biggest on the bottom.',
      worked: 'Fewest pieces: ' + mn + ' on top. Tiniest pieces: ' + mx + ' on the bottom. ' + fr(mn, mx) + '.',
      mistakes: [
        { test: function (v) { return v[0] === mx && v[1] === mn; }, tag: 'made the biggest fraction', say: 'That makes the <b>biggest</b> fraction. For the smallest, put the smallest card on top and the biggest on the bottom.' },
        { test: function (v) { return v[0] === mn && v[1] !== mx; }, tag: 'bottom not the biggest', say: 'The top is right. For tiny pieces, the bottom needs the <b>biggest</b> card.' },
        { test: function (v) { return v[1] === mx && v[0] !== mn; }, tag: 'top not the smallest', say: 'The bottom is right. For the fewest pieces, the top needs the <b>smallest</b> card.' }
      ] };
  }
  function makeBiggest(rng) {
    var c = sample(rng, 1, 9, 4), mn = Math.min.apply(null, c), mx = Math.max.apply(null, c);
    return { kind: 'cards', prompt: 'Use two of the cards to make the <b>biggest</b> fraction you can (it can be more than one whole). Tap a card to drop it into the next box.', paperPrompt: 'Using two of the digits ' + c.join(', ') + ', make the biggest fraction you can.', cards: c, slots: [{ label: 'Top number', after: ' over ' }, { label: 'Bottom number' }], answer: [mx, mn], answerText: mx + '/' + mn,
      hint: 'Many pieces, and big pieces. Which card goes on top? Which on the bottom?', cue: 'Biggest on top, smallest on the bottom.',
      worked: 'Most pieces: ' + mx + ' on top. Biggest pieces: ' + mn + ' on the bottom. ' + fr(mx, mn) + '.',
      mistakes: [{ test: function (v) { return v[0] === mn && v[1] === mx; }, tag: 'made the smallest fraction', say: 'That makes the <b>smallest</b> fraction. For the biggest, put the biggest card on top and the smallest on the bottom.' }] };
  }
  function mixedFromImproper(rng) {
    var d = rint(rng, 2, 6), w = rint(rng, 1, 3), r = rint(rng, 1, d - 1), n = w * d + r;
    var cards = shuffle([w, r, d, n].filter(function (x, i, a) { return true; }), rng);
    return fin({ kind: 'cards', prompt: 'How many whole pizzas, and how many slices left over? ' + fr(n, d) + ' = ▢ whole and ▢/' + d + '. Tap the cards to fill the boxes.', paperPrompt: n + '/' + d + ' = ? whole and ?/' + d, cards: cards, slots: [{ label: 'Whole pizzas', after: ' whole and ' }, { label: 'Slices left over', after: ' / ' + d }], answer: [w, r], answerText: w + ' whole and ' + r + '/' + d,
      hint: 'How many groups of ' + d + ' fit into ' + n + '? Then see how many slices are left.', cue: d + ' slices make one whole.',
      worked: d + ' × ' + w + ' = ' + (d * w) + ', and ' + n + ' − ' + (d * w) + ' = ' + r + '. So ' + fr(n, d) + ' = <b>' + w + ' whole and ' + fr(r, d) + '</b>.',
      mistakes: [
        { test: function (v) { return v[0] === r && v[1] === w; }, tag: 'wholes and slices swapped', say: 'The whole pizzas come first, then the slices left over.' },
        { test: function (v) { return v[0] === n || v[1] === n; }, tag: 'used the top number again', say: 'The top number is the slices in all. Find how many whole pizzas they make and how many slices are left.' }
      ] });
  }

  /* number answers */
  function equivPair(rng) { var base = pick(rng, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [5, 6], [3, 8]]), k = rint(rng, 2, 4); if (base[1] * k > 12) k = 2; return { n: base[0], d: base[1], k: k }; }
  function equivUp(rng, pic) {
    var p = equivPair(rng), n = p.n, d = p.d, k = p.k, D = d * k, A = n * k;
    return fin({ kind: 'number', decimal: false, prompt: fr(n, d) + ' = ' + fr('?', D) + '. What number goes on top?', visual: pic ? barsRow([{ n: n, d: d }, { n: A, d: D, label: '?/' + D }]) : null, answer: A,
      hint: 'The bottom number was multiplied by ' + k + '. Do the same to the top.', cue: 'What did the bottom number get multiplied by?',
      worked: d + ' × ' + k + ' = ' + D + ', so multiply the top by ' + k + ' too: ' + n + ' × ' + k + ' = <b>' + A + '</b>. ' + fr(n, d) + ' = ' + fr(A, D) + '.' + vis(barsRow([{ n: n, d: d }, { n: A, d: D }])),
      mistakes: [
        { test: function (v) { return +v === n + (D - d); }, tag: 'added instead of multiplied', say: 'You added to the top. To keep the amount the same you must <b>multiply</b> the top and bottom by the same number.' },
        { test: function (v) { return +v === n; }, tag: 'kept the top number', say: 'The pieces got smaller, so you need more of them. Multiply the top by ' + k + ' as well.' }
      ] });
  }
  function equivPic(rng) { return equivUp(rng, true); }
  function equivPlain(rng) { return equivUp(rng, false); }
  function equivDown(rng) {
    var p = equivPair(rng), n = p.n, d = p.d, k = p.k, D = d * k, A = n * k;
    return fin({ kind: 'number', decimal: false, prompt: fr(A, D) + ' = ' + fr('?', d) + '. What number goes on top?', answer: n,
      hint: 'The bottom number was divided by ' + k + '. Do the same to the top.', cue: 'What did the bottom number get divided by?',
      worked: D + ' ÷ ' + k + ' = ' + d + ', so divide the top by ' + k + ' too: ' + A + ' ÷ ' + k + ' = <b>' + n + '</b>. ' + fr(A, D) + ' = ' + fr(n, d) + '.' + vis(barsRow([{ n: A, d: D }, { n: n, d: d }])),
      mistakes: [
        { test: function (v) { return +v === A - (D - d); }, tag: 'subtracted instead of divided', say: 'You took away from the top. To keep the amount the same you must <b>divide</b> the top and bottom by the same number.' },
        { test: function (v) { return +v === A; }, tag: 'kept the top number', say: 'The bottom got ' + k + ' times smaller, so the top must too.' }
      ] });
  }
  function wholesIn(rng) {
    var d = rint(rng, 1, 6), w = rint(rng, 2, 6), n = w * d, thing = d === 1 ? 'cut into just 1 piece each' : 'cut into ' + d + ' equal slices each';
    return fin({ kind: 'number', decimal: false, unit: s(w, 'whole', 'wholes'), prompt: 'Pizzas are ' + thing + '. You have ' + fr(n, d) + ' of a pizza. How many whole pizzas is that?', paperPrompt: 'Pizzas are ' + thing + '. You have ' + n + '/' + d + '. How many whole pizzas is that?', answer: w,
      hint: 'How many slices make one whole pizza? How many groups of that fit into ' + n + '?', cue: d + ' ' + s(d, 'slice makes', 'slices make') + ' one whole.',
      worked: d + ' ' + s(d, 'slice makes', 'slices make') + ' one pizza. ' + n + ' ÷ ' + d + ' = <b>' + w + '</b> whole pizzas.',
      mistakes: [{ test: function (v) { return +v === n && d > 1; }, tag: 'counted slices not pizzas', say: 'That is the number of slices. Count how many whole pizzas those slices make.' }, { test: function (v) { return +v === d && w !== d; }, tag: 'used the bottom number', say: 'The bottom number is slices in one pizza. Divide the top by it to find the pizzas.' }] });
  }
  function improperPic(rng) {
    var d = rint(rng, 2, 6), n = rint(rng, d + 1, 3 * d - 1), w = Math.ceil(n / d);
    return fin({ kind: 'fraction', prompt: 'Each pizza is cut into ' + d + ' equal slices. What fraction of a pizza is shaded?', visual: piesSvg(d, n, 'pizza'), answer: [n, d],
      hint: 'The bottom number is how many slices make <b>one</b> whole pizza. The top is how many slices are shaded in all.', cue: 'Count the shaded slices on all the pizzas.',
      worked: n + ' slices are shaded in all. Each pizza has ' + d + ' slices: ' + fr(n, d) + '.',
      mistakes: [
        { test: function (v) { return +v[0] === n && +v[1] === w * d; }, tag: 'used all slices as the bottom', say: 'The bottom number is how many slices make <b>one</b> pizza (' + d + '), not how many slices there are in all.' },
        { test: function (v) { return +v[0] === d && +v[1] === n; }, tag: 'top and bottom swapped', say: 'The top and bottom are the wrong way round.' }
      ] });
  }

  /* ---------- the world ---------- */
  NA.world({
    id: 'fractions', order: 1, title: 'Pizza Fractions', icon: 'pizza', emoji: '🍕', colour: 'pink', summary: 'Share pizzas into equal pieces', garden: ['🍕', '🍓', '🍉', '🍊', '🍰'],
    intro: 'A fraction is <b>part of a whole thing</b>, like a slice of pizza. 🍕 Let\'s cut, shade and compare!',
    lessons: [
      { id: 'what', title: 'What is a fraction?', intro: 'Ever had to share a pizza and worried someone got the bigger slice? 🍕 Today you will find out what a <b>fraction</b> is, and how to cut things so everyone gets the <b>same amount</b>.', icon: '🍕', goal: 'Know what a fraction is', can: 'say what a fraction is and name one from a picture', badge: { icon: '🍕', name: 'Pizza Cutter' },
        explain: 'why every slice has to be the same size for the pizza to be shared in fractions.',
        learn: [
          { title: 'Share a pizza', html: '<p>Here is one whole pizza and a few hungry friends. 🍕</p><p>How can you share it so nobody grumbles? Pick how many friends are eating, and watch the pizza get cut.</p>', mount: shareWidget, wait: true },
          { title: 'Be the pizza judge', html: '<p>Not everyone is careful with the pizza cutter! 😬</p><p>Look at each pizza. Are all the slices the <b>same size</b>?</p>', mount: judgeWidget, wait: true },
          { title: 'Make your own fraction', html: '<p>Your turn to be the chef! Slide to cut the pizza into slices, then <b>tap slices</b> to add pepperoni.</p><div class="rule">bottom number = slices in the whole pizza<br>top number = slices with pepperoni</div>', mount: pizzaPlay, try: fracShaded },
          { title: 'Not just pizza', html: '<p>Fractions work for anything you can cut into equal parts: a chocolate bar 🍫, a cake 🍰, an orange 🍊.</p>' + NA.buddy('If someone eats a few squares, the bar was still cut into the same number of pieces. The bottom number stays the same. Count what is <b>left</b> for the top.'), try: fracEaten }
        ],
        realWorld: '<p>🍕 Sharing a pizza, 🍫 breaking a chocolate bar into squares, 🍰 cutting a cake for a party, 🍎 half an apple. Every time you share fairly, you are using fractions!</p>',
        worked: { problem: '<p>A pizza is cut into 6 equal slices. 2 slices have pepperoni. What fraction has pepperoni?</p>', visual: piesSvg(6, 2, 'pizza'), steps: ['Count all the equal slices: <b>6</b>.', 'Count the slices with pepperoni: <b>2</b>.', 'That is <b>2 out of 6</b>. We write it as ' + fr(2, 6) + ' and say "two sixths".'], why: { prompt: 'Why must the slices be equal?', options: ['So each slice is the same fraction of the pizza', 'So the pizza looks pretty', 'Because 6 is an even number'], answer: 0, explain: 'Yes! A fraction only works when the pieces are all the same size.' } },
        practice: [fracShaded, fairOrNot, fracEaten, fracShaded, fairOrNot], check: [fracShaded, fracEaten, fairOrNot] },

      { id: 'topbottom', title: 'Top and bottom numbers', intro: 'Every fraction has two numbers, one on top and one on the bottom. Today you will find out what each number tells you, so you can read and write any fraction.', icon: '🔢', goal: 'Read and write fractions with a top and a bottom', can: 'say what the top and bottom numbers mean, and shade a fraction', badge: { icon: '🔢', name: 'Numerator Navigator' },
        explain: 'what the top number and the bottom number of 3/8 each tell you.',
        learn: [
          { title: 'The bottom number', html: '<div class="visual">' + fr(3, 8, 'xl') + '</div><p><b>The bottom number</b> (the <i>denominator</i>) tells you <b>how many equal pieces the whole was cut into</b>.</p><p>In 3/8 the pizza was cut into <b>8</b> pieces.</p>' + NA.buddy('A trick: <b>D</b>enominator is <b>D</b>own at the bottom. ⬇️'), try: readBottom },
          { title: 'The top number', html: '<div class="visual">' + piesSvg(8, 3, 'pizza') + '</div><p><b>The top number</b> (the <i>numerator</i>) tells you <b>how many of those pieces you have</b>.</p><p>So <b>3/8</b> means: "the pizza was cut into 8 pieces, and I have 3 of them."</p>', try: readTop },
          { title: 'Write it down', html: '<div class="rule">top number = pieces you have<br>bottom number = pieces in the whole</div><p>Read the story, then put each number in the right place.</p>', try: writeFrac },
          { title: 'Shade it yourself', html: '<p>Now do it the other way round. You are given the fraction and you <b>shade</b> it.</p><p>The bottom number tells you how many pieces there are. The top number tells you how many to shade.</p>', try: shadeFrac }
        ],
        realWorld: '<p>⏰ "Quarter past three" is a quarter of an hour. 🥛 "Half a glass" is one of two equal parts. 📏 Rulers, recipes and clocks all use fractions with a top and a bottom.</p>',
        worked: { problem: '<p>Shade <b>5/8</b> of the shape.</p>', visual: piesSvg(8, 5, 'shape'), steps: ['The bottom number is 8, so the bar has <b>8</b> equal pieces.', 'The top number is 5, so shade <b>5</b> of them.', 'Check: 5 shaded + 3 not shaded = 8 pieces ✔'], why: { prompt: 'Why do we shade 5 pieces and not 8?', options: ['The top number says how many to shade; 8 is how many pieces there are', 'Because 8 is bigger than 5', 'Because the bar is chocolate'], answer: 0, explain: 'Yes! The top number is the pieces you have. The bottom is how many pieces in the whole.' } },
        practice: [shadeFrac, fracShaded, readParts, spotSwapped, shadeFrac, writeFrac], check: [fracShaded, readParts, writeFrac] },

      { id: 'bigger', title: 'Bigger bottom, smaller piece', intro: 'Would you rather have 1/2 of a cake or 1/8? The answer surprises lots of people! Today you will learn how to tell which fraction is bigger.', icon: '🍰', goal: 'Compare fractions', can: 'tell which of two fractions is bigger and make the smallest fraction', badge: { icon: '⚖️', name: 'Fair Judge' },
        explain: 'why 1/8 is smaller than 1/4 even though 8 is bigger than 4.',
        learn: [
          { title: 'More friends, smaller slices', html: '<p>This surprises lots of people! Cut a pizza into <b>2</b> slices and each slice is huge. Cut it into <b>12</b> and each slice is tiny.</p><p>So 1/2 is <b>bigger</b> than 1/12, even though 12 is a bigger number than 2. More friends sharing means a smaller slice for each friend. 👫👫👫</p><p>Slide to add more friends and watch one slice shrink.</p>', mount: unitSlider, try: orderUnit },
          { title: 'Same bottom number', html: '<div class="rule"><b>Same bottom number?</b> The pieces are the same size, so the one with <b>more pieces</b> (the bigger top number) is bigger.</div>' + vis(barsRow([{ n: 3, d: 8 }, { n: 5, d: 8 }])) + '<p>' + fr(5, 8) + ' is bigger than ' + fr(3, 8) + '.</p>', try: orderSameBottom },
          { title: 'Same top number', html: '<div class="rule"><b>Same top number?</b> You have the same number of pieces, so the one with <b>bigger pieces</b> (the smaller bottom number) is bigger.</div>' + vis(barsRow([{ n: 2, d: 3 }, { n: 2, d: 7 }])) + '<p>' + fr(2, 3) + ' is bigger than ' + fr(2, 7) + '.</p>' + NA.buddy('A fraction with a <b>smaller top than bottom</b> (like 2/7) is always <b>less than one whole</b>. You have fewer pieces than it takes to make the whole thing.'), try: orderSameTop },
          { title: 'Try the comparer', html: '<p>Change the two fractions with the <b>+</b> and <b>−</b> buttons and see which one wins. Can you make them equal?</p>', mount: compareWidget, try: spotBigBottom },
          { title: 'The smallest fraction', html: '<p>Which two number cards make the <b>smallest</b> fraction?</p><div class="rule">Smallest top number (fewest pieces)<br>Biggest bottom number (tiniest pieces)</div><p>Just a few tiny pieces: that is as small as a fraction can get.</p>', try: makeSmallest }
        ],
        realWorld: '<p>🍕 When you share with more people, everyone gets a smaller piece. 🎂 Which party slice would you choose: one of 6, or one of 10?</p>',
        worked: { problem: '<p>Which is bigger, <b>2/3</b> or <b>2/7</b>?</p>', visual: barsRow([{ n: 2, d: 3 }, { n: 2, d: 7 }]), steps: ['Both have <b>2</b> on top, so you have the same number of pieces.', 'Thirds are bigger pieces than sevenths (3 is the smaller bottom number).', 'So <b>2/3</b> is bigger.'], why: { prompt: 'Why is 2/3 bigger than 2/7 when 7 is bigger than 3?', options: ['Cutting into 7 makes smaller pieces than cutting into 3', 'Because 7 is an odd number', 'Because 2/3 has a smaller top number'], answer: 0, explain: 'Yes! The bigger the bottom number, the smaller the pieces.' } },
        practice: [orderUnit, orderSameBottom, spotBigBottom, orderSameTop, makeSmallest, spotSameTop], check: [orderMix, makeSmallest, orderUnit] },

      { id: 'wall', title: 'The fraction wall', intro: 'Half a chocolate bar and two quarters of it: is that the same amount? Today you will build a fraction wall and discover fractions with <b>different names</b> but the <b>same size</b>.', icon: '🧱', goal: 'Find fractions that are equal', can: 'find equivalent fractions: different names for the same amount', badge: { icon: '🧱', name: 'Wall Builder' },
        explain: 'why 1/2, 2/4 and 4/8 are all the same amount of pizza.',
        learn: [
          { title: 'Different names, same amount', html: '<p>Each row is one whole chocolate bar, cut into a different number of pieces. <b>Tap any piece.</b> The pink line shows how far it reaches. <b>Green</b> pieces in other rows are exactly the same amount!</p>' + NA.buddy('Half a pizza is the same as two quarters, or four eighths. Same amount of pizza in your tummy, just cut differently! These are called <b>equivalent fractions</b>.'), mount: fractionWall, try: equivPic },
          { title: 'Cut every piece the same way', html: '<p>To make an equal fraction, cut <b>every</b> piece into the same number of smaller pieces.</p><div class="rule">Multiply the top <b>and</b> the bottom by the <b>same</b> number.</div><p>1/2 → cut each half in 2 → 2/4. Cut each half in 4 → 4/8.</p>' + vis(barsRow([{ n: 1, d: 2 }, { n: 2, d: 4 }, { n: 4, d: 8 }])), try: equivPlain },
          { title: 'Going the other way', html: '<p>You can also join small pieces together to make bigger ones.</p><div class="rule">Divide the top <b>and</b> the bottom by the <b>same</b> number.</div><p>4/8 → join pairs → 2/4 → join pairs again → 1/2.</p>', try: equivDown },
          { title: 'Shade the same amount', html: '<p>Equal fractions reach the <b>same place</b> along the bar, even when the pieces are different sizes.</p>', try: shadeEqual }
        ],
        realWorld: '<p>⏰ Half past is 30 out of 60 minutes: the same as 1/2. 🍫 Two squares of a four-square bar is the same as one half. 🥛 "Two quarters" of a litre is the same as half a litre.</p>',
        worked: { problem: '<p>Fill in the gap: <b>3/4 = ?/12</b></p>', visual: barsRow([{ n: 3, d: 4 }, { n: 9, d: 12 }]), steps: ['Look at the bottom numbers: 4 became 12. 4 × 3 = 12, so we multiplied by <b>3</b>.', 'Do the same to the top: 3 × 3 = <b>9</b>.', '3/4 = 9/12 ✔'], why: { prompt: 'Why do we multiply the top as well as the bottom?', options: ['Each piece is cut into smaller pieces, so we have more of them', 'Because the top number is bigger', 'To make the sum harder'], answer: 0, explain: 'Yes! Smaller pieces, but more of them, makes the same amount.' } },
        practice: [equivPic, shadeEqual, spotAddBoth, equivDown, orderWall, spotNotEqual, equivPlain], check: [equivPlain, equivDown, orderWall] },

      { id: 'more', title: 'More than one whole', intro: 'What if you have more slices than one pizza can hold? Today you will meet fractions <b>bigger than one whole</b>, like 5/4, and turn them into whole pizzas and slices.', icon: '🥧', goal: 'Understand fractions bigger than one', can: 'turn fractions like 7/4 into whole pizzas and slices left over', badge: { icon: '🥧', name: 'Pie Master' },
        explain: 'how 7/4 can be 1 whole pizza and 3 more quarters.',
        learn: [
          { title: 'More pieces than the whole', html: '<p>What if the <b>top number is bigger</b> than the bottom, like <b>5/4</b>? You have more slices than one pizza is cut into, so you need another pizza!</p><p>Change the top and bottom numbers to see how many wholes you get.</p>', mount: improperPlay, try: improperPic },
          { title: 'Whole numbers as fractions', html: '<ul><li><b>4/4</b> = all 4 quarters = exactly <b>1 whole</b>.</li><li><b>3/2</b> = 1 whole and a half.</li><li><b>4/1</b> = each whole is "cut" into just 1 piece, and you have 4 of them = <b>4 wholes</b>.</li></ul><p>When the top and bottom are the same, you have exactly one whole.</p>', try: wholesIn },
          { title: 'Wholes and slices left over', html: '<p>To change <b>7/4</b> into wholes and slices:</p><div class="rule">4 slices make 1 whole. 7 slices: 4 + 3.<br>7/4 = <b>1 whole and 3/4</b></div>' + vis(piesSvg(4, 7, 'pizza')) + '<p>Find how many groups of the bottom number fit in the top number. The slices left over make the fraction.</p>', try: mixedFromImproper },
          { title: 'Shade it yourself', html: '<p>Now shade a fraction that needs more than one pizza. Start on the first pizza and carry on to the next.</p>', try: shadeImproper }
        ],
        realWorld: '<p>🍕 Ordering 5 quarter-pizzas for a party is 5/4 of a pizza: 1 whole and a bit. 🥛 "One and a half litres" is 3/2 of a litre. ⏰ "Ninety minutes" is 3/2 of an hour.</p>',
        worked: { problem: '<p>Change <b>9/4</b> into whole pizzas and quarters.</p>', visual: piesSvg(4, 9, 'pizza'), steps: ['4 quarters make 1 whole pizza.', '9 quarters: 4 + 4 = 8 make <b>2</b> whole pizzas.', '9 − 8 = 1 quarter is left over.', '9/4 = <b>2 whole and 1/4</b>.'], why: { prompt: 'Why do we check how many 4s fit into 9?', options: ['Every 4 quarters make one whole pizza', 'Because 9 is an odd number', 'Because 4 is smaller than 9'], answer: 0, explain: 'Yes! Each group of 4 quarters is a whole pizza.' } },
        practice: [improperPic, wholesIn, mixedFromImproper, spotLeftover, shadeImproper, orderMixedWhole, makeBiggest], check: [improperPic, mixedFromImproper, orderMixedWhole, wholesIn] }
    ],
    bonus: [
      { id: 'share', title: 'Share the pizzas', after: 'wall', intro: 'Use pieces from the fraction wall (halves, thirds, quarters, sixths, eighths, twelfths) to make exactly <b>one whole</b>. Use at least two different sizes. How many different ways can you find?', mount: function (host, done) {
        var SIZES = [2, 3, 4, 6, 8, 12], cnt = {}, found = {}, TOT = 24;
        SIZES.forEach(function (d) { cnt[d] = 0; });
        host.innerHTML = '<div class="fr-seg" aria-label="Your whole"></div><div class="actions pick"></div><div class="fr-chipbar mine"></div><p class="fr-msg big" aria-live="polite"></p><div class="actions"><button type="button" class="primary add">Add to my list</button><button type="button" class="pillbtn clr">Start again</button></div><p class="list"></p><p class="msg2" style="font-weight:700"></p>';
        var seg = host.querySelector('.fr-seg'), pickBox = host.querySelector('.pick'), mine = host.querySelector('.mine'), tot = host.querySelector('.fr-msg'), add = host.querySelector('.add'), list = host.querySelector('.list'), m2 = host.querySelector('.msg2');
        SIZES.forEach(function (d) { var b = document.createElement('button'); b.type = 'button'; b.className = 'pillbtn fr-piece'; b.setAttribute('data-d', d); b.innerHTML = '+ ' + fr(1, d); pickBox.appendChild(b); });
        function used() { var u = 0; SIZES.forEach(function (d) { u += cnt[d] * TOT / d; }); return u; }
        function key() { return SIZES.filter(function (d) { return cnt[d]; }).map(function (d) { return cnt[d] + '×1/' + d; }).join(' + '); }
        function kinds() { return SIZES.filter(function (d) { return cnt[d]; }).length; }
        function draw() {
          var u = used(), html = '', i;
          for (i = 0; i < TOT; i++) html += '<i' + (i < u ? ' class="on"' : '') + '></i>'; seg.innerHTML = html;
          mine.innerHTML = ''; SIZES.forEach(function (d) { for (var c = 0; c < cnt[d]; c++) { var b = document.createElement('button'); b.type = 'button'; b.className = 'pillbtn quiet fr-piece'; b.setAttribute('aria-label', 'Remove one ' + words(1, d)); b.innerHTML = fr(1, d); b.onclick = function () { cnt[d]--; draw(); }; mine.appendChild(b); } });
          [].forEach.call(pickBox.children, function (b) { b.disabled = u + TOT / (+b.getAttribute('data-d')) > TOT; });
          tot.innerHTML = u === TOT ? '✅ Exactly one whole!' : u === 0 ? 'Tap a piece to add it. Tap a piece below to take it away.' : 'Filled ' + u + ' of ' + TOT + ' tiny steps. Keep going!';
          add.disabled = !(u === TOT && kinds() >= 2);
        }
        [].forEach.call(pickBox.children, function (b) { b.onclick = function () { cnt[+b.getAttribute('data-d')]++; draw(); }; });
        host.querySelector('.clr').onclick = function () { SIZES.forEach(function (d) { cnt[d] = 0; }); draw(); };
        add.onclick = function () {
          var k = key(); if (found[k]) { m2.textContent = 'You already have that one.'; return; }
          found[k] = 1; good(); var ks = Object.keys(found); list.innerHTML = '📋 ' + ks.join('<br>📋 ');
          SIZES.forEach(function (d) { cnt[d] = 0; }); draw();
          m2.textContent = ks.length >= 3 ? 'Every way adds up to the same whole. That is why fractions can swap names!' : '';
          if (ks.length >= 6) done('Six different ways to make one whole! Equal fractions let you swap pieces and still keep the same amount.');
        };
        draw(); } }
    ]
  });
})();
