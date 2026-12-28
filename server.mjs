#!/usr/bin/env node
// Runs Quick Scribbles from a laptop. Every device on the same Wi-Fi opens a page
// here, so nothing goes over the internet and phones never have to reach each other.
//   node server.mjs            starts it and opens the gamemaster's page
//   --background               keeps running after this command ends (used by the Mac app)
//   --no-open                  doesn't open a browser      PORT=9000  uses another port
import http from 'node:http';
import { networkInterfaces } from 'node:os';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, extname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };
const PUBLIC = /^(index\.html|manifest\.webmanifest|(css|js|fonts|icons|sounds|vendor)\/[\w.-]+)$/;

/** This laptop's addresses, most likely Wi-Fi first. */
export function addresses(nets = networkInterfaces()) {
  const unlikely = /^(utun|tun|tap|wg|docker|br-|veth|vmnet|vbox|bridge|zt|tailscale)|virtual|vethernet|wsl|vpn|hyper-v|bluetooth/i;
  const rank = (a) => (a.startsWith('192.168.') ? 0 : a.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(a) ? 2 : 3);
  return Object.entries(nets)
    .flatMap(([name, list]) => (list ?? []).filter((n) => n.family === 'IPv4' && !n.internal && !n.address.startsWith('169.254.')).map((n) => ({ name, address: n.address })))
    .sort((a, b) => unlikely.test(a.name) - unlikely.test(b.name) || rank(a.address) - rank(b.address))
    .map((n) => n.address);
}

export function createServer(onStop) {
  const peers = new Map(); // id -> { token, stream, contacts }
  const tell = (id, msg) => peers.get(id)?.stream.write(`data: ${JSON.stringify(msg)}\n\n`);

  // Each page keeps one stream open to hear from the others.
  function listen(req, res, id, token) {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
    const before = peers.get(id);
    if (!id || (before && before.token !== token)) { res.end(`data: ${JSON.stringify({ error: 'unavailable-id' })}\n\n`); return; }
    if (before) leave(id, before);
    const me = { token, stream: res, contacts: new Set() };
    peers.set(id, me);
    tell(id, { open: true });
    res.on('close', () => leave(id, me));
  }
  function leave(id, me) {
    if (peers.get(id) !== me) return;
    peers.delete(id);
    me.stream.end();
    for (const other of me.contacts) { peers.get(other)?.contacts.delete(id); tell(other, { gone: id }); }
  }

  async function send(req, res, id, token) {
    let body = '';
    for await (const part of req) { body += part; if (body.length > 1e6) { res.writeHead(413).end(); return; } }
    const me = peers.get(id);
    if (!me || me.token !== token) { res.writeHead(410).end(); return; }
    let batch;
    try { batch = JSON.parse(body); } catch { batch = null; }
    if (!Array.isArray(batch)) { res.writeHead(400).end(); return; }
    for (const { to, data } of batch) {
      const other = peers.get(to);
      if (!other) { tell(id, { missing: to }); continue; }
      me.contacts.add(to); other.contacts.add(id);
      tell(to, { from: id, data });
    }
    res.writeHead(204).end();
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const id = url.searchParams.get('id'), token = url.searchParams.get('token');
    if (url.pathname === '/lan/events' && req.method === 'GET') { listen(req, res, id, token); return; }
    if (url.pathname === '/lan/send' && req.method === 'POST') { await send(req, res, id, token).catch(() => res.destroy()); return; }
    const from = (req.socket.remoteAddress ?? '').replace('::ffff:', ''), mine = addresses();
    const isLaptop = ['127.0.0.1', '::1', ...mine].includes(from);
    if (url.pathname === '/lan/ping') { res.writeHead(200, { 'cache-control': 'no-store' }).end('quick-scribbles'); return; }
    if (url.pathname === '/lan/stop' && req.method === 'POST') {
      // Only the laptop's own page may do this. Other websites can't send that header.
      if (!isLaptop || !onStop || req.headers['x-quick-scribbles'] !== 'stop') { res.writeHead(403).end(); return; }
      res.on('finish', () => setTimeout(onStop, 100));
      res.writeHead(204, { connection: 'close' }).end();
      return;
    }
    const path = posix.normalize(url.pathname).slice(1) || 'index.html';
    try {
      if (!PUBLIC.test(path)) throw 0;
      let body = await readFile(join(ROOT, path));
      if (path === 'index.html') {
        // Whoever opens the page on this laptop is the gamemaster.
        const lan = { host: isLaptop, urls: mine.map((a) => `http://${a}:${server.address().port}/`) };
        body = body.toString().replace('<head>', `<head>\n  <script>globalThis.QS_LAN = ${JSON.stringify(lan)};</script>`);
      }
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch { res.writeHead(404).end('Not found'); }
  });
  const pulse = setInterval(() => { for (const p of peers.values()) p.stream.write(':\n\n'); }, 10000);
  server.on('close', () => clearInterval(pulse));
  return server;
}

/** Starts on the port given, or the next free one. */
export function start(port, onStop) {
  const server = createServer(onStop);
  return new Promise((ok, no) => {
    let left = 20;
    server.on('error', (e) => { if (e.code === 'EADDRINUSE' && left-- > 0) server.listen(++port); else no(e); });
    server.on('listening', () => ok(server));
    server.listen(port);
  });
}


function openPage(url) {
  if (process.argv.includes('--no-open')) return;
  const [cmd, ...args] = process.platform === 'darwin' ? ['open', url] : process.platform === 'win32' ? ['cmd', '/c', 'start', '', url] : ['xdg-open', url];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

async function main() {
  const wanted = Number(process.env.PORT) || 8080;
  const running = await fetch(`http://127.0.0.1:${wanted}/lan/ping`, { signal: AbortSignal.timeout(1500) }).then((r) => r.text()).catch(() => '');
  if (running === 'quick-scribbles') {
    console.log('Quick Scribbles is already running.');
    openPage(`http://localhost:${wanted}/`);
    return;
  }
  if (process.argv.includes('--background')) {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--no-open'], { detached: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
    child.on('exit', () => { console.error('Quick Scribbles could not start.'); process.exitCode = 1; });
    child.on('message', ({ port }) => {
      openPage(`http://localhost:${port}/`);
      child.removeAllListeners('exit'); child.disconnect(); child.unref();
    });
    return;
  }
  const server = await start(wanted, () => { console.log('Quick Scribbles has stopped.'); process.exit(0); });
  const { port } = server.address(), here = `http://localhost:${port}/`, [first, ...others] = addresses();
  console.log(`\n  Quick Scribbles is running.\n\n  This laptop (gamemaster):  ${here}`);
  if (first) console.log(`  Phones on the same Wi-Fi:  http://${first}:${port}/`);
  else console.log('  This laptop is not on a network yet. Join your Wi-Fi, then refresh the page.');
  if (others.length) console.log(`  If that one doesn't open:   ${others.map((a) => `http://${a}:${port}/`).join('  ')}`);
  console.log('\n  Keep this window open while you play. To stop, use Terminate on the page or press Ctrl+C here.\n');
  if (process.send) process.send({ port }); else openPage(here);
}

// Run directly, not by a test.
if (/(^|[\\/])(server\.mjs|server|quick-scribbles)$/.test(process.argv[1] ?? '')) await main();
