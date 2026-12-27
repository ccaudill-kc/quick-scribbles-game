// Draws each screen. No game logic lives here: screens read a `view` and call `act`.
import { DECK_NAMES } from './cards.js';
import { CONFIG } from './config.js';

/** Tiny element builder. Text always goes in as text, never as HTML. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return el;
}
const svg = (html, cls) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim(); // only ever called with the fixed drawings below
  const el = t.content.firstChild;
  if (cls) el.setAttribute('class', cls);
  el.setAttribute('aria-hidden', 'true');
  return el;
};

const s = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const names = (list) => list.length < 2 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
const button = (label, onclick, cls = '', props = {}) => h('button', { type: 'button', class: `btn ${cls}`, onclick, ...props }, label);

/* ---------- drawings ---------- */
const DOODLES = [
  // sun, fish, house, ice cream, cat
  '<svg viewBox="0 0 60 60"><path pathLength="1" d="M42 30c0 7-5 12-12 12s-12-5-12-12 5-12 12-12 13 6 11 13M30 11V4M30 56v-7M11 30H4M56 30h-7M17 17l-6-5M49 49l-6-6M43 17l6-6M17 43l-6 6"/></svg>',
  '<svg viewBox="0 0 80 60"><path pathLength="1" d="M58 30c-9 16-34 18-46 0 12-18 37-16 46 0 5 4 9 9 15 12-3-9-3-15 0-24-6 3-11 8-15 12M22 26c1-2 4-1 3 1s-4 1-3-1M36 20c5 6 5 14 0 20"/></svg>',
  '<svg viewBox="0 0 60 60"><path pathLength="1" d="M12 28v27h37V27M5 32 30 8l25 25M25 55V40h11v15M41 17V9h6v14M17 34h6v6h-6z"/></svg>',
  '<svg viewBox="0 0 60 70"><path pathLength="1" d="M17 32 30 66l14-34M14 32c-6-2-5-10 1-11C15 9 28 4 36 10c8 0 10 6 9 12 6 2 5 10-1 10-5 2-7-2-10 1-4 2-7 0-9-1-4 3-8 2-11 0M22 42l15 6M40 41l-13 14"/></svg>',
  '<svg viewBox="0 0 70 60"><path pathLength="1" d="M15 24 13 7l13 9c6-2 13-2 18 0L57 7l-2 17c4 14-6 27-20 27S11 38 15 24M26 29v4M44 29v4M32 38h6l-3 3zM35 41c-1 4-6 4-7 1M35 41c1 4 6 4 7 1M16 36 3 34M17 41 5 45M54 36l13-2M53 41l12 4"/></svg>',
];
const BELL = '<svg viewBox="0 0 48 44"><path d="M24 3c10 0 15 8 15 18v8l5 6H4l5-6v-8C9 11 14 3 24 3z" fill="#fffaf0" stroke="#3a1520" stroke-width="4" stroke-linejoin="round"/><path d="M18 37a6 6 0 0 0 12 0z" fill="#3a1520"/></svg>';
const SOUND_ON = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9c1.5 2 1.5 4 0 6M18.5 6.5c3 3.5 3 7.5 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SOUND_OFF = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

/* ---------- before the party ---------- */
const sign = () =>
  h('div', { class: 'sign' }, h('h1', {}, h('span', {}, 'Quick'), ' ', h('span', {}, 'Scribbles')));

function home(ui, act) {
  return [
    sign(),
    h('div', { class: 'doodles' }, DOODLES.map((d) => svg(d))),
    h('p', { class: 'lead' }, h('span', {}, 'Ten things to draw.'), ' ', h('span', {}, 'One minute. No letters allowed.')),
    h('div', { class: 'stack' },
      button('Start a party', () => act.go('start'), 'big', { 'data-k': 'start' }),
      button('Join a party', () => act.go('join'), 'big plain', { 'data-k': 'join' })),
    h('details', { class: 'howto' }, h('summary', {}, 'How to play'),
      h('ol', {},
        h('li', {}, 'Everyone needs a phone, some paper and a pencil.'),
        h('li', {}, 'One person starts the party and is the gamemaster. They play too.'),
        h('li', {}, 'When the gamemaster hits Go, you get a card with a category and ten things.'),
        h('li', {}, 'Draw as many as you can in 60 seconds. No letters, numbers or symbols.'),
        h('li', {}, 'Take turns holding up your paper. You score a point for each one the others guess.'))),
  ];
}

