/** Out in the world: walking, looking about, those who follow, those who roam, and everything one can stop at. */
import { FOLKS } from '../audio/key.js';
import { angleTo, clamp, hash, lerp, lin, random, smooth } from '../paint/math.js';
import { Form } from '../paint/form.js';
import { INSTANCE } from '../paint/gl.js';
import { body, heroBody } from '../figures/cast.js';
import { FOES, LEVELS, PACKS } from '../data/foes.js';
import { ITEMS } from '../data/items.js';
import { REGIONS, region } from '../world/land.js';
import { PEOPLE } from '../story/people.js';
import { DRESS, FOLK, OLD, WOMEN } from '../story/folk.js';
import { PAGES, room, spot, treasure } from './places.js';
import { give, levelOf } from '../core/state.js';

const TAU = Math.PI * 2, far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const HAIR = ['#2a1f1a', '#5a3a22', '#8a5a2a', '#c89a50', '#a84a2a', '#3a3a42', '#d8c8a8'], SKIN = ['#e0b494', '#c98f6a', '#a8744e', '#8a5a3c', '#f0c8a8', '#6a4630'], STYLES = ['bun', 'bob', 'long', 'braid', 'short', 'crop', 'topknot'];
export const SHOPS = { arms: 'Arms & Garb', magic: 'Staves & Robes', item: 'Sundries', charm: 'Charms', inn: 'The Inn' };
/** What someone of the towns looks like: their sort’s clothes, their own face, and no beard on a woman or dark hair on the old. */
export function dressed(sort, n, name) { const d = DRESS[sort], r = random(n * 97 + sort.length * 13), look = { ...d.look[Math.floor(r() * d.look.length)], hair: d.gray || OLD.has(name) ? ['#d8d4cc', '#b8b0a8', '#e8e4dc'][Math.floor(r() * 3)] : HAIR[Math.floor(r() * HAIR.length)], skin: SKIN[Math.floor(r() * SKIN.length)] }, covered = d.wear.some(([w, o]) => w === 'hood' && o?.up !== false), face = ['rosy', 'shaven', 'beard', 'rosy', 'pale'][Math.floor(r() * 5)]; look.beard = look.hair; const woman = WOMEN.has(name), hers = { crop: 'bob', topknot: 'bun' }, his = { bun: 'short', braid: 'crop' }; return { rig: 'human', face: sort === 'child' || (woman && face === 'beard') ? 'rosy' : face, look, wear: [...d.wear.map(([w, o]) => (o ? [w, o] : w)), ...(covered ? [] : [['hair', { style: ((s) => (woman ? hers : his)[s] ?? s)(sort === 'child' ? ['bob', 'crop', 'braid'][n % 3] : STYLES[Math.floor(r() * STYLES.length)]) }]])], build: d.build ?? [0.94 + r() * 0.14, 0.95 + r() * 0.09, 0.95 + r() * 0.14], scale: d.scale ?? 1, head: d.head ?? 1 }; }

