/**
 * Building things by hand: a form is triangles laid down a shape at a time, each in the color, wash (paint/shaders.js's WASHES) and bone
 * it was in when it was laid. Everything in the world that is not Paint Guy or his weapons is made with this.
 */
import { add, clamp, cross, hash, mul, random, rgb, sub, unit } from './math.js';
import { lay } from './unpack.js';

export const K = { cloth: 0, rough: 1, skin: 2, head: 3, wood: 4, stone: 5, metal: 6, leaf: 7, brush: 8, fold: 9, ink: 10, gem: 11, ground: 12, paper: 13, hair: 14, ghost: 15 };
const TAU = Math.PI * 2;
/** A smooth way through the points of a profile, `n` steps to each. */
const rounded = (p, n) => { const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)).map((v, q) => (q ? v : Math.max(0, v)))); } } out.push(p[p.length - 1]); return out; };

export class Form {
  constructor(seed = 1) {
    this.P = []; this.N = []; this.C = []; this.M = []; this.U = []; this.B = []; this.W = []; this.I = [];
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.stack = [];
    this.rand = random(seed); this.seed = seed;
    this.c = [1, 1, 1]; this.k = K.cloth; this.s = 255; this.b = 0; this.sway = 0; this.root = 0; this.vary = 0;
    /** How much rounder than asked balls, tubes and turned things come out. */
    this.finer = 1;
  }
  get count() { return this.P.length / 3; }

  // ———————————— what the next shape is laid in
  color(c, vary = this.vary) { this.c = rgb(c); this.s = 255; this.vary = vary; return this; }
  kind(k) { this.k = typeof k === 'string' ? K[k] : k; return this; }
  slot(s) { this.s = s; return this; }
  bone(b) { this.b = b; return this; }
  /** How much the wind moves what is laid next; growing from nothing at the ground to all of it at `root` high, so that what is rooted stays so. */
  give(v, root = 0) { this.sway = v; this.root = root; return this; }
  push() { this.stack.push(this.m.slice()); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  /** Runs `make` in a frame of its own. */
  at(p, turn, make, scale = 1) { this.push().move(...p); if (turn) this.turn(...turn); if (scale !== 1) this.size(...(typeof scale === 'number' ? [scale, scale, scale] : scale)); make(this); return this.pop(); }
  by(B) { const A = this.m, o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c] + (c === 3 ? A[r * 4 + 3] : 0); this.m = o; return this; }
  move(x = 0, y = 0, z = 0) { return this.by([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); }
  size(x, y = x, z = x) { return this.by([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); }
  turn(x = 0, y = 0, z = 0) {
    if (y) { const c = Math.cos(y), s = Math.sin(y); this.by([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]); }
    if (x) { const c = Math.cos(x), s = Math.sin(x); this.by([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); }
    if (z) { const c = Math.cos(z), s = Math.sin(z); this.by([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); }
    return this;
  }

  // ———————————— one vertex
  v(p, n, u = 0, w = 0, more = null) {
    const m = this.m, [x, y, z] = p;
    this.P.push(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]);
    // (Normals by the matrix's cofactors, so that a squashed ball is lit as one.)
    const a = m[5] * m[10] - m[6] * m[9], b = m[6] * m[8] - m[4] * m[10], c = m[4] * m[9] - m[5] * m[8], d = m[2] * m[9] - m[1] * m[10], e = m[0] * m[10] - m[2] * m[8], f = m[1] * m[8] - m[0] * m[9], g = m[1] * m[6] - m[2] * m[5], h = m[2] * m[4] - m[0] * m[6], i = m[0] * m[5] - m[1] * m[4];
    this.N.push(...unit([a * n[0] + b * n[1] + c * n[2], d * n[0] + e * n[1] + f * n[2], g * n[0] + h * n[1] + i * n[2]]));
    const q = this.vary ? 1 + (this.rand() - 0.5) * this.vary : 1, col = more?.color ? rgb(more.color) : this.c;
    this.C.push(clamp(col[0] * q), clamp(col[1] * q), clamp(col[2] * q), more?.a ?? 1);
    this.M.push(this.s, this.k, clamp((more?.give ?? 1) * this.sway * (this.root ? clamp(this.P[this.P.length - 2] / this.root) : 1)) * 255, 255);
    this.U.push(u, w); this.B.push(more?.bone ?? this.b, 0, 0, 0); this.W.push(1, 0, 0, 0);
    return this.P.length / 3 - 1;
  }
  tri(a, b, c) { this.I.push(a, b, c); return this; }
  quad(a, b, c, d) { this.I.push(a, b, c, a, c, d); return this; }
  /** A flat face through points `p` (counterclockwise seen from in front). */
  face(p, uv = null) { const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))), i = p.map((q, k) => this.v(q, n, uv?.[k]?.[0] ?? 0, uv?.[k]?.[1] ?? 0)); for (let k = 2; k < p.length; k++) this.tri(i[0], i[k - 1], i[k]); return this; }

