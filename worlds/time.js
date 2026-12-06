/* Clock Tower: KS2 time (Year 3 and Year 4 programmes of study, Measurement).
   Y3: tell the time on an analogue clock, including Roman numerals I to XII, to the nearest minute; a.m./p.m., noon, midnight;
   12- and 24-hour clocks; seconds in a minute, days in each month, year and leap year; compare durations.
   Y4: convert between analogue and digital 12- and 24-hour clocks; convert hours to minutes, minutes to seconds,
   years to months, weeks to days. */
(function () {
  var U = NA.util, rint = U.rint, pick = U.pick;
  var NAMES = ['Dinah', 'Sam', 'Priya', 'Leo', 'Amara', 'Finn', 'Isla', 'Kai'];
  var ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var MWORD = { 5: 'five', 10: 'ten', 15: 'quarter', 20: 'twenty', 25: 'twenty-five', 30: 'half' };
  // Time keypads. The checker ignores ':' and leading zeros, so typing "730" on a keyboard also works.
  var TK = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ':', '0', '⌫'];
  var TKAP = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ':', '0', '⌫', 'am', 'pm'];

  /* ---------- styles (scoped with tm-) ---------- */
  if (!document.getElementById('tm-style')) {
    var st = document.createElement('style'); st.id = 'tm-style';
    st.textContent = [
      '.tm-face{display:flex;justify-content:center;touch-action:none;cursor:pointer;user-select:none;-webkit-user-select:none}',
      '.tm-read{text-align:center;margin:6px 0;font-size:20px;font-weight:700}',
      '.tm-dig{display:inline-block;font:700 26px ui-monospace,Menlo,Consolas,monospace;background:var(--ink);color:var(--surface);padding:2px 12px;border-radius:10px;letter-spacing:1px;margin:2px 4px}',
      '.tm-words{display:block;font-family:"Fredoka",sans-serif;font-size:24px;margin-bottom:4px}',
      '.tm-msg{text-align:center;font-weight:700;min-height:1.4em}',
      '.tm-btns{flex-wrap:wrap;justify-content:center;gap:8px}',
      '.tm-pair{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}',
      '.tm-pair .tm-cap{text-align:center;font-weight:700}',
      '.tm-arrow{font-size:28px;color:var(--muted)}',
      '.tm-list{text-align:center;color:var(--muted)}',
      '.tm-table{border-collapse:collapse;margin:8px auto}',
      '.tm-table td{border:2px solid var(--line);padding:6px 12px;font-weight:700}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- time helpers (t = minutes since midnight) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hour12(t) { var h = Math.floor(t / 60) % 12; return h === 0 ? 12 : h; }
  function fmt12(t) { return hour12(t) + ':' + pad(((t % 60) + 60) % 60); }
  function fmt24(t) { t = ((t % 1440) + 1440) % 1440; return pad(Math.floor(t / 60)) + ':' + pad(t % 60); }
  function isAm(t) { return ((t % 1440) + 1440) % 1440 < 720; }
  function ampm(t) { return isAm(t) ? 'a.m.' : 'p.m.'; }
  function words(t) {
    var m = t % 60, h = hour12(t), nx = hour12(t + 60);
    if (m === 0) return h + ' o\'clock';
    if (m <= 30) return (MWORD[m] || (m + (m === 1 ? ' minute' : ' minutes'))) + ' past ' + h;
    var k = 60 - m; return (MWORD[k] || (k + (k === 1 ? ' minute' : ' minutes'))) + ' to ' + nx;
  }
  function normT(v) { return String(v == null ? '' : v).toLowerCase().replace(/[^0-9ap]/g, '').replace(/^0+(?=\d)/, ''); }
  function eqT(s) { return function (v) { return normT(v) === normT(s); }; }
  function checkT(ans) { return function (v) { return normT(v) === normT(ans); }; }
  function dur(L) { var h = Math.floor(L / 60), m = L % 60; return (h ? h + (h === 1 ? ' hour' : ' hours') : '') + (h && m ? ' ' : '') + (m || !h ? m + ' minutes' : ''); }
  function vis(svg) { return '<div class="visual">' + svg + '</div>'; }
  function dig(s) { return '<span class="tm-dig">' + s + '</span>'; }
  // keep only the mistakes whose wrong answer differs from the right one
  function slips(ans, list) { return list.filter(function (m) { return m && !m.test(ans); }); }

  /* ---------- drawing ---------- */
  function xy(r, deg) { var a = deg * Math.PI / 180; return [(r * Math.sin(a)).toFixed(1), (-r * Math.cos(a)).toFixed(1)]; }
  // o: size, roman, fives (true, or a minute up to which the five-labels show), sector [m0, m1] in minutes, hands ('both'|'none')
  function clockSvg(t, o) {
    o = o || {};
    var S = o.size || 210, m = ((t % 60) + 60) % 60, out = o.fives != null && o.fives !== false, V = out ? 130 : 110;
    var svg = '<svg viewBox="-' + V + ' -' + V + ' ' + 2 * V + ' ' + 2 * V + '" width="' + S + '" height="' + S + '" role="img" aria-label="' + (o.hands === 'none' ? 'A clock face' : 'A clock showing ' + words(t)) + '">';
    svg += '<circle r="104" fill="var(--surface)" stroke="var(--ink)" stroke-width="5"/>';
    if (o.sector && o.sector[1] > o.sector[0]) {
      var a0 = o.sector[0] * 6, a1 = Math.min(o.sector[1], o.sector[0] + 60) * 6;
      if (a1 - a0 >= 360) svg += '<circle r="96" fill="var(--soft-violet)"/>';
      else { var p0 = xy(96, a0), p1 = xy(96, a1); svg += '<path d="M0 0 L' + p0.join(' ') + ' A96 96 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p1.join(' ') + ' Z" fill="var(--soft-violet)"/>'; }
    }
    for (var i = 0; i < 60; i++) { var big = i % 5 === 0, q = xy(big ? 86 : 91, i * 6), r = xy(98, i * 6); svg += '<line x1="' + q[0] + '" y1="' + q[1] + '" x2="' + r[0] + '" y2="' + r[1] + '" stroke="var(--ink)" stroke-width="' + (big ? 3 : 1.2) + '"/>'; }
    for (var k = 1; k <= 12; k++) {
      var p = xy(70, k * 30);
      svg += o.roman ? '<text x="' + p[0] + '" y="' + (+p[1] + 6) + '" text-anchor="middle" font-family="Georgia,serif" font-size="17" font-weight="700" fill="var(--ink)">' + ROMAN[k % 12] + '</text>'
        : '<text x="' + p[0] + '" y="' + (+p[1] + 7) + '" text-anchor="middle" font-size="21" font-weight="700" fill="var(--ink)">' + k + '</text>';
      var upto = o.fives === true ? 60 : (typeof o.fives === 'number' ? o.fives : -1);
      if (k * 5 <= upto) { var f = xy(118, k * 30); svg += '<text x="' + f[0] + '" y="' + (+f[1] + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="var(--blue)">' + (k === 12 ? '0' : k * 5) + '</text>'; }
    }
    if (o.hands !== 'none') {
      var hh = xy(48, ((t % 720) + 720) % 720 / 2), mm = xy(82, m * 6);
      svg += '<line x1="0" y1="0" x2="' + hh[0] + '" y2="' + hh[1] + '" stroke="var(--ink)" stroke-width="10" stroke-linecap="round"/>';
      svg += '<line x1="0" y1="0" x2="' + mm[0] + '" y2="' + mm[1] + '" stroke="var(--blue)" stroke-width="6" stroke-linecap="round"/>';
      svg += '<circle r="7" fill="var(--ink)"/>';
    }
    return svg + '</svg>';
  }
  // a.m./p.m. bar for the whole day, with a marker at t
  function dayBar(t) {
    var W = 300, x = 10 + (((t % 1440) + 1440) % 1440) / 1440 * W;
    var svg = '<svg viewBox="0 0 320 74" width="320" role="img" aria-label="The day from midnight to midnight, marker at ' + fmt24(t) + '">';
    svg += '<rect x="10" y="14" width="150" height="26" fill="var(--soft-blue)" stroke="var(--ink)" stroke-width="2"/><rect x="160" y="14" width="150" height="26" fill="var(--soft-sun)" stroke="var(--ink)" stroke-width="2"/>';
    svg += '<text x="85" y="32" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">a.m.</text><text x="235" y="32" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">p.m.</text>';
    [[0, 'midnight'], [12, 'noon'], [24, 'midnight']].forEach(function (p) { var px = 10 + p[0] / 24 * W; svg += '<text x="' + px + '" y="56" text-anchor="' + (p[0] === 0 ? 'start' : p[0] === 24 ? 'end' : 'middle') + '" font-size="12" fill="var(--muted)">' + p[1] + '</text>'; });
    [6, 18].forEach(function (h) { var px = 10 + h / 24 * W; svg += '<line x1="' + px + '" y1="40" x2="' + px + '" y2="46" stroke="var(--ink)" stroke-width="2"/>'; });
    svg += '<path d="M' + x + ' 12 l-7 -10 h14 Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.5"/><line x1="' + x + '" y1="12" x2="' + x + '" y2="42" stroke="var(--accent)" stroke-width="3"/>';
    return svg + '</svg>';
  }
  function pairSvg(s, e, capS, capE) {
    return '<div class="tm-pair"><div><div class="tm-cap">' + (capS || 'start') + '</div>' + clockSvg(s, { size: 130 }) + '</div><span class="tm-arrow">➜</span><div><div class="tm-cap">' + (capE || 'end') + '</div>' + clockSvg(e, { size: 130 }) + '</div></div>';
  }
  // A bar split into n equal boxes, each labelled
  function barModel(n, lab) {
    var w = Math.min(60, 300 / n), svg = '<svg viewBox="0 0 ' + (n * w + 4) + ' 44" width="' + (n * w + 4) + '" role="img" aria-label="' + n + ' boxes of ' + lab + '">';
    for (var i = 0; i < n; i++) svg += '<rect x="' + (2 + i * w) + '" y="4" width="' + w + '" height="36" fill="var(--soft-teal)" stroke="var(--ink)" stroke-width="2"/><text x="' + (2 + i * w + w / 2) + '" y="27" text-anchor="middle" font-size="' + (w < 40 ? 10 : 13) + '" font-weight="700" fill="var(--ink)">' + lab + '</text>';
    return svg + '</svg>';
  }
  // Knuckles: 4 knuckles (31 days) and 3 dips (30 days). hi = position to ring (0-6)
  function knuckleSvg(hi) {
    var svg = '<svg viewBox="0 0 300 96" width="300" role="img" aria-label="A fist: knuckles and the dips between them">';
    svg += '<path d="M14 80 V40 Q14 14 40 14 Q60 14 64 34 Q76 52 88 34 Q100 14 120 14 Q140 14 144 34 Q156 52 168 34 Q180 14 200 14 Q220 14 224 34 Q236 52 248 34 Q260 14 276 14 Q290 14 290 40 V80 Z" fill="var(--soft-sun)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>';
    var xs = [38, 76, 118, 156, 198, 236, 272];
    if (hi != null) svg += '<circle cx="' + xs[hi] + '" cy="' + (hi % 2 ? 46 : 22) + '" r="12" fill="none" stroke="var(--accent)" stroke-width="4"/>';
    xs.forEach(function (x, i) { svg += '<text x="' + x + '" y="72" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">' + (i % 2 ? '30' : '31') + '</text>'; });
    return svg + '</svg>';
  }
  var KPOS = [0, 1, 2, 3, 4, 5, 6, 0, 1, 2, 3, 4];

  /* ---------- interactive clock ---------- */
  // cfg: t, step, buttons [[minutes, label, isTry]], face (opts or fn(t)), readout fn(t), onChange(t, d, msgEl), noDrag
  function clockMount(host, cfg) {
    var t = cfg.t, step = cfg.step || 5, locked = false, drag = false;
    var btns = cfg.buttons || [[-60, '◀ 1 hour'], [-step, '◀ ' + step + ' min'], [step, step + ' min ▶'], [60, '1 hour ▶']];
    host.innerHTML = (cfg.top || '') + '<div class="tm-face"></div>' + (cfg.readout ? '<div class="tm-read" aria-live="polite"></div>' : '') +
      '<div class="actions tm-btns">' + btns.map(function (b, i) { return '<button type="button" class="pillbtn" data-i="' + i + '"' + (b[2] ? ' data-try' : '') + '>' + b[1] + '</button>'; }).join('') + '</div><p class="tm-msg" aria-live="polite"></p>';
    var face = host.querySelector('.tm-face'), read = host.querySelector('.tm-read'), msg = host.querySelector('.tm-msg');
    function draw() { face.innerHTML = clockSvg(t, typeof cfg.face === 'function' ? cfg.face(t) : cfg.face); if (read) read.innerHTML = cfg.readout(t); }
    function move(d) { if (locked || !d) return; t = ((t + d) % 1440 + 1440) % 1440; draw(); if (cfg.onChange) cfg.onChange(t, d, msg); }
    [].forEach.call(host.querySelectorAll('.tm-btns button'), function (b) { b.onclick = function () { move(btns[+b.getAttribute('data-i')][0]); }; });
    function at(e) {
      var svg = face.querySelector('svg'); if (!svg) return;
      var r = svg.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (dx * dx + dy * dy < 120) return;
      var a = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360, m = Math.round(a / 6 / step) * step % 60, d = m - t % 60;
      if (d > 30) d -= 60; if (d < -30) d += 60; move(d);
    }
    if (!cfg.noDrag) {
      face.title = 'Drag the long hand';
      face.addEventListener('pointerdown', function (e) { if (locked) return; drag = true; try { face.setPointerCapture(e.pointerId); } catch (x) {} at(e); e.preventDefault(); });
      face.addEventListener('pointermove', function (e) { if (drag) at(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { face.addEventListener(n, function () { drag = false; }); });
    }
    draw();
    return { get: function () { return t; }, set: function (x) { t = x; draw(); }, msg: msg, lock: function () { locked = true; [].forEach.call(host.querySelectorAll('.tm-btns button'), function (b) { b.disabled = true; }); } };
  }
  function readout12(t) { return '<span class="tm-words">' + words(t) + '</span>' + dig(fmt12(t)); }

  /* ---------- question builders ---------- */
  // Read an analogue clock and write the time in digits.
  function readQ(rng, t, o) {
    o = o || {};
    var roman = !!o.roman && rng() < 0.3, h = hour12(t), m = t % 60, nx = hour12(t + 60), ans = fmt12(t), fives = Math.floor(m / 5) * 5;
    var how = m === 0 ? 'The long hand is on 12, so it is o\'clock.' : m === 30 ? 'The long hand is on 6: half past (30 minutes).' : m === 15 ? 'The long hand is on 3: quarter past (15 minutes).' : m === 45 ? 'The long hand is on 9: quarter to, which is 45 minutes past.' : m % 5 === 0 ? 'Count in fives from 12 to the long hand: ' + m + ' minutes past.' : 'Count in fives to ' + fives + ', then on in ones to ' + m + '.';
    return { kind: 'text', keys: TK, prompt: 'What time does the clock show? Write it in digits.', visual: clockSvg(t, { roman: roman }), answer: ans, check: checkT(ans),
      hint: 'Short hand first: which hour has it just passed? Then the long hand: how many minutes past the hour?', cue: 'Short hand: the hour. Long hand: the minutes.',
      worked: 'The short hand has just passed <b>' + h + '</b>. ' + how + ' So it is ' + words(t) + ', written <b>' + ans + '</b>.' + (roman ? ' (On this clock ' + ROMAN[h % 12] + ' means ' + h + '.)' : '') + vis(clockSvg(t, { fives: true, roman: roman, size: 170 })),
      mistakes: slips(ans, [
        m % 5 === 0 && m > 0 ? { test: eqT(h + ':' + pad(m / 5)), tag: 'number on the clock as minutes', say: 'The long hand points to ' + (m / 5) + ', but each number on the clock is worth 5 minutes. ' + (m / 5) + ' × 5 = ' + m + '.' } : null,
        m > 0 ? { test: eqT(nx + ':' + pad(m)), tag: 'read the next hour', say: 'The short hand has not reached ' + nx + ' yet. Read the number it has just passed: ' + h + '.' } : null,
        m === 0 ? { test: eqT(h + ':12'), tag: 'number on the clock as minutes', say: 'Long hand on 12 means o\'clock: :00.' } : null
      ]) };
  }
  // Write a time said in words as digits.
  function wordsQ(t) {
    var h = hour12(t), m = t % 60, nx = hour12(t + 60), ans = fmt12(t);
    return { kind: 'text', keys: TK, prompt: 'Write <b>' + words(t) + '</b> in digits.', visual: clockSvg(t, { hands: 'none', size: 150 }), answer: ans, check: checkT(ans),
      hint: m > 30 ? '"To" means before the next hour. How many minutes past the hour is that?' : 'How many minutes past the hour is it?', cue: m > 30 ? 'To the hour: take it away from 60.' : 'Past the hour: count the minutes.',
      worked: m > 30 ? words(t) + ' is ' + (60 - m) + ' minutes <b>before</b> ' + nx + ' o\'clock. 60 − ' + (60 - m) + ' = ' + m + ', so it is ' + m + ' minutes past ' + h + ': <b>' + ans + '</b>.' : words(t) + ' is ' + m + ' minutes past ' + h + ': <b>' + ans + '</b>.',
      mistakes: slips(ans, [
        m > 30 ? { test: eqT(nx + ':' + pad(60 - m)), tag: 'to written as past', say: words(t) + ' is ' + (60 - m) + ' minutes BEFORE ' + nx + ', not after it.' } : null,
        m > 30 ? { test: eqT(nx + ':' + pad(m)), tag: 'read the next hour', say: 'Before ' + nx + ' o\'clock it is still ' + h + '-something.' } : null,
        m > 30 ? { test: eqT(h + ':' + pad(60 - m)), tag: 'to written as past', say: '"To" means count back from the next hour: 60 − ' + (60 - m) + ' = ' + m + ' minutes past.' } : null
      ]) };
  }
  // Move the hands to show a time (custom).
  function setQ(rng, t, step) {
    var target = t % 720, h = hour12(t), m = t % 60, nx = hour12(t + 60), start;
    do { start = rint(rng, 1, 12) * 60 + rint(rng, 0, 11) * 5; } while (start % 720 === target || Math.abs(start % 720 - target) < 20);
    var w = words(t), wrong = [];
    if (m > 30) { wrong.push({ v: (nx * 60 + 60 - m) % 720, tag: 'to set as past', say: '"' + w + '" is BEFORE ' + nx + ' o\'clock, so the long hand goes on the left side of the clock.' }); wrong.push({ v: (h * 60 + 60 - m) % 720, tag: 'to set as past', say: '"To" means count back from 12. The long hand goes ' + (60 - m) + ' minutes before 12.' }); }
    wrong.push({ v: (target + 60) % 720, tag: 'hour off by one', say: 'The long hand is right! Now check the short hand: which hour should it have just passed?' }, { v: (target + 660) % 720, tag: 'hour off by one', say: 'The long hand is right! Now check the short hand: it should be just past ' + h + '.' });
    return { kind: 'custom', prompt: 'Move the hands to show <b>' + w + '</b>. Drag the long hand round, or use the buttons.', paperPrompt: 'Draw the hands on a clock face to show ' + w + '.', answerText: w + ' (' + fmt12(t) + ')',
      selfTestValue: target, check: function (v) { return v === target; },
      mount: function (host, api) { var c = clockMount(host, { t: start, step: step || 5, onChange: function (x) { api.set(x % 720); } }); return { lock: c.lock }; },
      hint: m === 0 ? 'Long hand on 12. Then move the short hand to ' + h + '.' : 'Put the long hand on the minutes first (' + (m > 30 ? (60 - m) + ' minutes before 12' : m + ' minutes after 12') + '). Then wind the hours until the short hand is just past ' + h + '.',
      cue: m > 30 ? '"To": the long hand is on the left side.' : 'Long hand for the minutes first.',
      worked: w + ' = <b>' + fmt12(t) + '</b>. The long hand points to ' + (m === 0 ? '12' : (m / 5 === Math.round(m / 5) ? m / 5 : 'between ' + Math.floor(m / 5) + ' and ' + Math.ceil(m / 5)) + ' (' + m + ' minutes past)') + ', and the short hand is ' + (m === 0 ? 'on ' + h : 'just past ' + h) + '.' + vis(clockSvg(t, { size: 170, fives: true })),
      mistakes: wrong.filter(function (x) { return x.v !== target; }).map(function (x) { return { test: function (v) { return v === x.v; }, tag: x.tag, say: x.say }; }) };
  }

  /* lesson 1: o'clock and half past */
  function readOclock(rng) { return readQ(rng, rint(rng, 1, 12) * 60, {}); }
  function readHalf(rng) { return readQ(rng, rint(rng, 1, 12) * 60 + 30, {}); }
  function readHour(rng) { return readQ(rng, rint(rng, 1, 12) * 60 + pick(rng, [0, 30]), {}); }
  function spotHalf(rng) {
    var who = pick(rng, NAMES), h = rint(rng, 1, 11), t = h * 60 + 30;
    return { kind: 'spot', prompt: who + ' reads this clock. Tap the step where it goes wrong.', visual: clockSvg(t, {}), lines: ['The long hand points to 6, so it is half past.', 'The short hand is halfway between ' + h + ' and ' + (h + 1) + '.', 'So it is half past ' + (h + 1) + '.'], answer: 2,
      hint: 'Which number has the short hand already passed?', cue: 'Half past: read the hour the short hand has just passed.',
      worked: 'The short hand has passed ' + h + ' but not reached ' + (h + 1) + ' yet. So it is half past <b>' + h + '</b>: ' + h + ':30.', answerText: 'step 3', tag: 'read the next hour' };
  }
  /* lesson 2: quarters */
  function readQuarter(rng) { return readQ(rng, rint(rng, 1, 12) * 60 + pick(rng, [15, 45, 15, 45, 30]), { roman: true }); }
  function setQuarter(rng) { return setQ(rng, rint(rng, 1, 12) * 60 + pick(rng, [15, 45, 30, 45])); }
  function wordsQuarter(rng) { return wordsQ(rint(rng, 1, 12) * 60 + pick(rng, [15, 45, 45])); }
  function spotQuarterTo(rng) {
    var who = pick(rng, NAMES), h = rint(rng, 2, 12);
    return { kind: 'spot', prompt: who + ' writes quarter to ' + h + ' in digits. Tap the step where it goes wrong.', visual: clockSvg((h - 1) * 60 + 45, {}), lines: ['Quarter to ' + h + ' means 15 minutes before ' + h + ' o\'clock.', 'The long hand is on 9.', 'So it is ' + h + ':45.'], answer: 2,
      hint: 'Has it got to ' + h + ' o\'clock yet?', cue: 'Quarter to: it is still the hour before.',
      worked: '15 minutes before ' + h + ' o\'clock is 45 minutes past ' + (h - 1) + '. Quarter to ' + h + ' is <b>' + (h - 1) + ':45</b>.', answerText: 'step 3', tag: 'read the next hour' };
  }
  /* lesson 3: five minutes and one minute */
  function readFive(rng) { return readQ(rng, rint(rng, 1, 12) * 60 + rint(rng, 1, 11) * 5, { roman: true }); }
  function readFivePast(rng) { return readQ(rng, rint(rng, 1, 12) * 60 + pick(rng, [5, 10, 20, 25]), {}); }
  function readMinute(rng) { var m; do { m = rint(rng, 1, 59); } while (m % 5 === 0); return readQ(rng, rint(rng, 1, 12) * 60 + m, { roman: true }); }
  function setFive(rng) { return setQ(rng, rint(rng, 1, 12) * 60 + pick(rng, [5, 10, 20, 25, 35, 40, 50, 55])); }
  function wordsFive(rng) { return wordsQ(rint(rng, 1, 12) * 60 + pick(rng, [5, 10, 20, 25, 35, 40, 50, 55])); }
  function minutesTo(rng) {
    var h = rint(rng, 1, 12), m = rint(rng, 7, 11) * 5, t = h * 60 + m, nx = hour12(t + 60);
    return { kind: 'number', decimal: false, unit: 'minutes', prompt: 'It is ' + fmt12(t) + '. How many minutes until ' + nx + ' o\'clock?', visual: clockSvg(t, {}), answer: 60 - m,
      hint: 'Count on in fives from the long hand to the 12.', cue: 'From the long hand on to 12.',
      worked: 'From ' + m + ' minutes on to 60 is 60 − ' + m + ' = <b>' + (60 - m) + ' minutes</b>. So ' + fmt12(t) + ' is ' + words(t) + '.' + vis(clockSvg(t, { size: 160, sector: [m, 60] })),
      mistakes: [{ test: function (v) { return +v === m; }, tag: 'to written as past', say: 'That is how many minutes PAST ' + hour12(t) + '. Count on to the 12 instead.' }] };
  }
  function spotFive(rng) {
    var who = pick(rng, NAMES), h = rint(rng, 1, 11), k = pick(rng, [2, 4, 5]), t = h * 60 + k * 5;
    return { kind: 'spot', prompt: who + ' reads this clock. Tap the step where it goes wrong.', visual: clockSvg(t, {}), lines: ['The short hand is just past ' + h + '.', 'The long hand points to ' + k + '.', 'So it is ' + h + ':0' + k + '.'], answer: 2,
      hint: 'How many minutes is each number on the clock worth?', cue: 'Each number is 5 minutes.',
      worked: 'Each number on the clock is 5 minutes. The long hand on ' + k + ' means ' + k + ' × 5 = ' + (k * 5) + ' minutes. It is <b>' + fmt12(t) + '</b>.', answerText: 'step 3', tag: 'number on the clock as minutes' };
  }
  /* lesson 4: a.m., p.m. and the 24-hour clock */
  function dayTime(rng, pm) {
    var h = pm === false ? rint(rng, 0, 11) : pm ? rint(rng, 12, 23) : rint(rng, 0, 23);
    if (h === 0 && rng() < 0.6) h = rint(rng, 1, 11); if (h === 12 && rng() < 0.6) h = rint(rng, 13, 23);
    return h * 60 + rint(rng, 0, 11) * 5;
  }
  function to24(rng) {
    var t = dayTime(rng, rng() < 0.7), H = Math.floor(t / 60), h = hour12(t), mm = pad(t % 60), ans = fmt24(t);
    var w = H === 0 ? '12 a.m. is midnight, the start of the day. On a 24-hour clock that hour is 00, so it is <b>' + ans + '</b>.' : H < 12 ? 'Morning (a.m.) times keep their hour. Write 4 digits: <b>' + ans + '</b>.' : H === 12 ? '12 p.m. is noon. The hour stays 12: <b>' + ans + '</b>.' : 'p.m. means after noon, so add 12 to the hour: ' + h + ' + 12 = ' + H + '. It is <b>' + ans + '</b>.';
    return { kind: 'text', keys: TK, prompt: 'Write <b>' + fmt12(t) + ' ' + ampm(t) + '</b> as a 24-hour time.', visual: dayBar(t), answer: ans, check: checkT(ans), answerText: ans,
      hint: 'Is it a.m. or p.m.? Only afternoon and evening (p.m.) hours change.', cue: 'p.m.: add 12 to the hour.', worked: w,
      mistakes: slips(ans, [
        H > 12 ? { test: eqT((h + 10) + ':' + mm), tag: 'added 10 not 12', say: 'There are 12 hours before noon, so add 12, not 10.' } : null,
        H > 0 && H < 12 ? { test: eqT((h + 12) + ':' + mm), tag: 'added 12 to a morning time', say: 'This is a.m., the morning. Morning hours stay the same.' } : null,
        H === 12 ? { test: eqT('24:' + mm), tag: 'noon and midnight', say: 'Noon is 12:00 on a 24-hour clock. 24:00 would be midnight.' } : null,
        H === 0 ? { test: eqT('12:' + mm), tag: 'noon and midnight', say: '12:' + mm + ' on a 24-hour clock is just after noon. Just after midnight is 00:' + mm + '.' } : null
      ]) };
  }
  function from24(rng) {
    var t = dayTime(rng, rng() < 0.75), H = Math.floor(t / 60), h = hour12(t), mm = pad(t % 60), ap = isAm(t) ? 'am' : 'pm', ans = fmt12(t) + ' ' + ap;
    return { kind: 'text', keys: TKAP, prompt: 'Write <b>' + fmt24(t) + '</b> as a 12-hour time. Add am or pm.', visual: dayBar(t), answer: ans, check: checkT(ans), answerText: fmt12(t) + ' ' + ampm(t),
      hint: 'Is the hour 12 or more? Then it is p.m. Take away 12 from hours bigger than 12.', cue: 'Over 12: take away 12, and it is p.m.',
      worked: H === 0 ? '00 is the hour after midnight: <b>12:' + mm + ' a.m.</b>' : H < 12 ? H + ' is less than 12, so it is the morning: <b>' + h + ':' + mm + ' a.m.</b>' : H === 12 ? '12 is the hour after noon: <b>12:' + mm + ' p.m.</b>' : H + ' − 12 = ' + h + ', and it is after noon: <b>' + h + ':' + mm + ' p.m.</b>',
      mistakes: slips(ans, [
        { test: eqT(fmt12(t)), tag: 'left out a.m. or p.m.', say: 'The time is right! Add am or pm so we know if it is morning or afternoon.' },
        H > 12 ? { test: eqT((H - 10) + ':' + mm + ' pm'), tag: 'added 10 not 12', say: 'Take away 12, not 10: ' + H + ' − 12 = ' + h + '.' } : null,
        { test: eqT(fmt12(t) + ' ' + (ap === 'am' ? 'pm' : 'am')), tag: 'a.m. and p.m. swapped', say: 'Check the half of the day: hours below 12 are a.m., 12 and above are p.m.' }
      ]) };
  }
  var DAYDO = [['wakes up', 6, 7], ['eats breakfast', 7, 8], ['has lunch', 12, 13], ['gets home from school', 15, 16], ['eats tea', 17, 18], ['goes to bed', 19, 20]];
  function amPm(rng) {
    var who = pick(rng, NAMES), d = pick(rng, DAYDO), t = rint(rng, d[1], d[2] - 1) * 60 + pick(rng, [0, 15, 30, 45]), ap = isAm(t) ? 'am' : 'pm', ans = fmt12(t) + ' ' + ap;
    return { kind: 'text', keys: TKAP, prompt: who + ' ' + d[0] + ' at <b>' + words(t) + '</b>. Write the time in digits with am or pm.', paperPrompt: who + ' ' + d[0] + ' at ' + words(t) + '. Write the time in digits with a.m. or p.m.', visual: clockSvg(t, { size: 160 }), answer: ans, check: checkT(ans), answerText: fmt12(t) + ' ' + ampm(t),
      hint: 'Is that in the morning (before noon) or after noon?', cue: 'Morning is a.m. After noon is p.m.',
      worked: who + ' ' + d[0] + ' ' + (isAm(t) ? 'in the morning, before noon, so it is a.m.' : 'after noon, so it is p.m.') + ' <b>' + fmt12(t) + ' ' + ampm(t) + '</b>.',
      mistakes: slips(ans, [
        { test: eqT(fmt12(t)), tag: 'left out a.m. or p.m.', say: 'The time is right! Now add am or pm.' },
        { test: eqT(fmt12(t) + ' ' + (ap === 'am' ? 'pm' : 'am')), tag: 'a.m. and p.m. swapped', say: Math.floor(t / 60) === 12 ? '12 o\'clock lunchtime is noon, and just after noon is p.m.' : 'a.m. is from midnight to noon (the morning). p.m. is from noon to midnight.' }
      ]) };
  }
  function orderTimes(rng) {
    var ts = [], tries = 0;
    while (ts.length < 4 && tries++ < 50) { var t = rint(rng, 1, 23) * 60 + rint(rng, 0, 11) * 5; if (ts.every(function (x) { return Math.abs(x - t) >= 60; })) ts.push(t); }
    var shows = ts.map(function (t, i) { return { t: t, s: (i % 2 ? fmt24(t) : fmt12(t) + ' ' + ampm(t)) }; });
    var sorted = shows.slice().sort(function (a, b) { return a.t - b.t; });
    return { kind: 'order', prompt: 'Put these times in order, <b>earliest first</b>.', items: shows.map(function (x) { return x.s; }), answer: sorted.map(function (x) { return x.s; }), sep: '→',
      hint: 'Change them all to 24-hour times first. Then compare the hours.', cue: 'Make them all 24-hour times.',
      worked: 'As 24-hour times: ' + sorted.map(function (x) { return x.s + ' = ' + fmt24(x.t); }).join(', ') + '. So the order is <b>' + sorted.map(function (x) { return x.s; }).join(' → ') + '</b>.',
      mistakes: slips(sorted.map(function (x) { return x.s; }), [{ test: function (v) { return JSON.stringify(v) === JSON.stringify(shows.slice().sort(function (a, b) { return hour12(a.t) * 60 + a.t % 60 - (hour12(b.t) * 60 + b.t % 60); }).map(function (x) { return x.s; })); }, tag: 'ignored a.m. and p.m.', say: 'Watch out for p.m.: 3:00 p.m. is later than 11:00 a.m.' }]) };
  }
  function spot24(rng) {
    var who = pick(rng, NAMES), h = rint(rng, 1, 9), mm = pad(rint(rng, 1, 11) * 5);
    return { kind: 'spot', prompt: who + ' changes ' + h + ':' + mm + ' p.m. into a 24-hour time. Tap the step where it goes wrong.', visual: dayBar((h + 12) * 60 + +mm), lines: [h + ':' + mm + ' p.m. is after noon.', 'For p.m. times, we change the hour.', h + ' + 10 = ' + (h + 10) + ', so it is ' + (h + 10) + ':' + mm + '.'], answer: 2,
      hint: 'How many hours are there from midnight to noon?', cue: 'p.m.: add 12.', worked: 'There are 12 hours before noon, so add 12: ' + h + ' + 12 = ' + (h + 12) + '. It is <b>' + (h + 12) + ':' + mm + '</b>.', answerText: 'step 3', tag: 'added 10 not 12' };
  }
  /* lesson 5: how long? */
  var THINGS = [['The film', 'starts', 'ends'], ['Football practice', 'starts', 'finishes'], ['The car journey', 'starts', 'ends'], ['The school trip', 'leaves', 'gets back'], ['The cake', 'goes in the oven', 'comes out'], ['The swimming gala', 'starts', 'finishes']];
  function hopsText(s, e) {
    var parts = [], cur = s;
    if (cur % 60) { var nxt = Math.min(e, cur + 60 - cur % 60); parts.push(fmt12(cur) + ' → ' + fmt12(nxt) + ' is ' + (nxt - cur) + ' min'); cur = nxt; }
    while (e - cur >= 60) { parts.push(fmt12(cur) + ' → ' + fmt12(cur + 60) + ' is 60 min'); cur += 60; }
    if (e > cur) parts.push(fmt12(cur) + ' → ' + fmt12(e) + ' is ' + (e - cur) + ' min');
    return parts.join('; ');
  }
  function durationMins(rng) {
    var th = pick(rng, THINGS), s = rint(rng, 1, 10) * 60 + pick(rng, [30, 35, 40, 45, 50, 55]), L = rint(rng, 3, 15) * 5 + pick(rng, [0, 0, 60]);
    if (s % 60 + L % 60 < 60 && L < 60) L += 60 - s % 60 + 5; // make it cross an hour
    var e = s + L, naive = (hour12(e) * 100 + e % 60) - (hour12(s) * 100 + s % 60);
    return { kind: 'number', decimal: false, unit: 'minutes', prompt: th[0] + ' ' + th[1] + ' at <b>' + fmt12(s) + '</b> and ' + th[2] + ' at <b>' + fmt12(e) + '</b>. How many minutes does it take?', visual: pairSvg(s, e), answer: L,
      hint: 'Count on: first jump to the next o\'clock, then jump the hours, then the minutes left.', cue: 'Jump to the next o\'clock first.',
      worked: hopsText(s, e) + '. Altogether <b>' + L + ' minutes</b>' + (L >= 60 ? ' (' + dur(L) + ')' : '') + '.',
      mistakes: slips(L, [
        naive !== L ? { test: function (v) { return +v === naive; }, tag: 'hour as 100 minutes', say: 'Times are not normal numbers: an hour has 60 minutes, not 100. Count on to the next o\'clock instead of taking away.' } : null,
        { test: function (v) { return +v === L - 60 || +v === L + 60; }, tag: 'missed an hour', say: 'You are an hour out. Count the o\'clocks you pass.' }
      ].filter(function (m) { return !m || !m.test(L); })) };
  }
  function endTime(rng) {
    var who = pick(rng, NAMES), act = pick(rng, ['starts reading', 'starts a jigsaw', 'goes to the park', 'starts baking']), s = rint(rng, 1, 10) * 60 + pick(rng, [35, 40, 45, 50, 55]), L = rint(rng, 3, 11) * 5 + (rng() < 0.3 ? 60 : 0), e = s + L, ans = fmt12(e), over = s % 60 + L % 60;
    return { kind: 'text', keys: TK, prompt: who + ' ' + act + ' at <b>' + fmt12(s) + '</b> and stops <b>' + dur(L) + '</b> later. What time does ' + who + ' stop?', visual: clockSvg(s, { size: 160 }), answer: ans, check: checkT(ans),
      hint: 'How many minutes to the next o\'clock? Use those first, then add what is left.', cue: 'Fill up to the o\'clock first.',
      worked: fmt12(s) + ' + ' + (60 - s % 60) + ' min = ' + fmt12(s + 60 - s % 60) + '. ' + (L - (60 - s % 60)) + ' min more gets to <b>' + ans + '</b>.',
      mistakes: slips(ans, [over >= 60 ? { test: eqT(hour12(s + Math.floor(L / 60) * 60) + ':' + over), tag: 'minutes past 60', say: 'There are only 60 minutes in an hour. After :59 comes the next o\'clock.' } : null]) };
  }
  function startTime(rng) {
    var who = pick(rng, NAMES), e = rint(rng, 2, 11) * 60 + pick(rng, [5, 10, 15, 20]), L = rint(rng, 5, 11) * 5, s = e - L, ans = fmt12(s);
    return { kind: 'text', keys: TK, prompt: who + '\'s bus arrives at <b>' + fmt12(e) + '</b>. The journey took <b>' + L + ' minutes</b>. What time did the bus leave?', visual: clockSvg(e, { size: 160 }), answer: ans, check: checkT(ans),
      hint: 'Count back: first back to the o\'clock, then the minutes left.', cue: 'Count back to the o\'clock first.',
      worked: fmt12(e) + ' − ' + (e % 60) + ' min = ' + fmt12(e - e % 60) + '. ' + (L - e % 60) + ' min more back is <b>' + ans + '</b>.',
      mistakes: slips(ans, [{ test: eqT(hour12(e) + ':' + pad(60 - (L - e % 60))), tag: 'forgot to go back an hour', say: 'When you count back past the o\'clock, the hour goes back by one too.' }]) };
  }
  function spotHundred(rng) {
    var who = pick(rng, NAMES), h = rint(rng, 7, 10), sm = pick(rng, [40, 45, 50]), em = pick(rng, [10, 15, 20, 25]), s = h * 60 + sm, e = (h + 1) * 60 + em, L = e - s, a = (h + 1) * 100 + em, b = h * 100 + sm;
    return { kind: 'spot', prompt: who + ' works out how long a bus journey takes. Tap the step where it goes wrong.', visual: pairSvg(s, e, 'leaves', 'arrives'), lines: ['The bus leaves at ' + fmt12(s) + ' and arrives at ' + fmt12(e) + '.', fmt12(e) + ' take away ' + fmt12(s) + ' is like ' + a + ' − ' + b + '.', a + ' − ' + b + ' = ' + (a - b) + ', so it takes ' + (a - b) + ' minutes.'], answer: 1,
      hint: 'How many minutes are in an hour?', cue: 'An hour is 60 minutes, not 100.', worked: 'Times are not normal numbers: an hour is 60 minutes, not 100. Count on: ' + hopsText(s, e) + '. It takes <b>' + L + ' minutes</b>.', answerText: 'step 2', tag: 'hour as 100 minutes' };
  }
  /* lesson 6: units of time */
  var CONV = [['minute', 'seconds', 60, 2, 10], ['hour', 'minutes', 60, 2, 6], ['day', 'hours', 24, 2, 4], ['week', 'days', 7, 2, 9], ['year', 'months', 12, 2, 6]];
  function convert(rng) {
    var c = pick(rng, CONV), n = rint(rng, c[3], c[4]), back = rng() < 0.3, A = n * c[2];
    var big = c[0] + 's', fact = '1 ' + c[0] + ' = ' + c[2] + ' ' + c[1];
    if (back) return { kind: 'number', decimal: false, unit: big, prompt: 'How many ' + big + ' is <b>' + A + ' ' + c[1] + '</b>?', visual: barModel(n, c[2] + ''), answer: n,
      hint: 'How many ' + c[1] + ' are in 1 ' + c[0] + '? How many of those fit into ' + A + '?', cue: fact + '.', worked: fact + '. ' + A + ' ÷ ' + c[2] + ' = <b>' + n + ' ' + big + '</b>.',
      mistakes: [{ test: function (v) { return +v === A / 100 || +v === A / 10; }, tag: 'thought 100 in each', say: 'Remember: ' + fact + '.' }] };
    return { kind: 'number', decimal: false, unit: c[1], prompt: 'How many ' + c[1] + ' are in <b>' + n + ' ' + big + '</b>?', visual: barModel(n, c[2] + ''), answer: A,
      hint: 'How many ' + c[1] + ' are in 1 ' + c[0] + '? Then multiply by ' + n + '.', cue: fact + '.', worked: fact + '. ' + n + ' × ' + c[2] + ' = <b>' + A + ' ' + c[1] + '</b>.',
      mistakes: slips(A, [{ test: function (v) { return +v === n * 100; }, tag: 'thought 100 in each', say: 'Time does not go in hundreds: ' + fact + '.' }, c[2] !== 10 ? { test: function (v) { return +v === n * 10; }, tag: 'thought 10 in each', say: 'Remember: ' + fact + '.' } : null].filter(function (m) { return !m || !m.test(A); })) };
  }
  function mixedConvert(rng) {
    var sec = rng() < 0.5, a = rint(rng, 1, 3), b = rint(rng, 1, 11) * 5, A = a * 60 + b, big = sec ? 'minute' : 'hour', small = sec ? 'seconds' : 'minutes';
    return { kind: 'number', decimal: false, unit: small, prompt: 'How many ' + small + ' is <b>' + a + ' ' + big + (a > 1 ? 's' : '') + ' ' + b + ' ' + small + '</b>?', visual: barModel(a, '60') , answer: A,
      hint: 'Change the ' + big + 's into ' + small + ' first, then add the ' + b + '.', cue: '1 ' + big + ' = 60 ' + small + '.',
      worked: a + ' × 60 = ' + (a * 60) + ' ' + small + '. ' + (a * 60) + ' + ' + b + ' = <b>' + A + ' ' + small + '</b>.',
      mistakes: [{ test: function (v) { return +v === a * 100 + b; }, tag: 'hour as 100 minutes', say: 'An ' + big + ' is 60 ' + small + ', not 100.' }, { test: function (v) { return +v === a * 60; }, tag: 'forgot the extra', say: 'Nearly! Now add the ' + b + ' ' + small + ' too.' }] };
  }
  function daysInMonth(rng) {
    var r = rng();
    if (r < 0.15) return { kind: 'number', decimal: false, unit: 'days', prompt: 'How many days are in February in a <b>leap year</b>?', visual: knuckleSvg(1), answer: 29, hint: 'February is the short month. A leap year gives it one extra day.', cue: 'February gets one extra day.', worked: 'February usually has 28 days. In a leap year it gets one more: <b>29 days</b>.', mistakes: [{ test: function (v) { return +v === 28; }, tag: 'leap year', say: '28 is a normal February. A leap year adds a day.' }] };
    if (r < 0.3) { var leap = rng() < 0.5; return { kind: 'number', decimal: false, unit: 'days', prompt: 'How many days are in a ' + (leap ? '<b>leap year</b>' : 'year that is <b>not</b> a leap year') + '?', visual: barModel(12, '📅'), answer: leap ? 366 : 365, hint: 'A normal year has 365 days. What does a leap year add?', cue: 'A normal year has 365 days.', worked: 'A normal year has 365 days. A leap year has one extra day (29 February): ' + (leap ? '<b>366 days</b>.' : 'but this is a normal year, so <b>365 days</b>.'), mistakes: [{ test: function (v) { return +v === 360 || +v === 364; }, tag: 'days in a year', say: 'A year has 365 days (366 in a leap year).' }] }; }
    var i = rint(rng, 0, 11); while (i === 1) i = rint(rng, 0, 11); var d = MDAYS[i];
    return { kind: 'number', decimal: false, unit: 'days', prompt: 'How many days are in <b>' + MONTHS[i] + '</b>?', visual: knuckleSvg(null), answer: d,
      hint: 'Count the months on your knuckles, starting with January on the first knuckle.', cue: 'Knuckle = 31, dip = 30.',
      worked: 'Counting on knuckles, ' + MONTHS[i] + ' lands on a ' + (d === 31 ? 'knuckle' : 'dip') + ', so it has <b>' + d + ' days</b>.' + vis(knuckleSvg(KPOS[i])),
      mistakes: [{ test: function (v) { return +v === (d === 31 ? 30 : 31); }, tag: 'knuckle mix-up', say: 'Count again on your knuckles. July and August are BOTH on knuckles (31 days): start again after July.' }] };
  }
  function spotUnits(rng) {
    var who = pick(rng, NAMES), a = rint(rng, 2, 4), b = rint(rng, 1, 5) * 5;
    return { kind: 'spot', prompt: who + ' works out how many minutes are in ' + a + ' hours ' + b + ' minutes. Tap the step where it goes wrong.', visual: barModel(a, '1 hour'), lines: ['There are ' + a + ' hours and ' + b + ' minutes.', a + ' hours = ' + (a * 100) + ' minutes.', (a * 100) + ' + ' + b + ' = ' + (a * 100 + b) + ' minutes.'], answer: 1,
      hint: 'How many minutes are in 1 hour?', cue: '1 hour = 60 minutes.', worked: '1 hour is 60 minutes, so ' + a + ' hours = ' + a + ' × 60 = ' + (a * 60) + ' minutes. ' + (a * 60) + ' + ' + b + ' = <b>' + (a * 60 + b) + ' minutes</b>.', answerText: 'step 2', tag: 'hour as 100 minutes' };
  }

  /* ---------- learn-step mounts ---------- */
  function windMount(h, played) {
    var fwd = 0;
    clockMount(h, { t: 180, step: 30, buttons: [[-30, '◀ Wind back'], [30, 'Wind on 30 minutes ⏩', true]], readout: readout12,
      onChange: function (t, d, msg) {
        if (d > 0) fwd++;
        msg.innerHTML = fwd >= 2 && t % 60 === 0 ? 'The long hand went all the way round (60 minutes) and the short hand moved just <b>one</b> number (1 hour)!' : t % 60 === 0 ? 'Long hand on 12: <b>o\'clock</b>.' : 'Long hand on 6: <b>half past</b>. The short hand is halfway to the next number.';
        if (fwd >= 4) played();
      } });
  }
  function quarterMount(h, played) {
    var fwd = 0;
    clockMount(h, { t: 240, step: 15, noDrag: true, buttons: [[-15, '◀ Back a quarter'], [15, 'Add a quarter ⏩', true]], readout: readout12, face: function (t) { return { sector: [0, t % 60] }; },
      onChange: function (t, d, msg) {
        if (d > 0) fwd++;
        var m = t % 60;
        msg.innerHTML = m === 0 ? (fwd >= 4 ? '4 quarters = 1 whole hour = <b>60 minutes</b>. Each quarter is <b>15 minutes</b>.' : 'o\'clock') : m === 15 ? 'One quarter of the way round: <b>quarter past</b>, 15 minutes.' : m === 30 ? 'Two quarters is a half: <b>half past</b>, 30 minutes.' : 'Three quarters gone, one quarter left until the next hour: <b>quarter to</b>.';
        if (fwd >= 4) played();
      } });
  }
  function fivesMount(h, played) {
    clockMount(h, { t: 120, step: 5, noDrag: true, buttons: [[-5, '◀ 5 minutes'], [5, '5 minutes ⏩', true]], readout: function (t) { return '<span class="tm-words">' + (t % 60) + ' minutes past ' + hour12(t) + '</span>' + dig(fmt12(t)); }, face: function (t) { return { fives: t % 60, size: 240 }; },
      onChange: function (t, d, msg) { var m = t % 60; msg.innerHTML = m ? 'The long hand points to <b>' + (m / 5) + '</b>: ' + (m / 5) + ' × 5 = <b>' + m + '</b> minutes.' : 'Back to 12: o\'clock.'; if (m >= 30) played(); } });
  }
  function dayMount(h, played) {
    clockMount(h, { t: 600, noDrag: true, buttons: [[-60, '◀ 1 hour'], [60, '1 hour later ▶', true]],
      readout: function (t) { return '<div class="visual">' + dayBar(t) + '</div>' + (t >= 360 && t < 1140 ? '☀️ ' : '🌙 ') + dig(fmt12(t) + ' ' + ampm(t)) + ' = ' + dig(fmt24(t)); },
      onChange: function (t, d, msg) {
        var H = Math.floor(t / 60);
        msg.innerHTML = H === 12 ? 'Noon (midday)! From now on it is <b>p.m.</b>' : H === 0 ? 'Midnight! A new day starts: <b>a.m.</b> and 00 on a 24-hour clock.' : H > 12 ? hour12(t) + ' p.m. → ' + hour12(t) + ' + 12 = <b>' + H + '</b> on a 24-hour clock.' : 'Morning (a.m.): the 24-hour clock uses the same hour.';
        if (H >= 14) played();
      } });
  }
  function hopMount(h, played) {
    var s = 285, e = 370, cur = s, hops = [], done = false;
    h.innerHTML = '<div class="visual tm-line"></div><p class="tm-read" aria-live="polite"></p><div class="actions tm-btns"><button type="button" class="pillbtn" data-d="60" data-try>+1 hour</button><button type="button" class="pillbtn" data-d="15" data-try>+15 min</button><button type="button" class="pillbtn" data-d="5" data-try>+5 min</button><button type="button" class="pillbtn quiet" data-d="0">Start again</button></div><p class="tm-msg" aria-live="polite"></p>';
    var line = h.querySelector('.tm-line'), read = h.querySelector('.tm-read'), msg = h.querySelector('.tm-msg');
    function X(t) { return 20 + (t - s) / (e - s) * 290; }
    function draw() {
      var svg = '<svg viewBox="0 0 330 110" width="330" role="img" aria-label="A time line from ' + fmt12(s) + ' to ' + fmt12(e) + '"><line x1="20" y1="80" x2="310" y2="80" stroke="var(--ink)" stroke-width="3"/>';
      [s, 300, 360, e].forEach(function (t) { svg += '<line x1="' + X(t) + '" y1="72" x2="' + X(t) + '" y2="88" stroke="var(--ink)" stroke-width="2"/><text x="' + (X(t) + (t === 360 ? -4 : t === e ? 4 : 0)) + '" y="104" text-anchor="' + (t === 360 ? 'end' : t === e ? 'start' : 'middle') + '" font-size="13" font-weight="700" fill="var(--ink)">' + fmt12(t) + '</text>'; });
      hops.forEach(function (p) { var a = X(p[0]), b = X(p[1]); svg += '<path d="M' + a + ' 80 Q' + ((a + b) / 2) + ' ' + (80 - Math.min(60, (b - a) * 0.6 + 14)) + ' ' + b + ' 80" fill="none" stroke="var(--accent)" stroke-width="3"/><text x="' + ((a + b) / 2) + '" y="' + (74 - Math.min(60, (b - a) * 0.6 + 14) / 2) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">+' + (p[1] - p[0]) + '</text>'; });
      line.innerHTML = svg + '</svg>';
      read.innerHTML = 'Jumped so far: <b>' + (cur - s) + ' minutes</b>' + (cur - s >= 60 ? ' (' + dur(cur - s) + ')' : '');
      [].forEach.call(h.querySelectorAll('[data-d]'), function (b) { var d = +b.getAttribute('data-d'); if (d) b.disabled = cur + d > e; });
    }
    [].forEach.call(h.querySelectorAll('[data-d]'), function (b) { b.onclick = function () { var d = +b.getAttribute('data-d'); if (!d) { cur = s; hops = []; msg.textContent = ''; draw(); return; } if (cur + d > e) return; hops.push([cur, cur + d]); cur += d; NA.sound.good(); if (cur === 300) msg.innerHTML = 'Good: you reached the o\'clock (5:00). Now big jumps are easy.'; if (cur === e && !done) { done = true; msg.innerHTML = '🎉 You got to ' + fmt12(e) + '! The film lasts <b>' + (e - s) + ' minutes</b> = ' + dur(e - s) + '.'; played(); } draw(); }; });
    draw();
  }
  function knuckleMount(h, played) {
    var i = -1;
    h.innerHTML = '<div class="visual tm-k"></div><p class="tm-read" aria-live="polite">Make a fist. January starts on the first knuckle.</p><div class="actions tm-btns"><button type="button" class="pillbtn" data-try>Next month ➜</button></div><p class="tm-list"></p>';
    var k = h.querySelector('.tm-k'), read = h.querySelector('.tm-read'), list = h.querySelector('.tm-list'), btn = h.querySelector('button');
    function draw() { k.innerHTML = knuckleSvg(i < 0 ? null : KPOS[i]); }
    btn.onclick = function () {
      if (i >= 11) return; i++; NA.sound.good(); draw();
      read.innerHTML = '<b>' + MONTHS[i] + '</b>: ' + (i === 1 ? 'a dip, but February is special: <b>28 days</b> (29 in a leap year).' : (MDAYS[i] === 31 ? 'a knuckle → <b>31 days</b>' : 'a dip → <b>30 days</b>') + (i === 6 ? '. Last knuckle! Start again on the first knuckle for August.' : '.'));
      list.innerHTML = MONTHS.slice(0, i + 1).map(function (m, j) { return m.slice(0, 3) + ' ' + (j === 1 ? '28' : MDAYS[j]); }).join(' · ');
      if (i === 11) { btn.disabled = true; played(); }
    };
    draw();
  }

  /* ---------- the world ---------- */
  NA.world({
    id: 'time', order: 5, title: 'Clock Tower', icon: 'clock', emoji: '⏰', colour: 'violet', summary: 'Read any clock and work out how long', garden: ['⏰', '🕰️', '⌛', '🌙', '🚌', '📅'],
    intro: 'Tick, tock! Climb the Clock Tower: read any clock, use the 24-hour clock and work out how long things take. ⏰',
    lessons: [
      { id: 'hour', title: 'O\'clock and half past', icon: '🕐', goal: 'Read o\'clock and half past', can: 'read o\'clock and half past times and write them in digits', badge: { icon: '🕰️', name: 'Clock Reader' },
        intro: 'A clock has two hands. Today you will find out what each hand tells you, and read the time when the long hand is on 12 or on 6.',
        explain: 'why half past 4 is written 4:30 and why the short hand is not pointing straight at 4.',
        learn: [
          { title: 'Two hands', html: '<p>The <b>short hand</b> shows the <b>hour</b>. The <b>long hand</b> (blue) shows the <b>minutes</b>.</p><p>Wind the clock on and watch both hands move.</p>', mount: windMount, wait: true },
          { title: 'O\'clock', html: '<div class="rule">Long hand on 12 → o\'clock → <b>:00</b></div><p>The short hand points straight at the hour. 4 o\'clock is written <b>4:00</b>.</p>', try: readOclock },
          { title: 'Half past', html: '<div class="rule">Long hand on 6 → half past → <b>:30</b></div><p>Half an hour is 30 minutes.</p>' + NA.buddy('At half past, the short hand is <b>halfway</b> between two numbers. Read the number it has just <b>passed</b>.'), try: readHalf }
        ],
        realWorld: '<p>🏫 School starts at 9 o\'clock, 📺 your programme might start at half past 5, and ⚽ matches kick off at 3:00. Clocks are on walls, ovens, phones and church towers.</p>',
        worked: { problem: '<p>What time does this clock show?</p>', visual: clockSvg(510, {}), steps: ['The long hand points to 6. That means half past.', 'The short hand is halfway between 8 and 9. It has passed 8 but not reached 9.', 'So it is half past 8, written <b>8:30</b>.'], why: { prompt: 'Why is it half past 8 and not half past 9?', options: ['The short hand has passed 8 but not reached 9 yet', 'The long hand points to 8', 'Because 9 is too late'], answer: 0, explain: 'Yes! Always read the hour the short hand has just passed.' } },
        practice: [readHour, readHalf, spotHalf, readOclock], check: [readHalf, readOclock, readHour] },
      { id: 'quarter', title: 'Quarter past and quarter to', icon: '🕒', goal: 'Read and set quarter past and quarter to', can: 'read and set quarter past and quarter to', badge: { icon: '🍰', name: 'Quarter Master' },
        intro: 'Cut the clock into four equal parts, like a cake. Each part is a quarter of an hour. Today you will use quarters to tell the time.',
        explain: 'why quarter to 5 is written 4:45 and not 5:45.',
        learn: [
          { title: 'Four quarters', html: '<p>Add a quarter of an hour at a time and watch the clock fill up.</p>', mount: quarterMount, wait: true },
          { title: 'Quarter past', html: '<div class="rule">Long hand on 3 → quarter past → <b>:15</b></div><p>Some clocks use <b>Roman numerals</b>, like on Roman Road: III is 3, VI is 6, IX is 9 and XII is 12.</p>', try: readQuarter },
          { title: 'Quarter to', html: '<div class="rule">Long hand on 9 → quarter to the <b>next</b> hour → <b>:45</b></div>' + NA.buddy('Quarter to 4 is <b>3:45</b>. There are still 15 minutes until 4 o\'clock, so the short hand has not reached 4 yet.') + '<p>Now you set the clock!</p>', try: setQuarter }
        ],
        realWorld: '<p>🚌 "The bus comes at quarter past." 🍽️ "Tea at quarter to 6!" People say times in quarters all the time, so it helps to see them on the clock in your head.</p>',
        worked: { problem: '<p>Show quarter to 7 on a clock, and write it in digits.</p>', visual: clockSvg(405, { sector: [45, 60] }), steps: ['Quarter to 7 means 15 minutes before 7 o\'clock.', 'The long hand goes on 9, a quarter of the way back from 12.', 'The short hand is nearly at 7, but it is still just past 6.', 'In digits: 45 minutes past 6, <b>6:45</b>.'], why: { prompt: 'Why do we write 6:45 and not 7:45?', options: ['It is before 7 o\'clock, so the hour is still 6', 'Because 45 is near 9', 'Because the short hand points to 6 exactly'], answer: 0, explain: 'Yes! "To" means before, so the hour has not changed yet.' } },
        practice: [readQuarter, setQuarter, spotQuarterTo, wordsQuarter, readQuarter], check: [readQuarter, wordsQuarter, setQuarter] },
      { id: 'minutes', title: 'Five minutes and one minute', icon: '⏱️', goal: 'Tell the time to 5 minutes and to the nearest minute', can: 'tell the time to the minute, past and to', badge: { icon: '⏱️', name: 'Minute Detective' },
        intro: 'Each number on the clock is worth 5 minutes, and the little marks between them are single minutes. Today you will read any time at all!',
        explain: 'why the long hand pointing at 4 means 20 minutes, not 4 minutes.',
        learn: [
          { title: 'Count in fives', html: '<p>Move the long hand on 5 minutes at a time. Watch the blue minute numbers appear.</p>', mount: fivesMount, wait: true },
          { title: 'Minutes past', html: '<div class="rule">Count in fives from 12 to the long hand.</div><p>Long hand on 4: 5, 10, 15, 20 → <b>20 past</b>.</p>', try: readFivePast },
          { title: 'Minutes to', html: '<div class="rule">After half past, count on to 12 to say "to".</div><p>3:40 is 20 minutes before 4 o\'clock: <b>twenty to 4</b>.</p>', try: minutesTo },
          { title: 'To the nearest minute', html: '<div class="rule">Count in fives, then on in ones.</div><p>Long hand 2 marks after 7: 35, then 36, 37 → <b>37 minutes past</b>.</p>', try: readMinute }
        ],
        realWorld: '<p>🚆 Train times (10:37), ⏲️ cooking times and 📺 TV guides use exact minutes. Being 5 minutes late for a train means missing it!</p>',
        worked: { problem: '<p>What time is it?</p>', visual: clockSvg(5 * 60 + 38, { roman: true }), steps: ['The short hand has just passed V, which is 5.', 'The long hand is past VII. Count in fives: 5, 10, 15, 20, 25, 30, 35.', 'Then 3 small marks more: 36, 37, 38.', 'So it is 38 minutes past 5, <b>5:38</b> (or 22 minutes to 6).'], why: { prompt: 'Why did we count in fives first?', options: ['Each number on the clock is 5 minutes', 'Because there are 5 hands', 'Because 5 o\'clock is the hour'], answer: 0, explain: 'Yes! Fives get you close fast, then ones finish the job.' } },
        practice: [readFive, setFive, spotFive, minutesTo, readMinute, wordsFive], check: [readFive, readMinute, wordsFive, setFive] },
      { id: 'day', title: 'a.m., p.m. and the 24-hour clock', icon: '🌞', goal: 'Use a.m., p.m. and the 24-hour clock', can: 'change between 12-hour and 24-hour times', badge: { icon: '🌙', name: 'Day and Night Pro' },
        intro: 'The short hand goes round <b>twice</b> every day. So how do we know if 7:00 is breakfast or bedtime? Today: a.m., p.m. and the 24-hour clock.',
        explain: 'why 3:15 p.m. is 15:15 on a 24-hour clock.',
        learn: [
          { title: 'A whole day', html: '<p>Move through the day an hour at a time. Watch what happens at <b>noon</b>.</p>', mount: dayMount, wait: true },
          { title: 'a.m. and p.m.', html: '<div class="rule">a.m. = midnight to noon (morning)<br>p.m. = noon to midnight</div>', try: amPm },
          { title: 'The 24-hour clock', html: '<div class="rule">p.m. times: add 12 to the hour.</div><p>3:15 p.m. → 3 + 12 = 15 → <b>15:15</b>. Morning times keep their hour, with 4 digits: 8:05 a.m. → <b>08:05</b>.</p>' + NA.buddy('Going back? Take away 12: 19:40 → 19 − 12 = 7 → 7:40 p.m.'), try: to24 }
        ],
        realWorld: '<p>🚆 Train and ✈️ plane timetables, 📱 phones and 📺 TV guides use the 24-hour clock, so nobody gets mixed up between morning and evening.</p>',
        worked: { problem: '<p>The train leaves at 6:50 p.m. What is that on a 24-hour clock?</p>', visual: dayBar(18 * 60 + 50), steps: ['p.m. means after noon.', 'Add 12 to the hour: 6 + 12 = 18.', 'The minutes stay the same: <b>18:50</b>.'], why: { prompt: 'Why do we add 12?', options: ['There are 12 hours from midnight to noon', 'Because there are 12 numbers on the clock face and that is all', 'To make the number bigger'], answer: 0, explain: 'Yes! By noon, 12 hours of the day have gone already.' } },
        practice: [to24, from24, spot24, amPm, orderTimes], check: [to24, from24, amPm, orderTimes] },
      { id: 'howlong', title: 'How long does it take?', icon: '⏳', goal: 'Work out how long something takes, and start and end times', can: 'work out how long something takes', badge: { icon: '🚌', name: 'Time Traveller' },
        intro: 'A film starts at 4:45 and ends at 6:10. How long is it? Time does not work like normal numbers, so today you will jump along a time line.',
        explain: 'why 9:50 to 10:20 is 30 minutes and not 70 minutes.',
        learn: [
          { title: 'Jump along the time line', html: '<p>The film starts at 4:45 and ends at 6:10. Jump from the start to the end. Try to land on the o\'clock first!</p>', mount: hopMount, wait: true },
          { title: 'Count on to the o\'clock', html: '<div class="rule">Jump to the next o\'clock, then the hours, then the minutes left.</div>' + NA.buddy('An hour is <b>60</b> minutes, not 100. That is why we count on instead of taking away.'), try: durationMins },
          { title: 'When does it end?', html: '<div class="rule">Start time + how long = end time</div><p>Fill up to the o\'clock first, then add what is left.</p>', try: endTime }
        ],
        realWorld: '<p>🎬 How long is the film? 🚗 When will we get there? 🍰 When does the cake come out? You work these out by counting on along a time line.</p>',
        worked: { problem: '<p>A bus leaves at 9:50 and arrives at 10:20. How long is the journey?</p>', visual: pairSvg(590, 620, 'leaves', 'arrives'), steps: ['Jump to the next o\'clock: 9:50 → 10:00 is 10 minutes.', 'Then 10:00 → 10:20 is 20 minutes.', '10 + 20 = <b>30 minutes</b>.'], why: { prompt: 'Why not just do 1020 − 950 = 70?', options: ['An hour has 60 minutes, not 100', 'Because buses are always late', 'Because 70 is too big for a bus'], answer: 0, explain: 'Yes! Times jump from :59 to the next o\'clock, so normal take-away gives the wrong answer.' } },
        practice: [durationMins, endTime, spotHundred, startTime, durationMins], check: [durationMins, endTime, startTime] },
      { id: 'units', title: 'Seconds, days and years', icon: '📅', goal: 'Know the units of time and change between them', can: 'change between seconds, minutes, hours, days, weeks, months and years', badge: { icon: '📅', name: 'Calendar Keeper' },
        intro: 'Seconds, minutes, hours, days, weeks, months, years! Today you will learn a trick for the days in each month and change one unit into another.',
        explain: 'how you know April has 30 days, and how many seconds are in 3 minutes.',
        learn: [
          { title: 'The knuckle trick', html: '<p>Make a fist. Knuckles are long months, dips are short months. Count the months along your knuckles.</p>', mount: knuckleMount, wait: true },
          { title: 'Days in each month', html: '<div class="rule">Knuckle = 31 days. Dip = 30 days.<br>February: 28 days (29 in a leap year).</div><p>A year has 365 days. A <b>leap year</b> (every 4 years) has 366.</p>', try: daysInMonth },
          { title: 'Changing units', html: '<table class="tm-table"><tr><td>1 minute</td><td>60 seconds</td></tr><tr><td>1 hour</td><td>60 minutes</td></tr><tr><td>1 day</td><td>24 hours</td></tr><tr><td>1 week</td><td>7 days</td></tr><tr><td>1 year</td><td>12 months</td></tr></table><div class="rule">Big unit → small unit: multiply.</div>', try: convert }
        ],
        realWorld: '<p>🎂 How many days until your birthday? ⏱️ A 2-minute tooth-brush is 120 seconds. 🗓️ Calendars, holidays and the Olympics (in leap years!) all need these facts.</p>',
        worked: { problem: '<p>How many minutes is 2 hours 15 minutes?</p>', visual: barModel(2, '60 min'), steps: ['1 hour = 60 minutes.', '2 hours = 2 × 60 = 120 minutes.', '120 + 15 = <b>135 minutes</b>.'], why: { prompt: 'Why is 2 hours not 200 minutes?', options: ['Each hour is 60 minutes, not 100', 'Because 2 hours is shorter than it looks', 'Because we forgot the 15'], answer: 0, explain: 'Yes! Time is counted in 60s, not 100s.' } },
        practice: [convert, daysInMonth, spotUnits, mixedConvert, convert], check: [convert, daysInMonth, mixedConvert] }
    ],
    bonus: [
      { id: 'together', title: 'Hands together', intro: 'At 12:00 the two hands are on top of each other. Wind the clock all the way round to the next 12:00. <b>How many times do the hands line up?</b> Guess first, then find out!', mount: function (host, done) {
        var found = {}, total = 0;
        clockMount(host, { t: 0, step: 1, buttons: [[-1, '◀ 1 min'], [1, '1 min ▶'], [5, '5 min ▶'], [60, '1 hour ▶']], readout: function (t) { return dig(fmt12(t)); },
          onChange: function (t, d, msg) {
            var x = t % 720, hourA = x / 2, minA = (x % 60) * 6, diff = Math.abs(hourA - minA); diff = Math.min(diff, 360 - diff);
            var k = Math.round(x * 11 / 720) % 11;
            if (diff < 3 && !found[k]) { found[k] = fmt12(t); total++; NA.sound.good(); }
            msg.innerHTML = (diff < 3 ? '🎯 Lined up at ' + fmt12(t) + '! ' : '') + 'Found ' + total + ': ' + Object.keys(found).map(function (j) { return found[j]; }).join(', ');
            if (total === 11) done('11 times, not 12! The short hand moves too, so the long hand has to catch it up a bit later each hour. Between 11 and 1 there is only one meeting: at 12.');
          } });
      } },
      { id: 'mirror', title: 'Mirror times', intro: 'On a digital clock, <b>1:21</b> reads the same forwards and backwards. Set the clock and find <b>6 more</b> times like that.', mount: function (host, done) {
        var found = {}, c;
        c = clockMount(host, { t: 60, step: 1, buttons: [[-60, '◀ 1 hour'], [-1, '◀ 1 min'], [1, '1 min ▶'], [10, '10 min ▶'], [60, '1 hour ▶']], readout: function (t) { return dig(fmt12(t)); },
          onChange: function (t, d, msg) { var s = fmt12(t).replace(':', ''), pal = s === s.split('').reverse().join(''); add.disabled = !pal || found[s]; msg.innerHTML = pal ? '🪞 ' + fmt12(t) + ' is a mirror time!' : ''; } });
        var add = document.createElement('button'); add.type = 'button'; add.className = 'primary'; add.textContent = 'Add to my list'; add.disabled = true;
        var list = document.createElement('p'); list.className = 'tm-list';
        var row = document.createElement('div'); row.className = 'actions'; row.appendChild(add); host.appendChild(row); host.appendChild(list);
        add.onclick = function () { var t = c.get(), s = fmt12(t).replace(':', ''); if (found[s] || s === '121') { c.msg.textContent = s === '121' ? 'That one was the example. Find a new one!' : 'You have that one.'; return; } found[s] = fmt12(t); add.disabled = true; NA.sound.good(); var ks = Object.keys(found); list.innerHTML = '🪞 ' + ks.map(function (k) { return found[k]; }).join(' · ') + ' (' + ks.length + ' found)'; if (ks.length === 6) done('6 mirror times! Did you spot a pattern? For 1 o\'clock to 9 o\'clock the minutes go 1:01, 1:11, 1:21… There are lots: 57 in 12 hours.'); };
      } }
    ]
  });
})();