const nameField = (ui) => h('label', { class: 'field' }, 'Your name',
  h('input', { name: 'name', 'data-k': 'name', maxlength: 14, autocomplete: 'given-name', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'go', required: true, value: ui.form.name, oninput: (e) => { ui.form.name = e.target.value; settle(ui); } }));
// Clear an error as soon as someone starts fixing it.
const settle = (ui) => { ui.error = ''; const p = document.querySelector('.problem'); if (p) p.textContent = ''; };
const problem = (ui) => h('p', { class: 'problem', role: 'alert' }, ui.error || '');

function form(ui, act, { title, fields, submit, busy, onsubmit }) {
  return [
    h('h1', { class: 'title', tabindex: -1 }, title),
    h('form', { class: 'paper', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (!ui.busy) onsubmit(); } },
      fields, problem(ui),
      h('button', { class: 'btn big', 'data-k': 'submit', 'aria-disabled': ui.busy ? 'true' : null }, ui.busy ? busy : submit)),
    button('Back', () => act.go('home'), 'link', { 'data-k': 'back' }),
  ];
}
const start = (ui, act) => form(ui, act, {
  title: 'Start a party', fields: nameField(ui), submit: 'Open the party', busy: 'Opening…', onsubmit: act.host,
});
const joinScreen = (ui, act) => form(ui, act, {
  title: 'Join a party',
  fields: [
    h('label', { class: 'field code-field' }, 'Access code',
      h('input', { name: 'code', 'data-k': 'code', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'next', required: true, value: ui.form.code, oninput: (e) => { e.target.value = ui.form.code = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); settle(ui); } })),
    nameField(ui)],
  submit: 'Join the party', busy: 'Joining…', onsubmit: act.join,
});
const reopening = (ui, act) => [
  h('h1', { class: 'title', tabindex: -1 }, 'Getting back to your party'),
  h('p', { class: 'lead' }, ui.form.code ? `Reconnecting to ${ui.form.code}.` : 'Reconnecting.'),
  button('Leave this party', act.leave, 'link', { 'data-k': 'leave' }),
];

/* ---------- shared party pieces ---------- */
const deckPicker = (v, act) => h('fieldset', { class: 'decks' }, h('legend', {}, 'Deck'),
  Object.entries(DECK_NAMES).map(([key, label]) => h('label', { class: `deck ${key}` },
    h('input', { type: 'radio', name: 'deck', value: key, checked: v.deck === key, 'data-k': `deck-${key}`, onchange: () => act.host_('deck', key) }), label)));

const ticket = (p, v, note, ...extra) => h('li', { class: `ticket ${p.id === v.me ? 'me' : ''} ${p.online ? '' : 'away'}` },
  h('span', { class: 'who' }, h('b', {}, p.name),
    !p.online ? h('small', {}, 'Phone disconnected') : note && h('small', {}, note)), extra);

const removeBtn = (p, act) => h('button', { type: 'button', class: 'remove', 'data-k': `rm-${p.id}`, 'aria-label': `Remove ${p.name} from the party`, onclick: () => act.remove(p) }, '×');
const waiting = (text) => h('p', { class: 'waiting' }, text);
const tierTag = (t) => h('span', { class: `tier ${t}` }, DECK_NAMES[t]);

/* ---------- party screens ---------- */
function lobby(v, act) {
  const here = v.players.filter((p) => p.online).length;
  const short = CONFIG.minPlayers - here;
  return [
    h('section', { class: 'admit' },
      h('p', {}, 'Access code'), h('h1', { class: 'code', tabindex: -1, 'aria-label': `Access code ${[...v.code].join(' ')}` }, v.code),
      button('Invite players', act.invite, 'small plain', { 'data-k': 'invite' })),
    h('h2', {}, `${s(here, 'player')} here`),
    h('ul', { class: 'tickets two' }, v.players.map((p) => ticket(p, v, p.host && 'Gamemaster', v.isHost && !p.host && removeBtn(p, act)))),
    v.isHost
      ? [deckPicker(v, act), h('div', { class: 'stack' },
        button('Go!', () => act.host_('go'), 'go', { disabled: short > 0, 'data-k': 'go' }),
        short > 0 && waiting('You need at least one more player.'))]
      : waiting(`${DECK_NAMES[v.deck]} deck. Waiting for ${v.hostName} to hit Go.`),
  ];
}

const ready = (v) => [
  h('h1', { class: 'title', tabindex: -1 }, 'Pencils ready'),
  h('div', { class: 'countdown', 'data-count': '' }, String(CONFIG.readySeconds)),
  h('p', { class: 'lead' }, `Round ${v.round}. No letters, numbers or symbols.`),
];