  // ———————————— shapes
  /** A box, its middle at the origin (or `foot`, its underside), its corners knocked a little out of true by `wob`. `taper` narrows its top. */
  box(w, h, d, { foot = true, wob = 0.02, taper = 1, skew = 0 } = {}) {
    const y0 = foot ? 0 : -h / 2, y1 = y0 + h, j = () => (this.rand() - 0.5) * 2 * wob * Math.min(w, h, d, 1.2), P = [];
    for (const y of [y0, y1]) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const t = y === y1 ? taper : 1; P.push([(x * w * t) / 2 + j() + (y === y1 ? skew : 0), y + j(), (z * d * t) / 2 + j()]); }
    const [a, b, c, e, A, B, C, E] = P;
    return this.face([e, c, C, E]).face([b, a, A, B]).face([c, b, B, C]).face([a, e, E, A]).face([E, C, B, A]).face([a, b, c, e]);
  }
  /** A profile ([radius, y] from the foot up) turned round y; `deep` squashes it front to back, `wave(angle, t)` scales the radius; `round`: no corners in it. */
  lathe(rows, sides = 14, { deep = 1, wave = null, arc = TAU, from = 0, cap = false, shift = null, round = false } = {}) {
    if (sides > 6) sides = Math.round(sides * this.finer); if (round) rows = rounded(rows, 4);
    const base = this.count, n = rows.length, around = (s) => from + (s / sides) * arc;
    const pt = (r, s) => { const a = around(s), k = (rows[r][0]) * (wave ? wave(a, r / (n - 1)) : 1), o = shift ? shift(r / (n - 1)) : [0, 0]; return [Math.sin(a) * k + o[0], rows[r][1], Math.cos(a) * k * deep + o[1]]; };
    for (let r = 0; r < n; r++) for (let s = 0; s <= sides; s++) {
      const up = sub(pt(Math.min(n - 1, r + 1), s), pt(Math.max(0, r - 1), s)), round = sub(pt(r, s + 0.5), pt(r, s - 0.5));
      let nor = cross(round, up); if (Math.hypot(...nor) < 1e-9) nor = [0, rows[r][1] > rows[0][1] ? 1 : -1, 0];
      this.v(pt(r, s), unit(nor), s / sides, r / (n - 1));
    }
    const R = sides + 1;
    for (let r = 0; r < n - 1; r++) for (let s = 0; s < sides; s++) { const a = base + r * R + s; this.quad(a, a + 1, a + R + 1, a + R); }
    if (cap) for (const [r, d] of [[0, -1], [n - 1, 1]]) { if (rows[r][0] < 1e-4) continue; const c = this.v([shift?.(r / (n - 1))[0] ?? 0, rows[r][1], shift?.(r / (n - 1))[1] ?? 0], [0, d, 0]), ring = []; for (let s = 0; s <= sides; s++) ring.push(this.v(pt(r, s), [0, d, 0])); for (let s = 0; s < sides; s++) d > 0 ? this.tri(c, ring[s], ring[s + 1]) : this.tri(c, ring[s + 1], ring[s]); }
    return this;
  }
  /** A ball rx × ry × rz; `lumpy` knocks it out of round; `bump(dir)` scales it. */
  ball(rx, ry = rx, rz = rx, { fine = 10, lumpy = 0, bump = null, from = -1, to = 1 } = {}) {
    fine = Math.round(fine * this.finer);
    const base = this.count, rows = Math.max(3, Math.round(fine * 0.75)), s0 = this.rand() * 99;
    const pt = (r, s) => { const lat = Math.asin(clamp(from + ((to - from) * r) / rows, -1, 1)), a = (s / fine) * TAU, d = [Math.cos(lat) * Math.sin(a), Math.sin(lat), Math.cos(lat) * Math.cos(a)]; const k = (lumpy ? 1 + lumpy * (Math.sin(d[0] * 4.1 + s0) * Math.cos(d[1] * 3.7 + s0 * 2) + Math.sin(d[2] * 5.3 + s0 * 3) * 0.6) : 1) * (bump ? bump(d) : 1); return [[d[0] * rx * k, d[1] * ry * k, d[2] * rz * k], [d[0] / rx, d[1] / ry, d[2] / rz]]; };
    for (let r = 0; r <= rows; r++) for (let s = 0; s <= fine; s++) { const [p, n] = pt(r, s); this.v(p, unit(n), s / fine, r / rows); }
    const R = fine + 1;
    for (let r = 0; r < rows; r++) for (let s = 0; s < fine; s++) { const a = base + r * R + s; this.quad(a, a + 1, a + R + 1, a + R); }
    return this;
  }
  /** A tube along `points`, `radii` thick (a number, a list, or a function of t); `flat` squashes it, `bones` gives each point's bone. */
  tube(points, radii, { sides = 7, flat = 1, bones = null, cap = true } = {}) {
    if (sides > 5) sides = Math.round(sides * this.finer);
    const base = this.count, n = points.length, R = sides + 1, rad = (i) => (typeof radii === 'function' ? radii(i / (n - 1)) : Array.isArray(radii) ? radii[i] : radii);
    let u = null;
    for (let i = 0; i < n; i++) {
      const w = unit(sub(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]));
      if (!u) u = unit(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w));
      u = unit(sub(u, mul(w, u[0] * w[0] + u[1] * w[1] + u[2] * w[2])));
      const q = cross(w, u), r = rad(i);
      for (let s = 0; s <= sides; s++) { const a = (s / sides) * TAU, c = Math.cos(a), d = Math.sin(a) * flat; this.v(add(points[i], add(mul(u, c * r), mul(q, d * r))), unit(add(mul(u, c), mul(q, d / (flat * flat || 1)))), i / (n - 1), s / sides, bones ? { bone: bones[i] } : null); }
    }
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) { const a = base + i * R + s; this.quad(a, a + 1, a + R + 1, a + R); }
    if (cap) for (const [i, d] of [[0, -1], [n - 1, 1]]) { if (rad(i) < 0.002) continue; const w = mul(unit(sub(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)])), d), c = this.v(points[i], w, 0, 0, bones ? { bone: bones[i] } : null), o = base + i * R; for (let s = 0; s < sides; s++) d > 0 ? this.tri(c, o + s, o + s + 1) : this.tri(c, o + s + 1, o + s); }
    return this;
  }
  /** A flat shape (points [x, y], counterclockwise) with `deep` thickness along z. */
  slab(shape, deep = 0.1) {
    const f = shape.map(([x, y]) => [x, y, deep / 2]), b = shape.map(([x, y]) => [x, y, -deep / 2]).reverse();
    this.face(f).face(b);
    for (let i = 0; i < shape.length; i++) { const j = (i + 1) % shape.length, [a, c] = [shape[i], shape[j]]; this.face([[a[0], a[1], deep / 2], [a[0], a[1], -deep / 2], [c[0], c[1], -deep / 2], [c[0], c[1], deep / 2]]); }
    return this;
  }
  /** A sheet `fn(u, v)` (each 0 to 1), seen from both sides. `give(u, v)` is how free of what it hangs from each part of it is. */
  sheet(fn, nu = 6, nv = 8, { bone = null, give = null } = {}) {
    const base = this.count, e = 0.02;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, n = unit(cross(sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e))))); this.v(fn(u, v), n, u, v, bone || give ? { bone: bone?.(u, v), give: give?.(u, v) } : null); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; this.quad(a, a + 1, a + nu + 2, a + nu + 1); }
    return this;
  }
  /** A dab of the brush `s` across at `p`, lit as a surface facing `n`; it turns to the eye. */
  dab(p, s, n = [0, 1, 0], color = null) {
    const was = this.k, a = this.rand(), wide = s * (0.85 + 0.4 * this.rand()), tall = s * (0.75 + 0.35 * this.rand()); this.k = K.leaf;
    const i = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => this.v(p, n, x * wide, y * tall, { a, color }));
    this.k = was; return this.quad(...i);
  }
  /** One stroke of the brush through all of `points`, `w` wide, lying on whatever faces `n` (one way, or one for each point). */
  line(points, w, n = [0, 0, 1]) {
    const was = this.k; this.k = K.brush; const base = this.count, last = points.length - 1, many = Array.isArray(n[0]);
    for (let i = 0; i <= last; i++) { const t = i / last, q = many ? n[i] : n, side = unit(cross(q, sub(points[Math.min(last, i + 1)], points[Math.max(0, i - 1)]))), r = (w / 2) * (0.55 + 0.45 * Math.sin(Math.PI * (0.15 + 0.8 * t))); this.v(add(points[i], mul(side, -r)), unit(q), t, 0); this.v(add(points[i], mul(side, r)), unit(q), t, 1); }
    for (let i = 0; i < last; i++) { const o = base + i * 2; this.quad(o, o + 2, o + 3, o + 1); }
    this.k = was; return this;
  }
  /** A brush stroke lying on a form: from `a` to `b`, `w` wide, facing `n`. */
  stroke(a, b, w, n = [0, 0, 1], bend = 0) {
    const was = this.k; this.k = this.k === K.fold ? K.fold : K.brush;
    const along = sub(b, a), side = unit(cross(n, along)), base = this.count, N = 5;
    for (let i = 0; i <= N; i++) { const t = i / N, p = add(add(a, mul(along, t)), mul(side, bend * Math.sin(Math.PI * t))), r = (w / 2) * (0.55 + 0.45 * Math.sin(Math.PI * (0.15 + 0.8 * t))); this.v(add(p, mul(side, -r)), n, t, 0); this.v(add(p, mul(side, r)), n, t, 1); }
    for (let i = 0; i < N; i++) { const o = base + i * 2; this.quad(o, o + 2, o + 3, o + 1); }
    this.k = was; return this;
  }
  /** Takes in another form's triangles, as they lie. */
  take(o) { const base = this.count; for (const k of ['P', 'N', 'C', 'M', 'U', 'B', 'W']) for (const v of o[k]) this[k].push(v); for (const i of o.I) this.I.push(i + base); return this; }
  /** Knocks every vertex about a little, by where it is. */
  rough(amount, grain = 3) { for (let i = 0; i < this.P.length; i += 3) for (let a = 0; a < 3; a++) this.P[i + a] += (hash(Math.round(this.P[i] * grain * 10), Math.round(this.P[i + 1] * grain * 10), Math.round(this.P[i + 2] * grain * 10) + a * 77) - 0.5) * amount; return this; }

  done() {
    const count = this.count;
    return lay({ count, position: this.P, normal: Int8Array.from(this.N, (v) => v * 127), color: Uint8Array.from(this.C, (v) => Math.round(v * 255)), mat: Uint8Array.from(this.M), uv: this.U, bone: Uint8Array.from(this.B), weight: Uint8Array.from(this.W, (v) => Math.round(v * 255)), index: count < 65536 ? Uint16Array.from(this.I) : Uint32Array.from(this.I) });
  }
}
