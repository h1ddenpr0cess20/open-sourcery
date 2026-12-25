/**
 * How skirts, robes and coat tails hang: twelve panels round his hips, each hinged at the waist and again at the knee, that hang straight down
 * till a leg pushes them out, and fall back when it goes. A cape is kept outside them. So a leg never goes through what he wears, however he runs,
 * kneels or sits. All in his own space, on 3×4 matrices, rest to posed, as his bones are.
 */
import { add, cross, dot, mul, sub, unit } from '../paint/math.js';

const TAU = Math.PI * 2, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), smooth = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
export const PANELS = 12, WAIST = 0.98, KNEE = 0.52, HEM = 0.12;
/** The first of the panels' bones in a figure's row of matrices (after his own bones, and his palette), and how many matrices a row has. */
export const FIRST = 86, MATRICES = FIRST + PANELS * 2;
const ring = (y, x, z) => Array.from({ length: PANELS }, (_, i) => { const a = (i / PANELS) * TAU; return [Math.sin(a) * x, y, Math.cos(a) * z]; });
const HALF = Math.tan(TAU / PANELS / 2), W = ring(WAIST, 0.172, 0.138), N = ring(KNEE, 0.250, 0.200), H = ring(HEM, 0.310, 0.250), OUT = ring(0, 1, 1), angle = (a, b, n) => Math.atan2(dot(sub(b, a), n), a[1] - b[1]);
const UP = W.map((w, i) => ({ long: Math.hypot(...sub(N[i], w)), rest: angle(w, N[i], OUT[i]) })), LOW = N.map((k, i) => ({ long: Math.hypot(...sub(H[i], k)), rest: angle(k, H[i], OUT[i]) }));

/** The bones and weights that make a point of cloth at (x, y, z) hang on the panels: [[bone, weight]…], `hips` the bone it hangs from. */
export function hung(x, y, z, hips) {
  const a = ((Math.atan2(x / 0.31, z / 0.25) / TAU) * PANELS + PANELS) % PANELS, i = Math.floor(a) % PANELS, u = a - Math.floor(a), j = (i + 1) % PANELS, own = 1 - smooth((WAIST + 0.02 - y) / 0.08), low = smooth((KNEE + 0.06 - y) / 0.12);
  if (own > 0) return [[hips, own], [FIRST + i, (1 - own) * (1 - u)], [FIRST + j, (1 - own) * u]].filter(([, w]) => w > 0.001);
  return [[FIRST + i, (1 - low) * (1 - u)], [FIRST + j, (1 - low) * u], [FIRST + PANELS + i, low * (1 - u)], [FIRST + PANELS + j, low * u]].filter(([, w]) => w > 0.001);
}

const at = (M, o, p) => [M[o] * p[0] + M[o + 1] * p[1] + M[o + 2] * p[2] + M[o + 3], M[o + 4] * p[0] + M[o + 5] * p[1] + M[o + 6] * p[2] + M[o + 7], M[o + 8] * p[0] + M[o + 9] * p[1] + M[o + 10] * p[2] + M[o + 11]];
const way = (M, o, v) => [M[o] * v[0] + M[o + 1] * v[1] + M[o + 2] * v[2], M[o + 4] * v[0] + M[o + 5] * v[1] + M[o + 6] * v[2], M[o + 8] * v[0] + M[o + 9] * v[1] + M[o + 10] * v[2]];
/** How far from hanging straight a thing `long` hinged at the origin must swing to pass a ball of radius `r` at (out, down). */
function past(out, down, r, long) {
  const D = Math.hypot(out, down); if (D >= long + r || r <= 0) return -9;
  return Math.atan2(out, down) + (D * D > long * long + r * r ? Math.acos(clamp((D * D + long * long - r * r) / (2 * D * long), -1, 1)) : Math.asin(clamp(r / D, 0, 1)));
}
/** `a` changed as little as will keep the far end of a thing `long`, hinged at height `y`, above the ground. `dy`, `ny`: how much down and out go up. */
function above(a, y, long, dy, ny) {
  const A = Math.hypot(dy, ny); if (A < 1e-3) return a; const C = (0.02 - y) / (long * A); if (C <= -1) return a; const f = Math.atan2(ny, dy), e = Math.atan2(Math.sin(a - f), Math.cos(a - f)), most = Math.acos(clamp(C, -1, 1)); return Math.abs(e) <= most ? a : a + (Math.sign(e) * most - e);
}

