// Headless smoke test: every screen renders without console errors, every generator's
// answer passes its own checker, and lesson 1 of each world can be played to a badge.
// Usage: node tools/smoke.mjs   (needs playwright; NODE_PATH may point at any install)
import { createRequire } from 'module';
import { spawn } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const port = +(process.env.PORT || 8799);
const only = process.env.WORLD; // limit the lesson-1 run and selfTest to one world
const srv = spawn('node', ['tools/serve.mjs'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore', env: { ...process.env, PORT: String(port) } });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 400, height: 860 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push('console: ' + m.text()); });
const base = `http://localhost:${port}/`;
await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.goto(base);
const fails = (await page.evaluate(() => NA.selfTest(40))).filter(f => !only || f.startsWith(only + '/'));
console.log('selfTest failures:', fails.length); fails.slice(0, 20).forEach(f => console.log('  ' + f));
const worlds = await page.evaluate(() => NA.worlds.map(w => ({ id: w.id, lessons: w.lessons.map(l => l.key), bonus: w.bonus.map(b => b.id), ws: !!w.worksheet })));
for (const r of ['#/', '#/garden', '#/notebook', '#/grownups', '#/checkup', '#/shop', '#/review']) { await page.goto(base + r); await page.waitForTimeout(150); }
for (const w of worlds) for (const l of w.lessons) { await page.goto(base + '#/review/' + l); await page.waitForTimeout(120); }
for (const w of worlds) {
  await page.goto(base + '#/w/' + w.id); await page.waitForTimeout(100);
  await page.goto(base + '#/paper/' + w.id); await page.waitForTimeout(100);
  for (const b of w.bonus) { await page.goto(base + `#/b/${w.id}/${b}`); await page.waitForTimeout(100); }
}
// Play lesson 1 of every world: answer each question correctly, click through.
async function answer() {
  return page.evaluate(() => {
    const q = NA._q; const card = [...document.querySelectorAll('.qcard:not(.done)')].pop();
    if (!q || !card || card.querySelector('.fb.yes') || card.classList.contains('wrong')) return 'none';
    const kind = q.kind || 'number';
    const press = k => { const b = [...card.querySelectorAll('.key')].find(x => x.textContent === k); if (b) b.click(); };
    if (kind === 'number' || kind === 'text' || kind === 'roman') { String([].concat(q.answer)[0]).split('').forEach(press); }
    else if (kind === 'fraction') { String(q.answer[0]).split('').forEach(press); press('↕'); String(q.answer[1]).split('').forEach(press); }
    else if (kind === 'spot') card.querySelectorAll('.spotin .line')[q.answer].click();
    else if (kind === 'choice') card.querySelectorAll('.spotin .line')[q.answer].click();
    else if (kind === 'order') { q.answer.forEach(a => { const b = [...card.querySelectorAll('.chips .chip')].find(x => x.innerHTML === String(a) && !x.classList.contains('gone')); b && b.click(); }); }
    else if (kind === 'cards') { q.answer.forEach(a => { const b = [...card.querySelectorAll('.tray .ncard')].find(x => x.textContent === String(a) && !x.classList.contains('used')); b && b.click(); }); }
    else if (kind === 'custom') { if (q.selfTestValue === undefined && q.answer === undefined) return 'custom-skip'; return 'custom'; }
    const c = [...card.querySelectorAll('.actions button')].find(b => /Check/.test(b.textContent)); if (c && !c.disabled) { c.click(); return 'checked'; } return 'stuck:' + kind;
  });
}
for (const w of worlds) {
  if (!w.lessons.length || (only && w.id !== only)) continue;
  await page.goto(base + '#/l/' + w.lessons[0]); let steps = 0, last = '';
  while (steps++ < 160) {
    await page.waitForTimeout(40);
    if (await page.$('.closecard')) break;
    const why = await page.$('.whyopts');
    if (why && !(await page.$('.whyopts .line.right'))) { const ok = await page.evaluate(() => { const L = NA.worlds.flatMap(w => w.lessons).find(l => location.hash.includes(l.key)); return L.worked.why.answer; }); await page.click(`.whyopts .line:nth-child(${ok + 1})`); continue; }
    const skipVid = await page.$('.watch .linkbtn'); if (skipVid) { await skipVid.click(); continue; }
    // learn steps that wait for play: press the buttons marked data-try
    const play = await page.$('.lmount [data-try]:not([disabled]):not(.on)'); if (play && !(await page.$('.qcard:not(.done)'))) { const vis = await page.evaluate(() => !document.querySelector('.actions button.primary:not([disabled])')); if (vis) { await play.click(); await page.waitForTimeout(1700); continue; } }
    const r = await answer(); last = r;
    if (r === 'custom' || r === 'custom-skip') { errors.push(w.id + ': custom question met in lesson 1 run; drive it manually'); break; }
    if (r.startsWith('stuck')) { errors.push(w.id + ' lesson 1 stuck: ' + r); break; }
    if (r === 'none') await page.evaluate(() => { const bs = [...document.querySelectorAll('.actions button.primary:not([disabled])')].filter(b => b.offsetParent); const b = bs.pop(); if (b) b.click(); });
  }
  const done = !!(await page.$('.closecard'));
  console.log(`${w.id}: lesson 1 ${done ? 'mastered ✔' : 'NOT finished (last: ' + last + ')'}`);
  if (!done) errors.push(w.id + ' lesson 1 not completed');
}
// Spaced review: jump 1 day ahead, check-up should appear
await page.goto(base + '?days=1#/'); await page.waitForTimeout(150);
console.log('check-up card after 1 day:', !!(await page.$('.checkup-card')));
await page.screenshot({ path: '/tmp/na-home.png', fullPage: true });
// Arcade: every game plays one short round (?fast=1) to its end card; one wrong worm answer lands in the notebook.
if (!only) {
  await page.goto(base + '?fast=1#/arcade'); await page.reload(); await page.waitForTimeout(200);
  const games = await page.evaluate(() => NA.games.map(g => g.id));
  for (const id of games) {
    await page.goto(base + '?fast=1#/game/' + id); await page.waitForTimeout(120);
    await page.goto(base + '?fast=1#/game/' + id + '/3'); await page.waitForTimeout(200);
    if (id === 'worm') { await page.evaluate(() => { [...document.querySelectorAll('.gm-pad .key')].find(k => k.textContent === '1').click(); [...document.querySelectorAll('.gm-pad .key')].find(k => k.textContent === 'OK').click(); }); await page.waitForTimeout(1700); }
    let ok = false;
    for (let i = 0; i < 150 && !ok; i++) { await page.evaluate(() => NA._game && NA._game.answer()); await page.waitForTimeout(80); ok = !!(await page.$('.gm-done')); }
    console.log(`arcade ${id}: ${ok ? 'round finished ✔' : 'NOT finished'}`);
    if (!ok) errors.push('arcade ' + id + ' round not finished');
  }
  const logged = await page.evaluate(() => NA.state().mistakes.some(m => m.lesson === 'arcade/times'));
  if (!logged) errors.push('arcade wrong answer not logged to the notebook');
  await page.goto(base + '#/notebook'); await page.waitForTimeout(150);
  await page.goto(base + '#/grownups'); await page.waitForTimeout(150);
}
// Skip-ahead quiz, from a fresh start. Perimeter: every answer right, so every stop is tested out for a few coins
// (no badge coins). Decimals: stop 1 right, stop 2 wrong twice, so stop 2 is the gap and opens.
async function placement(wid, wrongFrom) {
  await page.goto(base); await page.evaluate(() => localStorage.clear()); await page.goto(base + '#/w/' + wid); await page.reload(); await page.waitForTimeout(150);
  if (!(await page.$('.place-card'))) { errors.push(wid + ': no skip-ahead card on a fresh map'); return null; }
  await page.click('.place-card'); let n = 0;
  while (n++ < 80 && !(await page.$('.closecard'))) {
    await page.waitForTimeout(40);
    const stop = await page.evaluate(() => { const h = document.querySelector('.placehead .placenum'); return h ? +h.textContent.match(/\d+/)[0] : 0; });
    if (wrongFrom && stop >= wrongFrom && await page.$('.qcard:not(.done):not(.wrong):not(.right)')) {
      await page.evaluate(() => { const card = [...document.querySelectorAll('.qcard:not(.done)')].pop(); ['7', '7', '7'].forEach(k => { const b = [...card.querySelectorAll('.key')].find(x => x.textContent === k); b && b.click(); }); [...card.querySelectorAll('.actions button')].find(b => /Check/.test(b.textContent)).click(); });
      continue;
    }
    const r = await answer();
    if (r.startsWith('stuck') || r === 'custom') { errors.push(wid + ' placement stuck: ' + r); break; }
    if (r === 'none') await page.evaluate(() => { const b = [...document.querySelectorAll('.actions .primary:not([disabled])')].filter(b => b.offsetParent).pop(); if (b) b.click(); });
  }
  return page.evaluate(() => { const S = NA.state(); return { lessons: S.lessons, badges: S.badges, coins: S.coins, placed: S.placed, start: !!document.querySelector('.actions .btnlink[href^="#/l/"]') }; });
}
if (!only) {
  const a = await placement('perimeter');
  if (a) {
    const keys = await page.evaluate(() => NA.worlds.find(w => w.id === 'perimeter').lessons.map(l => l.key));
    const all = keys.every(k => a.lessons[k] && a.lessons[k].placed && a.badges[k].placed);
    console.log(`placement perimeter: ${Object.keys(a.lessons).length}/${keys.length} tested out, ${a.coins} coins`);
    if (!all) errors.push('placement: perimeter stops not all tested out');
    if (a.coins >= 40) errors.push('placement paid ' + a.coins + ' coins; tested-out stops must not pay badge coins');
    await page.goto(base + '?days=1#/'); await page.waitForTimeout(100);
    if (!(await page.$('.checkup-card'))) errors.push('placement: tested-out stops got no check-up the next day');
  }
  const b = await placement('decimals', 2);
  if (b) {
    const ok = b.lessons['decimals/tenths']?.placed && !b.lessons['decimals/hundredths'] && b.placed.decimals.gap === 'decimals/hundredths' && b.start;
    console.log(`placement decimals: gap at ${b.placed.decimals && b.placed.decimals.gap} ${ok ? '✔' : '✘ ' + JSON.stringify([b.lessons, b.start])}`);
    if (!ok) errors.push('placement: decimals did not stop at the stop 2 gap');
    await page.goto(base + '#/w/decimals'); await page.waitForTimeout(100);
    if (!(await page.$('a.node.open[href="#/l/decimals/hundredths"]'))) errors.push('placement: gap stop is not open on the map');
  }
}
console.log('errors:', errors.length); errors.forEach(e => console.log('  ' + e));
if (only) console.log('(limited to world ' + only + ')');
await browser.close(); srv.kill();
process.exit(errors.length || fails.length ? 1 : 0);
