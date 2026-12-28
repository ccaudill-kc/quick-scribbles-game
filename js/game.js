// The rules of the game, with no screens or networking. Only the gamemaster's
// phone runs this; it is the single source of truth for cards, time and points.
import { cardsIn, cardById, DECK_NAMES } from './cards.js';
import { CONFIG } from './config.js';

export const cleanName = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();

const newPlayer = (id, name) => ({
  id, name, online: true,
  base: 0,        // points from finished rounds
  gained: 0,      // points the gamemaster has given this round
  card: null,     // card id for this round
});

// manages: the gamemaster runs the game without playing (the laptop version).
export function createGame({ code, hostId, hostName, solo = false, manages = false }) {
  return {
    code, hostId, hostName: cleanName(hostName), manages, solo, // solo: developer mode, one player and no connections
    phase: 'lobby', // lobby, ready, draw, stop, guess, score, final
    round: 0,
    deck: 'easy',
    goal: CONFIG.goal, // points to win; 0 means no limit
    players: manages ? [] : [newPlayer(hostId, cleanName(hostName))],
    order: [], turn: 0,
    endsAt: 0,
    used: [],
  };
}

const find = (g, id) => g.players.find((p) => p.id === id);
export const needed = (g) => (g.solo ? 1 : CONFIG.minPlayers);
export const total = (p) => p.base + p.gained;

/** Seat a player, or return them to the seat they had. Returns { ok } or { error }. */
export function join(g, id, rawName) {
  const known = find(g, id);
  if (known) { known.online = true; return { ok: true }; }
  const name = cleanName(rawName);
  if (!name) return { error: 'noname' };
  const same = g.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (g.manages && name.toLowerCase() === g.hostName.toLowerCase()) return { error: 'name' };
  if (same) {
    if (same.online) return { error: 'name' };
    // Same name, dropped earlier: give the seat and score back.
    g.order = g.order.map((x) => (x === same.id ? id : x));
    same.id = id;
    same.online = true;
    return { ok: true };
  }
  if (g.players.length >= CONFIG.maxPlayers) return { error: 'full' };
  g.players.push(newPlayer(id, name));
  return { ok: true };
}

export function setOnline(g, id, online) {
  const p = find(g, id);
  if (p) p.online = online;
}

export function removePlayer(g, id) {
  if (id === g.hostId) return;
  if (g.players.length === 1) { g.players = []; g.order = []; g.turn = 0; g.round = 0; g.phase = 'lobby'; return; } // nobody left to play
  const at = g.order.indexOf(id);
  g.players = g.players.filter((p) => p.id !== id);
  g.order = g.order.filter((x) => x !== id);
  if (at !== -1 && at < g.turn) g.turn -= 1;
  if (g.phase === 'guess' && g.turn >= g.order.length) g.phase = 'score';
}

const BETWEEN_ROUNDS = ['lobby', 'score'];

export function setDeck(g, deck) {
  if (BETWEEN_ROUNDS.includes(g.phase) && deck in DECK_NAMES) g.deck = deck;
}

/** Points to win, set before each game. 0 means no limit. */
export function setGoal(g, goal) {
  if (g.phase === 'lobby' && Number.isInteger(goal)) g.goal = goal <= 0 ? 0 : Math.min(200, Math.max(5, goal));
}

/** Once everyone has had their turn: has someone reached the goal, and are they alone in front? */
export function raceState(g) {
  const top = Math.max(...g.players.map(total));
  if (g.phase !== 'score' || !g.goal || top < g.goal) return 'open';
  return g.players.filter((p) => total(p) === top).length > 1 ? 'tied' : 'won';
}

