/** The fight as it is seen: who stands where, the camera, and the acting out of what the rules (engine.js) say has happened. */
import { PIGMENTS, STATUSES } from '../data/pigments.js';
import { HEROES } from '../data/heroes.js';
import { armHero, body, heroBody } from '../figures/cast.js';
import { FOE, SPELLS, beads, gather } from '../fx/spells.js';
import { Fx, SHAPE, colorsOf } from '../fx/fx.js';
import { add, angleTo, clamp, lerp, lin, mul, smooth, sub, unit as norm } from '../paint/math.js';

const BIG = { gate: 2.4, golem: 1.3, serpent: 1.3, dragon: 2.4, server: 1.1, scraper: 1.9, slime: 0.85, bubble: 1.5, absolute: 1.8, hand: 1.2, spider: 1.2, eye: 0.9, whale: 2.2 };
/** Someone in the fight: their body, and where they are put. */
class Player {
  constructor(stage, u, b) { this.stage = stage; this.u = u; this.b = b; this.home = [0, 0, 0]; this.yaw = 0; this.act = null; this.clip = 'idle'; this.lift = 0; this.wide = u.side === 'party' ? 0.9 : clamp((BIG[u.def.rig] ?? 0.8) * (u.def.scale ?? 1), 0.7, 3.2); this.big = b.size; this.sink = 0; this.sinkTo = 0; this.dye = 0; this.dyed = [1, 1, 1]; this.drip = 0; }
  get tall() { return Math.max(0.8, this.b.top - this.b.p[1]); }
  foot() { return [this.b.p[0], this.stage.ground(this.b.p[0], this.b.p[2]), this.b.p[2]]; }
  mid() { return this.b.middle; }
  head() { return [this.b.p[0], this.b.top, this.b.p[2]]; }
  tip() { return this.b.tip(); }
  /** Plays `clip` once over `time` seconds. */
  play(clip, time = 0.6, more = {}) { this.act = { clip, time, t: 0, ...more }; return this; }
  step(dt) {
    const { b, u } = this, a = this.act; if (a) { a.t += dt / a.time; if (a.t >= 1) { this.act = null; if (a.keep) this.clip = a.clip; } }
    const low = u.side === 'party' && u.hp > 0 && u.hp < u.max.hp * 0.25, rest = u.hp <= 0 ? { clip: 'ko', t: 1 } : this.clip === 'win' ? { clip: 'win' } : u.soaked ? { clip: 'hit', t: 0.55 } : u.guarding ? { clip: 'stance' } : low ? { clip: 'stance' } : u.side === 'party' ? { clip: 'idle' } : { clip: 'idle' };
    b.play(this.act ? { ...this.act, t: clamp(this.act.t) } : this.moving ? { clip: 'run', time: this.stage.fx.time } : rest);
    b.yaw += angleTo(b.yaw, this.yaw) * Math.min(1, dt * 10); b.flash = Math.max(0, b.flash - dt * 5); if (u.side === 'party' && u.hp >= 0) { const e = this.stage.seen ?? this.stage.eye, d = Math.hypot(e[0] - b.p[0], (e[1] - b.p[1] - 1.1) * 0.7, e[2] - b.p[2]); b.gone = clamp((2.5 - d) / 0.8); } this.sink += (this.sinkTo - this.sink) * Math.min(1, dt * 4); b.size += ((u.size ?? 1) * this.big - b.size) * Math.min(1, dt * 3);
    b.land = this.lift > 0.02 || this.sink > 0.02 ? null : this.stage.ground; b.p[1] = this.stage.ground(b.p[0], b.p[2]) + this.lift - this.sink * this.tall * 0.72;
    // Wet paint still on them, and what ails them.
    const pig = u.residue, want = u.soaked ? 0.8 : pig ? 0.42 : 0; this.dye += (want - this.dye) * Math.min(1, dt * 4); if (pig) this.dyed = pig === 'tit' ? [1, 0.98, 0.9] : colorsOf(pig).main; b.stain = [...this.dyed, this.dye]; const { fx } = this.stage;
    if (u.hp > 0 && this.stage.live) { this.drip -= dt; if (this.drip <= 0) { this.drip = u.soaked ? 0.05 : 0.16; const p = this.mid(), w = this.wide * 0.4, at = [p[0] + (Math.random() - 0.5) * w * 2, p[1] + (Math.random() - 0.3) * this.tall * 0.5, p[2] + (Math.random() - 0.5) * w * 2]; if (pig || u.soaked) fx.bit(at, { color: this.dyed, r0: 0.05, r1: 0.03, g: 7, life: 0.8, stretch: 1, shape: 0 }); if (u.status.burn) fx.bit(at, { color: Math.random() < 0.5 ? '#cf3b2a' : '#e8902a', shape: 3, r0: 0.13, r1: 0.03, v: [0, 1.6, 0], life: 0.5 }); if (u.status.regen) fx.bit(at, { color: '#e8ffd8', light: true, shape: 10, r0: 0.06, r1: 0.02, v: [0, 0.7, 0], life: 0.8 }); if (u.status.chill) fx.bit(at, { color: '#9fd0e6', shape: 7, r: 0.06, v: [0, -0.4, 0], life: 0.9 }); if (u.status.slop) fx.bit(at, { color: '#8a8a4a', shape: 0, r0: 0.06, r1: 0.04, g: 4, life: 0.7 }); if (u.status.veil) fx.bit(at, { color: '#8a7aa8', shape: 8, r0: 0.2, r1: 0.4, life: 0.8, alpha: 0.35 }); if (u.status.shock) fx.bit(at, { color: '#ffe58a', light: true, shape: 10, r0: 0.12, r1: 0.03, life: 0.2 }); } }
    b.step(dt);
  }
}
/** Someone who comes when called: walks a path and goes. */
class Guest {
  constructor(stage, rig, o) { this.stage = stage; this.b = body(stage.r, { rig, look: o.look, scale: o.scale, options: o.options }); this.b.gone = 1; this.act = null; stage.guests.push(this); }
  at(p) { this.b.p = [p[0], this.stage.ground(p[0], p[2]), p[2]]; return this; }
  look(d) { this.b.yaw = Math.atan2(d[0], d[2]); return this; }
  mid() { return this.b.middle; }
  play(clip, time = 0.6) { this.act = { clip, time, t: 0 }; return this; }
  arrive(time, pig) { const { fx } = this.stage; if (pig) for (let i = 0; i < 6; i++) fx.after(i * 0.05, () => fx.splash(add(this.mid(), [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]), pig, 1, { n: 8 })); return fx.during(time, (t) => { this.b.gone = 1 - smooth(t); }); }
  /** Along `path(t)` for `life` seconds. `at` is when it lands and `land` what happens then. */
  go(path, life, { yaw = 0, tip = 0, hop = 0, pitch = null, free = false, at = 0.5, land = null } = {}) { let done = false, last = 0; this.b.yaw = yaw; this.run = true; return this.stage.fx.during(life, (t) => { const p = path(t), y = this.stage.ground(p[0], p[2]); this.b.p = [p[0], free ? p[1] : y + hop * Math.abs(Math.sin(t * 26 + life * 40)), p[2]]; this.b.gone = Math.max(0, 1 - t * 12, (t - 0.93) * 14); this.b.tilt = pitch ? pitch(t) : tip * smooth(t * 5); if (land && !done && t >= at) { done = true; land(); } last = t; }).then(() => { this.run = false; }); }
  leave(pig, time = 0.5) { const { fx } = this.stage; if (pig) beads(fx, this.mid(), '#ffffff', 16); fx.during(time, (t) => { this.b.gone = Math.max(this.b.gone, t); }).then(() => { this.b.free(); this.stage.guests = this.stage.guests.filter((g) => g !== this); }); }
  step(dt) { if (this.act) { this.act.t += dt / this.act.time; if (this.act.t >= 1) this.act = null; } this.b.land = this.stage.ground; this.b.play(this.act ?? { clip: this.run ? 'run' : 'idle' }); this.b.step(dt); }
}

