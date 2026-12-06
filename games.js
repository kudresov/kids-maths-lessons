/* Arcade: short times-tables games (#/arcade, #/game/<id>/<table>).
   Design: race your own best, never a chase; accuracy first (a wrong answer shows the fact and comes back later);
   speed only on facts, which the KS2 curriculum wants known by heart (all tables to 12 × 12 by the end of Year 4).
   Each game asks a facts question from the chosen table, weighted towards the child's slow or wrong facts. */
(function () {
  var X = NA._x, el = X.el, esc = X.esc;
  var OUT = '#2B2340';
  var FAST = /[?&]fast=1/.test(location.search); // short rounds for the smoke test
  var ROUND = FAST ? 6 : 60, BUBBLES = FAST ? 3 : 10, WADDLES = FAST ? 3 : 8;
  // Coins: modest next to lessons (a new lesson pays ~96). The first 3 rounds a day pay up to 4 each;
  // beating your best pays 5, once per game per day.
  var PAID_ROUNDS = 3, ROUND_MAX = 4, PB_BONUS = 5;

  function S() { return X.state(); }
  function G() {
    var s = S(); s.games = s.games || {}; var g = s.games;
    g.facts = g.facts || {}; g.best = g.best || {}; g.times = g.times || []; g.day = g.day || {};
    return g;
  }
  function factKey(a, b) { return Math.min(a, b) + 'x' + Math.max(a, b); }
  // The child's own pace: the middle of their recent right-answer times. Starts gentle (8 s), never below 2.5 s.
  function target() {
    var t = G().times.slice().sort(function (a, b) { return a - b; });
    if (t.length < 5) return 8000;
    return Math.max(2500, Math.min(9000, t[Math.floor(t.length / 2)]));
  }

  /* ---------- times tables as a hidden lesson, so wrong facts go to the notebook and warm-up ---------- */
  var TT = { id: 'times', key: 'arcade/times', title: 'Times tables', practice: [], world: { id: 'arcade', title: 'Arcade', icon: 'arcade', lessons: [] } };
  TT.world.lessons = [TT];
  function skip(a, b) { var out = []; for (var i = 1; i <= b; i++) out.push(a * i); return out.join(', '); }
  for (var gi = 0; gi < 169; gi++) (function (i) {
    var a = Math.floor(i / 13), b = i % 13;
    TT.practice.push(function (rng) {
      var flip = rng() < 0.5, x = flip ? b : a, y = flip ? a : b;
      return { kind: 'number', decimal: false, prompt: 'What is <b>' + x + ' × ' + y + '</b>?', answer: a * b,
        hint: b > 1 ? 'Use a fact you know: ' + a + ' × ' + (b - 1) + ' = ' + a * (b - 1) + '. Add one more ' + a + '.' : 'Anything times 1 stays the same.',
        cue: 'Count up in ' + Math.max(a, b) + 's.',
        worked: 'Count in ' + a + 's, ' + b + ' times: ' + skip(a, b) + '. So ' + x + ' × ' + y + ' = <b>' + a * b + '</b>.' };
    });
  })(gi);
  NA.extraLesson(TT);

  function logFact(a, b, ok, ms, given) {
    var g = G(), k = factKey(a, b), f = g.facts[k] || (g.facts[k] = { n: 0, wrong: 0, ms: 0 });
    f.n++;
    if (!ok) f.wrong++;
    else { f.ms = f.ms ? Math.round(f.ms * 0.6 + ms * 0.4) : ms; g.times.push(ms); if (g.times.length > 30) g.times.shift(); }
    var s = S(), lo = Math.min(a, b), hi = Math.max(a, b), gen = lo * 13 + hi;
    var open = s.mistakes.filter(function (m) { return m.lesson === TT.key && m.gen === gen && !m.fixed; })[0];
    if (!ok && !open) {
      s.mistakes.unshift({ at: X.today(), lesson: TT.key, gen: gen, set: 'practice', prompt: 'What is ' + a + ' × ' + b + '?', given: String(given), correct: String(a * b), tag: 'times tables', why: null, fixed: false, world: 'arcade' });
      if (s.mistakes.length > 200) s.mistakes.length = 200;
    }
    // beaten quickly on a later day counts as fixed (no coins here: the notebook and warm-up pay for that)
    if (ok && open && open.at < X.today() && ms <= target() * 1.5) open.fixed = true;
    X.save();
  }

  // A fact from the tables, weighted to the ones this child finds slow or gets wrong. `avoid` = the last key.
  function pickFact(tables, avoid, rng) {
    rng = rng || Math.random;
    var g = G(), tg = target(), opts = [], tot = 0;
    tables.forEach(function (t) {
      for (var b = 1; b <= 12; b++) {
        var k = factKey(t, b), f = g.facts[k], w = b === 1 ? 0.3 : 1;
        if (f) w += 3 * f.wrong / f.n + (f.ms > tg ? 1 : 0); else w += 0.5;
        if (k === avoid) w = 0;
        opts.push({ a: t, b: b, w: w }); tot += w;
      }
    });
    var r = rng() * tot;
    for (var i = 0; i < opts.length; i++) { r -= opts[i].w; if (r <= 0) break; }
    var o = opts[Math.min(i, opts.length - 1)];
    return rng() < 0.5 ? { a: o.a, b: o.b } : { a: o.b, b: o.a };
  }
  function tablesFor(t) { if (t === 'mix') { var a = []; for (var i = 2; i <= 12; i++) a.push(i); return a; } return [+t]; }
  function tableName(t) { return t === 'mix' ? 'Mixed tables' : 'The ' + t + ' times table'; }

  /* ---------- rewards + personal bests ---------- */
  function better(n, t, pb) { return !pb || n > pb.n || (n === pb.n && t < pb.t); }
  function finishRound(game, table, n, t, trace) {
    var g = G(), d = X.today(), key = game + ':' + table, pb = g.best[key], had = !!pb, best = n > 0 && better(n, t, pb);
    if (best) g.best[key] = { n: n, t: Math.round(t * 10) / 10, trace: trace || null, at: d };
    if (g.day.d !== d) g.day = { d: d, paid: 0, pb: {} };
    var got = 0, paid = false;
    if (n > 0 && g.day.paid < PAID_ROUNDS) { g.day.paid++; paid = true; got += X.earn(Math.min(ROUND_MAX, Math.max(1, Math.ceil(n / 4)))); }
    if (best && had && !g.day.pb[game]) { g.day.pb[game] = 1; got += X.earn(PB_BONUS); X.quest('best'); }
    g.played = (g.played || 0) + 1; X.save();
    return { best: best, had: had, prev: pb, got: got, paid: paid, left: PAID_ROUNDS - g.day.paid };
  }
  function roundsLeft() { var g = G(); return g.day.d === X.today() ? PAID_ROUNDS - g.day.paid : PAID_ROUNDS; }

  /* ---------- drawings (fixed outline colours so they read in light and dark) ---------- */
  function bunnySvg(cls) {
    var o = '" stroke="' + OUT + '" stroke-width="3"';
    var ear = function (cx, cy, rot) { return '<g transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')"><ellipse cx="' + cx + '" cy="' + cy + '" rx="6.5" ry="12" fill="#FFF7F2' + o + '/><ellipse cx="' + cx + '" cy="' + (cy + 1) + '" rx="3" ry="8.5" fill="#FFB3C7"/></g>'; };
    return '<svg class="gw-bunny ' + (cls || '') + '" viewBox="0 0 110 70" aria-hidden="true"><g class="gw-hop">' +
      '<circle cx="24" cy="46" r="7" fill="#FFFFFF' + o + '/>' +
      '<ellipse cx="46" cy="48" rx="22" ry="15.5" fill="#FFF7F2' + o + '/>' +
      '<path class="gw-cape" d="M62 38 Q46 31 26 30 L32 36 L25 42 Q42 41 60 47 Z" fill="#FF5A5F" stroke="' + OUT + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<ellipse cx="36" cy="62.5" rx="10" ry="4.5" fill="#FFF7F2' + o + '/><ellipse cx="60" cy="62.5" rx="7" ry="4" fill="#FFF7F2' + o + '/>' +
      '<g class="gw-ears">' + ear(60, 14, -40) + ear(71, 14, -18) + '</g>' +
      '<circle cx="73" cy="37" r="18" fill="#FFF7F2' + o + '/>' +
      '<path d="M56 27 Q73 19 90 27" fill="none" stroke="#6B4BD8" stroke-width="3"/>' +
      '<circle cx="67" cy="24.5" r="4.6" fill="#9FE3FF" stroke="' + OUT + '" stroke-width="2.2"/><circle cx="79" cy="24.5" r="4.6" fill="#9FE3FF" stroke="' + OUT + '" stroke-width="2.2"/>' +
      '<circle cx="68" cy="36" r="2.8" fill="' + OUT + '"/><circle cx="81" cy="36" r="2.8" fill="' + OUT + '"/><circle cx="69" cy="35" r="1" fill="#fff"/><circle cx="82" cy="35" r="1" fill="#fff"/>' +
      '<ellipse cx="63" cy="42" rx="3.5" ry="2.2" fill="#FF8FB8" opacity=".7"/><ellipse cx="86" cy="42" rx="3.5" ry="2.2" fill="#FF8FB8" opacity=".7"/>' +
      '<path d="M73 39.5 h4 l-2 2.4 z" fill="#FF8FB8" stroke="' + OUT + '" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M71.5 43.5 Q73.25 45.8 75 43.5 Q76.75 45.8 78.5 43.5" fill="none" stroke="' + OUT + '" stroke-width="1.8" stroke-linecap="round"/>' +
      '</g></svg>';
  }
  function flagSvg() {
    var sq = ''; for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) sq += '<rect x="' + (14 + c * 7) + '" y="' + (6 + r * 6) + '" width="7" height="6" fill="' + ((r + c) % 2 ? '#fff' : OUT) + '"/>';
    return '<svg viewBox="0 0 48 70" aria-hidden="true"><rect x="10" y="4" width="4" height="62" rx="2" fill="#B9C3D9" stroke="' + OUT + '" stroke-width="2"/>' + sq + '<rect x="14" y="6" width="28" height="24" fill="none" stroke="' + OUT + '" stroke-width="2"/></svg>';
  }
  function fishSvg() {
    return '<svg class="gb-fish" viewBox="0 0 120 80" aria-hidden="true"><path d="M86 40 L114 18 L110 40 L114 62 Z" fill="#FFB347" stroke="' + OUT + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="54" cy="40" rx="40" ry="28" fill="#FF8A3D" stroke="' + OUT + '" stroke-width="3"/><path d="M52 14 Q60 2 70 14" fill="#FFB347" stroke="' + OUT + '" stroke-width="3"/>' +
      '<circle cx="34" cy="34" r="8" fill="#fff" stroke="' + OUT + '" stroke-width="2.5"/><circle cx="32" cy="34" r="3.5" fill="' + OUT + '"/><circle cx="28" cy="46" r="4" fill="#FF6F91" opacity=".6"/>' +
      '<ellipse cx="18" cy="44" rx="4" ry="5" fill="#FF6F91" stroke="' + OUT + '" stroke-width="2.5"/><path d="M60 30 Q66 40 60 50 M70 30 Q76 40 70 50" stroke="#FFB347" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
  }
  function penguinSvg() {
    return '<svg class="gp-peng" viewBox="0 0 90 110" aria-hidden="true">' +
      '<rect x="28" y="2" width="34" height="22" rx="3" fill="' + OUT + '"/><rect x="18" y="22" width="54" height="7" rx="3" fill="' + OUT + '"/><rect x="28" y="16" width="34" height="5" fill="#FF5A5F"/>' +
      '<ellipse cx="45" cy="66" rx="32" ry="38" fill="#3E4A6B" stroke="' + OUT + '" stroke-width="3"/><ellipse cx="45" cy="72" rx="22" ry="29" fill="#FFFFFF"/>' +
      '<circle cx="36" cy="50" r="6" fill="#fff" stroke="' + OUT + '" stroke-width="2"/><circle cx="54" cy="50" r="6" fill="#fff" stroke="' + OUT + '" stroke-width="2"/><circle cx="37" cy="51" r="2.6" fill="' + OUT + '"/><circle cx="55" cy="51" r="2.6" fill="' + OUT + '"/>' +
      '<circle cx="54" cy="50" r="9" fill="none" stroke="#FFD45E" stroke-width="2.5"/><path d="M63 52 Q70 62 66 74" stroke="#FFD45E" stroke-width="1.5" fill="none"/>' +
      '<path d="M39 58 L45 66 L51 58 Z" fill="#FFB347" stroke="' + OUT + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M36 98 l-10 8 h18z M54 98 l10 8 h-18z" fill="#FFB347" stroke="' + OUT + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M40 82 L45 78 L50 82 L45 86 Z" fill="#FF5A5F" stroke="' + OUT + '" stroke-width="1.5"/></svg>';
  }

  var GAMES = [
    // The id stays 'worm' (the game's first character) so saved best runs keep working.
    { id: 'worm', title: 'Bunny Hop Sprint', art: function () { return bunnySvg(); }, blurb: 'Answer times tables to make Rocket Bunny zoom! Quicker answers, faster bunny. Race the ghost of your best run.', play: worm, note: '60 seconds' },
    { id: 'bubbles', title: 'Bubble Pop', art: fishSvg, blurb: 'Bloop the fish blows answer bubbles. Pop the right one. No clock, take your time.', play: bubbles, note: BUBBLES + ' bubbles' },
    { id: 'waddles', title: 'Professor Waddles', art: penguinSvg, blurb: 'Find the missing numbers (7 × ? = 56) and divisions to slide the professor into the pool. Splash!', play: waddles, note: WADDLES + ' puzzles' }
  ];
  NA.games = GAMES;
  function findGame(id) { return GAMES.filter(function (g) { return g.id === id; })[0]; }

  /* ---------- screens ---------- */
  NA.arcadeCard = function () {
    var a = el('a', { href: '#/arcade', class: 'arcade-card' });
    a.innerHTML = '<span class="ac-art">' + bunnySvg('idle') + '</span><span class="ac-txt"><b>' + NA.icon('arcade', 'inl') + ' Arcade</b><span>Times tables games. Race your own best!</span></span><span class="go">Play ➜</span>';
    return a;
  };
  NA.arcadeScreen = function () {
    var s = X.screen('arcade'); X.topbar(s, '#/', NA.icon('arcade', 't') + 'Arcade');
    var left = roundsLeft();
    s.appendChild(el('div', { class: 'note' }, X.buddy('Quick games to make your times tables super fast. You only race <b>yourself</b>! A few rounds a day is the best way to remember them. ' + (left > 0 ? 'Coins for ' + left + ' more ' + (left === 1 ? 'round' : 'rounds') + ' today. ' + X.COIN : 'No more coins today, but records still count!'))));
    var grid = el('div', { class: 'gm-list' });
    GAMES.forEach(function (gm) {
      var c = el('a', { href: '#/game/' + gm.id, class: 'gm-card' });
      c.innerHTML = '<span class="gm-art">' + gm.art() + '</span><span class="gm-body"><b>' + esc(gm.title) + '</b><span>' + gm.blurb + '</span><small>' + gm.note + '</small></span>';
      grid.appendChild(c);
    });
    s.appendChild(grid);
    var tricky = trickyFacts(6);
    if (tricky.length) s.appendChild(el('div', { class: 'gsec' }, '<h2>' + NA.icon('target', 'h') + 'Your tricky facts</h2><p class="muted">These come up more often in the games until they are quick.</p><div class="gm-chips">' + tricky.map(function (f) { return '<span class="chip">' + f.a + ' × ' + f.b + '</span>'; }).join('') + '</div>'));
  };
  function trickyFacts(n) {
    var g = G(), tg = target(), out = [];
    Object.keys(g.facts).forEach(function (k) { var f = g.facts[k], ab = k.split('x'); var score = 3 * f.wrong / f.n + (f.ms > tg ? 1 : 0); if (score > 0.5) out.push({ a: +ab[0], b: +ab[1], score: score }); });
    return out.sort(function (a, b) { return b.score - a.score; }).slice(0, n);
  }
  NA.gameScreen = function (id, table) {
    var gm = findGame(id); if (!gm) { location.hash = '#/arcade'; return; }
    var s = X.screen('arcade game'); X.topbar(s, table ? '#/game/' + id : '#/arcade', esc(gm.title));
    if (!table) return picker(s, gm);
    gm.play(s, table);
  };
  function picker(s, gm) {
    s.appendChild(el('div', { class: 'note' }, X.buddy('Pick a times table. Start with ones you know (2, 5 and 10 are great) and then try trickier ones.')));
    var g = G(), grid = el('div', { class: 'gm-tables' });
    ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'mix'].forEach(function (t) {
      var pb = g.best[gm.id + ':' + t];
      var b = el('a', { href: '#/game/' + gm.id + '/' + t, class: 'gm-tbl' + (t === 'mix' ? ' mix' : '') }, '<b>' + (t === 'mix' ? 'Mixed' : '× ' + t) + '</b><small>' + (pb ? 'Best: ' + pb.n : 'New!') + '</small>');
      grid.appendChild(b);
    });
    s.appendChild(grid);
  }
  function endCard(host, gm, table, n, t, res, line) {
    var g = G();
    var card = el('div', { class: 'gm-done' + (res.best ? ' record' : '') });
    var head = res.best && res.had ? '<h2>New record!</h2>' : res.best ? '<h2>First record set!</h2>' : '<h2>Well played!</h2>';
    var cmp = res.had && res.prev ? '<p>Your best before: <b>' + res.prev.n + '</b>' + (res.prev.t < ROUND ? ' in ' + res.prev.t + ' s' : '') + '</p>' : '';
    card.innerHTML = head + '<div class="gm-stat"><b>' + n + '</b><span>' + line + '</span></div>' + cmp +
      '<div class="fb yes">' + X.fbLine(res.best ? 'wow' : 'cheer', (res.best ? (res.had ? 'You beat your own best! ' : 'Now try to beat it next time. ') : 'Every round makes the facts quicker. ') + (res.got ? X.coinPop(res.got) : res.paid ? '' : '<small>(No more coins today, but practice still counts.)</small>'), true) + '</div>';
    var acts = el('div', { class: 'actions' });
    var again = el('button', { type: 'button', class: 'primary big' }, 'Play again ➜');
    again.onclick = function () { NA.gameScreen(gm.id, table); };
    acts.appendChild(again);
    acts.appendChild(el('a', { href: '#/game/' + gm.id, class: 'pillbtn' }, 'Another table'));
    acts.appendChild(el('a', { href: '#/arcade', class: 'pillbtn' }, NA.icon('arcade', 'inl') + ' Arcade'));
    card.appendChild(acts);
    host.innerHTML = ''; host.appendChild(card);
    if (res.best) { X.confetti(['⭐', '🌟', '✨']); NA.sound.win(); } else NA.sound.good();
    X.setKey(function (e) { if (e.key === 'Enter') { again.click(); return true; } return false; });
    again.focus({ preventScroll: true });
    if (NA._game) NA._game.done = true;
  }

  // Number entry shared by the typing games: keypad + keyboard. Checks itself when enough digits are typed.
  function numberEntry(getBox, getAnswer, onSubmit) {
    var cur = '', locked = false;
    function draw() { var box = getBox(); if (!box) return; box.textContent = cur || '?'; box.classList.toggle('empty', !cur); }
    function key(k) {
      if (locked) return;
      if (k === '⌫') cur = cur.slice(0, -1);
      else if (k === 'OK') { if (cur) submit(); return; }
      else if (cur.length < 3) cur += k;
      draw();
      if (cur.length >= String(getAnswer()).length) submit();
    }
    function submit() { var v = cur; cur = ''; draw(); onSubmit(v); }
    var pad = X.keypad(['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'], key);
    pad.classList.add('gm-pad');
    X.setKey(function (e) { if (/^[0-9]$/.test(e.key)) { key(e.key); return true; } if (e.key === 'Backspace') { key('⌫'); return true; } if (e.key === 'Enter') { key('OK'); return true; } return false; });
    draw();
    return { pad: pad, lock: function (v) { locked = v; }, type: function (str) { String(str).split('').forEach(key); } };
  }
  function alive(node) { return node.isConnected; }

  /* ---------- Bunny Hop Sprint ---------- */
  function worm(s, table) {
    var g = G(), tables = tablesFor(table), pb = g.best['worm:' + table];
    var goal = pb ? Math.max(8, pb.n + 2) : Math.max(8, Math.round(ROUND / (target() / 1000) * 0.8));
    var wrap = el('div', { class: 'gw' }); s.appendChild(wrap);
    wrap.innerHTML = '<p class="gm-sub">' + esc(tableName(table)) + ' · reach the flag: ' + goal + ' right answers</p>' +
      '<div class="gm-timer"><i></i></div>' +
      '<div class="gw-track"><div class="gw-lane gl-ghost">' + (pb ? '<div class="gw-run ghost">' + bunnySvg('ghost') + '</div><span class="gw-tag">Your best</span>' : '<span class="gw-tag">No ghost yet: set your first record!</span>') + '</div>' +
      '<div class="gw-lane gl-me"><div class="gw-run me">' + bunnySvg() + '<span class="gw-zoom">Super speed!</span></div></div><div class="gw-flag">' + flagSvg() + '</div></div>' +
      '<div class="gm-q" aria-live="polite"><span class="gm-fact"></span> = <span class="gm-box ansbox"></span></div><p class="gm-msg"></p>';
    var me = wrap.querySelector('.gw-run.me'), ghost = wrap.querySelector('.gw-run.ghost'), bar = wrap.querySelector('.gm-timer i'), fact = wrap.querySelector('.gm-fact'), box = wrap.querySelector('.gm-box'), msg = wrap.querySelector('.gm-msg');
    var right = 0, trace = [], cur = null, qStart = 0, t0 = 0, last = null, requeue = [], since = 0, over = false, timer = null;
    var entry = numberEntry(function () { return box; }, function () { return cur.a * cur.b; }, answer);
    entry.lock(true); wrap.appendChild(entry.pad);
    function place(node, n) { if (node) node.style.setProperty('--p', Math.min(1, n / goal)); }
    function ask() {
      since++;
      if (requeue.length && since >= 3) { cur = requeue.shift(); since = 0; }
      else { cur = pickFact(tables, last); }
      last = factKey(cur.a, cur.b); fact.textContent = cur.a + ' × ' + cur.b; qStart = performance.now();
    }
    function answer(v) {
      if (over) return;
      var ms = performance.now() - qStart, ok = +v === cur.a * cur.b;
      logFact(cur.a, cur.b, ok, ms, v);
      if (ok) {
        right++; trace.push(Math.round((performance.now() - t0) / 100) / 10); place(me, right);
        var quick = ms <= target() * 0.7;
        me.classList.remove('zoom', 'step'); void me.offsetWidth; me.classList.add(quick ? 'zoom' : 'step');
        NA.sound.good();
        if (right >= goal) return end();
        ask();
      } else {
        NA.sound.try(); entry.lock(true); me.classList.remove('zoom', 'step'); void me.offsetWidth; me.classList.add('stumble');
        msg.innerHTML = 'Oops! <b>' + cur.a + ' × ' + cur.b + ' = ' + cur.a * cur.b + '</b>. It will come back soon.';
        requeue.push(cur); since = 0;
        setTimeout(function () { if (over || !alive(wrap)) return; me.classList.remove('stumble'); msg.textContent = ''; entry.lock(false); ask(); }, 1500);
      }
    }
    function tick() {
      if (!alive(wrap)) { clearInterval(timer); return; }
      var el2 = (performance.now() - t0) / 1000;
      bar.style.width = Math.max(0, 100 - 100 * el2 / ROUND) + '%';
      if (ghost && pb.trace) place(ghost, pb.trace.filter(function (x) { return x <= el2; }).length);
      if (el2 >= ROUND) end();
    }
    function end() {
      if (over) return; over = true; clearInterval(timer); entry.lock(true);
      var t = Math.min(ROUND, (performance.now() - t0) / 1000), res = finishRound('worm', table, right, right >= goal ? t : ROUND, trace);
      setTimeout(function () { if (alive(wrap)) endCard(wrap, findGame('worm'), table, right, t, res, right >= goal ? 'right answers: you reached the flag in ' + Math.round(t) + ' s!' : 'right answers in ' + ROUND + ' seconds'); }, right >= goal ? 700 : 300);
    }
    function start() { t0 = performance.now(); place(me, 0); place(ghost, 0); ask(); entry.lock(false); timer = setInterval(tick, 100); }
    NA._game = { answer: function () { if (!over && cur) entry.type(cur.a * cur.b); }, done: false };
    countdown(wrap, start);
  }
  function countdown(wrap, go) {
    if (FAST) return go();
    var c = el('div', { class: 'gm-count' }); wrap.appendChild(c); var n = 3;
    (function step() {
      if (!alive(wrap)) return;
      if (n === 0) { c.textContent = 'Go!'; NA.sound.good(); setTimeout(function () { c.remove(); }, 500); return go(); }
      c.textContent = n--; NA.sound.try(); setTimeout(step, 700);
    })();
  }

  /* ---------- Bubble Pop ---------- */
  function choices(a, b) {
    var ans = a * b, set = {}, out = [ans]; set[ans] = 1;
    var cand = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ans + 1, ans - 1, ans + 10, a + b];
    if (ans > 9 && ans % 10) { var sw = +String(ans).split('').reverse().join(''); if (sw > 9) cand.unshift(sw); }
    cand.forEach(function (c) { if (out.length < 4 && c > 0 && !set[c]) { set[c] = 1; out.push(c); } });
    for (var i = out.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }
  function bubbles(s, table) {
    var tables = tablesFor(table), wrap = el('div', { class: 'gb' }); s.appendChild(wrap);
    wrap.innerHTML = '<p class="gm-sub">' + esc(tableName(table)) + ' · ' + BUBBLES + ' bubbles · no clock</p><div class="gb-sea"><div class="gb-say"></div>' + fishSvg() + '<div class="gb-bubs"></div></div><div class="gm-dots"></div>';
    var say = wrap.querySelector('.gb-say'), bubs = wrap.querySelector('.gb-bubs'), dots = wrap.querySelector('.gm-dots');
    var i = 0, firstRight = 0, cur, tries, t0 = performance.now(), qStart, last = null, marks = [];
    function drawDots() { var h = ''; for (var k = 0; k < BUBBLES; k++) h += '<i class="' + (marks[k] || '') + '"></i>'; dots.innerHTML = h; }
    function next() {
      if (i >= BUBBLES) return end();
      cur = pickFact(tables, last); last = factKey(cur.a, cur.b); tries = 0; qStart = performance.now();
      say.innerHTML = '<b>' + cur.a + ' × ' + cur.b + '</b> = ?';
      var opts = choices(cur.a, cur.b); bubs.innerHTML = '';
      opts.forEach(function (v, k) {
        var b = el('button', { type: 'button', class: 'gb-bub b' + k, 'data-v': v, 'aria-label': String(v) }, '<span>' + v + '</span>');
        b.onclick = function () { pop(b, v); };
        bubs.appendChild(b);
      });
      X.setKey(function (e) { var d = /^[1-4]$/.test(e.key) ? +e.key : 0; if (d && bubs.children[d - 1]) { bubs.children[d - 1].click(); return true; } return false; });
    }
    function pop(b, v) {
      if (b.disabled) return;
      var ok = v === cur.a * cur.b, ms = performance.now() - qStart;
      if (ok) {
        if (tries === 0) firstRight++;
        if (tries === 0) logFact(cur.a, cur.b, true, ms, v);
        marks[i] = tries === 0 ? 'on' : 'half'; drawDots();
        b.classList.add('popped'); NA.sound.good(); [].forEach.call(bubs.children, function (x) { x.disabled = true; });
        say.innerHTML = '<b>' + cur.a + ' × ' + cur.b + ' = ' + v + '</b> ' + (tries === 0 ? 'Pop!' : 'Got it!');
        i++; setTimeout(function () { if (alive(wrap)) next(); }, FAST ? 50 : 650);
      } else {
        if (tries === 0) logFact(cur.a, cur.b, false, ms, v);
        tries++; b.disabled = true; b.classList.add('nope'); NA.sound.try();
        say.innerHTML = '<b>' + cur.a + ' × ' + cur.b + '</b> = ? <small>Not ' + v + '. Try another bubble!</small>';
      }
    }
    function end() {
      var t = (performance.now() - t0) / 1000, res = finishRound('bubbles', table, firstRight, t);
      endCard(wrap, findGame('bubbles'), table, firstRight, t, res, 'popped first time, out of ' + BUBBLES);
    }
    NA._game = { answer: function () { var b = [].filter.call(bubs.children, function (x) { return +x.getAttribute('data-v') === cur.a * cur.b; })[0]; if (b) b.click(); }, done: false };
    drawDots(); next();
  }

  /* ---------- Professor Waddles: missing numbers and division ---------- */
  function waddles(s, table) {
    var tables = tablesFor(table), wrap = el('div', { class: 'gp' }); s.appendChild(wrap);
    wrap.innerHTML = '<p class="gm-sub">' + esc(tableName(table)) + ' · ' + WADDLES + ' puzzles to reach the pool</p>' +
      '<div class="gp-hill"><div class="gp-slide"></div><div class="gp-pool"></div><div class="gp-run">' + penguinSvg() + '</div></div>' +
      '<div class="gm-q" aria-live="polite"><span class="gm-fact"></span></div><p class="gm-msg"></p>';
    var run = wrap.querySelector('.gp-run'), fact = wrap.querySelector('.gm-fact'), msg = wrap.querySelector('.gm-msg');
    var i = 0, firstRight = 0, cur, tries, t0 = performance.now(), qStart, last = null, box;
    var entry = numberEntry(function () { return box; }, function () { return cur.ans; }, answer);
    wrap.appendChild(entry.pad);
    function place() { run.style.setProperty('--p', i / WADDLES); }
    function next() {
      if (i >= WADDLES) return end();
      var f = pickFact(tables, last), kind = Math.random() < 0.5 ? 'missing' : 'divide'; last = factKey(f.a, f.b); tries = 0; qStart = performance.now();
      var p = f.a * f.b;
      cur = kind === 'missing' ? { a: f.a, b: f.b, ans: f.b, html: f.a + ' × <span class="gm-box ansbox"></span> = ' + p, full: f.a + ' × ' + f.b + ' = ' + p }
        : { a: f.a, b: f.b, ans: f.b, html: p + ' ÷ ' + f.a + ' = <span class="gm-box ansbox"></span>', full: p + ' ÷ ' + f.a + ' = ' + f.b };
      fact.innerHTML = cur.html; box = fact.querySelector('.gm-box'); box.textContent = '?'; box.classList.add('empty');
    }
    function answer(v) {
      var ok = +v === cur.ans, ms = performance.now() - qStart;
      if (tries === 0) logFact(cur.a, cur.b, ok, ms, ok ? cur.a * cur.b : v);
      if (ok) {
        if (tries === 0) firstRight++;
        i++; place(); run.classList.remove('wobble'); NA.sound.good();
        msg.innerHTML = i >= WADDLES ? 'Splash!' : '<b>' + cur.full + '</b> Whee!';
        if (i >= WADDLES) { run.classList.add('splash'); setTimeout(function () { if (alive(wrap)) end(); }, FAST ? 50 : 900); return; }
        next();
      } else {
        tries++; NA.sound.try(); run.classList.remove('wobble'); void run.offsetWidth; run.classList.add('wobble'); entry.lock(true);
        msg.innerHTML = 'Hmm! <b>' + cur.full + '</b>. Type it in.';
        setTimeout(function () { if (alive(wrap)) entry.lock(false); }, 900);
      }
    }
    function end() {
      var t = (performance.now() - t0) / 1000, res = finishRound('waddles', table, firstRight, t);
      endCard(wrap, findGame('waddles'), table, firstRight, t, res, 'right first time, out of ' + WADDLES);
    }
    NA._game = { answer: function () { if (cur && i < WADDLES) entry.type(cur.ans); }, done: false };
    place(); next();
  }

  /* ---------- grown-ups ---------- */
  NA.arcadeGrownups = function () {
    var g = G(), rows = '';
    ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'mix'].forEach(function (t) {
      var w = g.best['worm:' + t], b = g.best['bubbles:' + t], p = g.best['waddles:' + t];
      if (w || b || p) rows += '<tr><td>' + (t === 'mix' ? 'Mixed' : '× ' + t) + '</td><td>' + (w ? w.n : '–') + '</td><td>' + (b ? b.n + '/' + BUBBLES : '–') + '</td><td>' + (p ? p.n + '/' + WADDLES : '–') + '</td></tr>';
    });
    var tricky = trickyFacts(8);
    return el('div', { class: 'gsec' }, '<h2>' + NA.icon('arcade', 'h') + 'Arcade: times tables</h2>' +
      '<p>The KS2 curriculum expects all times tables up to 12 × 12 by the end of Year 4, when children take the national <b>Multiplication Tables Check</b> (25 questions, 6 seconds each). The arcade builds that speed gently: Rocket Bunny starts at the child\'s own pace (8 s) and speeds up as they do, and they only ever race their own best. Wrong facts show the answer, come back later in the round, and go to the mistake notebook and the next check-up.</p>' +
      '<p>Coins: the first ' + PAID_ROUNDS + ' rounds a day pay up to ' + ROUND_MAX + ' each, and beating a best pays ' + PB_BONUS + ' (once per game per day), so lessons stay the main way to earn.</p>' +
      (rows ? '<table class="gt"><tr><th>Table</th><th>Bunny best</th><th>Bubbles</th><th>Waddles</th></tr>' + rows + '</table>' : '<p class="muted">No games played yet.</p>') +
      (tricky.length ? '<p><b>Tricky facts right now:</b> ' + tricky.map(function (f) { return f.a + ' × ' + f.b; }).join(', ') + '</p>' : '') +
      '<p class="muted">Recent answer pace: about ' + Math.round(target() / 100) / 10 + ' s per fact.</p>');
  };
})();
