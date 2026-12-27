// The one sound in the game: ten seconds of ticking that ends in a big hit at zero.
// It is a single recording, so wherever the clock is, we know where to be in it.
const HIT = 10; // seconds into the recording where the band lands
const file = fetch('sounds/pencils-down.mp3').then((r) => r.arrayBuffer()).catch(() => null);
let ctx, tune, playing = null, startedAt = 0, over = true;

// Phones only allow sound after a tap. Joining a party takes one, so the sound is
// always ready by the time a round starts.
function wake() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    // Everyone is looking at their paper, so play even if an iPhone is on silent.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones */ }
    ctx = new AC();
    file.then((data) => data && ctx.decodeAudioData(data, (b) => { tune = b; }, () => {}));
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
addEventListener('click', wake);
document.addEventListener('visibilitychange', () => { if (ctx && !document.hidden) wake(); });

function playFrom(seconds) {
  hush();
  if (!tune || ctx.state !== 'running') return;
  playing = ctx.createBufferSource();
  playing.buffer = tune;
  playing.connect(ctx.destination);
  playing.start(0, seconds);
  startedAt = ctx.currentTime - seconds;
}
function hush() {
  if (playing) playing.stop();
  playing = null;
}
const place = () => (playing ? ctx.currentTime - startedAt : -1);

/** Get ready for a new round. */
export function newRound() { hush(); over = false; }

/** Follow the drawing clock. Silent until ten seconds are left. */
export function tick(msLeft) {
  if (over || msLeft > HIT * 1000) return;
  const want = HIT - msLeft / 1000;
  // Start, or catch up if this device's clock or sound was interrupted.
  if (Math.abs(place() - want) > 0.25) playFrom(want);
  if (msLeft === 0) over = true;
}

/** The round is over. If it ended early, skip the rest of the ticking. */
export function timeUp() {
  if (over) return;
  over = true;
  if (place() < HIT - 0.25) playFrom(HIT);
}

/** Leaving the party. */
export function quiet() { hush(); over = true; }
