/**
 * People: Paint Guy, and everyone else, who are all Paint Guy in other colors, other proportions and other clothes. He is posed by the
 * engine's own clips (madness-engine/people/human/motion) on his own bones, closes his fists as he does there, and is moved on the GPU.
 */
import { Skeleton } from 'madness-engine/models/rig';
import { moveHuman } from 'madness-engine/people/human/motion';
import { boneMatrix, compose, fistRound, heldRest, wrapShape } from 'madness-engine/people/shonen/grip';
import { curlFingers } from 'madness-engine/people/shonen/hands';
import { BONES, FINGERS, LODS, PAINT } from '../bake/figure.js';
import { clamp, lin, linear, rgb, smooth } from '../paint/math.js';
import { BEARD, FLAGS, PALETTE, SKIN, STAIN } from '../paint/renderer.js';
import { INSTANCE } from '../paint/gl.js';
import { lay, unpack } from '../paint/unpack.js';
import { FACE, makeFaces } from './faces.js';

/** Bones of his clothes, that swing after him: a cape in three, the tip of a hat, a beard. */
const EXTRA = [['cape1', 'chest', [0, 1.38, -0.12]], ['cape2', 'cape1', [0, 1.02, -0.15]], ['cape3', 'cape2', [0, 0.66, -0.18]], ['hat1', 'head', [0, 1.90, 0]], ['beard1', 'jaw', [0, 1.50, 0.10]]];
export const ALL_BONES = [...BONES, ...EXTRA];
export const boneIndex = new Map(ALL_BONES.map(([n], i) => [n, i]));
/** The palette's slots. 0 to 7 are his own, the rest his clothes'. */
export const SLOTS = ['skin', 'shirt', 'trousers', 'shoe', 'sole', 'brush', 'mouth', 'ink', 'robe', 'trim', 'hat', 'metal', 'leather', 'hair', 'cloth', 'gem'];
export const slotOf = (name) => SLOTS.indexOf(name);
/** His own colors (madness-engine's PAINT_LOOK), and his clothes'. */
const PLAIN = { skin: '#d3a789', beard: '#2b2727', shirt: '#44719a', trousers: '#66615f', shoe: '#4a3a33', sole: '#b9b3aa', brush: '#4b423f', mouth: '#1d1415', ink: '#1a1617', robe: '#35608c', trim: '#c99a3f', hat: '#2f557e', metal: '#8d97a3', leather: '#6b4429', hair: '#3b2a22', cloth: '#b8a888', gem: '#e8b93a' };

let bodies = null, raw = null;
export const bodyData = () => (raw ??= LODS.map(unpack));
export function loadFigures(renderer) {
  bodies = bodyData().map((m) => renderer.mesh(lay(m), { outline: true }));
  const f = makeFaces(PAINT);
  renderer.setFaces(f.layers, f.width, f.height);
}
export const PATCH = { patch: PAINT.patch.slice(0, 4), size: [...PAINT.patch.slice(4), 0, 0], middle: PAINT.middle };

