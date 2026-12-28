// Ties it together: the gamemaster's phone runs the game, guests' phones mirror it.
import { CONFIG } from './config.js';
import * as G from './game.js';
import { openHub, joinHub, newCode, cleanCode, newId } from './net.js';
import { countIn, lastTen, useSound } from './jingle.js';
import { renderScreen, renderBar, screenOf, swap, ask, showRules, hideRules, useQr } from './ui.js';

const $ = (id) => document.getElementById(id);
const ui = { screen: 'home', view: null, busy: false, error: '', form: { name: '', code: '' } };
let hub = null, link = null; // hub: gamemaster only. link: guests only.
let game = null, token = null;
let seats = new Map(); // player id -> their connection
let deadline = 0;

/* ---------- remembering things on this phone ---------- */
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* private mode */ } },
};
function remember() {
  // Keep track of used cards between parties, so next weekend starts fresh.
  if (game && !game.solo) store.set('qs-used', game.used); // test games don't use up the family's cards
  store.set('qs-session', game
  ? { role: 'host', game, token, at: Date.now() }
  : { role: 'guest', code: ui.form.code, name: ui.form.name, id: ui.playerId, at: Date.now() });
}

/* ---------- drawing the page ---------- */
let shown = null;
function render() {
  const name = screenOf(ui), changed = name !== shown;
  const app = $('app');
  swap(app, renderScreen(ui, act));
  app.firstChild.classList.toggle('enter', changed);
  document.body.dataset.screen = name;
  document.body.classList.toggle('desk', !!(ui.view?.manages && ui.view.isHost)); // the laptop's control desk
  swap($('bar'), name === 'stopped' ? [] : renderBar(ui.view, act));
  if (changed) {
    shown = name;
    scrollTo(0, 0);
    const field = [...app.querySelectorAll('input:not([type=radio])')].find((i) => !i.value);
    (field ?? app.querySelector('[tabindex="-1"]'))?.focus({ preventScroll: true });
  }
  paintClock();
}
function banner(text) { const b = $('banner'); b.textContent = text || ''; b.hidden = !text; }

function showView(next) {
  const was = ui.view;
  ui.view = next; ui.busy = false; ui.error = '';
  deadline = performance.now() + next.msLeft;
  if (next.phase !== was?.phase) {
    if (next.phase === 'ready' || next.phase === 'stop') hideRules(); // don't miss your card
    if (next.phase === 'ready') countIn.arm();
    if (next.phase === 'draw') lastTen.arm();
    if (next.phase === 'stop' && was?.phase === 'draw') lastTen.finish();
  }
  render();
}

/* ---------- the clock ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function paintClock() {
  const phase = ui.view?.phase;
  if (phase !== 'ready' && phase !== 'draw') return;
  const ms = Math.max(0, deadline - performance.now());
  const secs = Math.ceil(ms / 1000);
  if (phase === 'ready') {
    const el = document.querySelector('[data-count]');
    const toGo = ms - CONFIG.goSeconds * 1000;
    const text = toGo > 0 ? String(Math.ceil(toGo / 1000)) : 'GO!';
    if (el && el.textContent !== text) {
      el.textContent = text;
      el.classList.toggle('now', toGo <= 0);
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); // each beat lands with a thump
    }
    countIn.follow(toGo);
  } else {
    const climb = 1 - (calm.matches ? secs * 1000 : ms) / (CONFIG.roundSeconds * 1000);
    document.querySelector('[data-puck]')?.style.setProperty('--climb', Math.min(1, Math.max(0, climb)));
    for (const el of document.querySelectorAll('[data-secs]')) el.textContent = String(secs);
    document.body.classList.toggle('last-ten', secs <= 10);
    lastTen.follow(ms);
  }
}
(function loop() { paintClock(); requestAnimationFrame(loop); })();

/* ---------- gamemaster ---------- */
function publish() {
  const now = Date.now();
  for (const [id, seat] of seats) seat.send({ t: 'state', view: G.viewFor(game, id, now) });
  showView(G.viewFor(game, game.hostId, now));
  remember();
}

function fromGuest(seat, msg) {
  if (!game) return;
  if (msg.t === 'hello' && typeof msg.id === 'string' && msg.id && msg.id !== game.hostId) {
    const res = G.join(game, msg.id, msg.name);
    if (res.error) { seat.send({ t: 'no', why: res.error }); return; }
    const old = seats.get(msg.id);
    seat.playerId = msg.id;
    seats.set(msg.id, seat);
    if (old && old !== seat) old.drop();
    publish();
  } else if (seats.get(seat.playerId) !== seat) {
    // Not a seated player: ignore.
  } else if (msg.t === 'bye') {
    // Left on purpose. Keep the seat if they have points to come back to.
    const id = seat.playerId;
    seats.delete(id);
    if (game.phase === 'lobby') G.removePlayer(game, id); else G.setOnline(game, id, false);
    publish();
  }
}

