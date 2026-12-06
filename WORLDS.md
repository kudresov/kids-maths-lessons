# Writing a world

A world is one topic (Fractions, Perimeter…). It lives in `worlds/<id>.js`, is loaded by a `<script>` tag in
`index.html`, and registers itself with `NA.world({...})`. `worlds/perimeter.js` is the reference: copy its shape.

Before writing, re-read the **Project goals** in `README.md`. Every lesson must:

- **Curriculum:** match a statement in the KS2 national curriculum for the child's year, with UK words and school methods, and practise questions in the style of the school and the KS2 tests.
- **Stick:** have practice, a "Show me" explanation and check-up questions that test from memory, not just recognition.
- **Fun:** feel like a game. Something to play with, Mochi's reactions, quick wins, no dead ends.
- **Short:** 10–15 minutes. Keep `learn` to 3–5 steps; practice ends after 3 right first time (`need`, default 3); don't add more.
- **Learn by doing:** start Learn with a hands-on `mount` (move, cut, slide, build) where the child changes something and sees the result, before any question.

```js
NA.world({
  id, order, title, icon, emoji, colour,  // icon: a name from icons.js (falls back to emoji); colour: teal | sun | violet | pink | green | blue | red
  summary, intro,                         // card subtitle; Mochi's map intro (HTML)
  garden: ['🌳', ...],                    // one item grows in the garden per badge
  lessons: [lesson, ...],                 // the map stops, unlocked in order
  worksheet: { title, intro, items: [() => question, ...] },  // optional: the real school questions, final stop
  bonus: [{ id, title, intro, after?, mount(host, done) }],    // optional open-ended puzzles; call done(msg)
})
```

## Lesson

```js
{ id, title, icon, goal, can,            // `can` completes "You can now …!"
  badge: { icon, name },
  explain: 'why … ',                     // "Tell a grown-up:" prompt at the end
  intro: 'one or two friendly sentences',  // shown first, with the video
  learn: [ { title, html, mount?(host, played), wait?, try?(rng) => question } ],  // one idea per step; a `try` must be solved to continue.
                                         // wait: true hides Next until the mount calls played() — use it for hands-on first steps
                                         // (mark the buttons the child should press with data-try so the smoke test can drive them)
  realWorld: 'HTML',                     // "Where you will see it" step
  worked: { problem, visual?, steps: [html...], why: { prompt, options: [...], answer, explain } },
  practice: [gen, ...],                  // question generators, cycled; include ≥1 spot-the-mistake
  check: [gen, ...],                     // used for "Show me", check-ups and paper sheets (defaults to practice)
  need: 4 }                              // right-first-time answers needed in practice
```

**Skip-ahead quiz:** each world's map offers a placement quiz built from the lessons' `check` generators (non-`custom` ones first),
so a new lesson is covered as long as its `check` questions can be answered from memory without the lesson around them. Set
`place: false` on a lesson the quiz must not skip (it stops before it).

**Pictures:** `icons.js` holds hand-drawn SVG icons in Mochi's style. Anywhere a world or lesson takes an icon
(`icon`, `badge.icon`), you can give an icon name or an emoji; emoji is the fallback. To add art for a new world, draw a
64×64 icon in `icons.js` (thick `#3B2F4A` outline, flat colours, optional `face()`), then set the world's `icon`.
Lesson badges are framed as medals automatically.

Tips from the study buddy: `NA.buddy(html, mood?)` (mood: `happy`, `cheer`, `think`, `wow`). `NA.ollie` still works.

**Intro** comes first: the lesson's `intro` (one or two friendly sentences on today's idea) and, if it has one, a short video.
The video is optional: the child can press "Let's play" straight away; watching to the end still earns coins.
**Videos** go in `videos.js` as `videoOptions`, keyed `world/lesson`: BBC first (BBC Bitesize for Teachers, CBeebies), then by
views, each with views and likes. The lesson plays the one picked in `#/review` (saved to `video-picks.js`), else the first.
Check a new option allows embedding (YouTube oEmbed) and is under ~8 minutes.

## Question (returned by a generator `gen(rng)`)

Generators MUST use the `rng` passed in (never `Math.random`): paper sheets are rebuilt from a seed.
Use `NA.util.rint(rng, a, b)` and `NA.util.pick(rng, arr)`. Compute the answer from the same numbers that draw the picture.

