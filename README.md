# Number Adventures

An interactive maths app for an 8-year-old (UK KS2). Each topic is a "world" of short lessons. A lesson starts with something to play with, then a picture, then the rule. Every lesson ends with a badge, and skills come back as spaced check-ups so they stick.

**Live:** https://kudresov.github.io/kids-maths-lessons/

## Project goals

Every lesson, feature and change should serve these four goals. When they pull against each other, find a way to keep all four.

1. **Follow the UK national curriculum and prepare for the tests.** Topics, order, vocabulary and methods follow the KS2 national curriculum programmes of study for the child's year group, using UK terms and the written methods schools teach. Questions should look like what the school and the KS2 tests ask, so practice here carries over.
2. **Make the knowledge stick.** Mastery before moving on, retrieval from memory (warm-ups, spaced check-ups, paper practice), explaining in their own words, and finding and fixing mistakes. A lesson is done when the child can still do it days later.
3. **Make it fun, so they want to come back.** It should feel like a game: Mochi, coins, quests, the wardrobe, surprises, quick wins, and never punishing a mistake. Wanting to come back tomorrow is what makes the spaced review work.
4. **Learn by doing.** Every new idea starts with something to move, cut, slide or build on screen, so the child sees how changing it changes the answer. Text and video support this; they don't replace it. The picture gives a second way to understand the problem, beyond words and numbers.

**Lesson length.** A lesson should take about **10–15 minutes**, roughly 12–15 steps, and the child should always see what is left. Little and often beats long sessions: short daily practice is the pattern in UK primary maths (e.g. the NCETM Mastering Number sessions), and spaced retrieval is what makes knowledge last. So a lesson is: up to 3 warm-ups from the same world (yesterday's mistakes first, then due check-ups; other worlds' ones wait for the home check-up), a short intro, 3–5 hands-on learn steps, one worked example, practice until 3 right first time, and 3 "Show me" questions from memory. Anything longer belongs in tomorrow's warm-up, not today's lesson.

| World | Lessons | Extras |
|---|---|---|
| 🍕 Fractions | 5 | bonus puzzle |
| 🔢 Decimals | 6 | worksheet page 14, bonus |
| 🏛️ Roman numerals | 6 | worksheet page 15, bonus |
| 🌳 Perimeter Park | 4 | worksheet pages 44–45, 2 bonus puzzles |
| ⏰ Clock Tower (time) | 6 | 2 bonus puzzles |

- **Game look:** hand-drawn SVG art (`icons.js`), a level/coins HUD, world tiles, and level-select trails on each world map.
- **Mochi**, a kawaii study buddy, gives tips and reacts to every answer: cheers, gentle nudges after a miss, streaks.
- **Intro step:** each lesson opens with a short intro and an optional video (`videos.js`, picked in the lesson review), then hands-on Learn.
- **Arcade (`games.js`):** times tables games: Bunny Hop Sprint (60 s race against a ghost of your own best), Bubble Pop (untimed, tap the answer) and Professor Waddles (missing numbers and division). Questions lean on the child's slow or wrong facts, the pace adapts to them, wrong facts go to the notebook and the home check-up, and coins are capped (3 paying rounds a day). Builds towards the Year 4 Multiplication Tables Check.
- **Lesson review (feedback tool):** `./start.sh` opens `#/review` locally to read every lesson, choose videos and leave notes. Notes (`review-notes.json`) and video picks (`video-picks.js`) are committed; see WORLDS.md.
- **Coins, quests and levels:** coins follow learning: check-up answers from memory pay most, new lessons pay steadily, replaying a mastered lesson pays almost nothing. Gold badges and finished worlds pay big. Three daily quests point at habits (check-up, fix a mistake, finish a lesson). Levels follow lifetime coins.
- **Mochi's wardrobe:** Common to Legendary items (40 to 2000 coins); the best also need badges, gold badges or a finished world. Seasonal items (Christmas, Halloween, Easter, summer…) are only in the shop in their months; bought items stay forever.
- **Keyboard:** digits and letters type answers, Enter checks and moves on, Backspace undoes. On tap-only questions, number keys pick a line, chip or card (small number badges appear once the keyboard is used).
- **Skip-ahead quiz:** a child who already knows part of a world takes a short quiz from its map (`#/place/<world>`). It climbs the stops in order, 2 questions each from memory (a 3rd to settle a 1-of-2), ticks off the stops they know and stops at the first gap, which opens. "I haven't learned this yet" ends it kindly. Ticked stops pay 2 coins a right answer and 10 once per world, but no badge or world coins: playing a ticked stop later pays its badge in full. Ticked stops get a check-up the next day; passing check-ups turns them gold (full gold coins), and a miss marks the stop "found a gap, play this stop". Tested-out badges count for the wardrobe only once gold.
- **Mistake notebook:** every first-try miss, why it happened, and a "beat it" twin question.
- **Grown-ups:** memory boxes and the next check-up for each skill, mistake patterns, and moving progress between devices.
- Progress stays in the viewer's browser (`localStorage`, key `na:v1`). `?days=N` pretends it is N days later (for testing).

There's no build step: static files only. Run it locally with `./start.sh` (serves on http://localhost:8765), or open `index.html`.

To add a topic, see `WORLDS.md`. Test with `node tools/smoke.mjs`. `legacy/` keeps the original single pages, including the first 17 Nov lesson.
