// Plays real games across separate "phones" through a local PeerJS server.
//   npm install && npm run test:e2e        (SHOTS=folder saves screenshots)
// The scenarios are independent parties, so they run side by side.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { PeerServer } from 'peer';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const site = await serve(8123);
const broker = PeerServer({ host: '127.0.0.1', port: 9123, path: '/' });
const browser = await chromium.launch();
const problems = [];

async function phone(name, width = 390, height = 844) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => {
    globalThis.QS_CONFIG = { roundSeconds: 12, peer: { host: '127.0.0.1', port: 9123, path: '/', secure: false } };
  });
  await ctx.addInitScript(() => {
    // Note when each sound starts, and when "Pencils down!" shows.
    const sounds = globalThis.sounds = [], { start, stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (when, from) { sounds.push(this.note = { at: Date.now(), from, tick: this.buffer.duration > 8, clock: +(document.querySelector('[data-secs]')?.textContent ?? 0) }); return start.call(this, when, from); };
    AudioBufferSourceNode.prototype.stop = function () { this.note.cut = true; return stop.call(this); };
    new MutationObserver(() => { if (document.querySelector('.s-stop')) globalThis.stopAt ??= Date.now(); if (document.querySelector('.s-draw')) globalThis.drawAt ??= Date.now(); }).observe(document, { childList: true, subtree: true });
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERROR PeerJS|WebSocket/.test(m.text())) problems.push(`${name}: ${m.text()}`); });
  return Object.assign(page, { who: name });
}
const press = (p, name, exact = false) => p.getByRole('button', { name, exact }).click();
const on = (screen, ...phones) => Promise.all(phones.map((p) => p.waitForSelector(`.s-${screen}`)));
const shot = async (p, n) => {
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) problems.push(`${p.who} ${n}: page is ${wide}px too wide`);
  if (SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${SHOTS}/${n}.png` }); }
};
const heard = (p) => p.evaluate(() => ({ sounds: globalThis.sounds.filter((s) => s.tick), counts: globalThis.sounds.filter((s) => !s.tick), stopAt: globalThis.stopAt, drawAt: globalThis.drawAt }));
const step = (t) => console.log('ok -', t);

async function host(name) {
  const p = await phone(name);
  await p.goto(site.url); await press(p, 'Start a party');
  await p.getByLabel('Your name').fill(name); await press(p, 'Open the party'); await on('lobby', p);
  return [p, await p.locator('.code').textContent()];
}
async function guest(name, code, ...size) {
  const p = await phone(name, ...size);
  await p.goto(`${site.url}#${code}`);
  assert.equal(await p.getByLabel('Access code').inputValue(), code);
  await p.getByLabel('Your name').fill(name); await press(p, 'Join the party');
  return p;
}

