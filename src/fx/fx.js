/**
 * Loose paint in motion: drops thrown, strokes drawn through the air, stains left on the ground, wet color on the page, and the shaking of
 * the table. Everything runs on the stage's own clock, so that a held blow holds all of it.
 */
import { PIGMENTS } from '../data/pigments.js';
import { add, clamp, lerp, lin, mul, smooth, sub, unit } from '../paint/math.js';

export const SHAPE = { wash: 0, dot: 1, splat: 2, dash: 3, glow: 4, ring: 5, leaf: 6, flake: 7, smoke: 8, bit: 9, star: 10 };
const TAU = Math.PI * 2, R = Math.random, spread = (v) => (R() - 0.5) * 2 * v, pickOf = (l) => l[Math.floor(R() * l.length)];
/** The colors a pigment is thrown in: itself, its shadow, its light. */
const pal = new Map();
export function colorsOf(pig) { if (!pal.has(pig)) { const p = PIGMENTS[pig] ?? { color: '#6a6a78', deep: '#33333e', light: '#d8d4cc' }; pal.set(pig, { main: lin(p.color), deep: lin(p.deep), light: lin(p.light) }); } return pal.get(pig); }
export const ALL = ['cad', 'gam', 'vir', 'cer', 'pay', 'tit'];
const col = (c) => (typeof c === 'string' ? lin(c) : c);

export class Fx {
  /** `ground(x, z)` is how high the land is. */
  constructor(renderer, ground) { this.r = renderer; this.ground = ground; this.bits = []; this.lines = []; this.tasks = []; this.shakes = 0; this.time = 0; this.flashes = null; this.gradeTo = [1, 1, 1]; this.grade = [1, 1, 1]; this.stainAt = null; this.splats = []; this.held = 0; this.more = 1; }

  // ———————————————————————————————————————————————— time
  /** Does `fn` after `delay` seconds. */
  after(delay, fn) { this.tasks.push({ at: this.time + delay, fn }); return this; }
  /** Calls `fn(t, dt)` each frame for `life` seconds, t going 0 to 1; resolves when done. */
  during(life, fn, delay = 0) { return new Promise((done) => this.tasks.push({ at: this.time + delay, life, run: fn, done })); }
  wait(s) { return new Promise((done) => this.tasks.push({ at: this.time + s, fn: done })); }
  /** Holds everything still for a moment, as a blow lands. */
  hold(s) { this.held = Math.max(this.held, s); return this; }
  shake(v) { this.shakes = Math.max(this.shakes, v); this.felt?.(v); return this; }
  /** Leans the whole page toward a color. */
  tint(c = [1, 1, 1]) { this.gradeTo = c; return this; }

