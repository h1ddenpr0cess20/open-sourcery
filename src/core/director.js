/** Plays a step of the story: sets people where they stand, points the camera at whoever is speaking, and carries out what story/script.js lays down. */
import { angleTo, clamp, lerp } from '../paint/math.js';
import { TELLER } from '../audio/key.js';
import { FOES } from '../data/foes.js';
import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { region } from '../world/land.js';
import { PEOPLE } from '../story/people.js';
import { parse } from '../story/script.js';
import { room, spot } from '../field/places.js';
import { give, join, mend, take } from './state.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Thrown when a fight in the middle of a scene was lost, and the player would sooner wake up somewhere else. */
export class Stopped extends Error {}
/** Those who speak from something that is already standing there. */
/** Where to look at those whose face is not at the top of them, so that it is not behind the words. */
const LOW = { slime: 0.28, lock: 0.38, gate: 0.5, golem: 0.58, robot: 0.6, server: 0.5, scroll: 0.5, penguin: 0.6, scraper: 0.4, eraser: 0.4, hand: 0.5 };
const FIXED = { robots: ['corpus', -40, 30, 2.1] };

export class Director {
  constructor(game) { this.g = game; this.actors = new Map(); this.shot = null; this.eye = [0, 0, 0]; this.at = [0, 0, 0]; this.fov = 0.7; this.clock = 0; this.n = 0; }
  get f() { return this.g.field; }
  who(id) { if (PEOPLE[id]?.hero && this.g.state.party.includes(id) && this.f.bodies[id]) { const b = this.f.bodies[id]; return { id, b, p: b.p, hero: true }; } if (id === 'quant' && this.f.lamp) return { id, b: this.f.lamp, p: this.f.lamp.p }; if (this.actors.has(id)) return this.actors.get(id); if (FIXED[id]) { const [r, x, z, t] = FIXED[id], X = region[r].at[0] + x, Z = region[r].at[1] + z, y = this.g.world.ground(X, Z); return { id, p: [X, y, Z], tall: t, still: true }; } return null; }
  tall(a) { return a.b ? Math.max(0.5, a.b.top - a.p[1]) : a.tall ?? 1.7; }

