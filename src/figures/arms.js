/**
 * What people hold. All of it is madness-engine's own, blades (bake/arms.js) and wizard's staves (bake/staves.js, in its woods and metals, with its
 * orb, its egg or one of its gems on top), but for the twig Bristle sets out with, which is made here.
 */
import BAKED from '../bake/arms.js';
import STAFF from '../bake/staves.js';
import { Form, K } from '../paint/form.js';
import { add, cross, mul, rgb, smooth, unit } from '../paint/math.js';
import { lay, unpack } from '../paint/unpack.js';

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const WOOD = '#7a5638', DARK = '#4e3524', GOLD = '#d2a03c', STEEL = '#8d99a6';
/**
 * The stick itself: crooked by `bend`, from the ground to `top`, where it comes straight so that what it carries sits on the middle of it.
 * Gives back where its middle is at a height, and how thick it is there: whatever grows from it starts from that, and so is joined to it.
 */
const stick = (f, { color = WOOD, bend = 0.018, top = 1.5, r = 0.022, wraps = true, knots = true } = {}) => {
  const ease = (t) => 1 - smooth((t - 0.6) / 0.36), on = (y) => { const t = y / top, e = ease(t); return [sin(t * 5.1) * bend * e, y, (cos(t * 4.3) - 1) * bend * e]; }, thick = (y) => r * (1.14 - 0.26 * (y / top) + 0.08 * sin((y / top) * 21));
  f.color(color, 0.08).kind(K.wood).tube(Array.from({ length: 19 }, (_, i) => on((i / 18) * top)), (t) => thick(t * top), { sides: 9 });
  if (knots) for (const [t, a] of [[0.22, 0.6], [0.41, 3.4], [0.72, 1.9]]) { const q = on(t * top), k = thick(t * top); f.at([q[0] + sin(a) * k * 0.7, q[1], q[2] + cos(a) * k * 0.7], null, (w) => w.ball(k * 0.62, k * 0.9, k * 0.62, { fine: 7 })); }
  // A grip of cord, wound close.
  if (wraps) { f.color(DARK, 0.12).kind(K.wood); const n = 9, y0 = 0.84; f.tube(Array.from({ length: n * 8 + 1 }, (_, i) => { const y = y0 + (i / (n * 8)) * 0.22, c = on(y), a = (i / 8) * TAU, k = thick(y) * 1.04; return [c[0] + sin(a) * k, y, c[2] + cos(a) * k]; }), 0.0135, { sides: 5 }); }
  return { on, thick };
};
/** A branch from the stick `S` at height `y` out through `points`, `r` thick where it leaves. */
const branch = (f, S, y, points, r, sides = 7) => f.tube([S.on(y), ...points], (t) => r * (1 - 0.72 * t), { sides });
/** A leaf growing from `at` along `way`, `l` long: a blade with a rib to it and a stalk. */
const leaf = (f, at, way, l, color, { wide = 0.42, curl = 0.25 } = {}) => {
  const w = unit(way), side = unit(cross(Math.abs(w[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0], w)), up = cross(w, side), pt = (v, u) => { const k = sin(Math.PI * Math.min(1, v * 1.02) ** 0.8) * l * wide * 0.5 * u, d = curl * l * (v * v * -0.6) + Math.abs(k * u) * 0.35; return add(at, add(add(mul(w, v * l), mul(side, k)), mul(up, d))); };
  f.color(color, 0.1).kind(K.cloth).give(0.12).sheet((u, v) => pt(v, (u - 0.5) * 2), 4, 6); f.color(shadeOf(color)).kind(K.wood).tube([0, 0.3, 0.6, 0.92].map((v) => pt(v, 0)), (t) => l * 0.028 * (1 - 0.7 * t), { sides: 4 }); f.give(0);
};
const shadeOf = (c) => rgb(c).map((v) => v * 0.62);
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
    const S = stick(f, { bend: 0.028, top: 1.46, r: 0.021, wraps: false }); f.color(WOOD, 0.08).kind(K.wood);
    const A = [[0.055, 1.31, 0.012], [0.105, 1.43, 0.03], [0.125, 1.55, 0.045]], B = [[-0.03, 1.53, 0], [-0.065, 1.62, 0.012], [-0.055, 1.72, 0.02]], C = [[-0.045, 1.24, 0.03], [-0.085, 1.30, 0.05]];
    branch(f, S, 1.20, A, 0.017); branch(f, S, 1.43, B, 0.017); branch(f, S, 1.13, C, 0.011, 5);
    for (const [at, way, l, c] of [[A[2], [0.35, 1, 0.2], 0.105, 0], [A[1], [1, 0.45, 0.3], 0.095, 1], [A[0], [0.8, 0.2, 0.9], 0.08, 2], [A[2], [-0.7, 0.7, 0.4], 0.085, 2], [B[2], [0.15, 1, 0.1], 0.11, 1], [B[1], [-1, 0.5, 0.2], 0.095, 0], [B[2], [0.9, 0.55, 0.3], 0.09, 2], [B[0], [0.5, 0.6, -0.8], 0.08, 0], [C[1], [-0.8, 0.8, 0.5], 0.085, 1]]) leaf(f, at, way, l, LEAF[c]);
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
    if (name === 'twig') { const form = twigForm(); made = { points: form.P, mesh: renderer.mesh(form.done(), { outline: false }), grip: { bottom: 0.80, top: 1.10 }, radius: 0.022, tip: 1.62, staff: true }; }
    else if (STAVES[name]) { const raw = staffMesh(name); made = { points: raw.position, mesh: renderer.mesh(lay(raw), { outline: false }), grip: { bottom: 0.80, top: 1.10 }, radius: 0.0194, tip: 1.72, staff: true }; }
    else { const p = BAKED[name]; if (!p) throw new Error(`no arm is called ${name}`); const raw = unpack(p); made = { points: raw.position, mesh: renderer.mesh(lay(raw), { outline: false }), grip: p.grip, radius: 0.016, tip: p.hi[1], two: Boolean(p.grip) && p.grip.top - p.grip.bottom > 0.22 }; }
    cache.set(name, made);
  }
  return item && TINT[item] ? { ...made, tint: [...[1, 3, 5].map((i) => parseInt(TINT[item].slice(i, i + 2), 16) / 255), 0] } : made;
}
export const ARM_NAMES = ['twig', ...Object.keys(STAVES), ...Object.keys(BAKED)];
