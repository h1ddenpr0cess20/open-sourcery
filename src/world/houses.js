/**
 * Houses, drawn up before they are built. A house is a few blocks; each wall of a block is laid out in bays, and a bay holds a door, a window
 * or nothing; and only then is the timber set, post and rail and brace, in what is left between. So no beam crosses a window: `plan` gives all
 * of it as plain numbers, and test/houses.test.js holds it to that. They face +z, and stand on a footing that reaches down a slope.
 */
import { clamp, lerp, rgb } from '../paint/math.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max, hypot } = Math;
/** How far the floor is above the ground. */
export const BASE = 0.32;
const mixed = (a, b, t) => { const p = rgb(a), q = rgb(b); return [0, 1, 2].map((i) => lerp(p[i], q[i], t)); };
const dark = (c, t = 0.3) => mixed(c, '#2e2632', t), pale = (c, t = 0.3) => mixed(c, '#fbf3e2', t);

// ———————————————————————————————————————————————— the drawing-up
/** What fills a bay: w window, W a wide one, d door, S a shop's window, a an arched window, A an arched door, o a round light, . nothing. Its width, height and sill. */
const FILL = { w: [0.84, 1.10, 0.92], W: [1.55, 1.15, 0.88], d: [1.02, 2.08, 0], S: [9, 1.42, 0.74], a: [0.84, 1.40, 0.80], A: [1.10, 2.25, 0], o: [0.62, 0.62, 1.35], t: [0.66, 1.45, 0.72] };
const isDoor = (o) => o.type === 'd' || o.type === 'A';
/** Lays out one floor's bays ('w d w', or with widths: 'w1.6 d1.5 .2.8') along a wall `W` wide. */
function bays(text, W, y, b) {
  const parts = text.trim().split(/\s+/).map((s) => [s[0], +s.slice(1) || 1]), all = parts.reduce((a, [, n]) => a + n, 0), out = []; let x = -W / 2;
  parts.forEach(([type, n], i) => {
    const wide = (n / all) * W, F = FILL[type]; if (F) {
      const w = min(F[0], wide - (type === 'S' ? 0.68 : 0.52)), shutters = b.shutters && (type === 'w' || type === 't') && wide > w * 2 + 0.75;
      out.push({ type, x: x + wide / 2, y: y + F[2], w, h: F[1], shutters, box: b.box && type === 'w' && !shutters && y < b.h + 1 ? b.box : null, lit: type === 'S' || (i * 7 + Math.round(y * 3) + (b.seed ?? 0)) % 3 !== 1 });
    } x += wide;
  });
  return out;
}
/** How far either side of its middle an opening keeps the timber off. */
export const claim = (o) => o.w / 2 + 0.13 + (o.shutters ? o.w / 2 + 0.06 : 0);
/** Whether a beam from a to b, `t` thick, touches an opening with its casing. */
export function crosses(o, [x0, y0, x1, y1, t]) { const W = claim(o) - 0.02, lo = o.y - (isDoor(o) ? 0.4 : 0.14), hi = o.y + o.h + 0.14; for (let i = 0; i <= 40; i++) { const u = i / 40, x = lerp(x0, x1, u), y = lerp(y0, y1, u); if (abs(x - o.x) < W + t / 2 - 0.005 && y > lo - t / 2 && y < hi + t / 2) return true; } return false; }
/** Sets the timber of a wall `W` wide round its openings: posts at the corners and either side of each opening, rails at the floors, braces in the blank panels. */
function framing(b, W, H, opens, gable) {
  const B = [], put = (...s) => { if (!opens.some((o) => crosses(o, s))) B.push(s); }, C = 0.2, S = 0.13, E = W / 2 - C / 2;
  for (const m of [-1, 1]) B.push([m * E, 0, m * E, H, C]);
  for (let k = 0; k < b.floors; k++) {
    const lo = k * b.h, hi = lo + b.h, here = opens.filter((o) => o.y >= lo - 0.01 && o.y < hi).sort((p, q) => p.x - q.x);
    if (k) B.push([-E, lo, E, lo, C]); else { let x = -E; for (const o of here.filter(isDoor)) { put(x, 0.10, o.x - claim(o) - 0.02, 0.10, C); x = o.x + claim(o) + 0.02; } put(x, 0.10, E, 0.10, C); }
    // The gaps between openings, and what goes in each.
    const edge = [[-E + C / 2, true]]; for (const o of here) edge.push([o.x - claim(o), false], [o.x + claim(o), false]); edge.push([E - C / 2, true]);
    const top = hi - (k === b.floors - 1 ? 0.2 : 0.1), bottom = lo + (k ? 0.1 : 0.2);
    for (let i = 0; i < edge.length; i += 2) {
      let [x0, wall0] = edge[i], [x1, wall1] = edge[i + 1]; const gap = x1 - x0; if (gap < S + 0.05) continue;
      if (gap < (wall0 || wall1 ? 0.62 : 1.0)) { if (!wall0 && !wall1) put((x0 + x1) / 2, bottom, (x0 + x1) / 2, top, S); continue; }
      if (!wall0) { put(x0 + S / 2, bottom, x0 + S / 2, top, S); x0 += S; } if (!wall1) { put(x1 - S / 2, bottom, x1 - S / 2, top, S); x1 -= S; }
      const w = x1 - x0, mid = (x0 + x1) / 2, y = lo + b.h * 0.52; if (w < 0.5) continue;
      if (w > 1.9) { put(mid, bottom, mid, top, S); for (const m of [-1, 1]) put(mid + m * (w / 2 - 0.05), top - 0.05 - w * 0.36, mid + m * 0.12, top - 0.06, 0.12); put(x0, y - 0.3, x1, y - 0.3, 0.12); } else { const m = mid < -0.05 || (abs(mid) <= 0.05 && i % 4) ? 1 : -1; put(mid - m * w * 0.44, bottom + 0.04, mid + m * w * 0.44, top - 0.04, 0.12); }
    }
    // (Saint Andrew's crosses under the upstairs windows, where there is no box of flowers.)
    if (k || b.crossed) for (const o of here) if (!isDoor(o) && !o.box && o.y - lo > 0.75) { const x = claim(o) - 0.10, y0 = lo + 0.12, y1 = o.y - 0.22; put(o.x - x, y0, o.x + x, y1, 0.09); put(o.x - x, y1, o.x + x, y0, 0.09); }
  }
  B.push([-E, H - 0.1, E, H - 0.1, C]);
  if (gable) {
    const up = gable.up, high = (x) => H + up * (1 - abs(x) / (W / 2)) - 0.12, attic = opens.find((o) => o.y >= H);
    if (attic) { const y = attic.y - 0.24, r = (W / 2) * (1 - (y - H) / up) - 0.12; if (y > H + 0.25 && r > claim(attic) + 0.2) B.push([-r, y, r, y, S]); for (const m of [-1, 1]) { const x = m * (claim(attic) + 0.1); if (high(x) > H + 0.4) put(x, H, x, high(x), S); } } else { put(0, H, 0, high(0), S); for (const m of [-1, 1]) { put(m * 0.1, H + 0.08, m * W * 0.21, high(W * 0.21) - 0.04, 0.12); } }
  }
  return B;
}
/** Everything about a block's four walls: `[{ turn, W, off, H, gable, opens, beams }]`. */
export function plan(b) {
  const H = b.h * b.floors, sides = [['front', 0, b.w, b.d / 2], ['right', PI / 2, b.d, b.w / 2], ['back', PI, b.w, b.d / 2], ['left', -PI / 2, b.d, b.w / 2]];
  return sides.map(([name, turn, W, off]) => {
    const R = b.roof, gable = R && (R.type ?? 'gable') === 'gable' && (R.ridge === 'z') === (name === 'front' || name === 'back') ? R : null, opens = [];
    [].concat(b[name] ?? '.').forEach((text, k) => opens.push(...bays(text, W, k * b.h, b)));
    // (A window under the gable, unless a chimney goes up the wall there.)
    if (gable && b.attic && name !== 'back' && !(b.stack?.side === name && abs(b.stack.x ?? 0) < (b.stack.w ?? 1) / 2 + 0.75)) { const big = b.attic === 'e', h = big ? 1.02 : b.attic === 'o' ? 0.56 : 0.78, w = big ? 1.02 : b.attic === 'o' ? 0.56 : 0.70, y = H + (b.atticAt ?? max(0.28, gable.up * 0.22)); if ((W / 2) * (1 - (y + h - H) / gable.up) > w * 0.35) if (!big || name === 'front') opens.push({ type: big ? 'e' : b.attic === 'o' ? 'o' : 'v', x: 0, y, w, h, lit: true }); }
    if (b.stack?.side === name) opens.push({ type: 'k', x: b.stack.x ?? 0, y: 0, w: b.stack.w ?? 1.0, h: H + 9 });
    return { name, turn, W, off, H, gable, opens, beams: b.timber && !(name === 'back' && b.plainBack) ? framing(b, W, H, opens, gable) : [] };
  });
}

