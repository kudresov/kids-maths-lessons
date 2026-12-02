// Local server for the app: static files, plus the lesson-review notes API used by review.js.
// GET/POST /api/review-notes reads/writes review-notes.json in the project root (committed, so feedback and what was done about it stay in history).
// Usage: node tools/serve.mjs   (PORT=8765 by default)
import http from 'http';
import { readFile, writeFile, stat } from 'fs/promises';
import { join, normalize, extname } from 'path';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('..', import.meta.url));
const notesFile = join(root, 'review-notes.json');
const picksFile = join(root, 'video-picks.js');
const port = +(process.env.PORT || 8765);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/review-notes') {
      if (req.method === 'POST') {
        let body = ''; for await (const c of req) { body += c; if (body.length > 5e6) throw new Error('too big'); }
        JSON.parse(body);
        await writeFile(notesFile, JSON.stringify(JSON.parse(body), null, 2));
        res.writeHead(204).end(); return;
      }
      const txt = await readFile(notesFile, 'utf8').catch(() => '{}');
      res.writeHead(200, { 'Content-Type': TYPES['.json'], 'Cache-Control': 'no-store' }).end(txt); return;
    }
    if (url.pathname === '/api/video-pick' && req.method === 'POST') {
      let body = ''; for await (const c of req) body += c;
      const { key, id } = JSON.parse(body);
      if (!/^[a-z]+\/[a-z]+$/.test(key) || !/^([\w-]{11}|none|)$/.test(id)) throw new Error('bad pick');
      const src = await readFile(picksFile, 'utf8').catch(() => '');
      const picks = JSON.parse((src.match(/NA\.videoPicks = (\{[\s\S]*?\});/) || [, '{}'])[1]);
      if (id) picks[key] = id; else delete picks[key];
      const sorted = Object.fromEntries(Object.keys(picks).sort().map(k => [k, picks[k]]));
      await writeFile(picksFile, '/* Which video each lesson plays, chosen in the lesson review (#/review). Written by tools/serve.mjs.\n   "none" = no video for that lesson. Lessons not listed play the first option in videos.js. */\nNA.videoPicks = ' + JSON.stringify(sorted, null, 2) + ';\n');
      res.writeHead(204).end(); return;
    }
    let path = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!path.startsWith(root)) { res.writeHead(403).end(); return; }
    if ((await stat(path).catch(() => null))?.isDirectory()) path = join(path, 'index.html');
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(data);
  } catch (e) {
    res.writeHead(e.code === 'ENOENT' ? 404 : 500).end(e.code === 'ENOENT' ? 'Not found' : String(e.message));
  }
}).listen(port, '127.0.0.1', () => console.log(`Number Adventures on http://localhost:${port}  (lesson review: http://localhost:${port}/#/review)`));
