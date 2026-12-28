// Plays a real game run from a "laptop" (server.mjs), with phones on another address.
//   npm install && npm run test:lan        (SHOTS=folder saves screenshots)
import assert from 'node:assert/strict';
import net from 'node:net';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { start, addresses } from '../server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const step = (t) => console.log('ok -', t);

// Which address phones are told to use.
const nic = (address, family = 'IPv4', internal = false) => [{ address, family, internal }];
assert.deepEqual(addresses({ lo: nic('127.0.0.1', 'IPv4', true), utun3: nic('10.8.0.2'), docker0: nic('172.17.0.1'), en5: nic('169.254.9.9'), en0: nic('192.168.1.20') }), ['192.168.1.20', '10.8.0.2', '172.17.0.1']);
assert.equal(addresses({ 'vEthernet (WSL)': nic('172.20.0.1'), 'Wi-Fi': nic('10.0.0.7') })[0], '10.0.0.7');
step('phones are pointed at the Wi-Fi address, not a VPN or virtual one');

let offs = 0;
const server = await start(8300, () => { offs++; });
const port = server.address().port, laptop = `http://localhost:${port}/`;
// Phones arrive through this, so the server sees them come from a different device.
const wifi = new Set();
const router = net.createServer((phone) => {
  const up = net.connect({ port, host: '127.0.0.1', localAddress: '127.0.0.2' });
  for (const [a, b] of [[phone, up], [up, phone]]) { wifi.add(a); a.pipe(b); a.on('error', () => b.destroy()); a.on('close', () => { wifi.delete(a); b.destroy(); }); }
});
await new Promise((ok) => router.listen(8400, '0.0.0.0', ok));
const home = `http://${addresses()[0]}:8400/`;

const browser = await chromium.launch({ args: ['--no-proxy-server'] });
const problems = [], outside = [];
async function device(who, width, height, isMobile) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile, hasTouch: isMobile });
  await ctx.addInitScript(() => {
    globalThis.QS_CONFIG = { roundSeconds: 12 };
    const { start } = AudioBufferSourceNode.prototype;
    globalThis.sounds = 0;
    AudioBufferSourceNode.prototype.start = function (...a) { globalThis.sounds++; return start.apply(this, a); };
  });
  const page = Object.assign(await ctx.newPage(), { who });
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => problems.push(`${who}: ${e.message}`));
  page.on('request', (r) => { if (!/^(http:\/\/(localhost|[\d.]+):8[34]00|blob:|data:)/.test(r.url())) outside.push(r.url()); });
  return page;
}
const press = (p, name) => p.getByRole('button', { name }).click();
const on = (screen, ...pages) => Promise.all(pages.map((p) => p.waitForSelector(`.s-${screen}`)));
const shot = async (p, n) => {
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) problems.push(`${p.who} ${n}: page is ${wide}px too wide`);
  if (SHOTS) { await p.waitForTimeout(450); await p.screenshot({ path: `${SHOTS}/${n}.png` }); }
};

