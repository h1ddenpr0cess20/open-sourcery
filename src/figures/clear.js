/**
 * Keeps people out of their own way. The clips move a bare man with nothing in his hands; what he wears is wider than he is, and what he holds
 * is longer. So once he is posed, his arms are moved clear of his clothes, and what he holds clear of all of him, his fist going with it.
 * Everything is worked out in his own space (before his place, size and build), on his bones' matrices (3×4, rest to posed).
 */
import { add, cross, dot, mul, sub, unit } from '../paint/math.js';

const LOW = 0, STEP = 0.07, ROWS = 36, SIDES = 16, TAU = Math.PI * 2, HIPS = 1.02, NECK = 1.47;
/** What of him goes with which bone, by height at rest. They overlap: where he bends, his clothes go with both. */
const FRAMES = [['hips', -9, 1.06], ['spine', 0.93, 1.26], ['chest', 1.06, NECK], ['head', NECK - 0.03, 9]];
const len = (v) => Math.hypot(v[0], v[1], v[2]);
/** How far out he comes, clothes and all but his arms and legs, at each height and on each side, as he stands at rest. `shapes`: [{ P, B, W, I }], `limb(bone)` whether a bone is an arm's or a leg's. */
export function shellOf(shapes, limb) {
  const R = new Float32Array(ROWS * SIDES);
  for (const { P, B, W, I } of shapes) for (let i = 0; i < I.length; i += 3) {
    let mine = 0; for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) if (limb(B[I[i + k] * 4 + j])) mine += W[I[i + k] * 4 + j]; if (mine > 1.2) continue;
    for (let s = 0; s <= 4; s++) for (let t = 0; t <= 4 - s; t++) { const a = s / 4, b = t / 4, c = 1 - a - b, at = (k) => P[I[i] * 3 + k] * a + P[I[i + 1] * 3 + k] * b + P[I[i + 2] * 3 + k] * c, x = at(0), y = at(1), z = at(2), v = (y - LOW) / STEP, w = (Math.atan2(x, z) / TAU) * SIDES + SIDES, r = Math.hypot(x, z); for (const row of [Math.floor(v), Math.ceil(v)]) for (const side of [Math.floor(w) % SIDES, Math.ceil(w) % SIDES]) if (row >= 0 && row < ROWS && r > R[row * SIDES + side]) R[row * SIDES + side] = r; }
  }
  return R;
}
/**
 * Which of the body `m`'s triangles nobody will ever see, being under cloth: they are left out, so that no way of standing can push them through it.
 * `axis(v)` is where the middle of the part of him at vertex v is ([group, x, z]), `can(v)` whether that part may be covered at all.
 */
