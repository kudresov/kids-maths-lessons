/* Number Adventures engine: state, spaced review, lesson runner, question kinds, rewards.
   Worlds register themselves with NA.world({...}); see WORLDS.md for the contract. */
(function () {
  'use strict';
  var NA = (window.NA = window.NA || {});
  var KEY = 'na:v1';
  var INTERVALS = [0, 1, 3, 7, 14, 30]; // days, indexed by Leitner box 1..5
  var worlds = [];
  NA.worlds = worlds;

  /* ---------------- utilities ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function strip(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent || ''; }
  function shuffle(a, rng) { a = a.slice(); rng = rng || Math.random; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function mulberry32(seed) { return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rint(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  NA.util = { el: el, esc: esc, shuffle: shuffle, rint: rint, pick: pick, rng: mulberry32, strip: strip };

  var dayOffset = 0;
  try { var m = /[?&]days=(-?\d+)/.exec(location.search); if (m) dayOffset = parseInt(m[1], 10); } catch (e) {}
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5) + dayOffset; }
  function dayLabel(n) { var t = today(); if (n <= t) return 'today'; if (n === t + 1) return 'tomorrow'; return 'in ' + (n - t) + ' days'; }
  NA.today = today;

  /* ---------------- state ---------------- */
  function fresh() { return { v: 1, skills: {}, lessons: {}, badges: {}, stickers: [], bonus: {}, mistakes: [], sheets: {}, feedback: {}, explained: {}, muted: false, name: '', watched: {}, quests: null, worldsDone: {}, coins: 0, earned: 0, outfit: { colour: 'cream' }, owned: ['cream'], games: {}, placed: {} }; }
  // Progress saved before coins existed: pay out what its badges, gold and bonus stars would have earned.
  function load(p) {
    var s = Object.assign(fresh(), p);
    if (p.earned == null) {
      var back = 0; for (var k in s.badges) back += REWARD.badge + (s.badges[k].gold ? REWARD.gold : 0);
      back += Object.keys(s.bonus).length * REWARD.bonus;
      s.coins = s.earned = back;
    }
    return s;
  }
  // Coins follow learning, not clicking: remembering (check-ups, gold) pays most, new learning pays steadily,
  // replaying a lesson already mastered pays almost nothing. Per-answer rates are [first try, after a hint, after seeing the answer].
  // A skip-ahead quiz pays a little per answer and no badge coins: the badge coins come if they play the stop later, gold still needs check-ups.
  var PAY = { learn: [4, 2, 1], memory: [8, 3, 0], replay: [1, 0, 0], place: [2, 0, 0] };
  var REWARD = { watched: 5, streak: 5, fixed: 15, badge: 40, polish: 5, gold: 100, world: 150, bonus: 40, worksheet: 40, explained: 15, paper: 5, quest: 15, quests: 15, placed: 10 };
  var LEVEL = 200; // lifetime coins per level
  var S = fresh();
  try { var raw = localStorage.getItem(KEY); if (raw) { var p = JSON.parse(raw); if (p && p.v === 1) S = load(p); } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  NA.state = function () { return S; };
  NA.save = save;

  /* ---------------- registry ---------------- */
  NA.world = function (w) {
    w.lessons = w.lessons || []; w.bonus = w.bonus || []; w.order = w.order == null ? worlds.length : w.order;
    w.lessons.forEach(function (l) { l.world = w; l.key = w.id + '/' + l.id; l.skill = l.skill || l.key; });
    worlds.push(w); worlds.sort(function (a, b) { return a.order - b.order; });
  };
  // Lessons outside any world (the arcade's times tables) so their mistakes can be re-asked by the warm-up and notebook.
  var extraLessons = [];
  NA.extraLesson = function (l) { l.skill = l.skill || l.key; extraLessons.push(l); };
  function findLesson(key) { for (var x = 0; x < extraLessons.length; x++) if (extraLessons[x].key === key) return extraLessons[x]; for (var i = 0; i < worlds.length; i++) for (var j = 0; j < worlds[i].lessons.length; j++) if (worlds[i].lessons[j].key === key) return worlds[i].lessons[j]; return null; }
  function findWorld(id) { for (var i = 0; i < worlds.length; i++) if (worlds[i].id === id) return worlds[i]; return null; }
  function gens(lesson, which) { var g = lesson[which] && lesson[which].length ? lesson[which] : lesson.practice; return g || []; }
  function make(lesson, gi, rng, which) { var list = gens(lesson, which || 'practice'); var q = list[gi % list.length](rng || Math.random); q.lessonKey = lesson.key; q.genIndex = gi % list.length; q.genSet = which || 'practice'; return q; }
  function regen(q) { if (q.twin) { var t = q.twin(); t.twin = q.twin; t.lessonKey = q.lessonKey; return t; } var l = findLesson(q.lessonKey); return l && q.genIndex != null ? make(l, q.genIndex, Math.random, q.genSet) : null; }
  function unlocked(lesson) { var ls = lesson.world.lessons, i = ls.indexOf(lesson); return i === 0 || !!(S.lessons[ls[i - 1].key] || {}).mastered; }
  function wIcon(w, cls) { return NA.icon(w.icon || w.emoji, cls); }
  function worldDone(w) { return w.lessons.every(function (l) { return (S.lessons[l.key] || {}).mastered; }); }
  // A badge from the skip-ahead quiz counts for the wardrobe only once check-ups have turned it gold.
  function realBadge(b) { return b && (!b.placed || b.gold); }
  function lessonBySkill(skill) { for (var i = 0; i < worlds.length; i++) for (var j = 0; j < worlds[i].lessons.length; j++) if (worlds[i].lessons[j].skill === skill) return worlds[i].lessons[j]; return null; }

  /* ---------------- spaced review (Leitner) ---------------- */
  function skillRec(skill) { return S.skills[skill] || (S.skills[skill] = { box: 0, due: null, hist: [] }); }
  function review(skill, ok) {
    var r = skillRec(skill); if (!r.box) return;
    r.box = ok ? Math.min(5, r.box + 1) : Math.max(1, r.box - 1);
    r.due = today() + INTERVALS[r.box];
    r.hist.push([today(), ok ? 1 : 0]); if (r.hist.length > 30) r.hist.shift();
    if (!ok) { var pl = lessonBySkill(skill), ps = pl && S.lessons[pl.key]; if (ps && ps.placed) ps.gap = today(); }
    if (ok && r.box >= 3) { var b = S.badges[skill]; if (b && !b.gold) { b.gold = today(); earn(REWARD.gold); NA._newGold = (NA._newGold || []).concat(skill); } }
    save();
  }
  function dueSkills() { var t = today(), out = []; for (var k in S.skills) { var r = S.skills[k]; if (r.box && r.due != null && r.due <= t && findLesson(k)) out.push(k); } out.sort(function (a, b) { return S.skills[a].due - S.skills[b].due; }); return out; }
  NA.dueSkills = dueSkills;
  // The home check-up: up to 2 earlier mistakes from any world or the arcade, then due skills, 5 questions at most.
  function checkupItems() {
    var out = oldMistakes(2), used = {}; out.forEach(function (w) { used[w.lesson.skill] = 1; });
    shuffle(dueSkills().filter(function (k) { return !used[k]; }).slice(0, 5 - out.length)).forEach(function (k) {
      var dl = findLesson(k); out.push({ lesson: dl, q: make(dl, Math.floor(Math.random() * 9), null, 'check'), label: wIcon(dl.world, 'inl') + ' ' + esc(dl.title) });
    });
    return out;
  }

  /* ---------------- sound, speech, celebration ---------------- */
  var ac = null;
  function tone(freqs) {
    if (S.muted) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var t = ac.currentTime;
      freqs.forEach(function (f, i) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.22); o.connect(g).connect(ac.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.25); });
    } catch (e) {}
  }
  NA.sound = { good: function () { tone([660, 880]); }, try: function () { tone([440]); }, win: function () { tone([523, 659, 784, 1047]); } };
  function confetti(symbols) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    symbols = symbols || ['⭐', '🎉', '✨', '💜', '🌟'];
    for (var i = 0; i < 18; i++) { var s = el('span', { class: 'burst' }, symbols[i % symbols.length]); s.style.left = (10 + Math.random() * 80) + 'vw'; s.style.top = (50 + Math.random() * 30) + 'vh'; s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); s.style.setProperty('--rot', (Math.random() * 360) + 'deg'); document.body.appendChild(s); setTimeout(function (x) { x.remove(); }.bind(null, s), 1400); }
  }
  NA.confetti = confetti;
  var PRAISE = ['You worked that out yourself!', 'Great checking!', 'Spot on, nice careful working.', 'Yes! You used the rule.', 'Brilliant, you kept going.', 'That is exactly right.'];
  function praise() { return PRAISE[Math.floor(Math.random() * PRAISE.length)]; }
  // Mochi's lines praise effort and method, never speed or "being clever".
  var NUDGE = ['Good try! Mistakes help your brain grow.', 'Ooh, close! Let\'s look again.', 'Tricky one! You can do this.', 'Take your time. I\'m right here.', 'Every try makes you stronger!'];
  var AFTER_REDO = ['You didn\'t give up. That\'s what real mathematicians do!', 'Look at you, fixing it yourself!', 'Yes! You learned that one just now.'];
  var STREAK = { 3: 'Three in a row! 🔥', 5: 'Five in a row! You\'re on fire! 🔥🔥', 8: 'Eight in a row! Wow wow wow! 🌟', 12: 'Twelve in a row! Superstar! 🏆' };
  var TAPS = ['Hehe, that tickles!', 'Let\'s learn something fun today!', 'I love doing maths with you!', 'You can dress me up with your coins! 👗', 'Badges turn gold when you remember them later. 🏅'];
  function rand(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------------- Mochi (the study buddy) ---------------- */
  function mochi(mood, cls, outfit) { return NA.mochi.draw(outfit || S.outfit, mood, { cls: cls }); }
  // A tip or message from Mochi; worlds call it as NA.buddy(html).
  function buddy(html, mood) { return '<div class="buddy">' + mochi(mood || 'happy') + '<div>' + html + '</div></div>'; }
  NA.buddy = buddy;
  NA.ollie = buddy; // older worlds and lesson-builder prompts still call it this
  function fbLine(mood, html, hop) { return '<div class="fbrow">' + mochi(mood, hop ? 'hop' : '') + '<div>' + html + '</div></div>'; }

  /* ---------------- coins + levels ---------------- */
  function level(n) { return Math.floor((n == null ? S.earned : n) / LEVEL) + 1; }
  function earn(n) {
    if (NA.sandbox) return 0;
    if (!n) return 0;
    var before = level(); S.coins += n; S.earned += n; save(); refreshCoins();
    if (level() > before) setTimeout(function () { toast(mochi('wow') + '<div><b>Level ' + level() + '!</b><br>Mochi is so proud of you.</div>'); confetti(['⭐', '🌟', '✨']); NA.sound.win(); }, 600);
    return n;
  }
  NA.earn = earn;
  function coinPill() { return '<span class="coins" aria-label="Coins">' + COIN + ' <b>' + S.coins + '</b></span>'; }
  function refreshCoins() { [].forEach.call(document.querySelectorAll('.coins b'), function (b) { b.textContent = S.coins; }); }
  function coinPop(n) { return n ? ' <span class="coinpop">+' + n + ' ' + COIN + '</span>' : ''; }
  function toast(html) {
    var t = el('div', { class: 'toast', role: 'status' }, html); document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 2600);
  }
  var streak = 0;

  /* ---------------- daily quests ---------------- */
  // Three a day, each pointing at a learning habit. Check-ups and fixing mistakes come first when there are any.
  var QUESTS = {
    checkup: { icon: 'checkup', text: 'Do your check-up', goal: 1, when: function () { return checkupItems().length > 0; } },
    fixed: { icon: 'notebook', text: 'Beat a mistake in your notebook', goal: 1, when: function () { return S.mistakes.some(function (m) { return !m.fixed && !m.paper && m.lesson && findLesson(m.lesson); }); } },
    lesson: { icon: 'star', text: 'Finish a lesson stop', goal: 1 },
    streak: { icon: 'flame', text: 'Get 5 right in a row', goal: 5 },
    first: { icon: 'target', text: 'Get 10 right first time', goal: 10 },
    video: { icon: 'tv', text: 'Watch a lesson video to the end', goal: 1 },
    explain: { icon: 'grownups', text: 'Explain a lesson to a grown-up', goal: 1 },
    best: { icon: 'arcade', text: 'Beat your best in the Arcade', goal: 1 }
  };
  function quests() {
    var t = today();
    if (S.quests && S.quests.day === t) return S.quests;
    var pickd = ['checkup', 'fixed'].filter(function (id) { return QUESTS[id].when(); });
    var rest = shuffle(['lesson', 'streak', 'first', 'video', 'explain'].concat(S.games && S.games.played ? ['best'] : []), mulberry32(t));
    S.quests = { day: t, bonus: false, list: pickd.concat(rest).slice(0, 3).map(function (id) { return { id: id, n: 0, done: false }; }) };
    save(); return S.quests;
  }
  function quest(id, val) {
    if (NA.sandbox) return;
    var qs = quests(), it = qs.list.filter(function (x) { return x.id === id; })[0], def = QUESTS[id];
    if (!it || it.done) return;
    it.n = id === 'streak' ? Math.max(it.n, val || 0) : it.n + (val || 1);
    if (it.n < def.goal) { save(); return; }
    it.n = def.goal; it.done = true; earn(REWARD.quest);
    var all = qs.list.every(function (x) { return x.done; });
    if (all && !qs.bonus) { qs.bonus = true; earn(REWARD.quests); }
    save();
    setTimeout(function () { toast(mochi('cheer') + '<div><b>' + (all ? 'All quests done! 🎉' : 'Quest done!') + '</b><br>' + NA.icon(def.icon, 'inl') + ' ' + def.text + ' +' + (REWARD.quest + (all ? REWARD.quests : 0)) + ' ' + COIN + '</div>'); NA.sound.win(); }, 900);
  }
  NA.quest = quest;
  function questCard() {
    var qs = quests();
    var rows = qs.list.map(function (x) { var d = QUESTS[x.id]; return '<li class="' + (x.done ? 'done' : '') + '"><span class="qi">' + NA.icon(x.done ? 'check' : d.icon) + '</span><span class="qt">' + d.text + (d.goal > 1 && !x.done ? ' <small>' + x.n + '/' + d.goal + '</small>' : '') + '</span><span class="qr">+' + REWARD.quest + ' ' + COIN + '</span></li>'; }).join('');
    return '<section class="quests"><h2>' + NA.icon('quest', 'h') + 'Today\'s quests</h2><ul>' + rows + '</ul><small>' + (qs.bonus ? 'All done today! New quests tomorrow. 🌙' : 'Finish all three for a bonus +' + REWARD.quests + ' ' + COIN) + '</small></section>';
  }
  var COIN = '<i class="coin" aria-hidden="true"></i>'; // drawn, because the coin emoji is missing or grey on some devices

  /* ---------------- answer checking ---------------- */
  function num(v) { if (v == null) return NaN; v = String(v).replace(/[^0-9.\-]/g, ''); return v === '' || v === '.' ? NaN : parseFloat(v); }
  function gcd(a, b) { return b ? gcd(b, a % b) : Math.abs(a); }
  function evaluate(q, value) {
    var res;
    if (q.check) res = q.check(value);
    else if (q.kind === 'number') res = Math.abs(num(value) - q.answer) < 1e-9;
    else if (q.kind === 'text' || q.kind === 'roman') { var norm = function (s) { return String(s).trim().toUpperCase().replace(/\s+/g, ' '); }; res = [].concat(q.answer).some(function (a) { return norm(a) === norm(value); }); }
    else if (q.kind === 'fraction') { var n = +value[0], d = +value[1]; res = q.equivalent ? (d !== 0 && n * q.answer[1] === d * q.answer[0]) : (n === q.answer[0] && d === q.answer[1]); }
    else if (q.kind === 'order' || q.kind === 'cards') res = JSON.stringify(value) === JSON.stringify(q.answer);
    else if (q.kind === 'spot') res = value === q.answer;
    else res = value === q.answer;
    if (typeof res === 'boolean') res = { ok: res };
    if (!res.ok && q.mistakes) for (var i = 0; i < q.mistakes.length; i++) { try { if (q.mistakes[i].test(value)) { res.tag = q.mistakes[i].tag; res.say = q.mistakes[i].say; break; } } catch (e) {} }
    return res;
  }
  NA.evaluate = evaluate;
  function answerText(q) {
    if (q.answerText) return q.answerText;
    if (q.kind === 'fraction') return q.answer[0] + '/' + q.answer[1];
    if (q.kind === 'spot') return 'step ' + (q.answer + 1);
    if (q.kind === 'choice') return strip(q.options[q.answer]);
    if (Array.isArray(q.answer)) return q.answer.join(', ');
    return String(q.answer) + (q.unit ? ' ' + q.unit : '');
  }
  function valueText(q, v) { if (q.kind === 'fraction') return v[0] + '/' + v[1]; if (q.kind === 'spot') return 'step ' + (v + 1); if (q.kind === 'choice') return strip(q.options[v] || ''); if (Array.isArray(v)) return v.join(', '); return String(v) + (q.unit && v !== '' ? ' ' + q.unit : ''); }

  /* ---------------- input widgets ---------------- */
  // Each returns {node, get(), ready(), clear(), lock()}
  function digit(e) { return /^[1-9]$/.test(e.key) ? +e.key : 0; }
  function keypad(keys, onKey) {
    var pad = el('div', { class: 'pad' });
    keys.forEach(function (k) { pad.appendChild(el('button', { type: 'button', class: 'key' + (k === '⌫' ? ' back' : ''), 'aria-label': k === '⌫' ? 'Delete' : k, onclick: function () { onKey(k); } }, k)); });
    return pad;
  }
  function numberInput(q, onChange) {
    var val = '', wrap = el('div', { class: 'numin' });
    var box = el('div', { class: 'ansbox', role: 'textbox', 'aria-label': 'Your answer', tabindex: '0' });
    var unit = q.unit ? el('span', { class: 'unit' }, esc(q.unit)) : null;
    var row = el('div', { class: 'ansrow' }); row.appendChild(box); if (unit) row.appendChild(unit);
    function draw() { box.textContent = val || ' '; box.classList.toggle('empty', !val); onChange(); }
    function key(k) { if (wrap.locked) return; if (k === '⌫') val = val.slice(0, -1); else if (k === '.' && val.indexOf('.') > -1) return; else if (val.length < 8) val += k; draw(); }
    wrap.appendChild(row);
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', q.decimal === false ? '' : '.', '0', '⌫'].filter(Boolean);
    wrap.appendChild(keypad(keys, key));
    wrap._key = function (e) { if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === '.' && q.decimal !== false) key('.'); else if (e.key === 'Backspace') key('⌫'); else return false; return true; };
    draw();
    return { node: wrap, get: function () { return val; }, ready: function () { return val !== '' && val !== '.'; }, clear: function () { val = ''; draw(); }, lock: function () { wrap.locked = true; wrap.classList.add('locked'); }, keyHandler: wrap._key };
  }
  function textInput(q, onChange) {
    var val = '', wrap = el('div', { class: 'numin' });
    var box = el('div', { class: 'ansbox' + (q.kind === 'roman' ? ' roman' : ''), role: 'textbox', 'aria-label': 'Your answer', tabindex: '0' });
    wrap.appendChild(el('div', { class: 'ansrow' })).appendChild(box);
    var keys = q.keys || (q.kind === 'roman' ? ['I', 'V', 'X', 'L', 'C', 'D', 'M', '⌫'] : null);
    function draw() { box.textContent = val || ' '; onChange(); }
    function key(k) { if (wrap.locked) return; if (k === '⌫') val = val.slice(0, -1); else if (val.length < 16) val += k; draw(); }
    if (keys) wrap.appendChild(keypad(keys, key));
    var kh = function (e) { if (e.key === 'Backspace') { key('⌫'); return true; } if (e.key.length === 1 && /[a-z0-9.\/ ]/i.test(e.key)) { var c = q.kind === 'roman' ? e.key.toUpperCase() : e.key; if (keys && keys.indexOf(c) < 0) return false; key(c); return true; } return false; };
    draw();
    return { node: wrap, get: function () { return val; }, ready: function () { return val.trim() !== ''; }, clear: function () { val = ''; draw(); }, lock: function () { wrap.locked = true; }, keyHandler: kh };
  }
  function fractionInput(q, onChange) {
    var v = ['', ''], focus = 0, wrap = el('div', { class: 'numin' });
    var f = el('div', { class: 'fracin' });
    var top = el('button', { type: 'button', class: 'ansbox small', 'aria-label': 'Top number' }), bot = el('button', { type: 'button', class: 'ansbox small', 'aria-label': 'Bottom number' });
    top.onclick = function () { focus = 0; draw(); }; bot.onclick = function () { focus = 1; draw(); };
    f.appendChild(top); f.appendChild(el('hr')); f.appendChild(bot); wrap.appendChild(f);
    function draw() { top.textContent = v[0] || ' '; bot.textContent = v[1] || ' '; top.classList.toggle('focus', focus === 0); bot.classList.toggle('focus', focus === 1); onChange(); }
    function key(k) { if (wrap.locked) return; if (k === '⌫') { if (!v[focus] && focus === 1) focus = 0; else v[focus] = v[focus].slice(0, -1); } else if (k === '↕') focus = 1 - focus; else if (v[focus].length < 3) { v[focus] += k; } draw(); }
    wrap.appendChild(keypad(['1', '2', '3', '4', '5', '6', '7', '8', '9', '↕', '0', '⌫'], key));
    draw();
    return { node: wrap, get: function () { return [v[0], v[1]]; }, ready: function () { return v[0] !== '' && v[1] !== ''; }, clear: function () { v = ['', '']; focus = 0; draw(); }, lock: function () { wrap.locked = true; }, keyHandler: function (e) { if (/^[0-9]$/.test(e.key)) { key(e.key); return true; } if (e.key === 'Backspace') { key('⌫'); return true; } if (e.key === '/' || e.key === 'Tab' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { key('↕'); return true; } return false; } };
  }
  function orderInput(q, onChange) {
    var picked = [], wrap = el('div', { class: 'orderin' }), tray = el('div', { class: 'chips' }), line = el('div', { class: 'orderline', 'aria-live': 'polite' });
    var items = q.shuffled || shuffle(q.items);
    function draw() {
      tray.innerHTML = ''; line.innerHTML = '';
      items.forEach(function (it, i) { var used = picked.indexOf(i) > -1; tray.appendChild(el('button', { type: 'button', 'data-k': i + 1, class: 'chip' + (used ? ' gone' : ''), disabled: used ? 'disabled' : null, onclick: function () { if (!wrap.locked) { picked.push(i); draw(); } } }, it)); if (!used) tray.lastChild.removeAttribute('disabled'); });
      picked.forEach(function (i, n) { line.appendChild(el('button', { type: 'button', class: 'chip placed', onclick: function () { if (!wrap.locked) { picked.splice(n, 1); draw(); } } }, items[i])); if (n < picked.length - 1 && q.sep) line.appendChild(el('span', { class: 'sep' }, q.sep)); });
      if (!picked.length) line.innerHTML = '<span class="hintline">' + (q.placeholder || 'Tap them in order') + '</span>';
      onChange();
    }
    wrap.appendChild(line); wrap.appendChild(tray); draw();
    var kh = function (e) { if (wrap.locked) return false; var n = digit(e); if (n && n <= items.length && picked.indexOf(n - 1) < 0) { picked.push(n - 1); draw(); return true; } if (e.key === 'Backspace' && picked.length) { picked.pop(); draw(); return true; } return false; };
    return { node: wrap, get: function () { return picked.map(function (i) { return items[i]; }); }, ready: function () { return picked.length === items.length; }, clear: function () { picked = []; draw(); }, lock: function () { wrap.locked = true; }, keyHandler: kh };
  }
  function cardsInput(q, onChange) {
    var slots = q.slots.map(function () { return null; }), wrap = el('div', { class: 'cardsin' }), tray = el('div', { class: 'tray' }), sl = el('div', { class: 'slots' });
    function draw() {
      tray.innerHTML = ''; sl.innerHTML = '';
      q.cards.forEach(function (c, i) { var used = slots.indexOf(i) > -1; var b = el('button', { type: 'button', 'data-k': i + 1, class: 'ncard' + (used ? ' used' : ''), onclick: function () { if (wrap.locked || used) return; var j = slots.indexOf(null); if (j > -1) { slots[j] = i; draw(); } } }, esc(c)); tray.appendChild(b); });
      q.slots.forEach(function (s, j) { if (s.before) sl.appendChild(el('span', { class: 'slotlab' }, s.before)); sl.appendChild(el('button', { type: 'button', class: 'slot' + (slots[j] != null ? ' filled' : ''), 'aria-label': s.label || 'Box ' + (j + 1), onclick: function () { if (!wrap.locked) { slots[j] = null; draw(); } } }, slots[j] != null ? esc(q.cards[slots[j]]) : '')); if (s.after) sl.appendChild(el('span', { class: 'slotlab' }, s.after)); });
      onChange();
    }
    wrap.appendChild(sl); wrap.appendChild(tray); draw();
    var filled = [];
    var kh = function (e) {
      if (wrap.locked) return false; var n = digit(e);
      if (n && n <= q.cards.length && slots.indexOf(n - 1) < 0) { var j = slots.indexOf(null); if (j > -1) { slots[j] = n - 1; filled.push(j); draw(); } return true; }
      if (e.key === 'Backspace') { while (filled.length && slots[filled[filled.length - 1]] == null) filled.pop(); if (filled.length) { slots[filled.pop()] = null; draw(); } return true; }
      return false;
    };
    return { node: wrap, get: function () { return slots.map(function (i) { return i == null ? null : q.cards[i]; }); }, ready: function () { return slots.indexOf(null) < 0; }, clear: function () { slots = slots.map(function () { return null; }); filled = []; draw(); }, lock: function () { wrap.locked = true; }, keyHandler: kh };
  }
  function spotInput(q, onChange) {
    var choice = q.kind === 'choice', lines = choice ? q.options : q.lines;
    var sel = null, wrap = el('div', { class: choice ? 'spotin choicein' : 'spotin' });
    var head = choice ? null : el('div', { class: 'spothead' }, '📝 The working, step by step:');
    function choose(i) { if (wrap.locked) return; sel = i; [].forEach.call(wrap.querySelectorAll('.line'), function (c, j) { c.classList.toggle('sel', j === i); }); onChange(); }
    lines.forEach(function (ln, i) { wrap.appendChild(el('button', { type: 'button', class: 'line', onclick: function () { choose(i); } }, '<span class="ln">' + (i + 1) + '</span> ' + ln)); });
    if (head) wrap.insertBefore(head, wrap.firstChild);
    var kh = function (e) { var n = digit(e); if (n && n <= lines.length) { choose(n - 1); return true; } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { choose(sel == null ? 0 : (sel + (e.key === 'ArrowDown' ? 1 : lines.length - 1)) % lines.length); return true; } return false; };
    return { node: wrap, get: function () { return sel; }, ready: function () { return sel !== null; }, clear: function () { sel = null; [].forEach.call(wrap.querySelectorAll('.line'), function (c) { c.classList.remove('sel'); }); onChange(); }, lock: function () { wrap.locked = true; }, keyHandler: kh };
  }
  function customInput(q, onChange) {
    var val = null, isReady = false, wrap = el('div', { class: 'customin' });
    var api = { set: function (v, ready) { val = v; isReady = ready !== false; onChange(); }, unset: function () { isReady = false; onChange(); } };
    var inst = q.mount(wrap, api) || {};
    return { node: wrap, get: function () { return val; }, ready: function () { return isReady; }, clear: function () { if (inst.reset) inst.reset(); isReady = false; onChange(); }, lock: function () { wrap.locked = true; if (inst.lock) inst.lock(); }, showAnswer: inst.showAnswer };
  }
  var INPUTS = { number: numberInput, text: textInput, roman: textInput, fraction: fractionInput, order: orderInput, cards: cardsInput, spot: spotInput, choice: spotInput, custom: customInput };

  /* ---------------- question card ---------------- */
  // opts: {hints:bool (default true), redo:bool (default true), label}
  // resolves {ok, firstTry, hinted, tag}
  var activeKey = null;
  document.addEventListener('keydown', function (e) { if (/^([0-9]|Tab|Enter|Backspace|Arrow\w+)$/.test(e.key)) document.body.classList.add('kbd'); });
  document.addEventListener('pointerdown', function () { document.body.classList.remove('kbd'); });
  document.addEventListener('touchstart', function () {}, { passive: true }); // iOS Safari only shows :active press states with a touch listener
  document.addEventListener('keydown', function (e) { if (activeKey && !e.metaKey && !e.ctrlKey && !e.altKey) { if (activeKey(e)) e.preventDefault(); } });

  function payKind(q, opts) {
    if (opts.pay) return opts.pay;
    var l = q.lessonKey && findLesson(q.lessonKey);
    var st = l && S.lessons[l.key] || {};
    return st.mastered && !st.placed ? 'replay' : 'learn';
  }
  function ask(host, q, opts) {
    opts = opts || {};
    var hints = opts.hints !== false, cue = opts.hints === 'cue', redo = opts.redo !== false; if (cue) hints = false;
    return new Promise(function (resolve) {
      var card = el('div', { class: 'qcard', role: 'group', 'aria-label': 'Question' });
      if (opts.label) card.appendChild(el('div', { class: 'qlabel' }, opts.label));
      var head = el('div', { class: 'qhead' }); card.appendChild(head);
      function drawHead() {
        head.innerHTML = '';
        var vis = typeof q.visual === 'function' ? q.visual() : q.visual;
        if (vis) head.appendChild(el('div', { class: 'visual' }, vis));
        var pr = el('div', { class: 'prompt' }); pr.appendChild(el('div', { class: 'ptext' }, q.prompt)); head.appendChild(pr);
      }
      drawHead(); NA._q = q;
      var attempts = 0, hinted = false, firstTry = null, redoing = false;
      var input, fb = el('div', { class: 'fb', 'aria-live': 'polite' }), actions = el('div', { class: 'actions' });
      var checkBtn = el('button', { type: 'button', class: 'primary big', onclick: submit }, 'Check ✔');
      function build() {
        if (input) input.node.remove();
        var wasReady = false;
        input = null; input = INPUTS[q.kind || 'number'](q, function () {
          if (!input) return; var r = input.ready(); checkBtn.disabled = !r;
          if (r && !wasReady && checkBtn.isConnected) checkBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          wasReady = r;
        });
        card.insertBefore(input.node, fb);
        checkBtn.disabled = !input.ready();
      }
      card.appendChild(fb); actions.appendChild(checkBtn); card.appendChild(actions);
      host.appendChild(card); build();
      card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      activeKey = function (e) { if (e.key === 'Enter') { var b = actions.querySelector('button:not([disabled])'); if (b) b.click(); return true; } return input && input.keyHandler ? input.keyHandler(e) : false; };

      function tried(v) { return TYPED[q.kind || 'number'] ? '<div class="tried">You tried <b>' + esc(valueText(q, v)) + '</b>. Have another go:</div>' : ''; }
      function finish(ok) {
        activeKey = function (e) { if (e.key === 'Enter') { next.click(); return true; } return false; };
        actions.innerHTML = ''; var next = el('button', { type: 'button', class: 'primary big', onclick: function () { activeKey = null; card.classList.add('done'); resolve({ ok: ok, firstTry: firstTry === true, hinted: hinted, tag: lastTag }); } }, 'Next ➜');
        actions.appendChild(next); next.focus({ preventScroll: true });
      }
      var lastTag = null;
      var TYPED = { number: 1, text: 1, roman: 1, fraction: 1, spot: 1, choice: 1 }; // a retry starts from a clean answer
      function reveal() { requestAnimationFrame(function () { (actions.firstChild || fb).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); }
      function submit() {
        if (!input.ready()) return;
        var v = input.get(), r = evaluate(q, v); attempts++;
        if (firstTry === null) firstTry = r.ok;
        if (r.ok) {
          input.lock(); card.classList.add('right'); NA.sound.good();
          var clean = !redoing && firstTry === true;
          streak = clean ? streak + 1 : 0;
          var kind = payKind(q, opts), rate = PAY[kind];
          var got = earn(redoing ? rate[2] : clean ? rate[0] : rate[1]);
          if (clean && streak % 5 === 0 && kind !== 'replay' && kind !== 'place') got += earn(REWARD.streak);
          if (clean && kind !== 'replay') { quest('first'); quest('streak', streak); }
          var msg = redoing ? rand(AFTER_REDO) : (clean && STREAK[streak]) || q.right || praise();
          fb.className = 'fb yes'; fb.innerHTML = fbLine(clean && STREAK[streak] ? 'wow' : 'cheer', '✅ ' + msg + coinPop(got), true);
          finish(clean); reveal(); return;
        }
        streak = 0;
        lastTag = lastTag || r.tag || q.tag || null;
        if (attempts === 1 && !redoing) (opts.onMiss || logMistake)(q, v, r.tag);
        NA.sound.try();
        if (opts.quiet) { // a quiz, not a lesson: no hints, no redo, just the answer and on we go
          input.lock(); card.classList.add('wrong'); if (input.showAnswer) input.showAnswer();
          fb.className = 'fb no'; fb.innerHTML = fbLine('think', opts.quiet + '<div class="cmp"><span>Answer: <b>' + esc(answerText(q)) + '</b></span></div>');
          finish(false); reveal(); return;
        }
        if (cue && attempts === 1 && !redoing) {
          fb.className = 'fb no'; fb.innerHTML = fbLine('think', '🔎 ' + (q.cue || 'Not quite. Look again carefully and try once more.')) + tried(v);
          if (TYPED[q.kind || 'number']) input.clear(); reveal();
          return;
        }
        if (hints && attempts === 1 && !redoing) {
          hinted = true; fb.className = 'fb no';
          fb.innerHTML = fbLine('think', '<span class="nudge">' + rand(NUDGE) + '</span> ' + (r.say ? r.say + ' ' : '') + (q.hint || 'Have another careful look.')) + tried(v);
          if (TYPED[q.kind || 'number']) input.clear(); reveal();
          return;
        }
        // show the worked solution, then (if redo) hide it and ask again from scratch
        input.lock(); card.classList.add('wrong');
        fb.className = 'fb show';
        fb.innerHTML = fbLine('think', '<b>That one was tricky. Let\'s see how it works together.</b>') + '<div class="cmp"><span>Your answer: <b>' + esc(valueText(q, v)) + '</b></span><span>Correct: <b>' + esc(answerText(q)) + '</b></span></div>' + (r.say ? '<p>' + r.say + '</p>' : '') + '<div class="worked">' + (q.worked || '') + '</div>';
        if (input.showAnswer) input.showAnswer();
        reveal();
        actions.innerHTML = '';
        if (redo && !redoing) {
          var again = el('button', { type: 'button', class: 'primary big', onclick: function () { redoing = true; attempts = 0; var t = regen(q); if (t) { q = t; drawHead(); NA._q = q; } card.classList.remove('wrong'); fb.className = 'fb'; fb.innerHTML = t ? '🙈 Hidden! Here is a twin with new numbers. Do it <b>on your own</b>, the same way.' : '🙈 The answer is hidden. Now do it again <b>on your own</b>.'; actions.innerHTML = ''; actions.appendChild(checkBtn); build(); } }, 'I get it! Hide it and give me one to do');
          actions.appendChild(again); again.focus({ preventScroll: true }); reveal();
          activeKey = function (e) { if (e.key === 'Enter') { again.click(); return true; } return false; };
        } else finish(false);
      }
    });
  }
  NA.ask = ask;

  function logMistake(q, v, tag) {
    if (NA.sandbox) return;
    var l = findLesson(q.lessonKey);
    S.mistakes.unshift({ at: today(), lesson: q.lessonKey || null, gen: q.genIndex, set: q.genSet, prompt: strip(q.prompt).slice(0, 160), given: valueText(q, v), correct: answerText(q), tag: tag || q.tag || null, why: (q.mistakes || []).filter(function (m) { return m.tag === tag; }).map(function (m) { return strip(m.say); })[0] || null, fixed: false, world: l ? l.world.id : null });
    if (S.mistakes.length > 200) S.mistakes.length = 200;
    save();
  }

  /* ---------------- screens ---------------- */
  var app;
  function screen(cls) { app.innerHTML = ''; window.scrollTo(0, 0); activeKey = null; LP = null; var s = el('div', { class: 'screen ' + (cls || '') }); app.appendChild(s); return s; }
  function topbar(s, back, title) {
    var b = el('div', { class: 'topbar' });
    b.appendChild(el('a', { href: back || '#/', class: 'back', 'aria-label': 'Back' }, '←'));
    b.appendChild(el('div', { class: 'tt' }, title || ''));
    var mute = el('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Sound on or off', onclick: function () { S.muted = !S.muted; save(); mute.innerHTML = NA.icon(S.muted ? 'soundOff' : 'soundOn'); } }, NA.icon(S.muted ? 'soundOff' : 'soundOn'));
    b.appendChild(el('span', {}, coinPill()).firstChild);
    b.appendChild(mute); s.appendChild(b); return b;
  }
  function levelBar() {
    var into = S.earned % LEVEL;
    return '<div class="lvl"><b>Level ' + level() + '</b><span class="meter" style="--wc:var(--sun)"><i style="width:' + Math.round(100 * into / LEVEL) + '%"></i></span><small>' + (LEVEL - into) + ' ' + COIN + ' to level ' + (level() + 1) + '</small></div>';
  }

  function hud() {
    var into = S.earned % LEVEL;
    return '<div class="hud"><a class="hudme" href="#/shop" aria-label="Dress up Mochi">' + mochi('happy', 'mini') + '</a>' +
      '<div class="hudlvl"><span class="lvlbadge">' + level() + '</span><div><b>Level ' + level() + '</b><span class="xp"><i style="width:' + Math.round(100 * into / LEVEL) + '%"></i></span><small>' + (LEVEL - into) + ' ' + COIN + ' to level ' + (level() + 1) + '</small></div></div>' + coinPill() + '</div>';
  }
  function home() {
    var s = screen('home');
    s.appendChild(el('div', {}, hud()).firstChild);
    var head = el('header', { class: 'hero' });
    head.innerHTML = '<h1>Number Adventures</h1>';
    var hb = el('div', { class: 'homebuddy' });
    var newbie = !Object.keys(S.lessons).length && !Object.keys(S.placed).length;
    var bub = el('div', { class: 'bubble' }, (S.name ? 'Hello ' + esc(S.name) + '! ' : 'Hello! ') + 'I\'m Mochi. Pick an adventure. ' + (newbie ? 'Know some of it already? Every world has a <b>skip-ahead quiz</b>, so you start where you are.' : 'Every badge means you can <b>really</b> do it.'));
    var pet = el('button', { type: 'button', class: 'budbtn', 'aria-label': 'Mochi, your study buddy' }, mochi('happy'));
    pet.onclick = function () { pet.innerHTML = mochi('cheer', 'hop'); bub.innerHTML = rand(TAPS); setTimeout(function () { pet.innerHTML = mochi('happy'); }, 900); };
    hb.appendChild(pet);
    var side = el('div', { class: 'hbside' }); side.appendChild(bub);
    side.appendChild(el('a', { href: '#/shop', class: 'pillbtn' }, NA.icon('wardrobe', 'inl') + ' Dress up Mochi'));
    hb.appendChild(side); head.appendChild(hb);
    s.appendChild(head);
    s.appendChild(el('div', {}, questCard()).firstChild);
    var nCheck = checkupItems().length;
    if (nCheck) s.appendChild(el('a', { href: '#/checkup', class: 'checkup-card' }, NA.icon('checkup', 'big') + '<div><b>Check-up time!</b><br>' + nCheck + (nCheck === 1 ? ' quick question' : ' quick questions') + ' to keep your skills strong.</div><span class="go">Go ➜</span>'));
    var redoable = S.mistakes.filter(function (m) { return !m.fixed && m.lesson && findLesson(m.lesson); });
    s.appendChild(el('h2', { class: 'sect' }, 'Choose a world'));
    var grid = el('div', { class: 'worlds' });
    worlds.forEach(function (w) {
      var done = w.lessons.filter(function (l) { return (S.lessons[l.key] || {}).mastered; }).length;
      var gold = w.lessons.filter(function (l) { return (S.badges[l.skill] || {}).gold; }).length;
      var c = el('a', { href: '#/w/' + w.id, class: 'world-card' + (done && done === w.lessons.length ? ' complete' : ''), style: '--wc:var(--' + (w.colour || 'violet') + ');--ws:var(--soft-' + (w.colour || 'violet') + ')' });
      c.innerHTML = '<span class="wart">' + wIcon(w) + '</span><b>' + esc(w.title) + '</b><span class="wsub">' + esc(w.summary || '') + '</span><span class="meter"><i style="width:' + (w.lessons.length ? Math.round(100 * done / w.lessons.length) : 0) + '%"></i></span><span class="wcount">' + NA.icon('star', 'inl') + ' ' + done + '/' + w.lessons.length + (gold ? ' &nbsp;' + NA.icon('crown', 'inl') + ' ' + gold : '') + '</span>';
      grid.appendChild(c);
    });
    s.appendChild(grid);
    if (NA.arcadeCard) s.appendChild(NA.arcadeCard());
    var row = el('nav', { class: 'navtiles' });
    row.appendChild(el('a', { href: '#/garden', class: 'navtile' }, NA.icon('garden') + '<b>Garden</b>'));
    row.appendChild(el('a', { href: '#/notebook', class: 'navtile' }, NA.icon('notebook') + '<b>Mistakes</b>' + (redoable.length ? '<span class="count">' + redoable.length + '</span>' : '')));
    row.appendChild(el('a', { href: '#/shop', class: 'navtile' }, NA.icon('wardrobe') + '<b>Wardrobe</b>'));
    row.appendChild(el('a', { href: '#/grownups', class: 'navtile quiet' }, NA.icon('grownups') + '<b>Grown-ups</b>'));
    s.appendChild(row);
    s.appendChild(gardenStrip());
  }

  function worldScreen(id) {
    var w = findWorld(id); if (!w) return home();
    var s = screen('world'); topbar(s, '#/', wIcon(w, 't') + esc(w.title));
    if (w.intro) s.appendChild(el('div', { class: 'intro' }, buddy(w.intro)));
    var pc = placeCard(w); if (pc) s.appendChild(pc);
    var nodes = [], here = -1;
    w.lessons.forEach(function (l, i) {
      var st = S.lessons[l.key] || {}, open = unlocked(l), gold = (S.badges[l.skill] || {}).gold;
      var state = st.mastered && !st.gap ? (gold ? 'gold' : 'done') : open ? 'open' : 'locked';
      if (state === 'open' && here < 0) here = nodes.length;
      nodes.push({ href: open ? '#/l/' + l.key : null, state: state, num: i + 1, art: state === 'locked' ? NA.icon('lock') : NA.icon(l.icon || '⭐'),
        corner: state === 'gold' ? 'crown' : state === 'done' ? 'check' : null, title: l.title,
        sub: st.gap ? 'The check-up found a gap. Play this stop!' : st.mastered ? (gold ? 'Gold! It stuck.' : st.placed ? 'You knew it! ' + ((S.skills[l.skill] || {}).due != null ? 'Check-up ' + dayLabel(S.skills[l.skill].due) : '') : (S.skills[l.skill] || {}).due != null ? 'Check-up ' + dayLabel(S.skills[l.skill].due) : 'Badge earned') : open ? (l.goal || '') : 'Finish the stop before' });
    });
    var all = worldDone(w);
    function extra(icon, title, href, open, done, sub) { nodes.push({ href: open ? href : null, state: (done ? 'done' : open ? 'open' : 'locked') + ' extra', art: NA.icon(open || done ? icon : 'lock'), corner: done ? 'star' : null, title: title, sub: open ? sub : 'Unlocks when you finish the stops above' }); }
    if (w.worksheet) extra('worksheet', w.worksheet.title || 'Your worksheet', '#/ws/' + w.id, all, S.bonus[w.id + ':ws'], 'The real questions from school');
    if (w.paper !== false && w.lessons.length) extra('pencil', 'Paper practice', '#/paper/' + w.id, all || w.lessons.some(function (l) { return (S.lessons[l.key] || {}).mastered; }), false, 'Print it, solve with a pencil, show your working');
    w.bonus.forEach(function (b) { extra('star', b.title, '#/b/' + w.id + '/' + b.id, all || (b.after && (S.lessons[w.id + '/' + b.after] || {}).mastered), S.bonus[w.id + ':' + b.id], 'Bonus puzzle'); });
    // nodes sway left and right along one path, like a level-select screen
    var ROW = 124, H = nodes.length * ROW, xs = nodes.map(function (_, i) { return 50 + 26 * Math.sin(i * 1.15 + 0.4); });
    var d = xs.map(function (x, i) { var y = i * ROW + ROW / 2; if (!i) return 'M' + x.toFixed(1) + ' ' + y; var px = xs[i - 1], py = y - ROW; return 'C' + px.toFixed(1) + ' ' + (py + ROW / 2) + ' ' + x.toFixed(1) + ' ' + (y - ROW / 2) + ' ' + x.toFixed(1) + ' ' + y; }).join(' ');
    var trail = el('div', { class: 'trail', style: 'height:' + H + 'px;--wc:var(--' + (w.colour || 'violet') + ')' });
    trail.innerHTML = '<svg class="road" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '" class="r1"/><path d="' + d + '" class="r2"/></svg>';
    nodes.forEach(function (n, i) {
      var side = xs[i] < 50 ? 'r' : 'l';
      var inner = (i === here ? '<span class="youhere">' + mochi('happy', 'mini') + '</span>' : '') + '<span class="nd">' + n.art + (n.num ? '<span class="nnum">' + n.num + '</span>' : '') + (n.corner ? '<span class="ncorner">' + NA.icon(n.corner) + '</span>' : '') + '</span><span class="nl ' + side + '"><b>' + esc(n.title) + '</b><small>' + esc(n.sub) + '</small></span>';
      var attrs = { class: 'node ' + n.state, style: '--x:' + xs[i].toFixed(1) + ';left:' + xs[i].toFixed(1) + '%;top:' + (i * ROW + ROW / 2) + 'px', 'aria-label': n.title + (n.state.indexOf('locked') > -1 ? ', locked' : '') };
      if (n.href) attrs.href = n.href;
      trail.appendChild(el(n.href ? 'a' : 'div', attrs, inner));
    });
    s.appendChild(trail);
    var vids = []; w.lessons.forEach(function (l) { (l.videos || []).forEach(function (v) { vids.push(v); }); }); (w.videos || []).forEach(function (v) { vids.push(v); });
    if (vids.length) { var box = el('details', { class: 'videos' }); box.innerHTML = '<summary>' + NA.icon('tv', 'inl') + ' Watch someone explain it</summary>' + videoList(vids); s.appendChild(box); }
  }
  function videoList(vids) { return '<ul class="vlist">' + vids.map(function (v) { return '<li><a href="' + esc(v.url) + '" target="_blank" rel="noopener">▶ ' + esc(v.title) + '</a> <small>' + esc(v.channel || '') + (v.minutes ? ' · ' + v.minutes + ' min' : '') + '</small>' + (v.why ? '<br><small class="muted">' + esc(v.why) + '</small>' : '') + '</li>'; }).join('') + '</ul>'; }

  /* ---------------- lesson runner ---------------- */
  function lessonScreen(key) {
    var l = findLesson(key); if (!l) return home();
    if (!unlocked(l) && !NA.reviewing) { location.hash = '#/w/' + l.world.id; return; }
    var s = screen('lesson'); topbar(s, '#/w/' + l.world.id, esc(l.title));
    var stages = ['Warm-up', 'Intro', 'Learn', 'Example', 'Practise', 'Show me'];
    var at = function (name) { return stages.indexOf(name); };
    var prog = el('ol', { class: 'stages' }); stages.forEach(function (t) { prog.appendChild(el('li', {}, t)); }); s.appendChild(prog);
    var body = el('div', { class: 'lbody' }); s.appendChild(body);
    function stage(i) { [].forEach.call(prog.children, function (c, j) { c.className = j < i ? 'past' : j === i ? 'now' : ''; }); body.innerHTML = ''; window.scrollTo(0, 0); }
    var mastered = !!(S.lessons[l.key] || {}).mastered;

    var li = l.world.lessons.indexOf(l);
    var lp = el('div', { class: 'lprog' }, '<div class="lpbar"><i></i></div><div class="lptxt"></div>'); s.insertBefore(lp, body);
    LP = { done: 0, rest: {}, fill: lp.querySelector('i'), txt: lp.querySelector('.lptxt'), where: 'Lesson ' + (li + 1) + ' of ' + l.world.lessons.length };

    (async function run() {
      // 1. warm-up: yesterday's mistakes first (fresh numbers), then skills due a check-up
      var warm = warmups(l);
      var learnSteps = (l.learn || []).length + (l.realWorld ? 1 : 0), need = l.need || NEED;
      LP.rest = { warm: warm.length, intro: 1, learn: learnSteps, ex: l.worked ? 1 : 0, prac: need, show: SHOW }; lpDraw();
      if (warm.length) {
        stage(0); body.appendChild(el('h2', {}, NA.icon('flame', 'h') + 'Warm-up'));
        body.appendChild(el('p', {}, warm[0].mistake ? 'First, one that was tricky last time. Fresh numbers, same idea. You\'ve got this!' : 'Some things you learned before. Answer from memory!'));
        for (var i = 0; i < warm.length; i++) {
          var w = warm[i], r = await ask(body, w.q, { hints: true, pay: 'memory', label: w.label });
          if (w.mistake && r.firstTry) { w.mistake.fixed = true; var got = earn(REWARD.fixed); quest('fixed'); save(); if (got) toast(mochi('wow') + '<div><b>Mistake beaten!</b> +' + got + ' ' + COIN + '</div>'); }
          review(w.lesson.skill, r.firstTry); lpStep('warm');
        }
      }
      // 2. intro: what today is about, with an optional short video
      stage(at('Intro')); await intro(body, l, mastered); lpStep('intro');
      // 3. learn by playing (each step may carry a quick try that must be solved)
      stage(at('Learn'));
      await learn(body, l, mastered);
      // 4. worked example
      if (l.worked) { stage(at('Example')); await worked(body, l.worked); lpStep('ex'); }
      // 5. practise until enough right, then show it from memory
      var passed = false;
      while (!passed) {
        stage(at('Practise')); await practise(body, l);
        stage(at('Show me')); passed = await showMe(body, l);
        if (!passed) { lpSet('prac', need); lpSet('show', SHOW); body.innerHTML = ''; body.appendChild(el('div', { class: 'note' }, buddy('Nearly! A little more practice and you will have it. Let\'s go again with new numbers.'))); await nextBtn(body, 'Practise again'); }
      }
      // 6. close
      lp.remove(); close(body, l);
    })();
  }
  // Up to 3 warm-up questions from this lesson's own world: at most 2 mistakes from earlier days (newest first, one per
  // question type), then due check-ups. Other worlds wait for the home check-up, so a new topic never opens with an old one.
  var NEED = 3, SHOW = 3;
  function oldMistakes(max, keep) {
    var t = today(), out = [], seen = {};
    S.mistakes.forEach(function (m) {
      if (out.length >= max || m.fixed || m.paper || !m.lesson || m.at >= t) return;
      var ml = findLesson(m.lesson), k = m.lesson + ':' + m.set + ':' + m.gen; if (!ml || seen[k] || (keep && !keep(ml))) return; seen[k] = 1;
      var ago = t - m.at;
      out.push({ mistake: m, lesson: ml, q: make(ml, m.gen || 0, null, m.set || 'practice'), label: NA.icon('notebook', 'inl') + ' ' + (ago === 1 ? 'Tricky one from yesterday' : 'Tricky one from ' + ago + ' days ago') + ': ' + esc(ml.title) });
    });
    return out;
  }
  function warmups(l) {
    var same = function (ml) { return ml.world === l.world; };
    var out = oldMistakes(2, same);
    var used = {}; out.forEach(function (w) { used[w.lesson.skill] = 1; });
    dueSkills().filter(function (k) { return k !== l.skill && !used[k] && same(findLesson(k)); }).slice(0, 3 - out.length).forEach(function (k) {
      var dl = findLesson(k); out.push({ lesson: dl, q: make(dl, Math.floor(Math.random() * 99), null, 'check'), label: wIcon(dl.world, 'inl') + ' ' + esc(dl.title) });
    });
    return out;
  }
  NA._lessonScreen = lessonScreen;

  // Lesson progress: how many steps are left and roughly how long. Each stage reports what it still has to do.
  var LP = null, MIN_PER_STEP = 0.75;
  function lpSet(stage, n) { if (!LP) return; LP.rest[stage] = Math.max(0, n); lpDraw(); }
  function lpStep(stage, after) { if (!LP) return; LP.done++; if (after != null) LP.rest[stage] = Math.max(0, after); else if (LP.rest[stage] > 0) LP.rest[stage]--; lpDraw(); }
  function lpDraw() {
    var rest = 0; for (var k in LP.rest) rest += LP.rest[k];
    var pct = Math.round(100 * LP.done / Math.max(1, LP.done + rest));
    LP.fill.style.width = pct + '%';
    LP.txt.innerHTML = LP.where + ' · ' + (rest ? rest + ' step' + (rest === 1 ? '' : 's') + ' left, about ' + Math.max(1, Math.round(rest * MIN_PER_STEP)) + ' min' : 'last step!');
  }

  function nextBtn(host, label) { return new Promise(function (res) { var b = el('button', { type: 'button', class: 'primary big', onclick: function () { activeKey = null; b.remove(); res(); } }, label || 'Next ➜'); var a = el('div', { class: 'actions' }); a.appendChild(b); host.appendChild(a); b.focus({ preventScroll: true }); activeKey = function (e) { if (e.key === 'Enter') { b.click(); return true; } return false; }; }); }

  async function learn(body, l, mastered) {
    var steps = l.learn || [];
    if (l.realWorld) steps = steps.concat([{ title: '🌍 Where you will see it', html: l.realWorld }]);
    for (var i = 0; i < steps.length; i++) {
      var st = steps[i]; body.innerHTML = ''; window.scrollTo(0, 0);
      var card = el('div', { class: 'learn' });
      var h = el('h2', {}, NA.icon('bulb', 'h') + '<span class="stepn">' + (i + 1) + '/' + steps.length + '</span> ' + st.title); card.appendChild(h);
      if (st.html) card.appendChild(el('div', { class: 'lhtml' }, st.html));
      var mount = el('div', { class: 'lmount' }); card.appendChild(mount); body.appendChild(card);
      var played = null, playedP = st.wait && !mastered ? new Promise(function (r) { played = r; }) : null;
      if (st.mount) { try { st.mount(mount, played || function () {}); } catch (e) { console.error(e); if (played) played(); } }
      if (playedP) await playedP;
      if (st.try) {
        card.appendChild(el('h3', { class: 'trytitle' }, NA.icon('hand', 'h') + 'Your turn'));
        var ok = false;
        while (!ok) { var q = st.try(Math.random); q.lessonKey = l.key; q.twin = function () { return st.try(Math.random); }; var r = await ask(card, q, { hints: true }); ok = r.ok || r.firstTry; if (!ok) { card.appendChild(el('p', { class: 'muted' }, 'One more like that, so it really sticks:')); var q2 = st.try(Math.random); q2.lessonKey = l.key; var r2 = await ask(card, q2, { hints: true }); ok = r2.ok; } }
        lpStep('learn'); continue;
      }
      await nextBtn(body, i === steps.length - 1 ? 'Got it ➜' : 'Next ➜'); lpStep('learn');
    }
  }

  // YouTube's player API tells us when the video ends; without it (offline, blocked) the plain embed still plays.
  var ytApi = null;
  function loadYT() {
    if (ytApi) return ytApi;
    ytApi = new Promise(function (res) {
      if (window.YT && window.YT.Player) return res(window.YT);
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) prev(); res(window.YT); };
      var sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.onerror = function () { ytApi = null; res(null); };
      document.head.appendChild(sc); setTimeout(function () { res(window.YT && window.YT.Player ? window.YT : null); }, 6000);
    });
    return ytApi;
  }
  // Intro: a few friendly sentences on today's idea, and (if the lesson has one) a short video.
  // The video is optional: Next works straight away, and watching to the end still earns coins.
  function introText(l) { return l.intro || ('Today: <b>' + esc(l.goal || l.title) + '</b>. By the end you will be able to ' + esc(l.can || 'do it on your own') + '.'); }
  function intro(body, l, mastered) {
    var v = (l.videos || [])[0], seen = v && !!S.watched[v.id];
    body.innerHTML = ''; window.scrollTo(0, 0);
    var card = el('div', { class: 'learn watch' });
    card.appendChild(el('h2', {}, NA.icon('bulb', 'h') + esc(l.title)));
    var say = el('div', {}, buddy(introText(l)));
    card.appendChild(say);
    var slot = null;
    if (v) {
      card.appendChild(el('p', { class: 'vlead' }, NA.icon('tv', 'inl') + ' ' + (seen || mastered ? 'Watch it again if you like, it helps it stick.' : 'Want to see someone explain it? This video is about ' + v.minutes + ' minute' + (v.minutes === 1 ? '' : 's') + '. You can also skip straight to playing.')));
      var frame = el('div', { class: 'vframe' }); slot = el('div'); frame.appendChild(slot); card.appendChild(frame);
      card.appendChild(el('p', { class: 'vcredit muted' }, esc(v.title) + ' · ' + esc(v.channel)));
    }
    body.appendChild(card);
    return new Promise(function (res) {
      var actions = el('div', { class: 'actions' }), go = el('button', { type: 'button', class: 'primary big' }, 'Let\'s play ➜');
      var player = null;
      function leave() { activeKey = null; try { if (player && player.destroy) player.destroy(); } catch (e) {} res(); }
      go.onclick = leave;
      actions.appendChild(go); card.appendChild(actions);
      activeKey = function (e) { if (e.key === 'Enter') { go.click(); return true; } return false; };
      if (!v) return;
      function ended() {
        var first = !S.watched[v.id]; S.watched[v.id] = today();
        var got = first ? earn(REWARD.watched) : 0; if (first) quest('video'); save();
        say.innerHTML = buddy('You watched it all the way through! Now let\'s try it ourselves.' + coinPop(got), 'cheer');
        go.focus({ preventScroll: true });
      }
      function plain() { slot.outerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&playsinline=1" title="' + esc(v.title) + '" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'; }
      loadYT().then(function (YT) {
        if (!slot.isConnected) return;
        if (!YT) return plain();
        try {
          player = new YT.Player(slot, { videoId: v.id, host: 'https://www.youtube-nocookie.com', playerVars: { rel: 0, playsinline: 1, modestbranding: 1 }, events: { onStateChange: function (e) { if (e.data === 0) ended(); } } });
        } catch (e) { plain(); }
      });
    });
  }


  async function worked(body, w) {
    body.innerHTML = '';
    var card = el('div', { class: 'learn worked-ex' });
    card.appendChild(el('h2', {}, NA.icon('magnifier', 'h') + 'Watch me do one'));
    if (w.problem) card.appendChild(el('div', { class: 'lhtml' }, w.problem));
    var vis = typeof w.visual === 'function' ? w.visual() : w.visual; if (vis) card.appendChild(el('div', { class: 'visual' }, vis));
    var list = el('ol', { class: 'wsteps' }); card.appendChild(list); body.appendChild(card);
    for (var i = 0; i < w.steps.length; i++) { list.appendChild(el('li', {}, w.steps[i])); if (i < w.steps.length - 1) await nextBtn(card, 'Next step'); }
    if (w.why) {
      // self-explanation: pick the step that explains why (the one place a choice is allowed)
      card.appendChild(el('h3', {}, '🤔 ' + w.why.prompt));
      var ok = false, wrap = el('div', { class: 'whyopts' }), fb = el('div', { class: 'fb' }); card.appendChild(wrap); card.appendChild(fb);
      await new Promise(function (res) {
        activeKey = function (e) { var n = digit(e); if (n && n <= wrap.children.length) { wrap.children[n - 1].click(); return true; } return false; };
        w.why.options.forEach(function (o, i) { wrap.appendChild(el('button', { type: 'button', class: 'line', onclick: function () { if (ok) return; if (i === w.why.answer) { ok = true; activeKey = null; this.classList.add('right'); fb.className = 'fb yes'; fb.innerHTML = '✅ ' + (w.why.explain || 'Yes, that is the key step.'); NA.sound.good(); res(); } else { this.classList.add('nope'); fb.className = 'fb no'; fb.innerHTML = 'Look again: which step uses the rule?'; } } }, '<span class="ln">' + (i + 1) + '</span> ' + o)); });
      });
    }
    await nextBtn(card, 'Now I try ➜');
  }

  async function practise(body, l) {
    body.innerHTML = ''; body.appendChild(el('h2', {}, NA.icon('pencil', 'h') + 'Practise'));
    body.appendChild(el('div', { class: 'note' }, buddy('Work it out yourself. Use paper if it helps! Every right answer earns coins. ' + COIN)));
    var need = l.need || NEED, right = 0, wrong = 0, n = 0, retest = [], dropped = false, gi = 0;
    var dots = el('div', { class: 'pdots', 'aria-live': 'polite' }); body.appendChild(dots);
    function drawDots() { var h = ''; for (var d = 0; d < need; d++) h += '<i class="' + (d < right ? 'on' : '') + '"></i>'; dots.innerHTML = h + '<span>' + (right >= need ? 'Done!' : right + ' of ' + need + ' right first time') + '</span>'; }
    drawDots();
    while (right < need && n < 8) {
      var q;
      if (retest.length && (n - retest[0].at) >= 2) q = regen(retest.shift().q) || make(l, gi++);
      else q = make(l, gi++);
      var r = await ask(body, q, { hints: true });
      n++; if (r.firstTry) right++; else { wrong++; retest.push({ q: q, at: n }); }
      drawDots(); lpStep('prac', n >= 8 ? 0 : need - right);
      if (!dropped && n >= 3 && wrong / n > 0.4) {
        dropped = true; body.innerHTML = '';
        body.appendChild(el('div', { class: 'note' }, buddy('Let\'s look at the idea again together. Going back a step is what good mathematicians do.')));
        var lastLearn = (l.learn || []).filter(function (x) { return !x.try; }).slice(-1)[0];
        if (lastLearn) { var c = el('div', { class: 'learn' }); c.appendChild(el('h2', {}, lastLearn.title)); c.appendChild(el('div', { class: 'lhtml' }, lastLearn.html || '')); var mnt = el('div'); c.appendChild(mnt); body.appendChild(c); if (lastLearn.mount) try { lastLearn.mount(mnt); } catch (e) {} }
        await nextBtn(body, 'Back to practice');
        if (l.worked) await worked(body, l.worked);
        body.innerHTML = ''; body.appendChild(el('h2', {}, NA.icon('pencil', 'h') + 'Practise')); body.appendChild(dots); right = 0; wrong = 0; n = 0; drawDots(); lpSet('prac', need);
      }
    }
  }

  async function showMe(body, l) {
    body.innerHTML = ''; body.appendChild(el('h2', {}, NA.icon('target', 'h') + 'Show me you can do it'));
    body.appendChild(el('div', { class: 'note' }, buddy('Three questions from memory. Take your time, there is no clock. I believe in you!')));
    var own = 0, items = [0, 1, 2].map(function (i) { return make(l, i + Math.floor(Math.random() * 5), null, 'check'); });
    for (var i = 0; i < items.length; i++) { var r = await ask(body, items[i], { hints: 'cue', redo: true, label: 'Question ' + (i + 1) + ' of ' + items.length }); if (r.firstTry) own++; lpStep('show'); }
    return own >= 2;
  }

  var STICKERS = ['🦄', '🐙', '🦊', '🐢', '🦋', '🐝', '🌈', '🍩', '🚀', '🪐', '🐳', '🦖', '🍉', '🎈', '🧁', '🐼', '🦜', '🌵', '🍄', '🐧'];
  function close(body, l) {
    body.innerHTML = ''; window.scrollTo(0, 0);
    var st0 = S.lessons[l.key] || {}, first = !st0.mastered || !!st0.placed;
    S.lessons[l.key] = Object.assign(st0, { mastered: st0.mastered || today(), last: today() }); delete st0.placed; delete st0.gap;
    if (S.badges[l.skill]) delete S.badges[l.skill].placed;
    var rec = skillRec(l.skill); if (!rec.box) { rec.box = 1; rec.due = today() + INTERVALS[1]; }
    if (!S.badges[l.skill]) S.badges[l.skill] = { at: today(), gold: false };
    var got = earn(first ? REWARD.badge : REWARD.polish);
    var wholeWorld = worldDone(l.world) && !S.worldsDone[l.world.id];
    if (wholeWorld) { S.worldsDone[l.world.id] = today(); got += earn(REWARD.world); }
    quest('lesson');
    save(); NA.sound.win(); confetti();
    var c = el('div', { class: 'closecard' });
    var b = l.badge || { icon: '🏅', name: l.title };
    c.innerHTML = '<div class="badge-big">' + NA.medal(b.icon, 'silver') + '</div><h2>' + (first ? 'New badge: ' : 'Badge polished: ') + esc(b.name) + '</h2><p class="can">You can now ' + esc(l.can || l.goal || l.title) + '!</p>' + (wholeWorld ? '<p class="can">🌍 You finished the whole of ' + esc(l.world.title) + '!</p>' : '') + '<p class="earned">' + coinPop(got) + (wholeWorld ? ' for your badge and your world' : ' for your badge') + '</p>' + buddy('I\'ll check it with you again ' + dayLabel(rec.due) + '. Pass the check-ups and your badge turns gold. 🏅', 'wow');
    if (l.explain) c.appendChild(el('div', { class: 'explain' }, buddy('<b>Tell a grown-up:</b> ' + l.explain)));
    if (l.explain) { var ex = el('button', { type: 'button', class: 'pillbtn', onclick: function () { var paid = !S.explained[l.key]; S.explained[l.key] = today(); if (paid) { earn(REWARD.explained); quest('explain'); } save(); ex.textContent = '👏 Explained!' + (paid ? ' +' + REWARD.explained + ' coins' : ''); ex.disabled = true; } }, '👪 Grown-up: tap when they have explained it'); c.appendChild(ex); }
    body.appendChild(c);
    if (first && Math.random() < 0.3) chest(body);
    var a = el('div', { class: 'actions' });
    var nl = l.world.lessons[l.world.lessons.indexOf(l) + 1];
    if (nl) a.appendChild(el('a', { class: 'primary big btnlink', href: '#/l/' + nl.key }, 'Next stop: ' + esc(nl.title) + ' ➜'));
    a.appendChild(el('a', { class: 'pillbtn', href: '#/w/' + l.world.id }, 'Back to the map'));
    body.appendChild(a);
  }
  function chest(host) {
    var left = STICKERS.filter(function (x) { return S.stickers.indexOf(x) < 0; }); if (!left.length) return;
    var st = pick(Math.random, left);
    var box = el('button', { type: 'button', class: 'chest', 'aria-label': 'A surprise! Tap to open' }, NA.icon('gift') + '<small>A surprise appeared! Tap it.</small>');
    box.onclick = function () { S.stickers.push(st); save(); box.innerHTML = '<span class="sticker">' + st + '</span><small>New sticker for your garden!</small>'; box.disabled = true; confetti([st]); NA.sound.win(); };
    host.appendChild(box);
  }

  /* ---------------- check-up (spaced review) ---------------- */
  async function checkup() {
    var s = screen('checkup'); topbar(s, '#/', NA.icon('checkup', 't') + 'Check-up');
    var body = el('div', { class: 'lbody' }); s.appendChild(body);
    var items = checkupItems();
    if (!items.length) { body.innerHTML = buddy('Nothing to check today. Your skills are fresh! 🌱'); return; }
    var t0 = today();
    body.appendChild(el('div', { class: 'note' }, buddy(items.some(function (w) { return !w.mistake && S.skills[w.lesson.skill].due < t0 - 2; }) ? 'Welcome back! Let\'s wake up your skills.' : 'A few quick questions from memory.')));
    NA._newGold = [];
    var good = 0;
    for (var i = 0; i < items.length; i++) {
      var w = items[i], r = await ask(body, w.q, { hints: true, pay: 'memory', label: w.label });
      if (w.mistake && r.firstTry) { w.mistake.fixed = true; var got = earn(REWARD.fixed); quest('fixed'); save(); if (got) toast(mochi('wow') + '<div><b>Mistake beaten!</b> +' + got + ' ' + COIN + '</div>'); }
      review(w.lesson.skill, r.firstTry); if (r.firstTry) good++;
    }
    quest('checkup');
    body.innerHTML = '';
    var c = el('div', { class: 'closecard' });
    c.innerHTML = '<div class="badge-big">' + NA.icon(NA._newGold.length ? 'crown' : 'checkup') + '</div><h2>' + good + ' of ' + items.length + ' from memory</h2>' + (NA._newGold.length ? '<p class="can">Gold badge' + (NA._newGold.length > 1 ? 's' : '') + ': ' + NA._newGold.map(function (k) { return esc(findLesson(k).title); }).join(', ') + '. That learning has stuck!</p>' : '<p>Every check-up makes the memory stronger, even the tricky ones.</p>');
    if (NA._newGold.length) { confetti(['🏅', '✨', '⭐']); NA.sound.win(); }
    body.appendChild(c); body.appendChild(el('div', { class: 'actions' }, '<a class="primary big btnlink" href="#/">Home</a>'));
  }

  /* ---------------- skip-ahead quiz (placement) ---------------- */
  // Climbs the world's stops in order from the first one not yet mastered. Each stop gets 2 questions from
  // its `check` set (a 3rd when it is 1 of 2); 2 right first time ticks the stop off. The first stop that
  // isn't known is the gap: the quiz stops there and that stop opens. Ticked stops get a "tested out" badge
  // and a check-up tomorrow, so spaced review confirms them (and turns them gold) or flags a gap to play.
  // A lesson can opt out with `place: false` (the quiz stops before it).
  function placeLadder(w) {
    var ls = w.lessons, i = 0;
    while (i < ls.length && (S.lessons[ls[i].key] || {}).mastered) i++;
    var out = []; for (; i < ls.length && ls[i].place !== false; i++) out.push(ls[i]);
    return out;
  }
  function placeCard(w) {
    var ladder = placeLadder(w), p = S.placed[w.id];
    if (ladder.length < 2 || (p && p.at >= today())) return null;
    var fresh = !w.lessons.some(function (l) { return (S.lessons[l.key] || {}).mastered; }) && !p;
    if (!fresh) return el('a', { href: '#/place/' + w.id, class: 'placelink' }, NA.icon('target', 'inl') + ' Know the next stops already? Take the skip-ahead quiz');
    return el('a', { href: '#/place/' + w.id, class: 'place-card' }, NA.icon('target', 'big') + '<div><b>Know some of this already?</b><br>Take the skip-ahead quiz and start where you are.</div><span class="go">Go ➜</span>');
  }
  // Questions for one stop: different generators where it has them, skipping hands-on ones that need a lesson around them.
  function placeQs(l, n) {
    var list = gens(l, 'check'), order = shuffle(list.map(function (_, i) { return i; })), qs = [], fallback = [];
    for (var k = 0; qs.length < n && k < n * 4; k++) {
      var q = make(l, order[k % order.length], Math.random, 'check');
      if (q.kind === 'custom') fallback.push(q); else qs.push(q);
    }
    return qs.concat(fallback).slice(0, n);
  }
  async function placementScreen(wid) {
    var w = findWorld(wid); if (!w) return home();
    var s = screen('lesson'); topbar(s, '#/w/' + wid, NA.icon('target', 't') + 'Skip-ahead quiz');
    var body = el('div', { class: 'lbody' }); s.appendChild(body);
    var ladder = placeLadder(w);
    if (ladder.length < 2) { location.hash = '#/w/' + wid; return; }
    var startAt = w.lessons.indexOf(ladder[0]);
    body.appendChild(el('div', { class: 'note' }, buddy('Let\'s find out what you know already! I\'ll ask about each stop on the map, in order. <b>From memory, no hints.</b><br>Every stop you know gets a tick and you jump ahead. When we reach something new, we stop and learn it together. Not knowing is fine, that\'s what the lessons are for!', 'wow')));
    body.appendChild(el('p', { class: 'muted' }, 'About 2 questions a stop, up to ' + ladder.length + ' stops.'));
    await nextBtn(body, 'Let\'s go!');
    var placed = [], gap = null, misses = [], right = 0;
    for (var i = 0; i < ladder.length && !gap; i++) {
      var l = ladder[i], qs = placeQs(l, 3), good = 0, asked = 0, lm = [];
      body.innerHTML = ''; window.scrollTo(0, 0);
      body.appendChild(el('div', { class: 'placehead' }, '<span class="placenum">Stop ' + (startAt + i + 1) + ' of ' + w.lessons.length + '</span> ' + NA.icon(l.icon || '⭐', 'inl') + ' <b>' + esc(l.title) + '</b>'));
      while (asked < 3 && !(asked === 2 && good !== 1)) {
        var q = qs[asked]; q.lessonKey = l.key;
        var skip = el('button', { type: 'button', class: 'linkbtn placeskip' }, 'I haven\'t learned this yet');
        var r = await Promise.race([
          ask(body, q, { hints: false, redo: false, pay: 'place', quiet: 'That\'s OK! We\'ll learn this one together.', label: 'Question ' + (asked + 1),
            onMiss: function (qq, v, tag) { lm.push([qq, v, tag]); } }),
          new Promise(function (res) { skip.onclick = function () { res({ skip: true }); }; body.appendChild(skip); })
        ]);
        skip.remove();
        if (r.skip) { activeKey = null; asked = -1; break; }
        asked++; if (r.firstTry) { good++; right++; }
      }
      if (asked >= 2 && good >= 2) { placed.push(l); misses = misses.concat(lm); } else gap = l;
    }
    // apply: ticked stops count as mastered, with a check-up tomorrow; only their slips go to the notebook
    var t = today(), firstTime = !S.placed[wid];
    placed.forEach(function (l) {
      S.lessons[l.key] = Object.assign(S.lessons[l.key] || {}, { mastered: t, last: t, placed: t });
      var rec = skillRec(l.skill); if (!rec.box) { rec.box = 1; rec.due = t + INTERVALS[1]; }
      if (!S.badges[l.skill]) S.badges[l.skill] = { at: t, gold: false, placed: true };
    });
    misses.forEach(function (m) { logMistake(m[0], m[1], m[2]); });
    if (worldDone(w) && !S.worldsDone[wid]) S.worldsDone[wid] = t; // no world bonus for a world tested out
    S.placed[wid] = { at: t, from: startAt, ticked: placed.length, gap: gap ? gap.key : null };
    var got = placed.length && firstTime ? earn(REWARD.placed) : 0;
    save();
    body.innerHTML = ''; window.scrollTo(0, 0);
    if (placed.length) { confetti(['✅', '⭐', '✨']); NA.sound.win(); }
    var c = el('div', { class: 'closecard' });
    var rows = w.lessons.map(function (l, i) {
      var st = S.lessons[l.key] || {}, tag = placed.indexOf(l) > -1 ? '<span class="pchip yes">✅ You know it</span>' : l === gap ? '<span class="pchip here">👉 Start here</span>' : st.mastered ? '<span class="pchip">' + NA.icon('check', 'inl') + ' Done before</span>' : '<span class="pchip later">Later</span>';
      return '<li>' + (i + 1) + '. ' + esc(l.title) + ' ' + tag + '</li>';
    }).join('');
    c.innerHTML = '<div class="badge-big">' + NA.icon(placed.length ? 'target' : 'star') + '</div>' +
      '<h2>' + (placed.length ? 'You already know ' + placed.length + (placed.length === 1 ? ' stop' : ' stops') + '!' : 'Let\'s start from here') + '</h2>' +
      '<ul class="placelist">' + rows + '</ul>' + (got ? '<p class="earned">' + coinPop(got) + ' for showing what you know</p>' : '') +
      buddy(placed.length ? 'Those stops get a check-up ' + dayLabel(t + INTERVALS[1]) + '. Remember them then and the badges start turning gold. 🏅' + (gap ? '<br>Now let\'s learn <b>' + esc(gap.title) + '</b>!' : '') : 'No problem at all! <b>' + esc(gap.title) + '</b> is where the fun starts.', 'cheer');
    body.appendChild(c);
    var a = el('div', { class: 'actions' });
    if (gap) a.appendChild(el('a', { class: 'primary big btnlink', href: '#/l/' + gap.key }, 'Start: ' + esc(gap.title) + ' ➜'));
    else if (w.worksheet) a.appendChild(el('a', { class: 'primary big btnlink', href: '#/ws/' + wid }, 'Try the worksheet ➜'));
    a.appendChild(el('a', { class: 'pillbtn', href: '#/w/' + wid }, 'Back to the map'));
    body.appendChild(a);
  }

  /* ---------------- worksheet, bonus ---------------- */
  async function worksheetScreen(wid) {
    var w = findWorld(wid); if (!w || !w.worksheet) return home();
    var s = screen('lesson'); topbar(s, '#/w/' + wid, '📝 ' + esc(w.worksheet.title || 'Worksheet'));
    var body = el('div', { class: 'lbody' }); s.appendChild(body);
    if (w.worksheet.intro) body.appendChild(el('div', { class: 'note' }, buddy(w.worksheet.intro)));
    var items = w.worksheet.items, own = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], q = typeof it === 'function' ? it(Math.random) : it; q.lessonKey = q.lessonKey || null;
      if (q.remind) body.appendChild(el('div', { class: 'remind' }, '💡 ' + q.remind));
      var r = await ask(body, q, { hints: true, label: q.label || 'Question ' + (i + 1) }); if (r.firstTry) own++;
    }
    var wsGot = S.bonus[wid + ':ws'] ? 0 : earn(REWARD.worksheet);
    S.bonus[wid + ':ws'] = today(); save(); confetti();
    body.appendChild(el('div', { class: 'closecard' }, '<div class="badge-big">' + NA.icon('worksheet') + '</div><h2>Worksheet champion!</h2><p>' + own + ' of ' + items.length + ' right first time. Now try it on the real paper.' + coinPop(wsGot) + '</p>'));
  }
  function bonusScreen(wid, bid) {
    var w = findWorld(wid); var b = w && w.bonus.filter(function (x) { return x.id === bid; })[0]; if (!b) return home();
    var s = screen('lesson'); topbar(s, '#/w/' + wid, '⭐ ' + esc(b.title));
    var body = el('div', { class: 'lbody' }); s.appendChild(body);
    if (b.intro) body.appendChild(el('div', { class: 'note' }, buddy(b.intro)));
    var host = el('div', { class: 'learn' }); body.appendChild(host);
    var fin = function (msg) { var got = 0; if (!S.bonus[wid + ':' + bid]) { S.bonus[wid + ':' + bid] = today(); got = earn(REWARD.bonus); save(); confetti(['⭐', '🌟']); NA.sound.win(); } host.appendChild(el('div', { class: 'fb yes' }, fbLine('wow', '🌟 ' + (msg || 'Bonus star earned!') + coinPop(got), true))); };
    b.mount(host, fin);
  }

  /* ---------------- paper practice + photo feedback ---------------- */
  // Sheet code = WORLD-SEED-MASK (base 36). MASK says which lessons the questions come from, so the
  // same code always rebuilds the same sheet, on any device (tools/sheet.mjs uses this for photo feedback).
  NA.makeSheet = function (wid, seed, count, mask) {
    var w = findWorld(wid), ls = w.lessons;
    if (mask == null) { mask = 0; ls.forEach(function (l, i) { if ((S.lessons[l.key] || {}).mastered && l.paper !== false) mask |= 1 << i; }); if (!mask) mask = (1 << ls.length) - 1; }
    var pool = ls.filter(function (l, i) { return mask & (1 << i) && l.paper !== false; }); if (!pool.length) pool = ls;
    var rng = mulberry32(seed), qs = [], guard = 0; count = count || 6;
    while (qs.length < count && guard++ < 60) {
      var l = pool[qs.length % pool.length], q = make(l, rint(rng, 0, 20), rng, 'check');
      if (q.kind === 'custom' && !q.paperPrompt) continue;
      qs.push({ n: qs.length + 1, lesson: l.key, kind: q.kind || 'number', prompt: strip(q.paperPrompt || q.prompt).replace(/\bTap\b/g, 'Circle'), steps: q.kind === 'spot' ? q.lines.map(strip) : null, options: q.kind === 'choice' ? q.options.map(strip) : null, visual: typeof q.visual === 'function' ? q.visual() : (q.visual || ''), answer: answerText(q), unit: q.unit || '', worked: strip(q.worked || ''), hint: strip(q.hint || ''), mistakes: (q.mistakes || []).map(function (m) { return { tag: m.tag, say: strip(m.say || '') }; }) });
    }
    return { code: wid.slice(0, 3).toUpperCase() + '-' + seed.toString(36).toUpperCase() + '-' + mask.toString(36).toUpperCase(), world: wid, seed: seed, mask: mask, questions: qs };
  };
  NA.sheetFromCode = function (code) {
    var p = String(code).trim().toUpperCase().split('-'), w = worlds.filter(function (x) { return x.id.slice(0, 3).toUpperCase() === p[0]; })[0];
    if (!w || p.length < 3) return null;
    return NA.makeSheet(w.id, parseInt(p[1], 36), 6, parseInt(p[2], 36));
  };
  function paperScreen(wid) {
    var w = findWorld(wid); if (!w) return home();
    var s = screen('paper'); topbar(s, '#/w/' + wid, '✏️ Paper practice');
    var seed = Math.floor(Math.random() * 1e6) + 1, sh = NA.makeSheet(wid, seed, 6);
    S.sheets[sh.code] = { world: wid, made: today() }; save();
    var intro = el('div', { class: 'note noprint' }, buddy('Print this or copy it onto paper. Show <b>all</b> your working, then a grown-up takes a photo so Claude can look at your thinking.'));
    s.appendChild(intro);
    var sheet = el('div', { class: 'sheet' });
    sheet.innerHTML = '<div class="sheethead"><h2>' + wIcon(w, 'h') + ' ' + esc(w.title) + ': paper practice</h2><div>Sheet <b class="code">' + sh.code + '</b> · Name: ________ · Date: ________</div></div>' + sh.questions.map(function (q) { return '<div class="pq"><div class="pn">' + q.n + '</div><div><p>' + esc(q.prompt) + '</p>' + (q.visual ? '<div class="visual">' + q.visual + '</div>' : '') + (q.steps ? '<ol class="psteps">' + q.steps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol><div class="pans">Wrong step: ______</div>' : q.options ? '<ol class="psteps">' + q.options.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol><div class="pans">Circle one</div>' : '<div class="workspace">Working:</div><div class="pans">Answer: ______ ' + esc(q.unit) + '</div>') + '</div></div>'; }).join('');
    s.appendChild(sheet);
    var a = el('div', { class: 'actions noprint' });
    a.appendChild(el('button', { type: 'button', class: 'primary big', onclick: function () { window.print(); } }, '🖨️ Print'));
    a.appendChild(el('a', { class: 'pillbtn', href: '#/paper/' + wid }, '🔄 New sheet'));
    s.appendChild(a);
    s.appendChild(el('details', { class: 'grown noprint' }, '<summary>👪 Grown-up: getting feedback on the working</summary><ol><li>Take a clear photo of the finished sheet (one page per photo).</li><li>In Claude Code run: <code>/check-kids-workings ' + sh.code + ' &lt;photo&gt;</code></li><li>Claude writes feedback into <code>feedback/' + sh.code + '.json</code>. Open the app through <code>./start.sh</code> and the feedback appears in the Mistake notebook, and mistakes feed into check-ups.</li></ol><p>Answers (fold this away from your child): ' + sh.questions.map(function (q) { return q.n + ') ' + esc(q.answer); }).join(' · ') + '</p>'));
  }
  // Feedback files written by the check-kids-workings skill: feedback/index.json lists codes.
  async function loadFeedback() {
    if (location.protocol === 'file:') return;
    try {
      var idx = await (await fetch('feedback/index.json', { cache: 'no-store' })).json();
      for (var i = 0; i < idx.length; i++) { var code = idx[i]; if (S.feedback[code]) continue; var fbk = await (await fetch('feedback/' + code + '.json', { cache: 'no-store' })).json(); applyFeedback(fbk); }
    } catch (e) {}
  }
  function applyFeedback(fbk) {
    if (!fbk || !fbk.code || S.feedback[fbk.code]) return;
    S.feedback[fbk.code] = { at: today(), summary: fbk.summary || '', praise: fbk.praise || '', items: fbk.items || [] };
    (fbk.items || []).forEach(function (it) {
      var l = it.lesson && findLesson(it.lesson);
      if (l && typeof it.correct === 'boolean') review(l.skill, it.correct && !it.methodIssue);
      if (it.correct === true) earn(REWARD.paper);
      if (it.correct === false || it.methodIssue) S.mistakes.unshift({ at: today(), lesson: it.lesson || null, gen: 0, set: 'check', prompt: 'Paper ' + fbk.code + ' Q' + it.n, given: it.childAnswer || '', correct: it.answer || '', tag: it.tag || 'paper', why: it.feedback || '', fixed: false, paper: true, world: l ? l.world.id : null });
    });
    save();
  }
  NA.applyFeedback = applyFeedback;

  /* ---------------- mistake notebook ---------------- */
  function notebook() {
    var s = screen('notebook'); topbar(s, '#/', NA.icon('notebook', 't') + 'My mistake notebook');
    s.appendChild(el('div', { class: 'note' }, buddy('Mistakes are how brains grow. Each one here can be fixed: try a fresh one just like it.')));
    var fbs = Object.keys(S.feedback);
    fbs.slice(-3).reverse().forEach(function (code) { var f = S.feedback[code]; s.appendChild(el('div', { class: 'paperfb' }, '<b>✏️ Feedback on sheet ' + esc(code) + '</b>' + (f.praise ? '<p>🌟 ' + esc(f.praise) + '</p>' : '') + (f.summary ? '<p>' + esc(f.summary) + '</p>' : ''))); });
    var list = el('div', { class: 'mlist' }); s.appendChild(list);
    var open = S.mistakes.filter(function (m) { return !m.fixed; }), fixed = S.mistakes.filter(function (m) { return m.fixed; });
    if (!S.mistakes.length) list.innerHTML = '<p class="muted">No mistakes yet. When you get one wrong it lands here, so you can beat it later.</p>';
    open.concat(fixed.slice(0, 10)).forEach(function (m) {
      var l = m.lesson && findLesson(m.lesson);
      var row = el('div', { class: 'mrow' + (m.fixed ? ' fixed' : '') });
      row.innerHTML = '<div class="mhead">' + NA.icon(m.fixed ? 'check' : l ? (l.world.icon || l.world.emoji) : 'pencil', 'inl') + ' <b>' + esc(l ? l.title : 'Paper practice') + '</b> <small>' + dayAgo(m.at) + '</small></div><div class="mq">' + esc(m.prompt) + '</div><div class="mcmp">You wrote <b>' + esc(m.given) + '</b> · answer <b>' + esc(m.correct) + '</b></div>' + (m.why ? '<div class="mwhy">Why it happened: ' + esc(m.why) + '</div>' : '');
      if (!m.fixed && l && !m.paper) { var b = el('button', { type: 'button', class: 'pillbtn', onclick: async function () { b.remove(); var q = make(l, m.gen || 0, null, m.set || 'practice'); var r = await ask(row, q, { hints: true }); if (r.ok) { m.fixed = true; earn(REWARD.fixed); quest('fixed'); save(); row.classList.add('fixed'); row.appendChild(el('div', { class: 'fb yes' }, fbLine('wow', 'You beat it! Mistake fixed.' + coinPop(REWARD.fixed), true))); } } }, '💪 Beat it: try one like it'); row.appendChild(b); }
      else if (!m.fixed && m.paper) { var b2 = el('button', { type: 'button', class: 'pillbtn', onclick: function () { m.fixed = true; save(); notebook(); } }, '✅ I fixed it on paper'); row.appendChild(b2); }
      list.appendChild(row);
    });
  }
  function dayAgo(d) { var n = today() - d; return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; }

  /* ---------------- garden + badges ---------------- */
  function gardenItems() {
    var items = [];
    worlds.forEach(function (w) { w.lessons.forEach(function (l, i) { var b = S.badges[l.skill]; if (b) items.push({ e: (w.garden || ['🌷'])[i % (w.garden || ['🌷']).length], gold: !!b.gold, t: l.title }); }); });
    S.stickers.forEach(function (st) { items.push({ e: st, t: 'Sticker' }); });
    Object.keys(S.bonus).forEach(function () { items.push({ e: '⭐', t: 'Bonus star' }); });
    return items;
  }
  function gardenStrip() {
    var items = gardenItems(), g = el('div', { class: 'garden', 'aria-label': 'Your garden' });
    g.innerHTML = '<div class="sky">☀️</div>' + (items.length ? items.map(function (it) { return '<span class="g' + (it.gold ? ' gold' : '') + '" title="' + esc(it.t) + '">' + it.e + '</span>'; }).join('') : '<span class="gempty">Earn badges to grow your garden 🌱</span>');
    return g;
  }
  function gardenScreen() {
    var s = screen('gardenscr'); topbar(s, '#/', NA.icon('garden', 't') + 'My garden &amp; badges');
    s.appendChild(gardenStrip());
    worlds.forEach(function (w) {
      var sec = el('section', { class: 'badges' }); sec.appendChild(el('h2', {}, wIcon(w, 'h') + esc(w.title)));
      var grid = el('div', { class: 'bgrid' });
      w.lessons.forEach(function (l) { var b = S.badges[l.skill], bd = l.badge || { icon: '🏅', name: l.title }; grid.appendChild(el('div', { class: 'bcell' + (b ? (b.gold ? ' gold' : ' got') : '') }, '<span class="bi">' + NA.medal(bd.icon, b ? (b.gold ? 'gold' : 'silver') : 'none') + '</span><b>' + esc(b ? bd.name : '???') + '</b><small>' + (b ? (b.gold ? 'Gold: it stuck!' : 'Pass check-ups for gold') : esc(l.title)) + '</small>')); });
      if (w.worksheet) grid.appendChild(el('div', { class: 'bcell' + (S.bonus[w.id + ':ws'] ? ' got' : '') }, '<span class="bi">' + NA.icon(S.bonus[w.id + ':ws'] ? 'worksheet' : 'lock') + '</span><b>Worksheet champion</b>'));
      w.bonus.forEach(function (b) { grid.appendChild(el('div', { class: 'bcell' + (S.bonus[w.id + ':' + b.id] ? ' got' : '') }, '<span class="bi">' + NA.icon(S.bonus[w.id + ':' + b.id] ? 'star' : 'lock') + '</span><b>' + esc(b.title) + '</b><small>Bonus</small>')); });
      sec.appendChild(grid); s.appendChild(sec);
    });
    if (S.stickers.length) s.appendChild(el('section', { class: 'badges' }, '<h2>🎁 Surprise stickers</h2><div class="stickers">' + S.stickers.join(' ') + '</div>'));
  }

  /* ---------------- Mochi's wardrobe (shop) ---------------- */
  function shop() {
    var s = screen('shop'); topbar(s, '#/', NA.icon('wardrobe', 't') + 'Mochi\'s wardrobe');
    var M = NA.mochi, t = today(), sel = null;
    function owned(it) { return it.price === 0 || S.owned.indexOf(it.id) > -1; }
    var have = { badges: Object.keys(S.badges).filter(function (k) { return realBadge(S.badges[k]); }).length, gold: Object.keys(S.badges).filter(function (k) { return S.badges[k].gold; }).length, world: worlds.filter(function (w) { return worldDone(w) && w.lessons.every(function (l) { return !S.badges[l.skill] || realBadge(S.badges[l.skill]); }); }).length };
    var NEED = { badges: ['badge', 'badges'], gold: ['gold badge', 'gold badges'], world: ['whole world finished', 'whole worlds finished'] };
    function need(it) {
      if (!it.needs) return null;
      for (var k in it.needs) if (have[k] < it.needs[k]) { var n = it.needs[k], w = NEED[k][n === 1 ? 0 : 1]; return { short: '🔒 Needs ' + (k === 'world' && n === 1 ? 'a' : n) + ' ' + w, long: 'Unlock it with ' + (k === 'world' && n === 1 ? 'a' : n) + ' ' + w + ' (you have ' + have[k] + ')' + (k === 'gold' ? '. Badges turn gold when you pass their check-ups!' : '.') }; }
      return null;
    }
    function wearing(it) { return S.outfit[it.slot] === it.id || (it.slot === 'colour' && !S.outfit.colour && it.price === 0); }
    function status(it) {
      if (wearing(it)) return { cls: 'on', txt: '✓ Wearing', say: 'wearing' };
      if (owned(it)) return { cls: 'own', txt: 'Yours', say: 'yours' };
      if (!M.inSeason(it, t)) return { cls: 'away', txt: '🔒 Back in ' + M.backIn(it, t), say: 'back in ' + M.backIn(it, t) };
      var nd = need(it); if (nd) return { cls: 'need', txt: nd.short + '<br>' + it.price + ' ' + COIN, say: nd.long };
      return { cls: S.coins >= it.price ? 'buy' : 'save', txt: it.price + ' ' + COIN + '', say: it.price + ' coins' };
    }
    var stage = el('div', { class: 'stage' }); s.appendChild(stage);
    function drawStage(msg, mood) {
      var o = Object.assign({}, S.outfit); if (sel) o[sel.slot] = sel.id;
      stage.innerHTML = '';
      stage.appendChild(el('div', { class: 'stagefig' }, mochi(mood || 'happy', mood === 'cheer' || mood === 'wow' ? 'hop' : '', o)));
      var side = el('div', { class: 'stageside' });
      side.appendChild(el('div', { class: 'bubble' }, msg || (sel ? 'Trying on: <b>' + esc(sel.name) + '</b>' : 'Tap something to try it on!')));
      side.appendChild(el('div', {}, coinPill()).firstChild);
      if (sel) {
        var st = status(sel), act = el('div', { class: 'stageact' });
        if (wearing(sel)) { if (sel.slot !== 'colour') act.appendChild(el('button', { type: 'button', class: 'pillbtn', onclick: function () { delete S.outfit[sel.slot]; save(); sel = null; redraw('Back to normal!'); } }, 'Take it off')); }
        else if (owned(sel)) act.appendChild(el('button', { type: 'button', class: 'primary', onclick: function () { S.outfit[sel.slot] = sel.id; save(); redraw('Looking good! 💖', 'cheer'); } }, 'Wear it'));
        else if (st.cls === 'away') act.appendChild(el('span', { class: 'muted' }, 'This one comes back in ' + M.backIn(sel, t) + '.'));
        else if (st.cls === 'need') act.appendChild(el('span', { class: 'muted' }, need(sel).long));
        else if (st.cls === 'save') act.appendChild(el('span', { class: 'muted' }, 'Earn ' + (sel.price - S.coins) + ' more ' + COIN + ' by practising!'));
        else act.appendChild(el('button', { type: 'button', class: 'primary', onclick: function () {
          if (S.coins < sel.price || owned(sel) || need(sel)) return;
          S.coins -= sel.price; S.owned.push(sel.id); S.outfit[sel.slot] = sel.id; save(); refreshCoins();
          confetti(['💖', '✨', '⭐']); NA.sound.win(); redraw('Yay! I love my ' + esc(sel.name.toLowerCase()) + '! Thank you! 💖', 'wow');
        } }, 'Buy for ' + sel.price + ' ' + COIN + ''));
        side.appendChild(act);
        if (sel.paint && owned(sel)) side.appendChild(paintSlider());
      }
      stage.appendChild(side);
    }
    // Dragging repaints only the stage figure, so the slider keeps the finger; shelves catch up on release.
    function paintSlider() {
      var r = el('input', { type: 'range', min: '0', max: '359', step: '1', value: String(S.outfit.hue == null ? 300 : S.outfit.hue), class: 'huebar', 'aria-label': 'Pick Mochi\'s colour' });
      var bg = []; for (var h = 0; h <= 360; h += 30) bg.push(M.pastel(h)); r.style.background = 'linear-gradient(90deg,' + bg.join(',') + ')';
      r.oninput = function () {
        S.outfit.hue = +r.value; S.outfit.colour = 'paint'; save();
        stage.querySelector('.stagefig').innerHTML = mochi('happy', '', S.outfit);
      };
      r.onchange = function () { drawShelves(); };
      return el('label', { class: 'huewrap' }, '<span>Slide to pick a colour</span>').appendChild(r).parentNode;
    }
    var live = M.items.filter(function (it) { return it.season && M.inSeason(it, t); }).map(function (it) { return it.season; });
    var labels = live.filter(function (x, i) { return live.indexOf(x) === i; }).map(function (k) { return M.seasons[k].label; });
    if (labels.length) s.appendChild(el('div', { class: 'seasonbar' }, '✨ In the shop now: <b>' + labels.join(' · ') + '</b> things. They go away when the season ends, but anything you buy is yours forever!'));
    var shelves = el('div'); s.appendChild(shelves);
    function drawShelves() {
      shelves.innerHTML = '';
      M.slots.forEach(function (slot) {
        var list = M.items.filter(function (it) { return it.slot === slot.id; });
        var rank = function (it) { return owned(it) ? 0 : !M.inSeason(it, t) ? 3 : need(it) ? 2 : 1; };
        list.sort(function (a, b) { return rank(a) - rank(b) || a.price - b.price; });
        var sec = el('section', { class: 'shelf' }); sec.appendChild(el('h2', {}, slot.title));
        var grid = el('div', { class: 'sgrid' });
        list.forEach(function (it) {
          var st = status(it), o = { colour: S.outfit.colour, hue: S.outfit.hue }; o[it.slot] = it.id;
          var tr = M.tier(it);
          var b = el('button', { type: 'button', class: 'sitem ' + st.cls + ' t-' + tr.id + (sel === it ? ' sel' : ''), 'aria-label': it.name + ', ' + tr.label + ', ' + st.say },
            (it.season ? '<span class="stag">' + M.seasons[it.season].label.split(' ')[0] + '</span>' : '') + (it.price ? '<span class="tchip">' + tr.label + '</span>' : '') + mochi('happy', 'mini', o) + '<b>' + esc(it.name) + '</b><small>' + st.txt + '</small>');
          b.onclick = function () { sel = it; redraw(); stage.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
          grid.appendChild(b);
        });
        sec.appendChild(grid); shelves.appendChild(sec);
      });
    }
    function redraw(msg, mood) { drawStage(msg, mood); drawShelves(); }
    redraw();
    s.appendChild(el('details', { class: 'grown' }, '<summary>' + COIN + ' How do I earn coins?</summary><p>Coins come from <b>learning</b> and <b>remembering</b>. Doing a lesson you already know again only earns a tiny bit.</p><ul>' +
      '<li>🩺 Check-up answer from memory: ' + PAY.memory[0] + ' ' + COIN + '</li>' +
      '<li>✏️ New lesson, right first time: ' + PAY.learn[0] + ' ' + COIN + ' (after a hint: ' + PAY.learn[1] + ')</li>' +
      '<li>🏅 New badge: ' + REWARD.badge + ' ' + COIN + ' · gold badge: ' + REWARD.gold + ' ' + COIN + ' · a whole world: ' + REWARD.world + ' ' + COIN + '</li>' +
      '<li>🗺️ Each daily quest: ' + REWARD.quest + ' ' + COIN + ', all three: +' + REWARD.quests + ' ' + COIN + '</li>' +
      '<li>📒 Beating a mistake: ' + REWARD.fixed + ' ' + COIN + ' · 🔥 every 5 in a row: +' + REWARD.streak + ' ' + COIN + '</li>' +
      '<li>⭐ Bonus puzzle: ' + REWARD.bonus + ' ' + COIN + ' · 📝 worksheet: ' + REWARD.worksheet + ' ' + COIN + '</li></ul>' +
      '<p>The best things need more than coins: some need badges, gold badges or a whole world finished.</p>'));
  }

  /* ---------------- grown-ups ---------------- */
  function grownups() {
    var s = screen('grownups'); topbar(s, '#/', NA.icon('grownups', 't') + 'Grown-ups');
    if (NA.arcadeGrownups) s.appendChild(NA.arcadeGrownups());
    s.appendChild(el('div', { class: 'gsec' }, '<h2>Review the lessons</h2><p>Read every lesson in full, try any question, and leave notes on what to change.</p><div class="actions left"><a class="pillbtn" href="#/review">Open lesson review ➜</a></div>'));
    var nm = el('div', { class: 'gsec' }, '<h2>Child\'s name</h2>'); var inp = el('input', { type: 'text', value: S.name || '', 'aria-label': 'Name', class: 'txt' }); inp.oninput = function () { S.name = inp.value.slice(0, 20); save(); }; nm.appendChild(inp); s.appendChild(nm);
    var t = '<h2>Skills</h2><table class="gt"><tr><th>Skill</th><th>Status</th><th>Memory box</th><th>Next check-up</th><th>Explained aloud</th></tr>';
    worlds.forEach(function (w) { w.lessons.forEach(function (l) { var r = S.skills[l.skill] || {}, b = S.badges[l.skill]; t += '<tr><td>' + wIcon(w, 'inl') + ' ' + esc(l.title) + '</td><td>' + (b ? (b.gold ? '🏅 gold' : b.placed ? '⏩ tested out' : '✅ mastered') : (S.lessons[l.key] ? 'started' : '–')) + '</td><td>' + (r.box ? r.box + ' / 5' : '–') + '</td><td>' + (r.due != null ? dayLabel(r.due) : '–') + '</td><td>' + (S.explained[l.key] ? '👏' : '–') + '</td></tr>'; }); });
    s.appendChild(el('div', { class: 'gsec' }, t + '</table><p class="muted">Memory box: each check-up passed from memory moves a skill up a box, and the gap before the next check-up grows (1, 3, 7, 14, 30 days). A miss moves it down one box. Box 3 turns the badge gold.</p>'));
    var spent = S.earned - S.coins;
    s.appendChild(el('div', { class: 'gsec' }, '<h2>Coins and levels</h2><p>Level <b>' + level() + '</b> · earned <b>' + S.earned + '</b> ' + COIN + ' in total · spent <b>' + spent + '</b> on ' + Math.max(0, S.owned.length - 1) + ' wardrobe items · <b>' + S.coins + '</b> left.</p><p class="muted">Coins follow learning, not clicking. A check-up answer from memory pays ' + PAY.memory[0] + ', a first-try answer in a new lesson ' + PAY.learn[0] + ', and replaying a mastered lesson only ' + PAY.replay[0] + '. Big rewards are for things that show learning stuck: gold badges (' + REWARD.gold + '), finishing a world (' + REWARD.world + '), beating a logged mistake (' + REWARD.fixed + '). Three daily quests (' + REWARD.quest + ' each, +' + REWARD.quests + ' for all) point at habits: check-ups, fixing mistakes, finishing lessons. Wardrobe prices run from Common (under 120) to Legendary (1200+), and the top items also need badges, gold badges or a finished world. Levels go up every ' + LEVEL + ' coins earned and never go down when coins are spent.</p>'));
    var tags = {}; S.mistakes.forEach(function (m) { if (m.tag) tags[m.tag] = (tags[m.tag] || 0) + 1; });
    var tk = Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; });
    s.appendChild(el('div', { class: 'gsec' }, '<h2>Patterns in mistakes</h2>' + (tk.length ? '<ul>' + tk.map(function (k) { return '<li><b>' + esc(k) + '</b>: ' + tags[k] + '×</li>'; }).join('') + '</ul>' : '<p class="muted">None yet.</p>')));
    var ex = el('div', { class: 'gsec' }, '<h2>Move progress to another device</h2><p class="muted">Progress lives only in this browser. Copy this code, paste it on the other device.</p>');
    var ta = el('textarea', { class: 'txt', rows: '3', 'aria-label': 'Progress code' }); ta.value = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); ex.appendChild(ta);
    var imp = el('button', { type: 'button', class: 'pillbtn', onclick: function () { try { var p = JSON.parse(decodeURIComponent(escape(atob(ta.value.trim())))); if (p.v === 1) { S = load(p); save(); imp.textContent = 'Loaded ✅'; } } catch (e) { imp.textContent = 'That code did not work'; } } }, 'Load a pasted code'); ex.appendChild(imp);
    var fbta = el('textarea', { class: 'txt', rows: '2', placeholder: 'Or paste feedback JSON from Claude here', 'aria-label': 'Feedback JSON' }); ex.appendChild(fbta);
    ex.appendChild(el('button', { type: 'button', class: 'pillbtn', onclick: function () { try { applyFeedback(JSON.parse(fbta.value)); this.textContent = 'Feedback added ✅'; } catch (e) { this.textContent = 'Not valid feedback'; } } }, 'Add feedback'));
    s.appendChild(ex);
    var rs = el('div', { class: 'gsec' }, '<h2>Start again</h2>'); var armed = false;
    var rb = el('button', { type: 'button', class: 'pillbtn danger', onclick: function () { if (!armed) { armed = true; rb.textContent = 'Tap again to wipe all progress'; return; } S = fresh(); save(); location.hash = '#/'; } }, 'Reset all progress'); rs.appendChild(rb); s.appendChild(rs);
  }

  /* ---------------- router ---------------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, '').split('/');
    NA.sandbox = false; NA.reviewing = false;
    try {
      if (!h[0]) home();
      else if (h[0] === 'w') worldScreen(h[1]);
      else if (h[0] === 'l') lessonScreen(h[1] + '/' + h[2]);
      else if (h[0] === 'checkup') checkup();
      else if (h[0] === 'place') placementScreen(h[1]);
      else if (h[0] === 'ws') worksheetScreen(h[1]);
      else if (h[0] === 'b') bonusScreen(h[1], h[2]);
      else if (h[0] === 'paper') paperScreen(h[1]);
      else if (h[0] === 'notebook') notebook();
      else if (h[0] === 'garden') gardenScreen();
      else if (h[0] === 'grownups') grownups();
      else if (h[0] === 'shop') shop();
      else if (h[0] === 'review' && NA.reviewScreen) NA.reviewScreen(h.slice(1));
      else if (h[0] === 'arcade' && NA.arcadeScreen) NA.arcadeScreen();
      else if (h[0] === 'game' && NA.gameScreen) NA.gameScreen(h[1], h[2]);
      else if (h[0] === 'play') { NA.reviewing = true; lessonScreen(h[1] + '/' + h[2]); }
      else home();
    } catch (e) { console.error(e); app.innerHTML = '<div class="screen">' + buddy('Oops, something broke. <a href="#/">Go home</a>') + '</div>'; }
  }
  // the lesson review portal (review.js) builds on these
  NA._x = { el: el, esc: esc, strip: strip, screen: screen, topbar: topbar, findLesson: findLesson, answerText: answerText, buddy: buddy, mulberry32: mulberry32,
    // for games.js
    earn: earn, toast: toast, mochi: mochi, confetti: confetti, coinPop: coinPop, COIN: COIN, fbLine: fbLine, keypad: keypad, save: save, today: today, quest: quest, refreshCoins: function () { refreshCoins(); },
    setKey: function (fn) { activeKey = fn; }, state: function () { return S; } };
  NA.start = function () { app = document.getElementById('app'); window.addEventListener('hashchange', route); route(); loadFeedback().then(function () { if (!location.hash || location.hash === '#/') route(); }); };

  /* ---------------- self-test: every generator's answer passes its own checker ---------------- */
  NA.selfTest = function (n) {
    n = n || 40; var fails = [];
    worlds.forEach(function (w) { w.lessons.forEach(function (l) { l._tries = (l.learn || []).filter(function (x) { return x.try; }).map(function (x) { return x.try; }); ['practice', 'check', '_tries'].forEach(function (set) { var list = set === '_tries' ? l._tries : gens(l, set); list.forEach(function (g, gi) { for (var i = 0; i < n; i++) { try { var q = g(mulberry32(i * 7919 + gi)); if (!q.prompt) throw new Error('no prompt'); if (q.kind === 'custom') { if (q.answer === undefined && !q.selfTestValue) continue; var v = q.selfTestValue !== undefined ? q.selfTestValue : q.answer; if (!evaluate(q, v).ok) throw new Error('custom answer rejected'); continue; } var val = q.kind === 'number' ? String(q.answer) : q.kind === 'order' || q.kind === 'cards' ? q.answer : q.kind === 'text' || q.kind === 'roman' ? [].concat(q.answer)[0] : q.answer; if (!evaluate(q, val).ok) throw new Error('answer ' + JSON.stringify(q.answer) + ' rejected'); if (q.kind === 'order' && q.items.length !== q.answer.length) throw new Error('order length'); } catch (e) { fails.push(l.key + ' ' + set + '[' + gi + '] #' + i + ': ' + e.message); break; } } }); }); }); });
    return fails;
  };
})();
