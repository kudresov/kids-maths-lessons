/* Decimal Reef: tenths, hundredths, number lines, comparing, moving the point and adding.
   Ported from the old Decimals tab and the page-14 labs (Section One, Number and Place Value).
   All arithmetic is done in whole hundredths (integers) and formatted, so there are no floating-point surprises. */
(function () {
  var U = NA.util, rint = U.rint, pick = U.pick, esc = U.esc, shuffle = U.shuffle;
  var NAMES = ['Dinah', 'Sam', 'Priya', 'Leo', 'Amara', 'Finn', 'Isla', 'Kai'];

  /* ---------- styles (one tag, every class starts with dc-) ---------- */
  if (!document.getElementById('dc-style')) {
    var st = document.createElement('style'); st.id = 'dc-style';
    st.textContent = [
      '.dc-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;margin:8px 0}',
      '.dc-big{font-family:"Fredoka",sans-serif;font-size:56px;line-height:1;display:flex;align-items:center;justify-content:center;gap:2px;margin:6px 0}',
      '.dc-w{color:var(--accent)}.dc-pt{color:var(--pink)}.dc-t{color:var(--blue)}.dc-h{color:var(--green)}',
      '.dc-readout{font-family:"Fredoka",sans-serif;font-size:22px;text-align:center;margin:6px 0;line-height:1.35}',
      '.dc-msg{min-height:1.6em;text-align:center;font-weight:700;margin:6px 0}',
      '.dc-step{min-width:52px;min-height:52px;font-size:26px;font-weight:700;border-radius:14px;border:2px solid var(--ink);background:var(--surface);color:var(--ink);cursor:pointer;padding:0 10px}',
      '.dc-step:disabled{opacity:.3;cursor:default}',
      '.dc-ctlgrp{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 10px;border:2px solid var(--line);border-radius:14px;background:var(--surface)}',
      '.dc-ctlgrp b{font-size:15px}.dc-ctlgrp .dc-btns{display:flex;gap:8px}',
      '.dc-dig{font-family:"Fredoka",sans-serif;font-size:46px;line-height:1;min-width:34px;text-align:center}',
      '.dc-tbl{border-collapse:collapse;margin:8px auto;text-align:center}',
      '.dc-tbl th{font-size:12px;color:var(--muted);padding:3px 2px;font-weight:700}',
      '.dc-tbl td{font-family:"Fredoka",sans-serif;font-size:26px;border:2px solid var(--line);width:38px;height:44px;padding:0;color:var(--ink)}',
      '.dc-tbl td.dc-pt{border:none;width:16px;color:var(--accent)}',
      '.dc-tbl td.dc-tenth,.dc-tbl th.dc-tenth{background:var(--soft-sun)}',
      '.dc-tbl td.dc-fill{color:var(--accent);background:var(--soft-red)}',
      '.dc-tbl td.dc-sign{border:none;width:24px;color:var(--muted)}',
      '.dc-tbl td.dc-off{border:none}',
      '.dc-tbl tr.dc-carry td{border:none;font-size:16px;height:22px;color:var(--accent);font-weight:700}',
      '.dc-tbl tr.dc-ans td{border-top:4px solid var(--ink)}',
      '.dc-tbl tr.dc-ans td.dc-pt,.dc-tbl tr.dc-ans td.dc-sign{border-top:4px solid var(--ink)}',
      '.dc-nl{width:100%;max-width:420px;height:auto;display:block;margin:0 auto;touch-action:manipulation}',
      '.dc-nlt{font-family:"Fredoka",sans-serif;font-size:17px;fill:var(--ink)}',
      '.dc-nls{font-family:"Fredoka",sans-serif;font-size:8.5px;fill:var(--ink)}',
      '.dc-nlf{font-family:"Fredoka",sans-serif;font-size:12px;fill:var(--ink)}',
      '.dc-range{width:100%;max-width:420px;height:44px;display:block;margin:6px auto;accent-color:var(--teal)}',
      '.dc-num{display:flex;align-items:center;justify-content:center;margin:8px 0}',
      '.dc-d{font-family:"Fredoka",sans-serif;font-size:44px;min-width:34px;text-align:center}',
      '.dc-gap{min-width:30px;min-height:50px;border:2px dashed var(--line);border-radius:10px;background:transparent;color:var(--accent);font-size:26px;cursor:pointer;padding:0}',
      '.dc-gap.sel{border:2px solid var(--accent);background:var(--soft-red)}',
      '.dc-cmpbar{height:22px;border:2px solid var(--ink);border-radius:6px;background:var(--surface);overflow:hidden;margin:4px 0}',
      '.dc-cmpbar i{display:block;height:100%;background:var(--violet)}',
      '.dc-panel{border:2px solid var(--line);border-radius:16px;background:var(--surface);padding:10px 12px;margin:10px 0}',
      '.dc-found{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0}',
      '.dc-found span{font-family:"Fredoka",sans-serif;font-size:24px;background:var(--soft-blue);border-radius:12px;padding:2px 12px}',
      '.dc-flex{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:center}'
    ].join('');
    document.head.appendChild(st);
  }

  /* ---------- number helpers (hundredths as integers) ---------- */
  function dec(h) { var ip = Math.floor(h / 100), fp = h % 100; if (!fp) return String(ip); return ip + '.' + ((fp < 10 ? '0' : '') + fp).replace(/0$/, ''); }
  function dec2(h) { var fp = h % 100; return Math.floor(h / 100) + '.' + (fp < 10 ? '0' : '') + fp; }
  function N(h) { return Number(dec(h)); }
  function eq(a, b) { return Math.abs(a - b) < 1e-9; }
  function dg(x, k) { return Math.floor(x / Math.pow(10, k)) % 10; }
  var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numWords(n) { if (n < 20) return ONES[n]; var t = Math.floor(n / 10), o = n % 10; return TENS[t] + (o ? '-' + ONES[o] : ''); }
  function pl(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  // digits '124' with the point after g digits (g may be < 0 or > length)
  function placePoint(d, g) {
    if (g <= 0) return '0.' + new Array(1 - g).join('0') + d;
    if (g >= d.length) return d + new Array(g - d.length + 1).join('0');
    return d.slice(0, g) + '.' + d.slice(g);
  }
  // integer scaled by 10^4 -> shortest decimal string
  function fmtScaled(V) { var ip = Math.floor(V / 10000), fp = String(V % 10000); while (fp.length < 4) fp = '0' + fp; fp = fp.replace(/0+$/, ''); return fp ? ip + '.' + fp : String(ip); }
  function valScaled(d, g) { return parseInt(d, 10) * Math.pow(10, 4 - (d.length - g)); }
  function ordKey(s) { var p = s.split('.'); return [parseInt(p[0], 10), p[1] ? parseInt(p[1], 10) : 0]; }

  /* ---------- drawing helpers ---------- */
  // n whole bars (10 squares each) plus k tenths of one more. o.click makes squares tappable (single bar).
  function barsSvg(n, k, o) {
    o = o || {};
    var s = o.s || 22, gap = 2, bw = 10 * s + 9 * gap, bars = n + (k > 0 || n === 0 ? 1 : 0), rowH = s + 10, W = bw + 8, H = bars * rowH + 2;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + (n ? pl(n, 'whole chocolate bar') + ' and ' : '') + pl(k, 'tenth') + ' shaded">';
    for (var b = 0; b < bars; b++) {
      var fill = b < n ? 10 : k;
      for (var i = 0; i < 10; i++) {
        svg += '<rect x="' + (4 + i * (s + gap)) + '" y="' + (4 + b * rowH) + '" width="' + s + '" height="' + s + '" rx="3" fill="' + (i < fill ? '#8B5A2B' : 'var(--surface)') + '" stroke="var(--ink)" stroke-width="2"' + (o.click ? ' data-dc-i="' + i + '" style="cursor:pointer"' : '') + '/>';
      }
    }
    return svg + '</svg>';
  }
  // 10 x 10 grid, filled column by column; full columns are tenths (blue), the rest hundredths (green)
  function gridSvg(h, o) {
    o = o || {};
    var s = o.s || 22, gap = o.s && o.s < 14 ? 1 : 2, pad = 4, W = 10 * (s + gap) + pad * 2, full = Math.floor(h / 10);
    var svg = '<svg viewBox="0 0 ' + W + ' ' + W + '" width="' + W + '" role="img" aria-label="A square cut into 100 equal pieces with ' + h + ' coloured">';
    for (var i = 0; i < 100; i++) {
      var col = Math.floor(i / 10), row = i % 10;
      svg += '<rect x="' + (pad + col * (s + gap)) + '" y="' + (pad + row * (s + gap)) + '" width="' + s + '" height="' + s + '" fill="' + (i < h ? (col < full ? 'var(--blue)' : 'var(--green)') : 'var(--surface)') + '" stroke="var(--ink)" stroke-width="' + (s < 14 ? 0.7 : 1.5) + '"' + (o.click ? ' data-dc-i="' + i + '" style="cursor:pointer"' : '') + '/>';
    }
    return svg + '</svg>';
  }
  // base-ten style blocks: ones squares, tenths rods, hundredths dots
  function blocksSvg(o, t, h) {
    var svg = '<svg viewBox="0 0 380 100" width="380" role="img" aria-label="' + pl(o, 'one') + ', ' + pl(t, 'tenth') + ' and ' + pl(h, 'hundredth') + '">', i;
    for (i = 0; i < o; i++) svg += '<rect x="' + (6 + (i % 5) * 26) + '" y="' + (4 + Math.floor(i / 5) * 26) + '" width="22" height="22" rx="3" fill="var(--soft-green)" stroke="var(--green)" stroke-width="2"/>';
    for (i = 0; i < t; i++) svg += '<rect x="' + (150 + i * 14) + '" y="4" width="10" height="50" rx="3" fill="var(--soft-blue)" stroke="var(--blue)" stroke-width="2"/>';
    for (i = 0; i < h; i++) svg += '<circle cx="' + (300 + (i % 5) * 14) + '" cy="' + (12 + Math.floor(i / 5) * 14) + '" r="5" fill="var(--soft-sun)" stroke="var(--ink)" stroke-width="1.5"/>';
    svg += '<text x="66" y="92" text-anchor="middle" font-size="14" fill="var(--muted)">ones</text><text x="210" y="92" text-anchor="middle" font-size="14" fill="var(--muted)">tenths</text><text x="332" y="92" text-anchor="middle" font-size="14" fill="var(--muted)">hundredths</text>';
    return svg + '</svg>';
  }
  // Number line from a to b (hundredths) with n equal jumps.
  // o: labels 'ends'|'wholes'|'all', arrow/cross/frog/ansmark = tick number, fifths (dots), mark = fifths marker k, hits (tappable ticks)
  function nlSvg(o) {
    var n = o.n, jump = (o.b - o.a) / n, x0 = 20, x1 = 320;
    function X(t) { return x0 + t * (x1 - x0) / n; }
    var s = '<svg class="dc-nl" viewBox="0 0 340 120" role="img" aria-label="Number line from ' + dec(o.a) + ' to ' + dec(o.b) + ' with ' + n + ' equal jumps">';
    s += '<line x1="20" y1="64" x2="320" y2="64" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>';
    var t, v, major, h;
    for (t = 0; t <= n; t++) {
      v = o.a + t * jump; major = v % 100 === 0; h = (major || t === 0 || t === n) ? 14 : 8;
      s += '<line x1="' + X(t) + '" y1="' + (64 - h) + '" x2="' + X(t) + '" y2="' + (64 + h) + '" stroke="var(--ink)" stroke-width="' + (major ? 3 : 2) + '" stroke-linecap="round"/>';
      if (o.labels === 'all' || t === 0 || t === n || (o.labels === 'wholes' && major)) s += '<text x="' + X(t) + '" y="102" text-anchor="middle" class="' + (t === 0 || t === n || major ? 'dc-nlt' : 'dc-nls') + '">' + dec(v) + '</text>';
    }
    if (o.fifths) {
      for (var k = 1; k <= 10; k++) {
        t = (20 * k - o.a) / jump; if (t !== Math.floor(t) || t < 0 || t > n) continue;
        s += '<circle cx="' + X(t) + '" cy="64" r="6" fill="var(--sun)" stroke="var(--ink)" stroke-width="2"/>';
        if (k <= 5) s += '<text x="' + X(t) + '" y="42" text-anchor="middle" class="dc-nlf">' + k + '/5</text>';
      }
    }
    if (o.mark != null) {
      t = (20 * o.mark) / jump; s += '<circle cx="' + X(t) + '" cy="64" r="9" fill="var(--sun)" stroke="var(--ink)" stroke-width="3"/><text x="' + X(t) + '" y="38" text-anchor="middle" class="dc-nlt">' + (o.mark === 0 ? '0' : o.mark + '/5') + '</text>';
    }
    if (o.arrow != null) { var ax = X(o.arrow); s += '<line x1="' + ax + '" y1="8" x2="' + ax + '" y2="36" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/><polygon points="' + (ax - 8) + ',34 ' + (ax + 8) + ',34 ' + ax + ',48" fill="var(--accent)"/>'; }
    if (o.cross != null) { var cx = X(o.cross); s += '<g stroke="var(--accent)" stroke-width="5" stroke-linecap="round"><line x1="' + (cx - 8) + '" y1="56" x2="' + (cx + 8) + '" y2="72"/><line x1="' + (cx - 8) + '" y1="72" x2="' + (cx + 8) + '" y2="56"/></g>'; }
    if (o.ansmark != null) s += '<circle cx="' + X(o.ansmark) + '" cy="64" r="10" fill="none" stroke="var(--good)" stroke-width="4"/>';
    if (o.frog != null) s += '<text x="' + X(o.frog) + '" y="50" text-anchor="middle" font-size="28">🐸</text>';
    if (o.hits) { var w = (x1 - x0) / n; for (t = 0; t <= n; t++) s += '<rect x="' + (X(t) - w / 2) + '" y="0" width="' + w + '" height="120" fill="transparent" data-dc-t="' + t + '" style="cursor:pointer"/>'; }
    return s + '</svg>';
  }

  /* ---------- column addition table ---------- */
  function addCols(A, B) {
    var S = A.h + B.h, nd = Math.max(String(S).length, 3), carry = [0], res = [];
    for (var k = 0; k < nd; k++) { var t = dg(A.h, k) + dg(B.h, k) + carry[k]; res[k] = t % 10; carry[k + 1] = Math.floor(t / 10); }
    return { S: S, nd: nd, carry: carry, res: res };
  }
  // step 0: points lined up; 1: gaps filled with 0; 2+k: column k (0 = hundredths) done
  function addTable(A, B, step) {
    var c = addCols(A, B), nd = c.nd, cols = [], k;
    for (k = nd - 1; k >= 0; k--) cols.push(k);
    function numCell(X, k) {
      if (k < 2) return k < 2 - X.dp ? (step >= 1 ? '<td class="dc-fill">0</td>' : '<td></td>') : '<td' + (k === 1 ? ' class="dc-tenth"' : '') + '>' + dg(X.h, k) + '</td>';
      return X.h >= Math.pow(10, k) || k === 2 ? '<td>' + dg(X.h, k) + '</td>' : '<td class="dc-off"></td>';
    }
    function row(X, sign) {
      var h = '<tr><td class="dc-sign">' + sign + '</td>';
      cols.forEach(function (k) { if (k === 1) h += '<td class="dc-pt">.</td>'; h += numCell(X, k); });
      return h + '</tr>';
    }
    var h = '<table class="dc-tbl" role="img" aria-label="' + dec2(A.h) + ' plus ' + dec2(B.h) + ' in columns"><tr class="dc-carry"><td></td>';
    cols.forEach(function (k) { if (k === 1) h += '<td></td>'; var cv = (k > 0 && step >= 2 + (k - 1) && c.carry[k] > 0) ? c.carry[k] : ''; h += '<td>' + cv + '</td>'; });
    h += '</tr>' + row(A, '') + row(B, '+') + '<tr class="dc-ans"><td class="dc-sign">=</td>';
    cols.forEach(function (k) {
      if (k === 1) h += '<td class="dc-pt">' + (step >= 3 ? '.' : '') + '</td>';
      var show = step >= 2 + k && (k < 3 || c.S >= Math.pow(10, k)), cls = (k === 1 ? ' class="dc-tenth"' : '');
      h += '<td' + cls + '>' + (show ? c.res[k] : '') + '</td>';
    });
    return h + '</tr></table>';
  }
  var COLNAME = ['hundredths', 'tenths', 'ones', 'tens', 'hundreds'];
  function addText(A, B, step) {
    var c = addCols(A, B);
    if (step === 0) return 'Write the numbers one under the other with the <b>decimal points in a straight line</b>.';
    if (step === 1) return 'Fill the empty spaces with <b>0</b> (the red ones). Now every column has a digit.';
    var k = step - 2, t = dg(A.h, k) + dg(B.h, k) + c.carry[k];
    var txt = COLNAME[k] + ': ' + dg(A.h, k) + ' + ' + dg(B.h, k) + (c.carry[k] ? ' + ' + c.carry[k] + ' (carried)' : '') + ' = ' + t + '. Write <b>' + (t % 10) + '</b>' + (t >= 10 && k < c.nd - 1 ? ' and carry <b>1</b> to the next column.' : '.');
    if (k === 1) txt += ' Now the point goes <b>straight down</b>.';
    return txt;
  }

  /* ---------- explorers (learn-step mounts) ---------- */
  function fenceMount(host) {
    var w = 2, t = 5;
    host.innerHTML = '<div class="dc-big" aria-live="polite"></div><div class="dc-row"><div class="dc-ctlgrp"><b>Whole bars</b><div class="dc-btns"><button type="button" class="dc-step" data-k="w-" aria-label="One fewer whole bar">−</button><button type="button" class="dc-step" data-k="w+" aria-label="One more whole bar">+</button></div></div><div class="dc-ctlgrp"><b>Tenths</b><div class="dc-btns"><button type="button" class="dc-step" data-k="t-" aria-label="One fewer tenth">−</button><button type="button" class="dc-step" data-k="t+" aria-label="One more tenth">+</button></div></div></div><div class="visual dc-bv"></div><p class="dc-readout"></p>';
    var big = host.querySelector('.dc-big'), bv = host.querySelector('.dc-bv'), ro = host.querySelector('.dc-readout');
    function draw() {
      big.innerHTML = '<span class="dc-w">' + w + '</span><span class="dc-pt">.</span><span class="dc-t">' + t + '</span>';
      bv.innerHTML = barsSvg(w, t);
      ro.innerHTML = '<span class="dc-w"><b>' + pl(w, 'whole bar') + '</b></span> and <span class="dc-t"><b>' + pl(t, 'tenth') + '</b></span> of another bar';
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.getAttribute('data-k');
      if (k === 'w-' && w > 0) w--; if (k === 'w+' && w < 4) w++; if (k === 't-' && t > 0) t--; if (k === 't+' && t < 9) t++; draw();
    });
    draw();
  }
  function barClickMount(host) {
    var k = 3;
    host.innerHTML = '<div class="visual dc-bv"></div><div class="dc-big"></div><p class="dc-readout"></p><p class="muted" style="text-align:center">The <b>first place</b> after the point is the <b>tenths</b> place.</p>';
    var bv = host.querySelector('.dc-bv'), big = host.querySelector('.dc-big'), ro = host.querySelector('.dc-readout');
    function draw() {
      bv.innerHTML = barsSvg(0, k, { click: true });
      big.innerHTML = '<span class="dc-w">0</span><span class="dc-pt">.</span><span class="dc-t">' + k + '</span><span style="margin:0 10px">=</span><span style="font-size:36px">' + k + '/10</span>';
      ro.textContent = k === 0 ? 'Tap a square to colour it.' : numWords(k) + ' ' + (k === 1 ? 'tenth' : 'tenths');
    }
    host.addEventListener('click', function (e) { var r = e.target.closest('[data-dc-i]'); if (!r) return; var i = +r.getAttribute('data-dc-i'); k = (i + 1 === k) ? i : i + 1; NA.sound.good(); draw(); });
    draw();
  }
  function tenthCounterMount(host) {
    var T = 7;
    host.innerHTML = '<div class="visual dc-bv"></div><div class="dc-big"></div><p class="dc-readout" aria-live="polite"></p><div class="dc-row"><button type="button" class="dc-step" data-k="-1" aria-label="Take one tenth away">− 1 tenth</button><button type="button" class="dc-step" data-k="1" aria-label="Add one tenth">+ 1 tenth</button></div>';
    var bv = host.querySelector('.dc-bv'), big = host.querySelector('.dc-big'), ro = host.querySelector('.dc-readout');
    function draw(msg) {
      var w = Math.floor(T / 10), t = T % 10;
      bv.innerHTML = barsSvg(w, t);
      big.innerHTML = '<span class="dc-w">' + w + '</span><span class="dc-pt">.</span><span class="dc-t">' + t + '</span>';
      ro.innerHTML = msg || (pl(T, 'tenth') + ' altogether');
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var d = +b.getAttribute('data-k'), nt = T + d; if (nt < 0 || nt > 39) return; T = nt;
      var msg = null; if (d === 1 && T % 10 === 0) msg = '🎉 <b>10 tenths</b> make <b>1 whole bar</b>!'; if (d === -1 && T % 10 === 9) msg = 'We broke 1 whole bar back into <b>10 tenths</b>.';
      draw(msg);
    });
    draw();
  }
  function gridMount(host) {
    var h = 47;
    host.innerHTML = '<div class="dc-flex"><div class="visual dc-gv"></div><div style="text-align:center;min-width:210px"><div class="dc-big dc-dd"></div><p class="dc-readout dc-fr"></p><p class="dc-readout dc-wd" style="font-size:20px"></p><p class="muted dc-sp" style="margin:0"></p></div></div>';
    var gv = host.querySelector('.dc-gv'), dd = host.querySelector('.dc-dd'), fr = host.querySelector('.dc-fr'), wd = host.querySelector('.dc-wd'), sp = host.querySelector('.dc-sp');
    function draw() {
      gv.innerHTML = gridSvg(h, { click: true });
      var s = dec2(h);
      dd.innerHTML = h === 100 ? '<span class="dc-w">1</span>' : '<span class="dc-w">0</span><span class="dc-pt">.</span><span class="dc-t">' + s.charAt(2) + '</span><span class="dc-h">' + s.charAt(3) + '</span>';
      fr.textContent = h + '/100';
      wd.textContent = h === 0 ? 'Tap a square to colour up to it.' : h === 100 ? 'one whole: 100 hundredths' : numWords(h) + ' hundredths';
      sp.innerHTML = h === 0 || h === 100 ? '' : '<b style="color:var(--blue)">' + pl(Math.floor(h / 10), 'tenth') + '</b> (full columns) and <b style="color:var(--green)">' + pl(h % 10, 'hundredth') + '</b>';
    }
    host.addEventListener('click', function (e) { var r = e.target.closest('[data-dc-i]'); if (!r) return; var i = +r.getAttribute('data-dc-i'); h = (i + 1 === h) ? i : i + 1; NA.sound.good(); draw(); });
    draw();
  }
  function buildMount(host) {
    var T = 125;
    host.innerHTML = '<div class="visual dc-bk"></div><div class="dc-big dc-dd"></div><div class="dc-row"><div class="dc-ctlgrp"><b class="dc-w">Ones</b><div class="dc-btns"><button type="button" class="dc-step" data-k="-100" aria-label="One fewer one">−</button><button type="button" class="dc-step" data-k="100" aria-label="One more one">+</button></div></div><div class="dc-ctlgrp"><b class="dc-t">Tenths</b><div class="dc-btns"><button type="button" class="dc-step" data-k="-10" aria-label="One fewer tenth">−</button><button type="button" class="dc-step" data-k="10" aria-label="One more tenth">+</button></div></div><div class="dc-ctlgrp"><b class="dc-h">Hundredths</b><div class="dc-btns"><button type="button" class="dc-step" data-k="-1" aria-label="One fewer hundredth">−</button><button type="button" class="dc-step" data-k="1" aria-label="One more hundredth">+</button></div></div></div><p class="dc-msg" aria-live="polite"></p><p class="dc-readout dc-coin"></p>';
    var bk = host.querySelector('.dc-bk'), dd = host.querySelector('.dc-dd'), msg = host.querySelector('.dc-msg'), coin = host.querySelector('.dc-coin');
    function draw(m) {
      var o = dg(T, 2), t = dg(T, 1), h = dg(T, 0);
      bk.innerHTML = blocksSvg(o, t, h);
      dd.innerHTML = '<span class="dc-w">' + o + '</span><span class="dc-pt">.</span><span class="dc-t">' + t + '</span><span class="dc-h">' + h + '</span>';
      msg.innerHTML = m || '';
      coin.innerHTML = '💷 £' + dec2(T) + ' = ' + pl(o, '£1 coin') + ', ' + pl(t, '10p coin') + ', ' + pl(h, '1p coin');
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var d = +b.getAttribute('data-k'), nt = T + d; if (nt < 0 || nt > 999) return;
      var oldT = dg(T, 1), oldH = dg(T, 0), m = ''; T = nt;
      if (d === 1 && dg(T, 0) === 0) m = '🎉 <b>10 hundredths</b> joined to make <b>1 tenth</b>! (Ten 1p coins make a 10p coin.)';
      else if (d === 10 && dg(T, 1) === 0) m = '🎉 <b>10 tenths</b> joined to make <b>1 whole</b>!';
      else if (d === -1 && oldH === 0) m = '<b>1 tenth</b> broke into <b>10 hundredths</b>.';
      else if (d === -10 && oldT === 0) m = '<b>1 whole</b> broke into <b>10 tenths</b>.';
      draw(m);
    });
    draw();
  }
  function frogMount(host) {
    var t = 7;
    host.innerHTML = '<div class="dc-nlh"></div><input type="range" class="dc-range" min="0" max="20" value="7" aria-label="Move the frog along the line"><div class="dc-row"><button type="button" class="pillbtn" data-k="-1" aria-label="Frog jumps back one tenth">◀ 1 tenth</button><button type="button" class="pillbtn" data-k="1" aria-label="Frog jumps on one tenth">1 tenth ▶</button></div><p class="dc-readout" aria-live="polite"></p>';
    var nh = host.querySelector('.dc-nlh'), rg = host.querySelector('input'), ro = host.querySelector('.dc-readout');
    function draw() {
      nh.innerHTML = nlSvg({ a: 0, b: 200, n: 20, labels: 'wholes', frog: t }); rg.value = t;
      ro.innerHTML = t === 0 ? '0' : t < 10 ? pl(t, 'tenth') + ' = <b>' + dec(t * 10) + '</b>' : t === 10 ? '10 tenths = <b>1</b> whole' : t === 20 ? '2 wholes = <b>2</b>' : '1 whole and ' + pl(t - 10, 'tenth') + ' = <b>' + dec(t * 10) + '</b>';
    }
    rg.addEventListener('input', function () { t = +rg.value; draw(); });
    host.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (!b) return; t = Math.max(0, Math.min(20, t + +b.getAttribute('data-k'))); draw(); });
    draw();
  }
  function fifthsMount(host) {
    var k = 1;
    host.innerHTML = '<div class="dc-nlh"></div><div class="dc-row"><button type="button" class="pillbtn" data-k="-1">◀ one fifth</button><button type="button" class="pillbtn" data-k="1">one fifth ▶</button></div><p class="dc-readout" aria-live="polite"></p>';
    var nh = host.querySelector('.dc-nlh'), ro = host.querySelector('.dc-readout');
    function draw() {
      nh.innerHTML = nlSvg({ a: 0, b: 200, n: 20, labels: 'wholes', fifths: true, mark: k });
      ro.innerHTML = k === 0 ? '0 fifths = 0' : k + '/5 = <b>' + (2 * k) + '</b> tenths = <b>' + dec(20 * k) + '</b>';
    }
    host.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (!b) return; k = Math.max(0, Math.min(10, k + +b.getAttribute('data-k'))); draw(); });
    draw();
  }
  function endsLineMount(host) {
    var pos = null, all = false;
    function draw() {
      host.innerHTML = nlSvg({ a: 0, b: 200, n: 20, labels: all ? 'all' : 'ends', cross: pos, hits: true }) + '<p class="dc-readout" aria-live="polite">' + (pos == null ? 'Tap anywhere on the line.' : 'The cross is <b>' + pl(pos, 'jump') + '</b> from 0. Each jump is 0.1, so it is at <b>' + dec(pos * 10) + '</b>.') + '</p><div class="dc-row"><button type="button" class="pillbtn" data-tog="1">' + (all ? 'Hide' : 'Show') + ' the hidden numbers</button></div>';
    }
    host.addEventListener('click', function (e) {
      var t = e.target.closest('[data-dc-t]'); if (t) { pos = +t.getAttribute('data-dc-t'); NA.sound.good(); draw(); return; }
      if (e.target.closest('[data-tog]')) { all = !all; draw(); }
    });
    draw();
  }
  function cmpMount(host) {
    var pairs = [['0.5', '0.25'], ['0.3', '0.27'], ['0.09', '0.1'], ['0.8', '0.75']], cur = 0;
    function hv(s) { var p = s.split('.'), f = p[1] || ''; return { h: parseInt(p[0], 10) * 100 + parseInt((f + '00').slice(0, 2), 10), dp: f.length, s: s }; }
    function draw() {
      var a = hv(pairs[cur][0]), b = hv(pairs[cur][1]), big = a.h > b.h ? a : b, small = a.h > b.h ? b : a;
      var h = '<div class="dc-row">' + pairs.map(function (p, i) { return '<button type="button" class="pillbtn' + (i === cur ? ' quiet' : '') + '" data-p="' + i + '">' + p[0] + ' or ' + p[1] + '</button>'; }).join('') + '</div>';
      h += '<table class="dc-tbl"><tr><th></th><th>ones</th><th></th><th class="dc-tenth">tenths</th><th>hundredths</th></tr>';
      [a, b].forEach(function (x) { h += '<tr><td class="dc-sign" style="width:60px;font-size:18px">' + x.s + '</td><td>' + dg(x.h, 2) + '</td><td class="dc-pt">.</td><td class="dc-tenth">' + dg(x.h, 1) + '</td><td' + (x.dp < 2 ? ' class="dc-fill"' : '') + '>' + dg(x.h, 0) + '</td></tr>'; });
      h += '</table><p class="muted" style="text-align:center;margin:0">Red zero: we filled the empty place with 0.</p>';
      [a, b].forEach(function (x) { h += '<div style="font-size:15px;font-weight:700">' + dec2(x.h) + '</div><div class="dc-cmpbar"><i style="width:' + Math.min(100, x.h) + '%"></i></div>'; });
      h += '<p class="dc-readout"><b>' + dec2(big.h) + '</b> is bigger than <b>' + dec2(small.h) + '</b>: ' + big.h + ' hundredths is more than ' + small.h + ' hundredths.</p>';
      host.innerHTML = h;
    }
    host.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b) return; cur = +b.getAttribute('data-p'); draw(); });
    draw();
  }
  // place value table with a movable point
  function moverMount(host, start) {
    var presets = ['124', '673', '85'], d = start || '124', g = d.length, msg = 'Press a button to move the point.', LAB = ['1000', '100', '10', '1', '1/10', '1/100', '1/1000'];
    function draw() {
      var hi = g - 1, lo = g - d.length, top = Math.max(hi, 0), bot = Math.min(lo, 0);
      var h = '<div class="dc-row">' + presets.map(function (p) { return '<button type="button" class="pillbtn' + (p === d ? ' quiet' : '') + '" data-p="' + p + '">digits ' + p + '</button>'; }).join('') + '</div>';
      h += '<div class="dc-big">' + placePoint(d, g) + '</div><table class="dc-tbl"><tr>';
      for (var e = 3; e >= -3; e--) { if (e === -1) h += '<th></th>'; h += '<th' + (e === -1 ? ' class="dc-tenth"' : '') + '>' + LAB[3 - e] + '</th>'; }
      h += '</tr><tr>';
      for (e = 3; e >= -3; e--) {
        if (e === -1) h += '<td class="dc-pt">.</td>';
        var on = e <= top && e >= bot, ch = '';
        if (on) ch = (e <= hi && e >= lo) ? d.charAt(g - 1 - e) : '0';
        h += '<td' + (e === -1 ? ' class="dc-tenth"' : '') + '>' + ch + '</td>';
      }
      h += '</tr></table><div class="dc-row"><button type="button" class="pillbtn" data-m="-1"' + (g <= d.length - 3 ? ' disabled' : '') + '>◀ Move point left</button><button type="button" class="pillbtn" data-m="1"' + (g >= d.length + 1 ? ' disabled' : '') + '>Move point right ▶</button></div><p class="dc-readout" aria-live="polite">' + msg + '</p>';
      host.innerHTML = h;
    }
    host.addEventListener('click', function (e) {
      var p = e.target.closest('[data-p]'); if (p) { d = p.getAttribute('data-p'); g = d.length; msg = 'Press a button to move the point.'; draw(); return; }
      var m = e.target.closest('[data-m]'); if (!m) return; var dir = +m.getAttribute('data-m'), before = placePoint(d, g);
      g += dir; msg = dir < 0 ? 'Point moved left: the number is <b>10 times smaller</b>.<br>' + before + ' ÷ 10 = ' + placePoint(d, g) : 'Point moved right: the number is <b>10 times bigger</b>.<br>' + before + ' × 10 = ' + placePoint(d, g);
      draw();
    });
    draw();
  }
  function colAddMount(host) {
    var presets = [[{ h: 580, dp: 1 }, { h: 265, dp: 2 }], [{ h: 470, dp: 1 }, { h: 385, dp: 2 }], [{ h: 1235, dp: 2 }, { h: 690, dp: 1 }], [{ h: 60, dp: 1 }, { h: 75, dp: 2 }]], cur = 0, step = 0;
    function draw() {
      var A = presets[cur][0], B = presets[cur][1], last = 2 + addCols(A, B).nd - 1;
      var h = '<div class="dc-row">' + presets.map(function (p, i) { return '<button type="button" class="pillbtn' + (i === cur ? ' quiet' : '') + '" data-p="' + i + '">' + dec(p[0].h) + ' + ' + dec(p[1].h) + '</button>'; }).join('') + '</div>';
      h += addTable(A, B, step) + '<p class="dc-readout" aria-live="polite" style="font-size:19px">' + addText(A, B, step) + (step === last ? '<br>🎉 <b>' + dec(A.h) + ' + ' + dec(B.h) + ' = ' + dec(A.h + B.h) + '</b>' : '') + '</p>';
      h += '<div class="dc-row"><button type="button" class="pillbtn" data-s="-1"' + (step === 0 ? ' disabled' : '') + '>◀ Back</button><button type="button" class="pillbtn" data-s="1"' + (step >= last ? ' disabled' : '') + '>Next step ▶</button></div>';
      host.innerHTML = h;
    }
    host.addEventListener('click', function (e) {
      var p = e.target.closest('[data-p]'); if (p) { cur = +p.getAttribute('data-p'); step = 0; draw(); return; }
      var s = e.target.closest('[data-s]'); if (!s) return; step = Math.max(0, step + +s.getAttribute('data-s')); draw();
    });
    draw();
  }

  /* ---------- custom question widgets ---------- */
  // Tap a tick to put a cross on it. c: a, b, n (hundredths, jumps), target (tick), fifths (offer the fifths toggle)
  function lineMount(c) {
    return function (host, api) {
      var pos = null, locked = false, showF = false, reveal = false;
      function draw() {
        host.innerHTML = nlSvg({ a: c.a, b: c.b, n: c.n, labels: c.labels || 'ends', cross: pos, fifths: showF, ansmark: reveal ? c.target : null, hits: !locked }) +
          '<p class="dc-readout" aria-live="polite">' + (pos == null ? 'Tap the line to put your cross.' : 'Your cross is <b>' + pl(pos, 'jump') + '</b> along from the left end.') + '</p>' +
          '<div class="dc-row"><button type="button" class="pillbtn" data-m="-1" aria-label="Move the cross one jump left"' + (locked ? ' disabled' : '') + '>◀</button><button type="button" class="pillbtn" data-m="1" aria-label="Move the cross one jump right"' + (locked ? ' disabled' : '') + '>▶</button>' +
          (c.fifths ? '<button type="button" class="pillbtn" data-f="1">' + (showF ? 'Hide' : 'Show') + ' fifths</button>' : '') + '</div>';
      }
      host.addEventListener('click', function (e) {
        var t = e.target.closest('[data-dc-t]'), m = e.target.closest('[data-m]'), f = e.target.closest('[data-f]');
        if (f) { showF = !showF; draw(); return; }
        if (locked) return;
        if (t) { pos = +t.getAttribute('data-dc-t'); api.set(pos); draw(); }
        else if (m) { pos = Math.max(0, Math.min(c.n, (pos == null ? 0 : pos) + +m.getAttribute('data-m'))); api.set(pos); draw(); }
      });
      draw();
      return { lock: function () { locked = true; draw(); }, showAnswer: function () { reveal = true; draw(); }, reset: function () { pos = null; draw(); } };
    };
  }
  function lineQ(c) {
    return { kind: 'custom', prompt: c.prompt, hint: c.hint, cue: c.cue, worked: c.worked, mistakes: c.mistakes || [], label: c.label, remind: c.remind,
      selfTestValue: c.target, answerText: c.answerText, check: function (v) { return v === c.target; }, mount: lineMount(c) };
  }
  // Tap a gap to put the decimal point in each digit string. o: info(pos) -> html, solution (positions shown on a wrong answer)
  function pointMount(specs, o) {
    return function (host, api) {
      var pos = specs.map(function (s) { return s.length; }), locked = false;
      function draw() {
        var h = '';
        specs.forEach(function (d, n) {
          h += '<div class="dc-num" role="group" aria-label="Number ' + d + '">' + (pos[n] === 0 ? '<span class="dc-d">0</span>' : '');
          for (var i = 0; i <= d.length; i++) {
            h += '<button type="button" class="dc-gap' + (i === pos[n] ? ' sel' : '') + '" data-dc-g="' + n + ':' + i + '" aria-label="' + (i === d.length ? 'No decimal part: point at the far right' : 'Point after ' + pl(i, 'digit')) + '">' + (i === pos[n] ? '●' : '') + '</button>';
            if (i < d.length) h += '<span class="dc-d">' + d.charAt(i) + '</span>';
          }
          h += '</div>';
        });
        host.innerHTML = h + '<p class="dc-readout" aria-live="polite">' + o.info(pos) + '</p><p class="muted" style="text-align:center;margin:0">Tap a gap to put the point there. The dot at the far right means no point.</p>';
      }
      host.addEventListener('click', function (e) {
        var g = e.target.closest('[data-dc-g]'); if (!g || locked) return; var p = g.getAttribute('data-dc-g').split(':'); pos[+p[0]] = +p[1]; api.set(pos.slice()); draw();
      });
      draw();
      return { lock: function () { locked = true; }, showAnswer: function () { if (o.solution) { pos = o.solution.slice(); draw(); } }, reset: function () { pos = specs.map(function (s) { return s.length; }); draw(); } };
    };
  }
  // Build a sentence by tapping word chips (some chips are extras)
  function wordsMount(words, need) {
    return function (host, api) {
      var picked = [], locked = false;
      function draw() {
        var h = '<div class="chips" aria-label="Your words" style="min-height:60px;border:2px dashed var(--line);border-radius:14px;padding:6px">';
        picked.forEach(function (w, n) { h += '<button type="button" class="chip placed" data-u="' + n + '" aria-label="Take away ' + esc(words[w]) + '">' + esc(words[w]) + '</button>'; });
        if (!picked.length) h += '<span class="muted">Tap the words in order</span>';
        h += '</div><div class="chips">';
        words.forEach(function (w, i) { var used = picked.indexOf(i) > -1; h += '<button type="button" class="chip' + (used ? ' gone' : '') + '" data-w="' + i + '"' + (used ? ' disabled' : '') + '>' + esc(w) + '</button>'; });
        host.innerHTML = h + '</div>';
      }
      host.addEventListener('click', function (e) {
        if (locked) return; var w = e.target.closest('[data-w]'), u = e.target.closest('[data-u]');
        if (w && picked.length < need) picked.push(+w.getAttribute('data-w')); else if (u) picked.splice(+u.getAttribute('data-u'), 1); else return;
        api.set(picked.map(function (i) { return words[i]; }), picked.length === need); draw();
      });
      draw();
      return { lock: function () { locked = true; }, reset: function () { picked = []; draw(); } };
    };
  }

  /* ---------- Lesson 1: tenths ---------- */
  function fenceQ(rng) {
    var w = rint(rng, 1, 4), t = rint(rng, 1, 9), askT = rng() < 0.5;
    return { kind: 'number', decimal: false, unit: askT ? 'tenths' : 'whole bars', prompt: 'Look at <b>' + w + '.' + t + '</b>. How many <b>' + (askT ? 'tenths are to the right' : 'whole bars are to the left') + '</b> of the fence?', visual: barsSvg(w, t), answer: askT ? t : w,
      hint: 'Left of the point = whole bars. Right of the point = tenths of one more bar.', cue: 'Which side of the point is the digit on?',
      worked: w + '.' + t + ' = <b>' + pl(w, 'whole bar') + '</b> (left of the point) and <b>' + pl(t, 'tenth') + '</b> (right of the point).',
      mistakes: [{ test: function (v) { return +v === (askT ? w : t); }, tag: 'swapped wholes and tenths', say: 'You read the other side of the fence. Wholes live on the left, tenths on the right.' }] };
  }
  function barShaded(rng) {
    var k = rint(rng, 1, 9);
    return { kind: 'number', prompt: 'The bar has 10 equal squares. What <b>decimal</b> do the brown squares show?', visual: barsSvg(0, k), answer: N(k * 10),
      hint: 'Count the brown squares out of 10. That many tenths. Pieces of one bar go to the right of the point.', cue: 'How many brown squares? Which side of the fence do pieces go?',
      worked: pl(k, 'square') + ' out of 10 = ' + k + '/10 = <b>0.' + k + '</b>',
      mistakes: [{ test: function (v) { return +v === k; }, tag: 'tenths written as wholes', say: 'That is ' + k + ' whole bars. These are pieces of one bar, so they go to the right of the point.' }, { test: function (v) { return eq(+v, k / 100); }, tag: 'tenths/hundredths swapped', say: 'That is ' + k + ' hundredths. One bar has only 10 squares, so each square is a tenth.' }] };
  }
  function barsWhole(rng) {
    var w = rint(rng, 1, 3), t = rint(rng, 1, 9);
    return { kind: 'number', prompt: 'What decimal do the bars show? A full bar is one whole.', visual: barsSvg(w, t), answer: N(w * 100 + t * 10),
      hint: 'Count the full bars first (left of the point), then the tenths in the last bar (right of the point).', cue: 'How many full bars? How many tenths in the last one?',
      worked: pl(w, 'full bar') + ' and ' + pl(t, 'tenth') + ' = <b>' + w + '.' + t + '</b>',
      mistakes: [{ test: function (v) { return eq(+v, t + w / 10); }, tag: 'swapped wholes and tenths', say: 'The whole bars go on the left of the point and the tenths on the right.' }, { test: function (v) { return +v === w * 10 + t; }, tag: 'ignored the point', say: 'That is ' + (w * 10 + t) + ' tenths with no point. Wholes go to the left of the fence.' }] };
  }
  function fracToDec(rng) {
    var w = rng() < 0.4 ? rint(rng, 1, 2) : 0, k = rint(rng, 1, 9);
    return { kind: 'number', prompt: 'Write <b>' + (w ? w + ' and ' : '') + k + '/10</b> as a decimal.', visual: barsSvg(w, k), answer: N(w * 100 + k * 10),
      hint: 'Tenths go in the first place after the point. The 10 on the bottom tells you the place; it is not written.', cue: 'How many tenths? Which place holds tenths?',
      worked: k + '/10 is ' + pl(k, 'tenth') + ', so it goes in the tenths place: <b>' + w + '.' + k + '</b>',
      mistakes: [{ test: function (v) { return eq(+v, k + 0.1); }, tag: 'fraction digits copied', say: 'The 10 on the bottom is not written after the point. It just tells you the place is tenths.' }, { test: function (v) { return eq(+v, w + k / 100); }, tag: 'tenths/hundredths swapped', say: 'That is ' + k + ' hundredths. Tenths are the first place after the point.' }] };
  }
  function spotTenth(rng) {
    var who = pick(rng, NAMES), k = rint(rng, 1, 9);
    return { kind: 'spot', prompt: who + ' wrote <b>' + k + '/10</b> as a decimal. Tap the step where it goes wrong.', visual: barsSvg(0, k), lines: [k + '/10 means ' + pl(k, 'tenth') + '.', 'Tenths go in the first place after the point.', 'So ' + who + ' writes ' + k + '/10 as ' + k + '.10.'], answer: 2,
      hint: 'Is the 10 from the bottom of the fraction written in the decimal?', cue: 'How many digits do we need after the point for tenths?', answerText: 'step 3', tag: 'fraction digits copied',
      worked: 'The bottom number 10 only tells us the place. ' + k + '/10 = <b>0.' + k + '</b>' };
  }

  /* ---------- Lesson 2: hundredths ---------- */
  function gridShaded(rng) {
    var h = rng() < 0.15 ? rint(rng, 1, 9) : rint(rng, 11, 98); if (h > 10 && h % 10 === 0) h++;
    return { kind: 'number', prompt: 'The big square is cut into 100 equal pieces. What <b>decimal</b> do the coloured pieces show?', visual: gridSvg(h), answer: N(h),
      hint: 'Each full column is 1 tenth. Count the full columns, then the pieces left over (hundredths).', cue: 'How many full columns? How many pieces left over?',
      worked: (h >= 10 ? pl(Math.floor(h / 10), 'full column') + ' = ' + pl(Math.floor(h / 10), 'tenth') + ', and ' : '') + pl(h % 10, 'piece') + ' left over = ' + pl(h % 10, 'hundredth') + '. Together ' + h + '/100 = <b>' + dec2(h) + '</b>',
      mistakes: [{ test: function (v) { return eq(+v, h / 10); }, tag: 'hundredths read as tenths', say: 'That is ' + dec(h * 10) + ' of one tenth-sized bar. This square has 100 pieces, so the pieces are hundredths: two places after the point.' }, { test: function (v) { return h > 9 && eq(+v, ((h % 10) * 10 + Math.floor(h / 10)) / 100); }, tag: 'tenths/hundredths swapped', say: 'Your digits are the wrong way round: full columns (tenths) come first, then the odd pieces.' }, { test: function (v) { return +v === h; }, tag: 'ignored the point', say: 'These are ' + h + ' pieces of ONE whole square, so the number is less than 1.' }] };
  }
  function buildT(rng) {
    var o = rng() < 0.3 ? rint(rng, 1, 4) : 0, t = rint(rng, 1, 9), h = rint(rng, 1, 9), flip = rng() < 0.4;
    var parts = [o ? '<b>' + pl(o, 'one') + '</b>' : null, flip ? '<b>' + pl(h, 'hundredth') + '</b>' : '<b>' + pl(t, 'tenth') + '</b>', flip ? '<b>' + pl(t, 'tenth') + '</b>' : '<b>' + pl(h, 'hundredth') + '</b>'].filter(Boolean);
    return { kind: 'number', prompt: parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] + '. Write it as a decimal.', visual: blocksSvg(o, t, h), answer: N(o * 100 + t * 10 + h),
      hint: 'Ones go left of the point. Then the tenths place, then the hundredths place, in that order.', cue: 'Which place comes first after the point?',
      worked: (o ? o + ' one, ' : '') + t + ' tenths, ' + h + ' hundredths: <b>' + o + '.' + t + h + '</b>',
      mistakes: [{ test: function (v) { return eq(+v, o + h / 10 + t / 100); }, tag: 'tenths/hundredths swapped', say: 'The tenths come first after the point, then the hundredths, whatever order the words are in.' }] };
  }
  function hundredthsAlone(rng) {
    var h = rint(rng, 1, 9);
    return { kind: 'number', prompt: 'Write <b>' + pl(h, 'hundredth') + '</b> as a decimal.', visual: gridSvg(h, { s: 14 }), answer: N(h),
      hint: 'Hundredths are the second place after the point. What goes in the tenths place when there are no tenths?', cue: 'The tenths place needs a digit too.',
      worked: 'No tenths, so a <b>0</b> holds the tenths place. Then ' + h + ' hundredths: <b>0.0' + h + '</b>',
      mistakes: [{ test: function (v) { return eq(+v, h / 10); }, tag: 'tenths/hundredths swapped', say: '0.' + h + ' is ' + pl(h, 'tenth') + ' (that is ' + h * 10 + ' hundredths). Put a 0 in the tenths place first.' }, { test: function (v) { return +v === h; }, tag: 'ignored the point', say: 'Hundredths are tiny pieces of one whole, so there is a point and a zero first.' }] };
  }
  function spotHund(rng) {
    var who = pick(rng, NAMES), h = rint(rng, 1, 9);
    return { kind: 'spot', prompt: who + ' writes <b>' + pl(h, 'hundredth') + '</b> as a decimal. Tap the step where it goes wrong.', lines: [h + ' hundredths means ' + h + ' of the 100 tiny pieces.', who + ' writes the ' + h + ' straight after the point: 0.' + h + '.', 'So ' + h + ' hundredths = 0.' + h + '.'], answer: 1,
      hint: 'Which place is straight after the point? Is it hundredths?', cue: 'Straight after the point is the tenths place.', answerText: 'step 2', tag: 'tenths/hundredths swapped',
      worked: 'The first place after the point is tenths, so ' + who + ' needs a 0 there first. ' + h + ' hundredths = <b>0.0' + h + '</b>' };
  }
  function tenthsToHund(rng) {
    var two = rng() < 0.4, t = rint(rng, 1, 9), h = rint(rng, 1, 9);
    var val = two ? t * 10 + h : t * 10;
    return { kind: 'number', decimal: false, unit: 'hundredths', prompt: 'How many <b>hundredths</b> are in <b>' + dec(val) + '</b>?', visual: gridSvg(val), answer: val,
      hint: 'One full column is 1 tenth, and it is made of 10 hundredths.', cue: 'How many hundredths in one tenth?',
      worked: two ? t + ' tenths = ' + t * 10 + ' hundredths, plus ' + h + ' = <b>' + val + ' hundredths</b>' : '0.' + t + ' = ' + t + ' tenths = ' + t + ' × 10 = <b>' + val + ' hundredths</b>. (0.' + t + ' = 0.' + t + '0)',
      mistakes: [{ test: function (v) { return +v === t; }, tag: 'tenths as hundredths', say: 'That counts the tenths. Each tenth is made of 10 hundredths.' }, { test: function (v) { return two && +v === t + h; }, tag: 'added the digits', say: 'Do not add the digits. 0.' + t + h + ' is ' + t + ' tenths (' + t * 10 + ' hundredths) and ' + h + ' hundredths.' }] };
  }
  function moneyQ(rng) {
    var p = rint(rng, 3, 98); if (p % 10 === 0 && rng() < 0.7) p++;
    if (rng() < 0.5) return { kind: 'number', decimal: false, unit: 'p', prompt: '<b>£' + dec2(p) + '</b> is how many pence? (100p = £1)', answer: p,
      hint: 'The first place after the point is tenths of a pound (10p coins). The second is pennies.', cue: '£1 is 100p. Look at both places after the point.', worked: '£' + dec2(p) + ' = ' + pl(dg(p, 1), '10p coin') + ' and ' + pl(dg(p, 0), '1p coin') + ' = <b>' + p + 'p</b>',
      mistakes: [{ test: function (v) { return +v === p * 10 && p < 10; }, tag: 'hundredths read as tenths', say: '£0.0' + p + ' has 0 tenths and ' + p + ' hundredths: ' + p + 'p, not ' + p * 10 + 'p.' }, { test: function (v) { return +v === Math.floor(p / 10) && p >= 10; }, tag: 'tenths/hundredths swapped', say: 'You counted only the 10p coins. Count the pennies too.' }] };
    return { kind: 'number', prompt: 'Write <b>' + p + 'p</b> in pounds. Type just the number, like 1.25.', answer: N(p),
      hint: '100p = £1, so pence are hundredths of a pound. Two places after the point.', cue: 'Pence are hundredths. How many places after the point?', worked: p + 'p = ' + p + ' hundredths of a pound = <b>£' + dec2(p) + '</b>',
      mistakes: [{ test: function (v) { return eq(+v, p / 10); }, tag: 'tenths/hundredths swapped', say: p + 'p is ' + p + ' hundredths of a pound, so it needs two places after the point' + (p < 10 ? ' (with a 0 in the tenths place).' : '.') }, { test: function (v) { return +v === p; }, tag: 'ignored the point', say: 'That is ' + p + ' pounds! ' + p + 'p is less than £1.' }] };
  }

  /* ---------- Lesson 3: number line ---------- */
  var NLCFG = [{ a: 0, b: 100, n: 10 }, { a: 100, b: 200, n: 10 }, { a: 0, b: 200, n: 20 }, { a: 200, b: 300, n: 10 }, { a: 0, b: 50, n: 5 }, { a: 300, b: 400, n: 10 }, { a: 0, b: 100, n: 20 }];
  function readArrowFrom(list) {
    return function (rng) {
      var c = pick(rng, list), j = (c.b - c.a) / c.n, p = rint(rng, 1, c.n - 1), v = c.a + p * j;
      return { kind: 'number', prompt: 'What number is the arrow pointing to?', visual: nlSvg({ a: c.a, b: c.b, n: c.n, labels: 'ends', arrow: p }), answer: N(v),
        hint: 'First work out what one jump is worth: (end − start) ÷ number of jumps. Then count the jumps from the start.', cue: 'What is one jump worth?',
        worked: 'The line goes from ' + dec(c.a) + ' to ' + dec(c.b) + ' in ' + c.n + ' jumps. One jump = ' + dec(c.b - c.a) + ' ÷ ' + c.n + ' = ' + dec(j) + '. The arrow is ' + p + ' jumps along: ' + (c.a ? dec(c.a) + ' + ' : '') + p + ' × ' + dec(j) + ' = <b>' + dec(v) + '</b>',
        mistakes: [{ test: function (v2) { return +v2 === p; }, tag: 'counted jumps, not value', say: 'That is how many jumps. Each jump is worth ' + dec(j) + ', not 1.' }, { test: function (v2) { return c.a > 0 && eq(+v2, p * j / 100); }, tag: 'forgot the start number', say: 'The line does not start at 0. Add the jumps to the number it starts at (' + dec(c.a) + ').' }] };
    };
  }
  var readArrow = readArrowFrom(NLCFG), readArrowEasy = readArrowFrom(NLCFG.slice(0, 4));
  function spotLine(rng) {
    var c = pick(rng, NLCFG.slice(0, 4)), who = pick(rng, NAMES), j = (c.b - c.a) / c.n, p = rint(rng, 2, c.n - 1);
    return { kind: 'spot', prompt: who + ' reads the arrow. Tap the step where it goes wrong.', visual: nlSvg({ a: c.a, b: c.b, n: c.n, labels: 'ends', arrow: p }), lines: ['The line goes from ' + dec(c.a) + ' to ' + dec(c.b) + ' and has ' + c.n + ' jumps.', 'So each jump is ' + dec(c.b - c.a) + ' ÷ ' + c.n + ' = ' + dec(j) + '.', 'The arrow is ' + p + ' jumps along, so it points to ' + p + '.'], answer: 2,
      hint: 'Each jump is worth ' + dec(j) + '. Is the arrow at the number of jumps, or at what the jumps add up to?', cue: 'What are the jumps worth?', answerText: 'step 3', tag: 'counted jumps, not value',
      worked: p + ' jumps × ' + dec(j) + (c.a ? ' + ' + dec(c.a) : '') + ' = <b>' + dec(c.a + p * j) + '</b>' };
  }
  function placeTenth(rng) {
    if (rng() < 0.65) {
      var k = rint(rng, 1, 9);
      return lineQ({ a: 0, b: 100, n: 10, target: k, prompt: 'Put a cross on <b>0.' + k + '</b>. The line has 10 jumps from 0 to 1.', hint: 'Each jump is one tenth. 0.' + k + ' is how many tenths?', cue: 'How many tenths is 0.' + k + '?',
        worked: '0.' + k + ' = ' + pl(k, 'tenth') + ', so count <b>' + k + '</b> jumps from 0.', answerText: 'the cross at 0.' + k, mistakes: [{ test: function (v) { return v === 10 - k; }, tag: 'counted from the wrong end', say: 'Count the jumps from 0 on the left.' }] });
    }
    var t = rint(rng, 11, 19), x = t - 10;
    return lineQ({ a: 0, b: 200, n: 20, target: t, prompt: 'Put a cross on <b>1.' + x + '</b>. The line goes from 0 to 2 in 20 jumps.', hint: 'Each jump is one tenth. The middle mark is 1. How many more tenths after 1?', cue: 'Where is 1 on this line?',
      worked: '1.' + x + ' is 1 whole and ' + pl(x, 'tenth') + '. The middle mark is 1, then <b>' + x + '</b> more jumps.', answerText: 'the cross at 1.' + x, mistakes: [{ test: function (v) { return v === x; }, tag: 'ignored the whole number', say: 'That is 0.' + x + '. Start from the middle mark, which is 1.' }] });
  }
  function placeFifth(rng) {
    var k = rint(rng, 1, 4);
    return lineQ({ a: 0, b: 200, n: 20, target: 2 * k, fifths: true, prompt: 'Put a cross on <b>' + k + '/5</b>. The line goes from 0 to 2 in 20 jumps.', hint: 'One fifth is 2 tenths wide. Press "Show fifths" to see the fifths.', cue: 'How many jumps is one fifth?',
      worked: '1/5 = 2/10, so ' + k + '/5 = ' + 2 * k + '/10. Count <b>' + 2 * k + '</b> jumps from 0 (that is 0.' + 2 * k + ').', answerText: 'the cross at ' + k + '/5 (' + dec(20 * k) + ')',
      mistakes: [{ test: function (v) { return v === k; }, tag: 'fifths as tenths', say: 'That is ' + pl(k, 'tenth') + '. A fifth is wider: it is 2 tenths.' }] });
  }
  function fifthDec(rng) {
    var k = rint(rng, 1, 4);
    return { kind: 'number', prompt: 'Write <b>' + k + '/5</b> as a decimal.', answer: N(20 * k),
      hint: 'A fifth is the same as 2 tenths (1/5 = 2/10). How many tenths is ' + k + ' fifths?', cue: '1/5 = 2/10. Double the top.',
      worked: k + '/5 = ' + 2 * k + '/10 = <b>0.' + 2 * k + '</b>',
      mistakes: [{ test: function (v) { return eq(+v, k / 10); }, tag: 'fifths as tenths', say: 'You wrote ' + k + ' tenths. A fifth is 2 tenths, so double it.' }] };
  }
  // saying a decimal in words: tap the words in order (some are traps)
  function wordsQuestion(whole, ds, rng) {
    var say = [numWords(whole), 'point'].concat(ds.map(function (d) { return ONES[d]; }));
    var trap = ds.length >= 2 ? (ds[0] === 0 ? numWords(ds[1] * 10) : numWords(ds[0] * 10 + ds[1])) : numWords(whole * 10 + ds[0]);
    if (say.indexOf(trap) > -1) trap = 'twenty';
    var words = shuffle(say.concat([trap, 'and']), rng), text = whole + '.' + ds.join('');
    return { kind: 'custom', prompt: 'Say <b>' + text + '</b> in words. Tap the words in order. (Some words are not needed!)', paperPrompt: 'Write ' + text + ' in words.', hint: 'Say the whole number, then "point", then each digit after the point on its own.', cue: 'After the point, say each digit by itself.',
      worked: text + ' = <b>' + say.join(' ') + '</b>. Each digit after the point is said on its own, because the places are different sizes.', answerText: say.join(' '), selfTestValue: say.slice(),
      check: function (v) { return JSON.stringify(v) === JSON.stringify(say); },
      mistakes: [{ test: function (v) { return v.indexOf(trap) > -1; }, tag: 'read digits as one number', say: 'After the point we do not say "' + trap + '". The digits are different sizes (tenths, hundredths), so say them one at a time.' }, { test: function (v) { return v.indexOf('and') > -1; }, tag: 'said "and" for the point', say: 'The point is just said "point", not "and".' }],
      mount: wordsMount(words, say.length) };
  }
  function wordsGen(rng) {
    var two = rng() < 0.7, whole = two && rng() < 0.3 ? rint(rng, 10, 19) : rint(rng, 1, 9), pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (d) { return ONES[d] !== numWords(whole); });
    var d1 = pick(rng, two ? pool : pool.filter(function (d) { return d > 0; })), d2 = pick(rng, pool.filter(function (d) { return d !== d1 && d > 0; }));
    return wordsQuestion(whole, two ? [d1, d2] : [d1], rng);
  }
  function fromWords(rng) {
    var w = rint(rng, 1, 9), d1 = rint(rng, 1, 9), d2 = rint(rng, 0, 9), two = rng() < 0.6, say = [ONES[w], 'point', ONES[d1]].concat(two ? [ONES[d2]] : []);
    return { kind: 'number', prompt: 'Type this number: <b>' + say.join(' ') + '</b>.', answer: N(w * 100 + d1 * 10 + (two ? d2 : 0)),
      hint: 'The word "point" is the fence. Write each digit after it, one after another.', cue: 'Whole number, point, then one digit per word.',
      worked: say.join(' ') + ' = <b>' + w + '.' + d1 + (two ? d2 : '') + '</b>' };
  }

  /* ---------- Lesson 4: which is bigger? ---------- */
  function orderQ(vals, o) {
    var items = vals.map(dec), sorted = vals.slice().sort(function (a, b) { return a - b; }), ans = sorted.map(dec);
    var wrong = items.slice().sort(function (a, b) { var x = ordKey(a), y = ordKey(b); return x[0] - y[0] || x[1] - y[1]; });
    return { kind: 'order', items: items, answer: ans, sep: '<', placeholder: 'Tap the smallest first', prompt: o.prompt || 'Put these in order, <b>smallest first</b>.',
      hint: o.hint || 'Line up the points and fill the gaps with 0. Then compare the ones, then the tenths, then the hundredths.', cue: 'Line up the points. Fill the gaps with zeros.',
      worked: 'Line up the points and fill with zeros: ' + sorted.map(function (v) { return '<b>' + dec2(v) + '</b>'; }).join(' &lt; ') + '. So the order is ' + ans.join(' &lt; ') + '.',
      mistakes: [{ test: function (v) { return JSON.stringify(v) === JSON.stringify(wrong) && JSON.stringify(wrong) !== JSON.stringify(ans); }, tag: 'longer-is-bigger', say: 'It looks like you compared the digits after the point as whole numbers (25 is bigger than 5). Compare the same places instead: fill the gaps with zeros.' }, { test: function (v) { return JSON.stringify(v) === JSON.stringify(ans.slice().reverse()); }, tag: 'ordered biggest first', say: 'That is biggest first. The question asks for smallest first.' }] };
  }
  function trapPair(rng) {
    var t = rint(rng, 2, 9), ab = rint(rng, Math.max(11, t + 1), 10 * t - 1); if (ab % 10 === 0) ab--;
    return [t * 10, ab];
  }
  function orderTrap(rng) { var p = trapPair(rng); return orderQ(p, { prompt: 'Which is smaller? Put these two in order, <b>smallest first</b>.' }); }
  function orderThree(rng) {
    for (var tries = 0; tries < 60; tries++) {
      var a = rint(rng, 2, 9) * 10, b = rint(rng, 11, 99), c = rint(rng, 11, 99);
      if (b % 10 === 0 || c % 10 === 0 || b === c || b === a || c === a) continue;
      var vals = [a, b, c], items = vals.map(dec), right = vals.slice().sort(function (x, y) { return x - y; }).map(dec), wrong = items.slice().sort(function (x, y) { return ordKey(x)[1] - ordKey(y)[1]; });
      if (JSON.stringify(right) === JSON.stringify(wrong)) continue;
      return orderQ(vals, {});
    }
    return orderQ([40, 38, 45], {});
  }
  function orderWholes(rng) {
    for (var tries = 0; tries < 80; tries++) {
      var vals = [], seen = {};
      while (vals.length < 4) { var v = rint(rng, 0, 4) * 100 + rint(rng, 1, 99); if (v % 10 === 0 && rng() < 0.4) v += 1; if (!seen[v]) { seen[v] = 1; vals.push(v); } }
      var items = vals.map(dec), right = vals.slice().sort(function (x, y) { return x - y; }).map(dec), wrong = items.slice().sort(function (x, y) { var a = ordKey(x), b = ordKey(y); return a[0] - b[0] || a[1] - b[1]; });
      if (JSON.stringify(right) !== JSON.stringify(wrong) && new Set(vals.map(function (x) { return Math.floor(x / 100); })).size >= 2) return orderQ(vals, { hint: 'Compare the whole numbers (ones) first. Only if they match, compare the tenths, then the hundredths.' });
    }
    return orderQ([290, 310, 245, 90], {});
  }
  function orderSame(rng) {
    var x = rint(rng, 1, 9), y = rint(rng, 1, 9); if (y === x) y = x === 9 ? 8 : x + 1;
    return orderQ([10 * x + y, 100 * x + 10 * y, 100 * y + 10 * x, 10 * y + x], { prompt: 'These numbers use the same two digits, <b>' + x + '</b> and <b>' + y + '</b>. Put them in order, <b>smallest first</b>.', hint: 'Look at the ones place first. Numbers with 0 ones are smaller than numbers with a digit in the ones place.' });
  }
  function cardsBiggest(rng) {
    var ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, 3), s = ds.slice().sort(function (a, b) { return b - a; });
    return { kind: 'cards', cards: shuffle(ds, rng), slots: [{ label: 'Tenths box', before: '0.' }, { label: 'Hundredths box' }], answer: [s[0], s[1]],
      prompt: 'Use <b>two</b> cards to make the <b>biggest</b> decimal less than 1. Each card can only be used once.', hint: 'The tenths box is worth the most. Which card should go there?', cue: 'Put your biggest card where it is worth the most.',
      worked: 'The tenths place is worth most, so the biggest card <b>' + s[0] + '</b> goes there. The next biggest, <b>' + s[1] + '</b>, goes in the hundredths box: <b>0.' + s[0] + s[1] + '</b>',
      mistakes: [{ test: function (v) { return v[0] === s[1] && v[1] === s[0]; }, tag: 'biggest card in hundredths', say: 'The biggest card is worth most in the tenths place, not the hundredths place.' }] };
  }
  function cardsSmallest(rng) {
    var ds = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, 3), s = ds.slice().sort(function (a, b) { return a - b; });
    return { kind: 'cards', cards: shuffle(ds, rng), slots: [{ label: 'Tenths box', before: '0.' }, { label: 'Hundredths box' }], answer: [s[0], s[1]],
      prompt: 'Use <b>two</b> cards to make the <b>smallest</b> decimal you can: <b>0.□□</b>. Each card can only be used once.', hint: 'The tenths box is worth the most, so put your smallest card there.', cue: 'The smallest number has the smallest digit in the biggest place.',
      worked: 'The smallest card <b>' + s[0] + '</b> goes in the tenths box and the next smallest, <b>' + s[1] + '</b>, in the hundredths box: <b>0.' + s[0] + s[1] + '</b>',
      mistakes: [{ test: function (v) { return v[0] === s[1] && v[1] === s[0]; }, tag: 'smallest card in hundredths', say: 'To make the smallest number, the smallest card goes in the place worth the most (tenths).' }] };
  }
  function cardsFrac(rng) {
    var ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, 3), s = ds.slice().sort(function (a, b) { return a - b; });
    return { kind: 'cards', cards: shuffle(ds, rng), slots: [{ label: 'Top', before: 'Top ' }, { label: 'Bottom', before: ' Bottom ' }], answer: [s[0], s[2]],
      prompt: 'Use <b>two</b> cards to make the <b>smallest fraction</b>: one card on the top, one on the bottom.', hint: 'A small fraction has few pieces (small top) that are tiny (big bottom).', cue: 'Small number on top, big number on the bottom.',
      worked: 'Smallest top <b>' + s[0] + '</b> and biggest bottom <b>' + s[2] + '</b>: <b>' + s[0] + '/' + s[2] + '</b>',
      mistakes: [{ test: function (v) { return v[0] === s[2] && v[1] === s[0]; }, tag: 'made the biggest fraction', say: 'That is the biggest fraction. For the smallest, put the smallest card on top and the biggest on the bottom.' }] };
  }
  function spotBigger(rng) {
    var who = pick(rng, NAMES);
    if (rng() < 0.7) {
      var p = trapPair(rng), t = p[0] / 10, ab = p[1];
      return { kind: 'spot', prompt: who + ' compares <b>0.' + t + '</b> and <b>0.' + ab + '</b>. Tap the step where it goes wrong.', lines: [who + ' writes 0.' + t + ' and 0.' + ab + '.', who + ' sees that ' + ab + ' is bigger than ' + t + '.', 'So ' + who + ' says 0.' + ab + ' is bigger than 0.' + t + '.'], answer: 1,
        hint: 'Are the digits after the point whole numbers? Line up the points and fill with zeros before you compare.', cue: 'Fill the gap with a 0 so both have two places.', answerText: 'step 2', tag: 'longer-is-bigger',
        worked: '0.' + t + ' = 0.' + t + '0, which is ' + t * 10 + ' hundredths. 0.' + ab + ' is ' + ab + ' hundredths. ' + t * 10 + ' &gt; ' + ab + ', so <b>0.' + t + '</b> is bigger.' };
    }
    var t2 = rint(rng, 1, 9);
    return { kind: 'spot', prompt: who + ' compares <b>0.' + t2 + '</b> and <b>0.' + t2 + '0</b>. Tap the step where it goes wrong.', lines: [who + ' looks at 0.' + t2 + ' and 0.' + t2 + '0.', who + ' sees that ' + t2 + '0 is bigger than ' + t2 + '.', 'So ' + who + ' says 0.' + t2 + '0 is bigger than 0.' + t2 + '.'], answer: 1,
      hint: 'What happens to a number when you add a 0 on the end after the point?', cue: 'Fill 0.' + t2 + ' with a zero to match.', answerText: 'step 2', tag: '0.10 vs 0.1',
      worked: '0.' + t2 + ' = ' + t2 + ' tenths = ' + t2 * 10 + ' hundredths = 0.' + t2 + '0. They are the <b>same</b> number: a zero on the end after the point changes nothing.' };
  }

  /* ---------- Lesson 5: moving the point ---------- */
  function moveGen(factors) {
    return function (rng) {
      var f = pick(rng, factors), times = rng() < 0.5, h;
      if (times) { h = rint(rng, 12, 999); if (h % 100 === 0) h++; }
      else if (f === 100) h = rint(rng, 2, 999) * 100;
      else h = rng() < 0.5 ? rint(rng, 2, 99) * 100 : rint(rng, 12, 999) * 10;
      var ans = times ? h * f : h / f, big = ans > h;
      return { kind: 'number', prompt: 'What is <b>' + dec(h) + (times ? ' × ' : ' ÷ ') + f + '</b>?', answer: N(ans),
        hint: (times ? 'Multiplying makes the number bigger, so the digits slide LEFT into bigger columns.' : 'Dividing makes the number smaller, so the digits slide RIGHT into smaller columns.') + ' How many places? ' + f + ' has ' + (f === 10 ? 'one zero: one place.' : 'two zeros: two places.'), cue: 'Which way do the digits slide? How many places?',
        worked: dec(h) + (times ? ' × ' : ' ÷ ') + f + ': move the point ' + (f === 10 ? '1 place' : '2 places') + (times ? ' right' : ' left') + ' (or slide the digits ' + (times ? 'left' : 'right') + '). <b>' + dec(ans) + '</b>',
        mistakes: [{ test: function (v) { return times && h % 100 !== 0 && eq(+v, h / 100); }, tag: 'put a zero on the end', say: 'Putting a zero on the end of a decimal does not change its size. Slide the digits into bigger columns.' }, { test: function (v) { return eq(+v, times ? h / 100 / f : h / 100 * f); }, tag: 'moved the point the wrong way', say: (big ? 'That went the wrong way: the answer should be bigger.' : 'That went the wrong way: the answer should be smaller.') }] };
    };
  }
  function movePlace(rng) {
    var ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, rng() < 0.5 ? 3 : 4), d = ds.join(''), idx = rint(rng, 0, d.length - 1), tgt = d.charAt(idx);
    return { kind: 'custom', prompt: 'Put the decimal point in <b>' + d + '</b> so the <b>' + tgt + '</b> is in the <b>tenths</b> place.', paperPrompt: 'Where does the decimal point go in ' + d + ' so that the ' + tgt + ' is in the tenths place? Write the number.', hint: 'The tenths place is the FIRST place after the point. Which digit should come straight after the point?', cue: 'The point goes just before the digit that must be in the tenths place.',
      worked: 'The tenths place is straight after the point, so the point goes just before the ' + tgt + ': <b>' + placePoint(d, idx) + '</b>', answerText: placePoint(d, idx), selfTestValue: [idx], check: function (v) { return v && v[0] === idx; },
      mistakes: [{ test: function (v) { return v && v[0] === idx + 1; }, tag: 'tenths column miscounted', say: 'That puts the ' + tgt + ' in the ones place. The tenths place is the first place AFTER the point.' }, { test: function (v) { return v && v[0] === idx - 1; }, tag: 'tenths column miscounted', say: 'That puts the ' + tgt + ' in the hundredths place. The tenths place is the first place straight after the point.' }],
      mount: pointMount([d], { solution: [idx], info: function (pos) { return '<b>' + placePoint(d, pos[0]) + '</b><br>Tenths digit: <b>' + (pos[0] < d.length ? d.charAt(pos[0]) : '0') + '</b>'; } }) };
  }
  // two numbers lose their points; make the sum's tenths digit equal target
  function sumSolutions(a, b, target) {
    var out = [];
    for (var ga = 0; ga <= a.length; ga++) for (var gb = 0; gb <= b.length; gb++) { var V = valScaled(a, ga) + valScaled(b, gb); if (Math.floor(V / 1000) % 10 === target) out.push([ga, gb]); }
    return out;
  }
  function pointSumQuestion(a, b, target, extra) {
    var sols = sumSolutions(a, b, target), sol = sols[0];
    function info(pos) { var A = valScaled(a, pos[0]), B = valScaled(b, pos[1]), S = A + B; return placePoint(a, pos[0]) + ' + ' + placePoint(b, pos[1]) + ' = <b>' + fmtScaled(S) + '</b><br>Tenths digit of the sum: <b>' + (Math.floor(S / 1000) % 10) + '</b> (we need ' + target + ')'; }
    var q = { kind: 'custom', prompt: (extra && extra.prompt) || 'The numbers <b>' + a + '</b> and <b>' + b + '</b> have lost their decimal points. Put a point in each so that the <b>sum</b> has a <b>' + target + '</b> in the tenths place.', paperPrompt: 'Put a decimal point in ' + a + ' and in ' + b + ' so that their sum has a ' + target + ' in the tenths column. Show your working.',
      hint: 'Try a place for each point, add, and look only at the tenths column of the answer. Not ' + target + '? Move one point and try again.', cue: 'Add the two numbers and check the first digit after the point.',
      worked: 'One way: <b>' + placePoint(a, sol[0]) + ' + ' + placePoint(b, sol[1]) + ' = ' + fmtScaled(valScaled(a, sol[0]) + valScaled(b, sol[1])) + '</b>. The tenths digit is ' + target + '. (Line up the points to add!)',
      answerText: placePoint(a, sol[0]) + ' + ' + placePoint(b, sol[1]), selfTestValue: sol, check: function (v) { return !!v && sols.some(function (s) { return s[0] === v[0] && s[1] === v[1]; }); },
      mistakes: [], mount: pointMount([a, b], { solution: sol, info: info }) };
    if (extra) for (var k in extra) q[k] = extra[k];
    return q;
  }
  function pointSum(rng) {
    for (var tries = 0; tries < 80; tries++) {
      var a = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, 3).join(''), b = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng).slice(0, 3).join(''), t = rint(rng, 1, 9);
      var s = sumSolutions(a, b, t); if (s.length >= 1 && s.length <= 8) return pointSumQuestion(a, b, t);
    }
    return pointSumQuestion('124', '673', 5);
  }
  function spotZero(rng) {
    var who = pick(rng, NAMES), h = rint(rng, 12, 99) * 10;
    return { kind: 'spot', prompt: who + ' works out <b>' + dec(h) + ' × 10</b>. Tap the step where it goes wrong.', lines: [who + ' knows × 10 makes each digit 10 times bigger.', 'So the digits slide one place to the left.', 'So ' + dec(h) + ' × 10 = ' + dec(h) + '0.'], answer: 2,
      hint: 'Does adding a 0 on the end after the point change the size of a decimal?', cue: 'Compare 0.5 and 0.50. Are they different?', answerText: 'step 3', tag: 'put a zero on the end',
      worked: dec(h) + '0 is just ' + dec(h) + ' again! The digits slide left past the point: ' + dec(h) + ' × 10 = <b>' + dec(h * 10) + '</b>' };
  }

  /* ---------- Lesson 6: adding decimals ---------- */
  function mkAdd(o) {
    return function (rng) {
      var A, B, tries = 0, ok = false;
      while (!ok && tries++ < 60) {
        var a1 = rint(rng, 12, 99) * 10, b2 = rint(rng, 105, 999); if (b2 % 10 === 0) continue;
        A = { h: a1, dp: 1 }; B = { h: b2, dp: 2 }; if (rng() < 0.5) { var t = A; A = B; B = t; }
        var fracSum = (A.h % 100) + (B.h % 100);
        ok = o.carry === undefined || (o.carry ? fracSum >= 100 : fracSum < 100);
      }
      var one = A.dp === 1 ? A : B, two = A.dp === 1 ? B : A, S = A.h + B.h;
      var wrongAlign = (one.h / 10 + two.h) / 100, nc = 0;
      for (var k = 0; k < 5; k++) nc += ((dg(A.h, k) + dg(B.h, k)) % 10) * Math.pow(10, k);
      return { kind: 'number', prompt: 'Work out <b>' + dec(A.h) + ' + ' + dec(B.h) + '</b>.' + (o.grid ? ' Line up the points!' : ''), visual: o.grid ? addTable(A, B, 1) : undefined, answer: N(S),
        hint: 'Write the numbers one under the other with the points in a straight line. Fill the gap with a 0. Add from the right and carry when a column makes 10 or more.', cue: 'Are the points in a straight line? Did you carry?',
        worked: addTable(A, B, 99) + '<b>' + dec2(A.h) + ' + ' + dec2(B.h) + ' = ' + dec(S) + '</b>',
        mistakes: [{ test: function (v) { return eq(+v, wrongAlign); }, tag: 'point not lined up', say: 'It looks like the last digits were lined up instead of the decimal points. Line up the points first.' }, { test: function (v) { return nc > 0 && eq(+v, nc / 100); }, tag: 'forgot to carry', say: 'Check your columns: when a column makes 10 or more, write the ones digit and carry 1 to the next column.' }] };
    };
  }
  function addMoney(rng) {
    var who = pick(rng, NAMES), items = pick(rng, [['a book', 'a pen'], ['a comic', 'a rubber'], ['a sandwich', 'an apple'], ['a T-shirt', 'a badge']]);
    var h1 = rint(rng, 150, 799); if (h1 % 10 === 0) h1++; var p = rint(rng, 11, 99), S = h1 + p;
    return { kind: 'number', prompt: who + ' buys ' + items[0] + ' for <b>£' + dec2(h1) + '</b> and ' + items[1] + ' for <b>' + p + 'p</b>. How much is that altogether, in pounds?', answer: N(S),
      hint: 'Change the pence into pounds first (100p = £1). Then line up the points and add.', cue: p + 'p is how many pounds?',
      worked: p + 'p = £' + dec2(p) + '. £' + dec2(h1) + ' + £' + dec2(p) + ' = <b>£' + dec2(S) + '</b>',
      mistakes: [{ test: function (v) { return eq(+v, h1 / 100 + p); }, tag: 'pence added as pounds', say: 'You added ' + p + ' pounds! Change ' + p + 'p into pounds first.' }, { test: function (v) { return eq(+v, (h1 + (p % 10) * 10 + Math.floor(p / 10)) / 100); }, tag: 'tenths/hundredths swapped', say: 'Check the pence: ' + p + 'p is £' + dec2(p) + '.' }] };
  }
  function spotUnlined(rng) {
    var who = pick(rng, NAMES), a1 = rint(rng, 12, 99), b2 = rint(rng, 105, 999); if (b2 % 10 === 0) b2++;
    var A = { h: a1 * 10, dp: 1 }, B = { h: b2, dp: 2 }, wrong = (a1 + b2) / 100, S = A.h + B.h;
    return { kind: 'spot', prompt: who + ' works out <b>' + dec(A.h) + ' + ' + dec(B.h) + '</b>. Tap the step where it goes wrong.', lines: [who + ' writes ' + dec(A.h) + ' under ' + dec(B.h) + ' with the <b>last digits</b> in a straight line.', 'Then ' + who + ' adds the digits: ' + a1 + ' + ' + b2 + ' = ' + (a1 + b2) + '.', 'The answer is ' + wrong + '.'], answer: 0,
      hint: 'What should be in a straight line when we add decimals?', cue: 'Which lines up: the last digits, or the decimal points?', answerText: 'step 1', tag: 'point not lined up',
      worked: 'The <b>decimal points</b> must be lined up, not the last digits. ' + dec2(A.h) + ' + ' + dec2(B.h) + ' = <b>' + dec(S) + '</b>' + addTable(A, B, 99) };
  }

  /* ---------- the world ---------- */
  NA.world({
    id: 'decimals', order: 2, title: 'Decimal Reef', icon: 'reef', emoji: '🔢', colour: 'blue', summary: 'Tenths, hundredths and the decimal point', garden: ['🐠', '🐙', '🐢', '🦀', '🐬', '🐳'],
    intro: 'A decimal is a number with a little dot in it: the <b>decimal point</b>. Dive in and see how tenths, hundredths and the point all fit together! 🐠',
    lessons: [
      { id: 'tenths', title: 'Tenths', intro: 'Cut something into 10 equal parts and each part is a <b>tenth</b>. Today you will see how tenths are written with a <b>decimal point</b>, like 0.3.', icon: '🍫', goal: 'Read and write tenths as decimals', can: 'read and write tenths as decimals', badge: { icon: '🍫', name: 'Tenths Tamer' },
        explain: 'why 3/10 is written 0.3 and not 3.10.',
        learn: [
          { title: 'The decimal point is a fence', html: '<p>A <b>decimal number</b> has a little dot in it called the <b>decimal point</b>. Think of it as a <b>fence</b> 🚧.</p><ul><li>On the <b>left</b> of the fence live the <b>whole things</b> (whole chocolate bars).</li><li>On the <b>right</b> live the <b>pieces</b> of one more bar.</li></ul><p>Press + and − to change the number.</p>' + NA.buddy('Decimals always cut things into <b>10</b> pieces, or <b>100</b>, or <b>1000</b>. Always tens! "Dec" means ten, like a <b>dec</b>ade is 10 years.'), mount: fenceMount, try: fenceQ },
          { title: 'Tenths: a bar with 10 squares', html: '<p>This chocolate bar has <b>10 equal squares</b>. Each square is <b>one tenth</b>, written <b>1/10</b>. Tap squares to colour them.</p><div class="rule">The <b>first place</b> after the point is the <b>tenths</b> place.</div>', mount: barClickMount, try: barShaded },
          { title: 'More than one whole', html: '<p>Ten tenths make <b>1 whole</b>. So <b>1.4</b> is <b>1 whole bar</b> and <b>4 tenths</b>.</p><p>Add tenths one at a time and watch what happens at 10.</p>', mount: tenthCounterMount, try: barsWhole },
          { title: 'Fractions to decimals', html: '<p>The fraction <b>3/10</b> means <b>3 tenths</b>. Put 3 in the tenths place: <b>0.3</b>.</p><div class="rule">The 10 on the bottom tells you the place is tenths. You do not write it.</div>' + NA.buddy('We say 0.3 as "zero point three": the point, then each digit.'), try: fracToDec }
        ],
        realWorld: '<p>💷 <b>10p</b> is one tenth of £1. So <b>30p</b> is 3 tenths of a pound: <b>£0.30</b>.</p><p>📏 A millimetre is one tenth of a centimetre. So 3 mm is <b>0.3 cm</b>.</p>',
        worked: { problem: '<p>Seven of the ten squares in a chocolate bar are brown. Write this as a decimal.</p>', visual: barsSvg(0, 7), steps: ['The bar has 10 equal squares, so each square is one tenth.', '7 squares are brown: 7 tenths = 7/10.', 'There are no whole bars, so the left of the fence has a 0. The 7 tenths go in the first place after the point: <b>0.7</b>.'], why: { prompt: 'Why is there a 0 on the left of the point?', options: ['Because 7 is a small number', 'There are no whole bars, only pieces of one bar', 'Zero always goes first'], answer: 1, explain: 'Yes! Left of the fence are whole bars. We have none, so 0.' } },
        practice: [barShaded, fenceQ, barsWhole, spotTenth, fracToDec, barShaded, fracToDec], check: [barShaded, barsWhole, fracToDec], need: 4 },

      { id: 'hundredths', title: 'Hundredths', intro: 'Now cut each tenth into 10 tiny pieces: those are <b>hundredths</b>. You already use them with money, because 1p is one hundredth of £1!', icon: '🔲', goal: 'Read and write hundredths, and money', can: 'read and write hundredths, like £3.45', badge: { icon: '🔲', name: 'Hundredths Hero' },
        explain: 'why 0.47 is 4 tenths and 7 hundredths, and why 6 hundredths is written 0.06.',
        learn: [
          { title: 'Cut every tenth into 10', html: '<p>Now the whole square is cut into <b>100 tiny pieces</b>. Each piece is <b>one hundredth</b> (1/100).</p><p>Tap a square to colour everything up to it. Each <b>full column</b> is 10 hundredths, which is the same as <b>1 tenth</b>.</p>' + NA.buddy('Look at <b>0.47</b>: it is <b>4</b> tenths (4 full columns) and <b>7</b> hundredths (7 extra pieces). The digits tell you exactly that!'), mount: gridMount, try: gridShaded },
          { title: 'Two places after the point', html: '<p>Each place is <b>10 times smaller</b> than the one on its left. Press + on hundredths until you pass 9!</p><p>The decimal point has the <b>tenths</b> place first, then the <b>hundredths</b> place.</p>', mount: buildMount, try: buildT },
          { title: 'A zero holds the place', html: '<p>What if there are <b>no tenths</b>? We still need the tenths place, so we put a <b>0</b> in it.</p><div class="rule"><b>6 hundredths</b> is <b>0.06</b>, not 0.6. And 0.6 means <b>6 tenths</b>.</div><div class="visual">' + gridSvg(6, { s: 12 }) + '</div>', try: hundredthsAlone },
          { title: 'Tenths are hundredths in disguise', html: '<p>One tenth is the same as <b>10 hundredths</b>. So <b>0.3</b> is the same as <b>0.30</b>: 30 hundredths.</p><div class="visual">' + gridSvg(30, { s: 14 }) + '</div><div class="rule">0.3 = 0.30. A zero on the <b>end</b> after the point does not change the number.</div>', try: tenthsToHund },
          { title: 'Money is decimals!', html: '<p>You already use decimals when you see a price. <b>£3.45</b> means:</p><p style="text-align:center;font-size:22px"><b style="color:var(--accent)">3</b> pounds, <b style="color:var(--blue)">4</b> ten-pence coins, <b style="color:var(--green)">5</b> pennies.</p><p>A pound is <b>100 pence</b>, so <b>45p</b> is <b>45 hundredths</b> of a pound. That is why pence go after the point.</p>', try: moneyQ }
        ],
        realWorld: '<p>💷 Prices are hundredths of a pound: £0.99, £4.50. 📏 A centimetre is one hundredth of a metre, so 45 cm is <b>0.45 m</b>.</p>',
        worked: { problem: '<p>47 of the 100 squares are coloured. Write this as a decimal.</p>', visual: gridSvg(47), steps: ['The square has 100 pieces, so each piece is one hundredth.', '4 full columns = 4 tenths, and 7 pieces left over = 7 hundredths.', '4 tenths and 7 hundredths = 47 hundredths = <b>0.47</b>.'], why: { prompt: 'Why do the 4 full columns go in the tenths place?', options: ['Each full column is 10 hundredths, which is 1 tenth', 'Because 4 is bigger than 7', 'Because there are 4 colours'], answer: 0, explain: 'Yes! 10 hundredths make 1 tenth, so each full column counts as a tenth.' } },
        practice: [gridShaded, buildT, hundredthsAlone, spotHund, tenthsToHund, moneyQ, gridShaded], check: [gridShaded, buildT, moneyQ], need: 4 },

      { id: 'numberline', title: 'Decimals on a number line', intro: 'Decimals live <b>between</b> the whole numbers on a number line. Today you will zoom in and find exactly where numbers like 2.4 sit.', icon: '🐸', goal: 'Find and say decimals on a number line', can: 'find decimals on a number line and say them in words', badge: { icon: '🐸', name: 'Line Leaper' },
        explain: 'how you find the number an arrow points to when only the two ends of the line are labelled.',
        learn: [
          { title: 'Tenths on a line', html: '<p>Between 0 and 1 there is a whole world of numbers! This frog 🐸 jumps along a line from 0 to 2. Each small jump is <b>one tenth</b>.</p><p>Slide the frog and read the number.</p>', mount: frogMount, try: placeTenth },
          { title: 'Fifths are 2 tenths wide', html: '<p>A <b>fifth</b> is the same as <b>2 tenths</b>, because 1/5 = 2/10.</p><table class="dc-tbl"><tr><th>fraction</th><td>1/5</td><td>2/5</td><td>3/5</td><td>4/5</td><td>5/5</td></tr><tr><th>tenths</th><td>2/10</td><td>4/10</td><td>6/10</td><td>8/10</td><td>10/10</td></tr><tr><th>decimal</th><td>0.2</td><td>0.4</td><td>0.6</td><td>0.8</td><td>1</td></tr></table><p>Move along the line one fifth at a time.</p>', mount: fifthsMount, try: placeFifth },
          { title: 'Only the ends are labelled', html: '<p>Many lines only label the two ends. Then you must <b>count the jumps</b>:</p><ol><li>This line goes from <b>0</b> to <b>2</b> and has <b>20</b> jumps.</li><li>So each jump is 2 ÷ 20 = <b>one tenth (0.1)</b>.</li><li>The <b>middle</b> mark is <b>1</b>.</li></ol><div class="rule">One jump = (end − start) ÷ number of jumps</div><p>Tap the line to put a cross. Show the hidden numbers to check.</p>', mount: endsLineMount, try: readArrowEasy },
          { title: 'Saying decimals in words', html: '<ol><li>Say the <b>whole number</b> normally.</li><li>Say <b>"point"</b> for the decimal point.</li><li>Say <b>each digit after the point on its own</b>.</li></ol><table class="dc-tbl"><tr><td style="width:auto;padding:0 10px">1.6</td><td style="width:auto;padding:0 10px;text-align:left">one point six</td></tr><tr><td style="width:auto;padding:0 10px">12.45</td><td style="width:auto;padding:0 10px;text-align:left">twelve point four five <small>(not "forty-five"!)</small></td></tr><tr><td style="width:auto;padding:0 10px">3.07</td><td style="width:auto;padding:0 10px;text-align:left">three point zero seven</td></tr></table>' + NA.buddy('Why each digit on its own? In 12.45 the 4 is 4 <b>tenths</b> and the 5 is 5 <b>hundredths</b>. They are different sizes, so they are not "forty-five" of anything. Some people say <b>"nought point five"</b> for 0.5; it is the same as "zero point five".'), try: wordsGen }
        ],
        realWorld: '<p>🌡️ A thermometer reads 36.6 degrees. 📏 A ruler is a number line with tenths (millimetres). 🏃 Race times like 12.4 seconds are read the same way.</p>',
        worked: { problem: '<p>The number line goes from 0 to 2 in 20 jumps. What number is the arrow pointing to?</p>', visual: nlSvg({ a: 0, b: 200, n: 20, labels: 'ends', arrow: 13 }), steps: ['One jump = (2 − 0) ÷ 20 = 0.1, which is one tenth.', 'The middle mark is 1 (that is 10 jumps). The arrow is 3 jumps after the middle.', '1 whole and 3 tenths = <b>1.3</b>.'], why: { prompt: 'Why is each jump 0.1 and not 1?', options: ['Because 2 whole numbers are shared into 20 jumps', 'Because the arrow is red', 'Because 13 is a big number'], answer: 0, explain: 'Yes! 2 ÷ 20 = 0.1. Always find what one jump is worth first.' } },
        practice: [readArrowEasy, placeTenth, wordsGen, fifthDec, spotLine, placeFifth, readArrow, fromWords], check: [readArrow, wordsGen, fifthDec], need: 4 },

      { id: 'bigger', title: 'Which is bigger?', intro: 'Which is bigger, 0.5 or 0.45? It is easy to get tricked! Today you will learn a sure way to compare decimals: line up the points and check place by place.', icon: '⚖️', goal: 'Compare and order decimals', can: 'compare and order decimals, even when they have different lengths', badge: { icon: '⚖️', name: 'Size Sleuth' },
        explain: 'why 0.5 is bigger than 0.25 even though 25 is bigger than 5.',
        learn: [
          { title: 'The sneaky trap', html: '<p>Lots of people think <b>0.25</b> is bigger than <b>0.5</b>, because 25 looks bigger than 5. <b>But it is not!</b> Pick a pair to see why.</p><div class="rule">Line up the decimal points, then fill the empty places with <b>0</b>. 0.5 is the same as <b>0.50</b>: 50 hundredths beats 25 hundredths.</div>', mount: cmpMount, try: orderTrap },
          { title: 'Line up and fill with zeros', html: '<p>To compare decimals of different lengths:</p><ol><li><b>Line up the points.</b></li><li><b>Fill the gaps with 0</b> so every number has the same number of places.</li><li>Compare the <b>ones</b>, then the <b>tenths</b>, then the <b>hundredths</b>.</li></ol>', try: orderThree },
          { title: 'Whole numbers come first', html: '<p>Always look at the <b>whole number part</b> first. <b>3.1</b> is bigger than <b>2.9</b>, and <b>2.45</b> is bigger than <b>0.9</b>.</p><p>Only if the whole numbers match do you look at the tenths, then the hundredths.</p>', try: orderWholes },
          { title: 'Number cards', html: '<p>Number cards make puzzles. Remember:</p><div class="rule">The <b>biggest decimal</b> less than 1 (<b>0.□□</b>): the <b>biggest card goes in the tenths box</b>, because it is worth the most. The next biggest goes in the hundredths box.</div><div class="rule">The <b>smallest fraction</b>: the <b>smallest card on top</b> and the <b>biggest card on the bottom</b>.</div><div class="rule">Each card can only be used <b>once</b>.</div>', try: cardsBiggest },
          { title: 'Same digits, different places', html: '<p><b>0.1</b> and <b>0.10</b> are the <b>same</b> number: a zero on the end after the point changes nothing. But <b>0.1</b> and <b>0.01</b> are very different!</p>' + NA.buddy('The same digits can make very different numbers. 0.14, 0.41, 1.4 and 4.1 all use a 1 and a 4. Check the ones place first, then the tenths.'), try: spotBigger }
        ],
        realWorld: '<p>🏃 Who ran fastest? 12.4 seconds or 12.04 seconds? The 12.04 runner won! 💷 £0.50 is more than £0.25, even though 25 is bigger than 5.</p>',
        worked: { problem: '<p>Which is bigger: <b>0.4</b> or <b>0.38</b>?</p>', steps: ['Line up the points: 0.4 and 0.38.', 'Fill the gap with a 0: 0.40 and 0.38.', 'Compare: 40 hundredths and 38 hundredths. 40 is more, so <b>0.4 is bigger</b>.'], why: { prompt: 'Why did we write 0.4 as 0.40?', options: ['Because zeros are lucky', 'To make the numbers the same length so we can compare the places', 'To make the number bigger'], answer: 1, explain: 'Yes! 0.4 and 0.40 are the same size, and now the places match.' } },
        practice: [orderTrap, orderThree, spotBigger, cardsBiggest, orderWholes, cardsSmallest, orderSame, cardsFrac], check: [orderThree, cardsBiggest, orderWholes, orderSame], need: 4 },

      { id: 'moving', title: 'Moving the point', intro: 'Multiplying by 10 or 100 makes the digits jump to bigger places. Today you will see the digits move and learn the quick way to multiply and divide by 10 and 100.', icon: '↔️', goal: 'Multiply and divide by 10 and 100', can: 'move the decimal point to multiply and divide by 10 and 100', badge: { icon: '↔️', name: 'Point Mover' },
        explain: 'why moving the point one place to the left makes a number 10 times smaller.',
        learn: [
          { title: 'Each place is 10 times smaller', html: '<p>The same digits can make very different numbers, depending on where the point goes. Each digit\'s <b>column</b> tells you what it is worth.</p><p>Move the point and watch the digits.</p><div class="rule">Point <b>left</b> one place: <b>10 times smaller</b> (÷ 10).<br>Point <b>right</b> one place: <b>10 times bigger</b> (× 10).</div>', mount: function (h) { moverMount(h, '124'); }, try: moveGen([10]) },
          { title: 'Two places', html: '<p>Moving the point <b>two</b> places multiplies or divides by <b>100</b>: it is two moves of 10.</p><p>124 → 12.4 → 1.24</p><p>The digits stay in the same order. They just slide into other columns.</p>', mount: function (h) { moverMount(h, '673'); }, try: moveGen([100]) },
          { title: 'Which column is it in?', html: '<p>The <b>tenths</b> column is the <b>first</b> place after the point. To put a digit in the tenths column, put the point <b>just before</b> it.</p><p>Tap a gap to place the point.</p>', try: movePlace },
          { title: 'Detective: trial and improvement', html: '<p>Two numbers have lost their points! Try a place for each point, add them, then look at the <b>tenths column</b> of the answer. Not the digit you want? Move a point and try again.</p><p>This is called <b>trial and improvement</b>. Mathematicians use it to solve lots of puzzles!</p><div class="rule">To add decimals, line up the points. (You will practise that in the next stop.)</div>', try: pointSum }
        ],
        realWorld: '<p>📏 124 mm is <b>12.4 cm</b> (÷ 10). 💷 £0.45 is <b>45p</b> (× 100). 🛣️ 2.5 km is 2500 m (× 1000).</p>',
        worked: { problem: '<p>What is <b>12.4 × 10</b>?</p>', steps: ['× 10 makes every digit 10 times bigger.', 'So each digit slides one place to the left (or the point moves one place right).', '12.4 → <b>124</b>.'], why: { prompt: 'Why can we not just put a 0 on the end?', options: ['Because a 0 on the end of 12.4 makes 12.40, which is the same number', 'Because zero is not a number', 'Because 124 is too big'], answer: 0, explain: 'Yes! 12.40 is just 12.4 again. The digits must move columns.' } },
        practice: [moveGen([10]), movePlace, spotZero, moveGen([100]), pointSum, moveGen([10, 100])], check: [moveGen([10, 100]), movePlace, moveGen([10, 100])], need: 4 },

      { id: 'adding', title: 'Adding decimals', intro: 'Adding decimals is like adding money. Today you will line up the decimal points and add in columns, just like you do with whole numbers.', icon: '➕', goal: 'Add decimals in columns', can: 'add decimals by lining up the points', badge: { icon: '➕', name: 'Column Captain' },
        explain: 'why we line up the decimal points when we add, and what to do when one number is shorter.',
        learn: [
          { title: 'Line up the points!', html: '<p>Adding decimals is just like column adding, with one <b>golden rule</b>:</p><div class="rule">Line up the <b>decimal points</b>, not the last digits.</div><p>Pick two numbers and press <b>Next step</b> to add them one column at a time.</p>', mount: colAddMount, try: spotUnlined },
          { title: 'Fill the gaps with 0', html: '<p>If one number is shorter, fill the empty places with <b>0</b>. <b>5.8</b> is the same as <b>5.80</b>.</p><p>Then add from the <b>right-hand column</b>.</p>', try: mkAdd({ carry: false, grid: true }) },
          { title: 'Carry across the point', html: '<p>If a column makes <b>10 or more</b>, write the ones digit and <b>carry the 1</b> to the next column. This works across the point too: 10 tenths make 1 whole.</p><p>The point in the answer goes <b>straight down</b>, under the others.</p>', try: mkAdd({ carry: true, grid: true }) },
          { title: 'Money and measures', html: '<p>Sums with pounds and pence are decimals too. Change <b>pence into pounds</b> first (100p = £1), then line up the points and add.</p><div class="rule">80p = £0.80</div>', try: addMoney }
        ],
        realWorld: '<p>🛒 Shopping totals, 🎀 two lengths of ribbon, 🏃 adding race times: all of these are adding decimals. Always line up the points!</p>',
        worked: { problem: '<p>Work out <b>5.8 + 2.65</b>.</p>', visual: addTable({ h: 580, dp: 1 }, { h: 265, dp: 2 }, 99), steps: ['Write them one under the other with the decimal points in a straight line.', 'Fill the empty place with 0: 5.8 becomes 5.80.', 'Hundredths: 0 + 5 = 5. Tenths: 8 + 6 = 14, so write 4 and carry 1.', 'The point goes straight down. Ones: 5 + 2 + 1 (carried) = 8.', 'So 5.8 + 2.65 = <b>8.45</b>.'], why: { prompt: 'Why do we fill the gap with a 0?', options: ['Because zero is lucky', 'To make the number bigger', 'So every column has a digit and the points stay lined up'], answer: 2, explain: 'Yes! 5.8 and 5.80 are the same size, and now the columns match.' } },
        practice: [mkAdd({ carry: false, grid: true }), spotUnlined, mkAdd({ carry: true, grid: true }), addMoney, mkAdd({}), mkAdd({ carry: true })], check: [mkAdd({}), addMoney, mkAdd({ carry: true })], need: 4 }
    ],
    worksheet: {
      title: 'Worksheet page 14', intro: 'These are the real questions from your page 14. You have practised every idea you need!',
      items: [
        function () { return lineQ({ label: 'Page 14 · Q1 (a)', remind: 'Four fifths is 8 tenths. A fifth is 2 tenths wide, so count jumps of 2.', a: 0, b: 200, n: 20, target: 8, fifths: true, prompt: 'The line goes from 0 to 2 in 20 jumps. Put a cross on <b>four fifths (4/5)</b>.', hint: 'One fifth is 2 tenths wide. Press "Show fifths" and count 4 dots from 0.',
          worked: '1/5 = 2/10, so 4/5 = 8/10 = 0.8. Count <b>8</b> jumps from 0.', answerText: 'the cross at 4/5 (0.8)', mistakes: [{ test: function (v) { return v === 4; }, tag: 'fifths as tenths', say: 'That is 4 tenths. A fifth is bigger than a tenth: it is 2 tenths wide.' }] }); },
        function () { return { label: 'Page 14 · Q1 (b)', kind: 'number', remind: 'One jump is one tenth. The middle mark is 1.', prompt: 'What number is the arrow pointing to?', visual: nlSvg({ a: 0, b: 200, n: 20, labels: 'ends', arrow: 16 }), answer: 1.6, hint: 'Each jump is 0.1. The middle mark is 1: count on from there.', worked: '16 jumps × 0.1 = <b>1.6</b>. (The middle mark is 1, then 6 more jumps.)', mistakes: [{ test: function (v) { return +v === 16; }, tag: 'counted jumps, not value', say: 'That is the number of jumps. Each jump is only 0.1.' }] }; },
        function () { return Object.assign(wordsQuestion(1, [6], Math.random), { label: 'Page 14 · Q1 (c)', remind: 'Say the whole number, then "point", then each digit on its own.', prompt: 'Write the number the arrow points to (<b>1.6</b>) in words. Tap the words in order.' }); },
        function () { return pointSumQuestion('124', '673', 5, { label: 'Page 14 · Q2', remind: 'Moving the point changes which digit is in the tenths column. Try, add, look at the tenths, improve.', prompt: 'The numbers <b>124</b> and <b>673</b> have no decimal points. Put a decimal point in each one so that the <b>sum</b> has a <b>5</b> in the tenths column.' }); },
        function () { return { label: 'Page 14 · Q3', kind: 'cards', remind: 'Smallest fraction: smallest card on top, biggest card on the bottom. Biggest decimal below 1: biggest card left goes in the tenths box. Each card once!', cards: [1, 2, 3, 4, 5], slots: [{ label: 'Fraction top', before: 'Fraction: ' }, { label: 'Fraction bottom', before: ' over ' }, { label: 'Tenths box', before: ' and decimal 0.' }, { label: 'Hundredths box' }], answer: [1, 5, 4, 3],
          prompt: 'Pip has the number cards <b>1, 2, 3, 4, 5</b>. First make the <b>smallest fraction</b> with two cards. Then use <b>two of the cards left</b> to make the <b>biggest decimal less than 1</b>.', hint: 'Smallest fraction: smallest card on top, biggest on the bottom. Then look at the cards left: biggest in the tenths box.', worked: 'Smallest fraction: <b>1/5</b>. Cards left: 2, 3, 4. Biggest decimal: <b>0.43</b>.',
          mistakes: [{ test: function (v) { return v[0] === 1 && v[1] === 5 && !(v[2] === 4 && v[3] === 3); }, tag: 'decimal not the biggest', say: 'The fraction is right. For the decimal the biggest card left (4) goes in the tenths box, then the next biggest (3).' }, { test: function (v) { return !(v[0] === 1 && v[1] === 5) && v[2] === 4 && v[3] === 3; }, tag: 'fraction not the smallest', say: 'The decimal is great. But the fraction can be smaller: smallest card on top, biggest on the bottom.' }] }; }
      ]
    },
    bonus: [
      { id: 'five', title: 'Digits that add up to 5', after: 'moving', intro: 'Find fractions and decimals whose digits add up to <b>5</b>. For example <b>2/3</b> (2 + 3 = 5) or <b>1.4</b> (1 + 4 = 5). Build them, then put them in order, smallest first. How many can you find?', mount: function (host, done) {
        var DEC8 = [14, 23, 32, 41, 140, 230, 320, 410], d = { o: 1, t: 4, h: 0 }, f = { t: 2, b: 3 }, found = [], msg = 'Use the arrows to build a decimal or a fraction.', ordered = false, doneCalled = false;
        function spin(g, k, label) { return '<div class="dc-ctlgrp"><b>' + label + '</b><button type="button" class="dc-step" data-sp="' + g + ':' + k + ':1" aria-label="More ' + label + '">▲</button><span class="dc-dig">' + (g === 'd' ? d[k] : f[k]) + '</span><button type="button" class="dc-step" data-sp="' + g + ':' + k + ':-1" aria-label="Less ' + label + '">▼</button></div>'; }
        function hasAll() { return DEC8.every(function (v) { return found.some(function (x) { return x.key === 'd' + v; }); }); }
        function draw() {
          var h = '<div class="dc-panel"><b>Decimal</b><div class="dc-row">' + spin('d', 'o', 'ones') + '<span class="dc-big dc-pt">.</span>' + spin('d', 't', 'tenths') + spin('d', 'h', 'hundredths') + '</div><p class="dc-readout">' + d.o + ' + ' + d.t + ' + ' + d.h + ' = ' + (d.o + d.t + d.h) + '</p><div class="dc-row"><button type="button" class="pillbtn" data-add="d">Add ' + dec(d.o * 100 + d.t * 10 + d.h) + ' to my list</button></div></div>';
          h += '<div class="dc-panel"><b>Fraction</b><div class="dc-row">' + spin('f', 't', 'top') + '<span class="dc-big">/</span>' + spin('f', 'b', 'bottom') + '</div><p class="dc-readout">' + f.t + ' + ' + f.b + ' = ' + (f.t + f.b) + '</p><div class="dc-row"><button type="button" class="pillbtn" data-add="f">Add ' + f.t + '/' + f.b + ' to my list</button></div></div>';
          h += '<p class="dc-msg" aria-live="polite">' + msg + '</p><div class="dc-found">' + found.map(function (x) { return '<span>' + x.text + '</span>'; }).join('') + '</div><div class="dc-row"><button type="button" class="primary" data-order="1"' + (found.length < 4 ? ' disabled' : '') + '>Put my numbers in order (' + found.length + ' found)</button></div><div class="dc-ord"></div>';
          host.innerHTML = h;
        }
        function runOrder() {
          var oh = host.querySelector('.dc-ord'); oh.innerHTML = '';
          var items = found.map(function (x) { return x.text; }), val = {}; found.forEach(function (x) { val[x.text] = x.val; });
          var ans = items.slice().sort(function (a, b) { return val[a] - val[b] || (a < b ? -1 : 1); });
          var q = { kind: 'order', items: items, answer: ans, sep: '<', placeholder: 'Tap the smallest first', prompt: 'Put your numbers in order, <b>smallest first</b>. Fractions are numbers too: 3/2 is more than 1.', hint: 'Compare the ones first, then the tenths. A fraction like 3/2 is more than 1 (it is 1.5). 1/4 is 0.25.', worked: 'In order: <b>' + ans.join(' &lt; ') + '</b>',
            check: function (v) { for (var i = 1; i < v.length; i++) if (val[v[i - 1]] > val[v[i]]) return false; return v.length === items.length; } };
          NA.ask(oh, q, { hints: true }).then(function () {
            ordered = true; if (hasAll() && !doneCalled) { doneCalled = true; done('You found all eight decimals and put them in order!'); } else if (!hasAll()) { var m = host.querySelector('.dc-msg'); if (m) m.innerHTML = 'Nicely ordered! Can you find more? Move the point around: 1 and 4 can make 0.14, 0.41, 1.4 or 4.1.'; }
          });
        }
        host.addEventListener('click', function (e) {
          var sp = e.target.closest('[data-sp]'), add = e.target.closest('[data-add]'), od = e.target.closest('[data-order]');
          if (sp) { var p = sp.getAttribute('data-sp').split(':'), o = p[0] === 'd' ? d : f, max = 9, min = (p[0] === 'f' && p[1] === 'b') ? 1 : 0; o[p[1]] = Math.max(min, Math.min(max, o[p[1]] + +p[2])); msg = 'Use the arrows to build a decimal or a fraction.'; draw(); return; }
          if (add) {
            var kind = add.getAttribute('data-add'), item;
            if (kind === 'd') { var sum = d.o + d.t + d.h, v = d.o * 100 + d.t * 10 + d.h; if (sum !== 5) { msg = 'The digits add up to ' + sum + ', not 5.'; draw(); return; } item = { key: 'd' + v, text: dec(v), val: v / 100 }; if (found.some(function (x) { return x.key === item.key; })) { msg = 'You have ' + item.text + ' already (a zero on the end does not make a new number).'; draw(); return; } }
            else { if (f.b === 0) { msg = 'We cannot share into 0 pieces, so 5/0 is not allowed!'; draw(); return; } var fs = f.t + f.b; if (fs !== 5) { msg = 'The digits add up to ' + fs + ', not 5.'; draw(); return; } item = { key: 'f' + f.t + '/' + f.b, text: f.t + '/' + f.b, val: f.t / f.b }; if (found.some(function (x) { return x.key === item.key; })) { msg = 'You have ' + item.text + ' already.'; draw(); return; } }
            found.push(item); ordered = false; NA.sound.good(); msg = '✅ ' + item.text + ' added! ' + (hasAll() ? 'You have all eight decimals with one digit before the point! Put them in order to finish.' : found.length < 4 ? 'Find at least 4, then order them.' : 'Put them in order, or keep hunting.'); draw(); return;
          }
          if (od && found.length >= 4) runOrder();
        });
        draw();
      } }
    ]
  });
})();