  // ———————————————————————————————————————————————— drops
  /** One drop. `o`: v, r (or r0, r1), life, color, alpha, shape, light, g (falls), drag, spin, swirl, home (drawn toward), stretch, delay, stain. */
  bit(p, o) { if (this.bits.length > 2600) return this; this.bits.push({ p: p.slice(), v: [0, 0, 0], r0: o.r ?? 0.1, r1: o.r ?? 0.1, life: 1, alpha: 0.9, shape: 0, light: false, g: 0, drag: 0.6, spin: 0, turn: R() * TAU, seed: R() * 50, stretch: 0, delay: 0, age: 0, ...o, color: col(o.color ?? '#333333') }); return this; }
  /** `n` drops thrown from `p`. `o.speed`, `o.up`, `o.spread` (round where they start); the rest as `bit`, each a function if it is to vary. */
  burst(p, n, o = {}) {
    n = Math.round(n * this.more);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, u = spread(1), c = Math.sqrt(1 - u * u), s = (o.speed ?? 2) * (0.35 + 0.65 * R()), d = o.flat ? [Math.cos(a), 0.12 * R(), Math.sin(a)] : [c * Math.cos(a), u, c * Math.sin(a)], q = o.spread ?? 0.1, val = (k, e) => (typeof o[k] === 'function' ? o[k](i / n) : o[k] ?? e);
      this.bit([p[0] + spread(q), p[1] + spread(o.tall ?? q), p[2] + spread(q)], { ...o, v: o.dir ? add(mul(o.dir, s), mul(d, s * (o.cone ?? 0.35))) : [d[0] * s, d[1] * s + (o.up ?? 0), d[2] * s], r0: val('r0', undefined) ?? val('r', 0.1) * (0.5 + R()), r1: val('r1', undefined) ?? val('r', 0.1) * (0.4 + R() * 0.9), life: val('life', 0.8) * (0.6 + 0.7 * R()), color: Array.isArray(o.colors) ? col(pickOf(o.colors)) : val('color', '#333333'), delay: val('delay', 0), spin: spread(o.spin ?? 0), alpha: val('alpha', 0.9), shape: Array.isArray(o.shape) ? pickOf(o.shape) : o.shape ?? 0 });
    }
    return this;
  }
  /** A splash of `pig` at `p`: a wash that spreads, drops thrown out of it, and lights on top. */
  splash(p, pig, size = 1, { n = 26, up = 2.2, glow = true } = {}) {
    const c = colorsOf(pig), white = pig === 'tit';
    this.bit(p, { color: white ? c.deep : c.main, r0: 0.25 * size, r1: 1.05 * size, life: 0.75, shape: SHAPE.splat, alpha: white ? 0.45 : 0.8, drag: 1 });
    this.bit(p, { color: c.deep, r0: 0.15 * size, r1: 0.7 * size, life: 0.55, shape: SHAPE.wash, alpha: white ? 0.3 : 0.5 });
    this.burst(p, n * size ** 0.5, { colors: white ? ['#e8d8a8', c.light, c.deep] : [c.main, c.deep, c.main], r: 0.09 * size, speed: 4.2 * size ** 0.5, up, g: 9, life: 0.85, shape: [0, 0, 2], stretch: 0.8, alpha: 0.95, stain: 0.5 });
    if (glow) this.burst(p, 9 * size ** 0.5, { color: c.light, r: 0.07 * size, speed: 3.2, up: up * 0.6, g: 4, life: 0.6, light: true, shape: [4, 10] });
    return this;
  }
  /** What is left of it on the ground. */
  /** (Red on the ground lies down orange: it is paint, and nobody should wonder.) */
  stain(p, pig, size = 0.8, alpha = 1) { if (pig === 'cad') pig = '#f08a3c'; this.splats.push([[p[0], 0, p[2]], size, typeof pig === 'string' && PIGMENTS[pig] ? (pig === 'tit' ? colorsOf(pig).deep : colorsOf(pig).main) : col(pig), pig === 'tit' ? alpha * 0.35 : alpha]); return this; }

  // ———————————————————————————————————————————————— strokes
  /**
   * A stroke along `path(t)` (0 to 1): drawn in over `draw` seconds, held `hold`, let go over `fade`. With `tail` only that much of it is ever wet, so it
   * flies as a comet does. `width(t)` or a number; `sway(t, age)` moves it once drawn. Returns when it is all drawn.
   */
  stroke(path, { color = '#333333', width = 0.1, draw = 0.3, hold = 0.1, fade = 0.4, tail = 0, light = false, n = 34, delay = 0, seed = R() * 9, ease = (t) => t, taper = 1, alpha = 1 } = {}) {
    const l = { path, color: col(color), width: typeof width === 'function' ? width : (t) => width * (taper ? Math.sin(Math.PI * clamp(0.06 + t * 0.92)) ** (0.55 * taper) : 1), draw, hold, fade, tail, light, n, age: -delay, seed, ease, alpha }; this.lines.push(l);
    return this.wait(delay + draw);
  }
  /** A stroke from `a` to `b`, bowed by `bow` ([x, y, z] at its middle). */
  arc(a, b, bow = [0, 1, 0], o = {}) { return this.stroke((t) => { const k = 4 * t * (1 - t); return [lerp(a[0], b[0], t) + bow[0] * k, lerp(a[1], b[1], t) + bow[1] * k, lerp(a[2], b[2], t) + bow[2] * k]; }, o); }
  /** A ring round `p` lying on the land, `r(t)` wide; goes with what it is laid on. */
  ring(p, r, o = {}) { const from = o.from ?? R() * TAU, y = o.y ?? 0.06, flat = o.flat; return this.stroke((t) => { const a = from + t * TAU * (o.turns ?? 1.02), q = typeof r === 'function' ? r(t) : r, x = p[0] + Math.cos(a) * q, z = p[2] + Math.sin(a) * q; return [x, (flat ? p[1] : this.ground(x, z)) + y + (o.rise ?? 0) * t, z]; }, { n: 60, ...o }); }
  /** A jagged stroke from `a` to `b`. */
  bolt(a, b, o = {}) { const n = o.kinks ?? 9, w = o.wild ?? 0.5, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, e = i === 0 || i === n ? 0 : 1; return [lerp(a[0], b[0], t) + spread(w) * e, lerp(a[1], b[1], t) + spread(w * 0.4) * e, lerp(a[2], b[2], t) + spread(w) * e]; }); this.stroke((t) => { const q = t * n, i = Math.min(n - 1, Math.floor(q)), f = q - i; return add(pts[i], mul(sub(pts[i + 1], pts[i]), f)); }, { n: n * 4, draw: 0.08, hold: 0.10, fade: 0.28, width: 0.14, ...o }); return pts; }

  // ———————————————————————————————————————————————— the page itself
  /** Throws wet paint on the page where `p` is seen (or at [x, y] of it, 0 to 1), and pushes it about. */
  wet(p, pig, size = 0.05, amount = 0.8, push = null) {
    const f = this.r.fluid; if (!f.on || this.dry) return this; const q = p.length === 3 ? this.r.project(p) : { x: p[0], y: p[1] }; if (!q || q.x < -0.2 || q.x > 1.2 || q.y < -0.2 || q.y > 1.2) return this;
    const c = PIGMENTS[pig]; f.splat(q.x, q.y, size, c ? (pig === 'tit' ? '#fff6e0' : c.color) : pig, pig === 'tit' ? 0 : amount, pig === 'tit' ? amount * 0.8 : 0); if (push) f.push(q.x, q.y, size * 1.4, push[0], push[1]); return this;
  }
  /** Wet paint flung outward from where `p` is seen. */
  fling(p, pig, n = 6, size = 0.03, reach = 0.16, force = 2.2) { const q = this.r.project(p); if (!q) return this; const k = this.r.size.h / this.r.size.w; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R(), d = reach * (0.3 + 0.8 * R()), c = Math.cos(a), s = Math.sin(a); this.wet([q.x + c * d * k, q.y + s * d], pig, size * (0.5 + R()), 0.75, [c * force, s * force]); } return this; }

  // ———————————————————————————————————————————————— each frame
  step(dt) {
    if (this.held > 0) { this.held -= dt; dt *= 0.06; }
    this.time += dt; this.dt = dt; this.shakes *= Math.exp(-6 * dt); if (this.shakes < 0.002) this.shakes = 0;
    for (let a = 0; a < 3; a++) this.grade[a] += (this.gradeTo[a] - this.grade[a]) * Math.min(1, dt * 5);
    const due = this.tasks.filter((t) => t.at <= this.time); if (due.length) { this.tasks = this.tasks.filter((t) => t.at > this.time || t.life); for (const t of due) { if (t.fn) t.fn(); else { const k = clamp((this.time - t.at) / t.life); t.run(k, dt); if (k >= 1) { this.tasks.splice(this.tasks.indexOf(t), 1); t.done(); } } } }
    let n = 0;
    for (const b of this.bits) {
      if (b.delay > 0) { b.delay -= dt; this.bits[n++] = b; continue; }
      b.age += dt; if (b.age >= b.life) continue;
      if (b.home) { const d = sub(typeof b.home === 'function' ? b.home() : b.home, b.p), k = (b.pull ?? 9) * dt * (0.3 + b.age * 2); b.v[0] += d[0] * k; b.v[1] += d[1] * k; b.v[2] += d[2] * k; }
      if (b.swirl) { const [cx, cz, w] = b.swirl, x = b.p[0] - cx, z = b.p[2] - cz; b.v[0] += -z * w * dt; b.v[2] += x * w * dt; }
      b.v[1] -= b.g * dt; const k = Math.exp(-b.drag * dt); b.v[0] *= k; b.v[1] *= k; b.v[2] *= k; b.p[0] += b.v[0] * dt; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt; b.turn += b.spin * dt;
      if (b.sway) { b.p[0] += Math.sin(b.age * 5 + b.seed) * b.sway * dt; b.p[2] += Math.cos(b.age * 4 + b.seed) * b.sway * dt; }
      if (b.g > 0 && b.v[1] < 0) { const y = this.ground(b.p[0], b.p[2]); if (b.p[1] < y + 0.03) { if (b.stain && R() < b.stain) this.splats.push([[b.p[0], 0, b.p[2]], b.r0 * 2.6, b.color, 0.8]); if (!b.stays) continue; b.p[1] = y + 0.03; b.v = [0, 0, 0]; b.g = 0; } }
      this.bits[n++] = b;
    }
    this.bits.length = n;
    this.lines = this.lines.filter((l) => (l.age += dt) < l.draw + l.hold + l.fade);
  }
  draw() {
    const r = this.r;
    for (const b of this.bits) { if (b.delay > 0) continue; const t = b.age / b.life, size = lerp(b.r0, b.r1, 1 - (1 - t) ** 2.2), a = b.alpha * Math.min(1, t * 12) * (1 - smooth((t - 0.55) / 0.45)), s = b.stretch ? Math.min(2.2, Math.hypot(...b.v) * 0.12 * b.stretch) : 0; (b.light ? r.light : r.drop)(b.p, size, b.color, a, b.shape, b.seed, b.turn, t, s ? unit(b.v) : size > 0.4 ? [1, (b.floor ??= this.ground(b.p[0], b.p[2])), 0] : null, s); }
    for (const l of this.lines) {
      if (l.age < 0) continue; const d = l.ease(clamp(l.age / l.draw)), out = clamp((l.age - l.draw - l.hold) / l.fade), hi = l.tail ? Math.min(1, d * (1 + l.tail)) : d, lo = l.tail ? clamp(d * (1 + l.tail) - l.tail) : 0; if (hi - lo < 0.004) continue;
      const pts = []; for (let i = 0; i < l.n; i++) { const p = l.path(lerp(lo, hi, i / (l.n - 1)), l.age); if (p) pts.push(p); }
      const A = (1 - out) * l.alpha; r.ribbon(pts, { width: (t) => (l.tail ? l.width(lerp(0.0, 0.94, t)) * (0.2 + 0.8 * t) : l.width(lerp(lo, hi, t))) * (l.light ? 1 - out * 0.8 : 1), alpha: () => A, color: l.color, seed: l.seed, light: l.light });
    }
  }
  /** Lays the new stains on the ground's map ([x, z, size, on]); before the picture is drawn. */
  lay(at) { if (!this.splats.length) return; for (const [p, s, c, a] of this.splats.splice(0, 200)) this.r.splat(p, s, c, a); this.r.stain(at); }
  get still() { return !this.bits.length && !this.lines.length && !this.tasks.length; }
  clear() { this.bits = []; this.lines = []; this.tasks = []; this.splats = []; this.shakes = 0; this.held = 0; this.gradeTo = [1, 1, 1]; }
}
export { TAU, add, clamp, col, lerp, lin, mul, smooth, spread, sub, unit };
