// The game's two sounds: "3, 2, 1, GO!" before a round, and ten seconds of ticking
// that ends in a big hit at zero. Each is one recording that builds up to its big
// moment, so whatever the clock says, we know where to be in it.
// Only the gamemaster's device plays them, so a room full of phones doesn't echo.
let ctx, on = false;
const all = [];

// Phones only allow sound after a tap. Opening the party takes one, so the sounds are
// always ready by the time a round starts.
function wake() {
  if (!on) return;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    // Everyone is looking at their paper, so play even if an iPhone is on silent.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones */ }
    ctx = new AC();
    for (const sound of all) sound.load();
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
/** Turned on by the gamemaster's device, and off when the party is over. */
export function useSound(yes) {
  on = yes;
  for (const sound of all) sound.quiet();
  wake();
}
addEventListener('click', wake);
document.addEventListener('visibilitychange', () => { if (ctx && !document.hidden) wake(); });

/** `moment` is how many seconds into the recording the big moment comes. */
function recording(url, moment) {
  let tune, playing = null, startedAt = 0, over = true;

  const hush = () => { if (playing) playing.stop(); playing = null; };
  const place = () => (playing ? ctx.currentTime - startedAt : -1);
  const playFrom = (seconds) => {
    hush();
    if (!tune || ctx.state !== 'running') return;
    playing = ctx.createBufferSource();
    playing.buffer = tune;
    playing.connect(ctx.destination);
    playing.start(0, seconds);
    startedAt = ctx.currentTime - seconds;
  };

  const sound = {
    load() { fetch(url).then((r) => r.arrayBuffer()).then((data) => ctx.decodeAudioData(data, (b) => { tune = b; }, () => {})).catch(() => {}); },
    /** Get ready for a new round. */
    arm() { hush(); over = !on; },
    /** Keep in step with a clock that has this long to go until the big moment. */
    follow(msLeft) {
      if (over || msLeft > moment * 1000) return;
      const want = moment - Math.max(0, msLeft) / 1000;
      // Start, or catch up if this device's clock or sound was interrupted.
      if (Math.abs(place() - want) > 0.25) playFrom(want);
      if (msLeft <= 0) over = true;
    },
    /** The big moment is now. If it came early, skip straight to it. */
    finish() {
      if (over) return;
      over = true;
      if (place() < moment - 0.25) playFrom(moment);
    },
    quiet() { hush(); over = true; },
  };
  all.push(sound);
  return sound;
}

export const countIn = recording('sounds/count-in.mp3', 3);
export const lastTen = recording('sounds/pencils-down.mp3', 10);
