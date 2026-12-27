/**
 * People: Paint Guy, and everyone else, who are all Paint Guy in other colors, other proportions and other clothes. He is posed by the
 * engine's own clips (madness-engine/people/human/motion) on his own bones, closes his fists as he does there, and is moved on the GPU.
 */
import { Skeleton } from 'madness-engine/models/rig';
import { moveHuman } from 'madness-engine/people/human/motion';
import { boneMatrix, compose, fistRound, heldRest, invert, wrapShape } from 'madness-engine/people/shonen/grip';
import { curlFingers } from 'madness-engine/people/shonen/hands';
import { BONES, FINGERS, LODS, PAINT } from '../bake/figure.js';
import { clamp, cross, dot, lin, linear, rgb, smooth, unit } from '../paint/math.js';
import { BEARD, FLAGS, PALETTE, SKIN, STAIN } from '../paint/renderer.js';
import { INSTANCE } from '../paint/gl.js';
import { lay, unpack } from '../paint/unpack.js';
import { FACE, makeFaces } from './faces.js';
import { Clear, rowsOf, shellOf, uncovered } from './clear.js';
import { Drape, FIRST, MATRICES } from './drape.js';
import { Feet, leanTo, upFrom } from './feet.js';

/** Bones of his clothes, that swing after him: a cape in three, the tip of a hat, a beard. */
const EXTRA = [['cape1', 'chest', [0, 1.38, -0.12]], ['cape2', 'cape1', [0, 1.02, -0.15]], ['cape3', 'cape2', [0, 0.66, -0.18]], ['hat1', 'head', [0, 1.90, 0]], ['beard1', 'jaw', [0, 1.50, 0.10]]];
export const ALL_BONES = [...BONES, ...EXTRA];
export const boneIndex = new Map(ALL_BONES.map(([n], i) => [n, i]));
/** The palette's slots. 0 to 7 are his own, the rest his clothes'. */
export const SLOTS = ['skin', 'shirt', 'trousers', 'shoe', 'sole', 'brush', 'mouth', 'ink', 'robe', 'trim', 'hat', 'metal', 'leather', 'hair', 'cloth', 'gem'];
export const slotOf = (name) => SLOTS.indexOf(name);
/** His own colors (madness-engine's PAINT_LOOK), and his clothes'. */
const PLAIN = { skin: '#d3a789', beard: '#2b2727', shirt: '#44719a', trousers: '#66615f', shoe: '#4a3a33', sole: '#b9b3aa', brush: '#4b423f', mouth: '#1d1415', ink: '#1a1617', robe: '#35608c', trim: '#c99a3f', hat: '#2f557e', metal: '#8d97a3', leather: '#6b4429', hair: '#3b2a22', cloth: '#b8a888', gem: '#e8b93a' };

let bodies = null, raw = null, painter = null;
/** (The pen goes finer round his hands, or it would fill his fingers when they close: mat's last says how thick.) */
const fine = (m) => { const on = new Set(ALL_BONES.map(([n], i) => (/^(hand|thumb|index|middle|ring|pinky)/.test(n) ? i : -1))); for (let v = 0; v < m.count; v++) if (on.has(m.bone[v * 4])) m.mat[v * 4 + 3] = m.mat[v * 4 + 1] === 10 ? 52 : 70; return m; };
export const bodyData = () => (raw ??= LODS.map((l) => fine(unpack(l))));
export function loadFigures(renderer) {
  painter = renderer; covered.clear();
  bodies = bodyData().map((m) => renderer.mesh(lay(m), { outline: true }));
  const f = makeFaces(PAINT);
  renderer.setFaces(f.layers, f.width, f.height);
}
export const PATCH = { patch: PAINT.patch.slice(0, 4), size: [...PAINT.patch.slice(4), 0, 0], middle: PAINT.middle };

