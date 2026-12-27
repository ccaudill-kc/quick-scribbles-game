// Fairground sounds, made on the spot so there are no audio files to load.
let ctx, muted = false;
try { muted = localStorage.getItem('qs-muted') === '1'; } catch { /* private mode */ }

// Phones only allow sound after a tap, so wake the audio on every first touch.
addEventListener('pointerdown', () => {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  ctx ??= new AC();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}, { passive: true });

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('qs-muted', m ? '1' : '0'); } catch { /* private mode */ }
}

function tone(freq, { at = 0, length = 0.15, type = 'triangle', volume = 0.2 } = {}) {
  if (muted || ctx?.state !== 'running') return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + length + 0.05);
}

export const sounds = {
  count: () => tone(520, { length: 0.18, volume: 0.25 }),
  go: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.08, length: 0.22, type: 'square', volume: 0.07 })),
  tick: () => tone(1100, { length: 0.05, volume: 0.14 }),
  bell: () => {
    for (const at of [0, 0.28, 0.56])
      for (const [f, v] of [[1245, 0.22], [2490, 0.1], [3350, 0.07]]) tone(f, { at, length: 1.3, type: 'sine', volume: v });
  },
  point: () => { tone(784, { length: 0.1 }); tone(1175, { at: 0.07, length: 0.16 }); },
  win: () => [523, 523, 523, 698, 880, 784, 698, 880, 1047].forEach((f, i) =>
    tone(f, { at: [0, .12, .24, .36, .54, .72, .84, .96, 1.14][i], length: 0.28, type: 'square', volume: 0.07 })),
};
export const buzz = (pattern) => {
  // Browsers refuse to vibrate until the page has been tapped once.
  if (!muted && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern);
};