/** A level clearing near (x, z), and which way round to stand in it. */
export function findSpot(world, x, z, r = 7, facing = 0, sun = null) {
  let best = null; const y0 = world.ground(x, z);
  for (let ring = 0; ring < (best && best.s > 4 ? 22 : 12) && !(best && best.s < 1.4); ring++) for (let i = 0; i < Math.max(1, ring * 6); i++) {
    const a = (i / Math.max(1, ring * 6)) * Math.PI * 2, X = x + Math.cos(a) * ring * 3.2, Z = z + Math.sin(a) * ring * 3.2, y = world.ground(X, Z); if (y < 0.7) continue;
    let rough = 0, wet = false; for (let k = 0; k < 8; k++) { const b = (k / 8) * Math.PI * 2, h = world.ground(X + Math.cos(b) * r, Z + Math.sin(b) * r); rough += Math.abs(h - y); if (h < 0.35) wet = true; }
    let walls = 0; for (let k = 6; k >= 2; k -= 2) if (!world.clear(X, Z, k)) walls += 1.6; const s = rough * 0.28 + walls + ring * 0.12 + (wet ? 2 : 0) + Math.abs(y - y0) * 0.05; if (!best || s < best.s) best = { x: X, z: Z, s };
  }
  best ??= { x, z, s: 9 };
  // Look the way that has the most room behind the camera, and the most to see.
  let yaw = facing, top = -1e9; for (let k = 0; k < 12; k++) { const a = facing + (k / 12) * Math.PI * 2, d = [Math.sin(a), Math.cos(a)], q = [d[1], -d[0]]; let s = -0.25 * Math.min(k, 12 - k); if (sun) { const cx = -d[0] * 7.4 + q[0] * 5.6, cz = -d[1] * 7.4 + q[1] * 5.6; s += (1.6 * (cx * sun[0] + cz * sun[2])) / (Math.hypot(cx, cz) * Math.hypot(sun[0], sun[2]) || 1); } for (const [f, l] of [[-7.7, 5.7], [-6.0, 4.4], [-4.2, 3.0]]) { const X = best.x + d[0] * f + q[0] * l, Z = best.z + d[1] * f + q[1] * l; if (!world.clear(X, Z, 2.4)) s -= 3; s -= Math.max(0, world.ground(X, Z) - world.ground(best.x, best.z) - 0.5) * 1.2; } for (const f of [26, 60, 120]) s -= Math.max(0, world.ground(best.x + d[0] * f, best.z + d[1] * f) - world.ground(best.x, best.z) - f * 0.14) * 0.12; if (s > top) { top = s; yaw = a; } }
  return { x: best.x, z: best.z, yaw };
}