  /** Plays `beat`. Resolves true when it is over, false if it was left. */
  async play(beat, errand = null) {
    const { g } = this, { state, ui, world } = g, f = this.f, [X, Z] = spot(beat.at); this.beat = beat; this.home = [X, Z]; this.lines = parse(beat.text); g.audio.expect(this.lines.filter((l) => l.t === 'say' || l.t === 'tell').map((l) => [l.who ?? TELLER, l.text.replaceAll('{B}', state.name)])); this.choice = 0; this.extra = [];
    g.scene = 'story'; ui.field(false); f.held = true; this.actors = new Map([...f.cast].filter(([, c]) => c.beat === beat || c.beat.id === beat.id)); for (const c of this.actors.values()) c.scene = true; for (const [id, off] of Object.entries(beat.cast)) if (!this.actors.has(id) && !(PEOPLE[id]?.hero && state.party.includes(id))) await this.enter(id, off[0], off[1], true); for (const c of this.actors.values()) c.b.gone = 0;
    // The party comes up facing whoever is there (or the way they were going).
    const cast = [...this.actors.values()], mid = cast.length ? [cast.reduce((s, c) => s + c.p[0], 0) / cast.length, cast.reduce((s, c) => s + c.p[2], 0) / cast.length] : [X + Math.sin(f.yaw) * 4, Z + Math.cos(f.yaw) * 4]; let d = [mid[0] - X, mid[1] - Z], l = Math.hypot(...d); if (l < 0.5) { d = [Math.sin(f.yaw), Math.cos(f.yaw)]; l = 1; } d = [d[0] / l, d[1] / l]; this.d = d; const wide = cast.some((c) => this.tall(c) > 4) ? 2.4 : 0, base = beat.r > 900 ? [f.p[0], f.p[2]] : [X - d[0] * (wide - 0.2), Z - d[1] * (wide - 0.2)];
    this.base = base; await this.gather(base, d, Math.hypot(f.p[0] - base[0], f.p[2] - base[1]) > 9); this.eye = f.eye.slice(); this.at = f.aim.slice(); this.cutTo = true; this.wide();
    try {
      const ch = g.chapterOf(beat); if (ch && ch.beats[0] === beat) { this.wide(true); await ui.card(ch.part, ch.name, ch.line); }
      for (this.i = 0; this.i < this.lines.length; this.i++) { const s = this.lines[this.i]; if (s.only && s.only !== this.choice) continue; await this.line(s); }
      this.finish(); if (errand) g.errandDone(errand); else g.beatDone(beat); return true;
    } catch (e) { this.finish(); if (e instanceof Stopped) return false; throw e; }
  }
  finish() { const f = this.f; for (const c of this.actors.values()) c.b.free(); this.actors.clear(); f.cast.clear(); f.held = false; f.hideLamp = false; f.p = [this.f.bodies.bristle.p[0], 0, this.f.bodies.bristle.p[2]]; f.place(f.p[0], f.p[2], this.f.bodies.bristle.yaw); f.calm = 3; this.g.scene = 'field'; this.g.ui.field(true); f.recast(true); this.shot = null; }
  /** The party's places: Bristle in front, the others at his shoulders. */
  async gather(at, d, turn) {
    const { g } = this, f = this.f, q = [-d[1], d[0]], places = [[0, 0], [1.25, -0.75], [-1.25, -0.7], [0.15, -1.9]], yaw = Math.atan2(d[0], d[1]), there = [...this.actors.values()].filter((c) => c.b).map((c) => [c.p[0], c.p[2], c.wide > 0.62 ? c.wide * 0.8 : 0.34]), go = g.state.party.map((id, i) => { const [s, a] = places[i], x = at[0] + q[0] * s + d[0] * a, z = at[1] + q[1] * s + d[1] * a; const to = room(g.world, x, z, 0.4, 6, there); there.push([...to, 0.34]); return [id, to]; });
    const put = () => go.forEach(([id, [x, z]]) => { const b = f.bodies[id]; b.p = [x, g.world.floor(x, z), z]; b.yaw = yaw; b.play({ clip: 'idle' }); }); if (turn || g.auto) { if (g.auto) put(); else await g.turnPage(async () => put()); } else { const from = go.map(([id]) => f.bodies[id].p.slice()); await g.during(0.55, (t) => go.forEach(([id, [x, z]], i) => { const b = f.bodies[id], a = from[i], moving = Math.hypot(x - a[0], z - a[2]) > 0.3; b.p[0] = lerp(a[0], x, t); b.p[2] = lerp(a[2], z, t); b.p[1] = g.world.floor(b.p[0], b.p[2]); b.want = t > 0.8 ? yaw : Math.atan2(x - a[0], z - a[2]); b.yaw += angleTo(b.yaw, moving ? b.want : yaw) * 0.3; b.play({ clip: moving && t < 1 ? 'walk' : 'idle' }); })); put(); }
    f.p = f.bodies.bristle.p.slice();
    // (And whoever happened to be standing just there finds somewhere else to.)
    for (const n of f.folk) { const all = f.crowd().filter((q) => q.of !== n.b).map((q) => [q.p[0], q.p[2], q.w]); if (all.some(([x, z, w]) => Math.hypot(x - n.p[0], z - n.p[2]) < w + 0.32)) { const [x, z] = room(g.world, n.p[0], n.p[2], 0.4, 12, all); n.p[0] = x; n.p[2] = z; n.p[1] = g.world.floor(x, z); n.home = [x, z]; n.to = null; } }
  }
  async enter(id, dx, dz, quiet = false) {
    const { g } = this; if (id === 'quant' && g.state.keys.includes('sourcebook')) { this.f.hideLamp = false; if (this.f.lamp) return; } const X = this.home[0] + dx, Z = this.home[1] + dz, B = this.base ?? this.home, a = this.f.actor(id, X, Z, { yaw: Math.atan2(B[0] - X, B[1] - Z) }); a.scene = true; this.actors.set(id, a); if (!quiet) { a.b.gone = 1; g.sound('join'); g.during(0.7, (t) => { a.b.gone = 1 - t; }); g.burst(a.b.middle, this.tall(a)); if (this.tall(a) > 3 || id === 'emperor') { this.look(a); await g.wait(1.1); } else await g.wait(0.35); }
  }
  async leave(id, slow = 0.6) { const a = this.actors.get(id); if (!a) return; this.g.sound('miss'); await this.g.during(slow, (t) => { a.b.gone = t; }); a.b.free(); this.actors.delete(id); if (this.f.cast.get(id) === a) this.f.cast.delete(id); }