// ———————————————————————————————————————————————— windows and doors
/** A window, its sill at the origin: a casing that stands out from the wall, and the glass set back in it. */
function pane(q, o, c) {
  const { w, h } = o, arch = o.type === 'a' || o.type === 'o', glass = o.lit ? '#f3c862' : '#44566f', round = o.type === 'o', r = w / 2, Y = round ? r : h - r;
  const edge = (R, z, k = 14) => (round ? Array.from({ length: k * 2 }, (_, i) => { const a = (i / (k * 2)) * TAU; return [sin(-a) * R, r + cos(a) * R, z]; }) : [[-R, r - R < 0 ? r - R : 0, z], [R, r - R < 0 ? r - R : 0, z], ...Array.from({ length: k + 1 }, (_, i) => { const a = (i / k) * PI; return [cos(a) * R, Y + sin(a) * R, z]; })]);
  q.color(glass, 0.04).kind('cloth'); if (arch) q.face(edge(r, 0.035)); else q.face([[-w / 2, 0, 0.035], [w / 2, 0, 0.035], [w / 2, h, 0.035], [-w / 2, h, 0.035]]);
  // A lit room has curtains in it; a dark one has the sky.
  if (o.type === 'S') { q.color('#8a5a34'); for (const y of [0.42, 0.80]) q.stroke([-w * 0.47, h * y, 0.040], [w * 0.47, h * y, 0.040], 0.045); for (let i = 0; i < 14; i++) { const y = i % 2 ? 0.42 : 0.80, x = -w * 0.44 + (i / 13) * w * 0.88; q.color(['#b9483c', '#3f6da3', '#5f8f54', '#a8702a', '#80589a'][i % 5]).stroke([x, h * y + 0.03, 0.041], [x, h * y + 0.13 + 0.05 * (i % 3), 0.041], 0.10); } } else if (o.lit) { q.color('#fbe6ac'); for (const m of [-1, 1]) q.stroke([m * w * 0.40, h * 0.1, 0.040], [m * w * 0.30, h * 0.88, 0.040], w * 0.17, [0, 0, 1], m * 0.05); } else q.color('#8fa6bd').stroke([-w * 0.30, h * 0.30, 0.040], [w * 0.10, h * 0.86, 0.040], w * 0.16);
  q.color(c.trim, 0.05).kind('wood'); const bar = (x, y, a, b, z = 0.055, d = 0.05) => q.at([x, y, z], null, (s) => s.box(a, b, d, { foot: false, wob: 0.03 }));
  if (arch) { const path = edge(r + 0.045, 0.06); q.tube([...path.slice(round ? 0 : 1), path[0], ...(round ? [] : [path[1]])], 0.062, { sides: 5, cap: false }); bar(0, h / 2, 0.045, h); if (round) bar(0, h / 2, w, 0.045); else { bar(0, h * 0.34, w, 0.045); bar(0, Y, w, 0.045); } } else {
    for (const m of [-1, 1]) bar(m * (w / 2 + 0.05), h / 2, 0.11, h + 0.02, 0.055, 0.13); bar(0, h + 0.06, w + 0.26, 0.13, 0.065, 0.16);
    const n = w > 1.2 ? Math.round(w / 0.45) : 2; for (let i = 1; i < n; i++) bar(-w / 2 + (i / n) * w, h / 2, 0.045, h); bar(0, h * 0.62, w, 0.045); if (o.type === 't') bar(0, h * 0.31, w, 0.04); }
  if (!round) bar(0, -0.045, w + 0.30, 0.09, 0.10, 0.24);
  if (o.shutters) for (const m of [-1, 1]) q.at([m * (w / 2 + 0.115), 0.01, 0.055], [0, m * -0.16, 0], (s) => { s.color(c.shutter ?? '#5a7a8a', 0.06).kind('wood').at([m * w / 4, 0, 0], null, (t) => t.box(w / 2 - 0.02, h - 0.02, 0.05, { wob: 0.02 })); s.color(dark(c.shutter ?? '#5a7a8a', 0.35)); for (const y of [0.2, 0.5, 0.8]) s.stroke([m * 0.05, h * y, 0.031], [m * (w / 2 - 0.05), h * y, 0.031], 0.035); });
  if (o.box) {
    q.color('#7a5438', 0.06).kind('wood').at([0, -0.30, 0.20], null, (s) => s.box(w + 0.16, 0.20, 0.24, { wob: 0.02 })); for (const m of [-1, 1]) q.at([m * w * 0.36, -0.36, 0.12], [0.5, 0, 0], (s) => s.box(0.05, 0.05, 0.26, { foot: false }));
    const n = Math.round(w / 0.115); for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w, y = -0.09 + 0.045 * ((i * 5) % 3); q.color(i % 2 ? '#5d8a45' : '#477540', 0.1).kind('cloth').at([x, y - 0.03, 0.20 + 0.03 * (i % 3 - 1)], null, (s) => s.ball(0.085, 0.075, 0.095, { fine: 5, lumpy: 0.2 })); if (i % 3 !== 2) q.color(i % 6 === 1 ? '#f6eddc' : o.box, 0.08).at([x + 0.02, y + 0.035, 0.26 - 0.05 * (i % 2)], null, (s) => s.ball(0.05, 0.046, 0.05, { fine: 5 })); }
  }
}
/** A door, its foot at the origin: boards, straps, a frame round it. */
function leafed(q, o, c) {
  const { w, h } = o, arch = o.type === 'A', r = w / 2, Y = h - r, D = c.door ?? '#7a4a30'; q.color(D, 0.06).kind('wood');
  if (arch) q.face([[-r, 0, 0.05], [r, 0, 0.05], ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI; return [cos(a) * r, Y + sin(a) * r, 0.05]; })]); else q.at([0, 0, 0], null, (s) => s.box(w, h, 0.10, { wob: 0.01 }));
  q.color(dark(D, 0.45)); for (let i = -2; i <= 2; i++) if (i) { const x = (i - 0.5 * Math.sign(i)) * w * 0.25, t = arch ? Y + sin(Math.acos(clamp(x / r, -1, 1))) * r - 0.06 : h - 0.06; q.stroke([x, 0.06, 0.055], [x, t, 0.055], 0.028); }
  q.color('#4b4a50').kind('metal'); for (const y of [0.42, min(h - 0.4, 1.62)]) q.at([-w * 0.14, y, 0.06], null, (s) => s.box(w * 0.70, 0.075, 0.03, { foot: false, wob: 0.03 })); q.color('#d9a93e').at([w * 0.36, h * 0.47, 0.085], null, (s) => s.ball(0.045, 0.045, 0.045, { fine: 7 }));
  if (o.type === 'd' && !c.plain) { q.color('#f3c862').kind('cloth').at([0, h * 0.72, 0.052], null, (s) => s.box(w * 0.34, h * 0.13, 0.02, { foot: false })); q.color(D).kind('wood').at([0, h * 0.72, 0.066], null, (s) => s.box(0.035, h * 0.13, 0.02, { foot: false })); }
  q.color(c.frame ?? c.trim, 0.05).kind(c.frameKind ?? 'wood');
  if (arch) q.tube([[-r - 0.07, 0, 0.05], [-r - 0.07, Y, 0.05], ...Array.from({ length: 13 }, (_, i) => { const a = PI - (i / 12) * PI; return [cos(a) * (r + 0.07), Y + sin(a) * (r + 0.07), 0.05]; }), [r + 0.07, 0, 0.05]], 0.095, { sides: 6 }); else { for (const m of [-1, 1]) q.at([m * (w / 2 + 0.07), 0, 0.05], null, (s) => s.box(0.16, h + 0.02, 0.17, { wob: 0.02 })); q.at([0, h, 0.06], null, (s) => s.box(w + 0.40, 0.17, 0.21, { wob: 0.02 })); }
  q.color(c.stone ?? '#a79e94', 0.05).kind('stone'); if (!c.stepless) { q.at([0, -1.2, 0.34], null, (s) => s.box(w + 0.55, 1.2, 0.62, { wob: 0.012 })); q.at([0, -1.36, 0.82], null, (s) => s.box(w + 0.95, 1.2, 0.52, { wob: 0.012 })); } else q.at([0, -0.10, 0.06], null, (s) => s.box(w + 0.2, 0.10, 0.22));
}
/** The same two for other buildings: a window with its middle at (x, y, z), and a door with its foot there. */
export const windowAt = (f, x, y, z, w = 0.62, h = 0.8, { lit = false, trim = '#6a4a34', box = null, turn = 0, type = 'w', shutters = false } = {}) => f.at([x, y - h / 2, z], [0, turn, 0], (q) => pane(q, { type, w, h, lit, box, shutters }, { trim }));
export const doorAt = (f, x, z, color = '#7a4a30', { w = 0.95, h = 1.9, y = 0, type = 'd', trim = '#5c4030' } = {}) => f.at([x, y, z], null, (q) => leafed(q, { type, w, h }, { trim, door: color, stepless: true }));

