/**
 * The figures one draws to cast: each a single line, as points from -1 to 1 (y up), to be followed with the brush. Also how well it was
 * followed, which is what the spell is worth: from 1 (not at all) to 1.5 (every bit of it, and near).
 */
const TAU = Math.PI * 2, { sin, cos, PI, min, max, hypot } = Math;
const curve = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const poly = (...p) => p.flatMap((a, i) => (i === p.length - 1 ? [a] : curve(10, (t) => [a[0] + (p[i + 1][0] - a[0]) * t, a[1] + (p[i + 1][1] - a[1]) * t]).slice(0, -1)));
/** A soft curve through points (Catmull-Rom). */
const soft = (...p) => p.flatMap((b, i) => { if (i === p.length - 1) return [b]; const a = p[max(0, i - 1)], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; return curve(9, (t) => [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))).slice(0, -1); });
export const SIGILS = {
  flame: soft([0.05, -0.85], [-0.62, -0.42], [-0.45, 0.2], [-0.1, 0.42], [0.02, 0.95], [0.42, 0.35], [0.6, -0.2], [0.38, -0.7], [0.05, -0.85], [-0.12, -0.45], [0.08, -0.1]),
  wave: soft([-0.95, -0.35], [-0.6, 0.1], [-0.2, 0.55], [0.3, 0.55], [0.55, 0.2], [0.35, -0.08], [0.1, 0.1], [0.2, -0.4], [0.6, -0.45], [0.95, -0.3]),
  bolt: poly([0.25, 0.95], [-0.45, 0.05], [0.1, 0.08], [-0.25, -0.95], [0.55, 0.2], [0.02, 0.2], [0.25, 0.95]),
  moon: soft([0.35, 0.85], [-0.35, 0.72], [-0.78, 0.1], [-0.55, -0.62], [0.1, -0.88], [0.62, -0.6], [0.1, -0.45], [-0.18, 0.02], [0.0, 0.52], [0.35, 0.85]),
  leaf: soft([0, -0.95], [0, -0.55], [-0.5, -0.2], [-0.55, 0.35], [0, 0.95], [0.55, 0.35], [0.5, -0.2], [0, -0.55], [0.02, 0.1], [0, 0.6]),
  star: poly(...Array.from({ length: 6 }, (_, i) => { const a = PI / 2 + i * TAU * 0.4; return [cos(a) * 0.92, sin(a) * 0.92]; })),
  spiral: curve(70, (t) => { const a = t * TAU * 2.6 + 0.6, r = 0.08 + 0.84 * t; return [cos(a) * r, sin(a) * r]; }),
  fork: poly([0, -0.95], [0, -0.1], [-0.55, 0.45], [-0.55, 0.92], [-0.55, 0.45], [0, -0.1], [0.55, 0.45], [0.55, 0.92]),
  knot: curve(84, (t) => { const a = t * TAU; return [0.42 * (sin(a) + 2 * sin(2 * a)) * 0.75, 0.42 * (cos(a) - 2 * cos(2 * a)) * 0.75]; }),
  ring: curve(56, (t) => { const a = PI / 2 + t * TAU * 1.12; return [cos(a) * 0.85, sin(a) * 0.85]; }),
  phoenix: soft([-0.95, 0.62], [-0.55, 0.2], [-0.18, 0.02], [0, 0.5], [0.12, 0.72], [0.02, 0.5], [0.18, 0.02], [0.55, 0.2], [0.95, 0.62], [0.6, -0.15], [0.14, -0.3], [0.3, -0.92], [0, -0.55], [-0.3, -0.92], [-0.14, -0.3], [-0.6, -0.15], [-0.95, 0.62]),
  arch: soft([-0.72, -0.92], [-0.72, 0.1], [-0.45, 0.62], [0, 0.97], [0.45, 0.62], [0.72, 0.1], [0.72, -0.92], [0.36, -0.92], [0.36, 0.0], [0, 0.42], [-0.36, 0.0], [-0.36, -0.92]),
  tower: poly([-0.7, -0.9], [0.7, -0.9], [0.55, -0.45], [-0.55, -0.45], [-0.42, 0.0], [0.42, 0.0], [0.28, 0.45], [-0.28, 0.45], [0, 0.95]),
  tree: soft([0, -0.95], [0.02, -0.3], [-0.5, -0.12], [-0.82, 0.25], [-0.5, 0.62], [-0.05, 0.92], [0.5, 0.62], [0.82, 0.25], [0.5, -0.12], [0.02, -0.3], [0.02, 0.5]),
  sun: curve(96, (t) => { const a = PI / 2 + t * TAU, r = 0.68 + 0.25 * cos(a * 8); return [cos(a) * r, sin(a) * r]; }),
  book: soft([0, -0.62], [-0.45, -0.42], [-0.92, -0.58], [-0.92, 0.55], [-0.45, 0.72], [0, 0.5], [0.45, 0.72], [0.92, 0.55], [0.92, -0.58], [0.45, -0.42], [0, -0.62], [0, 0.5]),
  crown: poly([-0.8, -0.6], [-0.9, 0.55], [-0.4, 0.0], [0, 0.8], [0.4, 0.0], [0.9, 0.55], [0.8, -0.6], [-0.8, -0.6]),
  mountain: poly([-0.95, -0.7], [-0.35, 0.5], [-0.08, 0.05], [0.22, 0.85], [0.95, -0.7], [-0.95, -0.7]),
  whale: soft([0.95, 0.65], [0.62, 0.25], [0.35, -0.12], [-0.3, 0.32], [-0.85, 0.0], [-0.75, -0.45], [-0.1, -0.6], [0.45, -0.38], [0.66, 0.2], [0.5, 0.75]),
  wind: soft([-0.95, 0.15], [-0.2, 0.2], [0.5, 0.35], [0.5, 0.78], [0.12, 0.72], [0.28, 0.4], [0.9, -0.1], [0.2, -0.25], [-0.5, -0.2], [0.35, -0.42], [0.5, -0.8], [0.12, -0.78]),
  heart: curve(70, (t) => { const a = t * TAU; return [0.058 * 16 * sin(a) ** 3, 0.062 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))]; }),
};
/** `n` points at even distances along a line. */
export function even(line, n = 48) {
  const L = [0]; for (let i = 1; i < line.length; i++) L.push(L[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const all = L[L.length - 1], out = []; let k = 0; for (let i = 0; i < n; i++) { const d = (i / (n - 1)) * all; while (k < line.length - 2 && L[k + 1] < d) k++; const f = (d - L[k]) / (L[k + 1] - L[k] || 1); out.push([line[k][0] + (line[k + 1][0] - line[k][0]) * f, line[k][1] + (line[k + 1][1] - line[k][1]) * f]); }
  return out;
}
/** What the line `drawn` is worth against sigil `name`: { cover: how much of it was gone over, near: how close, power: 1 to 1.5 }. */
export function judge(name, drawn, reach = 0.15) {
  if (drawn.length < 4) return { cover: 0, near: 0, power: 1 };
  const goal = even(SIGILS[name], 64), hand = even(drawn, 160); let hit = 0, off = 0;
  for (const g of goal) { let d = 9; for (const h of hand) d = min(d, hypot(g[0] - h[0], g[1] - h[1])); if (d < reach) hit++; }
  for (const h of hand) { let d = 9; for (const g of goal) d = min(d, hypot(g[0] - h[0], g[1] - h[1])); off += min(1, d / (reach * 1.6)); }
  const cover = hit / goal.length, near = 1 - off / hand.length, q = cover ** 2 * (0.4 + 0.6 * near); return { cover, near, power: 1 + 0.5 * min(1, q * 1.15) };
}
export const RANKS = [[1.44, 'Masterstroke'], [1.32, 'Beautiful'], [1.2, 'Good'], [1.08, 'Fair'], [0, 'Rough']];
export const rankOf = (power) => RANKS.find(([p]) => power >= p)[1];