async function fullGame() {
  const dad = await phone('Dad');
  await dad.goto(site.url); if (SHOTS) await dad.waitForTimeout(2800); await shot(dad, '01-home');
  await press(dad, 'Start a party'); await press(dad, 'Open the party');
  await dad.getByText('Type your name to start.').waitFor();
  await dad.getByLabel('Your name').fill('Dad'); await shot(dad, '02-start');
  await press(dad, 'Open the party'); await on('lobby', dad);
  const code = await dad.locator('.code').textContent();
  assert.match(code, /^[A-Z]{4}$/);
  assert.ok(await dad.getByRole('button', { name: 'Go!' }).isDisabled());

  const mia = await phone('Mia', 320, 568);
  await mia.goto(site.url); await press(mia, 'Join a party');
  await mia.getByLabel('Access code').fill('zzzz'); await mia.getByLabel('Your name').fill('dad');
  await press(mia, 'Join the party'); await mia.getByText('No party is using the code ZZZZ').waitFor();
  await mia.getByLabel('Access code').fill(code.toLowerCase());
  await press(mia, 'Join the party'); await mia.getByText('already playing').waitFor(); await shot(mia, '03-join');
  await mia.getByLabel('Your name').fill('Mia'); await press(mia, 'Join the party'); await on('lobby', mia);
  step('wrong code and duplicate name are explained, then joining works');

  const leo = await guest('Leo <b>x</b>', code, 844, 390); await on('lobby', leo);
  await dad.getByText('Leo <b>x</b>').waitFor();
  step('invite link fills in the code; names are shown as plain text');

  await dad.getByText('Hard', { exact: true }).click();
  await mia.getByText('Hard deck. First to 30 wins.').waitFor();
  await dad.getByText('No limit', { exact: true }).click(); await mia.getByText('No points limit.').waitFor();
  await dad.getByText('No limit', { exact: true }).click(); await mia.getByText('First to 30 wins.').waitFor();
  for (const n of [25, 20, 15, 10, 5]) { await press(dad, 'Lower the goal by 5'); await mia.getByText(`First to ${n} wins.`).waitFor(); }
  assert.equal(await mia.getByRole('button', { name: /goal/ }).count(), 0, 'only the gamemaster sets the goal');
  step('the gamemaster sets the points goal and everyone sees it');
  await shot(dad, '04-lobby-host'); await shot(mia, '05-lobby-guest');
  // The rules are always a tap away, and get out of the way when a round starts.
  await mia.locator('#bar').getByRole('button', { name: 'How to play' }).click();
  await mia.locator('#rules').getByText('First to 5 points wins').waitFor(); await shot(mia, '05b-rules');
  await leo.locator('#bar').getByRole('button', { name: 'How to play' }).click();
  await press(leo, 'Got it'); assert.equal(await leo.locator('#rules[open]').count(), 0);
  await press(dad, 'Go!'); await on('ready', dad, mia, leo);
  assert.equal(await mia.locator('#rules[open]').count(), 0, 'the rules close when the round starts');
  step('the info button opens the rules, and they close when a round starts');
  await shot(dad, '06-ready');
  await Promise.all([dad, mia, leo].map((p) => p.waitForFunction(() => document.querySelector('[data-count]')?.textContent === 'GO!'))); if (SHOTS) await mia.screenshot({ path: `${SHOTS}/06b-go.png` });
  await on('draw', dad, mia, leo);
  const shown = [];
  for (const p of [dad, mia, leo]) {
    const { counts, sounds, drawAt } = await heard(p);
    shown.push(drawAt);
    if (p !== dad) { assert.equal(counts.length + sounds.length, 0, `${p.who}: only the gamemaster's phone makes sound`); continue; }
    assert.equal(counts.length, 1, `${p.who}: hears one unbroken 3, 2, 1, GO`);
    assert.ok(!counts[0].cut && counts[0].from < 0.25, `${p.who}: hears it from the 3`);
    const go = counts[0].at + (3 - counts[0].from) * 1000;
    assert.ok(Math.abs(drawAt - go - 800) < 400, `${p.who}: the card follows GO`);
  }
  const apart = Math.max(...shown) - Math.min(...shown);
  assert.ok(apart < 300, `cards appear together, ${apart}ms apart`);
  step(`3, 2, 1, GO! plays on the gamemaster's phone, and the cards appear on every phone within ${apart}ms`);
  const cards = await Promise.all([dad, mia, leo].map((p) => p.locator('.card h1').textContent()));
  assert.equal(new Set(cards).size, 3);
  const clocks = await Promise.all([dad, mia, leo].map(async (p) => +(await p.locator('[data-secs]').textContent())));
  assert.ok(Math.max(...clocks) - Math.min(...clocks) <= 1, `clocks agree: ${clocks}`);
  for (const p of [dad, mia, leo]) {
    assert.equal(await p.locator('.items li').count(), 10);
    const over = await p.evaluate(async () => {
      await Promise.all(document.querySelector('.card').getAnimations().map((a) => a.finished)); // let it finish sliding in
      const box = (s) => document.querySelector(s).getBoundingClientRect(), list = document.querySelector('.items');
      return Math.max(box('.rule').bottom - box('.card').bottom, box('.card').bottom - innerHeight, list.scrollHeight - list.clientHeight - 1);
    });
    if (over > 1) problems.push(`${p.who}: drawing card overflows by ${over}px`);
  }
  await shot(dad, '07-draw-host'); await shot(mia, '08-draw-small'); await shot(leo, '09-draw-landscape');
  step('everyone got a different card and the clocks agree');

  // The hardest case: the gamemaster's page reloads in the middle of a round.
  await dad.reload(); await on('draw', dad); await dad.locator('.card h1').click();
  assert.equal(await dad.locator('.card h1').textContent(), cards[0]);
  await on('stop', dad, mia, leo); await dad.waitForTimeout(300);
  for (const p of [dad, mia, leo]) {
    const { sounds, stopAt } = await heard(p), last = sounds.at(-1);
    if (p !== dad) { assert.equal(sounds.length, 0, `${p.who}: stays silent`); continue; }
    assert.equal(sounds.filter((s) => !s.cut).length, 1, `${p.who}: one sound plays through`);
    assert.ok(sounds.every((s) => s.clock <= 10), `${p.who}: silent until 10 seconds are left`);
    assert.equal(sounds.length, 1, `${p.who}: the ticking is unbroken: ${JSON.stringify(sounds)}`);
    const off = last.at + (10 - last.from) * 1000 - stopAt;
    assert.ok(Math.abs(off) < 500, `${p.who}: the hit lands on pencils down (${off.toFixed()}ms off)`);
  }
  step('only the gamemaster hears the ticking, and the hit lands at zero even after a refresh');
  await shot(mia, '10-stop');
  step('gamemaster refreshed mid-round, kept the same card, and every phone was back for pencils down');

  await press(dad, 'Start guessing'); await on('guess', dad, mia, leo); await shot(dad, '11-guess-mine');
  assert.equal(await dad.locator('.items li').count(), 10);
  assert.equal(await mia.locator('.items li').count(), 0, 'guessers must not see the answers');
  for (let i = 0; i < 3; i++) await press(dad, 'Give Dad a point');
  await press(dad, 'Take a point from Dad');
  await mia.waitForFunction(() => document.querySelector('.tally b').textContent === '2');
  await shot(mia, '12-guess-other');
  await press(dad, 'Next: Mia'); await mia.locator('.items li').first().waitFor(); await shot(mia, '12b-guess-drawer');
  for (let i = 0; i < 6; i++) await press(dad, 'Give Mia a point');
  await mia.locator('.mypts', { hasText: '6 points' }).waitFor();
  assert.equal(await dad.locator('.items li').count(), 0);
  assert.equal(await mia.getByRole('button', { name: /Give|Take/ }).count(), 0);
  await shot(dad, '13-guess-host');
  step('the gamemaster adds points on each turn; only the drawer sees the list');

  await press(dad, 'Next: Leo'); await press(dad, 'See the scores'); await on('score', dad, mia, leo);
  await press(dad, 'Give Mia a point'); await press(dad, 'Take a point from Dad');
  await mia.waitForFunction(() => document.querySelector('.mine b').textContent === '7');
  assert.equal(await mia.getByRole('button', { name: /Give|Take/ }).count(), 0);
  await shot(dad, '14-score-host'); await shot(mia, '15-score-guest');
  step('points can be fixed on the scores screen, only by the gamemaster');

  await Promise.all([dad, mia, leo].map((p) => p.getByText('Mia reached 5!').waitFor()));
  assert.equal(await dad.getByRole('button', { name: 'Keep playing' }).count(), 1);
  await press(dad, 'Crown the winner'); await on('final', dad, mia, leo);
  await mia.getByText('Mia wins!').waitFor(); await shot(mia, '16-final'); await shot(dad, '17-final-host');
  await press(dad, 'Replay with party'); await on('lobby', dad, mia, leo);
  for (const p of [dad, mia, leo]) assert.equal(await p.locator('.s-lobby .ticket').count(), 3, 'the whole party is still here');
  assert.equal(await dad.locator('.code').textContent(), code);
  await mia.locator('.mypts', { hasText: '0 points' }).waitFor();
  step('winner announced; replaying keeps the same party and code, and resets the points');
}