// ———————————————————————————————————————————————— roofs
/** The underside of a pitched roof: how high it is `x` along the ridge and `a` out from it. It meets the wall's head exactly, and past it kicks out over the eaves. */
const pitched = (R) => { const e = R.D / 2, p = R.up / e, X = R.L / 2 + 0.5, sag = (R.sag ?? 0.035) * R.up; return (x, a) => R.y + (a <= e ? R.up * (1 - a / e) - (R.belly ?? 0.05) * sin(PI * clamp(a / e)) : -(a - e) * p * 0.62) - sag * (1 - (x / X) ** 2) * clamp(1 - a / e); };
/**
 * A pitched roof with its ridge along x: L long and D deep over walls that end at `y`, rising `up`; a slab with a top, an underside and edges.
 * Laid in courses of tile, or of thatch. `over` is how far it comes out past the eaves, `verge` past either gable.
 */
export function gable(f, R) {
  const { L, D, up, color, thatch = false, over = 0.5, verge = [0.38, 0.38], trim = null, snow = false, kind = null, plain = false } = R, T = R.T ?? (thatch ? 0.32 : 0.12), A = D / 2 + over, x0 = -L / 2 - verge[0], x1 = L / 2 + verge[1], under = pitched(R), K = kind ?? (thatch ? 'hair' : 'rough'), nx = max(2, Math.round((x1 - x0) / 0.9));
  // (Thatch is cut round at its edges.)
  const top = (x, a) => under(x, a) + T - (thatch ? 0.20 * clamp((a - A + 0.34) / 0.34) ** 2 + 0.10 * clamp((abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + 0.3) / 0.3) ** 2 : 0), X = (u) => lerp(x0, x1, u);
  f.color(color, 0.05).kind(K); const n = thatch || plain ? 1 : max(4, Math.round(hypot(A, up) / 0.40));
  for (const m of [1, -1]) {
    const S = (u) => (m > 0 ? u : 1 - u);
    for (let i = 0; i < n; i++) { const a0 = A * (1 - i / n), a1 = A * (1 - (i + 1) / n), lift = n > 1 ? 0.045 : 0; f.color(n > 1 && i % 2 ? dark(color, 0.05) : color, 0.06).sheet((u, v) => { const a = lerp(a0, a1, v), x = X(S(u)); return [x, top(x, a) + lift * (1 - v), m * a]; }, nx, thatch ? 10 : n > 1 ? 1 : 6); if (lift) f.color(dark(color, 0.22)).sheet((u, v) => { const x = X(S(u)); return [x, top(x, a0) + lift * v, m * a0]; }, nx, 1); }
    // Here and there a tile of another firing.
    if (n > 1) for (let i = 0; i < L * 3.2; i++) { const r = (f.rand() * n) | 0, w = 0.16 + f.rand() * 0.3, x = lerp(x0 + 0.1, x1 - 0.1 - w, f.rand()), a0 = A * (1 - r / n), a1 = A * (1 - (r + 0.94) / n), y = (q, v) => top(q, lerp(a0, a1, v)) + 0.045 * (1 - v * 0.94) + 0.007; f.color(f.rand() < 0.5 ? dark(color, 0.10 + f.rand() * 0.14) : pale(color, 0.08 + f.rand() * 0.14)); const p = [[x, y(x, 0), m * a0], [x + w, y(x + w, 0), m * a0], [x + w, y(x + w, 1), m * a1], [x, y(x, 1), m * a1]]; f.face(m > 0 ? p : p.reverse()); }
    f.color(dark(color, 0.34)).sheet((u, v) => { const a = lerp(0, A, v), x = X(S(u)); return [x, under(x, a), m * a]; }, nx, 4);
    f.color(thatch ? pale(color, 0.12) : dark(color, 0.2)).sheet((u, v) => { const x = X(S(u)); return [x, lerp(under(x, A), top(x, A), v), m * A]; }, nx, thatch ? 2 : 1);
    if (thatch) { f.color(dark(color, 0.3)); for (let i = 0; i < (x1 - x0) * 5; i++) { const x = lerp(x0 + 0.06, x1 - 0.06, (i + f.rand()) / ((x1 - x0) * 5)); f.stroke([x, top(x, A - 0.05) + 0.004, m * (A - 0.03)], [x + (f.rand() - 0.5) * 0.06, under(x, A) - 0.03 - f.rand() * 0.05, m * (A + 0.012)], 0.045, [0, 0.3, m]); } for (let i = 0; i < L * 4; i++) { const x = lerp(x0 + 0.2, x1 - 0.2, f.rand()), a = f.rand() * A * 0.8, l = 0.3 + f.rand() * 0.4; f.color(f.rand() < 0.5 ? dark(color, 0.22) : pale(color, 0.2)).stroke([x, top(x, a) + 0.012, m * a], [x, top(x, a + l) + 0.012, m * (a + l)], 0.04, [0, D, m * up]); } }
    if (snow) { const e = (x) => A * (0.80 + 0.10 * sin(x * 2.3 + m) + 0.06 * sin(x * 5.1)); f.color('#f3f6fa', 0.02).kind('cloth').sheet((u, v) => { const x = lerp(x0 + 0.02, x1 - 0.02, S(u)), a = e(x) * (1 - v); return [x, top(x, a) + 0.05 + 0.10 * min(1, v * 6), m * a]; }, nx * 2, 6).sheet((u, v) => { const x = lerp(x0 + 0.02, x1 - 0.02, S(u)), a = e(x); return [x, top(x, a) - 0.03 + v * 0.08, m * (a + 0.012)]; }, nx * 2, 1); for (const s of [0, 1]) f.sheet((u, v) => { const x = s ? x1 - 0.02 : x0 + 0.02, a = e(x) * (1 - u); return [x, lerp(top(x, a) - 0.02, top(x, a) + 0.05 + 0.10 * min(1, u * 6), v), m * a]; }, 6, 1); f.kind(K); }
  }
  // The gable ends: the slab's own thickness, and a board over it.
  for (const [x, s] of [[x0, -1], [x1, 1]]) for (const m of [1, -1]) { f.color(dark(color, 0.16)).kind(K).sheet((u, v) => { const a = A * u; return [x, lerp(under(x, a), top(x, a) + (thatch || plain ? 0 : 0.04), v), m * a]; }, 8, 1); if (trim && verge[s > 0 ? 1 : 0] > 0.05) { const Z = 0.2; f.color(trim, 0.05).kind('wood'); for (const o of [0.035, -0.03]) f.sheet((u, v) => { const a = A * u; return [x + s * o, under(x, a) + (thatch ? 0.02 : T * 0.8) - v * Z, m * a]; }, 8, 1); for (const v of [0, 1]) f.sheet((u, w) => { const a = A * u; return [x + s * lerp(-0.03, 0.035, w), under(x, a) + (thatch ? 0.02 : T * 0.8) - v * Z, m * a]; }, 8, 1); f.face([[x + s * 0.035, under(x, A) + (thatch ? 0.02 : T * 0.8), m * A], [x - s * 0.03, under(x, A) + (thatch ? 0.02 : T * 0.8), m * A], [x - s * 0.03, under(x, A) + (thatch ? 0.02 : T * 0.8) - Z, m * A], [x + s * 0.035, under(x, A) + (thatch ? 0.02 : T * 0.8) - Z, m * A]]); } }
  // The ridge.
  if (snow) return; if (thatch) { const r = (x) => 0.52 + 0.09 * abs(sin(x * 3.4)); f.color(dark(color, 0.2), 0.05).kind(K); for (const m of [1, -1]) f.sheet((u, v) => { const x = lerp(x0 + 0.03, x1 - 0.03, m > 0 ? u : 1 - u), a = r(x) * (1 - v); return [x, top(x, a) + 0.075 - 0.02 * v, m * a]; }, nx * 5, 3).sheet((u, v) => { const x = lerp(x0 + 0.03, x1 - 0.03, m > 0 ? u : 1 - u), a = r(x); return [x, top(x, a) - 0.02 + v * 0.095, m * (a + 0.004)]; }, nx * 5, 1); for (const m of [1, -1]) f.color(dark(color, 0.45)).tube(Array.from({ length: nx * 2 + 1 }, (_, i) => { const x = lerp(x0 + 0.03, x1 - 0.03, i / (nx * 2)); return [x, top(x, 0.3) + 0.085, m * 0.3]; }), 0.018, { sides: 4 }); } else f.color(dark(color, 0.14)).kind(K).tube(Array.from({ length: nx + 1 }, (_, i) => { const x = lerp(x0 - 0.02, x1 + 0.02, i / nx); return [x, top(x, 0) + 0.02, 0]; }), 0.105, { sides: 7 });
}
/** A roof that slopes in from all four sides, by a profile of `[in, up]` from the eaves; what is left at the top is flat, or a ridge. */
function hipped(f, R) {
  const { w, d, y, color, over = 0.42, trim, flat = '#8d8a90', kind = 'rough', snow = false } = R, W = w / 2 + over, D = d / 2 + over, P = R.profile, rows = []; f.color(trim, 0.04).kind('wood').at([0, y - 0.06, 0], null, (q) => q.box(W * 2 - 0.10, 0.20, D * 2 - 0.10, { wob: 0.006 }));
  for (let i = 0; i < P.length - 1; i++) { const n = max(1, Math.round(hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / 0.42)); for (let j = 0; j < n; j++) rows.push([[lerp(P[i][0], P[i + 1][0], j / n), lerp(P[i][1], P[i + 1][1], j / n)], [lerp(P[i][0], P[i + 1][0], (j + 1) / n), lerp(P[i][1], P[i + 1][1], (j + 1) / n)]]); }
  const Y = y + 0.13, ring = ([k, h], lift) => [[-W + k, Y + h + lift, D - k], [W - k, Y + h + lift, D - k], [W - k, Y + h + lift, -D + k], [-W + k, Y + h + lift, -D + k]];
  rows.forEach(([a, b], i) => { const p = ring(a, 0.045), q = ring(b, 0), o = ring(a, -0.01); for (let s = 0; s < 4; s++) { const t = (s + 1) % 4; f.color(i % 2 ? dark(color, 0.06) : color, 0.07).kind(kind).face([p[s], p[t], q[t], q[s]]); f.color(dark(color, 0.25)).face([o[s], o[t], p[t], p[s]]); } });
  const e = P[P.length - 1], t = ring(e, 0.005), rw = W - e[0], rd = D - e[0]; f.color(snow ? '#f3f6fa' : dark(color, 0.14)).kind(kind); if (rd > 0.12) { f.color(flat).kind('stone').face(t); f.color(trim).kind('wood'); for (const [x, z, a, b] of [[0, rd, rw * 2 + 0.2, 0.16], [0, -rd, rw * 2 + 0.2, 0.16], [rw, 0, 0.16, rd * 2 + 0.2], [-rw, 0, 0.16, rd * 2 + 0.2]]) f.at([x, Y + e[1] - 0.05, z], null, (q) => q.box(a, 0.2, b)); } else f.tube([[-rw - 0.05, Y + e[1] + 0.02, 0], [rw + 0.05, Y + e[1] + 0.02, 0]], 0.10, { sides: 7 });
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) f.color(dark(color, 0.14)).kind(kind).tube(P.map(([k, h]) => [a * (W - k), Y + h + 0.03, b * (D - k)]), 0.075, { sides: 6 });
}