const tower = () => h('div', { class: 'tower', 'aria-hidden': 'true' },
  svg(BELL, 'bell'), h('div', { class: 'track' }, h('div', { class: 'puck', 'data-puck': '' }, h('span', { 'data-secs': '' }))));

const sittingOut = (v, title) => [
  h('h1', { class: 'title', tabindex: -1 }, title),
  h('p', { class: 'lead' }, "You arrived mid-round. You'll get a card next time, and you can help guess in a moment."),
];

function draw(v, act) {
  return [
    h('div', { class: 'booth' }, tower(),
      v.card
        ? h('section', { class: `paper card ${v.card.tier}` },
          h('header', {}, h('h1', { tabindex: -1 }, v.card.category), tierTag(v.card.tier)),
          h('ul', { class: 'items' }, v.card.items.map((i) => h('li', {}, i))),
          h('p', { class: 'rule' }, 'No letters, numbers or symbols'))
        : h('section', { class: 'paper card' }, sittingOut(v, 'Round in progress'))),
    v.isHost && button("Everyone's finished", () => act.host_('stop'), 'link', { 'data-k': 'stop' }),
  ];
}

const stop = (v, act) => [
  svg(BELL, 'bell ringing'),
  h('h1', { class: 'title huge', tabindex: -1 }, 'Pencils down!'),
  v.card && h('p', { class: 'lead' }, 'Your category was ', h('b', {}, v.card.category), '. Keep your list secret.'),
  v.isHost
    ? button('Start guessing', () => act.host_('guess'), 'big', { 'data-k': 'guess' })
    : waiting(`${v.hostName} will start the guessing.`),
];

function guess(v, act) {
  const { spot } = v, mine = spot.id === v.me;
  const count = spot.ticks.length;
  const head = h('header', {}, h('h1', { tabindex: -1 }, spot.category), tierTag(spot.tier));
  return [
    h('p', { class: 'turn' }, mine ? 'Your turn. Hold up your paper!' : `What did ${spot.name} draw?`),
    h('section', { class: `paper card ${spot.tier}` }, head,
      spot.answers
        ? [h('p', { class: 'hint' }, mine ? 'Tap each one when somebody guesses it.' : `${spot.name}'s phone dropped out, so you have the answers. Tap each one that gets guessed.`),
          h('ul', { class: 'items picks' }, spot.answers.map((text, i) => {
            const on = spot.ticks.includes(i);
            return h('li', {}, h('button', { type: 'button', 'aria-pressed': String(on), 'data-k': `t${i}`, onclick: () => act.tick(i, !on) }, text));
          }))]
        : h('ul', { class: 'items blanks', 'aria-live': 'polite' }, Array.from({ length: 10 }, (_, i) =>
          h('li', { class: spot.guessed[i] ? 'got' : '', 'aria-hidden': spot.guessed[i] ? null : 'true' }, spot.guessed[i] ?? '')))),
    h('p', { class: 'tally' }, h('b', {}, String(count)), ' of 10 guessed'),
    v.isHost
      ? h('div', { class: 'row dock' },
        spot.turn > 0 && button('Back', () => act.host_('prev'), 'plain', { 'data-k': 'prev' }),
        button(spot.next ? `Next: ${spot.next}` : 'See the scores', () => act.host_('next'), 'grow', { 'data-k': 'next' }))
      : waiting(spot.next ? `${spot.next} is up next.` : 'Last one this round.'),
  ];
}

const plusMinus = (p, act) => h('span', { class: 'pm' },
  h('button', { type: 'button', 'data-k': `m-${p.id}`, 'aria-label': `Take a point from ${p.name}`, disabled: p.total <= 0, onclick: () => act.host_('adjust', p.id, -1) }, '−'),
  h('b', { class: 'pts' }, String(p.total)),
  h('button', { type: 'button', 'data-k': `p-${p.id}`, 'aria-label': `Give ${p.name} a point`, onclick: () => act.host_('adjust', p.id, 1) }, '+'));

const roundNote = (p) => `${p.gained < 0 ? '−' : '+'}${Math.abs(p.gained)} this round`;
const ranked = (v) => [...v.players].sort((a, b) => b.total - a.total);

