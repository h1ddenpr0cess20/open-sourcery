/** What people hold. Blades are madness-engine's own (bake/arms.js); the staves are made here, each on a stick 1.6 m long held at its middle. */
import BAKED from '../bake/arms.js';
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
const loop = (f, r, y, thick = 0.008, turn = null, sides = 24) => f.at([0, y, 0], turn, (q) => q.tube(Array.from({ length: sides + 1 }, (_, i) => { const a = (i / sides) * TAU; return [sin(a) * r, cos(a) * r, 0]; }), thick, { sides: 6, cap: false }));
const jewel = (f, r, y, color, p = [0, 0]) => f.color(color).kind(K.gem).at([p[0], y, p[1]], [0, 0.4, 0], (q) => q.lathe([[0, -r * 1.35], [r * 0.8, -r * 0.35], [r, r * 0.1], [r * 0.55, r * 0.75], [0, r * 1.05]], 6));
const LEAF = ['#7fa24a', '#93b155', '#688f42'];
export const STAVES = {
  /** Cut from a hedge this morning, and still growing. */
  twig: (f) => {
    const S = stick(f, { bend: 0.028, top: 1.46, r: 0.021, wraps: false }); f.color(WOOD, 0.08).kind(K.wood);
    const A = [[0.055, 1.31, 0.012], [0.105, 1.43, 0.03], [0.125, 1.55, 0.045]], B = [[-0.03, 1.53, 0], [-0.065, 1.62, 0.012], [-0.055, 1.72, 0.02]], C = [[-0.045, 1.24, 0.03], [-0.085, 1.30, 0.05]];
    branch(f, S, 1.20, A, 0.017); branch(f, S, 1.43, B, 0.017); branch(f, S, 1.13, C, 0.011, 5);
    for (const [at, way, l, c] of [[A[2], [0.35, 1, 0.2], 0.105, 0], [A[1], [1, 0.45, 0.3], 0.095, 1], [A[0], [0.8, 0.2, 0.9], 0.08, 2], [A[2], [-0.7, 0.7, 0.4], 0.085, 2], [B[2], [0.15, 1, 0.1], 0.11, 1], [B[1], [-1, 0.5, 0.2], 0.095, 0], [B[2], [0.9, 0.55, 0.3], 0.09, 2], [B[0], [0.5, 0.6, -0.8], 0.08, 0], [C[1], [-0.8, 0.8, 0.5], 0.085, 1]]) leaf(f, at, way, l, LEAF[c]);
  },
  /** A goose's, from a very large goose. */
  quill: (f) => {
    stick(f, { top: 1.36, bend: 0.01, color: '#c9b48e', knots: false }); f.color(GOLD).kind(K.metal).lathe([[0.016, 1.28], [0.030, 1.30], [0.034, 1.345], [0.026, 1.385], [0.010, 1.40]], 12);
    const spine = (t) => [0.11 * t * t, 1.36 + t * 0.56, 0.012 * sin(t * 4)]; f.color('#efe6d0').kind(K.paper).tube(Array.from({ length: 10 }, (_, i) => spine(i / 9)), (t) => 0.011 * (1 - 0.85 * t), { sides: 6 });
    for (const [m, w0] of [[-1, 0.085], [1, 0.125]]) { f.color(m > 0 ? '#f6f0e0' : '#e9dfca').kind(K.paper).sheet((u, v) => { const t = 0.10 + 0.90 * v, p = spine(t), nick = 1 - 0.16 * Math.max(0, sin(v * 31 + m)) ** 6 * u, w = w0 * sin(Math.PI * (0.10 + 0.88 * v)) ** 0.75 * nick; return [p[0] + m * u * w, p[1] + 0.07 * u * u, p[2] + 0.022 * sin(u * 2.6)]; }, 4, 16); f.color('#cfc0a2').kind(K.brush); for (let i = 1; i < 9; i++) { const t = 0.14 + i * 0.092, p = spine(t), w = w0 * sin(Math.PI * (0.10 + 0.88 * t)) ** 0.75; f.stroke([p[0], p[1], p[2] + 0.004], [p[0] + m * w * 0.85, p[1] + 0.055, p[2] + 0.024], 0.007); } }
  },
  /** A shepherd's, with a tuft of what it was cut from. */
  crook: (f) => {
    const S = stick(f, { top: 1.44 }); f.color(WOOD, 0.08).kind(K.wood).tube([[0, 1.38, 0], ...Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * 4.75; return [-0.125 + cos(a) * 0.125 * (1 - 0.10 * (i / 18)), 1.46 + sin(a) * 0.135, 0]; })], (t) => 0.0195 * (1.05 - 0.5 * t), { sides: 9 });
    f.color('#a8462f').kind(K.cloth).at(S.on(1.30), null, (q) => q.lathe([[0.012, -0.022], [0.031, -0.014], [0.033, 0.010], [0.012, 0.022]], 10));
    for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.38, c = S.on(1.295), k = 0.026, l = 0.17 + (i % 3) * 0.03; f.color(['#d9b84a', '#e8cc70', '#c39f3a'][i % 3]).kind(K.hair).tube([[c[0] + sin(a) * 0.012, 1.295, c[2] + cos(a) * 0.012], [c[0] + sin(a) * k * 1.7, 1.24, c[2] + cos(a) * k * 1.7], [c[0] + sin(a) * k * 2.3, 1.295 - l, c[2] + cos(a) * k * 2.2]], [0.008, 0.0095, 0.002], { sides: 5 }); }
  },
  /** Two trunks, and neither the wrong one. */
  fork: (f) => {
    const S = stick(f, { top: 1.22 }); f.color(WOOD, 0.08).kind(K.wood); const A = [[0.055, 1.30, 0], [0.105, 1.42, 0], [0.115, 1.56, 0], [0.055, 1.72, 0.01]], B = [[-0.055, 1.29, 0], [-0.110, 1.40, 0.01], [-0.115, 1.53, 0.015], [-0.065, 1.65, 0]];
    branch(f, S, 1.16, A, 0.021, 8); branch(f, S, 1.16, B, 0.021, 8);
    // (The stone is held by a root from either side.)
    f.tube([[0.100, 1.40, 0], [0.062, 1.425, 0.012], [0.026, 1.452, 0.006]], [0.010, 0.009, 0.006], { sides: 5 }).tube([[-0.108, 1.40, 0.01], [-0.066, 1.42, -0.008], [-0.026, 1.452, -0.004]], [0.010, 0.009, 0.006], { sides: 5 }).tube([[0, 1.20, 0], [0.012, 1.33, -0.006], [0, 1.425, 0]], [0.014, 0.010, 0.007], { sides: 6 });
    jewel(f, 0.050, 1.49, '#e8b030'); for (const [at, way, l, c] of [[A[2], [1, 0.6, 0.2], 0.085, 0], [A[3], [-0.2, 1, 0.2], 0.09, 1], [B[2], [-1, 0.5, 0.3], 0.085, 2], [B[3], [0.3, 1, 0], 0.085, 0], [A[0], [0.9, -0.1, 0.5], 0.07, 2]]) leaf(f, at, way, l, ['#6f9a4a', '#84ab57', '#5a8540'][c]);
  },
  lantern: (f) => {
    const S = stick(f, { top: 1.62, color: DARK }), H = S.on(1.55); f.color('#3f3f48').kind(K.metal); f.at(H, null, (q) => q.lathe([[0.012, -0.03], [0.028, -0.02], [0.028, 0.02], [0.012, 0.03]], 10)); f.tube([H, [0.06, 1.66, 0], [0.13, 1.69, 0], [0.185, 1.655, 0], [0.19, 1.60, 0]], 0.010, { sides: 7 });
    f.at([0.19, 1.30, 0], null, (q) => {
      q.color('#ffb84a').kind(K.gem).lathe([[0, 0.012], [0.046, 0.04], [0.052, 0.12], [0.03, 0.18], [0.0, 0.20]], 10);
      q.color('#3f3f48').kind(K.metal).lathe([[0.0, -0.008], [0.070, -0.004], [0.072, 0.02], [0.0, 0.024]], 12).lathe([[0.0, 0.182], [0.076, 0.186], [0.072, 0.20], [0.026, 0.245], [0.012, 0.262], [0.0, 0.264]], 12);
      for (let i = 0; i < 4; i++) { const a = (i / 4 + 0.125) * TAU; q.tube([[sin(a) * 0.063, 0.008, cos(a) * 0.063], [sin(a) * 0.063, 0.192, cos(a) * 0.063]], 0.0065, { sides: 5 }); }
      q.at([0, 0.278, 0], null, (w) => w.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return [0, cos(a) * 0.024, sin(a) * 0.024]; }), 0.006, { sides: 5, cap: false }));
    });
  },
  /** Eight little heads on three hoops, all attending to the one in the middle. */
  heads: (f) => {
    stick(f, { top: 1.56, color: '#5a5a78' }); const Y = 1.56, R = 0.115; f.color(GOLD).kind(K.metal); loop(f, R, Y, 0.0085); loop(f, R, Y, 0.0085, [0, Math.PI / 2, 0]); loop(f, R, Y, 0.0085, [Math.PI / 2, 0, 0]);
    f.lathe([[0.014, 1.405], [0.034, 1.42], [0.034, 1.44], [0.014, 1.46]], 12); const c = ['#cf3b2a', '#2c6fb3', '#e5a51d', '#3c8a5c'];
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; f.color(c[i]).kind(K.gem).at([sin(a) * R, Y, cos(a) * R], null, (q) => q.ball(0.030, 0.030, 0.030, { fine: 9 })); const k = R * Math.SQRT1_2; f.color(c[(i + 2) % 4]).at([i % 2 ? 0 : k * (i ? -1 : 1), Y + k, i % 2 ? k * (i > 1 ? -1 : 1) : 0], null, (q) => q.ball(0.024, 0.024, 0.024, { fine: 8 })); }
    f.color('#f7f2e4').kind(K.gem).at([0, Y, 0], null, (q) => q.ball(0.046, 0.046, 0.046, { fine: 11 }));
  },
  anchor: (f) => {
    const S = stick(f, { top: 1.40, color: '#6a6a70', bend: 0.006 }), arc = (a) => [cos(a) * 0.165, 1.66 - sin(a) * 0.17, 0]; f.color('#5a6472').kind(K.metal).lathe([[0.016, 1.33], [0.032, 1.345], [0.032, 1.40], [0.020, 1.42]], 10).tube([[0, 1.36, 0], [0, 1.80, 0]], 0.0185, { sides: 8 });
    f.tube(Array.from({ length: 17 }, (_, i) => arc(0.10 + (i / 16) * (Math.PI - 0.2))), (t) => 0.013 + 0.009 * sin(Math.PI * t), { sides: 8 }); for (const m of [1, -1]) { const p = arc(m > 0 ? 0.10 : Math.PI - 0.10); f.at(p, [0, 0, m * -0.12], (q) => q.slab([[-0.045, -0.022], [0.045, -0.022], [0.0, 0.075]], 0.026)); }
    f.tube([[-0.095, 1.72, 0], [0.095, 1.72, 0]], 0.012, { sides: 7 }); for (const m of [1, -1]) f.at([m * 0.095, 1.72, 0], null, (q) => q.ball(0.018, 0.018, 0.018, { fine: 7 })); f.at([0, 1.835, 0], null, (q) => q.tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [sin(a) * 0.038, cos(a) * 0.038, 0]; }), 0.009, { sides: 6, cap: false }));
    f.color('#c8a86a', 0.1).kind(K.wood).tube(Array.from({ length: 57 }, (_, i) => { const y = 1.10 + i * 0.0042, c = S.on(y), a = i * 0.785, k = S.thick(y) * 1.04; return [c[0] + sin(a) * k, y, c[2] + cos(a) * k]; }), 0.010, { sides: 5 });
  },
  crystal: (f) => {
    stick(f, { top: 1.40, color: '#5a5a70' }); f.color(STEEL).kind(K.metal).lathe([[0.016, 1.29], [0.030, 1.31], [0.052, 1.38], [0.046, 1.405], [0.0, 1.40]], 10); for (let i = 0; i < 4; i++) { const a = (i / 4 + 0.125) * TAU; f.tube([[sin(a) * 0.040, 1.37, cos(a) * 0.040], [sin(a) * 0.066, 1.44, cos(a) * 0.066], [sin(a) * 0.044, 1.51, cos(a) * 0.044]], [0.009, 0.008, 0.003], { sides: 5 }); }
    for (const [x, z, h, tz, tx, r, c] of [[0, 0, 0.44, 0, 0, 0.038, '#8ad8c0'], [0.022, 0.008, 0.29, -0.34, 0.08, 0.028, '#6ab8d0'], [-0.022, 0.004, 0.31, 0.32, 0.05, 0.029, '#a8e8b8'], [0, -0.022, 0.25, 0.06, -0.34, 0.026, '#7ac8d8'], [0.004, 0.022, 0.22, -0.1, 0.38, 0.025, '#9ae0d0']]) f.color(c).kind(K.gem).at([x, 1.37, z], [tx, 0, tz], (q) => q.lathe([[r * 0.7, 0], [r, h * 0.2], [r * 0.9, h * 0.74], [0, h]], 6));
  },
  /** A dowser's. It pulls. */
  rod: (f) => {
    const S = stick(f, { top: 1.16, color: '#a08058', bend: 0.022 }); f.color('#a08058', 0.08).kind(K.wood); for (const m of [-1, 1]) { branch(f, S, 1.10, [[m * 0.045, 1.22, 0], [m * 0.095, 1.36, 0.005], [m * 0.135, 1.50, 0.015], [m * 0.150, 1.64, 0.02]], 0.021, 8); f.color('#6a4a30').kind(K.wood).at([m * 0.146, 1.60, 0.0185], [0, 0, m * -0.1], (q) => q.lathe([[0.004, -0.018], [0.016, -0.012], [0.016, 0.012], [0.004, 0.018]], 8)); f.color('#a08058'); }
    f.color('#4a8ac0').kind(K.gem); for (const m of [-1, 1]) { f.color('#8a9098').kind(K.metal).tube([[m * 0.148, 1.60, 0.03], [m * 0.150, 1.555, 0.045], [m * 0.150, 1.52, 0.046]], 0.0045, { sides: 5 }); f.color('#4a8ac0').kind(K.gem).at([m * 0.150, 1.475, 0.046], null, (q) => q.lathe([[0, -0.045], [0.024, -0.012], [0.018, 0.018], [0, 0.052]], 8)); }
  },
  gavel: (f) => {
    stick(f, { top: 1.56, color: DARK, bend: 0.006 }); f.color('#6a3a24', 0.06).kind(K.wood).at([0, 1.58, 0], [0, 0, Math.PI / 2], (q) => q.lathe([[0.0, -0.155], [0.052, -0.155], [0.070, -0.135], [0.070, -0.085], [0.052, -0.062], [0.056, 0], [0.052, 0.062], [0.070, 0.085], [0.070, 0.135], [0.052, 0.155], [0.0, 0.155]], 16));
    f.color(GOLD).kind(K.metal); for (const x of [-0.062, 0.062]) f.at([x, 1.58, 0], [0, 0, Math.PI / 2], (q) => q.lathe([[0.046, -0.014], [0.061, -0.009], [0.061, 0.009], [0.046, 0.014]], 16)); f.lathe([[0.016, 1.47], [0.031, 1.48], [0.034, 1.53], [0.016, 1.545]], 12);
  },
  coil: (f) => {
    stick(f, { top: 1.36, color: '#7a8490', bend: 0, knots: false }); f.color(STEEL).kind(K.metal).lathe([[0.016, 1.25], [0.036, 1.262], [0.036, 1.30], [0.016, 1.315]], 12);
    f.color('#b8743c').tube(Array.from({ length: 85 }, (_, i) => { const t = i / 84, a = t * 28, k = 0.082 * sin(Math.PI * Math.min(1, 0.10 + t * 0.93)) ** 0.6; return [sin(a) * k, 1.30 + t * 0.42, cos(a) * k]; }), 0.0095, { sides: 6 });
    f.color('#8fd8f0').kind(K.gem).lathe([[0, 1.32], [0.026, 1.40], [0.026, 1.62], [0, 1.76]], 8);
  },
  candle: (f) => {
    stick(f, { top: 1.36, color: '#8a6a4a', bend: 0.012 }); f.color(GOLD).kind(K.metal).lathe([[0.014, 1.27], [0.028, 1.285], [0.022, 1.32], [0.074, 1.352], [0.086, 1.380], [0.078, 1.384], [0.036, 1.366], [0.0, 1.366]], 16);
    f.color('#f4ecd8', 0.03).kind(K.paper).lathe([[0.036, 1.36], [0.035, 1.55], [0.031, 1.572], [0.018, 1.566], [0, 1.560]], 12, { wave: (a, t) => 1 + 0.05 * sin(a * 3 + t * 5) }); for (const [a, l] of [[0.6, 0.09], [2.9, 0.14], [4.6, 0.06]]) f.tube([[sin(a) * 0.031, 1.57, cos(a) * 0.031], [sin(a) * 0.037, 1.55, cos(a) * 0.037], [sin(a) * 0.036, 1.55 - l, cos(a) * 0.036]], [0.006, 0.009, 0.008], { sides: 6 });
    f.color('#3a3036').kind(K.wood).tube([[0, 1.555, 0], [0.002, 1.60, 0]], 0.0045, { sides: 5 }); f.color('#ffbe52').kind(K.gem).lathe([[0, 1.578], [0.021, 1.618], [0.017, 1.665], [0.007, 1.71], [0, 1.755]], 10, { shift: (t) => [0.012 * t * t, 0] });
  },
  /** It does not blink. */
  eye: (f) => {
    stick(f, { top: 1.48, color: '#3a3643' }); const lid = (s) => Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [(t - 0.5) * 0.33, 1.56 + s * 0.092 * sin(Math.PI * t) ** 0.8, 0]; });
    f.color(GOLD).kind(K.metal).lathe([[0.014, 1.38], [0.031, 1.39], [0.036, 1.43], [0.018, 1.475]], 12); f.tube(lid(1), (t) => 0.008 + 0.007 * sin(Math.PI * t), { sides: 7 }).tube(lid(-1), (t) => 0.008 + 0.007 * sin(Math.PI * t), { sides: 7 }); for (const m of [1, -1]) f.at([m * 0.165, 1.56, 0], null, (q) => q.ball(0.014, 0.014, 0.014, { fine: 7 })); for (const x of [-0.07, 0, 0.07]) f.tube([[x, 1.555 + 0.092 * sin(Math.PI * (x / 0.33 + 0.5)) ** 0.8, 0], [x * 1.35, 1.70 + (x ? 0 : 0.025), 0]], [0.009, 0.002], { sides: 5 });
    f.color('#f4efe0').kind(K.paper).at([0, 1.56, 0], null, (q) => q.ball(0.112, 0.088, 0.040, { fine: 14 })); for (const m of [1, -1]) { f.color('#c8503a').kind(K.gem).at([0, 1.56, 0.030 * m], null, (q) => q.ball(0.040, 0.040, 0.016, { fine: 12 })); f.color('#2a2028').kind(K.cloth).at([0, 1.56, 0.042 * m], null, (q) => q.ball(0.017, 0.022, 0.007, { fine: 8 })); }
  },
  brush: (f) => {
    stick(f, { top: 1.38, color: '#8a4a2c', bend: 0.004, r: 0.023, knots: false }); f.color(GOLD).kind(K.metal).lathe([[0.016, 1.31], [0.028, 1.32], [0.038, 1.35], [0.042, 1.45], [0.039, 1.475], [0.030, 1.48]], 16); for (const y of [1.37, 1.43]) f.lathe([[0.036, y - 0.006], [0.0445, y], [0.036, y + 0.006]], 16);
    f.color('#4a3224').kind(K.hair).lathe([[0.034, 1.465], [0.064, 1.56], [0.060, 1.66], [0.032, 1.78], [0.0, 1.88]], 18, { wave: (a, t) => 1 + 0.08 * sin(a * 9) * (1 - t) }); f.color('#2c6fb3').kind(K.hair).lathe([[0.0595, 1.64], [0.0635, 1.66], [0.050, 1.73], [0.026, 1.82], [0, 1.92]], 18, { wave: (a, t) => 1 + 0.10 * sin(a * 5 + 1) * (1 - t) });
    for (const [i, c] of ['#cf3b2a', '#e5a51d', '#3c8a5c'].entries()) { const a = i * 2.1; f.color(c).kind(K.brush).stroke([sin(a) * 0.066, 1.655, cos(a) * 0.066], [sin(a) * 0.022, 1.845, cos(a) * 0.022], 0.030, [sin(a), 0.35, cos(a)]); }
  },
};
export const staffForm = (name) => { const f = new Form(name.length * 7 + 3); STAVES[name](f); return f; };
/** Colors laid over a baked blade, by which item it is (items.js). */
const TINT = { ticketpunches: '#b8c0c8', snaketeeth: '#d8e0a8', keepsakes: '#e8c070', shivs: '#a8f0d8', sidechannels: '#a8d0f8', forkedtongues: '#f0a8e0', heatsink: '#a8c8e0', copyleft: '#f8d878', vow: '#e8c0b0', ploughshare: '#d8b890', pestle: '#e8e8f0', humanrated: '#f0c8a0', ballast: '#a8c0d0' };
const cache = new Map();
/** The thing called `name` ('sword', 'crook'…), ready for Figure.hold; `item` colors it. */
export function arm(renderer, name, item = null) {
  let made = cache.get(name);
  if (!made) {
    if (STAVES[name]) made = { mesh: renderer.mesh(staffForm(name).done(), { outline: false }), grip: { bottom: 0.80, top: 1.10 }, radius: 0.022, tip: 1.62, staff: true };
    else { const p = BAKED[name]; if (!p) throw new Error(`no arm is called ${name}`); made = { mesh: renderer.mesh(lay(unpack(p)), { outline: false }), grip: p.grip, radius: 0.016, tip: p.hi[1] }; }
    cache.set(name, made);
  }
  return item && TINT[item] ? { ...made, tint: [...[1, 3, 5].map((i) => parseInt(TINT[item].slice(i, i + 2), 16) / 255), 0] } : made;
}
export const ARM_NAMES = [...Object.keys(STAVES), ...Object.keys(BAKED)];
