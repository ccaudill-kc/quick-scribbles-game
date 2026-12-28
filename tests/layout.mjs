// Puts every card on the real screens at several phone, tablet and laptop sizes and measures that
// every word is on screen, not cut off, and big enough to read.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// Heights are what is left once the browser's own bars are showing.
const SIZES = [[320, 480], [360, 560], [375, 547], [390, 664], [412, 760], [740, 330], [768, 954], [1280, 600], [1440, 780], [1920, 950]];
const site = await serve(8124);
const browser = await chromium.launch();
let bad = 0;

await Promise.all(SIZES.map(async ([width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(site.url); await page.evaluate(() => document.fonts.ready);
  const { issues, smallest, checked } = await page.evaluate(async () => {
    const { DECKS } = await import('./js/cards.js');
    const { renderScreen, renderBar } = await import('./js/ui.js');
    await Promise.all(['400 20px Ranchers', '400 20px Signika', '600 20px Signika', '700 20px Signika'].map((f) => document.fonts.load(f)));
    const issues = []; let smallest = 99, checked = 0;
    const app = document.getElementById('app'), bar = document.getElementById('bar');
    const act = new Proxy({}, { get: () => () => {} });
    const players = ['Dad', 'WWWWWWWWWWWWWW', 'Grandma Louise'].map((name, i) => ({ id: `p${i}`, name, online: true, host: i === 0, total: 128, gained: 10 }));
    let race = 'open';
    globalThis.show = (phase, card, isHost, mine) => {
      const view = { phase, code: 'WMXW', round: 12, deck: 'mix', goal: 200, race, needed: 2, me: isHost ? 'p0' : 'p1', isHost, hostName: isHost ? 'Dad' : 'WWWWWWWWWWWWWW', msLeft: 60000, players,
        card, spot: { ...players[1], id: mine ? (isHost ? 'p0' : 'p1') : 'p2', category: card.category, tier: card.tier, answers: mine ? card.items : null, turn: 1, turns: 3, next: 'WWWWWWWWWWWWWW' } };
      document.body.dataset.screen = phase; bar.hidden = false;
      bar.replaceChildren(...renderBar(view, act));
      app.replaceChildren(renderScreen({ view }, act)); scrollTo(0, 0);
    };
    const inspect = (label, mustFit) => {
      if (document.documentElement.scrollWidth > innerWidth) issues.push(`${label}: page too wide`);
      const paper = app.querySelector('.card')?.getBoundingClientRect();
      const dock = app.querySelector('.dock')?.getBoundingClientRect();
      const walk = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) {
        if (!n.data.trim() || n.parentElement.closest('.tower')) continue;
        checked++;
        const range = document.createRange(); range.selectNodeContents(n);
        const r = range.getBoundingClientRect(), el = n.parentElement;
        const floor = dock && !el.closest('.dock') ? dock.top : innerHeight;
        const size = parseFloat(getComputedStyle(el).fontSize); smallest = Math.min(smallest, size);
        if (r.left < -1 || r.right > innerWidth + 1) issues.push(`${label}: "${n.data}" runs off the side`);
        if (mustFit && !(innerHeight < 520 && el.closest('button')) && r.bottom > floor + 1) issues.push(`${label}: "${n.data}" needs scrolling`);
        if (paper && el.closest('.card') && (r.right > paper.right || r.bottom > paper.bottom + 1)) issues.push(`${label}: "${n.data}" is cut off by the card`);
      }
      const rows = [...app.querySelectorAll('.items li')].map((li) => { const g = document.createRange(); g.selectNodeContents(li); return [li, g.getBoundingClientRect()]; });
      for (const [li, g] of rows) { const b = li.getBoundingClientRect(); if (g.height > b.height + 1 || g.right > b.right + 1) issues.push(`${label}: "${li.textContent}" spills out of its row`); }
    };
    for (const card of Object.values(DECKS).flat()) {
      for (const isHost of [true, false]) {
        show('draw', card, isHost, true); inspect(`draw ${isHost ? 'host' : 'guest'}, ${card.category}`, true);
        show('guess', card, isHost, true); inspect(`own turn ${isHost ? 'host' : 'guest'}, ${card.category}`, innerHeight > 540);
        show('guess', card, isHost, false); inspect(`guessing ${isHost ? 'host' : 'guest'}, ${card.category}`, innerHeight > 540);
      }
    }
    for (race of ['won', 'tied']) for (const isHost of [true, false]) { show('score', DECKS.easy[0], isHost, true); inspect(`score, ${race}`, false); }
    race = 'open';
    for (const phase of ['lobby', 'ready', 'stop', 'score', 'final']) for (const isHost of [true, false]) { show(phase, DECKS.easy[0], isHost, true); inspect(phase, false); }
    // The info button is on every screen and can be tapped; the rules fit with "Got it" in reach.
    const { showRules, hideRules } = await import('./js/ui.js');
    const reach = (sel, label) => { const el = document.querySelector(sel), b = el.getBoundingClientRect(); if (!el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))) issues.push(`${label}: ${sel} can't be tapped`); };
    for (const phase of ['lobby', 'draw', 'guess', 'score', 'final']) { show(phase, DECKS.easy[0], true, true); scrollTo(0, 9999); reach('#bar .info', phase); reach('#bar .exit', phase); }
    bar.replaceChildren(...renderBar(null, act)); app.replaceChildren(renderScreen({ screen: 'home', form: {} }, act)); reach('#bar .info', 'home');
    for (const goal of [undefined, 0, 200]) {
      showRules(goal === undefined ? null : { goal }); reach('#rules .btn', 'rules');
      const box = document.getElementById('rules').getBoundingClientRect(), list = document.querySelector('#rules ol');
      if (box.top < 0 || box.bottom > innerHeight || box.left < 0 || box.right > innerWidth || list.scrollWidth > list.clientWidth) issues.push('rules spill off the screen');
      hideRules();
    }
    return { issues, smallest, checked };
  });
  bad += issues.length;
  console.log(`${issues.length ? 'NOT OK' : 'ok'} - ${width}x${height}: ${checked} pieces of text, smallest ${smallest}px`);
  for (const i of issues.slice(0, 6)) console.log('   ', i);
  if (issues.length > 6) console.log(`    ...and ${issues.length - 6} more`);
  if (SHOTS) for (const [name, args] of [['draw', ['draw', true]], ['turn', ['guess', false]]]) {
    await page.evaluate(async ([phase, isHost]) => { const { DECKS } = await import('./js/cards.js'); show(phase, DECKS.impossible.find((c) => c.category === 'Moments in History'), isHost, true); }, args);
    await page.screenshot({ path: `${SHOTS}/${width}x${height}-${name}.png` });
  }
}));
await browser.close(); site.close();
process.exitCode = bad ? 1 : 0;