export function uncovered(m, shapes, { axis, can }) {
  const FINE = STEP / 2, MANY = ROWS * 2, T = new Map(), table = (g) => T.get(g) ?? T.set(g, new Float32Array(MANY * SIDES)).get(g);
  for (const { P, B, I } of shapes) for (let i = 0; i < I.length; i += 3) { const on = axis(P[I[i] * 3 + 1], B[I[i] * 4], P[I[i] * 3]), G = table(on), y0 = [0, 1, 2].map((k) => P[I[i + k] * 3 + 1]), cuts = Math.max(4, Math.ceil((Math.max(...y0) - Math.min(...y0)) / 0.02)); for (let s = 0; s <= cuts; s++) for (let t = 0; t <= cuts - s; t++) { const a = s / cuts, b = t / cuts, c = 1 - a - b, at = (k) => P[I[i] * 3 + k] * a + P[I[i + 1] * 3 + k] * b + P[I[i + 2] * 3 + k] * c, y = at(1), mid = middle(on, y), x = at(0) - mid[0], z = at(2) - mid[1], row = Math.round((y - LOW) / FINE), side = (Math.round((Math.atan2(x, z) / TAU) * SIDES) + SIDES) % SIDES, r = Math.hypot(x, z); if (row >= 0 && row < MANY && r > G[row * SIDES + side]) G[row * SIDES + side] = r; } }
  const hid = new Uint8Array(m.count); for (let v = 0; v < m.count; v++) { if (!can(v)) continue; const y = m.position[v * 3 + 1], on = axis(y, m.bone[v * 4], m.position[v * 3]), G = T.get(on); if (!G) continue; const mid = middle(on, y), x = m.position[v * 3] - mid[0], z = m.position[v * 3 + 2] - mid[1], r = Math.hypot(x, z) + 0.002, row = Math.round((y - LOW) / FINE), side = Math.round((Math.atan2(x, z) / TAU) * SIDES) + SIDES; let ok = 1; for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1; j++) if (row + i < 0 || row + i >= MANY || G[(row + i) * SIDES + ((side + j) % SIDES)] < r) { ok = 0; break; } hid[v] = ok; }
  const keep = []; for (let i = 0; i < m.index.length; i += 3) if (!(hid[m.index[i]] && hid[m.index[i + 1]] && hid[m.index[i + 2]])) keep.push(m.index[i], m.index[i + 1], m.index[i + 2]); return m.index.constructor.from(keep);
}
/** The middle of him ('') or of an arm ('L', 'R') at height `y`, as he stands at rest. */
const ARM = [[1.36, 0.16, -0.02], [1.09, 0.22, -0.02], [0.89, 0.24, 0.01]]; function middle(g, y) { if (!g) return [0, 0]; const m = g === 'R' ? -1 : 1, i = y > 1.09 ? 0 : 1, t = Math.max(-0.3, Math.min(1.4, (ARM[i][0] - y) / (ARM[i][0] - ARM[i + 1][0]))); return [m * (ARM[i][1] + (ARM[i + 1][1] - ARM[i][1]) * t), ARM[i][2] + (ARM[i + 1][2] - ARM[i][2]) * t]; }
/** How far out he comes at height `y` on the side `a` (radians from ahead). */
export function reach(R, y, a) {
  const v = (y - LOW) / STEP, i = Math.floor(v), u = v - i, w = ((a / TAU) * SIDES + SIDES) % SIDES, j = Math.floor(w), q = w - j; if (i < -1 || i >= ROWS) return 0;
  const at = (r, s) => (r < 0 || r >= ROWS ? 0 : R[r * SIDES + (s % SIDES)]); return (at(i, j) * (1 - q) + at(i, j + 1) * q) * (1 - u) + (at(i + 1, j) * (1 - q) + at(i + 1, j + 1) * q) * u;
}

const turned = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
/** The least turn that takes `a` to lie along `b` (3×3), no more than `most`. */
export function between(a, b, most = 9) {
  const p = unit(a), q = unit(b), c = cross(p, q), s = len(c), an = Math.min(most, Math.atan2(s, dot(p, q))); if (s < 1e-7) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const [x, y, z] = mul(c, 1 / s), k = Math.cos(an), n = Math.sin(an), C = 1 - k; return [k + x * x * C, x * y * C - z * n, x * z * C + y * n, y * x * C + z * n, k + y * y * C, y * z * C - x * n, z * x * C - y * n, z * y * C + x * n, k + z * z * C];
}
/** Turns 3×4 `M` (from `o` on) by `R` about `p`, and moves it by `t`. */
export function swing(M, o, R, p, t = [0, 0, 0]) { for (let c = 0; c < 4; c++) { const v = [M[o + c] - (c === 3 ? p[0] : 0), M[o + 4 + c] - (c === 3 ? p[1] : 0), M[o + 8 + c] - (c === 3 ? p[2] : 0)], w = turned(R, v); for (let r = 0; r < 3; r++) M[o + r * 4 + c] = w[r] + (c === 3 ? p[r] + t[r] : 0); } }
export const put = (M, o, p) => [M[o] * p[0] + M[o + 1] * p[1] + M[o + 2] * p[2] + M[o + 3], M[o + 4] * p[0] + M[o + 5] * p[1] + M[o + 6] * p[2] + M[o + 7], M[o + 8] * p[0] + M[o + 9] * p[1] + M[o + 10] * p[2] + M[o + 11]];