try {
  const gm = await device('Laptop', 1366, 680, false);
  await gm.goto(laptop);
  assert.equal(await gm.getByRole('button', { name: 'Join a party' }).count(), 0);
  await press(gm, 'Start a party');
  await gm.getByLabel('Your name').fill('DEV'); await press(gm, 'Open the party');
  await gm.getByText('Developer mode').waitFor(); await shot(gm, 'lan-0-dev');
  await press(gm, 'Go!'); await on('draw', gm);
  assert.equal(await gm.locator('.items li').count(), 10);
  await gm.locator('#bar').getByRole('button', { name: 'Leave' }).click();
  await gm.locator('#ask').getByRole('button', { name: 'Leave' }).click(); await on('home', gm);
  step('DEV as the gamemaster name opens developer mode, with a card to draw');
  await press(gm, 'Start a party');
  assert.equal(await gm.getByLabel('Your name').inputValue(), 'Gamemaster');
  await press(gm, 'Open the party'); await on('lobby', gm);
  const code = await gm.locator('.code').textContent();
  await gm.locator('.door .qr').waitFor();
  assert.ok((await gm.locator('.address').textContent()).includes(addresses()[0]));
  assert.ok(await gm.getByRole('button', { name: 'Go!' }).isDisabled());
  step('the laptop opens a party as Gamemaster and shows the address, QR code and access code');

  const join = async (name, ...size) => {
    const p = await device(name, ...size, true);
    await p.goto(`${home}#${code}`);
    assert.equal(await p.evaluate(() => isSecureContext), false); // same as a real phone on the Wi-Fi
    await p.getByLabel('Your name').fill(name); await press(p, 'Join the party');
    return p;
  };
  const cheat = await join('gamemaster', 390, 844);
  await cheat.locator('.problem').waitFor(); await cheat.context().close();
  const mia = await join('Mia', 390, 664); await on('lobby', mia);
  await gm.getByText('1 player here').waitFor(); assert.ok(await gm.getByRole('button', { name: 'Go!' }).isDisabled());
  const leo = await join('Leo', 320, 568); await on('lobby', leo);
  await gm.getByText('2 players here').waitFor();
  const go = await gm.getByRole('button', { name: 'Go!' }).boundingBox();
  assert.ok(go.y + go.height <= 680, `Go! ends at ${go.y + go.height}`);
  await shot(gm, 'lan-1-lobby'); await shot(mia, 'lan-2-phone-lobby');
  step('phones join over the Wi-Fi; the gamemaster is not a player and that name is taken');

  await press(gm, 'Go!'); await on('ready', gm, mia, leo); await on('draw', gm, mia, leo);
  assert.equal(await gm.locator('.items li').count(), 0);
  const cards = await Promise.all([mia, leo].map((p) => p.locator('.card h1').textContent()));
  assert.notEqual(cards[0], cards[1]);
  for (const p of [mia, leo]) assert.equal(await p.locator('.items li').count(), 10);
  const clocks = await Promise.all([gm, mia, leo].map((p) => p.locator('[data-secs]').first().textContent()));
  assert.ok(Math.max(...clocks) - Math.min(...clocks) <= 1, `clocks ${clocks}`);
  await shot(gm, 'lan-3-draw');
  step('players get cards and the laptop gets only the big timer');

  await mia.reload(); await on('draw', mia);
  assert.equal(await mia.locator('.card h1').textContent(), cards[0]);
  for (const s of wifi) s.destroy(); // the Wi-Fi hiccups
  await gm.reload(); await on('draw', gm); // and the laptop page is refreshed
  await on('stop', gm, mia, leo);
  step('a refresh, a Wi-Fi drop and a laptop refresh all recover by themselves');

  await gm.getByRole('button', { name: 'Start guessing' }).waitFor();
  await press(gm, 'Start guessing'); await on('guess', gm, mia, leo);
  const first = (await gm.locator('.turn').textContent()).includes('Mia') ? 'Mia' : 'Leo', second = first === 'Mia' ? 'Leo' : 'Mia';
  for (let i = 0; i < 5; i++) await press(gm, `Give ${first} a point`);
  await shot(gm, 'lan-4-guess');
  await press(gm, `Next: ${second}`); await press(gm, `Give ${second} a point`); await press(gm, 'See the scores');
  await on('score', gm, mia, leo); await shot(gm, 'lan-5-score');
  assert.equal(await gm.locator('.tickets li').count(), 2);
  assert.equal(await (first === 'Mia' ? mia : leo).locator('.mine b').textContent(), '5');
  await press(gm, 'Finish the game'); await on('final', gm, mia, leo); await shot(gm, 'lan-6-final');
  await press(gm, 'Replay with party'); await on('lobby', gm, mia, leo);
  assert.equal(await gm.locator('.code').textContent(), code);
  step('a whole game: only players take turns and score, then the party replays');

  assert.deepEqual(await Promise.all([mia, leo].map((p) => p.evaluate(() => globalThis.sounds))), [0, 0]);
  assert.equal((await fetch(`${laptop}server.mjs`)).status, 404);
  assert.equal((await fetch(`${laptop}js/..%2fpackage.json`)).status, 404);
  assert.deepEqual(outside, []); assert.deepEqual(problems, []);
  step('phones stay silent, nothing leaves the Wi-Fi, and only game files are served');

  assert.equal(await mia.getByRole('button', { name: 'Terminate' }).count(), 0);
  const stop = { method: 'POST', headers: { 'x-quick-scribbles': 'stop' } };
  assert.equal(await mia.evaluate((o) => fetch('lan/stop', o).then((r) => r.status), stop), 403); // a phone can't
  assert.equal((await fetch(`${laptop}lan/stop`, { method: 'POST' })).status, 403); // nor another website
  await press(gm, 'Terminate'); await gm.getByText('Are you sure?').waitFor(); await shot(gm, 'lan-7-sure');
  await press(gm, 'Cancel'); await gm.waitForTimeout(300); assert.equal(offs, 0); await on('lobby', gm, mia);
  await press(gm, 'Terminate'); await gm.locator('#ask').getByRole('button', { name: 'Terminate' }).click();
  await on('stopped', gm); for (const p of [mia, leo]) await p.getByText('The gamemaster closed the party.').waitFor(); await shot(gm, 'lan-8-off');
  await gm.waitForTimeout(300); assert.equal(offs, 1);
  step('Terminate asks first, tells the phones, and only works from the laptop');

  // The real program, started the way the Mac app starts it.
  const run = () => new Promise((ok) => execFile(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url)), '--background', '--no-open'], { env: { ...process.env, PORT: 8310 } }, (err, out) => ok([err?.code ?? 0, out])));
  const up = () => fetch('http://127.0.0.1:8310/lan/ping').then((r) => r.ok, () => false);
  assert.equal((await run())[0], 0); assert.ok(await up());
  assert.match((await run())[1], /already running/);
  assert.equal((await fetch('http://127.0.0.1:8310/lan/stop', stop)).status, 204);
  await new Promise((r) => setTimeout(r, 500)); assert.equal(await up(), false);
  step('the app keeps the server going by itself, never starts two, and Terminate ends it completely');
  console.log('\nAll good.');
} catch (e) {
  console.error('FAILED', e.message.slice(0, 900), problems);
  for (const [i, c] of browser.contexts().entries()) for (const p of c.pages()) console.error(i, (await p.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 250));
  process.exitCode = 1;
}
await browser.close(); router.close(); server.close(); server.closeAllConnections();