// ———————————————————————————————————————————————— the building
const SIGN = {
  arms: (S) => { S([-0.24, -0.24], [0.24, 0.24], 0.10, '#5a6a80'); S([0.24, -0.24], [-0.24, 0.24], 0.10, '#5a6a80'); S([-0.30, -0.12], [-0.12, -0.30], 0.07, '#8a5a34'); S([0.30, -0.12], [0.12, -0.30], 0.07, '#8a5a34'); },
  staff: (S, q) => { S([-0.16, -0.32], [0.08, 0.14], 0.09, '#6a4630'); q.color('#4a86c0').kind('gem').at([0.12, 0.22, 0.03], null, (r) => r.ball(0.12, 0.12, 0.05, { fine: 9 })); q.kind('cloth'); },
  potion: (S, q) => { q.color('#c4504a').kind('gem').at([0, -0.10, 0.03], null, (r) => r.ball(0.21, 0.19, 0.05, { fine: 10 })); S([0, 0.04], [0, 0.28], 0.13, '#8fb0c0'); S([-0.09, 0.29], [0.09, 0.29], 0.08, '#8a5a34'); },
  bed: (S) => { S([-0.30, -0.08], [0.30, -0.08], 0.20, '#4a6fa5'); S([-0.28, 0.16], [-0.28, -0.24], 0.08, '#6a4630'); S([0.29, 0.02], [0.29, -0.24], 0.08, '#6a4630'); S([-0.20, 0.06], [-0.02, 0.06], 0.13, '#f6efe0'); },
  charm: (S, q) => { q.color('#b07a30').kind('metal').tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [sin(a) * 0.17, 0.08 + cos(a) * 0.17, 0.03]; }), 0.028, { sides: 5, cap: false }); q.color('#80589a').kind('gem').at([0, -0.18, 0.03], null, (r) => r.ball(0.12, 0.14, 0.05, { fine: 8 })); },
};
/** A board with a picture on it, so that nobody has to read; its middle at the origin. */
const board = (q, what, trim) => { q.color('#eadbb8', 0.03).kind('wood').at([0, 0, 0], [PI / 2, 0, 0], (r) => r.lathe([[0.50, -0.06], [0.50, 0.06]], 22, { cap: true })); q.color(trim).at([0, 0, 0.05], null, (r) => r.tube(Array.from({ length: 23 }, (_, i) => { const a = (i / 22) * TAU; return [sin(a) * 0.49, cos(a) * 0.49, 0]; }), 0.045, { sides: 5, cap: false })); SIGN[what]?.((a, b, w, c) => q.color(c).kind('cloth').stroke([a[0], a[1], 0.072], [b[0], b[1], 0.072], w), q); };
/** What each shop puts out in front of its window. */
function wares(q, w, what) {
  q.color('#8a6242', 0.08).kind('wood').at([0, -1.2, 0.42], null, (s) => s.box(w, 1.72, 0.46, { wob: 0.01 })); q.color('#a77a52').at([0, 0.52, 0.42], null, (s) => s.box(w + 0.1, 0.06, 0.56, { wob: 0.02 })); const n = Math.round(w / 0.30), at = (i) => [-w / 2 + ((i + 0.5) / n) * w, 0.57, 0.42 + 0.09 * ((i % 2) * 2 - 1)];
  for (let i = 0; i < n; i++) q.at(at(i), [0, i * 1.3, 0], (s) => {
    if (what === 'staff') { if (i % 3 === 2) s.color('#8fb8dc').kind('gem').at([0, 0.11, 0], null, (r) => r.ball(0.10, 0.10, 0.10, { fine: 8 })).color('#c99a3f').kind('metal').lathe([[0.09, 0], [0.06, 0.04], [0.08, 0.06]], 9); else for (let k = 0; k < 2 + (i % 2); k++) s.color(['#b9483c', '#3f6da3', '#5f8f54', '#c08a3a'][(i + k) % 4], 0.05).kind('cloth').at([0, k * 0.075, 0], [0, k * 0.35, 0], (r) => r.box(0.27, 0.07, 0.19)); } else if (what === 'potion') { s.color(['#c4504a', '#5a9a6a', '#4a7ab8', '#c99a3a'][i % 4]).kind('gem').lathe([[0.04, 0], [0.085, 0.03], [0.085, 0.10], [0.035, 0.16], [0.03, 0.21]], 9); s.color('#8a5a34').kind('wood').lathe([[0.032, 0.20], [0.034, 0.24], [0, 0.245]], 7); } else if (what === 'arms') { if (i % 2) s.color('#8f9aa6').kind('metal').lathe([[0.15, 0], [0.155, 0.05], [0.13, 0.16], [0.05, 0.23], [0, 0.24]], 11); else { s.color('#8a5a34').kind('wood').at([0, 0.03, 0], [0, 0, 1.57], (r) => r.lathe([[0.018, -0.13], [0.018, 0.02]], 6, { cap: true })); s.color('#aab4c0').kind('metal').at([0.12, 0.03, 0], null, (r) => r.box(0.26, 0.018, 0.045, { foot: false })); } } else if (what === 'bed') { s.color('#c98a4a', 0.1).kind('rough').at([0, 0.06, 0], null, (r) => r.ball(0.12, 0.075, 0.10, { fine: 8, lumpy: 0.08 })); } else { s.color('#8a5a7a').kind('cloth').lathe([[0.10, 0], [0.11, 0.03], [0.0, 0.035]], 10); s.color(['#80589a', '#5fb58a', '#e0a63a'][i % 3]).kind('gem').at([0, 0.075, 0], null, (r) => r.ball(0.05, 0.045, 0.05, { fine: 7 })); }
  });
}
/** A striped awning `w` wide, let down on two arms from the wall at height `y`. */
function awning(q, w, y, color) { const n = max(5, Math.round(w / 0.36) | 1), out = 0.98, drop = 0.34, P = (i, v) => [-w / 2 + (i / n) * w, y - drop * v - 0.05 * sin(PI * v), 0.04 + out * v]; q.kind('cloth'); for (let i = 0; i < n; i++) { q.color(i % 2 ? '#f3ead6' : color, 0.03).sheet((u, v) => P(i + u, v), 1, 4); q.sheet((u, v) => { const p = P(i + u, 1); return [p[0], p[1] - v * (0.10 + 0.09 * sin(PI * u)), p[2] + 0.004]; }, 4, 1); } q.color('#6a4a34').kind('wood').at([0, y + 0.02, 0.04], null, (s) => s.box(w + 0.1, 0.09, 0.10, { foot: false })); for (const m of [-1, 1]) { const p = P(m > 0 ? n : 0, 1); q.color('#4b4a50').kind('metal').tube([[p[0] - m * 0.03, y - 0.62, 0.0], [p[0] - m * 0.03, p[1] - 0.01, p[2] - 0.03]], 0.018, { sides: 5 }); } q.color('#4b4a50').tube([[-w / 2, y - drop - 0.012, out + 0.03], [w / 2, y - drop - 0.012, out + 0.03]], 0.018, { sides: 5 }); }
const shaft = (f, x, z, y0, y1, w, d, c) => f.color(c, 0.06).kind('stone').at([x, y0, z], null, (q) => { q.box(w, y1 - y0, d, { wob: 0.012 }); q.at([0, y1 - y0 - 0.02, 0], null, (r) => r.box(w + 0.16, 0.16, d + 0.16)); q.color('#a5583c').kind('rough'); for (const m of w > 0.7 ? [-1, 1] : [0]) q.at([m * w * 0.24, y1 - y0 + 0.12, 0], null, (r) => r.lathe([[0.12, 0], [0.10, 0.28], [0.125, 0.34]], 9, { cap: true })); });