const still = new Skeleton(ALL_BONES), WRIST = still.pivots[boneIndex.get('handL')], fists = new Map();
const fistOf = (radius) => { const k = Math.round(radius * 500); if (!fists.has(k)) { const f = fistRound(FINGERS, WRIST, radius); fists.set(k, { f, shape: wrapShape(FINGERS, f, 0) }); } return fists.get(k); };
const FADE = 0.2;
/** Which bones are an arm's or a leg's. */
const LIMB = new Set(ALL_BONES.map(([n], i) => (/^(clavicle|arm|fore|hand|thumb|index|middle|ring|pinky|thigh|shin|foot|toes)/.test(n) ? i : -1)).filter((i) => i >= 0));
/** The shell of someone who wears `wear` (made once for each way of dressing). */
const shells = new Map(), skinShape = () => { const m = bodyData()[1]; return { P: m.position, B: m.bone, W: Float32Array.from(m.weight, (w) => w / 255), I: m.index }; }; let skinOnly = null;
function shellFor(wear) { let at = shells; for (const w of wear) { if (!at.has(w)) at.set(w, new Map()); at = at.get(w); } if (!at.shell) at.shell = shellOf([(skinOnly ??= skinShape()), ...wear.map((w) => w.shape).filter(Boolean)], (b) => LIMB.has(b)); return at.shell; }
/** His body without what `wear` always hides, near and far. */
const covered = new Map(), SIDE = ALL_BONES.map(([n]) => (/^(arm|fore|hand|thumb|index|middle|ring|pinky)/.test(n) ? n.at(-1) : '')), BARE = new Set(ALL_BONES.map(([n], i) => (/^(neck|head|jaw|tongue|lip|eye|lid|brow|hand|thumb|index|middle|ring|pinky|foot|toes)/.test(n) ? i : -1)));
function bodyIn(wear) {
  const by = wear.filter((w) => w.shape?.covers); if (!by.length) return bodies; let at = covered; for (const w of by) { if (!at.has(w)) at.set(w, new Map()); at = at.get(w); }
  return (at.made ??= bodyData().map((m) => painter.mesh(lay({ ...m, index: uncovered(m, by.map((w) => w.shape), { axis: (y, b) => SIDE[b] ?? '', can: (v) => !BARE.has(m.bone[v * 4]) && m.mat[v * 4 + 1] < 7 }) }), { outline: true })));
}
/** 3×4 `A` going over to `B` as `t` goes to 1, square all the way. */
function blend(A, B, t) { if (t <= 0) return A; if (t >= 1) return B; const col = (M, c) => [M[c], M[4 + c], M[8 + c]], mix = (c) => { const a = col(A, c), b = col(B, c); return a.map((v, i) => v + (b[i] - v) * t); }, s = Math.hypot(A[1], A[5], A[9]) || 1, y = unit(mix(1)), z0 = mix(2), d = dot(z0, y), z = unit(z0.map((v, i) => v - y[i] * d)), x = cross(y, z), p = mix(3); return [0, 1, 2].flatMap((r) => [x[r] * s, y[r] * s, z[r] * s, p[r]]); }

