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
  G.advanceClock(g, 3800); G.advanceClock(g, 63800); G.startGuessing(g);
};

test('clock runs ready, draw, stop', () => {
  const g = party();
  assert.ok(G.deal(g, 0));
  assert.equal(G.advanceClock(g, 3799), false);
  assert.equal(G.advanceClock(g, 3800), true);
  assert.equal(g.phase, 'draw');
  assert.equal(G.viewFor(g, 'p1', 13800).msLeft, 50000);
  assert.equal(G.advanceClock(g, 63799), false);
  G.advanceClock(g, 63800);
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
  G.advanceClock(g, 3800);
  const a = G.viewFor(g, 'h', 3800), b = G.viewFor(g, 'p1', 3800);
  assert.notEqual(a.card.category, b.card.category);
  assert.ok(!JSON.stringify(a).includes(b.card.category), 'host view must not leak other cards');
  G.advanceClock(g, 63800); G.startGuessing(g);
  assert.equal(G.viewFor(g, 'p1', 0).spot.answers, null);
  assert.equal(G.viewFor(g, 'h', 0).spot.answers.length, 10);
});

test('gamemaster gives points on a turn or at the end; never below zero; carried on', () => {
  const g = party(2);
  assert.ok(G.deal(g, 0));
  G.adjust(g, 'p1', 1);
  assert.equal(G.total(g.players[1]), 0, 'no points while drawing');
  G.advanceClock(g, 3800); G.advanceClock(g, 63800); G.startGuessing(g);
  for (let i = 0; i < 7; i++) G.adjust(g, 'h', 1);
  assert.equal(G.viewFor(g, 'p1', 0).spot.gained, 7);
  G.nextTurn(g); G.nextTurn(g);
  G.adjust(g, 'p1', -1);
  assert.equal(G.total(g.players[1]), 0);
  for (let i = 0; i < 3; i++) G.adjust(g, 'p1', 1);
  G.adjust(g, 'p1', -1);
  assert.equal(G.total(g.players[1]), 2);
  assert.ok(G.deal(g, 0));
  assert.deepEqual(g.players.map(G.total), [7, 2]);
  assert.equal(g.players[1].gained, 0);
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
  G.adjust(g, 'p1', 1);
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

test('points goal: set in the lobby, checked after everyone has had a turn, ties play on', () => {
  const g = party(2);
  assert.equal(g.goal, 30);
  G.setGoal(g, 10);
  const give = (id, n) => { for (let i = 0; i < n; i++) G.adjust(g, id, 1); };
  const race = () => G.viewFor(g, 'p1', 0).race;
  toGuess(g); give('h', 10);
  assert.equal(race(), 'open', 'others still have their turn');
  G.setGoal(g, 50);
  assert.equal(g.goal, 10, 'the goal holds for the whole game');
  G.nextTurn(g); G.nextTurn(g);
  assert.equal(race(), 'won');
  give('p1', 10); assert.equal(race(), 'tied');
  give('p1', 2); assert.equal(race(), 'won', 'the higher score wins when both pass the goal');
  assert.ok(G.deal(g, 0), 'the gamemaster can keep playing');
  assert.equal(race(), 'open');
  g.phase = 'score'; G.finish(g); G.playAgain(g);
  assert.equal(g.goal, 10, 'a replay keeps the goal until it is changed');
  G.setGoal(g, 0); toGuess(g); give('h', 60); g.phase = 'score';
  assert.equal(race(), 'open', 'no limit');
  g.phase = 'lobby';
  for (const [n, want] of [[3, 5], [999, 200], [-5, 0]]) { G.setGoal(g, n); assert.equal(g.goal, want); }
  delete g.goal; assert.equal(G.viewFor(g, 'h', 0).goal, 0, 'a party saved before goals existed still opens');
});

test('developer mode needs one player; a normal party still needs two', () => {
  const alone = (solo) => G.createGame({ code: 'X', hostId: 'h', hostName: 'Host', solo });
  assert.equal(G.deal(alone(false), 0), false);
  const g = alone(true);
  toGuess(g);
  assert.equal(G.viewFor(g, 'h', 0).spot.answers.length, 10);
  G.nextTurn(g); assert.equal(g.phase, 'score');
  assert.ok(G.deal(g, 0));
});

test('finish, correct a score, play again', () => {
  const g = party(2);
  toGuess(g); G.adjust(g, 'h', 1); G.nextTurn(g); G.nextTurn(g);
  G.finish(g); assert.equal(g.phase, 'final');
  G.backToScores(g); G.adjust(g, 'p1', 1); G.finish(g); G.playAgain(g);
  assert.equal(g.phase, 'lobby');
  assert.deepEqual(g.players.map(G.total), [0, 0]);
});