function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "Go": bank last round's points, deal everyone a card, start the 3, 2, 1, GO. */
export function deal(g, now, rng = Math.random) {
  const seated = g.players.filter((p) => p.online);
  if (!BETWEEN_ROUNDS.includes(g.phase) || seated.length < needed(g)) return false;

  const deck = cardsIn(g.deck);
  let pool = shuffle(deck.filter((c) => !g.used.includes(c.id)), rng);
  if (pool.length < seated.length) {
    // Deck has run out: finish off what is left, then reshuffle the rest.
    const leftovers = pool.map((c) => c.id);
    const inDeck = new Set(deck.map((c) => c.id));
    g.used = g.used.filter((id) => !inDeck.has(id));
    pool = [...pool, ...shuffle(deck.filter((c) => !leftovers.includes(c.id)), rng)];
  }
  for (const p of g.players) {
    p.base = total(p);
    p.gained = 0; p.card = null;
  }
  seated.forEach((p, i) => { p.card = pool[i].id; g.used.push(pool[i].id); });

  // Take turns going first in the guessing.
  const shift = g.round % seated.length;
  g.order = [...seated.slice(shift), ...seated.slice(0, shift)].map((p) => p.id);
  g.turn = 0;
  g.round += 1;
  g.phase = 'ready';
  g.endsAt = now + (CONFIG.readySeconds + CONFIG.goSeconds) * 1000;
  return true;
}

/** Move the clock on. Returns true if the phase changed. */
export function advanceClock(g, now) {
  if (g.phase === 'ready' && now >= g.endsAt) {
    g.phase = 'draw';
    g.endsAt = now + CONFIG.roundSeconds * 1000;
    return true;
  }
  if (g.phase === 'draw' && now >= g.endsAt) { g.phase = 'stop'; return true; }
  return false;
}

export function stopEarly(g) { if (g.phase === 'draw') g.phase = 'stop'; }
export function startGuessing(g) { if (g.phase === 'stop') { g.phase = 'guess'; g.turn = 0; } }

export function nextTurn(g) {
  if (g.phase !== 'guess') return;
  if (g.turn + 1 < g.order.length) g.turn += 1;
  else g.phase = 'score';
}
export function previousTurn(g) {
  if (g.phase === 'guess' && g.turn > 0) g.turn -= 1;
  else if (g.phase === 'score' && g.order.length) { g.phase = 'guess'; g.turn = g.order.length - 1; }
}

// The gamemaster stands in for a player whose phone has dropped out.
const holdsAnswers = (g, drawer, id) => id === drawer.id || (id === g.hostId && !drawer.online);

/** The drawer says how many were guessed; the gamemaster adds the points. */
export function adjust(g, id, by) {
  const p = find(g, id);
  if (!['guess', 'score'].includes(g.phase) || !p) return;
  if (total(p) + by < 0) return; // nobody goes below zero
  p.gained += by;
}

export function finish(g) { if (g.phase === 'score' && g.players.length) g.phase = 'final'; }
export function backToScores(g) { if (g.phase === 'final') g.phase = 'score'; }
export function playAgain(g) {
  if (g.phase !== 'final') return;
  for (const p of g.players) Object.assign(p, { base: 0, gained: 0, card: null });
  g.round = 0; g.order = []; g.turn = 0;
  g.phase = 'lobby';
}

/** What one player's phone is allowed to know. Answers never leave early. */
export function viewFor(g, id, now) {
  const me = find(g, id);
  const hostName = find(g, g.hostId)?.name ?? g.hostName;
  const show = (cardId) => {
    const { category, tier, items } = cardById(cardId);
    return { category, tier, items };
  };
  const view = {
    phase: g.phase, code: g.code, round: g.round, deck: g.deck,
    goal: g.goal ?? 0, race: raceState(g), solo: !!g.solo, needed: needed(g),
    me: id, isHost: id === g.hostId, hostName, manages: !!g.manages,
    msLeft: g.phase === 'ready' || g.phase === 'draw' ? Math.max(0, g.endsAt - now) : 0,
    players: g.players.map((p) => ({
      id: p.id, name: p.name, online: p.online, host: p.id === g.hostId,
      total: total(p), gained: p.gained,
    })),
    card: null, spot: null,
  };
  if (me?.card && (g.phase === 'draw' || g.phase === 'stop')) view.card = show(me.card);
  if (g.phase === 'guess') {
    const drawer = find(g, g.order[g.turn]);
    const { category, tier, items } = show(drawer.card);
    const mine = holdsAnswers(g, drawer, id);
    view.spot = {
      id: drawer.id, name: drawer.name, online: drawer.online, category, tier,
      answers: mine ? items : null,
      total: total(drawer), gained: drawer.gained,
      turn: g.turn, turns: g.order.length,
      next: find(g, g.order[g.turn + 1])?.name ?? null,
    };
  }
  return view;
}