/** How far up a thing it is held. */
/** (A staff is held in the middle to walk with, and lower to hit with: `up` goes from 1 to 0. What takes two hands is swung with the right near the top of its grip.) */
const gripAt = (h, up = 1, both = 0) => { const y = h.at ?? ((h.grip?.bottom ?? 0) + (h.grip?.top ?? 0.2)) / 2; return h.staff ? y + (0.64 - y) * (1 - smooth(up)) : h.two ? y + (h.grip.top - 0.045 - y) * smooth(both) : y; };
/** And with the left here, below it. */
const secondAt = (h) => (h.staff ? 0.36 : h.grip.bottom + 0.045);
export class Figure {
  /**
   * `look`: colors by name (SLOTS, and `beard`), `face` (faces.js's FACE), `build` [wide, tall, deep], `head` its size, `wear` a list of meshes
   * sewn for him (figures/clothes.js); `carry` how he goes about with what he holds: 'staff' upright, 'low' or 'ready'.
   */
  constructor(renderer, { look = {}, face = 'beard', build = [1, 1, 1], head = 1, wear = [], carry = 'ready', stance = null, scale = 1 } = {}) {
    this.r = renderer; this.row = renderer.row(); this.skeleton = new Skeleton(ALL_BONES);
    this.build = build; this.head = head; this.wear = wear; this.carry = carry; this.stance = stance; this.scale = scale;
    this.held = { R: null, L: null }; this.clock = Math.random() * 20; this.seed = Math.random() * 10; this.gone = 0; this.flash = 0; this.stain = [1, 1, 1, 0];
    this.p = [0, 0, 0]; this.yaw = 0; this.roll = 0; this.size = 1;
    this.state = { clip: 'idle' }; this.shown = null; this.from = new Float32Array(ALL_BONES.length * 9); this.fade = 1;
    this.sway = { x: 0, z: 0, vx: 0, vz: 0, last: null }; this.posed = false; this.grips = {}; this.up = 1; this.down = 1; this.both = 0; this.turns = 0; this.ways = { low: 1, guard: 0, high: 0 };
    this.robed = wear.some((w) => w.skirted); this.caped = wear.some((w) => w.cape); this.bones = new Float32Array(MATRICES * 12);
    this.drape = wear.some((w) => w.hangs || w.cape) ? new Drape(this.skeleton) : null; if (this.drape) this.drape.robed = this.robed;
    this.clear = new Clear(this.skeleton, ALL_BONES, wear.some((w) => w.hangs) ? this.drape : null, this.robed);
    /** The height of the ground at (x, z), if he is to mind it (`land`), and what that makes of how he stands. */
    this.land = null; this.feet = new Feet(this.skeleton, ALL_BONES); this.slope = null;
    this.dress(look, face);
  }
  dress(look = {}, face = null) {
    this.look = { ...this.look, ...look }; if (face !== null) this.face = typeof face === 'string' ? FACE[face] : face;
    const c = { ...PLAIN, ...this.look }, d = this.row.data;
    SLOTS.forEach((n, i) => d.set([...lin(c[n]), 1], (PALETTE + i) * 4));
    const ratio = (k) => lin(c[k]).map((v, i) => v / linear(rgb(PLAIN[k])[i]));
    d.set([...ratio('skin'), this.face], SKIN * 4); d.set([...ratio('beard'), 1], BEARD * 4);
    this.keep(this.kept ?? 1);
    this.row.touch();
    return this;
  }
  /** Whether he keeps his color where the land has lost its own. */
  keep(v) { this.kept = v; this.row.data[FLAGS * 4 + 3] = v; this.row.touch(); return this; }
  /** Takes `thing` ({ mesh, grip: { bottom, top }, radius, at }) in a hand, or with null puts it down. */
  hold(thing, hand = 'R') { this.held[hand] = thing; this.grips[hand] = null; return this; }

  /** What he does now: a clip of the engine's, crossfaded to from what he did. */
  play(state) { if (state.clip !== this.state.clip || state.attack !== this.state.attack || state.dance !== this.state.dance) { this.save(); this.fade = 0; } this.state = state; return this; }
  save() { this.skeleton.pose.forEach((q, b) => { this.from.set(q.rot, b * 9); this.from.set(q.move, b * 9 + 3); this.from.set(q.scale, b * 9 + 6); }); }

