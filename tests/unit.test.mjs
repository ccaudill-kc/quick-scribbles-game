import test from 'node:test';
import assert from 'node:assert/strict';
import { DECKS } from '../js/cards.js';
import * as G from '../js/game.js';

test('every deck has 45 cards of 10 unique, well-formed items', () => {
  const categories = new Set();
  for (const [tier, deck] of Object.entries(DECKS)) {
    assert.equal(deck.length, 45, tier);
    for (const c of deck) {
      assert.equal(c.items.length, 10, `${tier}: ${c.category}`);
      assert.equal(new Set(c.items.map((s) => s.toLowerCase())).size, 10, `duplicate in ${c.category}`);
      assert.ok(!categories.has(c.category), `category used twice: ${c.category}`);
      categories.add(c.category);
      for (const s of [c.category, ...c.items]) {
        assert.equal(s, s.trim());
        assert.ok(s.length > 1 && s.length <= 40, s);
      }
    }
  }
});

const party = (n = 3) => {
  const g = G.createGame({ code: 'TEST', hostId: 'h', hostName: 'Host' });
  for (let i = 1; i < n; i++) assert.ok(G.join(g, `p${i}`, `Player ${i}`).ok);
  return g;
};
const toGuess = (g) => {
  assert.ok(G.deal(g, 0));
  G.advanceClock(g, 3000); G.advanceClock(g, 63000); G.startGuessing(g);
};

test('clock runs ready, draw, stop', () => {
  const g = party();
  assert.ok(G.deal(g, 0));
  assert.equal(G.advanceClock(g, 2999), false);
  assert.equal(G.advanceClock(g, 3000), true);
  assert.equal(g.phase, 'draw');
  assert.equal(G.viewFor(g, 'p1', 13000).msLeft, 50000);
  assert.equal(G.advanceClock(g, 62999), false);
  G.advanceClock(g, 63000);
  assert.equal(g.phase, 'stop');
});

test('cards are never repeated until the deck runs out', () => {
  const g = party(4);
  const seen = [];
  for (let r = 0; r < 11; r++) {
    toGuess(g);
    seen.push(...g.players.map((p) => p.card));
    for (let i = 0; i < 4; i++) G.nextTurn(g);
    assert.equal(g.phase, 'score');
  }
  assert.equal(new Set(seen).size, 44);
  toGuess(g); // 1 card left for 4 players: reshuffles, still no duplicates in the round
  const round = g.players.map((p) => p.card);
  assert.equal(new Set(round).size, 4);
  assert.ok(round.some((c) => !seen.includes(c)));
});

test('cards stay hidden until they should be seen', () => {
  const g = party();
  G.deal(g, 0);
  assert.equal(G.viewFor(g, 'h', 0).card, null);
  G.advanceClock(g, 3000);
  const a = G.viewFor(g, 'h', 3000), b = G.viewFor(g, 'p1', 3000);
  assert.notEqual(a.card.category, b.card.category);
  assert.ok(!JSON.stringify(a).includes(b.card.category), 'host view must not leak other cards');
  G.advanceClock(g, 63000); G.startGuessing(g);
  assert.equal(G.viewFor(g, 'p1', 0).spot.answers, null);
  assert.equal(G.viewFor(g, 'h', 0).spot.answers.length, 10);
});

test('only the drawer can tick, and ticks become points', () => {
  const g = party();
  toGuess(g);
  G.tick(g, 'p1', 0, true);
  assert.equal(G.total(g.players[0]), 0);
  G.tick(g, 'h', 0, true); G.tick(g, 'h', 0, true); G.tick(g, 'h', 4, true); G.tick(g, 'h', 99, true);
  assert.equal(G.total(g.players[0]), 2);
  G.tick(g, 'h', 4, false);
  assert.equal(G.total(g.players[0]), 1);
});

test('gamemaster plus and minus, floor of zero, carried to the next round', () => {
  const g = party(2);
  toGuess(g);
  G.adjust(g, 'p1', 1);
  assert.equal(G.total(g.players[1]), 0, 'no adjusting before the scores');
  G.nextTurn(g); G.nextTurn(g);
  G.adjust(g, 'p1', -1);
  assert.equal(G.total(g.players[1]), 0);
  for (let i = 0; i < 3; i++) G.adjust(g, 'p1', 1);
  G.adjust(g, 'p1', -1);
  assert.equal(G.total(g.players[1]), 2);
  assert.ok(G.deal(g, 0));
  assert.equal(G.total(g.players[1]), 2);
  assert.equal(G.gained(g.players[1]), 0);
});

test('joining: names, reconnecting, and late arrivals', () => {
  const g = party(2);
  assert.equal(G.join(g, 'x', 'host').error, 'name');
  assert.equal(G.join(g, 'x', '   ').error, 'noname');
  toGuess(g);
  assert.ok(G.join(g, 'late', 'Late').ok);
  assert.equal(G.viewFor(g, 'late', 0).spot.category, G.viewFor(g, 'h', 0).spot.category);
  G.nextTurn(g);
  assert.equal(G.viewFor(g, 'h', 0).spot.answers, null);
  G.setOnline(g, 'p1', false);
  assert.equal(G.viewFor(g, 'h', 0).spot.answers.length, 10, 'host stands in for a dropped phone');
  G.tick(g, 'h', 1, true);
  assert.ok(G.join(g, 'new-phone', 'player 1').ok);
  assert.equal(G.viewFor(g, 'new-phone', 0).spot.answers.length, 10);
  assert.equal(G.total(g.players[1]), 1);
  assert.equal(g.players.length, 3);
});

test('removing the player who is up does not strand the game', () => {
  const g = party(3);
  toGuess(g); G.nextTurn(g); G.nextTurn(g);
  G.removePlayer(g, g.order[2]);
  assert.equal(g.phase, 'score');
  G.removePlayer(g, 'h');
  assert.ok(g.players.some((p) => p.id === 'h'));
});

test('finish, correct a score, play again', () => {
  const g = party(2);
  toGuess(g); G.tick(g, 'h', 0, true); G.nextTurn(g); G.nextTurn(g);
  G.finish(g); assert.equal(g.phase, 'final');
  G.backToScores(g); G.adjust(g, 'p1', 1); G.finish(g); G.playAgain(g);
  assert.equal(g.phase, 'lobby');
  assert.deepEqual(g.players.map(G.total), [0, 0]);
});
