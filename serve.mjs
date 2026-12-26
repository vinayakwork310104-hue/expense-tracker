// Small local server for the app. Only this computer can reach it.
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize, sep } from 'node:path'; import { fileURLToPath } from 'node:url'; import { exec } from 'node:child_process';
const root = fileURLToPath(new URL('./app/', import.meta.url)), port = +process.env.PORT || 4321, url = `http://localhost:${port}`;
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const open = () => { if (process.argv.includes('--open')) exec(`start "" "${url}"`); };
createServer(async (q, r) => {
  try {
    let p = decodeURIComponent(new URL(q.url, url).pathname); if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(root, p)); if (!f.startsWith(normalize(root)) || f.includes(sep + '.')) throw 0;
    const b = await readFile(f); r.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(b);
  } catch { r.writeHead(404); r.end('Not found'); }
}).on('error', e => { if (e.code === 'EADDRINUSE') { console.log('The tracker is already running at ' + url); open(); } else throw e; })
  .listen(port, 'localhost', () => { console.log(`All-in-One Expense Tracker is running at ${url}\nKeep this window open while you use it.`); open(); });