  /** Moves him on by `dt` and works out his bones. */
  step(dt) {
    this.clock += dt; this.fade = Math.min(FADE, this.fade + dt);
    const k = this.skeleton, s = this.state, clip = s.clip, armed = this.held.R && this.held.L && !this.held.L.strap ? 'both' : this.held.R ? 'R' : null, upright = this.carry === 'staff' && clip !== 'attack' && clip !== 'ko', low = this.carry !== 'staff' && clip !== 'attack' && clip !== 'ko', two = clip === 'attack' && Boolean(this.held.R && (this.held.R.two || this.held.R.staff) && !this.held.L) && !['punch', 'kick', 'shove'].includes(s.attack), way = ['idle', 'walk', 'talk', 'run', 'sit'].includes(clip) ? 'low' : clip === 'cast' || clip === 'win' ? 'high' : 'guard';
    k.reset();
    moveHuman(k, { time: this.clock, seed: this.seed, speed: 1, ...s }, { attack: s.attack ?? 'slash', stance: this.stance ?? 'boxing', ...(armed && !upright && !low ? { armed, both: two } : {}), heavy: s.heavy ?? 0 });
    const go = clip === 'walk' ? 1 : clip === 'run' ? 1.4 : 0, beat = Math.sin((s.time ?? this.clock) * (clip === 'run' ? 15 : 9) * (clip === 'run' ? 1 : 0.5));
    if (upright && this.held.R) {
      // A staff goes upright beside him, and is set down with every other step; for a spell it is held high, and out to the side.
      const t = s.t ?? 0, high = clip === 'cast' ? smooth(clamp(t / 0.3)) * (1 - smooth(clamp((t - 0.65) / 0.35))) : clip === 'win' ? smooth(clamp(t / 0.3)) * (s.loop ? 1 - smooth(clamp((t - 0.65) / 0.35)) : 1) : 0, arm = k.bone('armR').rot, fore = k.bone('foreR').rot;
      arm[0] = -0.30 - 0.13 * go * beat - 1.0 * high; arm[1] = 0; arm[2] = -0.55 - 0.42 * high; fore[0] = -1.02 + 0.10 * go * beat + 0.35 * high; fore[1] = -0.1; fore[2] = 0;
    } else if (low) for (const [S, m] of [['R', -1], ['L', 1]]) if (this.held[S] && !this.held[S].strap) {
      // A blade goes low, out to the side and pointing ahead.
      const arm = k.bone(`arm${S}`).rot, fore = k.bone(`fore${S}`).rot, t = s.t ?? 0, set = (a, z, e) => { arm[0] = a; arm[1] = 0; arm[2] = m * z; fore[0] = e; fore[1] = 0; fore[2] = 0; };
      if (way === 'low') set(0.12 + 0.16 * go * beat * m, 0.10 + 0.05 * go, -0.42 - 0.18 * go); else if (way === 'guard') { if (clip !== 'hit') set(-0.30 + 0.03 * Math.sin(this.clock * 2.1), 0.16, -0.95); } else { const up = (clip === 'cast' ? 1 - smooth(clamp((t - 0.65) / 0.35)) : s.loop ? 1 - smooth(clamp((t - 0.65) / 0.35)) : 1) * smooth(clamp(t / 0.3)); if (S === 'R') set(-0.30 - 1.5 * up, 0.16 + 0.5 * up, -0.95 + 0.45 * up); else if (clip === 'win') set(-0.30, 0.3, -0.95); }
    }
    if (this.held.L?.strap) { const up = clip === 'attack' ? 0.4 : 0.75; const a = k.bone('armL').rot, f = k.bone('foreL').rot; a[0] = -0.5 * up; a[1] = 0; a[2] = 0.22; f[0] = -1.45 * up; f[1] = 0.5; }
    const open = clip === 'talk' ? 0.35 + 0.45 * Math.abs(Math.sin(this.clock * 9) * Math.cos(this.clock * 3.7)) : clip === 'yell' ? 0.9 : clip === 'win' ? 0.5 : clip === 'hit' ? 0.5 : clip === 'cast' ? 0.5 * Math.sin(Math.PI * clamp(s.t ?? 0)) : 0, stern = clip === 'attack' || clip === 'cast' ? 1 : clip === 'yell' ? 0.8 : s.stern ?? 0, lift = clip === 'win' || clip === 'wave' ? 0.8 : clip === 'hit' ? 1 : clip === 'talk' ? 0.3 + 0.3 * Math.sin(this.clock * 2.3) : 0;
    k.turn('jaw', 0.3 * open);
    for (const [S, m] of [['L', 1], ['R', -1]]) { k.turn(`eye${S}`, 0, 0, m * (0.24 * stern - 0.1 * lift)); k.move(`eye${S}`, 0, 0.011 * lift - 0.006 * stern, 0); }
    if (this.head !== 1) k.scale('head', this.head);
    if (s.shift) k.move('hips', ...s.shift);
    s.pose?.(k); // (Someone else's hand on the puppet, over the clip.)
    // His cape, hat and beard go after him.
    const w = this.sway, P = this.p, v = w.last && dt > 0 ? [(P[0] - w.last[0]) / dt, (P[2] - w.last[2]) / dt] : [0, 0], c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    w.last = [P[0], P[1], P[2]];
    w.jumped = Math.hypot(...v) > 20; const fast = w.jumped ? [0, 0] : v, ahead = fast[0] * n + fast[1] * c, across = fast[0] * c - fast[1] * n;
    w.vz += ((ahead * 0.16 + 0.05 * Math.sin(this.clock * 1.7) - w.z) * 34 - w.vz * 7) * Math.min(dt, 0.05); w.vx += ((-across * 0.14 + 0.03 * Math.sin(this.clock * 1.1) - w.x) * 34 - w.vx * 7) * Math.min(dt, 0.05);
    w.z = clamp(w.z + w.vz * Math.min(dt, 0.05), -0.4, 1.2); w.x = clamp(w.x + w.vx * Math.min(dt, 0.05), -0.5, 0.5);
    const lean = k.bone('spine').rot[0] + k.bone('chest').rot[0];
    k.turn('cape1', Math.max(0.02, w.z * 0.42 + lean * 0.6), 0, w.x * 0.3); k.turn('cape2', w.z * 0.34 + 0.05 * Math.sin(this.clock * 3 + 1), 0, w.x * 0.3); k.turn('cape3', w.z * 0.3 + 0.09 * Math.sin(this.clock * 3.7), 0, w.x * 0.25);
    k.turn('hat1', -0.18 - w.z * 0.35, 0, w.x * 0.6 + 0.04 * Math.sin(this.clock * 2)); k.turn('beard1', 0.12 * w.z + 0.03 * Math.sin(this.clock * 2.2), 0, w.x * 0.3);
    if (this.fade < FADE && this.posed) { const mix = smooth(this.fade / FADE); k.pose.forEach((q, b) => [q.rot, q.move, q.scale].forEach((to, g) => { for (let a = 0; a < 3; a++) { const was = this.from[b * 9 + g * 3 + a]; to[a] = was + (to[a] - was) * mix; } })); }
    for (const S of ['L', 'R']) { const h = this.held[S] ?? (S === 'L' && this.both > 0.5 ? this.held.R : null); curlFingers(k, FINGERS, h ? (h.strap ? 'fist' : fistOf(h.radius ?? 0.016).shape) : clip === 'cast' ? 'open' : clip === 'attack' || clip === 'stance' ? 'fist' : 'relaxed', S); }
    // (In a robe nobody kicks his heels up as he runs.)
    if (this.robed && go) for (const S of ['L', 'R']) { const shin = k.bone(`shin${S}`).rot; if (shin[0] > 0) shin[0] *= clip === 'run' ? 0.62 : 0.8; }
    k.compute(); this.slope = null; if (this.land && !this.far) { if (!this.posed || w.jumped) this.feet.lift(); if (clip === 'ko') { const up = upFrom(this.land, this.p[0], this.p[2], 0.7), t = smooth(clamp(s.t ?? 1)); this.slope = leanTo(unit([up[0] * t, 1 + (up[1] - 1) * t, up[2] * t])); this.feet.lift(); } else this.feet.step(this, dt); } else this.feet.drop = 0;
    if (this.drape) { if (!this.posed || dt <= 0) this.drape.first = true; this.bones.set(k.matrices, 0); this.drape.hang(this.bones, dt, [w.x, w.z], this.caped); if (this.caped) k.matrices.set(this.bones.subarray(0, k.matrices.length)); } this.posed = true;
    // Then all of it is moved clear of him.
    const ease = (v, to) => (dt > 0 ? v + clamp(to - v, -dt * 6, dt * 6) : to); this.up = ease(this.up, upright ? 1 : 0); this.down = ease(this.down, low ? 1 : 0); this.both = this.held.R ? ease(this.both, two ? 1 : 0) : 0; for (const w of ['low', 'guard', 'high']) this.ways[w] = ease(this.ways[w], way === w ? 1 : 0);
    const down = clip === 'ko' && (s.t ?? 1) >= 0.45;
    if (!this.far) {
      const c2 = this.clear, anew = dt <= 0 || clip === 'attack' || (this.turns = (this.turns + 1) % 3) === 0; c2.begin((this.shell ??= shellFor(this.wear)), this.bags());
      for (const S of ['L', 'R']) { const h = this.held[S], { f } = fistOf(h?.radius ?? 0.016), fist = S === 'R' ? [-f.middle[0], f.middle[1], f.middle[2]] : f.middle, thing = h && !h.strap && !down ? { at: () => this.held3(S), rows: (h.rows ??= rowsOf(h.points)), y: gripAt(h, this.up, this.both), stiff: this.up > 0.5, both: this.both > 0.5 } : null; this.grips[S] = c2.settle(S, fist, thing, dt, anew) ?? (down && h && !h.strap ? this.held3(S) : null); }
      // The other hand takes hold of what is swung with two.
      if (this.both > 0 && this.grips.R && !this.held.L) { const h = this.held.R, { f } = fistOf(h.radius ?? 0.016), y = secondAt(h); c2.join('L', this.grips.R, invert(heldRest(f, 'L', 0)), y, gripAt(h, this.up, this.both) - 0.12, h.scale ?? 1, smooth(this.both), dt, h.rows); } else c2.roll = undefined;
    } else for (const S of ['L', 'R']) { const h = this.held[S]; this.grips[S] = h && !h.strap ? this.held3(S) : null; }
    if (clip === 'ko' && !this.far) for (const S of ['L', 'R']) {
      // (Down and out, he has let go of it: it lies beside him.)
      const h = this.held[S]; if (!h || h.strap) continue; const s2 = h.scale ?? 1, m = S === 'R' ? -1 : 1, wide = Math.max(0.62, ...['s', 'e', 'w'].map((n) => m * this.clear.at(S, n)[0] + (n === 'w' ? 0.24 : 0.16)), ...(this.drape?.lines ?? []).flat().map((q) => m * q[0] + 0.14)); this.grips[S] = blend(this.grips[S], [0, m * s2 * 0.10, s2, m * wide, s2, 0, 0, 0.035, 0, s2 * 0.995, m * -s2 * 0.10, -gripAt(h) * s2], smooth(clamp((s.t ?? 1) * 2.2)));
    }
    this.bones.set(k.matrices, 0); this.row.data.set(k.matrices, 0); if (this.drape) this.row.data.set(this.bones.subarray(FIRST * 12), FIRST * 12);
    this.row.data.set(this.stain, STAIN * 4);
    this.row.touch();
    return this;
  }
  /** What hangs at his side, as something to keep clear of: [from, to, how thick]. */
  bags() {
    this.sacks ??= this.wear.filter((w) => w.shape?.bag).map((w) => w.shape.bag);
    return this.sacks.map(({ on, a, b, r }) => { const M = this.bones, at = (p) => { const q = [0, 0, 0]; for (const [n, w] of on) for (let c = 0; c < 3; c++) q[c] += w * (M[n * 12 + c * 4] * p[0] + M[n * 12 + c * 4 + 1] * p[1] + M[n * 12 + c * 4 + 2] * p[2] + M[n * 12 + c * 4 + 3]); return q; }; return [at(a), at(b), r]; });
  }
  /** Where point `q` of bone `b` (at rest) is in the world. */
  point(b, q) { const [x, y, z] = this.skeleton.point(b, q), M = this.matrix(); return [M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]]; }
  get top() { return this.p[1] + 1.8 * this.build[1] * this.scale * this.size; }
  get middle() { return [this.p[0], this.p[1] + 1.05 * this.build[1] * this.scale * this.size, this.p[2]]; }

  /** His place in the world as a 3×4 matrix. */
  matrix() {
    const s = this.scale * this.size, [bx, by, bz] = this.build, c = Math.cos(this.yaw), n = Math.sin(this.yaw), q = Math.cos(this.roll), r = Math.sin(this.roll), M = [c * bx * s * q, -c * by * s * r, n * bz * s, this.p[0], bx * s * r, by * s * q, 0, this.p[1] + this.feet.drop * by * s, -n * bx * s * q, n * by * s * r, c * bz * s, this.p[2]], L = this.slope; if (!L) return M;
    const o = M.slice(); for (let g = 0; g < 3; g++) for (let r2 = 0; r2 < 3; r2++) M[r2 * 4 + g] = L[r2 * 3] * o[g] + L[r2 * 3 + 1] * o[4 + g] + L[r2 * 3 + 2] * o[8 + g]; return M;
  }
  /** Puts him, his clothes and what he holds in this frame's picture. */
  draw(near = true) {
    this.far = !near; const M = this.matrix(), put = (mesh, m, row, tint = null) => { const [d, o] = this.r.instance(mesh); for (let i = 0; i < 12; i++) d[o + i] = m[i]; d.set(tint ?? [1, 1, 1, 0], o + 12); d[o + 16] = this.seed; d[o + 17] = row; d[o + 18] = this.gone; d[o + 19] = this.flash; return INSTANCE; };
    put((this.bodies ??= bodyIn(this.wear))[near ? 0 : 1], M, this.row.r);
    for (const w of this.wear) put(w, M, this.row.r);
    for (const S of ['R', 'L']) { const h = this.held[S]; if (h) put(h.mesh, this.heldMatrix(S, M), this.kept ? -2 : -1, h.tint); }
  }
  /** Where what hand `S` holds is, in his own space, before it is moved clear: as the hand has it, or upright (a staff), or low (a blade), or on its way from one to the other. */
  held3(S) {
    const h = this.held[S], k = this.skeleton, hand = boneMatrix(k, boneIndex.get(`hand${S}`)), { f } = fistOf(h.radius ?? 0.016), s = h.scale ?? 1, y = gripAt(h, this.up, this.both), as = compose(hand, heldRest(f, S, y * s, [s, s, s])), to = Math.max(this.up, this.down); if (to <= 0) return as;
    const m = S === 'R' ? [-f.middle[0], f.middle[1], f.middle[2]] : f.middle, g = [0, 1, 2].map((r) => hand[r * 4] * m[0] + hand[r * 4 + 1] * m[1] + hand[r * 4 + 2] * m[2] + hand[r * 4 + 3]), side = S === 'R' ? -1 : 1;
    // (No lower than keeps its point off the ground.)
    const long = ((h.tip ?? 1) - y) * s, w = this.ways, Y = this.up > 0 && this.carry === 'staff' ? unit(this.state.staff ?? [0, 1, 0.10]) : unit([0, 1, 2].map((i) => w.low * [side * 0.34, Math.max(-0.52, -Math.max(0.05, g[1] - 0.22) / long * 1.05), 0.84][i] + w.guard * [side * 0.10, 0.62, 0.76][i] + (S === 'R' ? w.high : 0) * [side * 0.16, 1, 0.12][i] + (S === 'R' ? 0 : w.high) * [side * 0.10, 0.62, 0.76][i])), z0 = this.carry === 'staff' ? [0, 0, 1] : [side, 0, 0], d = dot(z0, Y), z = unit(z0.map((v, i) => v - Y[i] * d)), x = cross(Y, z);
    return blend(as, [0, 1, 2].flatMap((r) => [x[r] * s, Y[r] * s, z[r] * s, g[r] - Y[r] * y * s]), smooth(to));
  }
  heldMatrix(S, M = this.matrix()) {
    const h = this.held[S]; if (h.strap) return compose(M, compose(boneMatrix(this.skeleton, boneIndex.get(`fore${S}`)), h.strap));
    return compose(M, this.grips[S] ?? this.held3(S));
  }
  /** Where the end of what he holds is (a staff's head, a blade's point). */
  tip(S = 'R') { const h = this.held[S]; if (!h) return this.point(`hand${S}`, still.pivots[boneIndex.get(`hand${S}`)]); const M = this.heldMatrix(S), t = h.tip ?? 1.5; return [M[1] * t + M[3], M[5] * t + M[7], M[9] * t + M[11]]; }
  free() { this.row.free(); }
}
