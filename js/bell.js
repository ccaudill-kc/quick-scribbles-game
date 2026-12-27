// The one sound in the game: a warm bell for "pencils down".
let ctx, bell, rung = true;
const file = fetch('sounds/pencils-down.mp3').then((r) => r.arrayBuffer()).catch(() => null);

// Phones only allow sound after a tap. Joining a party takes one, so the bell is
// always ready by the time a round starts.
function wake() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    // Everyone is looking at their paper, so ring even if an iPhone is on silent.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones */ }
    ctx = new AC();
    file.then((data) => data && ctx.decodeAudioData(data, (b) => { bell = b; }, () => {}));
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
addEventListener('click', wake);
document.addEventListener('visibilitychange', () => { if (ctx && !document.hidden) wake(); });

/** Get ready for a new round. */
export function setBell() { rung = false; }

/** Ring once per round, whichever comes first: this phone's clock or the gamemaster. */
export function ringBell() {
  if (rung) return;
  rung = true;
  if (!bell || ctx.state !== 'running') return;
  const source = ctx.createBufferSource();
  source.buffer = bell;
  source.connect(ctx.destination);
  source.start();
}
