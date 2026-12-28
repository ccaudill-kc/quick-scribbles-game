// Phone-to-phone connections. The gamemaster's phone is the hub: everyone else
// connects straight to it over WebRTC. PeerJS's public service only introduces
// the phones to each other; no game data is stored anywhere online.
import { CONFIG } from './config.js';
import { LanPeer } from './lan.js';

const Peer = CONFIG.lan ? LanPeer : globalThis.Peer;
const PREFIX = 'quick-scribbles-party-';
const BEAT_MS = 3000;    // how often the hub says "still here"
const SILENT_MS = 11000; // no word for this long means the link is dead
const CONNECT_MS = 20000;

// PeerJS's built-in list still names relays that were shut down, so use our own.
const PEER = {
  ...CONFIG.peer,
  config: {
    iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, ...(CONFIG.relay ? [CONFIG.relay] : [])],
    ...CONFIG.peer.config,
  },
};

/** Which routes each side offered, for working out why a link failed. */
function routes(conn) {
  const pc = conn?.peerConnection;
  if (!pc) return 'no link';
  const kinds = (d) => [...new Set([...(d?.sdp ?? '').matchAll(/candidate:.* (\S+) \d+ typ (\w+)/g)].map(([, ip, t]) => (ip.endsWith('.local') ? 'hidden' : t)))].join('+') || 'none';
  return `${kinds(pc.localDescription)}/${kinds(pc.remoteDescription)}/${pc.iceConnectionState}`;
}

// No vowels (so codes never spell anything) and no lookalikes.
const LETTERS = 'BCDFGHJKLMNPRSTWXZ';
export const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETTERS[n % LETTERS.length]).join('');
export const cleanCode = (s) => {
  const letters = String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '');
  return letters.startsWith(CONFIG.soloCode) ? CONFIG.soloCode : letters.slice(0, 4);
};
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

/**
 * The gamemaster's side.
 * on: { open(), codeTaken(), trouble(isTrouble), message(link, msg), gone(link) }
 */
export function openHub(code, token, on) {
  const links = new Set();
  let peer, retry, closed = false, opened = false, lastBeat = Date.now();

  const drop = (link) => {
    if (!links.delete(link)) return;
    try { link.conn.close(); } catch { /* already closed */ }
    on.gone(link);
  };

  const start = () => {
    clearTimeout(retry);
    if (closed) return;
    // The token proves this is the same phone, so a refresh gets its code back.
    peer = new Peer(PREFIX + code, { ...PEER, token });
    const mine = peer;
    peer.on('open', () => { opened = true; on.trouble(false); on.open(); });
    peer.on('connection', (conn) => {
      const link = { conn, seen: Date.now(), send: (m) => { if (conn.open) conn.send(m); }, drop: () => drop(link) };
      conn.on('open', () => links.add(link));
      conn.on('data', (msg) => {
        link.seen = Date.now();
        if (msg && typeof msg === 'object' && msg.t !== 'beat') on.message(link, msg);
      });
      conn.on('close', () => drop(link));
      conn.on('error', () => drop(link));
    });
    // Losing the introduction service doesn't hurt phones already connected;
    // it only blocks new arrivals, so quietly get back on it.
    peer.on('disconnected', () => {
      if (closed || mine !== peer) return;
      clearTimeout(retry);
      retry = setTimeout(() => { if (!mine.destroyed && mine.disconnected) mine.reconnect(); }, 1500);
    });
    peer.on('error', (e) => {
      if (closed || mine !== peer) return;
      if (e.type === 'unavailable-id' && !opened) { closed = true; mine.destroy(); on.codeTaken(); return; }
      if (e.type === 'peer-unavailable' || e.type === 'webrtc') return;
      on.trouble(true);
      clearTimeout(retry);
      retry = setTimeout(() => {
        if (mine.destroyed) start();
        else if (mine.disconnected) mine.reconnect();
      }, 3000);
    });
  };

  const beat = setInterval(() => {
    const now = Date.now();
    // If this phone was asleep, everyone looks silent. Give them a fair chance.
    if (now - lastBeat > BEAT_MS * 2) for (const l of links) l.seen = now;
    lastBeat = now;
    for (const l of [...links]) {
      if (now - l.seen > SILENT_MS) drop(l);
      else l.send({ t: 'beat' });
    }
  }, BEAT_MS);

  start();
  return {
    close() {
      closed = true;
      clearInterval(beat); clearTimeout(retry);
      setTimeout(() => peer.destroy(), 300); // let the goodbye message out first
    },
  };
}

/**
 * A guest's side. Keeps trying to get back in until told to stop.
 * on: { message(msg), status('connecting'|'connected'|'lost'), failed(reason, detail) }
 * `failed` only fires while the first connection has not yet been made.
 */
export function joinHub(code, hello, on) {
  let peer, conn, seen = 0, closed = false, everIn = false, timer, tries = 0, attempt = 0;

  const fail = (n, reason) => {
    if (closed || n !== attempt) return;
    attempt++; // ignore anything else from this attempt
    clearTimeout(timer);
    const detail = reason === 'blocked' ? routes(conn) : '';
    peer?.destroy();
    if (!everIn) { closed = true; clearInterval(beat); on.failed(reason, detail); return; }
    on.status('lost');
    timer = setTimeout(connect, Math.min(1000 + tries++ * 700, 4000));
  };

  const connect = () => {
    if (closed) return;
    const n = ++attempt;
    let introduced = false;
    seen = 0;
    peer = new Peer({ ...PEER });
    timer = setTimeout(() => fail(n, introduced ? 'blocked' : 'offline'), CONNECT_MS);
    peer.on('open', () => {
      if (closed || n !== attempt) return;
      introduced = true;
      conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      conn.on('open', () => conn.send({ t: 'hello', ...hello }));
      conn.on('data', (msg) => {
        if (closed || n !== attempt) return;
        if (!seen) { clearTimeout(timer); tries = 0; }
        seen = Date.now();
        if (msg.t === 'beat') { conn.send({ t: 'beat' }); return; }
        if (msg.t === 'state' && !everIn) everIn = true;
        if (msg.t === 'state') on.status('connected');
        on.message(msg);
      });
      conn.on('close', () => fail(n, 'closed'));
      conn.on('error', () => fail(n, 'blocked'));
    });
    peer.on('error', (e) => {
      if (e.type === 'peer-unavailable') fail(n, 'nocode');
      else if (!seen) fail(n, introduced ? 'blocked' : 'offline');
    });
  };

  const beat = setInterval(() => { if (seen && Date.now() - seen > SILENT_MS) fail(attempt, 'closed'); }, 1000);

  on.status('connecting');
  connect();
  return {
    send(msg) { if (conn?.open) conn.send(msg); },
    close() {
      closed = true;
      clearInterval(beat); clearTimeout(timer);
      setTimeout(() => peer?.destroy(), 300);
    },
  };
}