function score(v, act) {
  const me = v.players.find((p) => p.id === v.me);
  const enough = v.players.filter((p) => p.online).length >= CONFIG.minPlayers;
  return [
    h('h1', { class: 'title', tabindex: -1 }, `Round ${v.round} scores`),
    v.isHost
      ? h('p', { class: 'lead' }, 'Guessed drawings are already counted. Use − and + to correct anyone.')
      : h('p', { class: 'mine' }, h('b', {}, String(me.total)), me.total === 1 ? ' point' : ' points'),
    // The gamemaster's list keeps its order so rows never move under a thumb.
    h('ul', { class: 'tickets' }, (v.isHost ? v.players : ranked(v)).map((p) => ticket(p, v,
      roundNote(p),
      v.isHost ? plusMinus(p, act) : h('b', { class: 'pts' }, String(p.total)),
      v.isHost && !p.host && !p.online && removeBtn(p, act)))),
    v.isHost
      ? [deckPicker(v, act), h('div', { class: 'stack' },
        button('Next round', () => act.host_('go'), 'big', { 'data-k': 'go', disabled: !enough }),
        !enough && waiting('You need at least one more player.'),
        h('div', { class: 'row' },
          button('Back to guessing', () => act.host_('prev'), 'plain grow', { 'data-k': 'prev' }),
          button('Finish the game', () => act.host_('finish'), 'plain grow', { 'data-k': 'finish' })))]
      : waiting(`${v.hostName} is checking the points.`),
  ];
}

function final(v, act) {
  const list = ranked(v), top = list[0].total;
  const winners = list.filter((p) => p.total === top).map((p) => p.name);
  const headline = winners.length === list.length ? "It's a tie all round!" : winners.length > 1 ? `${names(winners)} tie!` : `${winners[0]} wins!`;
  return [
    h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 22 }, (_, i) =>
      h('i', { style: `--x:${(i * 37) % 100}%;--d:${(i * 53) % 90 / 100}s;--r:${(i * 71) % 360}deg` }))),
    h('div', { class: 'sign prize' }, h('h1', { tabindex: -1 }, headline)),
    h('ol', { class: 'tickets' }, list.map((p) => {
      const place = list.findIndex((q) => q.total === p.total) + 1;
      return h('li', { class: `ticket ${p.id === v.me ? 'me' : ''}` }, h('span', { class: 'place', 'aria-label': `Place ${place}` }, String(place)),
        h('span', { class: 'who' }, h('b', {}, p.name)), h('b', { class: 'pts' }, String(p.total)));
    })),
    v.isHost
      ? h('div', { class: 'stack' },
        button('Play again', () => act.host_('again'), 'big', { 'data-k': 'again' }),
        button('Back to scores', () => act.host_('unfinish'), 'plain', { 'data-k': 'unfinish' }))
      : waiting(`${v.hostName} can start another game.`),
  ];
}

const PARTY = { lobby, ready, draw, stop, guess, score, final };
const OUTSIDE = { home, start, join: joinScreen, reopening };

export function screenOf(ui) { return ui.view ? ui.view.phase : ui.screen; }

export function renderScreen(ui, act) {
  const name = screenOf(ui);
  const kids = ui.view ? PARTY[name](ui.view, act) : OUTSIDE[name](ui, act);
  return h('div', { class: `screen s-${name}` }, kids);
}

export function renderBar(v, muted, act) {
  const me = v.players.find((p) => p.id === v.me);
  return [
    h('span', { class: 'chip' }, v.code),
    h('span', { class: 'mypts' }, h('b', {}, me.name), ` ${s(me.total, 'point')}`),
    h('button', { type: 'button', class: 'icon', 'data-k': 'mute', 'aria-label': muted ? 'Turn sound on' : 'Turn sound off', onclick: act.mute }, svg(muted ? SOUND_OFF : SOUND_ON)),
    h('button', { type: 'button', class: 'exit', 'data-k': 'exit', onclick: act.leaveAsk }, 'Leave'),
  ];
}

/** Keeps focus on the same control when a screen is redrawn. */
export function swap(root, nodes) {
  const key = root.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  root.replaceChildren(...[nodes].flat(9));
  if (key) root.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

/** A small yes/no question. Resolves true if they went ahead. */
export function ask(question, detail, yes) {
  const box = document.getElementById('ask');
  return new Promise((done) => {
    const finish = (answer) => { box.onclose = null; if (box.open) box.close(); done(answer); };
    box.replaceChildren(h('h2', {}, question), h('p', {}, detail),
      h('div', { class: 'row' }, button('Cancel', () => finish(false), 'plain grow', { autofocus: true }), button(yes, () => finish(true), 'grow')));
    box.onclose = () => finish(false);
    box.showModal();
  });
}