export class Stage {
  constructor({ renderer, world, hud, sound = () => {} }) { this.r = renderer; this.world = world; this.hud = hud; this.sound = sound; this.ground = (x, z) => world.floor(x, z); this.fx = new Fx(renderer, this.ground); this.players = new Map(); this.guests = []; this.eye = [0, 5, 0]; this.at = [0, 0, 0]; this.domain = { r: 0, to: 0, color: [0.3, 0.3, 0.3], at: [0, 0, 0] }; this.live = false; }
  /** Sets everyone out. `bodies` lends the party's own bodies from the field. */
  open(battle, spot, bodies = {}) {
    this.battle = battle; this.live = true; this.d = [Math.sin(spot.yaw), 0, Math.cos(spot.yaw)]; this.q = [this.d[2], 0, -this.d[0]]; this.c = [spot.x, this.ground(spot.x, spot.z), spot.z]; this.players.clear(); this.size = 1; this.lent = bodies; this.r.clearStains(); this.fx.clear(); this.guests = [];
    const party = battle.party, slots = [[0, 0], [-1, -0.5], [1, -0.65], [0.05, -1.5]], order = ['bristle', 'nix', 'patch', 'kernel'], put = [[-0.75, 0.3], [-2.1, 0.6], [0.95, -0.6], [0.75, 1.3]];
    for (const u of party) { const i = party.length === 1 ? 0 : order.indexOf(u.id), [l, f] = party.length === 1 ? [0, 0] : put[i] ?? slots[0]; this.join(u, -3.0 + f, l, bodies[u.id]); }
    const foes = battle.foes, wide = foes.map((f) => clamp((BIG[f.def.rig] ?? 0.8) * (f.def.scale ?? 1), 0.7, 3.2)), room = wide.reduce((s, w) => s + w + 0.75, 0); this.size = clamp(Math.max(...foes.map((f) => (f.def.scale ?? 1) * (BIG[f.def.rig] ?? 0.8))) / 1.5, 1, 1.75); let x = -room / 2; foes.forEach((f, i) => { const l = x + (wide[i] + 0.75) / 2; x += wide[i] + 0.75; this.join(f, 2.6 + (this.size - 1) * 1.6 + (i % 2 ? 0.9 : 0), l); });
    this.cam('wide'); this.eye = this.shot.eye(); this.at = this.shot.at(); return this;
  }
  place(f, l) { return [this.c[0] + this.d[0] * f + this.q[0] * l, 0, this.c[2] + this.d[2] * f + this.q[2] * l]; }
  join(u, f, l, lent = null) { const b = lent ?? (u.side === 'party' ? heroBody(this.r, u.id, u.record?.gear) : body(this.r, u.def)); const p = new Player(this, u, b); p.lent = !!lent; p.home = this.place(f, l); p.slot = [f, l]; b.p = [p.home[0], this.ground(p.home[0], p.home[2]), p.home[2]]; p.yaw = b.yaw = this.facing(u); b.gone = 0; b.keep?.(1); this.players.set(u, p); return p; }
  /** Which way someone stands: at the others, and foes a little toward whoever is looking. */
  facing(u) { return Math.atan2(this.d[0], this.d[2]) + (u.side === 'party' ? 0 : Math.PI - 0.38); }
  of(u) { return this.players.get(u); }
  close() { for (const p of this.players.values()) if (!p.lent) p.b.free(); else { p.b.gone = 0; p.b.stain = [1, 1, 1, 0]; p.b.flash = 0; p.b.size = 1; p.b.play({ clip: 'idle' }); } for (const g of this.guests) g.b.free(); this.guests = []; this.players.clear(); this.fx.clear(); this.live = false; this.domain.r = this.domain.to = 0; }

