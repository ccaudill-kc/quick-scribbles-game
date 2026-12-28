// Tiny static server for the tests. To play from a laptop, use server.mjs instead.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const BASE = '/quick-scribbles-game/'; // same sub-path GitHub Pages uses

export const serve = (port = 8080) => new Promise((ok) => {
  const s = http.createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!path.startsWith(BASE)) { res.writeHead(302, { location: BASE }).end(); return; }
    path = normalize(path.slice(BASE.length) || 'index.html');
    try {
      if (path.startsWith('..')) throw 0;
      const body = await readFile(join(ROOT, path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('Not found'); }
  }).listen(port, () => ok({ url: `http://localhost:${port}${BASE}`, close: () => s.close() }));
});

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log('Playing at', (await serve()).url);
