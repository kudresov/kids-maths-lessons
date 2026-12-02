/* Roman Road: Roman numerals, ported from the old "Roman Numerals" tab and worksheet page 15 (questions 1-3). */
(function () {
  var U = NA.util, rint = U.rint, pick = U.pick, shuffle = U.shuffle;
  var NAMES = ['Dinah', 'Sam', 'Priya', 'Leo', 'Amara', 'Finn', 'Isla', 'Kai'];

  /* ---------- Roman numeral maths ---------- */
  var LETTERS = ['I', 'V', 'X', 'L', 'C', 'D', 'M'];
  var VAL = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  var TABLE = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  var PAIRS = [['IV', 4, '5 − 1'], ['IX', 9, '10 − 1'], ['XL', 40, '50 − 10'], ['XC', 90, '100 − 10'], ['CD', 400, '500 − 100'], ['CM', 900, '1000 − 100']];
  var HINTS = { I: 'One finger held up ☝️', V: 'An open hand has 5 fingers ✋', X: 'Two Vs stuck together, tip to tip', L: 'Fifty', C: '"centum" is Latin for 100, like a <b>c</b>entury', D: 'Five hundred', M: '"mille" is Latin for 1000, like a <b>m</b>illennium' };
  var SOFT = ['var(--soft-pink)', 'var(--soft-sun)', 'var(--soft-blue)', 'var(--soft-green)', 'var(--soft-violet)'];
  var STRONG = ['var(--pink)', 'var(--sun)', 'var(--blue)', 'var(--green)'];

  function toRoman(n) { var s = ''; TABLE.forEach(function (t) { while (n >= t[0]) { s += t[1]; n -= t[0]; } }); return s; }
  function norm(s) { return String(s).trim().toUpperCase(); }
  function addValue(s) { var t = 0; for (var i = 0; i < s.length; i++) t += VAL[s[i]]; return t; }
  function readValue(s) { var t = 0; for (var i = 0; i < s.length; i++) { var v = VAL[s[i]], nx = VAL[s[i + 1]] || 0; t += v < nx ? -v : v; } return t; }
  function concatValue(s) { var o = ''; for (var i = 0; i < s.length; i++) o += VAL[s[i]]; return +o; }
  function sortedLetters(s) { return s.split('').sort().join(''); }
  function additiveForm(n) { var s = ''; [[1000, 'M'], [500, 'D'], [100, 'C'], [50, 'L'], [10, 'X'], [5, 'V'], [1, 'I']].forEach(function (t) { while (n >= t[0]) { s += t[1]; n -= t[0]; } }); return s; }
  function rr(s) { return '<span class="rn-r">' + s + '</span>'; }
  function big(s) { return '<div class="rn-big">' + s + '</div>'; }
  function allDifferent(s) { var seen = {}; for (var i = 0; i < s.length; i++) { if (seen[s[i]]) return false; seen[s[i]] = 1; } return true; }
  function letterList(s) { return s.split('').join(', '); }
  var ADD_D = [0, 1, 2, 3, 5, 6, 7, 8], ADD_NZ = [1, 2, 3, 5, 6, 7, 8];
  // a number whose digits never need a take-away pair (no 4s or 9s)
  function addNum(rng, places) { var n = 0; for (var i = 0; i < places; i++) n = n * 10 + (i === 0 ? pick(rng, ADD_NZ) : pick(rng, ADD_D)); return n; }
  // a number with exactly one take-away digit
  function pairNum(rng) {
    var places = pick(rng, [1, 2, 2, 3]), d = [], i;
    for (i = 0; i < places; i++) d.push(i === 0 ? pick(rng, ADD_NZ) : pick(rng, ADD_D));
    d[rint(rng, 0, places - 1)] = pick(rng, [4, 9]);
    return +d.join('');
  }
  function digitsOf(n) { var out = []; [1000, 100, 10, 1].forEach(function (p) { var v = Math.floor(n / p) % 10 * p; if (v) out.push(v); }); return out; }

  /* ---------- feedback for typical mistakes ---------- */
  function writeMistakes(n, ans) {
    return [
      { test: function (v) { return /(.)\1\1\1/.test(norm(v)); }, tag: 'four in a row (IIII)', say: 'That has four of the same letter in a row. Three is the most. Use a take-away pair instead.' },
      { test: function (v) { var s = norm(v); return s !== ans && /^[IVXLCDM]+$/.test(s) && readValue(s) === n; }, tag: 'invalid take-away pair (IL, IC, VX)', say: 'That reads as the right number, but it breaks a rule. Only I, X and C can go in front, and only before the next two letters up.' },
      { test: function (v) { var s = norm(v); return s !== ans && sortedLetters(s) === sortedLetters(ans); }, tag: 'letters in the wrong order (adds instead of takes away)', say: 'Right letters, wrong order. A small letter before a big one takes away. A small letter after adds.' },
      { test: function (v) { var s = norm(v); return /^[IVXLCDM]+$/.test(s) && readValue(s) !== n && addValue(s) === n; }, tag: 'added every letter', say: 'Check how that reads: a small letter just before a big one takes away.' }
    ];
  }
  function readMistakes(s, n) {
    return [
      { test: function (v) { return +v === addValue(s) && addValue(s) !== n; }, tag: 'adding instead of subtracting', say: 'You added every letter, left to right. When a small letter comes just before a bigger one, take the small one away.' },
      { test: function (v) { return +v === concatValue(s); }, tag: 'values written side by side', say: 'Do not write the letter values next to each other. Add (or take away) to get one number.' },
      { test: function (v) { return +v === s.length; }, tag: 'counted the letters', say: 'That counts the letters. Each letter is worth a number: add those up.' }
    ];
  }

  /* ---------- number lines ---------- */
  // start/end are numbers; arrows are positions in jumps (can be .5); cross = chosen mark; hits = clickable marks; reveal = mark to label
  function nlSvg(o) {
    var J = o.jumps, W = 660, hasA = o.arrows && o.arrows.length, H = hasA ? 160 : 118, x0 = 44, x1 = 616, y = 40;
    function X(j) { return x0 + (x1 - x0) * j / J; }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Number line from ' + toRoman(o.start) + ' to ' + toRoman(o.end) + ' with ' + J + ' jumps" style="width:100%;max-width:660px">';
    s += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>';
    for (var j = 0; j <= J; j++) {
      var end = j === 0 || j === J;
      s += '<line x1="' + X(j) + '" y1="' + (y - (end ? 15 : 9)) + '" x2="' + X(j) + '" y2="' + (y + (end ? 15 : 9)) + '" stroke="var(--ink)" stroke-width="' + (end ? 4 : 2) + '"/>';
      var lab = j === 0 ? toRoman(o.start) : j === J ? toRoman(o.end) : (o.reveal === j ? toRoman(o.start + j * (o.end - o.start) / J) : null);
      if (lab) s += '<text x="' + X(j) + '" y="' + (y + 40) + '" text-anchor="middle" font-size="30" font-weight="700" font-family="Georgia,serif" fill="var(--accent)">' + lab + '</text>';
    }
    (o.arrows || []).forEach(function (a) {
      s += '<line x1="' + X(a) + '" y1="' + (y + 112) + '" x2="' + X(a) + '" y2="' + (y + 54) + '" stroke="var(--violet)" stroke-width="4"/><polygon points="' + X(a) + ',' + (y + 44) + ' ' + (X(a) - 9) + ',' + (y + 60) + ' ' + (X(a) + 9) + ',' + (y + 60) + '" fill="var(--violet)"/>';
    });
    if (o.cross != null) s += '<text x="' + X(o.cross) + '" y="' + (y + 12) + '" text-anchor="middle" font-size="34" font-weight="700" fill="var(--violet)">✕</text>';
    if (o.hits) { var w = (x1 - x0) / J; for (var k = 0; k <= J; k++) s += '<rect class="rn-hit" data-i="' + k + '" x="' + (X(k) - w / 2) + '" y="0" width="' + w + '" height="' + (y + 24) + '" fill="transparent" style="cursor:pointer"/>'; }
    return s + '</svg>';
  }
  // every start / span / jumps combination whose jump is a whole number
  var LINES = [];
  [10, 20, 40, 50, 100, 200].forEach(function (st) { [10, 20, 40, 50, 100, 400].forEach(function (sp) { [5, 8, 10, 20, 25].forEach(function (J) { if (sp % J === 0 && sp / J >= 2 && st + sp <= 1000) LINES.push({ start: st, end: st + sp, jumps: J, jump: sp / J }); }); }); });
  function lineFor(rng, needEven) { var c = LINES.filter(function (l) { return !needEven || l.jump % 2 === 0; }); return pick(rng, c); }
  function lineDesc(L) { return 'The number line goes from ' + rr(toRoman(L.start)) + ' to ' + rr(toRoman(L.end)) + '. There are ' + L.jumps + ' jumps.'; }

  /* ---------- detective puzzles, found by code ---------- */
  function matchesIn(lo, hi, L, diff) { var out = []; for (var n = lo; n <= hi; n++) { var r = toRoman(n); if ((L == null || r.length === L) && (!diff || allDifferent(r))) out.push(n); } return out; }
  var PUZZLES = [];
  (function () { for (var lo = 10; lo <= 90; lo += 1) [10, 20].forEach(function (w) { var hi = lo + w; for (var L = 3; L <= 6; L++) [true, false].forEach(function (diff) { var a = matchesIn(lo, hi, L, diff), b = matchesIn(lo + 1, hi - 1, L, diff); if (a.length === 1 && b.length === 1) PUZZLES.push({ lo: lo, hi: hi, L: L, diff: diff, n: a[0] }); }); }); })();
  var MARCUS = matchesIn(40, 50, 4, true);

  /* ---------- style (one tag, classes start with rn-) ---------- */
  if (!document.getElementById('rn-style')) {
    var st = document.createElement('style'); st.id = 'rn-style';
    st.textContent = [
      '.rn-r{font-family:Georgia,"Times New Roman",serif;font-weight:700;color:var(--accent);letter-spacing:2px}',
      '.rn-big{font-family:Georgia,serif;font-weight:700;color:var(--accent);font-size:44px;letter-spacing:4px;text-align:center;line-height:1.2}',
      '.rn-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px}',
      '.rn-card{perspective:600px;height:122px;cursor:pointer;outline-offset:3px}',
      '.rn-in{position:relative;width:100%;height:100%;transition:transform .5s;transform-style:preserve-3d}',
      '.rn-card.flip .rn-in{transform:rotateY(180deg)}',
      '.rn-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;border:3px solid var(--ink);padding:4px;text-align:center;line-height:1.2}',
      '.rn-front{background:var(--soft-sun);font-family:Georgia,serif;font-size:46px;font-weight:700;color:var(--ink)}',
      '.rn-back{background:var(--soft-blue);transform:rotateY(180deg);font-size:14px}',
      '.rn-back b{font-size:26px;font-family:Georgia,serif}',
      '.rn-msg{text-align:center;font-weight:700;min-height:1.6em;margin:10px 0 0}',
      '.rn-demo{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;font-size:24px;font-weight:700;margin:10px 0}',
      '.rn-rl{font-family:Georgia,serif;font-size:36px;font-weight:700;color:var(--ink);padding:0 8px;border-radius:10px}',
      '.rn-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0}',
      '.rn-chip{min-width:64px;min-height:52px;font-family:Georgia,serif;font-size:22px;font-weight:700;border:2px solid var(--ink);border-radius:14px;background:var(--surface);color:var(--ink);box-shadow:0 3px 0 var(--ink);cursor:pointer;padding:4px 12px}',
      '.rn-chip.sel{background:var(--soft-sun)}',
      '.rn-pairs{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}',
      '.rn-pair{background:var(--soft-sun);border:2px solid var(--line);border-radius:14px;padding:10px;text-align:center;cursor:pointer;color:var(--ink);font:inherit;min-height:84px}',
      '.rn-pair .rn-r{font-size:28px;display:block}',
      '.rn-chunks{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:12px 0}',
      '.rn-chunk{border-radius:14px;padding:8px 14px;text-align:center;min-width:84px;border:3px solid var(--line);color:var(--ink)}',
      '.rn-chunk .rn-r{font-size:30px;display:block}',
      '.rn-num{font:inherit;font-size:28px;width:130px;text-align:center;border:3px solid var(--ink);border-radius:12px;padding:4px;background:var(--surface);color:var(--ink)}',
      '.rn-sel{font:inherit;font-size:20px;border:2px solid var(--ink);border-radius:10px;padding:6px;background:var(--surface);color:var(--ink)}',
      '.rn-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;margin:8px 0}',
      '.rn-read{min-height:64px;font-family:Georgia,serif;font-size:42px;font-weight:700;color:var(--accent);letter-spacing:4px;text-align:center;border-bottom:3px dashed var(--line);margin:8px auto;max-width:420px}',
      '.rn-keys{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0}',
      '.rn-keys .key{min-width:52px;font-family:Georgia,serif}',
      '.rn-steps{padding-left:24px}.rn-steps li{margin:6px 0}',
      '.rn-good{color:var(--good);font-weight:700}.rn-bad{color:var(--bad);font-weight:700}',
      '.rn-box{min-width:120px;min-height:56px;font-family:Georgia,serif;font-size:30px;font-weight:700;letter-spacing:3px;color:var(--accent);border:3px solid var(--line);border-radius:14px;background:var(--surface);cursor:pointer;padding:2px 12px}',
      '.rn-box.on{border-color:var(--accent);background:var(--soft-red)}',
      '.rn-table{border-collapse:collapse;margin:10px auto}.rn-table td,.rn-table th{border:2px solid var(--line);padding:4px 12px;text-align:center}',
      '.rn-table .hit{background:var(--soft-green);font-weight:700}',
      '.rn-fieldrow{display:flex;gap:10px;align-items:center;justify-content:center;margin:8px 0;flex-wrap:wrap}',
      '.rn-sym{font-size:34px;min-width:60px;min-height:60px}',
      '.rn-space{font-size:40px;text-align:center;min-height:56px;letter-spacing:4px}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- learn-step widgets ---------- */
  function flipCards(host) {
    host.innerHTML = '<div class="rn-cards"></div><p class="rn-msg" aria-live="polite">Tap a card to turn it over.</p>';
    var wrap = host.querySelector('.rn-cards'), msg = host.querySelector('.rn-msg'), seen = {};
    LETTERS.forEach(function (l) {
      var d = document.createElement('div'); d.className = 'rn-card'; d.setAttribute('role', 'button'); d.tabIndex = 0; d.setAttribute('aria-label', 'Letter ' + l + ', tap to turn over');
      d.innerHTML = '<div class="rn-in"><div class="rn-face rn-front">' + l + '</div><div class="rn-face rn-back"><b>' + VAL[l] + '</b><span>' + HINTS[l] + '</span></div></div>';
      function flip() { d.classList.toggle('flip'); seen[l] = 1; NA.sound.good(); var n = Object.keys(seen).length; msg.textContent = n < 7 ? n + ' of 7 letters met' : 'You have met all 7 letters! ✨'; }
      d.onclick = flip; d.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } };
      wrap.appendChild(d);
    });
  }
  var CLOCK = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  function clock(host) {
    host.innerHTML = '<div class="visual"><svg viewBox="0 0 240 240" width="240" role="img" aria-label="A clock with Roman numerals"></svg></div><p style="text-align:center">⏰ This clock shows the time right now.</p><p>Look at 4 o\'clock. Many clockmakers write ' + rr('IIII') + ' instead of ' + rr('IV') + '. It looks more balanced opposite ' + rr('VIII') + '. It is an old clock tradition.</p><p>This year, <b>' + new Date().getFullYear() + '</b>, is ' + rr(toRoman(new Date().getFullYear())) + '.</p>';
    var svg = host.querySelector('svg');
    function hand(deg, len, w, col) { var a = (deg - 90) * Math.PI / 180; return '<line x1="120" y1="120" x2="' + (120 + len * Math.cos(a)) + '" y2="' + (120 + len * Math.sin(a)) + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }
    function draw() {
      if (!host.isConnected) { clearInterval(timer); return; }
      var now = new Date(), s = '<circle cx="120" cy="120" r="112" fill="var(--surface)" stroke="var(--ink)" stroke-width="6"/>';
      CLOCK.forEach(function (r, i) { var a = (i * 30 - 90) * Math.PI / 180; s += '<text x="' + (120 + 86 * Math.cos(a)) + '" y="' + (120 + 86 * Math.sin(a) + 7) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="' + (r.length > 3 ? 15 : 19) + '" fill="var(--accent)">' + r + '</text>'; });
      var h = now.getHours() % 12, m = now.getMinutes(), sec = now.getSeconds();
      s += hand((h + m / 60) * 30, 48, 8, 'var(--ink)') + hand((m + sec / 60) * 6, 72, 5, 'var(--ink)') + hand(sec * 6, 80, 2, 'var(--pink)') + '<circle cx="120" cy="120" r="7" fill="var(--pink)"/>';
      svg.innerHTML = s;
    }
    var timer = setInterval(draw, 1000); draw();
  }
  function addDemo(host) {
    var EX = ['II', 'VI', 'VIII', 'XII', 'XV', 'XXVII', 'LXI', 'CLX', 'MDCLXVI'];
    host.innerHTML = '<div class="rn-chips"></div><div class="rn-out"></div>';
    var chips = host.querySelector('.rn-chips'), out = host.querySelector('.rn-out');
    function show(i) {
      [].forEach.call(chips.children, function (c, j) { c.classList.toggle('sel', i === j); });
      var r = EX[i], vals = r.split('').map(function (c) { return VAL[c]; });
      out.innerHTML = '<div class="rn-demo">' + r.split('').map(function (c, k) { return '<span class="rn-rl" style="background:' + SOFT[k % 5] + '">' + c + '</span>'; }).join('') + '</div><div class="rn-demo">' + vals.join(' + ') + ' = <b style="color:var(--good)">' + vals.reduce(function (a, b) { return a + b; }, 0) + '</b></div>';
    }
    EX.forEach(function (r, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'rn-chip'; b.textContent = r; b.onclick = function () { show(i); NA.sound.good(); }; chips.appendChild(b); });
    show(2);
  }
  function pairCards(host) {
    host.innerHTML = '<div class="rn-pairs"></div><p class="rn-msg">Tap each pair.</p>';
    var wrap = host.querySelector('.rn-pairs');
    PAIRS.forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'rn-pair'; var on = false;
      function draw() { b.innerHTML = '<span class="rn-r">' + p[0] + '</span>' + (on ? '<b>' + p[2] + ' = ' + p[1] + '</b>' : '<span class="muted">tap me</span>'); }
      b.onclick = function () { on = !on; draw(); NA.sound.good(); }; draw(); wrap.appendChild(b);
    });
  }
  function keysRow(host, onKey) {
    var row = document.createElement('div'); row.className = 'rn-keys';
    LETTERS.concat(['⌫']).forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.className = 'key' + (k === '⌫' ? ' back' : ''); b.textContent = k; b.setAttribute('aria-label', k === '⌫' ? 'Delete' : k); b.onclick = function () { onKey(k); }; row.appendChild(b); });
    host.appendChild(row); return row;
  }
  function reader(host) {
    var rd = 'XIV';
    host.innerHTML = '<div class="rn-read" aria-live="polite"></div><div class="rn-keyhost"></div><div class="rn-steps-host"></div>';
    var out = host.querySelector('.rn-read'), steps = host.querySelector('.rn-steps-host');
    keysRow(host.querySelector('.rn-keyhost'), function (k) { if (k === '⌫') rd = rd.slice(0, -1); else if (rd.length < 14) rd += k; draw(); });
    function draw() {
      out.textContent = rd || ' ';
      if (!rd) { steps.innerHTML = '<p class="muted" style="text-align:center">Tap some letters above!</p>'; return; }
      var total = 0, lis = [];
      for (var i = 0; i < rd.length; i++) {
        var c = rd[i], v = VAL[c], nx = rd[i + 1] ? VAL[rd[i + 1]] : 0;
        if (v < nx) { total -= v; lis.push(rr(c) + ' (' + v + ') is <b>smaller</b> than the ' + rr(rd[i + 1]) + ' (' + nx + ') after it, so <span class="rn-bad">take away ' + v + '</span>. Total so far: <b>' + total + '</b>'); }
        else { total += v; lis.push(rr(c) + ' (' + v + ') is not smaller than the next letter, so <span class="rn-good">add ' + v + '</span>. Total so far: <b>' + total + '</b>'); }
      }
      var html = '<ol class="rn-steps">' + lis.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol><p style="text-align:center;font-size:24px">So ' + rr(rd) + ' = <b>' + total + '</b></p>';
      if (total >= 1 && total <= 3999 && toRoman(total) !== rd) html += NA.buddy('Hmm! A Roman would write ' + total + ' as ' + rr(toRoman(total)) + '. Remember: big to small, only the six take-away pairs, and no more than three of the same letter in a row.');
      else if (total >= 1 && total <= 3999) html += '<p class="rn-good" style="text-align:center">✅ Written exactly the way the Romans would write it!</p>';
      steps.innerHTML = html;
    }
    draw();
  }
  function machine(host) {
    host.innerHTML = '<div class="rn-row"><input type="number" class="rn-num" min="1" max="3999" value="2026" aria-label="A number from 1 to 3999"></div><div class="rn-row"><input type="range" min="1" max="3999" value="2026" aria-label="Slide to choose a number" style="width:min(100%,420px)"></div><div class="rn-chunks"></div><div class="rn-big rn-final"></div><p class="rn-msg muted rn-sum"></p>';
    var num = host.querySelector('.rn-num'), rng = host.querySelector('input[type=range]');
    function draw(n) {
      n = Math.max(1, Math.min(3999, Math.floor(n) || 1));
      var names = { 1000: 'thousands', 100: 'hundreds', 10: 'tens', 1: 'ones' }, order = { 1000: 0, 100: 1, 10: 2, 1: 3 };
      var parts = digitsOf(n).map(function (v) { var p = v >= 1000 ? 1000 : v >= 100 ? 100 : v >= 10 ? 10 : 1; return { v: v, idx: order[p], name: names[p] }; });
      host.querySelector('.rn-chunks').innerHTML = parts.map(function (p) { return '<div class="rn-chunk" style="background:' + SOFT[p.idx] + ';border-color:' + STRONG[p.idx] + '"><div>' + p.name + '</div><div style="font-size:22px;font-weight:700">' + p.v + '</div><div>⬇️</div><span class="rn-r">' + toRoman(p.v) + '</span></div>'; }).join('');
      host.querySelector('.rn-final').innerHTML = parts.map(function (p) { return '<span style="border-bottom:5px solid ' + STRONG[p.idx] + '">' + toRoman(p.v) + '</span>'; }).join(' ');
      host.querySelector('.rn-sum').textContent = n + ' = ' + parts.map(function (p) { return p.v; }).join(' + ');
    }
    num.oninput = function () { var v = +num.value; if (v >= 1 && v <= 3999) { rng.value = v; draw(v); } };
    rng.oninput = function () { num.value = rng.value; draw(+rng.value); };
    draw(2026);
  }
  function sumMachine(host) {
    var st = { a: 'XIV', b: 'VI', op: '+', f: 'a' };
    host.innerHTML = '<div class="rn-row"><button type="button" class="rn-box" data-f="a" aria-label="First numeral"></button><span class="rn-opbtns"></span><button type="button" class="rn-box" data-f="b" aria-label="Second numeral"></button></div><p class="rn-msg muted">Tap a box, then tap letters. Pick +, −, × or ÷.</p><div class="rn-keyhost"></div><div class="rn-out"></div>';
    var ops = host.querySelector('.rn-opbtns'), out = host.querySelector('.rn-out');
    ['+', '−', '×', '÷'].forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.className = 'rn-chip'; b.textContent = o; b.setAttribute('aria-label', 'Operation ' + o); b.onclick = function () { st.op = o; draw(); }; ops.appendChild(b); });
    [].forEach.call(host.querySelectorAll('.rn-box'), function (b) { b.onclick = function () { st.f = b.getAttribute('data-f'); draw(); }; });
    keysRow(host.querySelector('.rn-keyhost'), function (k) { if (k === '⌫') st[st.f] = st[st.f].slice(0, -1); else if (st[st.f].length < 10) st[st.f] += k; draw(); });
    function draw() {
      [].forEach.call(host.querySelectorAll('.rn-box'), function (b) { var f = b.getAttribute('data-f'); b.textContent = st[f] || '?'; b.classList.toggle('on', st.f === f); });
      [].forEach.call(ops.children, function (b) { b.classList.toggle('sel', b.textContent === st.op); });
      if (!st.a || !st.b) { out.innerHTML = '<p class="muted" style="text-align:center">Fill both boxes.</p>'; return; }
      var va = readValue(st.a), vb = readValue(st.b), res, o = st.op;
      var odd = toRoman(va) !== st.a || toRoman(vb) !== st.b;
      res = o === '+' ? va + vb : o === '−' ? va - vb : o === '×' ? va * vb : va / vb;
      var s3 = res <= 0 ? '<span class="rn-bad">The Romans had no zero or negative numbers, so they could not write this answer.</span>' : res !== Math.floor(res) ? '<span class="rn-bad">That does not divide exactly, so there is no whole-number answer. Try other numbers.</span>' : res > 3999 ? '<span class="rn-bad">Too big for ordinary Roman numerals.</span>' : res + ' = ' + rr(toRoman(res));
      out.innerHTML = '<ol class="rn-steps"><li><b>Change:</b> ' + rr(st.a) + ' = ' + va + ' and ' + rr(st.b) + ' = ' + vb + (odd ? ' <span class="muted">(that is not written the usual way, but I read it as a number)</span>' : '') + '</li><li><b>Do the sum:</b> ' + va + ' ' + o + ' ' + vb + ' = ' + (res === Math.floor(res) ? res : '?') + '</li><li><b>Change back:</b> ' + s3 + '</li></ol>';
    }
    draw();
  }
  function detective(host) {
    var st = { from: 20, to: 30, L: '', diff: false };
    host.innerHTML = '<div class="rn-row"><label>From <input type="number" class="rn-num" style="width:90px" min="1" max="99" value="20" data-k="from"></label><label>to <input type="number" class="rn-num" style="width:90px" min="1" max="99" value="30" data-k="to"></label></div><div class="rn-row"><label>Letters: <select class="rn-sel" data-k="L"><option value="">any</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>7</option></select></label><label><input type="checkbox" data-k="diff" style="width:22px;height:22px"> all different</label></div><div class="rn-table-host" style="overflow-x:auto"></div><p class="rn-msg" aria-live="polite"></p>';
    [].forEach.call(host.querySelectorAll('[data-k]'), function (e) { e.oninput = e.onchange = function () { var k = e.getAttribute('data-k'); st[k] = e.type === 'checkbox' ? e.checked : e.value; draw(); }; });
    function draw() {
      var f = Math.max(1, Math.min(99, +st.from || 1)), t = Math.max(1, Math.min(99, +st.to || 1)); if (f > t) { var x = f; f = t; t = x; } if (t - f > 24) t = f + 24;
      var L = st.L ? +st.L : null, D = st.diff, filt = L != null || D, hits = [], rows = '<tr><th>Number</th><th>Roman</th><th>Letters</th><th>All different?</th></tr>';
      for (var n = f; n <= t; n++) {
        var r = toRoman(n), ad = allDifferent(r), m = filt && (L == null || r.length === L) && (!D || ad), c = m ? ' class="hit"' : '';
        if (m) hits.push(rr(r) + ' (' + n + ')');
        rows += '<tr><td' + c + '>' + n + '</td><td' + c + '>' + rr(r) + '</td><td' + c + '>' + r.length + '</td><td' + c + '>' + (ad ? '✔' : '<span class="rn-bad">✘</span>') + '</td></tr>';
      }
      host.querySelector('.rn-table-host').innerHTML = '<table class="rn-table">' + rows + '</table>';
      host.querySelector('.rn-msg').innerHTML = !filt ? 'Choose a clue to highlight the matching numbers.' : hits.length ? '🔍 Matches: ' + hits.join(', ') : '🔍 Nothing in this range matches.';
    }
    draw();
  }
  var PRESETS = [{ start: 10, end: 20, jumps: 10 }, { start: 10, end: 20, jumps: 5 }, { start: 50, end: 100, jumps: 10 }, { start: 100, end: 1000, jumps: 9 }];
  function lineExplorer(host) {
    var cur = 0, cross = null;
    host.innerHTML = '<div class="rn-chips"></div><div class="rn-line"></div><p class="rn-msg rn-rule"></p><p class="rn-msg rn-res">Tap a mark on the line.</p>';
    var chips = host.querySelector('.rn-chips');
    PRESETS.forEach(function (p, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'rn-chip'; b.style.fontSize = '17px'; b.textContent = toRoman(p.start) + ' to ' + toRoman(p.end) + ', ' + p.jumps + ' jumps'; b.onclick = function () { cur = i; cross = null; host.querySelector('.rn-res').textContent = 'Tap a mark on the line.'; draw(); }; chips.appendChild(b); });
    function draw() {
      var p = PRESETS[cur], step = (p.end - p.start) / p.jumps;
      [].forEach.call(chips.children, function (c, i) { c.classList.toggle('sel', i === cur); });
      host.querySelector('.rn-line').innerHTML = nlSvg({ start: p.start, end: p.end, jumps: p.jumps, cross: cross, hits: true, reveal: cross });
      host.querySelector('.rn-rule').innerHTML = 'One jump = (' + p.end + ' − ' + p.start + ') ÷ ' + p.jumps + ' = <b>' + step + '</b>';
      [].forEach.call(host.querySelectorAll('.rn-hit'), function (r) { r.onclick = function () { cross = +r.getAttribute('data-i'); draw(); var v = p.start + cross * step; host.querySelector('.rn-res').innerHTML = cross + ' jump' + (cross === 1 ? '' : 's') + ' × ' + step + ' = ' + cross * step + '. ' + p.start + ' + ' + cross * step + ' = <b>' + v + '</b> = ' + rr(toRoman(v)); NA.sound.good(); }; });
    }
    draw();
  }

  /* ---------- custom question inputs ---------- */
  // Several answer boxes with one keypad. cfg: {labels, answers, roman, ordered}
  function multiField(cfg) {
    var n = cfg.answers.length;
    return {
      kind: 'custom', selfTestValue: cfg.answers.map(String),
      check: function (v) {
        var got = v.map(function (x) { return cfg.roman ? norm(x) : String(+x); }), want = cfg.answers.map(function (x) { return cfg.roman ? x : String(x); });
        if (!cfg.ordered) { got = got.slice().sort(); want = want.slice().sort(); }
        return { ok: JSON.stringify(got) === JSON.stringify(want) };
      },
      mount: function (host, api) {
        var vals = [], f = 0, locked = false, i;
        for (i = 0; i < n; i++) vals.push('');
        host.innerHTML = '<div class="rn-fields"></div><div class="rn-keyhost"></div><div class="actions"><button type="button" class="pillbtn rn-next">Next box ➜</button></div>';
        var fields = host.querySelector('.rn-fields'), keyhost = host.querySelector('.rn-keyhost');
        var keys = cfg.roman ? LETTERS.concat(['⌫']) : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫'];
        var pad = document.createElement('div'); pad.className = cfg.roman ? 'pad' : 'pad';
        keys.forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.className = 'key' + (k === '⌫' ? ' back' : ''); b.textContent = k; b.setAttribute('aria-label', k === '⌫' ? 'Delete' : k); b.onclick = function () { if (locked) return; if (k === '⌫') vals[f] = vals[f].slice(0, -1); else if (vals[f].length < (cfg.roman ? 12 : 4)) vals[f] += k; draw(); }; pad.appendChild(b); });
        keyhost.appendChild(pad);
        host.querySelector('.rn-next').onclick = function () { f = (f + 1) % n; draw(); };
        function draw() {
          fields.innerHTML = '';
          vals.forEach(function (v, k) {
            var row = document.createElement('div'); row.className = 'rn-fieldrow';
            row.innerHTML = '<span>' + (cfg.labels[k] || '') + '</span>';
            var b = document.createElement('button'); b.type = 'button'; b.className = 'ansbox ' + (cfg.roman ? 'roman' : 'small') + (k === f ? ' focus' : ''); b.textContent = v || ' '; b.setAttribute('aria-label', cfg.labels[k] || 'Answer box'); b.onclick = function () { if (!locked) { f = k; draw(); } };
            row.appendChild(b); if (cfg.suffix) row.appendChild(document.createTextNode(' ' + cfg.suffix)); fields.appendChild(row);
          });
          api.set(vals.slice(), vals.every(function (x) { return x !== ''; }));
        }
        draw();
        return { reset: function () { vals = vals.map(function () { return ''; }); f = 0; draw(); }, lock: function () { locked = true; } };
      }
    };
  }
  function placeQuestion(L, k, extra) {
    var target = L.start + k * L.jump;
    var q = {
      kind: 'custom', prompt: 'Tap the mark for ' + rr(toRoman(target)) + ' on the number line.', selfTestValue: k,
      paperPrompt: 'On a number line from ' + toRoman(L.start) + ' to ' + toRoman(L.end) + ' with ' + L.jumps + ' jumps, mark ' + toRoman(target) + '.', answerText: 'the mark after ' + k + ' jumps',
      hint: 'Work out one jump first: (' + L.end + ' − ' + L.start + ') ÷ ' + L.jumps + '. How many jumps from the start does ' + target + ' need?', cue: 'What is one jump worth?',
      worked: lineDesc(L) + ' One jump = (' + L.end + ' − ' + L.start + ') ÷ ' + L.jumps + ' = ' + L.jump + '. ' + target + ' − ' + L.start + ' = ' + (target - L.start) + ', which is ' + k + ' jumps. Tap the mark ' + k + ' jumps from the start.',
      check: function (v) { return { ok: v === k }; },
      mistakes: [{ test: function (v) { return v === k + 1 || v === k - 1; }, tag: 'counted marks not jumps', say: 'Nearly! The start mark is jump 0. Count the jumps, not the marks.' }],
      mount: function (host, api) {
        var cross = null, locked = false;
        function draw() {
          host.innerHTML = '<div class="visual">' + nlSvg({ start: L.start, end: L.end, jumps: L.jumps, cross: cross, hits: true }) + '</div><p class="rn-msg">' + (cross == null ? 'Tap a mark.' : 'You chose mark ' + cross + ' (' + cross + ' jumps from the start).') + '</p>';
          [].forEach.call(host.querySelectorAll('.rn-hit'), function (r) { r.onclick = function () { if (locked) return; cross = +r.getAttribute('data-i'); api.set(cross); draw(); }; });
        }
        draw();
        return { reset: function () { cross = null; draw(); }, lock: function () { locked = true; } };
      }
    };
    return q;
  }

  /* ---------- generators: lesson 1 (the seven letters) ---------- */
  function letterValue(rng) {
    var l = pick(rng, LETTERS);
    return { kind: 'number', decimal: false, prompt: 'What is ' + rr(l) + ' worth?', answer: VAL[l],
      hint: 'Say the sentence: I Value Xylophones Like Cows Do Milk. Match the letters to 1, 5, 10, 50, 100, 500, 1000.', cue: 'Think of the silly sentence, or flip the cards again.',
      worked: rr(l) + ' = <b>' + VAL[l] + '</b>. ' + HINTS[l] + '.',
      mistakes: [{ test: function (v) { return LETTERS.some(function (o) { return o !== l && VAL[o] === +v; }); }, tag: 'mixed up letter values', say: 'That number belongs to a different letter. Check the order: I V X L C D M.' }] };
  }
  function letterFor(rng) {
    var l = pick(rng, ['V', 'X', 'L', 'C', 'D', 'M']);
    return { kind: 'roman', prompt: 'Which Roman letter is worth <b>' + VAL[l] + '</b>?', paperPrompt: 'Write the Roman letter that is worth ' + VAL[l] + '.', answer: l,
      hint: 'The letters in order, smallest to biggest: I V X L C D M. Count along the values.', cue: 'Say: I Value Xylophones Like Cows Do Milk.',
      worked: VAL[l] + ' is <b>' + l + '</b>. ' + HINTS[l] + '.',
      mistakes: [{ test: function (v) { return LETTERS.indexOf(norm(v)) > -1 && norm(v) !== l; }, tag: 'mixed up letter values', say: 'That is a real letter, but it is worth a different number.' }] };
  }
  function orderLetters(rng) {
    var items = shuffle(LETTERS, rng).slice(0, 4), ans = items.slice().sort(function (a, b) { return VAL[a] - VAL[b]; });
    return { kind: 'order', prompt: 'Put these letters in order, <b>smallest value first</b>.', paperPrompt: 'Write these Roman letters in order, smallest value first: ' + items.join(', '), items: items, answer: ans, sep: '<',
      hint: 'The sentence goes smallest to biggest: I Value Xylophones Like Cows Do Milk.', cue: 'Which of these is worth the least?', worked: ans.map(function (l) { return l + ' (' + VAL[l] + ')'; }).join(' < ') };
  }
  function spotLetter(rng) {
    var who = pick(rng, NAMES), ls = shuffle(LETTERS, rng).slice(0, 3), bad = rint(rng, 0, 2), wrongV = pick(rng, LETTERS.filter(function (o) { return o !== ls[bad]; }).map(function (o) { return VAL[o]; }));
    return { kind: 'spot', prompt: who + ' wrote down what three letters are worth. Tap the step that is <b>wrong</b>.',
      lines: ls.map(function (l, i) { return rr(l) + ' is worth ' + (i === bad ? wrongV : VAL[l]) + '.'; }), answer: bad,
      hint: 'Check each line against the flip cards or the silly sentence.', cue: 'Which letter did ' + who + ' mix up?', worked: rr(ls[bad]) + ' is worth <b>' + VAL[ls[bad]] + '</b>, not ' + wrongV + '.', answerText: 'step ' + (bad + 1), tag: 'mixed up letter values' };
  }

  /* ---------- lesson 2 (add when big comes first) ---------- */
  function readAdd(rng) {
    var n = addNum(rng, pick(rng, [1, 2, 2, 3])), s = toRoman(n);
    return { kind: 'number', decimal: false, prompt: 'What number is this?' + big(s), paperPrompt: 'What number is ' + s + '?', answer: n,
      hint: 'The letters go big to small, so add them: ' + s.split('').map(function (c) { return VAL[c]; }).join(' + ') + ' = ?', cue: 'Write each letter\'s value, then add.',
      worked: s.split('').map(function (c) { return VAL[c]; }).join(' + ') + ' = <b>' + n + '</b>', mistakes: readMistakes(s, n) };
  }
  function writeAdd(rng) {
    var n = addNum(rng, pick(rng, [1, 2, 2, 3])), s = toRoman(n), parts = digitsOf(n);
    return { kind: 'roman', prompt: 'Write <b class="rn-r" style="font-size:1.3em">' + n + '</b> in Roman numerals.', paperPrompt: 'Write ' + n + ' in Roman numerals.', answer: s,
      hint: 'Split it: ' + parts.join(' + ') + '. Write each part in letters, biggest first.', cue: 'Biggest letters first, then smaller ones.',
      worked: n + ' = ' + parts.join(' + ') + ', so ' + parts.map(toRoman).join(' + ') + ' = <b>' + s + '</b>', mistakes: writeMistakes(n, s) };
  }
  function spotRepeat(rng) {
    var who = pick(rng, NAMES), sc = pick(rng, [[10, 'VV', 'X', 5, 'V'], [100, 'LL', 'C', 50, 'L'], [1000, 'DD', 'M', 500, 'D'], [15, 'VVV', 'XV', 5, 'V'], [150, 'LLL', 'CL', 50, 'L']]);
    return { kind: 'spot', prompt: who + ' writes ' + sc[0] + ' in Roman numerals. Tap the step that breaks a rule.',
      lines: [rr(sc[4]) + ' is worth ' + sc[3] + '.', sc[0] + ' is made of ' + (sc[0] / sc[3]) + ' lots of ' + sc[3] + '.', 'So ' + sc[0] + ' is ' + rr(sc[1]) + '.'], answer: 2,
      hint: 'Which letters are never repeated?', cue: 'V, L and D never go twice.', worked: 'V, L and D are <b>never repeated</b>. Write ' + sc[0] + ' as ' + rr(sc[2]) + ' instead.', answerText: 'step 3', tag: 'repeating V, L or D' };
  }
  function orderNumerals(level) {
    return function (rng) {
      var vals = [], g = level === 1 ? function () { return addNum(rng, pick(rng, [1, 2, 2])); } : level === 2 ? function () { return rint(rng, 3, 99); } : function () { return rint(rng, 20, 1999); };
      while (vals.length < 3) { var v = g(); if (vals.indexOf(v) < 0) vals.push(v); }
      var items = vals.map(toRoman), ans = vals.slice().sort(function (a, b) { return a - b; }).map(toRoman);
      return { kind: 'order', prompt: 'Put these in order, <b>smallest first</b>.', paperPrompt: 'Write these Roman numerals in order, smallest first: ' + items.join(', '), items: items, answer: ans, sep: '<',
        hint: 'Work out the number for each one first, then compare.', cue: 'Change each one into our numbers.', worked: ans.map(function (r) { return r + ' (' + readValue(r) + ')'; }).join(' < ') };
    };
  }

  /* ---------- lesson 3 (take-away pairs) ---------- */
  function pairValue(rng) {
    var p = pick(rng, PAIRS);
    return { kind: 'number', decimal: false, prompt: 'What is this pair worth?' + big(p[0]), paperPrompt: 'What is ' + p[0] + ' worth?', answer: p[1],
      hint: 'The small letter is first, so take it away from the big one.', cue: 'Big letter minus small letter.', worked: p[0] + ' = ' + p[2] + ' = <b>' + p[1] + '</b>',
      mistakes: [{ test: function (v) { return +v === addValue(p[0]); }, tag: 'adding instead of subtracting', say: 'You added them. A small letter just before a big one means take away.' }] };
  }
  function readSub(rng) { var n = pairNum(rng), s = toRoman(n); return { kind: 'number', decimal: false, prompt: 'What number is this?' + big(s), paperPrompt: 'What number is ' + s + '?', answer: n, hint: 'Look for a small letter just before a bigger one. That pair takes away. The rest adds.', cue: 'Split it into the pair and the rest.', worked: 'Split ' + rr(s) + ' into ' + digitsOf(n).map(toRoman).join(' + ') + ' = ' + digitsOf(n).join(' + ') + ' = <b>' + n + '</b>', mistakes: readMistakes(s, n) }; }
  function writeSub(rng) {
    var n = pairNum(rng), s = toRoman(n), parts = digitsOf(n);
    return { kind: 'roman', prompt: 'Write <b class="rn-r" style="font-size:1.3em">' + n + '</b> in Roman numerals.', paperPrompt: 'Write ' + n + ' in Roman numerals.', answer: s,
      hint: 'Split it: ' + parts.join(' + ') + '. Which part needs a take-away pair?', cue: 'Never four of the same letter in a row.',
      worked: n + ' = ' + parts.join(' + ') + ', so ' + parts.map(toRoman).join(' + ') + ' = <b>' + s + '</b>', mistakes: writeMistakes(n, s) };
  }
  function spotWriteFour(rng) {
    var who = pick(rng, NAMES), sc = pick(rng, [[4, 'IIII', 'IV', ['I is worth 1.', '4 is 1 + 1 + 1 + 1.']], [9, 'VIIII', 'IX', ['V is worth 5 and I is worth 1.', '9 is 5 + 1 + 1 + 1 + 1.']], [40, 'XXXX', 'XL', ['X is worth 10.', '40 is 10 + 10 + 10 + 10.']], [90, 'LXXXX', 'XC', ['L is worth 50 and X is worth 10.', '90 is 50 + 10 + 10 + 10 + 10.']]]);
    return { kind: 'spot', prompt: who + ' writes ' + sc[0] + ' in Roman numerals. Tap the step that is <b>wrong</b>.', lines: [sc[3][0], sc[3][1], 'So ' + sc[0] + ' is ' + rr(sc[1]) + '.'], answer: 2,
      hint: 'Count the same letter in a row. How many are allowed?', cue: 'Three in a row is the most.', worked: 'Four in a row is not allowed. Use a take-away pair: ' + sc[0] + ' = <b>' + sc[2] + '</b>.', answerText: 'step 3', tag: 'four in a row (IIII)' };
  }
  function spotInvalidPair(rng) {
    var who = pick(rng, NAMES), sc = pick(rng, [[49, 'I', 'L', 'IL', 'XLIX', 50], [99, 'I', 'C', 'IC', 'XCIX', 100], [999, 'I', 'M', 'IM', 'CMXCIX', 1000], [95, 'V', 'C', 'VC', 'XCV', 100], [490, 'X', 'D', 'XD', 'CDXC', 500]]);
    return { kind: 'spot', prompt: who + ' writes ' + sc[0] + ' in Roman numerals. Tap the step that breaks a rule.',
      lines: [sc[0] + ' is just ' + (sc[5] - sc[0]) + ' less than ' + sc[5] + '.', 'So put the ' + rr(sc[1]) + ' in front of the ' + rr(sc[2]) + '.', rr(sc[3]) + ' is ' + sc[5] + ' − ' + (sc[5] - sc[0]) + ' = ' + sc[0] + '.'], answer: 1,
      hint: 'Which letters are allowed to go in front to take away, and in front of which?', cue: 'I before V or X. X before L or C. C before D or M.',
      worked: 'The take-away letter must go before one of the <b>next two letters up</b>. ' + sc[0] + ' is split up as ' + digitsOf(sc[0]).map(toRoman).join(' + ') + ' = <b>' + sc[4] + '</b>.', answerText: 'step 2', tag: 'invalid take-away pair (IL, IC, VX)' };
  }
  function spotReadAdd(rng) {
    var who = pick(rng, NAMES), p = pick(rng, PAIRS), a = VAL[p[0][0]], b = VAL[p[0][1]];
    return { kind: 'spot', prompt: who + ' reads ' + rr(p[0]) + '. Tap the step where it goes wrong.', lines: [rr(p[0][0]) + ' is ' + a + ' and ' + rr(p[0][1]) + ' is ' + b + '.', rr(p[0][0]) + ' comes first, so add: ' + a + ' + ' + b + '.', rr(p[0]) + ' is ' + (a + b) + '.'], answer: 1,
      hint: 'Is the first letter smaller or bigger than the second one?', cue: 'Small before big means take away.', worked: rr(p[0][0]) + ' is smaller than ' + rr(p[0][1]) + ' and comes first, so take away: ' + b + ' − ' + a + ' = <b>' + p[1] + '</b>.', answerText: 'step 2', tag: 'adding instead of subtracting' };
  }

  /* ---------- lesson 4 (building big numbers) ---------- */
  function writeTens(rng) { var n = rint(rng, 11, 99), s = toRoman(n), parts = digitsOf(n); return { kind: 'roman', prompt: 'Write <b class="rn-r" style="font-size:1.3em">' + n + '</b> in Roman numerals.', paperPrompt: 'Write ' + n + ' in Roman numerals.', answer: s, hint: 'Split into tens and ones: ' + parts.join(' + ') + '. Write each part, then join them.', cue: 'Tens first, then ones.', worked: n + ' = ' + parts.join(' + ') + ' → ' + parts.map(toRoman).join(' + ') + ' = <b>' + s + '</b>', mistakes: writeMistakes(n, s) }; }
  function writeHundreds(rng) { var n = rint(rng, 101, 999), s = toRoman(n), parts = digitsOf(n); return { kind: 'roman', prompt: 'Write <b class="rn-r" style="font-size:1.3em">' + n + '</b> in Roman numerals.', paperPrompt: 'Write ' + n + ' in Roman numerals.', answer: s, hint: 'Split into hundreds, tens and ones: ' + parts.join(' + ') + '. Do each part on its own.', cue: 'Hundreds first, then tens, then ones.', worked: n + ' = ' + parts.join(' + ') + ' → ' + parts.map(toRoman).join(' + ') + ' = <b>' + s + '</b>', mistakes: writeMistakes(n, s) }; }
  var FACTS = [[1066, 'The Battle of Hastings was in'], [1666, 'The Great Fire of London was in'], [1805, 'The Battle of Trafalgar was in'], [1953, 'Queen Elizabeth II was crowned in'], [1966, 'England won the football World Cup in'], [1969, 'The first people walked on the Moon in'], [2012, 'London hosted the Olympic Games in'], [2023, 'King Charles III was crowned in']];
  function writeYear(rng) {
    var f = rng() < 0.6 ? pick(rng, FACTS) : [rint(rng, 1950, 2029), pick(rng, ['A film was made in', 'A television programme was made in'])], n = f[0], s = toRoman(n), parts = digitsOf(n);
    return { kind: 'roman', prompt: f[1] + ' <b>' + n + '</b>. Write the year in Roman numerals.', paperPrompt: f[1] + ' ' + n + '. Write the year in Roman numerals.', answer: s, hint: 'Split the year: ' + parts.join(' + ') + '. If a place is zero, skip it.', cue: 'Thousands, hundreds, tens, ones.', worked: n + ' = ' + parts.join(' + ') + ' → ' + parts.map(toRoman).join(' + ') + ' = <b>' + s + '</b>', mistakes: writeMistakes(n, s) };
  }
  function readBig(rng) {
    var n = pick(rng, [function () { return rint(rng, 100, 999); }, function () { return rint(rng, 1000, 2099); }])(), s = toRoman(n), parts = digitsOf(n);
    return { kind: 'number', decimal: false, prompt: 'What number is this?' + big(s), paperPrompt: 'What number is ' + s + '?', answer: n, hint: 'Find the take-away pairs first, then split the numeral into parts and add the parts.', cue: 'Split it into thousands, hundreds, tens and ones.', worked: 'Split ' + rr(s) + ': ' + parts.map(toRoman).join(' + ') + ' = ' + parts.join(' + ') + ' = <b>' + n + '</b>', mistakes: readMistakes(s, n) };
  }
  function spotBigPart(rng) {
    var who = pick(rng, NAMES), sc = pick(rng, [[400, 'CCCC', 'CD'], [90, 'LXXXX', 'XC'], [40, 'XXXX', 'XL'], [900, 'DCCCC', 'CM']]), th = rint(rng, 1, 2) * 1000, o = rint(rng, 1, 3), n = th + sc[0] + o;
    var parts = [th, sc[0], o], texts = [toRoman(th), sc[1], toRoman(o)];
    return { kind: 'spot', prompt: who + ' writes ' + n + ' by splitting it into parts. Tap the step that is wrong.', lines: parts.map(function (p, i) { return p + ' = ' + rr(texts[i]); }), answer: 1,
      hint: 'Count the same letter in a row in each part.', cue: 'Three in a row is the most.', worked: sc[0] + ' needs a take-away pair: <b>' + sc[2] + '</b>. So ' + n + ' = ' + rr(toRoman(n)) + '.', answerText: 'step 2', tag: 'four in a row (IIII)' };
  }
  function spotSplit(rng) {
    var who = pick(rng, NAMES), n, parts;
    do { n = rint(rng, 1111, 3888); parts = digitsOf(n); } while (parts.length < 4 || String(n).indexOf('4') > -1 || String(n).indexOf('9') > -1);
    var k = rint(rng, 1, 2), bad = parts.slice(); bad[k] = bad[k] / 10;
    return { kind: 'spot', prompt: who + ' writes ' + n + ' in Roman numerals. Tap the step where it goes wrong.', lines: [n + ' = ' + bad.join(' + '), 'In letters: ' + bad.map(function (p) { return rr(toRoman(p)); }).join(' + '), 'So ' + n + ' is ' + rr(bad.map(toRoman).join('')) + '.'], answer: 0,
      hint: 'Check the split. What is each digit really worth in its column?', cue: 'Is every part worth what its place says?', worked: n + ' = ' + parts.join(' + ') + '. Each digit is worth more in its column. So ' + n + ' is <b>' + toRoman(n) + '</b>.', answerText: 'step 1', tag: 'ignored place value' };
  }

  /* ---------- lesson 5 (sums and detective puzzles) ---------- */
  function sumGen(ops) {
    return function (rng) {
      var op = pick(rng, ops), a, b, r;
      if (op === '+') { a = rint(rng, 5, 60); b = rint(rng, 3, 40); r = a + b; }
      else if (op === '−') { a = rint(rng, 20, 80); b = rint(rng, 3, a - 3); r = a - b; }
      else if (op === '×') { a = rint(rng, 2, 12); b = rint(rng, 2, 9); r = a * b; }
      else { b = rint(rng, 2, 9); r = rint(rng, 2, 12); a = b * r; }
      var A = toRoman(a), B = toRoman(b), ans = toRoman(r), word = { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by' }[op];
      return { kind: 'roman', prompt: rr(A) + ' ' + op + ' ' + rr(B) + ' = ?<br><span class="muted" style="font-size:16px">Write the answer in Roman numerals.</span>', paperPrompt: A + ' ' + op + ' ' + B + ' = ? Write the answer in Roman numerals.', answer: ans,
        hint: 'Change both to our numbers, do the sum, then change the answer back.', cue: A + ' is ' + a + ' and ' + B + ' is ' + b + '. Now do the sum.',
        worked: A + ' = ' + a + ' and ' + B + ' = ' + b + '. ' + a + ' ' + op + ' ' + b + ' = ' + r + '. ' + r + ' = <b>' + ans + '</b>',
        mistakes: writeMistakes(r, ans).concat([{ test: function (v) { var s = norm(v); return s === A + B || s === B + A; }, tag: 'joined the numerals instead of doing the sum', say: 'Sticking the numerals together is not a sum. Change to numbers, calculate, then change back.' }]) };
    };
  }
  function detectiveGen(rng) {
    var p = pick(rng, PUZZLES), r = toRoman(p.n);
    return { kind: 'number', decimal: false, prompt: 'I am thinking of a number between ' + p.lo + ' and ' + p.hi + '. In Roman numerals it has <b>' + p.L + ' letters</b>' + (p.diff ? ' that are <b>all different</b>' : '') + '. What is my number?', paperPrompt: 'A number between ' + p.lo + ' and ' + p.hi + ' has ' + p.L + ' letters in Roman numerals' + (p.diff ? ', all different' : '') + '. What is it?', answer: p.n,
      hint: 'Write every Roman numeral from ' + p.lo + ' to ' + p.hi + '. Count the letters in each one. Keep only the ones that fit every clue.', cue: 'Write them all out, then cross off the ones that do not fit.',
      worked: 'Only ' + rr(r) + ' (' + p.n + ') has ' + p.L + ' letters' + (p.diff ? ' that are all different' : '') + ' in that range.',
      mistakes: [{ test: function (v) { return p.diff && +v >= p.lo && +v <= p.hi && toRoman(+v).length === p.L && !allDifferent(toRoman(+v)); }, tag: 'missed one clue (letters repeat)', say: 'That has the right number of letters, but a letter is repeated. Check the "all different" clue too.' }] };
  }
  function spotDetective(rng) {
    var who = pick(rng, NAMES), cand = [], n;
    for (n = 10; n <= 99; n++) { var r = toRoman(n); if (r.length === 4 && !allDifferent(r)) cand.push(n); }
    n = pick(rng, cand); var s = toRoman(n);
    return { kind: 'spot', prompt: who + ' says ' + rr(s) + ' has four letters that are all different. Tap the step that is wrong.', lines: [n + ' is ' + rr(s) + '.', 'The letters are ' + letterList(s) + '. That is four letters.', 'Every letter is different.'], answer: 2,
      hint: 'Look at the list of letters. Does any letter appear twice?', cue: 'Find a letter that is used twice.', worked: rr(s) + ' uses a letter twice, so the letters are <b>not</b> all different.', answerText: 'step 3', tag: 'did not check every clue' };
  }
  function spotSumBack(rng) {
    var who = pick(rng, NAMES), a, b, r;
    do { a = rint(rng, 5, 60); b = rint(rng, 3, 40); r = a + b; } while (!(r % 10 === 4 || r % 10 === 9 || Math.floor(r / 10) % 10 === 4 || Math.floor(r / 10) % 10 === 9) || r >= 100);
    return { kind: 'spot', prompt: who + ' works out ' + rr(toRoman(a)) + ' + ' + rr(toRoman(b)) + '. Tap the step that goes wrong.', lines: [rr(toRoman(a)) + ' = ' + a + ' and ' + rr(toRoman(b)) + ' = ' + b + '.', a + ' + ' + b + ' = ' + r + '.', 'So the answer is ' + rr(additiveForm(r)) + '.'], answer: 2,
      hint: 'Check how the answer is written. Are there four of the same letter in a row?', cue: 'Did the answer break a Roman rule?', worked: 'The sum is right, but ' + r + ' is written <b>' + toRoman(r) + '</b>. No four in a row: use a take-away pair.', answerText: 'step 3', tag: 'four in a row (IIII)' };
  }

  /* ---------- lesson 6 (number lines) ---------- */
  function jumpValue(rng) {
    var L = lineFor(rng, false);
    return { kind: 'number', decimal: false, prompt: lineDesc(L) + ' What is <b>one jump</b> worth?', paperPrompt: 'A number line goes from ' + toRoman(L.start) + ' to ' + toRoman(L.end) + ' in ' + L.jumps + ' equal jumps. What is one jump worth?', visual: nlSvg({ start: L.start, end: L.end, jumps: L.jumps }), answer: L.jump,
      hint: 'One jump = (end − start) ÷ number of jumps. Change both ends to numbers first.', cue: 'How far is it from the start to the end?',
      worked: toRoman(L.end) + ' = ' + L.end + ' and ' + toRoman(L.start) + ' = ' + L.start + '. (' + L.end + ' − ' + L.start + ') ÷ ' + L.jumps + ' = <b>' + L.jump + '</b>',
      mistakes: [{ test: function (v) { return +v === L.end / L.jumps; }, tag: 'forgot to subtract the start', say: 'You divided the end number. First take away the start to find the whole gap.' }, { test: function (v) { return +v === L.end - L.start; }, tag: 'forgot to divide by the jumps', say: 'That is the whole gap. Share it between the jumps.' }, { test: function (v) { return +v * (L.jumps + 1) === L.end - L.start; }, tag: 'counted marks not jumps', say: 'Count the jumps between the marks, not the marks themselves.' }] };
  }
  function readLine(half) {
    return function (rng) {
      var L = lineFor(rng, half), p = rint(rng, 1, L.jumps - 1) + (half ? 0.5 : 0), v = L.start + p * L.jump, ans = toRoman(v);
      return { kind: 'roman', prompt: 'Write the Roman numeral the arrow points to.' + (half ? ' <b>It is halfway between two marks.</b>' : ''), paperPrompt: 'A number line goes from ' + toRoman(L.start) + ' to ' + toRoman(L.end) + ' in ' + L.jumps + ' jumps. An arrow points ' + p + ' jumps from the start. Write its Roman numeral.', visual: nlSvg({ start: L.start, end: L.end, jumps: L.jumps, arrows: [p] }), answer: ans,
        hint: 'Find one jump first: (end − start) ÷ jumps. Count the jumps to the arrow' + (half ? ', and add half a jump.' : '.'), cue: 'What is one jump worth?',
        worked: 'One jump = (' + L.end + ' − ' + L.start + ') ÷ ' + L.jumps + ' = ' + L.jump + '. The arrow is ' + p + ' jumps along: ' + p + ' × ' + L.jump + ' = ' + p * L.jump + '. ' + L.start + ' + ' + p * L.jump + ' = ' + v + ' = <b>' + ans + '</b>',
        mistakes: writeMistakes(v, ans).concat([{ test: function (x) { return norm(x) === toRoman(L.start + (Math.ceil(p) + (half ? 0 : 1)) * L.jump) || (half && norm(x) === toRoman(L.start + Math.floor(p) * L.jump)); }, tag: half ? 'ignored the half jump' : 'counted the start mark as 1', say: half ? 'The arrow is halfway between two marks, so add half a jump.' : 'The start mark is jump 0, not jump 1.' }, { test: function (x) { return norm(x) === toRoman(p * L.jump); }, tag: 'forgot to add the start', say: 'That is only the jumps. Add the starting number too.' }]) };
    };
  }
  function placeLine(rng) { var L = lineFor(rng, false), k = rint(rng, 1, L.jumps - 1); return placeQuestion(L, k); }
  function spotMarks(rng) {
    var who = pick(rng, NAMES), L = lineFor(rng, false), p = rint(rng, 2, L.jumps - 1), v = L.start + p * L.jump;
    return { kind: 'spot', prompt: lineDesc(L) + ' ' + who + ' reads the arrow. Tap the step that goes wrong.', visual: nlSvg({ start: L.start, end: L.end, jumps: L.jumps, arrows: [p] }), lines: ['One jump is ' + L.jump + '.', 'I count the marks: ' + rr(toRoman(L.start)) + ' is 1, then 2, 3 … the arrow is at mark ' + (p + 1) + '.', (p + 1) + ' × ' + L.jump + ' = ' + (p + 1) * L.jump + ', so ' + rr(toRoman(L.start + (p + 1) * L.jump)) + '.'], answer: 1,
      hint: 'Is the start mark jump 1 or jump 0?', cue: 'Count the jumps, not the marks.', worked: 'The start mark is jump 0. The arrow is ' + p + ' jumps along: ' + L.start + ' + ' + p * L.jump + ' = ' + v + ' = <b>' + toRoman(v) + '</b>.', answerText: 'step 2', tag: 'counted marks not jumps' };
  }
  function spotJump(rng) {
    var who = pick(rng, NAMES), L = lineFor(rng, false);
    return { kind: 'spot', prompt: who + ' finds one jump on this number line. Tap the step that goes wrong.', visual: nlSvg({ start: L.start, end: L.end, jumps: L.jumps }), lines: [rr(toRoman(L.start)) + ' is ' + L.start + ' and ' + rr(toRoman(L.end)) + ' is ' + L.end + '.', 'One jump is ' + L.end + ' ÷ ' + L.jumps + ' = ' + (L.end / L.jumps) + '.', 'There are ' + L.jumps + ' jumps.'], answer: 1,
      hint: 'The line does not start at 0. How far is it from the start mark to the end mark?', cue: 'Take the start away first.', worked: 'First find the gap: ' + L.end + ' − ' + L.start + ' = ' + (L.end - L.start) + '. Then ' + (L.end - L.start) + ' ÷ ' + L.jumps + ' = <b>' + L.jump + '</b>.', answerText: 'step 2', tag: 'forgot to subtract the start' };
  }

  /* ---------- bonus: invent a space number system ---------- */
  function spaceBonus(host, done) {
    var OPTS = { I: ['⭐', '🔹', '🟡', '🍀'], V: ['🌙', '🔺', '🟢', '🍄'], X: ['🪐', '🔷', '🔵', '🌀'], L: ['☄️', '⬛', '🟣', '🔥'], C: ['👽', '💎', '🔴', '🛸'] }, KEYS = ['I', 'V', 'X', 'L', 'C'];
    var pickd = { I: '⭐', V: '🌙', X: '🪐', L: '☄️', C: '👽' }, stage = 'pick', tasks = [], ti = 0, written = '', misses = 0;
    function space(n) { return toRoman(n).split('').map(function (l) { return pickd[l]; }).join(''); }
    function draw() {
      if (stage === 'pick') {
        host.innerHTML = '<p>Pick a symbol for each number. Your planet follows the Roman rules: add when big comes first, take away with small before big, never four in a row.</p>' + KEYS.map(function (k) { return '<div class="rn-fieldrow"><b style="min-width:70px;text-align:right">' + VAL[k] + ' =</b>' + OPTS[k].map(function (e) { return '<button type="button" class="rn-chip rn-sym' + (pickd[k] === e ? ' sel' : '') + '" data-k="' + k + '" data-e="' + e + '" aria-label="Symbol ' + e + ' for ' + VAL[k] + '">' + e + '</button>'; }).join('') + '</div>'; }).join('') + '<p class="rn-msg muted">Try it: 47 on your planet is</p><div class="rn-space">' + space(47) + '</div><div class="actions"><button type="button" class="primary go">Start writing space numbers ➜</button></div>';
        [].forEach.call(host.querySelectorAll('.rn-sym'), function (b) { b.onclick = function () { pickd[b.getAttribute('data-k')] = b.getAttribute('data-e'); draw(); }; });
        host.querySelector('.go').onclick = function () {
          var ns = []; while (ns.length < 3) { var v = rint(Math.random, 6, 79); if (ns.indexOf(v) < 0) ns.push(v); }
          var a = rint(Math.random, 8, 39), b = rint(Math.random, 6, 38);
          tasks = ns.map(function (n) { return { n: n, text: 'Write <b>' + n + '</b> on your planet.' }; }).concat([{ n: a + b, text: 'Space sum: <span class="rn-space" style="font-size:30px">' + space(a) + ' + ' + space(b) + ' = ?</span><br><span class="muted" style="font-size:16px">(' + a + ' + ' + b + '. Write the answer in space symbols.)</span>' }]);
          stage = 'write'; ti = 0; written = ''; misses = 0; draw();
        };
        return;
      }
      var t = tasks[ti];
      host.innerHTML = '<p class="muted">' + (ti < 3 ? 'Number ' + (ti + 1) + ' of 3' : 'Last one: a sum!') + '</p><p>' + t.text + '</p><div class="rn-space" aria-live="polite">' + (written ? written.split('').map(function (l) { return pickd[l]; }).join('') : '…') + '</div><div class="rn-fieldrow">' + KEYS.map(function (k) { return '<button type="button" class="key rn-sym" data-k="' + k + '" aria-label="Symbol for ' + VAL[k] + '">' + pickd[k] + '</button>'; }).join('') + '<button type="button" class="key back rn-sym" data-k="⌫" aria-label="Delete">⌫</button></div><div class="actions"><button type="button" class="primary chk"' + (written ? '' : ' disabled') + '>Check ✔</button></div><p class="rn-msg" aria-live="polite"></p>';
      [].forEach.call(host.querySelectorAll('.rn-sym'), function (b) { b.onclick = function () { var k = b.getAttribute('data-k'); if (k === '⌫') written = written.slice(0, -1); else if (written.length < 12) written += k; draw(); }; });
      host.querySelector('.chk').onclick = function () {
        if (written === toRoman(t.n)) {
          NA.sound.good(); ti++; written = ''; misses = 0;
          if (ti >= tasks.length) { stage = 'done'; host.innerHTML = '<p class="rn-msg">🎉 You wrote three numbers and solved a sum in your own number system!</p><div class="rn-space">' + space(12) + ' + ' + space(7) + ' = ' + space(19) + '</div>' + NA.buddy('Adding with symbols is tricky. That is why our numbers have <b>place value</b> and a <b>zero</b>. Could you invent a symbol for zero on your planet?'); done('You invented a number system for a whole planet!'); return; }
          draw();
        } else {
          misses++; var m = host.querySelector('.rn-msg');
          m.innerHTML = 'Not quite. Split ' + t.n + ' into tens and ones, and remember: never four the same in a row.' + (misses >= 2 ? '<br>Peek: ' + t.n + ' is ' + space(t.n) + '.' : '');
        }
      };
    }
    draw();
  }

  /* ---------- the world ---------- */
  NA.world({
    id: 'roman', order: 3, title: 'Roman Road', icon: 'temple', emoji: '🏛️', colour: 'sun', summary: 'Numbers made of letters', garden: ['🏺', '🛡️', '🏛️', '🦅', '⚔️', '🏟️'],
    intro: 'About 2,000 years ago the people of <b>Ancient Rome</b> wrote numbers with <b>letters</b>. Learn the 7 letters and three rules, and you can read and write any Roman number! 🏛️',
    lessons: [
      { id: 'letters', title: 'The seven letters', intro: 'Long ago the Romans wrote numbers with <b>letters</b>. You still see them on clocks and in films today! Let\'s meet the seven letters they used.', icon: '🏺', goal: 'Know what the seven Roman letters are worth', can: 'say what all seven Roman letters are worth', badge: { icon: '🏺', name: 'Letter Keeper' },
        explain: 'what I, V, X, L, C, D and M are worth, and the silly sentence that helps you remember them.',
        learn: [
          { title: 'Numbers made of letters', html: '<p>The Romans did not write 1, 2, 3. They used <b>letters</b>. We call them <b>Roman numerals</b>.</p><p>They had <b>no zero</b>, and no place value like ours. Just <b>7 letters</b>, added and taken away to make every number.</p>' + NA.buddy('You have seen them on clocks! Many clockmakers write 4 as IIII. Look at this one.'), mount: clock },
          { title: 'Meet the 7 letters', html: '<p><b>Tap each card</b> to turn it over and see what the letter is worth.</p>', mount: flipCards },
          { title: 'A silly sentence', html: '<p>The letters go from smallest to biggest in this order:</p><div class="rule" style="text-align:center"><b>I V X L C D M</b></div><p>Remember it with: <b>I V</b>alue <b>X</b>ylophones <b>L</b>ike <b>C</b>ows <b>D</b>o <b>M</b>ilk.</p>', try: orderLetters },
          { title: 'Letter to number', html: '<p>Each letter is worth one number. <b>I</b> is 1, <b>V</b> is 5, <b>X</b> is 10, <b>L</b> is 50, <b>C</b> is 100, <b>D</b> is 500 and <b>M</b> is 1000.</p>', try: letterValue }
        ],
        realWorld: '<p>🎬 The year at the end of films and television programmes, 🕰️ clocks, 📖 book chapters, and 👑 kings and queens: <b>King Henry VIII</b> (Henry the Eighth), <b>Queen Elizabeth II</b> (Elizabeth the Second) and <b>King Charles III</b> (Charles the Third).</p>',
        worked: { problem: '<p>Which is worth more, <span class="rn-r">L</span> or <span class="rn-r">C</span>? How much more?</p>', steps: ['<span class="rn-r">L</span> is 50.', '<span class="rn-r">C</span> is 100.', '100 − 50 = <b>50 more</b>. C is worth more.'], why: { prompt: 'How can we remember that C is 100?', options: ['C is for "centum", like a century (100 years)', 'C is the third letter, so it is 3', 'C looks like a zero'], answer: 0, explain: 'Yes! "Centum" is Latin for 100.' } },
        practice: [letterValue, letterFor, orderLetters, spotLetter, letterFor], check: [letterValue, orderLetters, letterFor], need: 4 },

      { id: 'add', title: 'Add when big comes first', intro: 'When a big letter comes first, you just <b>add</b> the letters up: VI is 5 + 1 = 6. Today you will read and write numbers this way.', icon: '➕', goal: 'Read and write numbers that only add', can: 'read and write Roman numbers that use adding', badge: { icon: '➕', name: 'Adding Centurion' },
        explain: 'how to read XVI, and why the Romans never wrote VV.',
        learn: [
          { title: 'Rule 1: big then small? Add!', html: '<p>When the letters go from <b>biggest to smallest</b>, left to right, <b>add them all up</b>. Tap an example.</p>', mount: addDemo, try: readAdd },
          { title: 'Writing by adding', html: '<p>To write a number, <b>split it</b> into tens and ones (and hundreds). Write each part, biggest first.</p><div class="rule">27 = 20 + 7 → <span class="rn-r">XX</span> + <span class="rn-r">VII</span> = <span class="rn-r">XXVII</span></div>', try: writeAdd },
          { title: 'Rule 3: never more than three', html: '<p>You can repeat <b>I, X, C and M</b> up to <b>three times</b>: <span class="rn-r">III</span> = 3, <span class="rn-r">XXX</span> = 30, <span class="rn-r">CCC</span> = 300.</p><p><b>V, L and D</b> are <b>never</b> repeated. <span class="rn-r">VV</span> would just be <span class="rn-r">X</span>!</p>' + NA.buddy('So how do we write 4? Four I\'s is too many. The next lesson has a clever trick.'), try: spotRepeat }
        ],
        realWorld: '<p>🎬 A film made in <span class="rn-r">MMXV</span>? Add: 1000 + 1000 + 10 + 5 = 2015. 📖 Chapter <span class="rn-r">XXVII</span> in a book is chapter 27.</p>',
        worked: { problem: '<p>Write <b>27</b> in Roman numerals.</p>', steps: ['Split: 27 = 20 + 7.', '20 is <span class="rn-r">XX</span> and 7 is <span class="rn-r">VII</span>.', 'Join, biggest first: <span class="rn-r">XXVII</span>.', 'Check: 10 + 10 + 5 + 1 + 1 = 27 ✔'], why: { prompt: 'Why is 7 written VII and not VVII?', options: ['7 is 5 + 1 + 1, so V then two I\'s', 'V can be repeated twice', 'Because 7 is odd'], answer: 0 } },
        practice: [readAdd, writeAdd, spotRepeat, orderNumerals(1), writeAdd], check: [readAdd, writeAdd, orderNumerals(1)], need: 4 },

      { id: 'takeaway', title: 'Take away pairs', intro: 'Here is the clever Roman trick: when a small letter comes <b>before</b> a bigger one, you take it away. IV is 5 − 1 = 4. Today you will learn the six take-away pairs.', icon: '➖', goal: 'Use IV, IX, XL, XC, CD and CM', can: 'read and write the six take-away pairs', badge: { icon: '➖', name: 'Pair Spotter' },
        explain: 'why 4 is IV and not IIII, and why 49 is XLIX and not IL.',
        learn: [
          { title: 'Rule 2: small before big? Take away!', html: '<p>No more than three in a row, so 4 cannot be IIII. Instead, a <b>small letter just before a big one</b> means <b>take the small one away</b>.</p><div class="rn-demo"><span class="rn-rl" style="background:var(--soft-pink)">I</span><span class="rn-rl" style="background:var(--soft-blue)">V</span> = 5 − 1 = <b>4</b></div><p>There are only <b>six</b> pairs. Tap them all.</p>', mount: pairCards, try: pairValue },
          { title: 'Who can sneak in front?', html: '<p>Only <b>I, X and C</b> can sneak in front. And only before the <b>next two letters up</b>:</p><div class="rule"><b>I</b> before V or X<br><b>X</b> before L or C<br><b>C</b> before D or M</div><p>So 49 is <b>not</b> <span class="rn-r">IL</span>. Split it: 40 + 9 = <span class="rn-r">XL</span> + <span class="rn-r">IX</span> = <span class="rn-r">XLIX</span>.</p>', try: spotInvalidPair },
          { title: 'The Roman reader', html: '<p>Tap letters to build a numeral. The reader explains it step by step: small before big takes away, otherwise it adds.</p>', mount: reader, try: readSub },
          { title: 'Writing with pairs', html: '<p>Split the number, then write each part. If a part is 4 or 9 (or 40, 90, 400, 900), use a pair.</p><div class="rule">34 = 30 + 4 → <span class="rn-r">XXX</span> + <span class="rn-r">IV</span> = <span class="rn-r">XXXIV</span></div>', try: writeSub }
        ],
        realWorld: '<p>🎬 A film from <span class="rn-r">MCMXCIX</span>? Split it: M + CM + XC + IX = 1999. 👑 King George <span class="rn-r">IV</span> and Louis <span class="rn-r">XIV</span> of France.</p>',
        worked: { problem: '<p>Write <b>49</b> in Roman numerals.</p>', steps: ['Split: 49 = 40 + 9.', '40 is <span class="rn-r">XL</span> (50 − 10). 9 is <span class="rn-r">IX</span> (10 − 1).', 'Join: <span class="rn-r">XLIX</span>.', 'Not <span class="rn-r">IL</span>: I can only go before V or X.'], why: { prompt: 'Why can we not write 49 as IL?', options: ['I may only go before V or X', 'L cannot be used with I', 'Because 49 is odd'], answer: 0 } },
        practice: [pairValue, readSub, writeSub, spotWriteFour, spotInvalidPair, spotReadAdd, writeSub], check: [pairValue, readSub, writeSub, orderNumerals(2)], need: 4 },

      { id: 'big', title: 'Building big numbers', intro: 'With C, D and M you can write big numbers, all the way to 3999! Today you will build big Roman numbers one place at a time.', icon: '🏛️', goal: 'Write and read numbers up to 3999', can: 'write and read big Roman numbers, even years', badge: { icon: '🏛️', name: 'Year Builder' },
        explain: 'how you split 1994 into thousands, hundreds, tens and ones to write it in Roman numerals.',
        learn: [
          { title: 'The number machine', html: '<p>Here is the secret for <b>any</b> number: <b>split it into thousands, hundreds, tens and ones</b>, change each part, then stick them together. Slide the slider!</p>', mount: machine, try: writeTens },
          { title: 'Hundreds', html: '<p>Hundreds use <b>C, D and M</b>, with the same rules.</p><div class="rule">300 = <span class="rn-r">CCC</span> · 400 = <span class="rn-r">CD</span> · 600 = <span class="rn-r">DC</span> · 900 = <span class="rn-r">CM</span></div>', try: writeHundreds },
          { title: 'Years', html: '<p>A year has thousands, hundreds, tens and ones. <b>Skip any place that is zero</b>: 1066 has no hundreds.</p><div class="rule">1066 = 1000 + 60 + 6 → <span class="rn-r">M</span> + <span class="rn-r">LX</span> + <span class="rn-r">VI</span> = <span class="rn-r">MLXVI</span></div>', try: writeYear },
          { title: 'Reading big numerals', html: '<p>Reading is splitting the other way. Find the pairs first, then add the parts.</p><div class="rule"><span class="rn-r">MCMXCIV</span> = M + CM + XC + IV = 1000 + 900 + 90 + 4 = 1994</div>', try: readBig }
        ],
        realWorld: '<p>🎬 The end of a film or television programme shows the year in Roman numerals. 👑 King Charles III was crowned in <span class="rn-r">MMXXIII</span>. Queen Elizabeth II was crowned in <span class="rn-r">MCMLIII</span>.</p>',
        worked: { problem: '<p>Write <b>1994</b> in Roman numerals.</p>', steps: ['Split: 1000 + 900 + 90 + 4.', '1000 = <span class="rn-r">M</span>, 900 = <span class="rn-r">CM</span>, 90 = <span class="rn-r">XC</span>, 4 = <span class="rn-r">IV</span>.', 'Join: <span class="rn-r">MCMXCIV</span>.'], why: { prompt: 'Why do we split into thousands, hundreds, tens and ones?', options: ['Each part has its own Roman numeral', 'It makes the number smaller', 'Because Romans liked fours'], answer: 0 } },
        practice: [writeTens, writeHundreds, writeYear, readBig, spotBigPart, spotSplit, readBig], check: [writeHundreds, readBig, writeYear, orderNumerals(3)], need: 4 },

      { id: 'sums', title: 'Roman sums and detective puzzles', intro: 'Time to be a Roman detective! 🔎 Today you will do sums with Roman numerals and solve puzzles with them.', icon: '🔍', goal: 'Do sums with Roman numerals and solve clue puzzles', can: 'do sums with Roman numerals and solve numeral detective puzzles', badge: { icon: '🔍', name: 'Numeral Detective' },
        explain: 'the three steps for a Roman sum, and how you find a number from clues.',
        learn: [
          { title: 'Roman sums: change, sum, change back', html: '<p>Adding in Roman numerals is hard. Even the Romans used counting boards! The easy way has <b>three steps</b>:</p><ol><li><b>Change</b> each numeral into our numbers.</li><li><b>Do the sum</b> the normal way.</li><li><b>Change the answer back</b> into Roman numerals.</li></ol>', mount: sumMachine, try: sumGen(['+', '−']) },
          { title: 'Times and divide', html: '<p>It works for <b>×</b> and <b>÷</b> too. Change, calculate, change back.</p>', try: sumGen(['×', '÷']) },
          { title: 'The detective method', html: '<p>A puzzle gives <b>clues</b>: "four letters" or "all the letters are different". The method:</p><ol><li><b>Write out every number</b> the clues allow.</li><li>For each one, <b>count the letters</b> and look for a repeated letter.</li><li><b>Keep only</b> the ones that fit <b>all</b> the clues.</li></ol><p>Try the detective table.</p>', mount: detective, try: detectiveGen }
        ],
        realWorld: '<p>🕵️ Detectives and codebreakers use the same idea: list every possibility, then cross off the ones that break a clue.</p>',
        worked: { problem: '<p><span class="rn-r">XIV</span> + <span class="rn-r">XXVI</span> = ?</p>', steps: ['Change: <span class="rn-r">XIV</span> = 14 and <span class="rn-r">XXVI</span> = 26.', 'Sum: 14 + 26 = 40.', 'Change back: 40 = <span class="rn-r">XL</span>.'], why: { prompt: 'Why do we change to our numbers first?', options: ['Adding Roman letters directly is very hard', 'Roman numerals cannot be added at all', 'Because the answer is always smaller'], answer: 0 } },
        practice: [sumGen(['+', '−']), detectiveGen, spotSumBack, sumGen(['+', '−', '×', '÷']), spotDetective, detectiveGen], check: [sumGen(['+', '−', '×', '÷']), detectiveGen, sumGen(['+', '−'])], need: 4 },

      { id: 'lines', title: 'Roman number lines', intro: 'Roman numerals can go on a number line too. Today you will find where they sit and count along the line.', icon: '📏', goal: 'Read Roman numerals on a number line', can: 'read and place Roman numerals on a number line, even halfway marks', badge: { icon: '📏', name: 'Line Walker' },
        explain: 'how you work out what one jump is worth, and what to do with an arrow halfway between two marks.',
        learn: [
          { title: 'What is one jump worth?', html: '<p>When only the ends are labelled, first find <b>what each jump is worth</b>:</p><div class="rule" style="text-align:center"><b>one jump = (end − start) ÷ number of jumps</b></div><p>Tap the marks to explore.</p>', mount: lineExplorer, try: jumpValue },
          { title: 'Read an arrow', html: '<p>Count the jumps from the start. The start mark is <b>jump 0</b>. Then <b>start + jumps × jump size</b>.</p>', try: readLine(false) },
          { title: 'Halfway arrows', html: '<p>If an arrow points <b>halfway between</b> two marks, add <b>half a jump</b>.</p>', try: readLine(true) },
          { title: 'Place a mark', html: '<p>Now go the other way. Work out the jump size, count the jumps to the number you are given, and tap the mark.</p>', try: placeLine }
        ],
        realWorld: '<p>📏 Rulers, thermometers and timelines only label some marks. You work out the rest the same way.</p>',
        worked: { problem: '<p>A line goes from <span class="rn-r">L</span> to <span class="rn-r">C</span> in 25 jumps. An arrow is 7 jumps along. What numeral is it?</p>', visual: nlSvg({ start: 50, end: 100, jumps: 25, arrows: [7] }), steps: ['L = 50 and C = 100.', 'One jump = (100 − 50) ÷ 25 = 2.', '7 jumps × 2 = 14.', '50 + 14 = 64 = <span class="rn-r">LXIV</span>.'], why: { prompt: 'Why do we divide by the number of jumps?', options: ['To share the gap equally between the jumps', 'To change it into Roman numerals', 'Because 25 is a big number'], answer: 0 } },
        practice: [jumpValue, readLine(false), readLine(true), placeLine, spotMarks, spotJump, readLine(true)], check: [jumpValue, readLine(false), readLine(true), placeLine], need: 4 }
    ],
    worksheet: {
      title: 'Worksheet page 15', intro: 'These are the real questions from page 15. You have practised every one of them!',
      items: [
        function () { return Object.assign({ label: 'Page 15 · Q1 (a)', kind: 'roman', prompt: rr('VI') + ' + ' + rr('IV') + ' = ?  <span class="muted" style="font-size:16px">Answer in Roman numerals.</span>', paperPrompt: 'VI + IV = ? Answer in Roman numerals.', answer: 'X', remind: 'Change to our numbers, do the sum, change back.', hint: 'VI is 6 and IV is 4. Add them, then change the answer back.', worked: '6 + 4 = 10 = <b>X</b>.' }); },
        function () { return { label: 'Page 15 · Q1 (b)', kind: 'roman', prompt: rr('LV') + ' − ' + rr('XXII') + ' = ?  <span class="muted" style="font-size:16px">Answer in Roman numerals.</span>', paperPrompt: 'LV − XXII = ? Answer in Roman numerals.', answer: 'XXXIII', remind: 'Change to our numbers, do the sum, change back.', hint: 'LV is 55 and XXII is 22.', worked: '55 − 22 = 33 = <b>XXXIII</b>.', mistakes: writeMistakes(33, 'XXXIII') }; },
        function () { return { label: 'Page 15 · Q1 (c)', kind: 'roman', prompt: rr('XX') + ' × ' + rr('V') + ' = ?  <span class="muted" style="font-size:16px">Answer in Roman numerals.</span>', paperPrompt: 'XX × V = ? Answer in Roman numerals.', answer: 'C', remind: 'Change to our numbers, do the sum, change back.', hint: 'XX is 20 and V is 5.', worked: '20 × 5 = 100 = <b>C</b>.' }; },
        function () { return { label: 'Page 15 · Q1 (d)', kind: 'roman', prompt: rr('XXIV') + ' ÷ ' + rr('III') + ' = ?  <span class="muted" style="font-size:16px">Answer in Roman numerals.</span>', paperPrompt: 'XXIV ÷ III = ? Answer in Roman numerals.', answer: 'VIII', remind: 'Change to our numbers, do the sum, change back.', hint: 'XXIV is 24 and III is 3.', worked: '24 ÷ 3 = 8 = <b>VIII</b>.', mistakes: writeMistakes(8, 'VIII') }; },
        function () {
          var q = multiField({ labels: ['Marcus could be', 'or'], answers: MARCUS, suffix: 'years old' });
          return Object.assign(q, { label: 'Page 15 · Q2', prompt: 'Marcus says: "My age in Roman numerals uses <b>four letters that are all different</b>. I am <b>between 40 and 50</b>." How old could Marcus be? Write <b>both</b> answers.', paperPrompt: 'Marcus says his age in Roman numerals uses four letters that are all different, and he is between 40 and 50. How old could he be? Give both answers.', answerText: MARCUS.join(' or '), remind: 'Write out every numeral from 40 to 50. Keep the ones with four letters and no letter twice.', hint: 'Write XL, XLI, XLII … L. Count the letters in each. Does any letter appear twice?',
            worked: MARCUS.map(function (n) { return rr(toRoman(n)) + ' = ' + n; }).join(' and ') + '. ' + rr('XLIX') + ' has four letters but uses X twice.' });
        },
        function () {
          var q = multiField({ labels: ['Left arrow', 'Right arrow'], answers: ['LXIV', 'XCV'], roman: true, ordered: true });
          return Object.assign(q, { label: 'Page 15 · Q3', prompt: 'Write the Roman numerals marked by the two arrows. The right arrow is <b>halfway between two marks</b>.', visual: nlSvg({ start: 50, end: 100, jumps: 25, arrows: [7, 22.5] }), paperPrompt: 'A number line goes from L to C in 25 jumps. Write the Roman numerals marked by an arrow 7 jumps from L and an arrow 22 and a half jumps from L.', answerText: 'LXIV, XCV', remind: 'One jump = (end − start) ÷ number of jumps. L is 50 and C is 100.', hint: 'C − L = 50, and there are 25 jumps. How much is one jump? Count the jumps from L.',
            worked: 'One jump = (100 − 50) ÷ 25 = 2. Left: 7 × 2 = 14, 50 + 14 = 64 = <b>LXIV</b>. Right: 22½ × 2 = 45, 50 + 45 = 95 = <b>XCV</b>.' });
        }
      ]
    },
    bonus: [
      { id: 'space', title: 'Invent a space number system 👽', intro: 'You have landed on a new planet! Choose a symbol for each number. Your planet uses the Roman rules, but with your symbols. Write three numbers and solve one space sum.', mount: spaceBonus }
    ]
  });
})();