  // ———————————————————————————————————————————————— the camera
  cam(name, who = null, cut = false) {
    const S = this.size, { c, d, q } = this, up = (p, y) => [p[0], p[1] + y, p[2]], go = (p, f, l, y) => [p[0] + d[0] * f + q[0] * l, p[1] + y, p[2] + d[2] * f + q[2] * l], party = () => { const l = [...this.players.values()].filter((p) => p.u.side === 'party'); return l.reduce((s, p) => add(s, mul(p.foot(), 1 / l.length)), [0, 0, 0]); }, foes = () => { const l = [...this.players.values()].filter((p) => p.u.side === 'foe' && p.u.hp > 0); return l.length ? l.reduce((s, p) => add(s, mul(p.foot(), 1 / l.length)), [0, 0, 0]) : go(c, 3, 0, 0); };
    const T = this.fx.time, drift = (k) => Math.sin(this.fx.time * 0.16 + k), one = who?.foot ? who : null, k = one ? Math.max(1, one.tall / 2.2) : 1;
    this.shot = ({
      wide: () => ({ eye: () => go(c, -7.4 * (0.7 + 0.3 * S) - 0.2, 5.6 + 0.4 * drift(0) + (S - 1) * 2, 3.3 * (0.6 + 0.4 * S) + 0.2 * drift(1)), at: () => go(c, 0.7, -0.35, 0.9 * (0.4 + 0.6 * S)), fov: 0.80 }),
      menu: () => { const tall = Math.max(1, ...[...this.players.values()].filter((p) => p.u.side === 'foe' && p.u.hp > 0).map((p) => p.tall)), more = Math.max(0, tall - 2.6); return { eye: () => { const p = one.home; return go([p[0], this.ground(p[0], p[2]), p[2]], -3.5 - more * 0.6, 2.1 + 0.15 * drift(2), 1.95 - Math.min(0.75, more * 0.16)); }, at: () => go(foes(), -1.4, -0.7, Math.max(0.9 * (0.5 + 0.5 * S), tall * 0.44)), fov: 0.82 + Math.min(0.2, more * 0.045) }; },
      caster: () => ({ eye: () => go(one?.foot() ?? party(), 2.5, 1.5 + 0.2 * drift(1), 1.35), at: () => up(one?.mid() ?? party(), 0.15), fov: 0.72 }),
      over: () => ({ eye: () => go(one.foot(), -4.6 * k, 2.0 * k, 1.8 * k), at: () => up(one.mid(), 0), fov: 0.74 }),
      low: () => ({ eye: () => go(one.foot(), -3.9 * k, -2.1 * k, 0.62), at: () => up(one.mid(), 0.45 * k), fov: 0.8 }),
      foes: () => ({ eye: () => go(foes(), -6.4 * S, -2.6, 2.7 * S), at: () => up(foes(), 0.9 * S), fov: 0.78 }),
      party: () => ({ eye: () => go(party(), 5.4, 2.0 + 0.3 * drift(1), 2.1), at: () => up(party(), 1.0), fov: 0.76 }),
      ally: () => ({ eye: () => go(one.foot(), 3.1, 1.7, 1.5), at: () => up(one.mid(), 0.05), fov: 0.72 }),
      high: () => ({ eye: () => go(foes(), -6.4 * S, 1.0, 7.2 * S), at: () => foes(), fov: 0.78 }),
      side: () => ({ eye: () => go(c, 0.2, -8.6, 2.1), at: () => up(c, 1.1), fov: 0.78 }),
      sky: () => ({ eye: () => go(party(), -2.6, 1.2, 0.9), at: () => who, fov: 0.95 }),
      look: () => { const f = who; return { eye: () => go(c, -9.0, 3.0, 2.0), at: () => mul(add(f(), up(foes(), 1.6)), 0.5), fov: 0.95 }; },
      glory: () => ({ eye: () => go(party(), 8.2, 2.4, 1.7), at: () => up(party(), 2.0), fov: 0.86 }),
      win: () => ({ eye: () => { const a = (this.fx.time - T) * 0.12 + 0.35; const p = party(); return go(p, Math.cos(a) * 5.4, Math.sin(a) * 5.4, 1.7); }, at: () => up(party(), 0.95), fov: 0.72 }),
    }[name] ?? (() => this.shot))(); this.shotName = name;
    // Where the way there would go through somebody, the picture cuts.
    const e = this.shot.eye(), a = this.shot.at(), v = norm(sub(a, e)), w = norm(sub(this.at, this.eye)); this.cut = cut || v[0] * w[0] + v[1] * w[1] + v[2] * w[2] < 0.55; return this;
  }
  camera(dt) {
    const e = this.shot.eye(), a = this.shot.at(), k = this.cut ? 1 : 1 - Math.exp(-dt * 4.6); this.cut = false; for (let i = 0; i < 3; i++) { this.eye[i] += (e[i] - this.eye[i]) * k; this.at[i] += (a[i] - this.at[i]) * k; } this.fov = lerp(this.fov ?? 0.78, this.shot.fov, k);
    let pull = 1; while (pull > 0.4 && !this.world.clear(lerp(this.at[0], this.eye[0], pull), lerp(this.at[2], this.eye[2], pull), 1.9)) pull -= 0.08; this.pull = lerp(this.pull ?? pull, pull, Math.min(1, dt * 8)); const E = [0, 1, 2].map((i) => lerp(this.at[i], this.eye[i], this.pull)), y = this.world.ground(E[0], E[2]) + 0.45, eye = [E[0], Math.max(E[1], y), E[2]], s = this.fx.shakes; this.seen = eye; const j = () => (Math.random() - 0.5) * s * 0.5; return { eye: [eye[0] + j(), eye[1] + j(), eye[2] + j()], at: [this.at[0] + j(), this.at[1] + j(), this.at[2] + j()], fov: this.fov };
  }