  async line(s) {
    const { g } = this, { ui, state } = g, words = (t) => t.replaceAll('{B}', state.name); this.n++;
    if (s.t === 'tell') { this.wide(); await ui.say(null, words(s.text), { voice: await g.audio.spoken(TELLER, words(s.text)) }); return; }
    if (s.t === 'ask') { const i = await ui.ask(s.options.map(words)); this.choice = i + 1; if (s.flag) state.flags[s.flag] = this.choice; return; }
    if (s.t === 'say') { const P = PEOPLE[s.who] ?? FOES[s.who], a = this.who(s.who), name = P.hero ? state.heroes[s.who]?.name ?? P.name : P.name; if (a) this.look(a); else this.wide(); if (a?.b) a.talk = true; this.speaking = a; const voice = await g.audio.spoken(s.who, words(s.text)); await ui.say(name, words(s.text), { face: s.who === 'robots' || s.who === 'mythos' ? null : g.faces.of(s.who === 'kernel' && !state.party.includes('kernel') ? 'captain' : s.who, PEOPLE[s.who]?.def ?? null), note: P.note ?? null, voice }); if (a) a.talk = false; this.speaking = null; this.last = a ?? this.last; return; }
    await this.direct(s.name, s.words);
  }
  async direct(name, [a, b, c]) {
    const { g } = this, { state, ui } = g, X = this.home[0], Z = this.home[1];
    switch (name) {
      case 'enter': return this.enter(a, +b, +c); case 'exit': return this.leave(a); case 'gone': return this.leave(a, 1.6);
      case 'act': { const w = this.who(a); if (w?.b) w.act = { clip: b, t: 0 }; return; } case 'face': { const w = this.who(a), o = this.who(b); if (w && o) w.b.yaw = Math.atan2(o.p[0] - w.p[0], o.p[2] - w.p[2]); return; }
      case 'walk': { const w = this.who(a), p = w.p.slice(), to = room(g.world, X + +b, Z + +c, 0.4, 6, this.f.crowd().filter((q) => q.of !== w.b).map((q) => [q.p[0], q.p[2], q.w])), l = Math.hypot(to[0] - p[0], to[1] - p[2]); w.b.yaw = Math.atan2(to[0] - p[0], to[1] - p[2]); w.walking = true; await g.during(l / 2.6, (t) => { w.p[0] = lerp(p[0], to[0], t); w.p[2] = lerp(p[2], to[1], t); w.p[1] = g.world.floor(w.p[0], w.p[2]); }); w.walking = false; return; }
      case 'fight': return this.fight(a.split(','), +b);
      case 'free': case 'drain': return this.color(a, name === 'free' ? 1 : 0.2);
      case 'give': { const i = give(state, a, +(b ?? 1)); g.sound('found'); ui.toast(`${i.name}${+b > 1 ? ` ×${b}` : ''}`); return; } case 'key': { const i = give(state, a); if (a === 'sourcebook') this.f.hideLamp = true; g.sound('found'); ui.toast(i.name); return; } case 'take': return void take(state, a);
      case 'tokens': state.tokens += +a; g.sound('coin'); ui.toast(`${(+a).toLocaleString('en-US')} Tokens`); return;
      case 'join': { const was = this.actors.get(a), h = join(state, a); this.f.joined(a); const body = this.f.bodies[a]; if (was) { body.p = was.p.slice(); body.yaw = was.b.yaw; was.b.free(); this.actors.delete(a); this.f.cast.delete(a); } g.faces.forget(a); g.sound('quest'); ui.toast(`${h.name} joins, at level ${h.level}`); return; }
      case 'learn': { const h = state.heroes.bristle; if (!h.skills.includes(a)) h.skills.push(a); g.sound('level'); ui.toast(`Learned ${SKILLS[a].name}`); return; }
      case 'heal': for (const id of state.party) mend(state.heroes[id]); return; case 'music': g.audio.play(a); this.song = a; return; case 'sound': g.sound(a); return; case 'shake': g.shake = 0.5; g.input.rumble(0.7, 420); await g.wait(0.6); return;
      case 'fade': return a === 'out' ? g.fade(1) : g.fade(0); case 'wait': return g.wait(+a); case 'hour': { const from = state.hour, to = +a, d = (to - from + 24) % 24; if (Math.abs(to - from) < 0.2) return; this.wide(); await g.during(clamp(d * 0.16, 0.6, 2.2), (t) => { state.hour = (from + d * t) % 24; }); return; }
      case 'card': return ui.card('', [a, b, c].filter(Boolean).join(' ')); case 'flag': state.flags[a] = b ? +b : 1; return; case 'shot': { const w = a === 'wide' ? null : this.who(a); if (w) this.look(w, true); else this.wide(); await g.wait(0.9); return; }
      case 'mirror': if (!state.mirrors.includes(a)) state.mirrors.push(a); return; case 'level': return; case 'quest': g.sound('quest'); return; case 'warp': { const [x, z] = spot([a, +b, +c]); await g.turnPage(async () => this.f.place(x, z)); return; }
      case 'name': state.name = await ui.write('What do they call him?', state.name); state.heroes.bristle.name = state.name; return; case 'license': return g.pickLicense(); case 'credits': return g.credits(); case 'splash': { const f = g.renderer.fluid; for (let i = 0; i < 14; i++) { f.splat(i / 14 + 0.04, 0.2 + 0.1 * Math.sin(i), 0.05, '#3a7ab8', 0.7, 0); f.push(i / 14, 0.2, 0.1, 2.2, 0.4); } g.sound('splash'); return g.wait(0.5); }
      default: throw new Error(`the director does not know ${name}`);
    }
  }
  async fight(ids, level) {
    const { g } = this, { state, ui } = g, boss = ids.some((id) => FOES[id].boss), song = ids[0] === 'absolute' ? 'absolute' : ids.some((i) => /^(citrine|smudge)/.test(i)) ? 'covenfight' : boss ? 'boss' : 'battle';
    for (;;) {
      const kept = JSON.stringify({ heroes: state.heroes, bag: state.bag, tokens: state.tokens, merge: state.merge }), at = this.home; const r = await g.battle(ids, { level, boss: boss || true, song, near: at }); g.scene = 'story'; ui.field(false); if (r !== 'lost') break;
      Object.assign(state, JSON.parse(kept)); for (const id of state.party) mend(state.heroes[id]); const i = await ui.ask(['Try again', 'Wake at the last Mirror'], { title: 'Everyone has a bad draft.' }); if (i === 1) { await g.wake(); throw new Stopped(); }
    }
    for (const id of ids) { const later = this.lines.slice(this.i + 1).some((l) => (l.t === 'say' && l.who === id) || (l.t === 'do' && ['exit', 'gone', 'act'].includes(l.name) && l.words[0] === id)); if (!later && this.actors.has(id)) { const a = this.actors.get(id); a.b.free(); this.actors.delete(id); this.f.cast.delete(id); } }
    if (ids[0] === 'captain') { const a = this.actors.get('kernel'); if (a) a.act = { clip: 'sit', t: 0, long: 3 }; } this.cutTo = true; await this.gather(this.base, this.d, false); this.wide(); g.audio.play(this.song ?? g.song());
  }
  /** The color going out of a place, or coming home. */
  async color(id, v) {
    const { g } = this, R = region[id]; g.state.freed[id] = v; if (g.auto) { g.world.free(id, v, true); return; } const [x, z] = R.at, y = g.world.ground(x, z), t0 = this.clock, a0 = Math.atan2(this.home[0] - x, this.home[1] - z) + 0.5, up = v === 1; if (up) g.world.free(id, 0.02, true);
    this.shot = { eye: () => { const a = a0 + (this.clock - t0) * 0.07, r = up ? 74 - (this.clock - t0) * 2.4 : 40; const X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; return [X, Math.max(y + (up ? 27 : 15), g.world.ground(X, Z) + 8), Z]; }, at: () => [x, y + 6, z], fov: 0.85 }; this.cutTo = true; await g.wait(up ? 0.9 : 0.2); g.world.free(id, v); const e = up ? 5.6 : 2.6; if (up) ui_banner(g, `${R.land} ${/s$/.test(R.land) && !/^The Release/.test(R.land) ? 'run' : 'runs'} free`); await g.wait(e); this.cutTo = true; this.wide();
  }