async function mishaps() {
  const [mum, code] = await host('Mum');
  // One after the other, because turns follow the order people joined.
  const ana = await guest('Ana', code); await on('lobby', ana);
  const ben = await guest('Ben', code); await on('lobby', ben);
  await press(mum, 'Go!'); await on('draw', mum, ana, ben);

  const nana = await guest('Nana', code, 768, 1024);
  await nana.getByText('You arrived mid-round').waitFor(); await shot(nana, '20-late-tablet');
  step('someone arriving mid-round waits for the next card');

  await press(mum, "Everyone's finished"); await on('stop', mum, ana, ben, nana); await mum.waitForTimeout(300);
  for (const p of [mum, ana, ben, nana]) {
    const { sounds } = await heard(p);
    if (p !== mum) { assert.equal(sounds.length, 0, `${p.who}: stays silent`); continue; }
    assert.equal(sounds.at(-1).from, 10, `${p.who}: goes straight to the hit`);
    assert.equal(sounds.filter((s) => !s.cut).length, 1, `${p.who}: the ticking stopped`);
  }
  step('ending a round early stops the ticking and plays only the final hit');
  await press(mum, 'Start guessing');
  await press(mum, 'Next: Ana'); await ana.locator('.items li').first().waitFor();
  await ana.goto('about:blank');
  await mum.getByText('dropped out').waitFor({ timeout: 25000 }); await shot(mum, '21-standing-in');
  assert.equal(await mum.locator('.items li').count(), 10);
  await press(mum, 'Give Ana a point');
  await ana.goto(site.url); await ana.getByText('Ana 1 point').waitFor();
  assert.equal(await mum.locator('.items li').count(), 0);
  step('a dropped phone rejoins by itself, and the gamemaster covers for it meanwhile');

  await press(mum, 'Next: Ben'); await press(mum, 'See the scores'); await on('score', mum, nana);
  await press(mum, 'Next round'); await on('draw', nana, ana); await shot(nana, '22-draw-tablet');
  assert.equal(await nana.locator('.items li').count(), 10);
  await ben.locator('#bar').getByRole('button', { name: 'Leave' }).click();
  await ben.locator('dialog').getByRole('button', { name: 'Leave' }).click();
  await on('home', ben);
  await press(mum, "Everyone's finished"); await press(mum, 'Start guessing');
  for (let i = 0; i < 3; i++) await mum.locator('button', { hasText: /^Next:/ }).click();
  await press(mum, 'See the scores');
  await press(mum, 'Remove Ben'); await shot(mum, '23-dialog'); await press(mum, 'Remove', true);
  await mum.waitForFunction(() => !document.querySelector('#app').textContent.includes('Ben'));
  step('leaving, and removing a player');

  await mum.locator('#bar').getByRole('button', { name: 'Leave' }).click(); await press(mum, 'Close it');
  await nana.getByText('The gamemaster closed the party').waitFor(); await on('home', mum);
  await nana.reload(); await nana.waitForSelector('.s-home, .s-join');
  step('closing the party lets everyone go');
}