  // ———————————————————————————————————————————————— each frame
  step(dt) {
    this.fx.step(dt); const T = this.fx.dt ?? dt; for (const p of this.players.values()) p.step(T); for (const g of this.guests) g.step(T);
    const D = this.domain; D.r += (D.to - D.r) * (1 - Math.exp(-dt * (D.to > D.r ? 3.0 : 5))); if (D.r < 0.05 && !D.to) D.r = 0;
  }
  draw() { for (const p of this.players.values()) if (p.b.gone < 1) p.b.draw(true); for (const g of this.guests) if (g.b.gone < 1) g.b.draw(true); this.fx.draw(); this.fx.lay(this.stains); }
  /** How far the bare paper has got: into the sky, for the greatest spells. */
  get blank() { return clamp((this.domain.r - 18) / 160); }
  get stains() { return [this.c[0], this.c[2], 26, 1]; }
  get scene() { const D = this.domain, p = D.at; return { stains: this.stains, domain: D.r > 0.05 ? { at: [p[0], p[1], p[2], D.r], look: [...D.color, 1] } : null }; }
  /** Clears the paper round `u` (a caster at work), `pig` at its edge; without `u` lets the paint back. */
  /** `size` 1 for a small spell, 2 for one that takes in everybody, 3 for those that take the whole page. */
  bare(u = null, pig = 'cer', size = 1) { const r = [0, 7, 16, 500][size]; const D = this.domain; if (u) { D.at = this.of(u).foot(); D.color = pig === 'all' ? lin('#c89a30') : colorsOf(pig).main; D.to = r; } else D.to = 0; return this; }

