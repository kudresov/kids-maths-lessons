// Rebuild a paper-practice sheet from its code (e.g. PER-4F2K-F): prints questions, answers,
// worked solutions and known misconceptions as JSON. Used by the check-kids-workings skill.
// Usage: NODE_PATH=~/repo/just-qa-loop/node_modules node tools/sheet.mjs PER-4F2K-F
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const code = process.argv[2];
if (!code) { console.error('usage: node tools/sheet.mjs <SHEET-CODE>'); process.exit(2); }
const root = new URL('..', import.meta.url).pathname;
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('file://' + root + 'index.html');
const sheet = await page.evaluate(c => NA.sheetFromCode(c), code);
await browser.close();
if (!sheet) { console.error('Unknown sheet code: ' + code); process.exit(1); }
sheet.questions.forEach(q => delete q.visual);
console.log(JSON.stringify(sheet, null, 2));