/** What a thing held is, from the hand's end to the other: [{ y, x, z, r }], its middle at each height and how wide it is there. */
export function rowsOf(P, most = 22) {
  let lo = 9, hi = -9; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
  const n = Math.min(most, Math.max(4, Math.round((hi - lo) / 0.08))), rows = Array.from({ length: n + 1 }, () => [9, -9, 9, -9]);
  for (let i = 0; i < P.length; i += 3) { const r = rows[Math.round(((P[i + 1] - lo) / (hi - lo)) * n)]; r[0] = Math.min(r[0], P[i]); r[1] = Math.max(r[1], P[i]); r[2] = Math.min(r[2], P[i + 2]); r[3] = Math.max(r[3], P[i + 2]); }
  return rows.map(([a, b, c, d], i) => (a > 8 ? null : { y: lo + ((hi - lo) * i) / n, x: (a + b) / 2, z: (c + d) / 2, r: Math.max(b - a, d - c) / 2 })).filter(Boolean);
}

/** Clears one figure: `k` its skeleton (computed), `shell` shellOf's, `chains` for each side the bones that go with its arm, forearm and hand; `drape` how what hangs from his waist does, if anything (drape.js), and `robed` whether it hides his legs. */
export class Clear {
  constructor(k, bones, drape, robed = Boolean(drape)) {
    this.k = k; this.drape = drape; this.robed = robed; const i = (n) => k.index.get(n), kids = (n) => { const out = new Set([i(n)]); bones.forEach(([b, up], j) => { if (up && out.has(i(up))) out.add(j); }); return [...out].map((b) => b * 12); };
    this.arm = Object.fromEntries(['L', 'R'].map((S) => [S, { arm: kids(`arm${S}`), fore: kids(`fore${S}`), hand: kids(`hand${S}`), s: [i(`arm${S}`) * 12, k.pivots[i(`arm${S}`)]], e: [i(`fore${S}`) * 12, k.pivots[i(`fore${S}`)]], w: [i(`hand${S}`) * 12, k.pivots[i(`hand${S}`)]] }]));
    this.kept = { L: new Float32Array(this.arm.L.arm.length * 12), R: new Float32Array(this.arm.R.arm.length * 12) }; this.off = { L: {}, R: {} };
    this.frames = FRAMES.map(([n]) => i(n) * 12); this.legs = ['L', 'R'].flatMap((S) => [[`thigh${S}`, `shin${S}`], [`shin${S}`, `foot${S}`]]).map(([a, b]) => [i(a) * 12, k.pivots[i(a)], i(b) * 12, k.pivots[i(b)]]);
  }
  /** `more`: what else is in the way, each [from, to, how thick]. */
  begin(shell, more = []) {
    this.shell = shell; this.more = more; const M = this.k.matrices; this.back = this.frames.map((o) => { const q = 1 / (M[o] ** 2 + M[o + 4] ** 2 + M[o + 8] ** 2); return { o, q }; }); this.limbs = this.legs.map(([a, p, b, q]) => [put(M, a, p), put(M, b, q)]);
  }
  /** Point `p` in the space of frame `j` at rest. */
  local(j, p) { const M = this.k.matrices, { o, q } = this.back[j], x = p[0] - M[o + 3], y = p[1] - M[o + 7], z = p[2] - M[o + 11]; return [(M[o] * x + M[o + 4] * y + M[o + 8] * z) * q, (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z) * q, (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z) * q]; }
  /** How far, and which way, `p` must go to be `m` clear of him, and of `arms`: a move, or null. */
  out(p, m, legs = true, arms = null) {
    let best = null, far = 1e-4, skirt = false;
    for (let j = 0; j < FRAMES.length; j++) {
      const q = this.local(j, p); if (q[1] < FRAMES[j][1] || q[1] > FRAMES[j][2]) continue; if (this.drape && j === 0 && q[1] < 0.95 && (this.robed || q[1] > 0.60)) { skirt = true; if (this.robed) continue; }
      const r = Math.hypot(q[0], q[2]), R = reach(this.shell, q[1], Math.atan2(q[0], q[2])), d = R > 0.01 ? R + m - r : 0; if (d <= far) continue;
      const M = this.k.matrices, o = this.back[j].o, c = r < 1e-4 ? [0, 0, 1] : [q[0] / r, 0, q[2] / r]; far = d; best = mul(unit([M[o] * c[0] + M[o + 2] * c[2], M[o + 4] * c[0] + M[o + 6] * c[2], M[o + 8] * c[0] + M[o + 10] * c[2]]), d);
    }
    if (skirt) { const v = this.drape.push(p, m + (this.robed ? 0.018 : 0.06)); if (v) { far = len(v); best = v; } }
    const past = (a, b, w, thin) => { const e = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), e) / (dot(e, e) || 1))), c = sub(p, add(a, mul(e, t))), l = len(c), g = w * (1 - thin * t) + m - l; if (g > far) { far = g; best = mul(l < 1e-4 ? [0, 0, 1] : c, g / Math.max(l, 1e-4)); } };
    if (legs) for (const [a, b] of this.limbs) past(a, b, this.robed ? 0.115 : 0.088, 0.18); for (const [a, b, w] of this.more) past(a, b, w, 0); if (arms) for (const [a, b, w] of arms) past(a, b, w, 0);
    return best;
  }
  at(S, n) { const [o, p] = this.arm[S][n]; return put(this.k.matrices, o, p); }
  /** Everything that goes with arm `S`, as it is now; and put back so. */
  keep(S) { const M = this.k.matrices, out = this.kept[S]; let n = 0; for (const o of this.arm[S].arm) for (let j = 0; j < 12; j++) out[n++] = M[o + j]; }
  putBack(S) { const M = this.k.matrices, was = this.kept[S]; let n = 0; for (const o of this.arm[S].arm) for (let j = 0; j < 12; j++) M[o + j] = was[n++]; }
  /**
   * Moves arm `S`, and what it holds (`thing`: { at() where that is, rows, y, stiff }, or null), clear of him, but no faster than an arm would go: how far
   * it has to go out of its way is worked out (anew, if `again`), and gone over to in `dt`. Gives back where the thing is.
   */
  settle(S, fist, thing, dt, again = true) {
    const w0 = this.at(S, 'w'), e0 = this.at(S, 'e'), up = (H) => unit([H[1], H[5], H[9]]), y0 = thing ? up(thing.at()) : null, o = this.off[S]; let H = null;
    if (again || !o.to || Boolean(o.to[2]) !== Boolean(thing)) { this.keep(S); this.free(S, fist); if (thing) { H = thing.at(); this.hold(S, H, thing.rows, thing.y, thing.stiff, thing.both); } o.to = [sub(this.at(S, 'w'), w0), sub(this.at(S, 'e'), e0), thing ? sub(up(H), y0) : null]; this.putBack(S); }
    const go = (n, to) => { const k = dt > 0 && o[n] ? 1 - Math.exp(-dt * 16) : 1; o[n] = o[n] ? o[n].map((v, i) => v + (to[i] - v) * k) : to; return o[n]; };
    const w = add(w0, go('w', o.to[0])), e = add(e0, go('e', o.to[1])), y = thing ? add(y0, go('y', o.to[2])) : null; if (!thing) o.y = null;
    if (len(o.w) > 1e-3 || len(o.e) > 1e-3) this.bend(S, w, e); if (!thing) return null;
    H = thing.at(); const turn = between(up(H), y), now = this.at(S, 'w'); for (const h of this.arm[S].hand) swing(this.k.matrices, h, turn, now); swing(H, 0, turn, now); return H;
  }
  /** Bends arm `S` so its wrist is at `to`, its elbow toward `hint`. */
  bend(S, to, hint = null) {
    const M = this.k.matrices, A = this.arm[S], s = this.at(S, 's'), e = this.at(S, 'e'), w = this.at(S, 'w'), a = len(sub(e, s)), b = len(sub(w, e)); let v = sub(to, s), d = len(v); const most = (a + b) * 0.998, least = Math.abs(a - b) + 0.03; if (d > most || d < least) { d = Math.max(least, Math.min(most, d)); v = mul(unit(v), d); }
    const u = unit(v), along = (a * a - b * b + d * d) / (2 * d), high = Math.sqrt(Math.max(0, a * a - along * along)), h = sub(hint ?? e, s); let n = sub(h, mul(u, dot(h, u))); if (len(n) < 1e-3) n = cross(u, [1, 0, 0]);
    const E = add(s, add(mul(u, along), mul(unit(n), high))), T = add(s, v), R1 = between(sub(e, s), sub(E, s)); for (const o of A.arm) swing(M, o, R1, s); const w1 = this.at(S, 'w'), R2 = between(sub(w1, E), sub(T, E)); for (const o of A.fore) swing(M, o, R2, E);
  }
  /** Arm `S` out of his clothes, its fist (at `fist` on the hand, at rest) with it. */
  free(S, fist) {
    for (let i = 0; i < 5; i++) {
      const e = this.at(S, 'e'), w = this.at(S, 'w'), f = put(this.k.matrices, this.arm[S].w[0], fist), tip = add(f, mul(sub(f, w), 0.75)); let far = 0.004, go = null, elbow = null;
      for (const [p, m] of [[w, 0.05], [f, 0.055], [tip, 0.035], [mul(add(e, w), 0.5), 0.055]]) { const v = this.out(p, m); if (v && len(v) > far) { far = len(v); go = v; } }
      const v = this.out(e, 0.055, false); if (v && len(v) > 0.006) elbow = add(e, mul(v, 1.6)); if (!go && !elbow) return;
      this.bend(S, go ? add(w, go) : w, elbow);
    }
  }
  /** What hand `S` holds, out of him. `H` is where it is (3×4), `rows` what it is, `y` how far up it he holds it; `stiff` keeps it at the angle it is at. Changes H, and takes the arm and fist along. */
  hold(S, H, rows, y, stiff, both = false) {
    const M = this.k.matrices, O = S === 'L' ? 'R' : 'L', oe = this.at(O, 'e'), w0 = this.robed ? 0.085 : 0.06, arms = [[this.at(O, 's'), oe, w0], ...(both ? [] : [[oe, this.at(O, 'w'), w0]])]; let any = false;
    // (First by moving it and turning it both; then, his arm having got as near as it could, by turning it only.)
    for (let round = 0; round < 3; round++) {
      const G0 = put(H, 0, [0, y, 0]), was = H.slice(); let moved = false;
      for (let i = 0; i < (round ? 10 : 24); i++) {
        let far = 0.003, go = null, from = null, lever = 0; const G = put(H, 0, [0, y, 0]);
        for (const q of rows) { const s = q.y - y; if (Math.abs(s) < 0.07) continue; const p = put(H, 0, [q.x, q.y, q.z]), v = !stiff && p[1] < 0.03 ? [0, 0.04 - p[1], 0] : this.out(p, q.r + 0.018, true, arms); if (v && len(v) > far) { far = len(v); go = v; from = p; lever = Math.abs(s); } }
        if (!go) break; moved = true;
        if (!round && (stiff || lever < 0.2 || i % 4 === 3)) { if (stiff) go[1] = 0; for (let r = 0; r < 3; r++) H[r * 4 + 3] += go[r] * 1.02; } else swing(H, 0, between(sub(from, G), sub(add(from, go), G)), G);
      }
      if (!moved) return any; any = true;
      const G = put(H, 0, [0, y, 0]), t = sub(G, G0), turn = between([was[1], was[5], was[9]], [H[1], H[5], H[9]], 1.0), w = this.at(S, 'w'), to = add(G, turned(turn, sub(w, G0))); if (len(t) > 1e-3 || len(sub(to, w)) > 1e-3) this.bend(S, to);
      const now = this.at(S, 'w'); for (const h of this.arm[S].hand) swing(M, h, turn, now);
      // It stays in the fist, wherever the arm could get to.
      const late = sub(now, to); for (let r = 0; r < 3; r++) H[r * 4 + 3] += late[r]; if (len(late) < 0.004 && !round) return true;
    }
    return any;
  }
  /**
   * Brings hand `S` to what the other holds: `H` where that is, `make` the hand's place on a thing it holds at that thing's foot, `y` how far up to
   * take it (as far as `most`, if he cannot reach), `s` its scale, `amount` how much of the way.
   */
  join(S, H, make, y, most, s, amount, dt, rows = []) {
    const M = this.k.matrices, a = this.arm[S], [ho, hp] = a.w, shoulder = this.at(S, 's'), rest = [a.s[1], a.e[1], hp], la = len(sub(rest[1], rest[0])), lb = len(sub(hp, rest[1])), side = S === 'L' ? 1 : -1, ahead = unit(sub(hp, rest[1])); let best = null, least = Infinity;
    // (His other forearm, for this one not to go through.)
    const O = S === 'L' ? 'R' : 'L', oe = this.at(O, 'e'), ow = this.at(O, 'w'), others = [0.15, 0.45, 0.75, 1].map((t) => add(mul(oe, 1 - t), mul(ow, t)));
    // (And what they hold, away from the hand.)
    const thing = rows.map((q) => ({ p: put(H, 0, [q.x, q.y, q.z]), y: q.y, r: q.r * s + 0.05 }));
    const T = [0, 1, 2].flatMap((r) => [H[r * 4] / s, H[r * 4 + 1] / s, H[r * 4 + 2] / s, H[r * 4 + 3]]), hints = [[0.12, -0.16, -0.02], [0.24, -0.04, 0.06], [0.22, 0.10, 0.08], [0.04, -0.20, 0.16]].map((h) => add(shoulder, [h[0] * side, h[1], h[2]]));
    const place = (f, v) => { const c = Math.cos(f), n = Math.sin(f); return joined([0, 1, 2].flatMap((r) => [T[r * 4] * c - T[r * 4 + 2] * n, T[r * 4 + 1], T[r * 4] * n + T[r * 4 + 2] * c, T[r * 4 + 3] + T[r * 4 + 1] * v * s]), make); };
    for (let v = y; v <= Math.max(y, most) + 1e-6; v += 0.09) for (let i = 0; i < 12; i++) {
      const f = (i / 12) * TAU, G = place(f, v), w = put(G, 0, hp), d = len(sub(w, shoulder)), g = [0, 1, 2].map((r) => G[r * 4] * ahead[0] + G[r * 4 + 1] * ahead[1] + G[r * 4 + 2] * ahead[2]), far = Math.max(0, d - (la + lb) * 0.97) * 30 + (v - y) * 1.2 + (this.roll === undefined ? 0 : 0.35 * (1 - Math.cos(f - this.roll)) + 1.5 * Math.abs(v - this.high)); if (far > least) continue;
      for (let q = 0; q < hints.length; q++) {
        const e = elbow(shoulder, w, la, lb, hints[q]); let cost = far + 1 - dot(g, unit(sub(w, e))) + (q === this.bent ? 0 : 0.15); if (cost > least) continue;
        for (const [p, m] of [[mul(add(e, w), 0.5), 0.045], [w, 0.04], [add(mul(e, 0.8), mul(w, 0.2)), 0.045]]) { const o = this.out(p, m); if (o) cost += len(o) * 9; } if (cost > least) continue; for (const t of [0.1, 0.4, 0.7, 0.95]) { const p = add(mul(e, 1 - t), mul(w, t)); for (const o of others) { const l = len(sub(p, o)); if (l < 0.085) cost += (0.085 - l) * 9; } } if (cost > least) continue; for (const [a, b, t] of [[shoulder, e, 0.35], [shoulder, e, 0.65], [shoulder, e, 0.95], [e, w, 0.35]]) { const p = add(mul(a, 1 - t), mul(b, t)); let deep = 0; for (const o of thing) if (Math.abs(o.y - v) > 0.14) deep = Math.max(deep, o.r - len(sub(p, o.p))); cost += deep * 7; } if (cost < least) { least = cost; best = { f, v, q }; }
      }
    }
    // (If there is no good way to, he lets go, and that arm goes out to the side.)
    const can = Math.max(0, Math.min(1, (1.5 - least) / 0.5)), first = this.roll === undefined || !(dt > 0), ease = first ? 1 : 1 - Math.exp(-dt * 16); this.bent = best.q;
    this.roll = first ? best.f : this.roll + Math.atan2(Math.sin(best.f - this.roll), Math.cos(best.f - this.roll)) * ease; this.high = first ? best.v : this.high + (best.v - this.high) * ease; this.elbow = first ? hints[best.q] : add(this.elbow, mul(sub(hints[best.q], this.elbow), ease)); this.grasp = first ? can : this.grasp + (can - this.grasp) * ease;
    best.G = place(this.roll, this.high); best.w = put(best.G, 0, hp); best.e = elbow(shoulder, best.w, la, lb, this.elbow); const aside = amount * (1 - this.grasp), from = this.at(S, 'w'), wide = add(shoulder, [side * 0.20, -0.42, -0.20]), was = add(mul(from, 1 - aside), mul(wide, aside)); if (aside > 0.01) this.bend(S, was, add(shoulder, [side * 0.35, -0.2, -0.4])); amount *= this.grasp; if (amount < 0.01) return;
    this.bend(S, add(mul(was, 1 - amount), mul(best.w, amount)), add(mul(this.at(S, 'e'), 1 - amount), mul(best.e, amount))); const now = this.at(S, 'w'), old = [], G = best.G; for (let j = 0; j < 12; j++) old.push(M[ho + j]);
    const col = (A, c) => [A[c], A[4 + c], A[8 + c]], mixed = (c) => { const p = col(old, c), q = col(G, c); return p.map((v, i) => v + (q[i] - v) * amount); }, Y = unit(mixed(1)), z0 = mixed(2), Z = unit(sub(z0, mul(Y, dot(z0, Y)))), X = cross(Y, Z), N = [0, 1, 2].flatMap((r) => [X[r], Y[r], Z[r], 0]), o2 = put(N, 0, hp); for (let r = 0; r < 3; r++) N[r * 4 + 3] = now[r] - o2[r];
    const D = joined(N, undone(old)); for (const h of a.hand) { const m = []; for (let j = 0; j < 12; j++) m.push(M[h + j]); const q = joined(D, m); for (let j = 0; j < 12; j++) M[h + j] = q[j]; }
  }
}
/** Where the elbow of an arm `a` and `b` long goes, from the shoulder `s` to the wrist `w`, toward `hint`. */
export function elbow(s, w, a, b, hint) { const v = sub(w, s), d = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 0.02, len(v))), u = unit(v), t = (a * a - b * b + d * d) / (2 * d), h = sub(hint, s); return add(s, add(mul(u, t), mul(unit(sub(h, mul(u, dot(h, u)))), Math.sqrt(Math.max(0, a * a - t * t))))); }
/** A·B, and A undone, of 3×4s (turns and moves only, for the second). */
const joined = (A, B) => [0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => A[r * 4] * B[c] + A[r * 4 + 1] * B[4 + c] + A[r * 4 + 2] * B[8 + c] + (c === 3 ? A[r * 4 + 3] : 0)));
const undone = (A) => [0, 1, 2].flatMap((c) => [A[c], A[4 + c], A[8 + c], -(A[c] * A[3] + A[4 + c] * A[7] + A[8 + c] * A[11])]);