  // ———————————————————————————————————————————————— acting it out
  async tell(events) {
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (e.t === 'cast' || e.t === 'item') { let j = i + 1; while (j < events.length && !['cast', 'item', 'turn'].includes(events[j].t)) j++; await this.cast(e, events.slice(i + 1, j)); i = j - 1; } else await this.show(e);
    }
    this.hud.refresh();
  }
  /** The tools a spell is given. */
  tools(from, to, hit, more = {}) {
    const S = this, F = from, wave = more.waves ?? []; const v = norm(sub(this.at, this.eye));
    return {
      fx: S.fx, from: F, to, at: (i) => wave[i] ?? null, hit, party: [...S.players.values()].filter((p) => p.u.side === 'party' && p.u.hp > 0), right: F.u.side === 'party' ? S.q : mul(S.q, -1), ahead: F.u.side === 'party' ? S.d : mul(S.d, -1), get view() { return norm(sub(S.at, S.eye)); }, seen: v,
      cam: (n, w) => S.cam(n, w), call: (rig, o) => new Guest(S, rig, o), good: false, ...more, waves: Math.max(1, wave.length),
      async rush(u, time = 0.24, attack = 'slash', heavy = 0, turn = 0) { const a = F.b.p.slice(), b = u.b.p, d = norm([b[0] - a[0], 0, b[2] - a[2]]), stop = u.wide * 0.62 + 0.75, c = turn ? Math.cos(turn) : 1, n = turn ? Math.sin(turn) : 0, D = [d[0] * c - d[2] * n, 0, d[0] * n + d[2] * c], to = [b[0] - D[0] * stop, 0, b[2] - D[2] * stop]; F.yaw = Math.atan2(b[0] - to[0], b[2] - to[2]); F.moving = true; await S.fx.during(time, (t) => { const k = smooth(t); F.b.p[0] = lerp(a[0], to[0], k); F.b.p[2] = lerp(a[2], to[2], k); }); F.moving = false; F.play('attack', heavy ? 0.6 : 0.42, { attack, heavy }); await S.fx.wait(heavy ? 0.30 : 0.17); },
      async leap(p) { const a = F.b.p.slice(), d = norm([p[0] - a[0], 0, p[2] - a[2]]), to = [p[0] - d[0] * 1.2, 0, p[2] - d[2] * 1.2]; F.play('leap', 0.6); await S.fx.during(0.52, (t) => { F.b.p[0] = lerp(a[0], to[0], t); F.b.p[2] = lerp(a[2], to[2], t); F.lift = 2.6 * 4 * t * (1 - t); }); F.lift = 0; F.play('attack', 0.4, { attack: 'smite', heavy: 1, t: 0.45 }); },
      async back() { const a = F.b.p.slice(), h = F.home; if (F.u.hp <= 0) return; await S.fx.during(0.24, (t) => { const k = smooth(t); F.b.p[0] = lerp(a[0], h[0], k); F.b.p[2] = lerp(a[2], h[2], k); F.lift = 0.5 * 4 * t * (1 - t); }); F.lift = 0; F.yaw = S.facing(F.u); },
    };
  }
  async cast(e, after) {
    const { u } = e, from = this.of(u), skill = e.skill, to = (e.targets ?? []).map((t) => this.of(t)).filter(Boolean), good = ['heal', 'help'].includes(skill?.kind) && (e.targets?.[0]?.side === u.side); if (!from) return;
    // What they say first, and what it costs, come first; then blows are sorted by which of the spell's several they belong to.
    const first = [], waves = []; let w = -1, begun = false; for (const x of after) { if (!begun && ['say', 'toll', 'rule', 'refuse', 'shield'].includes(x.t) && !(x.t === 'shield' && x.u === u)) { first.push(x); continue; } if (x.t === 'hit' || x.t === 'miss' || x.t === 'cover') { begun = true; if (x.wave !== undefined && x.wave > w) w = x.wave; } (waves[Math.max(0, w)] ??= []).push(x); }
    const many = (skill?.hits ?? 1) > 1, landed = new Set(), hit = (i) => { if (i === undefined || !many) { waves.forEach((l, k) => { if (!landed.has(k)) { landed.add(k); l.forEach((x) => this.show(x, true)); } }); } else if (!landed.has(i)) { landed.add(i); waves[i]?.forEach((x) => this.show(x, true)); } this.hud.refresh(); };
    if (e.t === 'item') { this.hud.banner(this.hud.itemName?.(e.item) ?? e.item); from.play('cast', 0.7); this.sound('item'); const c = this.tools(from, to, hit, { good: true }); await this.fx.wait(0.25); await (e.targets[0]?.side === 'party' ? (to.length > 1 ? SPELLS.healall(c) : SPELLS.heal(c)) : FOE.many({ ...c, waves: to.length, at: (i) => to[i], hit: () => hit() }, 'cad')); hit(); await this.rest(); return; }
    const at = many ? waves.map((l) => { const x = l.find((y) => y.t === 'hit' || y.t === 'miss'); return x ? this.of(x.u) : null; }) : []; const c = this.tools(from, to, hit, { waves: at, good, power: e.power }); if (u.side === 'party') { this.hud.banner(skill.name, null, skill.pig); } else if (!['Strike'].includes(skill.name)) this.hud.banner(skill.name, u.name, skill.pig);
    for (const x of first) await this.show(x); const pig = skill.pig === 'all' ? 'tit' : skill.pig; let fn;
    if (u.side === 'party') {
      const name = skill.fx && SPELLS[skill.fx] ? skill.fx : skill.summon ?? (SPELLS[skill.id] ? skill.id : skill.kind === 'heal' ? (skill.to === 'party' ? 'healall' : 'heal') : 'strike'); const magic = skill.kind === 'mag' || skill.kind === 'heal' || (skill.kind === 'help' && u.id === 'patch');
      if (name === 'ray' && skill.id === 'gentleray') c.power = 1; c.color = { bristle: '#3f6da3', nix: '#4a4358', patch: '#4a7a60', kernel: '#7a3a30' }[u.id]; if (first.some((x) => x.t === 'refuse') && !after.some((x) => x.t === 'hit')) { this.bare(); await this.refused(c, first.find((x) => x.t === 'refuse')); hit(); await this.rest(); return; }
      if (name === 'mergeall') this.bare(u, 'all', 3); if (magic && name !== 'mergeall') { from.play('cast', skill.wait > 1.1 ? 1.5 : 0.95); if (!this.domain.to) { this.cam('caster', from); await gather(c, pig ?? 'vir', 0.32); } this.sound('cast', pig); } fn = () => SPELLS[name](c);
    } else {
      this.cam('wide'); if (skill.kind === 'wait') { from.play('cast', 1.1); gather(c, 'tit', 0.8); await this.fx.wait(0.9); hit(); return this.rest(); }
      if (skill.kind === 'mag') { if (u.boss && skill.to === 'all') this.bare(u, pig, 2); from.play('cast', 0.9); this.sound('cast', pig); fn = () => (many ? FOE.many(c, pig) : skill.to === 'all' ? FOE.all(c, pig) : FOE.one(c, pig)); }
      else if (skill.kind === 'heal') { from.play('cast', 0.9); fn = () => (to.length > 1 ? SPELLS.healall(c) : SPELLS.heal(c)); } else if (skill.kind === 'help') { from.play('cast', 0.9); fn = () => (e.targets[0]?.side === 'party' ? FOE.talk(c) : FOE.help(c)); }
      else if (many) fn = () => SPELLS.flurry(c); else if (skill.to === 'all') fn = () => SPELLS.quake(c); else fn = () => (skill.pow > 1.25 ? SPELLS.heavy(c) : SPELLS.strike(c));
    }
    this.sound('go', skill); await fn(); this.bare(); hit(); await this.rest();
  }
  async refused(c, e) { const { fx } = this, p = this.of(e.u); this.cam('low', p); const f = p.mid(); for (let i = 0; i < 3; i++) fx.stroke((t) => { const a = Math.PI * (0.1 + 0.8 * t); return [f[0] - this.d[0] * 1.2 + this.q[0] * Math.cos(a) * (1 + i * 0.25), f[1] - 0.6 + Math.sin(a) * (1 + i * 0.25) * 1.3, f[2] - this.d[2] * 1.2 + this.q[2] * Math.cos(a) * (1 + i * 0.25)]; }, { color: '#c4633f', width: 0.09, draw: 0.2, hold: 0.4, fade: 0.3, delay: i * 0.05 }); this.hud.number(e.u, 'Refused', 'none'); this.sound('refuse'); await fx.wait(0.8); }
  async rest() { await this.fx.wait(0.16); for (const p of this.players.values()) { p.moving = false; if (p.u.hp > 0) { p.b.p[0] = p.home[0]; p.b.p[2] = p.home[2]; p.yaw = this.facing(p.u); } } this.cam('wide'); this.fx.tint(); }
  /** One thing that happened. `now` if it is part of a blow, and must not be waited for. */
  show(e, now = false) {
    const { fx, hud } = this, p = e.u && this.of(e.u), wait = (s) => (now ? null : fx.wait(s));
    switch (e.t) {
      case 'turn': hud.turn(e.u); return null;
      case 'hit': {
        if (e.none) { hud.number(e.u, 'No effect', 'none'); return null; } hud.number(e.u, e.n, e.crit ? 'crit' : e.weak ? 'weak' : e.resist ? 'resist' : e.tick ? 'tick' : 'hit', e.mix ? 'mix' : null); if (p) { p.b.flash = e.tick ? 0.4 : 0.75; if (e.u.hp > 0 && !e.tick) p.play('hit', 0.42); if (e.crit) { fx.shake(0.25).hold(0.08); fx.fling(p.mid(), e.pig ?? 'pay', 6, 0.03, 0.18, 3); } if (e.weak && e.pig) fx.splash(p.mid(), e.pig === 'all' ? 'tit' : e.pig, 0.8 * p.wide, { n: 10 }); if (e.u.guarding) fx.ring(p.foot(), 0.8, { color: '#3f6da3', width: 0.08, draw: 0.15, hold: 0.05, fade: 0.2 }); if (e.tick) fx.splash(p.mid(), e.tick === 'burn' ? 'cad' : 'vir', 0.5, { n: 6 }); }
        this.sound(e.tick ? 'tick' : 'hit', e); return e.tick ? wait(0.45) : null;
      }
      case 'miss': hud.number(e.u, 'Miss', 'miss'); if (p) { const a = p.b.p.slice(); fx.during(0.3, (t) => { const k = Math.sin(Math.PI * t) * 0.6; p.b.p[0] = a[0] + this.q[0] * k; p.b.p[2] = a[2] + this.q[2] * k; }); } this.sound('miss'); return null;
      case 'heal': if (e.n > 0) hud.number(e.u, e.n, 'heal'); return wait(0.25);
      case 'pigment': hud.number(e.u, `+${e.n}`, 'mp'); return null;
      case 'raise': hud.number(e.u, e.n, 'heal'); if (p) { p.act = null; p.b.gone = 0; beads(fx, p.mid(), '#fff4cc', 20); } this.sound('raise'); return wait(0.4);
      case 'ko': this.sound('ko', e.u); if (e.u.side === 'foe') { const c = p.mid(), pig = e.u.def.weak?.find((k) => k !== 'phys') ?? 'pay'; p.play('hit', 0.9); fx.during(e.u.boss ? 2.0 : 0.75, (t) => { p.b.gone = t; if (Math.random() < 0.6) fx.bit([c[0] + (Math.random() - 0.5) * p.wide, c[1] + (Math.random() - 0.5) * p.tall * 0.8, c[2] + (Math.random() - 0.5) * p.wide], { color: [p.b.look?.a ?? p.b.look?.robe ?? '#6a6a78', p.b.look?.b ?? '#4a4a55'][Math.random() < 0.5 ? 0 : 1], r0: 0.2 * p.wide, r1: 0.05, g: 3, up: 1, v: [0, 1.4, 0], life: 0.8, shape: [0, 2, 3][Math.floor(Math.random() * 3)] }); }); fx.stain(p.foot(), p.b.look?.a ?? p.b.look?.robe ?? '#6a6a78', p.wide * 1.1, 0.7); if (e.u.boss) { fx.shake(0.6).hold(0.25); fx.fling(c, pig, 16, 0.07, 0.4, 5); beads(fx, c, '#fffdf4', 40, 2); } } else p.play('ko', 0.7, { keep: false }); return wait(e.u.boss ? 1.6 : 0.4);
      case 'status': hud.status(e.u, e.id, e.on); if (e.on && p) { hud.number(e.u, STATUSES[e.id].name, STATUSES[e.id].good ? 'good' : 'bad'); this.sound(STATUSES[e.id].good ? 'good' : 'bad'); } return null;
      case 'immune': hud.number(e.u, 'Immune', 'none'); return null;
      case 'mix': { hud.mix(e.mix); if (p) { const c = p.mid(); fx.bit(c, { color: e.mix.color, r0: 0.4, r1: 1.9 * p.wide, life: 0.9, shape: SHAPE.splat }); for (let i = 0; i < 6; i++) fx.stroke((t) => { const a = (i / 6) * 6.28 + t * 4, r = 0.3 + t * 1.5 * p.wide; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a * 1.3) * 0.5, c[2] + Math.sin(a) * r]; }, { color: e.mix.color, width: 0.15, draw: 0.3, tail: 0.6, fade: 0.1 }); fx.stain(p.foot(), e.mix.color, 1.2 * p.wide); const s = this.r.project(c); if (s) for (let i = 0; i < 6; i++) { const a = i * 1.05; fx.wet([s.x + Math.cos(a) * 0.05, s.y + Math.sin(a) * 0.08], e.mix.color, 0.035, 0.8, [Math.cos(a) * 3, Math.sin(a) * 3]); } fx.shake(0.18).hold(0.06); } this.sound('mix'); return null; }
      case 'soaked': if (p) { fx.fling(p.mid(), e.u.residue ?? 'cer', 10, 0.05, 0.24, 4); fx.burst(p.head(), 30, { colors: ['#2c6fb3', '#9fd0e6', '#7a4a9a'], r: 0.12, speed: 3.4, up: 3, g: 9, life: 1, shape: [0, 2], stretch: 1, stain: 0.5 }); } hud.big('Soaked through!'); fx.shake(0.3).hold(0.12); this.sound('soaked'); return wait(0.5);
      case 'skip': hud.number(e.u, { soaked: 'Dripping', stun: 'Stunned', shock: 'Shorted', doubt: 'Prompted!', hush: 'Hushed' }[e.why], 'bad'); return wait(0.55);
      case 'say': hud.say(e.u, e.text); this.sound('shout', { id: e.u.id, text: e.text }); return wait(Math.min(2.2, 0.8 + e.text.length * 0.02));
      case 'cover': if (p) { const q = this.of(e.for), a = p.b.p.slice(); fx.during(0.5, (t) => { const k = Math.sin(Math.PI * t); p.b.p[0] = lerp(a[0], q.b.p[0] + this.d[0] * 0.7, k); p.b.p[2] = lerp(a[2], q.b.p[2] + this.d[2] * 0.7, k); }); } hud.number(e.u, 'Covers!', 'good'); return null;
      case 'join': { const n = this.battle.living('foe').length, near = [...this.players.values()].filter((x) => x.u.side === 'foe').map((x) => x.slot[1]); let l = 0; for (const t of [-3.4, 3.4, -5, 5, -2, 2, 0]) if (near.every((v) => Math.abs(v - t) > 1.3)) { l = t; break; } const j = this.join(e.u, 2.8 + (n % 2) * 0.9, l); j.b.gone = 1; fx.during(0.6, (t) => { j.b.gone = 1 - t; }); fx.splash(j.mid(), 'pay', 1); this.sound('join'); hud.refresh(); return wait(0.5); }
      case 'dive': if (p) { p.sinkTo = 1; fx.splash(p.foot(), 'cer', 1.6 * p.wide); hud.number(e.u, 'Submerges', 'none'); } return wait(0.4);
      case 'surface': if (p) { p.sinkTo = 0; fx.splash(p.foot(), 'cer', 2 * p.wide); hud.number(e.u, 'Surfaces!', 'weak'); } return null;
      case 'swell': if (p) fx.ring(p.foot(), 1.1 * p.wide, { color: '#e0b040', width: 0.08, draw: 0.2, hold: 0.1, fade: 0.3 }); return null;
      case 'shield': if (e.n > 0 && p) { hud.number(e.u, `Shield ${e.n}`, 'none'); fx.ring(p.foot(), 1.1 * p.wide, { color: '#c8b04a', width: 0.12, draw: 0.3, hold: 0.2, fade: 0.4 }); } return null;
      case 'steal': hud.number(e.u, e.item ? `Forked ${hud.itemName?.(e.item) ?? e.item}` : 'Nothing', e.item ? 'good' : 'none'); return null;
      case 'toll': hud.number(this.battle.party[0], `−${e.n} Tokens`, 'bad'); this.sound('coin'); return wait(0.25);
      case 'rule': hud.big(`New rule: no ${{ mag: 'magic', phys: 'arms', heal: 'healing', help: 'helping' }[e.kind]}`); return wait(0.9);
      case 'phase': if (p) { this.cam('low', p); fx.shake(0.4); fx.tint([1.15, 0.95, 0.95]); fx.after(0.6, () => fx.tint()); fx.splash(p.mid(), 'pay', 1.8 * p.wide); if (e.look && p.b.phase) p.b.phase(e.look); } this.sound('phase'); return wait(1.0);
      case 'guard': hud.number(e.u, `+${e.n}`, 'mp'); p?.play('stance', 0.5); return null;
      case 'scan': hud.scan?.(e.u); return null;
      case 'delay': hud.number(e.u, 'Pushed back', 'none'); return null;
      case 'answer': hud.number(e.u, 'Answers!', 'good'); return null;
      case 'gauge': hud.gauge(e.n); return null;
      case 'stuck': hud.big('No way out!'); return wait(0.6);
      default: return null;
    }
  }
  victory() { this.cam('win'); for (const p of this.players.values()) if (p.u.side === 'party' && p.u.hp > 0) { p.clip = 'win'; p.act = null; } }
  rearm(u) { armHero(this.r, this.of(u).b, u.record.gear); }
}
export { HEROES, PIGMENTS };