function runParty(resumed) {
  hub?.close();
  seats = new Map();
  if (game.solo) { publish(); return; }
  hub = openHub(game.code, token, {
    open() { ui.busy = false; publish(); },
    codeTaken() {
      hub?.close(); hub = null;
      if (resumed) { setTimeout(() => game && runParty(true), 3000); return; }
      game.code = newCode();
      runParty(false);
    },
    trouble(is) {
      if (ui.view) banner(is ? 'New players can’t join right now. Trying to fix it…' : '');
      else if (is && !resumed) giveUp('Can’t reach the party service. Check your internet and try again.');
    },
    message: fromGuest,
    gone(seat) {
      if (!game || seats.get(seat.playerId) !== seat) return;
      seats.delete(seat.playerId);
      G.setOnline(game, seat.playerId, false);
      publish();
    },
  });
}
setInterval(() => { if (game && ui.view && G.advanceClock(game, Date.now())) publish(); }, 100);

const HOST_MOVES = {
  deck: (d) => G.setDeck(game, d),
  goal: (n) => G.setGoal(game, n),
  go: () => G.deal(game, Date.now()),
  stop: () => G.stopEarly(game),
  guess: () => G.startGuessing(game),
  next: () => G.nextTurn(game),
  prev: () => G.previousTurn(game),
  adjust: (id, by) => G.adjust(game, id, by),
  finish: () => G.finish(game),
  unfinish: () => G.backToScores(game),
  again: () => G.playAgain(game),
};

/* ---------- guests ---------- */
const WHY = {
  nocode: () => `No party is using the code ${ui.form.code}. Check it with your gamemaster.`,
  blocked: (detail) => `Found the party but couldn’t connect. Try again, or try another network. (${detail})`,
  offline: () => (CONFIG.lan ? 'Can’t reach the gamemaster’s laptop. Check you’re on the same Wi-Fi and try again.' : 'Can’t reach the party service. Check your internet and try again.'),
  closed: () => 'The connection dropped. Try again.',
  name: () => `Someone called ${ui.form.name} is already playing. Pick another name.`,
  noname: () => 'Type your name to join.',
  full: () => 'This party is full.',
};
function giveUp(message, screen = ui.screen === 'reopening' ? 'join' : ui.screen) {
  hub?.close(); link?.close(); useSound(false);
  hub = link = game = null;
  Object.assign(ui, { view: null, busy: false, error: message, screen });
  document.body.classList.remove('last-ten');
  banner('');
  render();
}

function connect(resumed) {
  let mine;
  const leaveWith = (message, screen) => { store.del('qs-session'); giveUp(message, screen); };
  mine = link = joinHub(ui.form.code, { id: ui.playerId, name: ui.form.name }, {
    status(st) {
      if (link !== mine && mine) return;
      if (st === 'connected') banner('');
      if (st === 'lost') banner('Lost touch with the gamemaster. Reconnecting…');
    },
    failed(why, detail) {
      if (link !== mine) return;
      // After a refresh the gamemaster may be reloading too, so keep knocking a while.
      if (resumed > 0 && why !== 'blocked') { setTimeout(() => link === mine && connect(resumed - 1), 1500); return; }
      leaveWith(WHY[why](detail));
    },
    message(msg) {
      if (link !== mine) return;
      if (msg.t === 'state') { showView(msg.view); remember(); }
      if (msg.t === 'no') leaveWith((WHY[msg.why] ?? WHY.closed)());
      if (msg.t === 'removed') leaveWith('The gamemaster removed you from the party.', 'join');
      if (msg.t === 'closed') { ui.form.code = ''; leaveWith('The gamemaster closed the party.', 'join'); }
    },
  });
}

/* ---------- things people can do ---------- */
/** What the name box starts with. */
const usualName = () => (CONFIG.lan?.host ? 'Gamemaster' : store.get('qs-name') ?? '');

