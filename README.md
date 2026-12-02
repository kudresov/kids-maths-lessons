# Number Adventures

An interactive maths app for an 8-year-old (UK KS2). Each topic is a "world" of short lessons. A lesson starts with something to play with, then a picture, then the rule. Every lesson ends with a badge, and skills come back as spaced check-ups so they stick.

**Live:** https://kudresov.github.io/kids-maths-lessons/

| World | Lessons | Extras |
|---|---|---|
| 🍕 Fractions | 5 | bonus puzzle |
| 🔢 Decimals | 6 | worksheet page 14, bonus |
| 🏛️ Roman numerals | 6 | worksheet page 15, bonus |
| 🌳 Perimeter Park | 4 | worksheet pages 44–45, 2 bonus puzzles |

- **Mochi**, a kawaii study buddy, gives tips and reacts to every answer: cheers, gentle nudges after a miss, streaks.
- **Watch step:** most lessons play a short curated video (`videos.js`) after Learn and before practice.
- **Coins and levels:** coins reward effort (right first time, fixing it after seeing the answer, badges, gold, beating mistakes). Levels follow lifetime coins.
- **Mochi's wardrobe:** spend coins on hats, glasses, neckwear, things to hold and colours. Seasonal items (Christmas, Halloween, Easter, summer…) are only in the shop in their months; bought items stay forever.
- **Keyboard:** digits and letters type answers, Enter checks and moves on, Backspace undoes. On tap-only questions, number keys pick a line, chip or card (small number badges appear once the keyboard is used).
- **Mistake notebook:** every first-try miss, why it happened, and a "beat it" twin question.
- **Grown-ups:** memory boxes and the next check-up for each skill, mistake patterns, and moving progress between devices.
- Progress stays in the viewer's browser (`localStorage`, key `na:v1`). `?days=N` pretends it is N days later (for testing).

There's no build step: static files only. Run it locally with `./start.sh` (serves on http://localhost:8765), or open `index.html`.

To add a topic, see `WORLDS.md`. Test with `node tools/smoke.mjs`. `legacy/` keeps the original single pages, including the first 17 Nov lesson.
