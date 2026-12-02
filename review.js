/* Lesson review portal (#/review): a grown-up reads every lesson in full, tries any question,
   and leaves notes. Notes save to review-notes.json through tools/serve.mjs when it runs,
   and always to this browser as a backup. Nothing here touches the child's progress. */
(function () {
  var X = NA._x, el = X.el, esc = X.esc, strip = X.strip;
  var KEY = 'na:review', notes = {}, server = false, pushTimer = null;
  try { notes = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}

  var loaded = fetch('api/review-notes', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (srv) {
    server = true;
    Object.keys(srv || {}).forEach(function (k) { var a = notes[k], b = srv[k]; if (!a || (b._at || 0) >= (a._at || 0)) notes[k] = b; });
    keepLocal();
  }).catch(function () {
    server = false; // no local server (e.g. the live site): still show the committed notes, newer browser notes win
    return fetch('review-notes.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (f) {
      Object.keys(f || {}).forEach(function (k) { if (!notes[k] || (f[k]._at || 0) > (notes[k]._at || 0)) notes[k] = f[k]; });
    }).catch(function () {});
  });

  function keepLocal() { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {} }
  function persist() {
    keepLocal();
    if (!server) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { fetch('api/review-notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(notes) }).then(function () { flash('Saved'); }).catch(function () { flash('Could not save to the repo'); }); }, 500);
  }
  var flashEl = null;
  function flash(t) { if (flashEl) { flashEl.textContent = t; flashEl.classList.add('show'); setTimeout(function () { flashEl.classList.remove('show'); }, 1200); } }
  function rec(lk) { return notes[lk] || (notes[lk] = { _at: 0, status: '', items: {} }); }
  function noteCount(lk) { var r = notes[lk]; return r ? Object.keys(r.items).filter(function (k) { return r.items[k].text.trim() && !r.items[k].done; }).length : 0; }

  // A note box tied to one part of a lesson. `where` and `sample` are saved with it so the note makes sense on its own.
  function noteBox(lk, id, where, sample) {
    var r = rec(lk), it = r.items[id] || { text: '' };
    var box = el('div', { class: 'rv-note' + (it.text ? (it.done ? ' done' : ' has') : '') });
    var ta = el('textarea', { rows: '2', placeholder: 'Note on ' + where + ' (what feels off, what to change)…', 'aria-label': 'Note on ' + where });
    ta.value = it.text;
    // Claude marks a note done (with what changed) once it is applied; editing the note makes it open again.
    var doneEl = it.done ? el('p', { class: 'rv-done' }, '✔ Done' + (it.done.at ? ' (' + esc(it.done.at.slice(0, 10)) + ')' : '') + ': ' + esc(it.done.what || '')) : null;
    ta.addEventListener('input', function () {
      var rr = rec(lk); rr._at = Date.now();
      if (ta.value.trim()) rr.items[id] = { text: ta.value, where: where, sample: typeof sample === 'function' ? sample() : (sample || ''), at: new Date().toISOString() };
      else delete rr.items[id];
      if (doneEl) { doneEl.remove(); doneEl = null; }
      box.classList.remove('done'); box.classList.toggle('has', !!ta.value.trim()); persist();
    });
    box.appendChild(ta); if (doneEl) box.appendChild(doneEl); return box;
  }

  function allLessons() { var out = []; NA.worlds.forEach(function (w) { w.lessons.forEach(function (l) { out.push(l); }); }); return out; }
  var ARCADE = { title: 'Arcade' };
  function gameItems() { return (NA.games || []).map(function (g) { return { key: 'arcade/' + g.id, title: g.title, world: ARCADE, game: g }; }); }
  function allItems() { return allLessons().concat(gameItems()); }

  function header(s, title, back) {
    X.topbar(s, back, title);
    flashEl = el('div', { class: 'rv-flash', 'aria-live': 'polite' }); s.appendChild(flashEl);
  }

  /* ---------- index ---------- */
  function index() {
    var s = X.screen('review'); header(s, 'Lesson review', '#/grownups');
    var intro = el('div', { class: 'rv-intro' });
    s.appendChild(intro);
    function drawIntro() {
      var total = allItems().reduce(function (a, l) { return a + noteCount(l.key); }, 0);
      intro.innerHTML = '<p>Every lesson, start to finish, with no locks. Open one, read each part, try the questions, and leave a note wherever something feels off. Mark the lesson <b>Looks good</b> or <b>Needs changes</b> when you are done.</p>' +
        '<p class="rv-save ' + (server ? 'ok' : '') + '">' + (server ? '✔ Notes save to <code>review-notes.json</code> in the project, so Claude can read them.' : 'Notes save in this browser only. Run <code>./start.sh</code> to save them into the project too, or copy them below.') + '</p>' +
        '<div class="actions left"><button type="button" class="pillbtn rv-copy">Copy all notes (' + total + ')</button></div>';
      intro.querySelector('.rv-copy').onclick = function () { copy(this); };
    }
    drawIntro(); loaded.then(function () { drawIntro(); drawList(); });
    var list = el('div'); s.appendChild(list);
    function drawList() {
      list.innerHTML = '';
      NA.worlds.forEach(function (w) {
        var sec = el('div', { class: 'gsec' }, '<h2>' + NA.icon(w.icon || w.emoji, 'h') + ' ' + esc(w.title) + '</h2>');
        var ul = el('div', { class: 'rv-list' });
        w.lessons.forEach(function (l, i) {
          var r = notes[l.key] || {}, n = noteCount(l.key);
          var st = r.status === 'good' ? '<span class="rv-tag good">Looks good</span>' : r.status === 'fix' ? '<span class="rv-tag fix">Needs changes</span>' : '<span class="rv-tag">Not reviewed</span>';
          ul.appendChild(el('a', { class: 'rv-row', href: '#/review/' + l.key }, '<span class="rv-n">' + (i + 1) + '</span><span class="rv-t">' + esc(l.title) + '<small>' + esc(l.goal || '') + '</small></span>' + st + (n ? '<span class="rv-cnt">' + n + ' ' + (n === 1 ? 'open note' : 'open notes') + '</span>' : '')));
        });
        sec.appendChild(ul);
        if (w.bonus && w.bonus.length) sec.appendChild(el('p', { class: 'muted' }, 'Bonus games: ' + w.bonus.map(function (b) { return '<a href="#/b/' + w.id + '/' + b.id + '">' + esc(b.title) + '</a>'; }).join(' · ')));
        list.appendChild(sec);
      });
      // Arcade games: play link and a note box each (notes keyed arcade/<id>)
      var games = gameItems();
      if (games.length) {
        var gs = el('div', { class: 'gsec' }, '<h2>' + NA.icon('arcade', 'h') + ' Arcade</h2><p class="muted">Times tables games. Play a round, then leave a note.</p>');
        games.forEach(function (it) {
          var card = el('div', { class: 'rv-game' });
          card.appendChild(el('div', { class: 'rv-ghead' }, '<span class="rv-gart">' + it.game.art() + '</span><span class="rv-t">' + esc(it.title) + '<small>' + it.game.blurb + '</small></span><a class="pillbtn" href="#/game/' + it.game.id + '">▶ Play</a>'));
          card.appendChild(noteBox(it.key, 'game', it.title));
          gs.appendChild(card);
        });
        list.appendChild(gs);
      }
    }
    drawList();
  }

  function copy(btn) {
    var md = [];
    allItems().forEach(function (l) {
      var r = notes[l.key]; if (!r) return;
      var keys = Object.keys(r.items).filter(function (k) { return r.items[k].text.trim() && !r.items[k].done; });
      if (!keys.length && !r.status) return;
      md.push('## ' + l.world.title + ' › ' + l.title + ' (' + l.key + ')' + (r.status === 'good' ? ' ✅ looks good' : r.status === 'fix' ? ' ✏️ needs changes' : ''));
      keys.forEach(function (k) { var it = r.items[k]; md.push('- **' + it.where + '**' + (it.sample ? ' (sample: "' + it.sample.slice(0, 140) + '")' : '') + ': ' + it.text.trim()); });
      md.push('');
    });
    var text = md.join('\n') || 'No notes yet.';
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { btn.textContent = 'Copied ✔'; }).catch(function () { var ta = el('textarea', { class: 'rv-dump', rows: '10' }); ta.value = text; btn.parentNode.after(ta); ta.select(); });
  }

  /* ---------- one lesson ---------- */
  var seedN = 1;
  function lessonPage(key) {
    var l = X.findLesson(key); if (!l) return index();
    NA.sandbox = true; // tried questions here earn nothing and log no mistakes
    var s = X.screen('review'); header(s, esc(l.title), '#/review');
    var all = allLessons(), at = all.indexOf(l), prev = all[at - 1], next = all[at + 1];

    var top = el('div', { class: 'rv-head' });
    top.innerHTML = '<p class="muted">' + NA.icon(l.world.icon || l.world.emoji, 'inl') + ' ' + esc(l.world.title) + ' · lesson ' + (l.world.lessons.indexOf(l) + 1) + ' of ' + l.world.lessons.length + '</p>' +
      '<p><b>Goal:</b> ' + esc(l.goal || '') + '<br><b>After it the child can:</b> ' + esc(l.can || '') + (l.explain ? '<br><b>"Show me" asks them to explain:</b> ' + esc(l.explain) : '') + (l.badge ? '<br><b>Badge:</b> ' + esc(l.badge.name) : '') + '</p>';
    var acts = el('div', { class: 'actions left' });
    acts.appendChild(el('a', { class: 'pillbtn', href: '#/play/' + l.key }, '▶ Play it like a child'));
    var good = el('button', { type: 'button', class: 'pillbtn rv-st' }, '✅ Looks good'), fix = el('button', { type: 'button', class: 'pillbtn rv-st' }, '✏️ Needs changes');
    function drawSt() { var st = rec(l.key).status; good.classList.toggle('on', st === 'good'); fix.classList.toggle('on', st === 'fix'); }
    [[good, 'good'], [fix, 'fix']].forEach(function (p) { p[0].onclick = function () { var r = rec(l.key); r.status = r.status === p[1] ? '' : p[1]; r._at = Date.now(); drawSt(); persist(); }; });
    acts.appendChild(good); acts.appendChild(fix); drawSt();
    top.appendChild(acts);
    top.appendChild(el('p', { class: 'muted small' }, '"Play it like a child" runs the real lesson with this device\'s saved progress. Questions you try on this page earn nothing and are not logged.'));
    s.appendChild(top);
    var overall = el('div', { class: 'rv-overall' });
    overall.appendChild(el('div', {}, '<h3>👍 What works</h3>')).appendChild(noteBox(l.key, 'overall:good', 'Overall: what works'));
    overall.appendChild(el('div', {}, '<h3>👎 What doesn\'t work</h3>')).appendChild(noteBox(l.key, 'overall:bad', 'Overall: what does not work'));
    s.appendChild(overall);

    var toc = el('nav', { class: 'rv-toc' }); s.appendChild(toc);
    function section(id, title, icon) { toc.appendChild(el('a', { href: 'javascript:void 0', onclick: function () { document.getElementById('rv-' + id).scrollIntoView({ behavior: 'smooth' }); } }, title)); var sec = el('section', { class: 'rv-sec', id: 'rv-' + id }); sec.appendChild(el('h2', {}, NA.icon(icon, 'h') + title)); s.appendChild(sec); return sec; }

    // Intro + video choice
    var intro = section('intro', 'Intro', 'tv');
    var ic = el('div', { class: 'learn' });
    ic.appendChild(el('div', { class: 'lhtml' }, X.buddy(l.intro || '<i>No intro written yet: the lesson shows its goal instead.</i>')));
    ic.appendChild(noteBox(l.key, 'intro', 'Intro text'));
    intro.appendChild(ic);
    intro.appendChild(videoPicker(l));

    // Learn
    var learn = section('learn', 'Learn', 'bulb');
    (l.learn || []).forEach(function (st, i) {
      var card = el('div', { class: 'learn rv-step' });
      card.appendChild(el('h3', {}, '<span class="stepn">' + (i + 1) + '</span> ' + st.title + (st.wait ? ' <span class="rv-tag">child must play before Next</span>' : '')));
      if (st.html) card.appendChild(el('div', { class: 'lhtml' }, st.html));
      if (st.mount) { var m = el('div', { class: 'lmount' }); card.appendChild(m); try { st.mount(m, function () {}); } catch (e) { m.textContent = 'This part failed to draw: ' + e.message; } }
      learn.appendChild(card);
      card.appendChild(noteBox(l.key, 'learn:' + i, 'Learn ' + (i + 1) + ': ' + strip(st.title)));
      if (st.try) learn.appendChild(qBlock(l, st.try, 'try:' + i, 'Learn ' + (i + 1) + ' "Your turn"', 'Your turn after step ' + (i + 1) + ' (must get one right to move on)'));
    });
    if (l.realWorld) { var rw = el('div', { class: 'learn rv-step' }); rw.appendChild(el('h3', {}, 'Where you will see it')); rw.appendChild(el('div', { class: 'lhtml' }, l.realWorld)); rw.appendChild(noteBox(l.key, 'realworld', 'Where you will see it')); learn.appendChild(rw); }

    // Example
    if (l.worked) {
      var w = l.worked, ex = section('example', 'Example', 'magnifier');
      var wc = el('div', { class: 'learn worked-ex' });
      if (w.problem) wc.appendChild(el('div', { class: 'lhtml' }, w.problem));
      var vis = typeof w.visual === 'function' ? w.visual() : w.visual; if (vis) wc.appendChild(el('div', { class: 'visual' }, vis));
      wc.appendChild(el('ol', { class: 'wsteps' }, w.steps.map(function (t) { return '<li>' + t + '</li>'; }).join('')));
      if (w.why) wc.appendChild(el('div', { class: 'rv-why' }, '<h3>🤔 ' + w.why.prompt + '</h3><ol>' + w.why.options.map(function (o, i) { return '<li' + (i === w.why.answer ? ' class="right"' : '') + '>' + o + (i === w.why.answer ? ' ✔' : '') + '</li>'; }).join('') + '</ol><p class="muted">When right: ' + (w.why.explain || '') + '</p>'));
      wc.appendChild(noteBox(l.key, 'example', 'Worked example'));
      ex.appendChild(wc);
    }

    // Practise + check-up: one block per question type, with where it is used
    var uses = [];
    [['practice', 'Practise'], ['check', 'Show me / check-up']].forEach(function (p) {
      (l[p[0]] || []).forEach(function (g) { var u = uses.filter(function (x) { return x.g === g; })[0]; if (!u) uses.push(u = { g: g, where: {} }); u.where[p[1]] = (u.where[p[1]] || 0) + 1; });
    });
    if (uses.length) {
      var pr = section('practise', 'Practise and check', 'pencil');
      pr.appendChild(el('p', { class: 'muted' }, 'Each kind of question once, with fresh numbers on every "New numbers". Practise needs ' + (l.need || 3) + ' right; the check-up comes back days later to see if it stuck.'));
      uses.forEach(function (u, i) {
        var label = Object.keys(u.where).map(function (k) { return k + (u.where[k] > 1 ? ' ×' + u.where[k] : ''); }).join(' · ');
        pr.appendChild(qBlock(l, u.g, 'q:' + (u.g.name || i), 'Question ' + (i + 1) + ' (' + (u.g.name || 'unnamed') + ')', 'Question ' + (i + 1) + ' · ' + label));
      });
    }

    var nav = el('div', { class: 'actions rv-pn' });
    if (prev) nav.appendChild(el('a', { class: 'pillbtn', href: '#/review/' + prev.key }, '← ' + esc(prev.title)));
    if (next) nav.appendChild(el('a', { class: 'pillbtn', href: '#/review/' + next.key }, esc(next.title) + ' →'));
    s.appendChild(nav);
  }

  // Choose which video the lesson's Intro plays. Saves to video-picks.js through tools/serve.mjs.
  function fmt(n) { return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n); }
  function videoPicker(l) {
    var box = el('div', { class: 'learn rv-vids' }), opts = l.videoOptions || [];
    box.appendChild(el('h3', {}, 'Video for the intro'));
    if (!opts.length) { box.appendChild(el('p', { class: 'muted' }, 'No video options for this lesson yet. Leave a note if you want one.')); box.appendChild(noteBox(l.key, 'video', 'Video')); return box; }
    box.appendChild(el('p', { class: 'muted small' }, 'BBC first, then sorted by views. Likes are shown where YouTube shows them. Tap a picture to watch it here. ' + (server ? 'Your pick is saved into the project (video-picks.js).' : 'Run ./start.sh to save a pick.')));
    var list = el('div', { class: 'rv-vlist' }); box.appendChild(list);
    function current() { var p = (NA.videoPicks || {})[l.key]; return p === 'none' ? 'none' : (opts.filter(function (x) { return x.id === p; })[0] || opts[0]).id; }
    function choose(id) {
      NA.videoPicks = NA.videoPicks || {}; NA.videoPicks[l.key] = id;
      l.videos = id === 'none' ? [] : opts.filter(function (x) { return x.id === id; });
      draw();
      if (server) fetch('api/video-pick', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: l.key, id: id }) }).then(function (r) { flash(r.ok ? 'Video saved' : 'Could not save'); }).catch(function () { flash('Could not save'); });
    }
    function draw() {
      var cur = current(); list.innerHTML = '';
      opts.forEach(function (v) {
        var on = v.id === cur, rate = v.likes && v.views ? (v.likes / v.views * 100).toFixed(1) + '% liked' : '';
        var c = el('div', { class: 'rv-vid' + (on ? ' on' : '') });
        var th = el('button', { type: 'button', class: 'rv-thumb', 'aria-label': 'Play ' + v.title }, '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg"><span>▶</span>');
        th.onclick = function () { th.outerHTML = '<div class="rv-thumb"><iframe src="https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0" title="' + esc(v.title) + '" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe></div>'; };
        c.appendChild(th);
        var info = el('div', { class: 'rv-vinfo' }, '<b>' + esc(v.title) + '</b><br>' + (v.bbc ? '<span class="rv-tag good">BBC</span> ' : '') + esc(v.channel) + '<br><small>' + v.minutes + ' min · ' + fmt(v.views) + ' views' + (v.likes ? ' · ' + fmt(v.likes) + ' likes' : '') + (rate ? ' · ' + rate : '') + '</small>');
        var b = el('button', { type: 'button', class: 'pillbtn' + (on ? ' on' : '') }, on ? '✔ Plays in the lesson' : 'Use this one');
        b.onclick = function () { choose(v.id); };
        info.appendChild(el('div', { class: 'actions left' })).appendChild(b);
        c.appendChild(info); list.appendChild(c);
      });
      var none = el('button', { type: 'button', class: 'pillbtn' + (cur === 'none' ? ' on' : '') }, cur === 'none' ? '✔ No video' : 'No video for this lesson');
      none.onclick = function () { choose('none'); };
      list.appendChild(el('div', { class: 'actions left' })).appendChild(none);
    }
    draw();
    box.appendChild(noteBox(l.key, 'video', 'Video'));
    return box;
  }

  // A sample of one question generator: read view (prompt, picture, answer, hints) or "Try it" live.
  function qBlock(l, gen, id, where, title) {
    var wrap = el('div', { class: 'rv-q' }), cur = null;
    wrap.appendChild(el('h3', {}, title));
    var body = el('div'); wrap.appendChild(body);
    var acts = el('div', { class: 'actions left' });
    var again = el('button', { type: 'button', class: 'pillbtn' }, '🔀 New numbers'), tryIt = el('button', { type: 'button', class: 'pillbtn' }, '✋ Try it');
    acts.appendChild(again); acts.appendChild(tryIt); wrap.appendChild(acts);
    function fresh() { cur = gen(X.mulberry32(seedN++ * 7919 + 13)); cur.lessonKey = l.key; return cur; }
    function show() { body.innerHTML = ''; body.appendChild(readView(cur)); tryIt.disabled = false; }
    again.onclick = function () { fresh(); show(); };
    tryIt.onclick = function () { body.innerHTML = ''; tryIt.disabled = true; var q = cur; q.twin = function () { return gen(Math.random); }; NA.ask(body, q, { hints: true }).then(function () { tryIt.disabled = false; }); };
    fresh(); show();
    wrap.appendChild(noteBox(l.key, id, where, function () { return strip(cur.prompt); }));
    return wrap;
  }

  var KIND = { number: 'type a number', text: 'type a word', roman: 'type Roman numerals', fraction: 'type a fraction', order: 'put in order', cards: 'pick number cards', spot: 'spot the wrong step', choice: 'pick an answer', custom: 'hands-on' };
  function readView(q) {
    var d = el('div', { class: 'qcard rv-read' });
    d.appendChild(el('div', { class: 'qlabel' }, 'How they answer: ' + (KIND[q.kind || 'number'] || q.kind)));
    var vis = typeof q.visual === 'function' ? q.visual() : q.visual; if (vis) d.appendChild(el('div', { class: 'visual' }, vis));
    d.appendChild(el('div', { class: 'prompt' }, '<div class="ptext">' + q.prompt + '</div>'));
    if (q.kind === 'spot') d.appendChild(el('ol', { class: 'rv-lines' }, q.lines.map(function (t, i) { return '<li' + (i === q.answer ? ' class="right"' : '') + '>' + t + '</li>'; }).join('')));
    if (q.kind === 'choice') d.appendChild(el('ol', { class: 'rv-lines' }, q.options.map(function (t, i) { return '<li' + (i === q.answer ? ' class="right"' : '') + '>' + t + '</li>'; }).join('')));
    if (q.kind === 'order') d.appendChild(el('p', {}, '<b>Items:</b> ' + q.items.join(', ')));
    if (q.kind === 'cards') d.appendChild(el('p', {}, '<b>Cards:</b> ' + q.cards.join(', ')));
    if (q.kind === 'custom') { var m = el('div', { class: 'customin' }); d.appendChild(m); try { q.mount(m, { set: function () {}, unset: function () {} }); } catch (e) {} }
    var rows = [];
    if (q.kind !== 'custom' || q.answer !== undefined) rows.push(['Answer', esc(X.answerText(q))]);
    if (q.hint) rows.push(['Hint after a wrong try', q.hint]);
    if (q.cue) rows.push(['Check-up nudge', q.cue]);
    if (q.worked) rows.push(['Shown after two wrong tries', q.worked]);
    (q.mistakes || []).forEach(function (m) { rows.push(['Slip: ' + esc(m.tag), m.say]); });
    d.appendChild(el('dl', { class: 'rv-dl' }, rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('')));
    return d;
  }

  NA.reviewScreen = function (parts) {
    // wait for saved notes (and whether the local server is there) before drawing note boxes
    var want = location.hash;
    loaded.then(function () { if (location.hash !== want) return; if (parts[0] && parts[1]) lessonPage(parts[0] + '/' + parts[1]); else index(); });
  };
})();
