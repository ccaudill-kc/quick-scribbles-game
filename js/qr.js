// The code phones scan to join. Only loaded on the gamemaster's laptop.
import qrcode from '../vendor/qrcode.mjs';

export function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text); qr.make();
  const n = qr.getModuleCount(), edge = 4; // scanners need a clear border
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + edge} ${y + edge}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + edge * 2} ${n + edge * 2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
