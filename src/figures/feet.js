/** Feet on ground that slopes: each foot goes to the height of the ground under it, the knees bend to suit, and the hips come down as far as the lower one needs. */
import { between, elbow, put, swing } from './clear.js';
import { clamp, smooth } from '../paint/math.js';

const MOST = 0.36, REST = 0.103;
/** The turn (3×3, row by row) that takes straight up to `n`. */
export const leanTo = (n) => between([0, 1, 0], n);
/** Which way is up from the ground `land` round (x, z), `r` out, and no steeper than about 40°. */
export function upFrom(land, x, z, r = 0.3) { const a = clamp((land(x - r, z) - land(x + r, z)) / (2 * r), -0.8, 0.8), b = clamp((land(x, z - r) - land(x, z + r)) / (2 * r), -0.8, 0.8), l = Math.hypot(a, 1, b); return [a / l, 1 / l, b / l]; }

export class Feet {
  constructor(k, bones) {
    this.k = k; const i = (n) => k.index.get(n), kids = (n) => { const out = new Set([i(n)]); bones.forEach(([b, up], j) => { if (up && out.has(i(up))) out.add(j); }); return [...out].map((b) => b * 12); };
    this.legs = ['L', 'R'].map((S) => ({ d: null, thigh: kids(`thigh${S}`), shin: kids(`shin${S}`), foot: kids(`foot${S}`), h: [i(`thigh${S}`) * 12, k.pivots[i(`thigh${S}`)]], n: [i(`shin${S}`) * 12, k.pivots[i(`shin${S}`)]], a: [i(`foot${S}`) * 12, k.pivots[i(`foot${S}`)]], sole: [[`foot${S}`, -0.055], [`foot${S}`, 0.04], [`toes${S}`, 0.135]].map(([b, z]) => [i(b) * 12, [k.pivots[i(`foot${S}`)][0] + (S === 'L' ? 0.012 : -0.012), 0.012, z]]) }));
    this.drop = 0;
  }
  /** Forgets where they were (he has been put somewhere else). */
  lift() { for (const l of this.legs) l.d = null; this.drop = 0; }
  /** `f` is the figure, its bones just worked out. */
  step(f, dt) {
    const land = f.land, M = this.k.matrices, base = land(f.p[0], f.p[2]), c = Math.cos(f.yaw), n = Math.sin(f.yaw), tall = f.build[1] * f.scale * f.size, wide = f.build[0] * f.scale * f.size, up = upFrom(land, f.p[0], f.p[2]); let low = 0;
    // (The slope as he has it, who faces along his own z.)
    const R = leanTo([up[0] * c - up[2] * n, up[1], up[0] * n + up[2] * c]);
    for (const l of this.legs) {
      const a = put(M, ...l.a), X = a[0] * wide, Z = a[2] * wide, to = land(f.p[0] + X * c + Z * n, f.p[2] - X * n + Z * c) - base, d = Math.abs(to) > 0.7 ? 0 : clamp(to / tall, -MOST, MOST);
      l.d = l.d === null || dt <= 0 ? d : l.d + (d - l.d) * (1 - Math.exp(-dt * 22)); l.air = smooth(clamp((a[1] - REST - 0.02) / 0.16)); low = Math.min(low, l.d * (1 - l.air));
    }
    this.drop = dt <= 0 ? low : this.drop + (low - this.drop) * (1 - Math.exp(-dt * 14));
    for (const l of this.legs) {
      this.raise(l, l.d - this.drop); if (l.air < 1 && up[1] < 0.9995) { const at = put(M, ...l.a), Q = part(R, 1 - l.air); for (const o of l.foot) swing(M, o, Q, at); }
      // (And if a heel or a toe is in the ground even so, up with it.)
      let deep = 0; for (const [o, p] of l.sole) { const q = put(M, o, p), X = q[0] * wide, Z = q[2] * wide, to = land(f.p[0] + X * c + Z * n, f.p[2] - X * n + Z * c) - base; if (Math.abs(to) < 0.7) deep = Math.max(deep, to / tall - this.drop - q[1]); } if (deep > 0.004) this.raise(l, Math.min(deep, 0.3));
    }
  }
  /** Leg `l`'s foot `by` higher (or lower), kept turned as it is. */
  raise(l, by) {
    if (Math.abs(by) < 0.004) return; const M = this.k.matrices, h = put(M, ...l.h), a = put(M, ...l.a), e = put(M, ...l.n), A = Math.hypot(e[0] - h[0], e[1] - h[1], e[2] - h[2]), B = Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]); let to = [a[0], a[1] + by, a[2]]; const v = [to[0] - h[0], to[1] - h[1], to[2] - h[2]], far = Math.hypot(...v), most = (A + B) * 0.999; if (far > most) to = h.map((q, i) => q + (v[i] * most) / far);
    const E = elbow(h, to, A, B, [e[0] + (e[0] - a[0]) * 0.1, e[1], e[2] + 0.25]), R1 = between([e[0] - h[0], e[1] - h[1], e[2] - h[2]], [E[0] - h[0], E[1] - h[1], E[2] - h[2]]); for (const o of l.thigh) swing(M, o, R1, h);
    const w = put(M, ...l.a), R2 = between([w[0] - E[0], w[1] - E[1], w[2] - E[2]], [to[0] - E[0], to[1] - E[1], to[2] - E[2]]); for (const o of l.shin) swing(M, o, R2, E);
    const back = turned(R1, R2), at = put(M, ...l.a); for (const o of l.foot) swing(M, o, back, at);
  }
}
/** Turn `A` and then `B`, both undone. */
const turned = (A, B) => { const q = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => B[r * 3] * A[c] + B[r * 3 + 1] * A[3 + c] + B[r * 3 + 2] * A[6 + c])); return [q[0], q[3], q[6], q[1], q[4], q[7], q[2], q[5], q[8]]; };
/** `t` of a small turn of up. */
const part = (R, t) => { const n = [R[1] * t, 1 + (R[4] - 1) * t, R[7] * t], l = Math.hypot(...n); return leanTo(n.map((v) => v / l)); };