export class Field {
  constructor(game) {
    this.g = game; this.r = game.renderer; this.world = game.world; this.bodies = {}; this.trail = []; this.cy = Math.PI; this.cp = 0.2; this.dist = 6.4; this.mobs = []; this.folk = []; this.cast = new Map(); this.wait = 0; this.calm = 3; this.still = 0; this.walked = 0; this.eye = [0, 0, 0]; this.aim = [0, 0, 0]; this.towns = new Set(); this.clock = 0; this.land = (x, z) => this.world.floor(x, z);
    const T = treasure(this.world); this.chests = T.chests; this.pages = T.pages; for (const c of this.chests) c.thing = this.world.add({ kind: 'chest', v: 0, x: c.at[0], y: this.world.ground(...c.at), z: c.at[1], yaw: c.yaw, s: 1, seed: hash(c.at[0], c.at[1]) * 9 });
    const f = new Form(3); f.color('#f7efdc').kind('paper'); f.box(0.34, 0.46, 0.008, { foot: false, wob: 0 }); f.color('#4a5a8a').kind('ink'); for (let i = 0; i < 6; i++) f.at([-0.02 + (i % 3) * 0.012, 0.15 - i * 0.055, 0.006], null, (q) => q.box(0.24 - (i % 3) * 0.05, 0.012, 0.004, { foot: false, wob: 0 })); this.leaf = this.r.mesh(f.done(), { outline: true });
  }
  /** Sets the party out as it is in the saved game. */
  enter() {
    const s = this.g.state; for (const b of Object.values(this.bodies)) b.free(); this.bodies = {}; for (const id of s.party) this.bodies[id] = heroBody(this.r, id, s.heroes[id].gear); this.lamp?.free(); this.lamp = null;
    for (const c of this.chests) c.thing.gone = s.chests.includes(c.id) ? 1 : 0; this.world.stale = true; for (const m of this.mobs) m.b.free(); this.mobs = []; for (const n of this.folk) n.b.free(); this.folk = []; this.towns.clear(); this.recast(true); this.place(s.at[0], s.at[1], s.yaw);
  }
  joined(id) { if (!this.bodies[id]) { this.bodies[id] = heroBody(this.r, id, this.g.state.heroes[id].gear); this.bodies[id].p = this.p.slice(); } }
  rearm(id) { this.bodies[id].free(); this.bodies[id] = null; const p = this.p.slice(); this.bodies[id] = heroBody(this.r, id, this.g.state.heroes[id].gear); this.bodies[id].p = p; this.settle(false); this.g.faces.forget(id); }
  /** Puts everyone at (x, z). */
  place(x, z, yaw = this.yaw ?? 0) { [x, z] = room(this.world, x, z, 0.5); this.p = [x, this.world.floor(x, z), z]; this.yaw = yaw; this.cy = yaw; this.trail = []; for (let i = 0; i < 24; i++) this.trail.push([x - Math.sin(yaw) * i * 0.35, z - Math.cos(yaw) * i * 0.35]); this.settle(false); this.cut = true; }
  /** After a fight or a scene: everyone back where they walk, and a little peace. */
  settle(peace = true) { let i = 0; for (const id of this.g.state.party) { const b = this.bodies[id]; if (!b) continue; const q = i ? this.beside(i) : [this.p[0], this.p[2]]; b.p = [q[0], this.world.floor(q[0], q[1]), q[1]]; b.yaw = this.yaw; b.gone = 0; b.flash = 0; b.size = 1; b.stain = [1, 1, 1, 0]; b.play({ clip: 'idle' }); i++; } if (peace) { this.calm = 4; for (const m of this.mobs.filter((q) => far(q.p, this.p) < 26)) { m.b.free(); this.mobs.splice(this.mobs.indexOf(m), 1); } } this.cut = true; }
  behind(d) { let left = d; for (let i = 0; i < this.trail.length - 1; i++) { const a = this.trail[i], b = this.trail[i + 1], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l >= left && l > 0) { const t = left / l; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; } left -= l; } return this.trail[this.trail.length - 1] ?? [this.p[0], this.p[2]]; }
  /** Where the `i`th of those who follow goes: back along the way they came, and off to a side, so as not to stand in the picture. */
  beside(i, more = 0) { const [s, d] = [[1.3, 1.0], [-1.45, 1.35], [2.2, 1.8]][i - 1], a = this.behind(d + more), b = this.behind(d + more + 0.8), X = a[0] - b[0], Z = a[1] - b[1], l = Math.hypot(X, Z); if (l < 1e-3) return a; for (const k of [1, 0.5]) { const x = a[0] - (Z / l) * s * k, z = a[1] + (X / l) * s * k; if (!this.world.solid(x, z, 0.4) && Math.abs(this.world.floor(x, z) - this.world.floor(a[0], a[1])) < 0.9) return [x, z]; } return a; }
  get region() { return this.world.region(this.p[0], this.p[2]); }
  get town() { const R = this.region; return R.id !== 'blank' && Math.hypot(this.p[0] - R.at[0], this.p[2] - R.at[1]) < 52 ? R : null; }

  // ———————————————————————————————————————————————— each frame
  /** `live`: whether the player has them; otherwise the world only goes on around them. */
  step(dt, live) {
    this.clock += dt; const { input } = this.g, s = this.g.state; let go = 0;
    if (live) {
      const [r, f] = input.way, m = Math.hypot(r, f), [tx, ty] = input.turn(); this.still = tx || ty || input.is('prev') || input.is('next') ? 0 : this.still + dt; if (!this.still) this.ahead = 0; const k = (this.g.settings.look ?? 1) * 0.0042; this.cy -= tx * k; this.cp = clamp(this.cp + ty * k * 0.7, -0.22, 1.05); if (input.is('prev')) this.cy += dt * 1.9; if (input.is('next')) this.cy -= dt * 1.9; if (this.ahead > 0) { this.ahead -= dt; this.cy += angleTo(this.cy, this.yaw) * Math.min(1, dt * 9); } if (input.zoom) { this.dist = clamp(this.dist * 1.12 ** input.zoom, 3.2, 12); input.zoom = 0; }
      if (m > 0.05) {
        const fast = (input.is('run') !== !!this.g.settings.stroll) && input.mode !== 'touch' ? 10.5 : 7.2, X = -Math.cos(this.cy) * r + Math.sin(this.cy) * f, Z = Math.sin(this.cy) * r + Math.cos(this.cy) * f, want = Math.atan2(X, Z); this.yaw += angleTo(this.yaw, want) * Math.min(1, dt * 11);
        const here = this.world.floor(this.p[0], this.p[2]), ax = this.p[0] + (X / m) * 0.6, az = this.p[2] + (Z / m) * 0.6, rise = (this.world.floor(ax, az) - here) / 0.6, slow = clamp(1.25 - Math.max(0, rise) * 0.62, 0.12, 1); go = m * fast * slow; let [x, z] = this.world.walk(this.p, this.p[0] + (X / m) * go * dt, this.p[2] + (Z / m) * go * dt);
        for (const n of [...this.folk, ...this.cast.values()]) { const d = Math.hypot(x - n.p[0], z - n.p[2]), w = n.wide > 0.62 ? n.wide * 0.8 + 0.32 : 0.66; if (d < w && d > 0.01) { x = n.p[0] + ((x - n.p[0]) / d) * w; z = n.p[2] + ((z - n.p[2]) / d) * w; } }
        const was = this.p; this.p = [x, this.world.floor(x, z), z]; const gone = Math.hypot(x - was[0], z - was[2]); go = gone / Math.max(dt, 1e-3); this.walked += gone; if (this.still > 1.1 && input.mode !== 'keys' || this.still > 2.2) this.cy += angleTo(this.cy, this.yaw) * Math.min(1, dt * 0.85) * Math.abs(Math.sin(angleTo(this.cy, this.yaw))); if (Math.hypot(x - this.trail[0][0], z - this.trail[0][1]) > 0.3) { this.trail.unshift([x, z]); if (this.trail.length > 60) this.trail.pop(); } this.stepped = (this.stepped ?? 0) + gone; if (this.stepped > 2.1) { this.stepped = 0; this.g.sound('step', this.p[1] < 0.1 ? 'water' : this.town ? 'stone' : 'grass'); }
      }
      this.calm = Math.max(0, this.calm - dt); this.meet(dt);
    }
    this.near_ = this.crowd(); if (live || !this.held) this.party(dt, go);
    if ((this.wait -= dt) <= 0) { this.wait = 0.4; this.around(); }
    for (const n of this.folk) this.stroll(n, dt); for (const c of this.cast.values()) if (!c.scene) this.stand(c, dt); if (live) for (const m of this.mobs) this.prowl(m, dt); if (live) this.near(); void s;
  }
  party(dt, go) {
    let i = 0; for (const id of this.g.state.party) { const b = this.bodies[id]; if (!b) continue; const q = i ? this.beside(i, go > 0.5 ? 0.35 : 0) : [this.p[0], this.p[2]], dx = q[0] - b.p[0], dz = q[1] - b.p[2], d = Math.hypot(dx, dz), v = d / Math.max(dt, 1e-3), k = i ? Math.min(1, dt * 9) : 1; const was = [b.p[0], b.p[2]]; b.p[0] += dx * k; b.p[2] += dz * k; if (i) this.apart(b, b.p, 0.32); b.land = this.land; b.p[1] += (this.world.floor(b.p[0], b.p[2]) - b.p[1]) * Math.min(1, dt * 16); const sp = i ? Math.hypot(b.p[0] - was[0], b.p[2] - was[1]) / Math.max(dt, 1e-3) : go; void v; if (sp > 0.5) { if (i) b.yaw += angleTo(b.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 9); b.stride = (b.stride ?? 0) + dt * clamp(sp / 6.6, 0.4, 1.35); b.play({ clip: sp > 2.6 ? 'run' : 'walk', time: b.stride }); } else b.play({ clip: 'idle' }); if (!i) b.yaw = this.yaw; b.step(dt); i++; }
    this.lampStep(dt);
  }
  /** Quant, about his shoulder. */
  lampStep(dt) { const s = this.g.state; if (!s.keys.includes('sourcebook') || this.hideLamp) { this.lamp?.free(); this.lamp = null; return; } this.lamp ??= Object.assign(body(this.r, PEOPLE.quant.def), { p: [...this.p] }); const b = this.lamp, L = this.bodies.bristle, a = L.yaw + 2.2 + Math.sin(this.clock * 0.4) * 0.5, t = [L.p[0] + Math.sin(a) * 0.95, L.p[1] + 1.55 + Math.sin(this.clock * 1.9) * 0.12, L.p[2] + Math.cos(a) * 0.95]; for (let i = 0; i < 3; i++) b.p[i] += (t[i] - b.p[i]) * Math.min(1, dt * 4.5); b.yaw += angleTo(b.yaw, L.yaw) * Math.min(1, dt * 3); b.play({ clip: 'idle' }).step(dt); }

  // ———————————————————————————————————————————————— who is about
  /** Brings in and lets go of people and creatures as one comes and goes. */
  around() {
    const [x, , z] = this.p; for (const R of REGIONS) { const d = Math.hypot(x - R.at[0], z - R.at[1]), in_ = this.towns.has(R.id); if (!in_ && d < 120) { this.towns.add(R.id); this.populate(R); } else if (in_ && d > 150) { this.towns.delete(R.id); this.folk = this.folk.filter((n) => { if (n.town !== R.id) return true; n.b.free(); return false; }); } }
    this.recast(); this.mobs = this.mobs.filter((m) => { if (far(m.p, this.p) < 118) return true; m.b.free(); return false; });
    if (this.mobs.length < (this.g.settings.crowd ?? 7) && this.r.room > 20 && !this.town && this.calm < 2) { const a = Math.random() * TAU, d = 38 + Math.random() * 40, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, R = this.world.region(X, Z), T = this.goal && spot(this.goal.at); if (Math.hypot(X - R.at[0], Z - R.at[1]) > (R.id === 'blank' ? 26 : 60) && this.world.ground(X, Z) > 0.8 && this.world.clear(X, Z, 1.4) && (!T || Math.hypot(X - T[0], Z - T[1]) > 20) && PACKS[R.id]?.length) { const n = this.g.state.party.length, many = clamp(1 + Math.floor(Math.random() * (n > 1 ? 2.2 + n * 0.45 : 1.7)), 1, n > 1 ? 4 : 2), pool = PACKS[R.id], first = pool[Math.floor(Math.random() * pool.length)], ids = [first, ...Array.from({ length: many - 1 }, () => (Math.random() < 0.45 ? first : pool[Math.floor(Math.random() * pool.length)]))], F = FOES[ids[0]], b = body(this.r, F); b.p = [X, this.world.ground(X, Z), Z]; b.gone = 1; b.yaw = Math.random() * TAU; this.mobs.push({ wide: clamp((F.rig === 'human' ? 0.34 : 0.55) * (F.scale ?? 1), 0.34, 1.6), ids, level: LEVELS[R.id] + Math.floor(Math.random() * 3), b, p: b.p, home: [X, Z], to: null, t: Math.random() * 3, mood: 'roam', fly: ['bird', 'eye', 'ghost', 'wasp', 'hand'].includes(F.rig) }); } }
  }
  populate(R) {
    const rand = random(R.id.length * 41 + R.at[0]); (FOLK[R.id] ?? []).forEach(([sort, name, before, after], i) => { let at = null; for (let t = 0; t < 60 && !at; t++) { const a = rand() * TAU, d = 7.5 + rand() * 15, X = R.at[0] + Math.sin(a) * d, Z = R.at[1] + Math.cos(a) * d; if (this.world.clear(X, Z, 1.1) && this.folk.every((n) => Math.hypot(n.home[0] - X, n.home[1] - Z) > 4)) at = [X, Z]; } if (!at || this.r.room < 14) return; const b = body(this.r, dressed(sort, i + R.id.length * 7, name)); b.p = [at[0], this.world.floor(...at), at[1]]; b.yaw = rand() * TAU; this.folk.push({ town: R.id, name, sort, id: `${R.id}/${name}`, def: null, before, after, b, p: b.p, home: at, t: rand() * 5, seed: i + R.id.length * 7 }); });
  }
  /** Those the story has waiting somewhere: `goal` is the main story's, `asks` whoever has an errand. */
  recast(all = false) {
    if (this.held && !all) return; const want = new Map(), add = (b, kind) => { const [X, Z] = spot(b.at); if (Math.hypot(X - this.p?.[0] ?? 0, Z - this.p?.[2] ?? 0) > 135) return; for (const [id, off] of Object.entries(b.cast)) if (!want.has(id) && !(PEOPLE[id]?.hero && this.g.state.party.includes(id))) want.set(id, { key: `${b.id}/${id}`, x: X + off[0], z: Z + off[1], face: [X, Z], beat: b, kind, talk: b.who === id }); };
    this.goal = this.g.goal(); if (!this.p) return; if (this.goal) add(this.goal, 'main'); for (const e of this.g.asks()) add(e.beat, 'errand');
    for (const [id, c] of this.cast) if (all || want.get(id)?.key !== c.key) { c.b.free(); this.cast.delete(id); }
    for (const [id, w] of want) if (!this.cast.has(id) && this.r.room > 9) this.cast.set(id, this.actor(id, w.x, w.z, { ...w, yaw: Math.atan2(w.face[0] - w.x, w.face[1] - w.z) }));
  }
  /** Somebody by name, standing at (x, z). */
  actor(id, x, z, more = {}) { const P = PEOPLE[id], hero = P?.hero, def = P?.def ?? FOES[P?.foe ?? id], b = hero ? heroBody(this.r, id, this.g.state.heroes[id]?.gear ?? { kernel: { arms: 'gateblade', garb: 'captainsmail' }, nix: { arms: 'breadknife', garb: 'patchedcoat' }, patch: { arms: 'novice', garb: 'ragpaper' } }[id]) : body(this.r, def), big = !hero && def.rig !== 'human'; const w = big ? 1.2 * (def.scale ?? 1) : 0.62, there = this.crowd().map((q) => [q.p[0], q.p[2], q.w]); [x, z] = big ? (this.world.solid(x, z, w * 0.6) ? room(this.world, x, z, w * 0.6, 8) : [x, z]) : room(this.world, x, z, 0.45, 6, there); const float = { whale: 1.2, drop: 1.4, ghost: 0.15 }[def?.rig] ?? 0; b.p = [x, Math.max(def?.rig === 'whale' || def?.rig === 'serpent' ? -0.4 : -9, this.world.floor(x, z)) + (def?.rig === 'whale' ? 0 : float), z]; b.yaw = more.yaw ?? 0; return { id, name: P?.name ?? def.name, b, p: b.p, float, home: [x, z], wide: w, yaw: b.yaw, ...more }; }
  /** Everybody about, and how much room each takes up. */
  crowd() { const out = []; for (const id of this.g.state?.party ?? []) { const b = this.bodies[id]; if (b?.p) out.push({ of: b, p: b.p, w: 0.32 }); } for (const n of this.folk) out.push({ of: n.b, p: n.p, w: 0.32 }); for (const c of this.cast.values()) out.push({ of: c.b, p: c.p, w: c.wide > 0.62 ? c.wide * 0.8 : 0.34 }); for (const a of this.g.director?.actors.values() ?? []) if (a.b && this.cast.get(a.id) !== a) out.push({ of: a.b, p: a.p, w: a.wide > 0.62 ? a.wide * 0.8 : 0.34 }); for (const m of this.mobs) out.push({ of: m.b, p: m.p, w: m.wide }); return out; }
  /** Moves `p`, `w` wide, out of whoever else is where it is (and not into a wall). `b` is whose it is; `but` somebody it may touch. */
  apart(b, p, w, but = null) {
    let x = p[0], z = p[2]; for (const o of this.near_ ?? []) { if (o.of === b || o.of === but || o.of.gone > 0.6) continue; const dx = x - o.p[0], dz = z - o.p[2], d = Math.hypot(dx, dz), R = w + o.w; if (d >= R) continue; const a = d > 0.02 ? [dx / d, dz / d] : [Math.sin(b.seed ?? 1), Math.cos(b.seed ?? 1)]; x = o.p[0] + a[0] * R; z = o.p[2] + a[1] * R; }
    if (x === p[0] && z === p[2]) return; const [X, Z] = this.world.walk(p, x, z, 0.35); p[0] = X; p[2] = Z;
  }
  stroll(n, dt) {
    const { b } = n, d = far(n.p, this.p); if (d > 60) { if (d > 95) return; } n.t -= dt; if (n.talking || d < 2.6) { b.yaw += angleTo(b.yaw, Math.atan2(this.p[0] - n.p[0], this.p[2] - n.p[2])) * Math.min(1, dt * 5); b.play({ clip: n.talking ? 'talk' : 'idle' }); n.to = null; }
    else if (n.to) { const dx = n.to[0] - n.p[0], dz = n.to[1] - n.p[2], l = Math.hypot(dx, dz); if (l < 0.15 || n.t < -5) { n.to = null; n.t = 3 + Math.random() * 6; } else { const [x, z] = this.world.walk(n.p, n.p[0] + (dx / l) * 1.25 * dt, n.p[2] + (dz / l) * 1.25 * dt, 0.45); n.p[0] = x; n.p[2] = z; n.p[1] = this.world.floor(x, z); b.yaw += angleTo(b.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 6); b.stride = (b.stride ?? 0) + dt * 0.75; b.play({ clip: 'walk', time: b.stride }); } }
    else { b.play({ clip: 'idle' }); if (n.t <= 0) { const a = Math.random() * TAU, r = 1 + Math.random() * 2.6; n.to = [n.home[0] + Math.sin(a) * r, n.home[1] + Math.cos(a) * r]; n.t = 0; } } this.apart(b, n.p, 0.32); n.p[1] = this.world.floor(n.p[0], n.p[2]); b.land = this.land; b.step(dt);
  }
  stand(c, dt) { if (far(c.p, this.p) > 95) return; const d = far(c.p, this.p), want = c.talk && d < 7 ? Math.atan2(this.p[0] - c.p[0], this.p[2] - c.p[2]) : c.yaw; c.b.yaw += angleTo(c.b.yaw, want) * Math.min(1, dt * 4); c.b.land = this.land; c.b.play({ clip: 'idle' }).step(dt); }
  prowl(m, dt) {
    const { b } = m, dx = this.p[0] - m.p[0], dz = this.p[2] - m.p[2], d = Math.hypot(dx, dz), weak = levelOf(this.g.state) > m.level + 7; m.t -= dt; b.gone = Math.max(0, b.gone - dt * 1.4); let v = 0, w = null; if (d > 90) return;
    if (m.mood === 'roam' && d < 13 && this.calm <= 0 && b.gone <= 0 && !this.town) { m.mood = weak ? 'flee' : 'chase'; m.t = weak ? 3 : 6.5; if (!weak) { m.mark = 1; this.g.sound('turn'); } } if (m.mood !== 'roam' && (m.t <= 0 || d > 30)) { m.mood = 'roam'; m.home = [m.p[0], m.p[2]]; m.t = 2; }
    if (m.mood === 'chase') { v = m.mark > 0.6 ? 0 : 5.7; w = Math.atan2(dx, dz); } else if (m.mood === 'flee') { v = 6; w = Math.atan2(-dx, -dz); } else if (m.to) { const X = m.to[0] - m.p[0], Z = m.to[1] - m.p[2]; if (Math.hypot(X, Z) < 0.4 || m.t < -7) { m.to = null; m.t = 1 + Math.random() * 4; } else { v = 1.3; w = Math.atan2(X, Z); } } else if (m.t <= 0) { const a = Math.random() * TAU, r = 3 + Math.random() * 8; m.to = [m.home[0] + Math.sin(a) * r, m.home[1] + Math.cos(a) * r]; m.t = 0; }
    m.mark = Math.max(0, (m.mark ?? 0) - dt * 0.9); if (w !== null) b.yaw += angleTo(b.yaw, w) * Math.min(1, dt * 6); if (v) { const [x, z] = this.world.walk(m.p, m.p[0] + Math.sin(w) * v * dt, m.p[2] + Math.cos(w) * v * dt, 0.7); m.p[0] = x; m.p[2] = z; } this.apart(b, m.p, m.wide, this.bodies.bristle); b.land = m.fly ? null : this.land; m.p[1] = this.world.floor(m.p[0], m.p[2]); b.stride = (b.stride ?? 0) + dt * (v > 3 ? 1 : 0.6); b.play(v ? { clip: v > 3 ? 'run' : 'walk', time: b.stride } : { clip: 'idle' }); if (d < 80) b.step(dt);
  }
  /** Whoever has got to them, and whatever the story had waiting here. */
  meet() {
    const s = this.g.state; for (const m of this.mobs) if (m.b.gone <= 0 && this.calm <= 0 && m.mood !== 'flee' && far(m.p, this.p) < 1.25 + 0.5 * (FOES[m.ids[0]].scale ?? 1)) { m.b.free(); this.mobs.splice(this.mobs.indexOf(m), 1); this.g.clash(m.ids, m.level); return; }
    const at = (b) => { const [X, Z] = spot(b.at); return Math.hypot(X - this.p[0], Z - this.p[2]) < b.r; }; const G = this.goal; if (G && !G.who && at(G)) { this.g.tell(G); return; } for (const e of this.g.asks()) if (!e.beat.who && at(e.beat)) { this.g.tell(e.beat, e); return; }
    for (const p of this.pages) if (!s.pages.includes(p.id) && Math.hypot(p.at[0] - this.p[0], p.at[1] - this.p[2]) < 1.5) { s.pages.push(p.id); this.g.sound('found'); this.g.readPage(PAGES[this.pages.indexOf(p) % PAGES.length], s.pages.length); return; }
  }
  /** What there is to stop at, nearest first. */
  near() {
    const [x, , z] = this.p; let best = null, top = 2.7; const see = (X, Z, reach, what) => { const d = Math.hypot(X - x, Z - z) - reach; if (d < top) { top = d; best = what; } };
    for (const [id, c] of this.cast) if (c.talk) see(c.p[0], c.p[2], (c.wide ?? 0.6) + 0.5, { text: `Talk to ${c.name}`, do: () => { const e = this.g.asks().find((q) => q.beat === c.beat); if (c.beat.pages && this.g.state.pages.length < c.beat.pages) return this.g.short(c); return this.g.tell(c.beat, e); }, id }); else see(c.p[0], c.p[2], 0, null);
    for (const n of this.folk) see(n.p[0], n.p[2], 0, { text: `Talk to ${n.name}`, do: () => this.chat(n) });
    const T = this.world.places[this.region.id]; if (T) { for (const [k, s] of Object.entries(T.shops)) see(s.door[0], s.door[1], 0.4, { text: k === 'inn' ? 'Rest at the inn' : `${SHOPS[k]}`, do: () => this.g.openShop(k, this.region.id) }); see(T.mirror[0], T.mirror[1], 1.0, { text: 'Look into the Mirror', do: () => this.g.openMirror(this.region.id) }); }
    for (const c of this.chests) if (!c.thing.gone) see(c.at[0], c.at[1], 0.4, { text: 'Open it', do: () => this.unlock(c) });
    this.stop = best; this.g.ui.prompt(best?.text ?? null);
  }
  async chat(n) { const free = (this.g.state.freed[n.town] ?? 1) > 0.9 && (n.town !== 'readme' || this.g.state.keys.includes('sourcebook')); const words = free ? n.after : n.before; n.talking = true; this.g.scene = 'talk'; this.g.focusOn(n); await this.g.ui.say(n.name, words, { voice: await this.g.audio.spoken(FOLKS, words), face: this.g.faces.of(n.id, dressed(n.sort, n.seed, n.name)) }); n.talking = false; this.g.focusOn(null); this.g.scene = 'field'; }
  async unlock(c) { const s = this.g.state; s.chests.push(c.id); this.g.sound('chest'); c.thing.gone = 0.02; const t0 = this.clock; const fade = () => { c.thing.gone = Math.min(1, 0.02 + (this.clock - t0) / 1.2); this.world.stale = true; if (c.thing.gone < 1) requestAnimationFrame(fade); }; fade(); if (c.tokens) { s.tokens += c.tokens; this.g.ui.toast(`${c.tokens.toLocaleString('en-US')} Tokens`); } else { give(s, c.item, c.n); this.g.ui.toast(`${ITEMS[c.item].name}${c.n > 1 ? ` ×${c.n}` : ''}`); } }

  // ———————————————————————————————————————————————— seeing it
  camera(dt) {
    const H = 1.45, t = [this.p[0], this.p[1] + H, this.p[2]], look = this.focus, k = this.cut ? 1 : 1 - Math.exp(-dt * 10); if (look) { const v = [look.p[0] - this.p[0], look.p[2] - this.p[2]], l = Math.hypot(...v) || 1, q = [-v[1] / l, v[0] / l], h = look.b.top - look.p[1]; const eye = [this.p[0] - (v[0] / l) * 1.3 + q[0] * 1.15, this.p[1] + 1.55, this.p[2] - (v[1] / l) * 1.3 + q[1] * 1.15], at = [look.p[0], look.p[1] + h * 0.8, look.p[2]]; const m = 1 - Math.exp(-dt * 7); for (let i = 0; i < 3; i++) { this.eye[i] += (eye[i] - this.eye[i]) * m; this.aim[i] += (at[i] - this.aim[i]) * m; } return { eye: this.eye.slice(), at: this.aim.slice(), fov: 0.72 }; }
    const c = Math.cos(this.cp), d = [-Math.sin(this.cy) * c, Math.sin(this.cp), -Math.cos(this.cy) * c]; let D = this.dist, free = 1; for (let q = 0.12; q <= 1; q += 0.04) { const X = t[0] + d[0] * D * q, Z = t[2] + d[2] * D * q; if (this.world.blocked(X, t[1] + d[1] * D * q, Z, 0.35)) { free = Math.max(0.12, q - 0.06); break; } } this.pull = lerp(this.pull ?? free, free, free < (this.pull ?? 1) ? Math.min(1, dt * 14) : Math.min(1, dt * 2.4)); if (this.cut) this.pull = free; D *= this.pull;
    const ahead = 0.6, at = [t[0] + Math.sin(this.cy) * ahead, t[1] + 0.15, t[2] + Math.cos(this.cy) * ahead]; for (let i = 0; i < 3; i++) this.aim[i] += (at[i] - this.aim[i]) * k; const eye = [this.aim[0] + d[0] * D, this.aim[1] + d[1] * D, this.aim[2] + d[2] * D]; eye[1] = Math.max(eye[1], this.world.floor(eye[0], eye[2]) + 0.4); for (let i = 0; i < 3; i++) this.eye[i] = eye[i]; this.cut = false; return { eye, at: this.aim.slice(), fov: 0.86 };
  }
  draw(eye, live = true) {
    const near = (p) => Math.hypot(p[0] - eye[0], p[2] - eye[2]), r = this.r; for (const id of this.g.state.party) { const b = this.bodies[id]; if (!b) continue; const d = Math.hypot(eye[0] - b.p[0], eye[1] - b.p[1] - 1.2, eye[2] - b.p[2]); const was = b.gone; if (d < 1.1) b.gone = Math.max(b.gone, clamp((1.1 - d) / 0.5)); if (b.gone < 1) b.draw(true); b.gone = was; } this.lamp?.draw(true); if (this.lamp) r.light(this.lamp.middle, 0.42, lin('#ffe9a0'), 0.22 + 0.06 * Math.sin(this.clock * 3), 4, 1, 0, 0);
    for (const n of this.folk) if (near(n.p) < 95) n.b.draw(near(n.p) < 26); for (const c of this.cast.values()) if (near(c.p) < 130) c.b.draw(near(c.p) < 26);
    if (live) for (const m of this.mobs) if (near(m.p) < 100) { m.b.draw(near(m.p) < 26); if (m.mark > 0) { const t = m.b.top + 0.5, k = smooth(Math.min(1, m.mark * 3)); r.ribbon([[m.p[0], t + 0.25, m.p[2]], [m.p[0], t + 0.6, m.p[2]], [m.p[0], t + 0.95, m.p[2]]], { width: (s) => 0.05 + 0.13 * s, alpha: () => k, color: lin('#c9342a'), light: true }); r.light([m.p[0], t + 0.06, m.p[2]], 0.1, lin('#c9342a'), k, 1, 1, 0, 0); } }
    for (const p of this.pages) { if (this.g.state.pages.includes(p.id)) continue; const [x, z] = p.at, d = Math.hypot(x - eye[0], z - eye[2]); if (d > 80) continue; const y = this.world.ground(x, z) + 1.05 + 0.13 * Math.sin(this.clock * 1.6 + x), a = this.clock * 0.9 + x, [D, o] = r.instance(this.leaf), c = Math.cos(a), n = Math.sin(a); D.set([c, 0, n, x, 0, 1, 0, y, -n, 0, c, z, 1, 1, 1, 0, x, -2, 0, 0], o); void INSTANCE; r.light([x, y, z], 0.75, lin('#ffe28a'), 0.24, 4, 2, 0, 0); if (Math.random() < 0.05) this.g.motes?.([x, y, z]); }
    if (live) { const mark = (b, color) => { const [X, Z] = spot(b.at), who = b.who && this.cast.get(b.who), x = who ? who.p[0] : X, z = who ? who.p[2] : Z, d = Math.hypot(x - eye[0], z - eye[2]); if (d > 330) return; const y = who ? who.b.top + 0.45 : this.world.floor(x, z), C = lin(color), high = who ? 5 : 11, k = clamp((d - 1) / 6, 0.25, 1) * 0.8, wide = 0.10 + d * 0.0035; for (let i = 0; i < 2; i++) { const pts = []; for (let j = 0; j <= 14; j++) { const s = j / 14, a = s * 5 + this.clock * 1.1 + i * Math.PI; pts.push([x + Math.cos(a) * 0.34 * (1 - s * 0.6), y + s * high, z + Math.sin(a) * 0.34 * (1 - s * 0.6)]); } r.ribbon(pts, { width: (s) => wide * (1 - s * 0.7), alpha: (s) => k * (1 - s) ** 0.8, color: C, light: true, seed: i }); } if (!who) { const ring = []; for (let j = 0; j <= 40; j++) { const a = (j / 40) * TAU; ring.push([x + Math.cos(a) * 1.5, this.world.floor(x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5) + 0.06, z + Math.sin(a) * 1.5]); } r.ribbon(ring, { width: () => 0.09, alpha: () => 0.75 * k, color: C, light: true }); } }; if (this.goal && this.goal.r < 900) mark(this.goal, '#f2c04a'); for (const e of this.g.asks()) if (Math.hypot(spot(e.beat.at)[0] - this.p[0], spot(e.beat.at)[1] - this.p[2]) < (e.step ? 330 : 60)) mark(e.beat, '#7ec8e8'); }
  }
}
export { region };