async function developer() {
  const p = await phone('Dev');
  await p.goto(site.url); await press(p, 'Join a party');
  const code = p.getByLabel('Access code');
  await code.pressSequentially('bcdfg'); assert.equal(await code.inputValue(), 'BCDF', 'ordinary codes stop at 4 letters');
  await code.fill(''); await code.pressSequentially('jesus'); assert.equal(await code.inputValue(), 'JESUS'); await shot(p, '30-dev-join');
  await press(p, 'Join the party'); await p.getByText('Developer mode').waitFor(); await shot(p, '31-dev-lobby');
  assert.equal(await p.getByRole('button', { name: 'Invite players' }).count(), 0);
  for (let i = 0; i < 5; i++) await press(p, 'Lower the goal by 5');
  await press(p, 'Go!'); await on('draw', p);
  await p.reload(); await on('draw', p);
  await press(p, "Everyone's finished"); await press(p, 'Start guessing');
  assert.equal(await p.locator('.items li').count(), 10);
  for (let i = 0; i < 5; i++) await press(p, 'Give Tester a point');
  await press(p, 'See the scores'); await press(p, 'Crown the winner');
  await p.getByText('Tester wins!').waitFor(); await press(p, 'Replay with party'); await on('lobby', p);
  assert.equal(await p.evaluate(() => localStorage.getItem('qs-used')), null, 'test games leave the family cards alone');
  await p.locator('#bar').getByRole('button', { name: 'Leave' }).click();
  await p.locator('#ask').getByRole('button', { name: 'Leave' }).click(); await on('home', p);
  // The other way in: DEV as the gamemaster's name.
  await press(p, 'Start a party'); await p.getByLabel('Your name').fill('dev'); await press(p, 'Open the party');
  await p.getByRole('heading', { name: 'Developer mode', exact: true }).waitFor();
  assert.equal(await p.evaluate(() => localStorage.getItem('qs-name')), null, 'DEV is not remembered as a name');
  step('developer mode opens with JESUS or DEV, plays a whole game alone, survives a refresh, and leaves cleanly');
}

try {
  const results = await Promise.allSettled([fullGame(), mishaps(), developer()]);
  for (const r of results) if (r.status === 'rejected') problems.push(r.reason.stack.split('\n').slice(0, 12).join('\n'));
  if (problems.length) {
    console.error('\nFAILED\n' + problems.join('\n'));
    process.exitCode = 1;
    if (SHOTS) for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${SHOTS}/fail-${p.who?.replace(/\W/g, '')}.png` }).catch(() => {});
  } else console.log('\nAll good.');
} finally {
  await browser.close(); site.close();
  setTimeout(() => process.exit(), 200);
}