/** Builds one block: walls, what is in them, and its roof. */
function block(f, b) {
  const H = b.h * b.floors, R = b.roof, walls = plan(b), c = b;
  f.at([b.x ?? 0, b.y ?? BASE, b.z ?? 0], null, (q) => {
    if (!b.y) q.color(b.stone ?? '#a79e94', 0.05).kind('stone').at([0, -BASE - 1.5, 0], null, (s) => s.box(b.w + 0.22, BASE + 1.53, b.d + 0.22, { wob: 0.004 }));
    q.color(b.wall).kind(b.wallKind ?? 'rough').box(b.w, H + 0.05, b.d, { wob: 0.001 });
    const pitch = R && (R.type ?? 'gable') === 'gable' ? { ...R, L: R.ridge === 'z' ? b.d : b.w, D: R.ridge === 'z' ? b.w : b.d, y: H } : null, under = pitch && pitched(pitch);
    for (const w of walls) q.at([sin(w.turn) * w.off, 0, cos(w.turn) * w.off], [0, w.turn, 0], (s) => {
      if (w.gable) s.color(b.gableWall ?? b.wall).kind(b.gableKind ?? b.wallKind ?? 'rough').sheet((u, v) => { const x = (u - 0.5) * w.W; return [x, lerp(H - 0.02, under(pitch.L / 2, abs(x)) + 0.05, v), 0]; }, 12, 1);
      if (b.boards) { const n = Math.round(w.W / 0.34); s.color(dark(b.wall, 0.3)).kind('fold'); if (b.boards === 'log') for (let y = 0.28; y < H; y += 0.30) s.stroke([-w.W / 2, y, 0.008], [w.W / 2, y + 0.02 * sin(y * 9), 0.008], 0.05); else for (let i = 1; i < n; i++) { const x = -w.W / 2 + (i / n) * w.W; s.stroke([x, 0.02, 0.008], [x + 0.01 * sin(i * 7), w.gable ? min(H + 9, under(pitch.L / 2, abs(x))) - 0.03 : H, 0.008], 0.035); } }
      if (b.quoins) for (const m of [-1, 1]) for (let i = 0; i < H / 0.42 - 0.6; i++) s.color(b.quoins, 0.08).kind('stone').at([m * (w.W / 2 - (i % 2 ? 0.15 : 0.22)), i * 0.42 + 0.02, 0.0], null, (r) => r.box(i % 2 ? 0.34 : 0.48, 0.38, 0.09, { wob: 0.03 }));
      if (b.wallKind === 'stone' && !b.boards) for (let i = 0; i < w.W * H * 0.8; i++) { const a = 0.22 + f.rand() * 0.26, e = 0.13 + f.rand() * 0.12, x = (f.rand() - 0.5) * (w.W - 1), y = 0.15 + f.rand() * (H - 0.5); if (w.opens.some((o) => abs(x - o.x) < claim(o) + a / 2 && y > o.y - 0.35 && y < o.y + o.h + 0.3)) continue; s.color(f.rand() < 0.5 ? dark(b.wall, 0.12) : pale(b.wall, 0.2)).kind('stone').face([[x - a / 2, y + 0.02, 0.009], [x - a * 0.4, y - 0.01, 0.009], [x + a * 0.42, y, 0.009], [x + a / 2, y + e * 0.4, 0.009], [x + a * 0.40, y + e, 0.009], [x - a * 0.36, y + e * 0.95, 0.009]]); }
      s.color(b.trim, 0.07).kind(b.trimKind ?? 'wood'); for (const [x0, y0, x1, y1, t] of w.beams) { const l = hypot(x1 - x0, y1 - y0), slant = abs(x1 - x0) > 0.02 && abs(y1 - y0) > 0.02; s.at([(x0 + x1) / 2, (y0 + y1) / 2, slant ? 0.018 : t > 0.18 ? 0.034 : 0.026], [0, 0, Math.atan2(y1 - y0, x1 - x0)], (r) => r.box(l, t, 0.09, { foot: false, wob: 0.03 })); }
      for (const o of w.opens) s.at([o.x, o.y, 0], null, (r) => {
        if (isDoor(o)) { leafed(r, o, c); if (b.hood) { const w2 = o.w + 0.95, y = o.h + 0.42; r.at([0, 0, 0.42], [0, PI / 2, 0], (e) => gable(e, { L: 0.9, D: w2, y, up: 0.5, over: 0.10, verge: [0.02, 0], color: R?.color ?? b.trim, thatch: false, trim: b.trim, sag: 0, T: 0.09, plain: true })); r.color(b.trim).kind('wood'); for (const m of [-1, 1]) { r.at([m * (w2 / 2 - 0.12), y - 0.06, 0.43], null, (e) => e.box(0.11, 0.11, 0.92, { foot: false })); r.at([m * (w2 / 2 - 0.12), y - 0.33, 0.30], [-0.80, 0, 0], (e) => e.box(0.09, 0.09, 0.84, { foot: false })); } r.at([0, y - 0.02, 0.83], null, (e) => e.box(w2 - 0.1, 0.11, 0.09, { foot: false })); } } else if (o.type === 'e') r.at([0, o.h / 2, 0.06], null, (e) => board(e, b.shop.sign, b.trim)); else if (o.type === 'k') { /* (the chimney's own place) */ } else { pane(r, o, c); if (o.type === 'S') r.at([0, -o.y, 0], null, (e) => { wares(e, o.w + 0.1, b.shop.sign); awning(e, o.w + 0.55, 2.62, b.shop.color); }); }
      });
      if (b.jetty && w.name === 'front') { s.color(b.trim, 0.06).kind('wood'); for (let i = 0; i <= 6; i++) s.at([(i / 6 - 0.5) * (w.W - 0.4), -0.17, -b.jetty / 2 + 0.03], null, (r) => r.box(0.17, 0.17, b.jetty + 0.14, { wob: 0.03 })); s.at([0, 0, 0.0], null, (r) => r.box(w.W + 0.04, 0.2, 0.12)); }
      if (b.pilasters && (w.name === 'front')) for (const x of [-1, 1]) s.color(b.trim, 0.03).kind('stone').at([x * (w.W / 2 - 0.17), 0, 0.03], null, (r) => { r.box(0.44, 0.3, 0.18); r.at([0, 0.28, 0], null, (e) => e.box(0.32, H - 0.5, 0.12)); r.at([0, H - 0.26, 0], null, (e) => e.box(0.44, 0.26, 0.18)); });
      if (b.bands) for (let k = 1; k < b.floors; k++) s.color(b.trim, 0.03).kind('stone').at([0, k * b.h - 0.04, 0.02], null, (r) => r.box(w.W + 0.14, 0.17, 0.14, { wob: 0.01 }));
      if (b.vigas && (w.name === 'front' || w.name === 'back')) for (let i = 0, n = Math.round(w.W / 0.95); i < n; i++) { const x = (i / (n - 1) - 0.5) * (w.W - 0.9); if (!w.opens.some((o) => abs(o.x - x) < claim(o) + 0.2 && o.y + o.h > H - 0.72) && !(b.ladder && w.name === 'front' && abs(x - b.ladder) < 0.45)) s.color('#7a5438', 0.1).kind('wood').tube([[x, H - 0.34, -0.1], [x + 0.02, H - 0.36, 0.42]], 0.085, { sides: 7 }); }
    });
    if (pitch) q.at([0, 0, 0], pitch.ridge === 'z' ? [0, PI / 2, 0] : null, (s) => gable(s, { trim: b.trim, ...pitch, verge: b.stepped || b.falseFront ? [-0.16, 0.3] : pitch.verge }));
    if (R?.type === 'hip') hipped(q, { ...R, w: b.w, d: b.d, y: H, trim: R.trim ?? b.trim });
    if (R?.type === 'flat') { const t = 0.26, h = R.parapet ?? 0.5; q.color(dark(b.wall, 0.12)).kind('rough').at([0, H - 0.02, 0], null, (s) => s.box(b.w - 0.1, 0.12, b.d - 0.1)); q.color(b.cap ?? b.wall, 0.02).kind(b.wallKind ?? 'rough'); for (const [x, z, a, e] of [[0, b.d / 2 - t / 2, b.w, t], [0, -b.d / 2 + t / 2, b.w, t], [b.w / 2 - t / 2, 0, t, b.d - 0.02], [-b.w / 2 + t / 2, 0, t, b.d - 0.02]]) q.at([x, H, z], null, (s) => s.box(a, h, e, { wob: 0.02, taper: 0.985 })); if (R.coping) for (const [x, z, a, e] of [[0, b.d / 2 - t / 2, b.w + 0.2, t + 0.2], [0, -b.d / 2 + t / 2, b.w + 0.2, t + 0.2], [b.w / 2 - t / 2, 0, t + 0.2, b.d], [-b.w / 2 + t / 2, 0, t + 0.2, b.d]]) q.color(b.trim).kind('stone').at([x, H + h - 0.03, z], null, (s) => s.box(a, 0.13, e)); }
    // A front that steps up past the roof behind it, as they build by the water; and one that only pretends to.
    if (b.stepped) { const n = 4, W = b.w / 2 + 0.08; let y0 = H - 0.02; for (let i = 0; i <= n; i++) { const x = W * (1 - i / (n + 0.55)), y1 = H + R.up * min(1.02, (i + 1) / (n + 0.2)) + 0.30; q.color(b.wall).kind(b.wallKind ?? 'rough').at([0, y0, b.d / 2 - 0.16], null, (s) => s.box(x * 2, y1 - y0, 0.322, { wob: 0 })); q.color(b.trim).kind('stone'); const next = i < n ? W * (1 - (i + 1) / (n + 0.55)) : 0; for (const m of i < n ? [-1, 1] : [0]) q.at([m ? m * (x + next) / 2 : 0, y1 - 0.01, b.d / 2 - 0.16], null, (s) => s.box(m ? x - next + 0.10 : x * 2 + 0.12, 0.10, 0.44, { wob: 0.01 })); y0 = y1; } q.color(b.trim).kind('stone').at([0, y0 + 0.08, b.d / 2 - 0.16], null, (s) => s.lathe([[0.12, 0], [0.16, 0.12], [0.10, 0.30], [0, 0.36]], 9)); if (b.hoist) { q.color('#5a4030').kind('wood').at([0, H + R.up * 0.80, b.d / 2 + 0.34], null, (s) => s.box(0.13, 0.15, 0.76, { foot: false })); q.color('#4b4a50').kind('metal').tube([[0, H + R.up * 0.80 - 0.05, b.d / 2 + 0.62], [0, H + R.up * 0.80 - 0.34, b.d / 2 + 0.62]], 0.02, { sides: 5 }).at([0, H + R.up * 0.80 - 0.38, b.d / 2 + 0.62], null, (s) => s.lathe([[0.02, -0.09], [0.06, -0.03], [0.05, 0.03], [0.0, 0.06]], 7)); } }
    if (b.falseFront) { const h = b.falseFront; q.color(b.wall).kind(b.wallKind ?? 'rough').at([0, H - 0.02, b.d / 2 - 0.1], null, (s) => s.box(b.w + 0.1, h, 0.202, { wob: 0 })); q.color(b.trim, 0.05).kind('wood').at([0, H + h - 0.04, b.d / 2 - 0.04], null, (s) => { s.box(b.w + 0.44, 0.13, 0.42); s.at([0, -0.14, 0], null, (r) => r.box(b.w + 0.24, 0.15, 0.32)); }); for (let i = 0; i < 9; i++) q.at([(i / 8 - 0.5) * (b.w - 0.1), H + h - 0.36, b.d / 2 + 0.06], null, (s) => s.box(0.09, 0.2, 0.14)); if (b.shop) q.at([0, H + h * 0.44, b.d / 2 + 0.06], null, (s) => board(s, b.shop.sign, b.trim)); }
    // Windows standing out of the roof.
    for (const D of b.dormers ?? []) { const a = D.a ?? b.d * 0.36, w = D.w ?? 1.16, y = under(D.x, a) + 0.02, top = y + 1.12, deep = b.d / 2 * 0.72; q.at([D.x, 0, a], null, (s) => { s.color(b.wall).kind(b.wallKind ?? 'rough').at([0, y - 0.12, -deep / 2], null, (r) => r.box(w, top - y + 0.14, deep, { wob: 0.001 })); s.at([0, 0, -deep / 2], [0, PI / 2, 0], (r) => gable(r, { L: deep, D: w, y: top, up: D.up ?? 0.62, over: 0.17, verge: [0.16, 0.5], color: R.color, thatch: R.thatch, T: R.thatch ? 0.18 : 0.09, trim: b.trim, sag: 0, plain: true })); s.color(b.wall).sheet((u, v) => { const x = (u - 0.5) * w; return [x, lerp(top - 0.02, top + (D.up ?? 0.62) * (1 - abs(x) / (w / 2)) + 0.02, v), 0.001]; }, 6, 1); s.at([0, y + 0.24, 0], null, (r) => pane(r, { type: 'w', w: w - 0.50, h: 0.78, lit: D.lit ?? true }, c)); if (b.timber) { s.color(b.trim).kind('wood'); for (const m of [-1, 1]) s.at([m * (w / 2 - 0.05), y - 0.1, 0.01], null, (r) => r.box(0.11, top - y + 0.12, 0.08)); s.at([0, top, 0.01], null, (r) => r.box(w, 0.10, 0.08, { foot: false })); } }); }
    const K = b.stack; if (K) { const w = K.w ?? 1.0, side = K.side === 'left' ? -1 : 1, Y = H + (R?.up ?? 0) + (K.over ?? 0.55); q.color(K.color ?? b.stone ?? '#a79e94', 0.07).kind('stone').at([side * (b.w / 2 + 0.24), -BASE - 1.5, K.x ? -side * K.x : 0], null, (s) => { s.box(0.56, BASE + 1.5 + H * 0.62, w, { wob: 0.012 }); s.at([0, BASE + 1.5 + H * 0.62 - 0.02, 0], null, (r) => r.box(0.56, 0.42, w, { taper: 0.74, wob: 0.01 })); }); shaft(q, side * (b.w / 2 + 0.24), K.x ? -side * K.x : 0, H * 0.62 + 0.3, Y, 0.46, w * 0.70, K.color ?? b.stone ?? '#a79e94'); }
    if (b.chimney) { const [x, z] = b.chimney, a = R.ridge === 'z' ? abs(x) : abs(z); shaft(q, x, z, (under ? under(0, a) : H) - 0.2, H + (R.up ?? R.profile?.at(-1)[1] ?? 0) + 0.5, 0.56, 0.56, b.stone ?? '#a08878'); }
    b.more?.(q, b, H);
  });
}
/** Builds a house from its blocks. */
export const house = (f, blocks) => { for (const b of blocks) block(f, b); };
/** What of it one cannot walk through: `[x, z, w, d]` for each block, its steps, its chimney and its counter. */
export function footprint(blocks) {
  const out = []; for (const b of blocks) { if (b.y) continue; const X = b.x ?? 0, Z = b.z ?? 0; out.push([X, Z, b.w + 0.24, b.d + 0.24]); for (const w of plan(b)) for (const o of w.opens) { const n = isDoor(o) ? [0.60, o.w + 0.95, 1.05] : o.type === 'S' ? [0.36, o.w + 0.2, 0.70] : o.type === 'k' ? [0.26, o.w, 0.54] : null; if (!n) continue; const c = cos(w.turn), s = sin(w.turn), at = w.off + n[0]; out.push([X + o.x * c + at * s, Z - o.x * s + at * c, abs(c) * n[1] + abs(s) * n[2], abs(s) * n[1] + abs(c) * n[2]]); } } return out;
}
/** Where one stands to knock: a step back from the front door. */
export const doorstep = (blocks) => { for (const b of blocks) if (!b.y) for (const w of plan(b)) if (w.name === 'front') for (const o of w.opens) if (isDoor(o)) return [(b.x ?? 0) + o.x, (b.z ?? 0) + w.off + 1.75]; return [0, 3.5]; };
