/** The paper and paint the interface is made of, painted once when the game starts and handed to the stylesheet as pictures. */
import { clamp, hash, lerp, rgb, smooth } from '../paint/math.js';
const noise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.28 + noise(x * 4.3, y * 4.3, s + 2) * 0.17;
function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = f(x, y); d.data.set([p[0] * 255, p[1] * 255, p[2] * 255, p[3] * 255], (y * w + x) * 4); } g.putImageData(d, 0, 0); return c; }
/** A sheet with a deckled edge; `wash` a color pooled along it. */
export function sheet(fill = '#f7efdd', wash = '#b9a27c', seed = 1, { deckle = 7, pool = 0.55, blotch = 0.08, size = 192, round = 10 } = {}) {
  const F = rgb(fill), W = rgb(wash); return paint(size, size, (x, y) => { const ex = Math.max(round + 4 - x, x - (size - round - 5), 0), ey = Math.max(round + 4 - y, y - (size - round - 5), 0), d = Math.min(x, y, size - 1 - x, size - 1 - y), corner = ex && ey ? round + 4 - Math.hypot(ex, ey) : d, e = Math.min(d, corner) - deckle * fbm(x * 0.09, y * 0.09, seed) - 1.5, a = clamp(e * 0.9 + 0.5), p = pool * Math.exp(-Math.max(0, e) / 5) + 0.22 * pool * Math.exp(-Math.max(0, e) / 22), b = (fbm(x * 0.022, y * 0.022, seed + 5) - 0.5) * blotch + (hash(x, y, seed) - 0.5) * 0.022, k = 1 - smooth(clamp((d - 6) / (size * 0.145 - 7))); return [0, 1, 2].map((i) => clamp(lerp(F[i], W[i], clamp(p * k)) + b * k)).concat(a); });
}
/** One pull of a loaded brush, left to right, dry at the end. */
export function stroke(color, seed = 1, { w = 320, h = 64, dry = 1, deep = 1 } = {}) {
  const C = rgb(color); return paint(w, h, (x, y) => { const t = x / w, s = (y / h - 0.5) * 2, edge = 0.80 - 0.22 * fbm(x * 0.028, seed, seed) - 0.10 * noise(x * 0.12, y * 0.05, seed), b = fbm(x * 0.010, y * 0.34, seed + 3), ends = smooth(clamp((t - 0.012 * fbm(y * 0.3, 1, seed)) / 0.03)) * (1 - smooth(clamp((t - 0.86 - 0.10 * b) / 0.05))); const gap = dry * clamp((t - 0.45) / 0.55) ** 1.6; let a = clamp((edge - Math.abs(s)) * 9) * ends * (b > gap * 0.72 ? 1 : 0.08); const p = 0.80 + 0.30 * Math.exp(-Math.max(0, edge - Math.abs(s)) * 14) + 0.28 * (fbm(x * 0.03, y * 0.06, seed + 9) - 0.5); return C.map((v) => clamp(1 - (1 - v) * p * deep)).concat(a * 0.95); });
}
/** A blot, for marks and frames of portraits. */
export function blot(color, seed = 1, size = 128, rough = 0.16) { const C = rgb(color); return paint(size, size, (x, y) => { const u = (x / size - 0.5) * 2, v = (y / size - 0.5) * 2, r = Math.hypot(u, v), an = Math.atan2(v, u), e = 0.90 - rough * 1.4 * fbm(Math.cos(an) * 1.7 + 9, Math.sin(an) * 1.7 + 9, seed), a = clamp((e - r) * 22), p = 0.72 + 0.55 * Math.exp(-Math.max(0, e - r) * 13) + 0.4 * (fbm(u * 2 + 7, v * 2 + 7, seed + 3) - 0.5); return C.map((q) => clamp(1 - (1 - q) * p)).concat(a); }); }
const url = (c) => `url(${c.toDataURL('image/png')})`;
/** Everything the stylesheet asks for, as custom properties. */
export function dress() {
  const s = document.documentElement.style, set = (k, c) => s.setProperty(`--${k}`, url(c));
  set('sheet', sheet()); set('sheet-dark', sheet('#2f3148', '#15162a', 4, { pool: 0.7 })); set('slip', sheet('#fbf5e8', '#c9b48c', 7, { deckle: 5, size: 128, round: 6, pool: 0.45 })); set('note', sheet('#f6e7b8', '#c8963c', 9, { deckle: 4, size: 128, round: 5, pool: 0.4 }));
  for (const [k, c, n] of [['pick', '#a9c6df', 2], ['hp', '#c9483a', 5], ['mp', '#3a74b8', 6], ['xp', '#d9a53a', 8], ['soak', '#5a8fb8', 3], ['merge', '#7a4a9a', 11], ['title', '#3f6da3', 12], ['groove', '#d8cab0', 14], ['good', '#5f9a6a', 15], ['ink', '#3a3f58', 16]]) set(`stroke-${k}`, stroke(c, n, { dry: k === 'pick' ? 0.75 : k === 'groove' ? 0.2 : 0.35 }));
  for (const [k, c, n] of [['paper', '#efe2c6', 3], ['dark', '#3a3f58', 5], ['bristle', '#4f80b8', 7], ['nix', '#8a6aa8', 8], ['patch', '#6aa584', 9], ['kernel', '#b84a3e', 10], ['foe', '#5a5058', 11], ['cad', '#cf3b2a', 21], ['cer', '#2c6fb3', 22], ['gam', '#e5a51d', 23], ['vir', '#3c8a5c', 24], ['pay', '#4a5368', 25], ['tit', '#e8dcb8', 26]]) set(`blot-${k}`, blot(c, n, 96));
}