| kind | fields | child does |
|---|---|---|
| `number` (default) | `answer` (number), `unit`, `decimal:false` to hide the point key | types on the number pad |
| `fraction` | `answer: [n, d]`, `equivalent: true` to accept 2/4 for 1/2 | fills top and bottom |
| `roman` | `answer: 'XIV'` | Roman letter keypad |
| `text` | `answer: 'x' or ['x','y']`, `keys: [...]` | custom keypad |
| `order` | `items: [...]`, `answer: [...]` (items in correct order), `sep: '<'` | taps chips in order |
| `cards` | `cards: [1,2,3]`, `slots: [{label, before, after}]`, `answer` or `check(values)` | fills boxes from number cards |
| `spot` | `lines: [...]`, `answer: index` | taps the wrong line in someone's working |
| `choice` | `options: [...]`, `answer: index` | picks one plain answer (yes/no, fair/not fair); keep it to concrete questions about a picture |
| `custom` | `mount(host, api)` → call `api.set(value)`; `check(value)`; `selfTestValue` (a correct value) | anything interactive (number line, shading) |

Common fields: `prompt` (HTML), `visual` (SVG string), `hint` (process hint, no answer), `cue` (one-line nudge used in
"Show me"), `worked` (HTML worked solution), `mistakes: [{ test(v), tag, say }]` (misconception-specific feedback;
`tag` feeds the grown-ups' mistake patterns), `answerText`, `paperPrompt` (plain-text version for paper sheets;
`custom` questions without one are skipped on paper).

**No multiple choice.** The only choice allowed is `worked.why` (self-explanation). A "which is bigger?" question is an
`order` question; "which is right?" is a `spot` question.

## Checks before handing over

`node tools/smoke.mjs` (or `WORLD=<id> PORT=<free port> node tools/smoke.mjs`) (Playwright; `NODE_PATH=~/repo/just-qa-loop/node_modules`) must print
`selfTest failures: 0`, finish lesson 1 of every world, and report `errors: 0`.

## Reviewing lessons (the feedback tool)

Run `./start.sh`: it serves the app with `tools/serve.mjs` and opens `http://localhost:8765/#/review` (also linked from Grown-ups).
Every lesson is shown in full with no locks: the intro and video options, the learn steps (live), the worked example, and one
sample of each question type with its answer, hints and slips, plus "Try it" and "Play it like a child" (`#/play/<world>/<lesson>`).

- **Notes** save to `review-notes.json` (committed) and to the browser as a backup. Each has `text`, `where`, a `sample` prompt, and,
  once applied, `done: { at, what }`, which the tool shows in green. Editing a done note opens it again.
- **Video picks** save to `video-picks.js` (committed); the lesson plays that video.
- **Applying feedback:** read `review-notes.json`, change the lessons, set `done` on each note you handled with one line on what
  changed, run the smoke test, then commit the code, the notes and the picks together and push.

## Arcade games (`games.js`)

Short (under ~90 s) speed games for facts the child should know by heart. They race the child's **own best**, never a chaser;
a wrong answer shows the right fact, comes back a few questions later, and is logged.

- **Questions:** `pickFact(tables)` picks a times-table fact weighted towards the child's slow or wrong facts (`S.games.facts`,
  keyed `"7x8"` with the smaller number first). `target()` is the child's own pace: the median of recent right-answer times,
  starting at 8 s and never below 2.5 s.
- **Mistakes:** `logFact()` records every answer and adds a wrong fact to `S.mistakes` under the hidden lesson `arcade/times`
  (registered with `NA.extraLesson`, one generator per fact, `gen = small*13 + big`), so the notebook and home check-up re-ask it.
- **Rewards:** `finishRound(game, table, n, t)` keeps the personal best (`S.games.best["<game>:<table>"]`) and pays coins: the first
  3 rounds a day pay up to 4 each, and beating a best pays 5 once per game per day (and completes the "Beat your best" quest).
- **Adding a game:** write `function mygame(screen, table)`, then add `{ id, title, art, blurb, play, note }` to `GAMES`. Call
  `finishRound` then `endCard` at the end, and set `NA._game = { answer() }` so the smoke test can play it (`?fast=1` shortens rounds).
  It then shows in `#/arcade`, `#/game/<id>`, the review tool and the smoke test.