  // ———————————————————————————————————————————————— the camera
  /** Over somebody's shoulder, at whoever speaks. */
  look(a, near = false) {
    if (this.shot?.of === a.id && !near) return; const { world } = this.g, party = this.g.state.party.map((id) => this.f.bodies[id]).filter(Boolean), others = [...this.actors.values()].filter((c) => c !== a), foe = a.hero || a.id === 'quant' ? (this.last && !this.last.hero && this.last.id !== 'quant' && this.last !== a ? this.last : others[0]) : null, T = this.tall(a), k = clamp(T / 1.8, 0.72, 5), mid = a.hero || a.id === 'quant' ? (foe ? foe.p : [a.p[0] + this.d[0] * 3, a.p[1], a.p[2] + this.d[1] * 3]) : [party.reduce((s, b) => s + b.p[0], 0) / party.length, a.p[1], party.reduce((s, b) => s + b.p[2], 0) / party.length], v = [mid[0] - a.p[0], mid[2] - a.p[2]], l = Math.hypot(...v) || 1; v[0] /= l; v[1] /= l;
    let best = null; for (const side of this.n % 2 ? [1, -1] : [-1, 1]) for (const [D, s] of [[2.5, 1.15], [2.0, 1.5], [3.3, 0.9], [1.7, 0.7], [1.1, 2.3], [0.2, 2.6]]) { const x = a.p[0] + (v[0] * D - v[1] * side * s) * k, z = a.p[2] + (v[1] * D + v[0] * side * s) * k; const high = Math.max(a.p[1] + T * (T > 3 ? 0.36 : 0.86), world.floor(x, z) + 0.5); let bad = world.blocked(x, high, z, 0.3) ? 9 : 0; for (let t = 0.15; t < 0.95; t += 0.1) if (world.solid(lerp(a.p[0], x, t), lerp(a.p[2], z, t), 0.12)) bad += 1.5; for (const o of [...party, ...others.map((c) => c.b)]) { if (o === a.b) continue; const dx = o.p[0] - x, dz = o.p[2] - z, ax = a.p[0] - x, az = a.p[2] - z, L = Math.hypot(ax, az), t = (dx * ax + dz * az) / (L * L), off = Math.abs(dx * az - dz * ax) / L; if (Math.hypot(dx, dz) < 0.85) bad += 4; if (t > 0.05 && t < 0.92 && off < 0.42) bad += 2.5; } bad += Math.abs(D - 2.5) * 0.4; if (!best || bad < best.bad) best = { x, z, bad }; }
    const y = Math.max(a.p[1] + T * (T > 3 ? 0.36 : 0.86), world.floor(best.x, best.z) + 0.5), t0 = this.clock, low = LOW[a.b?.kind], h = a.p[1] + T * (low ?? (a.b?.scale && T < 1.2 ? 0.55 : T > 3 ? 0.56 : 0.86)), side = [v[1], -v[0]]; this.shot = { of: a.id, eye: () => { const p = Math.min(1, (this.clock - t0) * 0.05); return [lerp(best.x, a.p[0], p * 0.22), y + 0.04, lerp(best.z, a.p[2], p * 0.22)]; }, at: () => [a.p[0] + side[0] * 0.05, h, a.p[2] + side[1] * 0.05], fov: T > 3 ? 0.9 : low ? 0.76 : 0.62 }; this.cutTo = true;
  }
  /** Everyone in it. */
  wide(slow = false) {
    if (this.shot?.of === 'wide' && !slow) return; const { world } = this.g, all = [...this.g.state.party.map((id) => this.f.bodies[id]).filter(Boolean).map((b) => ({ p: b.p, b })), ...[...this.actors.values()].filter((a) => a.b)], c = [0, 2].map((i) => all.reduce((s, a) => s + a.p[i], 0) / all.length), big = Math.max(...all.map((a) => this.tall(a))), reach = Math.max(2.2, ...all.map((a) => Math.hypot(a.p[0] - c[0], a.p[2] - c[1]))), y = world.floor(c[0], c[1]), D = reach * 1.5 + 3.4 + big * 0.5, t0 = this.clock; let best = null; for (let i = 0; i < 16; i++) { const a = Math.atan2(-this.d[1], this.d[0]) + 0.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.38, x = c[0] + Math.sin(a) * D, z = c[1] + Math.cos(a) * D; let bad = i * 0.12; for (let f = 0.3; f <= 1; f += 0.1) if (world.solid(c[0] + Math.sin(a) * D * f, c[1] + Math.cos(a) * D * f, 0.3)) bad += 1; { const x2 = c[0] + Math.sin(a) * D, z2 = c[1] + Math.cos(a) * D; if (world.blocked(x2, Math.max(y + 1.5 + big * 0.32, world.floor(x2, z2) + 0.7), z2, 0.5)) bad += 6; } bad += Math.max(0, world.ground(x, z) - y - 1.2); if (!best || bad < best.bad) best = { a, bad }; }
    this.shot = { of: 'wide', eye: () => { const a = best.a + (this.clock - t0) * 0.018, x = c[0] + Math.sin(a) * D, z = c[1] + Math.cos(a) * D; return [x, Math.max(y + 1.5 + big * 0.32, world.floor(x, z) + 0.7), z]; }, at: () => [c[0], y + 0.6 + big * 0.28, c[1]], fov: 0.78 }; this.cutTo = true;
  }
  step(dt) {
    this.clock += dt; const f = this.f; for (const id of this.g.state.party) { const b = f.bodies[id]; if (!b) continue; const s = this.speaking; if (this.g.scene === 'story') { if (s && s.b !== b) { const w = Math.atan2(s.p[0] - b.p[0], s.p[2] - b.p[2]); b.yaw += angleTo(b.yaw, w) * Math.min(1, dt * 3); } else if (s?.b === b && this.last && this.last.b !== b) b.yaw += angleTo(b.yaw, Math.atan2(this.last.p[0] - b.p[0], this.last.p[2] - b.p[2])) * Math.min(1, dt * 4); if (b.state.clip !== 'walk') b.play({ clip: s?.b === b ? 'talk' : 'idle' }); } b.land = f.land; b.step(dt); } f.lampStep(dt);
    for (const a of this.actors.values()) { if (this.speaking === a) { const l = this.last && this.last !== a ? this.last.p : f.p; a.b.yaw += angleTo(a.b.yaw, Math.atan2(l[0] - a.p[0], l[2] - a.p[2])) * Math.min(1, dt * 4); } if (a.act) { a.act.t += dt / (a.act.long ?? 1.2); a.b.play({ ...a.act, t: Math.min(1, a.act.t) }); if (a.act.t >= 1) a.act = null; } else a.b.play(a.walking ? { clip: 'walk' } : { clip: this.speaking === a ? 'talk' : 'idle' }); if (a.float) a.p[1] = this.g.world.floor(a.p[0], a.p[2]) * (a.b.kind === 'whale' ? 0 : 1) + (a.b.kind === 'whale' ? -0.2 : a.float) + Math.sin(this.clock * 1.4) * 0.1; a.b.land = a.float ? null : f.land; a.b.step(dt); }
  }
  camera(dt) { const s = this.shot; if (!s) return this.f.camera(dt); const e = s.eye(), a = s.at(), k = this.cutTo ? 1 : 1 - Math.exp(-dt * 5); this.cutTo = false; for (let i = 0; i < 3; i++) { this.eye[i] += (e[i] - this.eye[i]) * k; this.at[i] += (a[i] - this.at[i]) * k; } this.fov = lerp(this.fov, s.fov, k); return { eye: this.eye.slice(), at: this.at.slice(), fov: this.fov }; }
  draw() { for (const a of this.actors.values()) if (a.b.gone < 1) a.b.draw(true); }
}
const ui_banner = (g, text) => { const e = g.ui.add(Object.assign(document.createElement('div'), { className: 'banner', textContent: text })); e.style.backgroundImage = 'var(--stroke-title)'; e.style.animationDuration = '5.2s'; setTimeout(() => e.remove(), 5400); };
void sub; void ITEMS;
