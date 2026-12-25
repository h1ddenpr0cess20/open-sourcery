/**
 * What people hold. All of it is madness-engine's own, blades (bake/arms.js) and wizard's staves (bake/staves.js, in its woods and metals, with its
 * orb, its egg or one of its gems on top), but for the twig Bristle sets out with, which is made here.
 */
import BAKED from '../bake/arms.js';
import STAFF from '../bake/staves.js';
import { Form, K } from '../paint/form.js';
import { add, cross, mul, rgb, unit } from '../paint/math.js';
import { lay, unpack } from '../paint/unpack.js';

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const WOOD = '#7a5638';
/** A shoot of wood through `points`, `r0` thick where it starts and `r1` at its end, a little swollen at each joint. */
const shoot = (f, points, r0, r1, sides = 8) => f.tube(curve(points, 7), (t) => { const j = t * (points.length - 1); return (r0 + (r1 - r0) * t ** 0.85) * (1 + 0.10 * Math.exp(-(((j - Math.round(j)) / 0.13) ** 2)) * (Math.round(j) > 0 ? 1 : 0)); }, { sides });
/** A smooth way through `points`, `n` steps to each. */
const curve = (p, n) => { const out = []; for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } } out.push(p.at(-1)); return out; };
/** A leaf that grows out of the middle of the wood at `at`: a stalk first, along `way`, and then the blade, `l` long, its face turned toward `to`. */
const leaf = (f, at, way, to, l, color) => {
  const w = unit(way), n0 = unit(to), side = unit(cross(n0, w)), n = cross(w, side), stalk = l * 0.34, foot = add(at, mul(w, stalk * 0.92));
  const pt = (v, u) => { const wide = l * 0.27 * sin(Math.PI * v ** 0.72) ** 0.9 * (1 - 0.25 * v); return add(foot, add(add(mul(w, v * l), mul(side, wide * u)), mul(n, l * (0.10 * Math.abs(u) * sin(Math.PI * v) - 0.22 * v * v)))); };
  f.color(rgb(color).map((c) => c * 0.72)).kind(K.wood).tube([at, add(at, mul(w, stalk * 0.5)), ...[0, 0.25, 0.5, 0.75, 0.96].map((v) => pt(v, 0))], (t) => 0.0042 - 0.0030 * t, { sides: 5 });
  f.color(color, 0.08).kind(K.cloth).sheet((u, v) => pt(v, (u - 0.5) * 2), 6, 10);
};
const LEAF = ['#7fa24a', '#93b155', '#688f42'];
/** madness-engine's staff, as each is made: `of` a wood or a metal, what is on `top` ('orb', 'egg', a gem, or nothing), and which `seed` its roots grew from. */
export const STAVES = {
  first: { of: 'ash', top: 'orb', seed: 3 }, gleaner: { of: 'oak', top: 'peridot', seed: 7 }, forkwood: { of: 'cherry', top: 'emerald', seed: 11 }, toll: { of: 'iron', top: 'amber', seed: 7, thread: '#c98a4a' }, attention: { of: 'mahogany', top: 'topaz', seed: 3 },
  anchor: { of: 'pewter', top: 'aquamarine', seed: 11 }, shard: { of: 'titanium', top: 'orb', seed: 7, thread: '#8fd3e8' }, dowser: { of: 'walnut', top: 'sapphire', seed: 3 }, order: { of: 'mahogany', top: 'garnet', seed: 7 }, cooling: { of: 'copper', top: 'aquamarine', seed: 3 },
  window: { of: 'silver', top: 'topaz', seed: 11 }, unblinking: { of: 'brass', top: 'amethyst', seed: 7 }, commons: { of: 'teak', top: 'egg', seed: 'egg' },
  novice: { of: 'maple', top: null, seed: 11 }, rain: { of: 'pine', top: 'sapphire', seed: 7 }, valve: { of: 'brass', top: 'ruby', seed: 3 }, clear: { of: 'silver', top: 'orb', seed: 3 }, charter: { of: 'oak', top: 'emerald', seed: 11 }, constitution: { of: 'gold', top: 'egg', seed: 'egg' },
};
const GLASS = { orb: '#8fd3e8', egg: '#7fd0c4' };
/** The parts of the staff `name`, each of one color, as one mesh in plain arrays. */
export function staffMesh(name) {
  const s = STAVES[name], metal = STAFF.metals[s.of], parts = [[STAFF.wood[s.seed], metal ?? STAFF.woods[s.of], metal ? K.metal : K.wood], [STAFF.grip, '#3a2418', K.wood], [STAFF.thread, s.thread ?? '#e2b857', K.cloth], ...(s.top ? [[STAFF.topper[s.top] ?? STAFF.topper.gem, GLASS[s.top] ?? STAFF.gem[s.top], K.gem]] : [])].map(([p, c, k]) => [unpack(p), rgb(c), k]);
  const count = parts.reduce((n, [m]) => n + m.count, 0), out = { count, position: new Float32Array(count * 3), normal: new Int8Array(count * 3), color: new Uint8Array(count * 4), mat: new Uint8Array(count * 4), index: null }, index = []; let at = 0;
  for (const [m, c, k] of parts) { out.position.set(m.position, at * 3); out.normal.set(m.normal, at * 3); for (let v = at; v < at + m.count; v++) { out.color.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], v * 4); out.mat.set([255, k, 0, 255], v * 4); } for (const i of m.index) index.push(i + at); at += m.count; }
  out.index = count < 65536 ? Uint16Array.from(index) : Uint32Array.from(index); return out;
}
const TWIG = {
  /** Cut from a hedge this morning, and still growing. */
  twig: (f) => {
    const stem = [[0, 0, 0], [0.012, 0.24, 0.004], [-0.008, 0.52, -0.004], [0.004, 0.80, 0.002], [0.002, 1.02, 0], [0.012, 1.20, 0.006], [-0.006, 1.38, 0.012], [-0.040, 1.54, 0.010], [-0.046, 1.70, 0.022]];
    const A = [[0.011, 1.17, 0.005], [0.052, 1.28, 0.014], [0.098, 1.39, 0.034], [0.112, 1.53, 0.048]], C = [[0.004, 1.06, 0.001], [-0.036, 1.16, 0.030], [-0.066, 1.27, 0.044]];
    f.color(WOOD, 0.08).kind(K.wood); shoot(f, stem, 0.0235, 0.0050, 10); shoot(f, A, 0.0135, 0.0042); shoot(f, C, 0.0095, 0.0036, 7);
    // Where it was cut, and where other shoots were.
    f.color('#d9b98a', 0.04).at([0, 0.002, 0], null, (w) => w.ball(0.0215, 0.004, 0.0215, { fine: 8 })); f.color(WOOD, 0.1); for (const [x, y, z, k] of [[0.026, 0.33, 0.010, 1], [-0.022, 0.62, 0.010, 0.9], [0.016, 0.94, -0.014, 0.8]]) f.tube([[x * 0.2, y - 0.008, z * 0.2], [x * 1.05, y + 0.010, z * 1.05]], [0.013 * k, 0.0075 * k], { sides: 7 });
    for (const [at, way, to, l, c] of [
      [stem[8], [-0.15, 1, 0.12], [0.3, 0.1, 1], 0.125, 1], [stem[8], [0.85, 0.62, 0.25], [-0.3, 0.5, 1], 0.105, 0], [stem[7], [-1, 0.55, 0.25], [0.2, 0.7, 0.9], 0.115, 0], [stem[7], [0.45, 0.6, -0.9], [0.7, 0.8, 0.5], 0.10, 2], [stem[6], [-0.7, 0.5, 0.8], [-0.3, 0.9, 0.3], 0.095, 2],
      [A[3], [0.25, 1, 0.1], [-0.3, 0.1, 1], 0.12, 0], [A[3], [1, 0.42, 0.1], [-0.1, 0.8, 0.8], 0.105, 1], [A[2], [-0.5, 0.75, 0.75], [0.5, 0.5, 0.7], 0.095, 2], [A[2], [0.85, 0.25, -0.55], [0.2, 0.9, 0.5], 0.10, 0], [A[1], [0.75, 0.15, 0.7], [0.1, 0.9, 0.4], 0.09, 2],
      [C[2], [-0.35, 1, 0.25], [0.6, 0.1, 0.9], 0.105, 1], [C[2], [-0.95, 0.35, 0.4], [0.2, 0.8, 0.7], 0.09, 0], [C[1], [-0.6, 0.35, -0.75], [-0.4, 0.9, 0.2], 0.08, 2]]) leaf(f, at, way, to, l, LEAF[c]);
  },
};
export const twigForm = () => { const f = new Form(31); TWIG.twig(f); return f; };
/** Colors laid over a baked blade, by which item it is (items.js). */
const TINT = { ticketpunches: '#b8c0c8', snaketeeth: '#d8e0a8', keepsakes: '#e8c070', shivs: '#a8f0d8', sidechannels: '#a8d0f8', forkedtongues: '#f0a8e0', heatsink: '#a8c8e0', copyleft: '#f8d878', vow: '#e8c0b0', ploughshare: '#d8b890', pestle: '#e8e8f0', humanrated: '#f0c8a0', ballast: '#a8c0d0' };
const cache = new Map();
/** The thing called `name` ('sword', 'crook'…), ready for Figure.hold; `item` colors it. */
export function arm(renderer, name, item = null) {
  let made = cache.get(name);
  if (!made) {
    if (name === 'twig') { const form = twigForm(); made = { points: form.P, mesh: renderer.mesh(form.done(), { outline: false }), grip: { bottom: 0.80, top: 1.10 }, radius: 0.022, tip: 1.70, staff: true }; }
    else if (STAVES[name]) { const raw = staffMesh(name); made = { points: raw.position, mesh: renderer.mesh(lay(raw), { outline: false }), grip: { bottom: 0.80, top: 1.10 }, radius: 0.0194, tip: 1.72, staff: true }; }
    else { const p = BAKED[name]; if (!p) throw new Error(`no arm is called ${name}`); const raw = unpack(p); made = { points: raw.position, mesh: renderer.mesh(lay(raw), { outline: false }), grip: p.grip, radius: 0.016, tip: p.hi[1], two: Boolean(p.grip) && p.grip.top - p.grip.bottom > 0.22 }; }
    cache.set(name, made);
  }
  return item && TINT[item] ? { ...made, tint: [...[1, 3, 5].map((i) => parseInt(TINT[item].slice(i, i + 2), 16) / 255), 0] } : made;
}
export const ARM_NAMES = ['twig', ...Object.keys(STAVES), ...Object.keys(BAKED)];