const act = {
  rules() { showRules(ui.view); },

  go(screen) { ui.screen = screen; ui.error = ''; render(); },

  host() {
    ui.form.name = G.cleanName(ui.form.name);
    if (ui.form.name.toUpperCase() === CONFIG.soloName) { ui.form.name = usualName(); act.solo('Tester'); return; }
    if (!ui.form.name) { ui.error = 'Type your name to start.'; render(); return; }
    if (!CONFIG.lan) store.set('qs-name', ui.form.name);
    ui.busy = true; ui.error = ''; render();
    token = newId();
    game = G.createGame({ code: newCode(), hostId: newId(), hostName: ui.form.name, manages: !!CONFIG.lan });
    const used = store.get('qs-used');
    if (Array.isArray(used)) game.used = used;
    useSound(true);
    runParty(false);
  },

  solo(name = ui.form.name || 'Tester') {
    game = G.createGame({ code: CONFIG.soloCode, hostId: newId(), hostName: name, solo: true });
    useSound(true);
    runParty(false);
  },

  join() {
    ui.form.name = G.cleanName(ui.form.name);
    ui.form.code = cleanCode(ui.form.code);
    if (ui.form.code === CONFIG.soloCode) { act.solo(); return; }
    if (ui.form.code.length !== 4) ui.error = 'The access code is 4 letters.';
    else if (!ui.form.name) ui.error = WHY.noname();
    else ui.error = '';
    if (ui.error) { render(); return; }
    store.set('qs-name', ui.form.name);
    ui.playerId = newId();
    ui.busy = true; render();
    connect(0);
  },

  host_(move, ...args) { if (game) { HOST_MOVES[move](...args); publish(); } },

  async invite() {
    const url = `${location.origin}${location.pathname}#${ui.view.code}`;
    const share = { title: 'Quick Scribbles', text: `Join my Quick Scribbles party! Code: ${ui.view.code}`, url };
    try {
      if (navigator.share) { await navigator.share(share); return; }
      await navigator.clipboard.writeText(url);
      flash('Invite link copied');
    } catch (e) {
      if (e.name !== 'AbortError') flash(`Tell them the code: ${ui.view.code}`);
    }
  },

  async remove(p) {
    if (!await ask(`Remove ${p.name}?`, 'Their points go too. They can join again with the code.', 'Remove')) return;
    if (!game) return;
    const seat = seats.get(p.id);
    seat?.send({ t: 'removed' });
    seats.delete(p.id);
    if (seat) setTimeout(() => seat.drop(), 500);
    G.removePlayer(game, p.id);
    publish();
  },

  async leaveAsk() {
    const ok = game?.solo
      ? await ask('Leave developer mode?', 'This ends your test game.', 'Leave')
      : game
      ? await ask('Close the party?', 'You’re the gamemaster, so this ends the game for everyone.', 'Close it')
      : await ask('Leave the party?', 'You can come back with the same code and name.', 'Leave');
    if (ok) act.leave();
  },

  async terminate() {
    const detail = game ? 'This ends the game for everyone and shuts down the server.' : 'This shuts down the server.';
    if (!await ask('Are you sure?', detail, 'Terminate')) return;
    if (game) { act.leave(); await new Promise((r) => setTimeout(r, 500)); } // let the phones hear that it's over
    const off = await fetch('lan/stop', { method: 'POST', headers: { 'x-quick-scribbles': 'stop' } }).then((r) => r.ok, () => true);
    if (off) act.go('stopped'); else flash('That didn’t work. Try again.');
  },

  leave() {
    for (const seat of seats.values()) seat.send({ t: 'closed' });
    seats = new Map();
    link?.send({ t: 'bye' });
    store.del('qs-session');
    if (location.hash) history.replaceState(null, '', location.pathname);
    ui.form.code = '';
    giveUp('', 'home');
  },
};

let flashing;
function flash(text) {
  banner(text);
  clearTimeout(flashing);
  flashing = setTimeout(() => { if ($('banner').textContent === text) banner(''); }, 2500);
}

/* ---------- keep the screen awake during a party ---------- */
let wake = null;
async function stayAwake() {
  if (!ui.view || wake || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  try {
    wake = await navigator.wakeLock.request('screen');
    wake.addEventListener('release', () => { wake = null; });
  } catch { wake = null; }
}
addEventListener('pointerdown', stayAwake);
// Browsers only offer that on https pages, and a laptop-run game isn't one. There, a
// tiny silent video does the job on phones. If it can't, the phone catches up when woken.
if (CONFIG.lan && !navigator.wakeLock) {
  const video = document.createElement('video');
  Object.assign(video, { playsInline: true, className: 'awake', ariaHidden: 'true' });
  video.setAttribute('playsinline', '');
  // Restart by hand: phones ignore videos that loop by themselves.
  video.addEventListener('timeupdate', () => { if (video.currentTime > 15) video.currentTime = 0; });
  fetch('sounds/awake.mp4').then((r) => r.blob()).then((b) => { video.src = URL.createObjectURL(b.slice(0, b.size, 'video/mp4')); document.body.append(video); }).catch(() => {});
  addEventListener('click', () => {
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* leave their music alone where we can */ }
    if (ui.view || ui.busy) video.play().catch(() => {});
  });
}
document.addEventListener('visibilitychange', stayAwake);

/* ---------- start-up ---------- */
function boot() {
  ui.form.name = usualName();
  if (CONFIG.lan?.host) import('./qr.js').then((m) => { useQr(m.qrSvg); render(); });
  const invited = cleanCode(location.hash);
  const saved = store.get('qs-session');
  const fresh = saved && Date.now() - saved.at < CONFIG.resumeHours * 3600e3;
  const savedCode = saved?.game?.code ?? saved?.code;

  if (fresh && (!invited || invited === savedCode)) {
    ui.screen = 'reopening';
    ui.form.code = savedCode;
    ui.form.name = saved.name ?? ui.form.name;
    render();
    if (saved.role === 'host') {
      ({ game, token } = saved);
      for (const p of game.players) p.online = p.id === game.hostId;
      useSound(true);
      runParty(true);
    } else {
      ui.playerId = saved.id;
      connect(8);
    }
    return;
  }
  if (invited) { ui.form.code = invited; ui.screen = 'join'; }
  render();
}
addEventListener('hashchange', () => {
  const code = cleanCode(location.hash);
  if (code && !ui.view && !ui.busy) { ui.form.code = code; act.go('join'); }
});
boot();