export class Drape {
  constructor(k) {
    this.k = k; this.up = UP.map((q) => q.rest); this.low = LOW.map((q) => q.rest); this.knees = N.map((q) => q.slice()); this.first = true; const i = (n) => k.index.get(n), P = (n) => k.pivots[i(n)];
    this.hips = i('hips') * 12; this.capes = ['cape2', 'cape3'].map((n) => ({ o: i(n) * 12, p: P(n) }));
    // His legs, as balls: [bone, where at rest, radius].
    this.balls = ['L', 'R'].flatMap((S) => {
      const m = S === 'L' ? 1 : -1, out = [], go = (a, b, r0, r1, from, n) => { for (let j = 0; j < n; j++) { const t = from + ((1 - from) * j) / (n - 1), p = P(a + S), q = P(b + S); out.push([i(a + S) * 12, p.map((v, c) => v + (q[c] - v) * t), r0 + (r1 - r0) * t]); } };
      go('thigh', 'shin', 0.088, 0.070, 0.2, 6); go('shin', 'foot', 0.070, 0.056, 0.1, 6); const foot = i(`foot${S}`) * 12; out.push([foot, [0.095 * m, 0.055, -0.065], 0.050], [foot, [0.105 * m, 0.045, 0.03], 0.052], [i(`toes${S}`) * 12, [0.122 * m, 0.036, 0.105], 0.044]); return out;
    });
  }
  /** Hangs it all on the pose `M` (his bones' matrices), and writes the panels' matrices after them. `wind` [x, z]: how far his going swings things; `cape`: whether he has one. */
  hang(M, dt, wind, cape) {
    const o = this.hips, down0 = way(M, o, [0, -1, 0]), g = 0.75 * smooth((-down0[1] - 0.25) / 0.5), d = unit(add(mul(unit(down0), 1 - g), [0, -g, 0])), balls = this.balls.map(([b, p, r]) => [at(M, b, p), r]), up = [], low = [], F = [];
    // (A leg between two panels is kept behind the cloth between them, which is farther from both the farther out it is.)
    const need = (w, n, t, long, from) => { let a = -9; for (let j = 0; j < balls.length; j++) { const [c, r] = balls[j], v = sub(c, w), h = dot(v, d), out = dot(v, n); if (h < from || out < -r) continue; const p = (Math.abs(dot(v, t)) - HALF * (out + 0.17)) / (r + 0.02); if (p >= 1) continue; const q = past(out, h, (r + 0.022) * (p > 0 ? Math.sqrt(1 - p * p) : 1), long); if (q > a) a = q; } return a; };
    for (let i = 0; i < PANELS; i++) {
      const w = at(M, o, W[i]), v = way(M, o, OUT[i]), n = unit(sub(v, mul(d, dot(v, d)))), t = cross(mul(d, -1), n), blow = OUT[i][2] * -wind[1] * 0.26 - OUT[i][0] * wind[0] * 0.2; F.push({ w, n, t });
      up.push(clamp(Math.max(UP[i].rest + clamp(blow, -0.08, 0.5), need(w, n, t, UP[i].long, -0.02)), -0.35, 1.75));
    }
    const even = (A) => { for (let s = 0; s < 2; s++) { const B = A.slice(); for (let i = 0; i < PANELS; i++) A[i] = Math.max(B[i], 0.5 * (B[(i + 1) % PANELS] + B[(i + PANELS - 1) % PANELS])); } }, fall = (now, was) => (this.first ? now : was + (now - was) * (1 - Math.exp(-dt * (now > was ? 34 : 8)))); even(up);
    for (let i = 0; i < PANELS; i++) {
      const { w, n, t } = F[i], a = (this.up[i] = above(fall(up[i], this.up[i]), w[1], UP[i].long, d[1], n[1])), k = (this.knees[i] = add(w, add(mul(d, Math.cos(a) * UP[i].long), mul(n, Math.sin(a) * UP[i].long))));
      const blow = OUT[i][2] * -wind[1] * 0.34 - OUT[i][0] * wind[0] * 0.2; low.push(clamp(Math.max(LOW[i].rest + (a - UP[i].rest) * 0.3 + clamp(blow, -0.08, 0.6), need(k, n, t, LOW[i].long, -0.03)), -0.4, 1.5));
    }
    even(low);
    for (let i = 0; i < PANELS; i++) {
      const { w, n, t } = F[i], a = this.up[i], k = this.knees[i], b = (this.low[i] = above(fall(low[i], this.low[i]), k[1], LOW[i].long, d[1], n[1]));
      this.put(M, FIRST + i, i, t, n, d, a - UP[i].rest, W[i], w); this.put(M, FIRST + PANELS + i, i, t, n, d, b - LOW[i].rest, N[i], k);
    }
    if (cape) this.over(M, d, balls, dt);
    this.rings = new Map(); this.lines = F.map(({ w, n }, i) => [w, this.knees[i], add(this.knees[i], add(mul(d, Math.cos(this.low[i]) * LOW[i].long), mul(n, Math.sin(this.low[i]) * LOW[i].long)))]); this.first = false;
  }
  put(M, bone, i, t, n, d, a, p, q) {
    const c = Math.cos(a), s = Math.sin(a), y = [0, 1, 2].map((r) => -d[r] * c - n[r] * s), m = [0, 1, 2].map((r) => n[r] * c - d[r] * s), n0 = OUT[i], t0 = [n0[2], 0, -n0[0]], o = bone * 12;
    for (let r = 0; r < 3; r++) { const A = t[r] * t0[0] + m[r] * n0[0], B = y[r], C = t[r] * t0[2] + m[r] * n0[2]; M[o + r * 4] = A; M[o + r * 4 + 1] = B; M[o + r * 4 + 2] = C; M[o + r * 4 + 3] = q[r] - A * p[0] - B * p[1] - C * p[2]; }
  }
  /** The cape, over his legs and whatever else hangs behind him. */
  over(M, d, balls, dt) {
    const back = way(M, this.hips, [0, 0, -1]), n = unit(sub(back, mul(d, dot(back, d)))), t = cross(mul(d, -1), n), mid = PANELS / 2, about = [mid - 1, mid, mid + 1]; this.behind ??= [0, 0];
    this.capes.forEach(({ o, p }, j) => {
      const w = at(M, o, p), v = way(M, o, [0, -1, 0]), is = Math.atan2(dot(v, n), dot(v, d)), long = j ? 0.46 : 0.36; let a = -9;
      for (const [c, r] of balls) { const e = sub(c, w), h = dot(e, d); if (h < -0.02) continue; const q = past(dot(e, n), h, r + 0.05, long); if (q > a) a = q; }
      for (const i of about) for (const c of j ? [add(this.knees[i], add(mul(d, Math.cos(this.low[i]) * LOW[i].long), mul(F0(this, M, i, d), Math.sin(this.low[i]) * LOW[i].long)))] : [this.knees[i]]) { const e = sub(c, w); if (this.robed) a = Math.max(a, Math.atan2(dot(e, n) + 0.05, Math.max(0.05, dot(e, d)))); }
      a = Math.min(a, 1.7); const to = this.first ? a : this.behind[j] + (a - this.behind[j]) * (1 - Math.exp(-dt * (a > this.behind[j] ? 34 : 8))); this.behind[j] = Math.max(-1, to); let turn = to - is; if (turn <= 0) turn = 0; const end = above(is + turn, w[1], long, d[1], n[1]) - is; if (Math.abs(end) < 1e-4) return;
      for (const q of this.capes.slice(j)) spin(M, q.o, t, end, w);
    });
  }
  /** Where the panels are at height `y`, all round: [[x, z]…]. */
  ring(y) {
    const k = Math.round(y * 60); if (!this.rings.has(k)) this.rings.set(k, this.lines.map((l) => { const i = l[1][1] > y ? 1 : 0, a = l[i], b = l[i + 1], t = clamp((a[1] - y) / Math.max(1e-3, a[1] - b[1]), 0, 1); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; })); return this.rings.get(k);
  }
  /** The move that takes `p` to `m` outside the skirt, or null if it is. */
  push(p, m) {
    const R = this.ring(p[1]); let inside = false, near = Infinity, at = null;
    for (let i = 0, j = PANELS - 1; i < PANELS; j = i++) {
      const a = R[j], b = R[i]; if (a[1] > p[2] !== b[1] > p[2] && p[0] < ((b[0] - a[0]) * (p[2] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
      const x = b[0] - a[0], z = b[1] - a[1], t = clamp(((p[0] - a[0]) * x + (p[2] - a[1]) * z) / (x * x + z * z || 1), 0, 1), q = [a[0] + x * t, a[1] + z * t], d = Math.hypot(p[0] - q[0], p[2] - q[1]); if (d < near) { near = d; at = q; }
    }
    if (!inside && near >= m) return null; const k = inside ? (near + m) / Math.max(near, 1e-4) : -(m - near) / Math.max(near, 1e-4); return [(at[0] - p[0]) * k, 0, (at[1] - p[2]) * k];
  }
}
const F0 = (D, M, i, d) => { const v = way(M, D.hips, OUT[i]); return unit(sub(v, mul(d, dot(v, d)))); };
/** Turns 3×4 `M` (from `o` on) by `a` about the axis `t` through `p`, from down toward out. */
function spin(M, o, t, a, p) { const c = Math.cos(-a), s = Math.sin(-a), C = 1 - c, [x, y, z] = t, R = [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C]; for (let k = 0; k < 4; k++) { const v = [M[o + k], M[o + 4 + k], M[o + 8 + k]]; if (k === 3) for (let r = 0; r < 3; r++) v[r] -= p[r]; for (let r = 0; r < 3; r++) M[o + r * 4 + k] = R[r * 3] * v[0] + R[r * 3 + 1] * v[1] + R[r * 3 + 2] * v[2] + (k === 3 ? p[r] : 0); } }