const still = new Skeleton(ALL_BONES), WRIST = still.pivots[boneIndex.get('handL')], fists = new Map();
const fistOf = (radius) => { const k = Math.round(radius * 500); if (!fists.has(k)) { const f = fistRound(FINGERS, WRIST, radius); fists.set(k, { f, shape: wrapShape(FINGERS, f, 0) }); } return fists.get(k); };
const FADE = 0.2;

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
    this.sway = { x: 0, z: 0, vx: 0, vz: 0, last: null }; this.posed = false;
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
  hold(thing, hand = 'R') { this.held[hand] = thing; return this; }

  /** What he does now: a clip of the engine's, crossfaded to from what he did. */
  play(state) { if (state.clip !== this.state.clip || state.attack !== this.state.attack || state.dance !== this.state.dance) { this.save(); this.fade = 0; } this.state = state; return this; }
  save() { this.skeleton.pose.forEach((q, b) => { this.from.set(q.rot, b * 9); this.from.set(q.move, b * 9 + 3); this.from.set(q.scale, b * 9 + 6); }); }

  /** Moves him on by `dt` and works out his bones. */
  step(dt) {
    this.clock += dt; this.fade = Math.min(FADE, this.fade + dt);
    const k = this.skeleton, s = this.state, clip = s.clip, armed = this.held.R && this.held.L && !this.held.L.strap ? 'both' : this.held.R ? 'R' : null, upright = this.carry === 'staff' && ['idle', 'walk', 'talk', 'run', 'sit'].includes(clip);
    k.reset();
    moveHuman(k, { time: this.clock, seed: this.seed, speed: 1, ...s }, { attack: s.attack ?? 'slash', stance: this.stance ?? 'boxing', ...(armed && !upright && this.carry !== 'low' ? { armed, both: false } : armed && clip === 'attack' ? { armed, both: false } : {}), heavy: s.heavy ?? 0 });
    if (upright && this.held.R) {
      // A staff goes upright beside him, and is set down with every other step.
      const go = clip === 'walk' || clip === 'run' ? 1 : 0, beat = Math.sin((s.time ?? this.clock) * (clip === 'run' ? 15 : 9) * 0.5);
      const arm = k.bone('armR').rot, fore = k.bone('foreR').rot; arm[0] = -0.42 - 0.16 * go * beat; arm[1] = 0; arm[2] = -0.24; fore[0] = -1.02 + 0.10 * go * beat; fore[1] = -0.1; fore[2] = 0;
    }
    if (this.held.L?.strap) { const up = clip === 'attack' ? 0.4 : 0.75; const a = k.bone('armL').rot, f = k.bone('foreL').rot; a[0] = -0.5 * up; a[1] = 0; a[2] = 0.22; f[0] = -1.45 * up; f[1] = 0.5; }
    const open = clip === 'talk' ? 0.35 + 0.45 * Math.abs(Math.sin(this.clock * 9) * Math.cos(this.clock * 3.7)) : clip === 'yell' ? 0.9 : clip === 'win' ? 0.5 : clip === 'hit' ? 0.5 : clip === 'cast' ? 0.5 * Math.sin(Math.PI * clamp(s.t ?? 0)) : 0, stern = clip === 'attack' || clip === 'cast' ? 1 : clip === 'yell' ? 0.8 : s.stern ?? 0, lift = clip === 'win' || clip === 'wave' ? 0.8 : clip === 'hit' ? 1 : clip === 'talk' ? 0.3 + 0.3 * Math.sin(this.clock * 2.3) : 0;
    k.turn('jaw', 0.3 * open);
    for (const [S, m] of [['L', 1], ['R', -1]]) { k.turn(`eye${S}`, 0, 0, m * (0.24 * stern - 0.1 * lift)); k.move(`eye${S}`, 0, 0.011 * lift - 0.006 * stern, 0); }
    if (this.head !== 1) k.scale('head', this.head);
    if (s.shift) k.move('hips', ...s.shift);
    // His cape, hat and beard go after him.
    const w = this.sway, P = this.p, v = w.last && dt > 0 ? [(P[0] - w.last[0]) / dt, (P[2] - w.last[2]) / dt] : [0, 0], c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    w.last = [P[0], P[1], P[2]];
    const fast = Math.hypot(...v) > 20 ? [0, 0] : v, ahead = fast[0] * n + fast[1] * c, across = fast[0] * c - fast[1] * n;
    w.vz += ((ahead * 0.16 + 0.05 * Math.sin(this.clock * 1.7) - w.z) * 34 - w.vz * 7) * Math.min(dt, 0.05); w.vx += ((-across * 0.14 + 0.03 * Math.sin(this.clock * 1.1) - w.x) * 34 - w.vx * 7) * Math.min(dt, 0.05);
    w.z = clamp(w.z + w.vz * Math.min(dt, 0.05), -0.4, 1.2); w.x = clamp(w.x + w.vx * Math.min(dt, 0.05), -0.5, 0.5);
    const lean = k.bone('spine').rot[0] + k.bone('chest').rot[0];
    k.turn('cape1', Math.max(0.02, w.z * 0.42 + lean * 0.6), 0, w.x * 0.3); k.turn('cape2', w.z * 0.34 + 0.05 * Math.sin(this.clock * 3 + 1), 0, w.x * 0.3); k.turn('cape3', w.z * 0.3 + 0.09 * Math.sin(this.clock * 3.7), 0, w.x * 0.25);
    k.turn('hat1', -0.18 - w.z * 0.35, 0, w.x * 0.6 + 0.04 * Math.sin(this.clock * 2)); k.turn('beard1', 0.12 * w.z + 0.03 * Math.sin(this.clock * 2.2), 0, w.x * 0.3);
    if (this.fade < FADE && this.posed) { const mix = smooth(this.fade / FADE); k.pose.forEach((q, b) => [q.rot, q.move, q.scale].forEach((to, g) => { for (let a = 0; a < 3; a++) { const was = this.from[b * 9 + g * 3 + a]; to[a] = was + (to[a] - was) * mix; } })); }
    for (const S of ['L', 'R']) { const h = this.held[S]; curlFingers(k, FINGERS, h ? (h.strap ? 'fist' : fistOf(h.radius ?? 0.016).shape) : clip === 'cast' ? 'open' : clip === 'attack' || clip === 'stance' ? 'fist' : 'relaxed', S); }
    k.compute(); this.posed = true;
    this.row.data.set(k.matrices, 0);
    this.row.data.set(this.stain, STAIN * 4);
    this.row.touch();
    return this;
  }
  /** Where point `q` of bone `b` (at rest) is in the world. */
  point(b, q) { const [x, y, z] = this.skeleton.point(b, q), s = this.scale * this.size, [bx, by, bz] = this.build, c = Math.cos(this.yaw), n = Math.sin(this.yaw), X = x * bx * s, Z = z * bz * s; return [this.p[0] + X * c + Z * n, this.p[1] + y * by * s, this.p[2] - X * n + Z * c]; }
  get top() { return this.p[1] + 1.8 * this.build[1] * this.scale * this.size; }
  get middle() { return [this.p[0], this.p[1] + 1.05 * this.build[1] * this.scale * this.size, this.p[2]]; }

  /** His place in the world as a 3×4 matrix. */
  matrix() { const s = this.scale * this.size, [bx, by, bz] = this.build, c = Math.cos(this.yaw), n = Math.sin(this.yaw), q = Math.cos(this.roll), r = Math.sin(this.roll); return [c * bx * s * q, -c * by * s * r, n * bz * s, this.p[0], bx * s * r, by * s * q, 0, this.p[1], -n * bx * s * q, n * by * s * r, c * bz * s, this.p[2]]; }
  /** Puts him, his clothes and what he holds in this frame's picture. */
  draw(near = true) {
    const M = this.matrix(), put = (mesh, m, row, tint = null) => { const [d, o] = this.r.instance(mesh); for (let i = 0; i < 12; i++) d[o + i] = m[i]; d.set(tint ?? [1, 1, 1, 0], o + 12); d[o + 16] = this.seed; d[o + 17] = row; d[o + 18] = this.gone; d[o + 19] = this.flash; return INSTANCE; };
    put(bodies[near ? 0 : 1], M, this.row.r);
    for (const w of this.wear) put(w, M, this.row.r);
    for (const S of ['R', 'L']) { const h = this.held[S]; if (h) put(h.mesh, this.heldMatrix(S, M), this.kept ? -2 : -1, h.tint); }
  }
  heldMatrix(S, M = this.matrix()) {
    const h = this.held[S], k = this.skeleton, hand = boneMatrix(k, boneIndex.get(`hand${S}`)), { f } = fistOf(h.radius ?? 0.016), s = h.scale ?? 1;
    const y = h.at ?? ((h.grip?.bottom ?? 0) + (h.grip?.top ?? 0.2)) / 2;
    if (h.strap) { const fore = boneMatrix(k, boneIndex.get(`fore${S}`)); return compose(M, compose(fore, h.strap)); }
    if (this.carry === 'staff' && ['idle', 'walk', 'talk', 'run', 'sit'].includes(this.state.clip)) {
      const m = S === 'R' ? [-f.middle[0], f.middle[1], f.middle[2]] : f.middle, at = [0, 1, 2].map((r) => hand[r * 4] * m[0] + hand[r * 4 + 1] * m[1] + hand[r * 4 + 2] * m[2] + hand[r * 4 + 3]), t = 0.10, c = Math.cos(t), n = Math.sin(t);
      return compose(M, [s, 0, 0, at[0], 0, s * c, -s * n, at[1] - y * s * c, 0, s * n, s * c, at[2] - y * s * n]);
    }
    return compose(M, compose(hand, heldRest(f, S, y * s, [s, s, s])));
  }
  /** Where the end of what he holds is (a staff's head, a blade's point). */
  tip(S = 'R') { const h = this.held[S]; if (!h) return this.point(`hand${S}`, still.pivots[boneIndex.get(`hand${S}`)]); const M = this.heldMatrix(S), t = h.tip ?? 1.5; return [M[1] * t + M[3], M[5] * t + M[7], M[9] * t + M[11]]; }
  free() { this.row.free(); }
}
