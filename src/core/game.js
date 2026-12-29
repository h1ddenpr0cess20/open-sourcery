/** The whole of it: the loop, which scene is on, and what the scenes ask for. */
import { createRenderer } from '../paint/renderer.js';
import { clamp, lerp, lin, smooth } from '../paint/math.js';
import { loadFigures, PATCH } from '../figures/figure.js';
import { heroBody } from '../figures/cast.js';
import { World } from '../world/world.js';
import { region } from '../world/land.js';
import { lookFor } from '../world/looks.js';
import { Stage } from '../battle/stage.js';
import { fight } from '../battle/fight.js';
import { Audio } from '../audio/audio.js';
import { FIELD } from '../audio/songs.js';
import { Input } from './input.js';
import { Director } from './director.js';
import { Field } from '../field/field.js';
import { spot } from '../field/places.js';
import { UI } from '../ui/ui.js';
import { Hud } from '../ui/hud.js';
import { Faces } from '../ui/faces.js';
import { showCredits, showLicense, showMap, showMenu, showMirror, showPage, showShop, showTitle } from '../ui/books.js';
import { ONE } from '../story/one.js';
import { TWO } from '../story/two.js';
import { THREE } from '../story/three.js';
import { ERRANDS } from '../story/errands.js';
import { load, mend, newGame, save, settings } from './state.js';

export const CHAPTERS = [...ONE, ...TWO, ...THREE], BEATS = CHAPTERS.flatMap((c) => c.beats);
const TITLE = { a: null, eye: [0, 0, 0] };
const NTH = new Map(BEATS.map((b, i) => [b.id, i]));
/** How things are set until somebody sets them. */
export const SET = { text: 0, sigils: 0, music: 0.7, sound: 0.8, voice: 0.9, quality: 0, look: 1, shake: 1, rumble: 1, flip: 0, pads: {} };

export class Game {
  static async start(canvas, root, tell = async () => {}) {
    const g = new Game(); g.canvas = canvas; g.settings = { ...SET, ...(settings() ?? {}) }; g.scene = 'loading'; g.tasks = []; g.hold = 1; g.veil = 0; g.shake = 0; g.clock = 0; g.drained = 0; g.pace = { t: 0, n: 0, q: 0.85, sure: 0 }; g.state = null;
    g.renderer = createRenderer(canvas); g.size(); loadFigures(g.renderer); await tell(0.1); g.audio = new Audio(); g.audio.volume = { music: g.settings.music, sound: g.settings.sound, voice: g.settings.voice }; g.input = new Input(canvas, () => g.settings); g.ui = new UI(root, g); g.faces = new Faces(g); g.hud = new Hud(g); await tell(0.2);
    g.world = await World.make(g.renderer, {}, (v) => tell(0.2 + v * 0.75)); g.stage = new Stage({ renderer: g.renderer, world: g.world, hud: g.hud, sound: (n, a) => g.sound(n, a) }); g.state = load() ?? newGame(); g.field = new Field(g); g.director = new Director(g); await tell(1);
    g.input.press = (a, again) => { if (g.input.mode === 'pad') g.audio.start(); g.press(a, again); }; g.input.changed = () => g.ui.told(); g.input.lost = () => g.unplugged(); g.stage.fx.felt = (v) => g.input.rumble(v); g.input.tap = (x, y) => g.tapped(x, y); addEventListener('resize', () => g.size()); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => g.audio.start(), { capture: true }); addEventListener('visibilitychange', () => { g.audio.voice?.hold(document.hidden); if (document.hidden && g.playing) g.save(true); }); return g;
  }
  size() { const r = this.renderer, d = Math.min(devicePixelRatio || 1, 2), most = 1920 * 1080 * 1.35, w = innerWidth, h = innerHeight, k = Math.min(1, Math.sqrt(most / (w * h * d * d))), q = [this.pace.q, 1, 0.62][this.settings.quality]; r.quality = q; r.resize(w, h, d * k); }
  sound(name, arg) { this.audio?.sound(name, arg); }
  song() { return this.scene === 'title' ? 'title' : FIELD[this.field.region.id] ?? 'commons'; }

  // ———————————————————————————————————————————————— time
  /** Calls `f(0…1)` over `time` seconds of the game's own clock. */
  during(time, f = () => {}) { return new Promise((done) => { if (this.auto || time <= 0) { f(1); done(); return; } this.tasks.push({ t: 0, time, f, done }); }); }
  wait(t) { return this.during(t); }
  /** Goes to another page of the book: the paint runs back, `f` happens, and it runs in again. */
  async turnPage(f) { if (this.auto) { await f(); return; } this.origin = [0.5, 0.45]; await this.during(0.34, (t) => { this.hold = 1 - smooth(t); }); await f(); this.world.stale = true; await this.wait(0.05); this.during(0.75, (t) => { this.hold = t; }); await this.wait(0.3); }
  fade(to) { const from = this.veil; return this.during(0.9, (t) => { this.veil = lerp(from, to, t); }); }

  // ———————————————————————————————————————————————— each frame
  run() { let last = performance.now(); const go = (now) => { this.loop = requestAnimationFrame(go); const real = (now - last) / 1000; last = now; this.frame(Math.min(0.05, real), real); }; this.loop = requestAnimationFrame(go); }
  frame(dt, real = dt) {
    this.pacing(real); this.input.poll(); this.unread(); this.clock += dt; for (const t of this.tasks.slice()) { t.t += dt / Math.max(1e-6, t.time); if (t.t >= 1) { this.tasks.splice(this.tasks.indexOf(t), 1); t.f(1); t.done(); } else t.f(t.t); }
    if (this.scene === 'field' && this.playing) { const s = this.state; s.time += dt; if (!this.ui.busy) s.hour = (s.hour + dt / 42) % 24; if ((this.kept = (this.kept ?? 0) + dt) > 60 && !this.busy && !this.ui.busy) { this.kept = 0; this.save(true); } }
    this.update(dt); this.paint(dt);
  }
  update(dt) {
    const S = this.scene, f = this.field; if (S === 'title' || S === 'loading') return;
    if (S === 'fight') { this.stage.step(dt); return; }
    const live = S === 'field' && !this.ui.busy && !this.busy; f.step(dt, live); if (S === 'story') this.director.step(dt);
    if (S === 'field') { const R = f.region, T = f.town; this.ui.place(T ? this.townName(T) : R.land, this.time); this.audio.play(this.song()); this.pointOut(); if (T && !this.state.flags[`been.${R.id}`]) { this.state.flags[`been.${R.id}`] = 1; } this.ui.stick(this.input.knob, this.input.stick); } else this.ui.stick(null);
  }
  townName(R) { return R.name; }
  get time() { const h = this.state.hour; return h < 5 ? 'the small hours' : h < 8 ? 'early' : h < 11.5 ? 'morning' : h < 14 ? 'noon' : h < 17.5 ? 'afternoon' : h < 20 ? 'evening' : 'night'; }
  look() { const p = this.scene === 'fight' ? this.stage.c : this.field.p; return lookFor(this.scene === 'title' ? 7.2 : this.state.hour, p[0], p[2], this.drained); }
  paint(dt) {
    const r = this.renderer, S = this.scene, { stage, field, director } = this; if (this.faces.wait.length && this.state) { const c = this.last; this.faces.step(); if (c) this.last = c; }
    let cam, focus, extra = {}; if (S === 'title') { cam = this.titleCamera(); focus = [cam.at[0], 0, cam.at[2]]; this.titleFolk(dt); } else if (S === 'fight') { cam = stage.camera(dt); focus = stage.c; } else if (S === 'story') { cam = director.camera(dt); focus = cam.at; } else if (S === 'loading') return; else { cam = field.camera(dt); focus = field.p; }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); const k = this.shake * 0.28 * this.settings.shake; cam.eye = cam.eye.map((v) => v + (Math.random() - 0.5) * k); }
    const dx = cam.at[0] - cam.eye[0], dz = cam.at[2] - cam.eye[2], l = Math.hypot(dx, dz) || 1; this.world.update(dt, cam.eye, dx / l, dz / l); if (S !== 'title') this.world.thin(dt, cam.eye, S === 'field' && !field.focus ? [field.p[0], field.p[1] + 1.2, field.p[2]] : cam.at);
    const R = this.world.region(focus[0], focus[2]), shown = this.world.shown[R.id] ?? 1, want = S === 'title' ? 0 : 0.95 * (1 - shown) ** 2.1; this.drained += (want - this.drained) * (field.cut || Math.abs(want - this.drained) > 0.8 ? 1 : Math.min(1, dt * 0.9)); const look = lookFor(S === 'title' ? 7.4 : this.state.hour, focus[0], focus[2], this.drained);
    if (S === 'fight') { stage.draw(); extra = stage.scene; look.blank = Math.max(look.blank ?? 0, stage.blank); } else if (S !== 'title') { field.draw(cam.eye, S !== 'story'); if (S === 'story') director.draw(); this.drift(dt); }
    const o = this.origin ?? [0.5, 0.45]; r.draw({ camera: cam, look, time: this.clock, dt, statics: this.world.statics, focus, meadow: focus, push: S === 'field' ? [field.p[0], field.p[2]] : undefined, paint: PATCH, page: { border: 0.55, vignette: 0.12, grade: S === 'fight' ? stage.fx.grade : undefined, reveal: this.hold < 1 || this.veil > 0 ? [o[0], o[1], this.hold, this.veil] : undefined }, ...extra }); if (S === 'fight') this.hud.step();
  }
  /** Looser, or finer, as the machine can bear. */
  pacing(real) { const p = this.pace; if (this.settings.quality !== 0 || document.hidden) return; if (real > 0.4 && !p.slow) { p.slow = true; return; } /* (One long frame is the machine thinking of something else. Two are the machine.) */ p.slow = real > 0.4; p.t += real; p.n++; if (p.t < 1.4) return; const each = p.t / p.n; p.t = p.n = 0; if (this.scene === 'loading') return; if (each > 1 / 42 && p.q > 0.42) { p.q = Math.max(0.42, p.q * clamp(Math.sqrt(1 / 55 / each), each > 0.07 ? 0.5 : 0.72, 0.95)); p.sure = 0; p.tried = p.up ? 40 : p.tried ?? 0; p.up = false; this.size(); } else if (each < 1 / 56 && p.q < 1) { p.sure++; if (p.sure > 5 + (p.tried ?? 0)) { p.q = Math.min(1, p.q + 0.07); p.sure = 0; p.up = true; this.size(); } } else p.up = false; }
  /** What hangs in the air: pollen by day, fireflies by night, and bits of the Blank where it has got in. */
  drift(dt) {
    this.air ??= []; const f = this.field.p, r = this.renderer, night = this.state.hour < 5 || this.state.hour > 19.5, gray = this.drained; if (this.air.length < 46 && Math.random() < dt * 22) { const a = Math.random() * 6.28, d = 3 + Math.random() * 15; this.air.push({ p: [f[0] + Math.cos(a) * d, f[1] + 0.3 + Math.random() * 3.4, f[2] + Math.sin(a) * d], t: 0, long: 3 + Math.random() * 4, s: Math.random() * 9, fly: night && gray < 0.6, up: gray > 0.25 && Math.random() < gray }); }
    this.air = this.air.filter((m) => { m.t += dt; const k = Math.sin((m.t / m.long) * Math.PI); if (m.t > m.long) return false; m.p[0] += (Math.sin(m.t * 0.9 + m.s) * 0.3 + 0.22) * dt; m.p[1] += (m.up ? 0.55 : Math.sin(m.t * 1.7 + m.s) * 0.16) * dt; m.p[2] += Math.cos(m.t * 0.7 + m.s * 2) * 0.3 * dt; if (m.fly) { r.light(m.p, 0.16, lin('#ffe68a'), 0.5 * k * (0.5 + 0.5 * Math.sin(m.t * 5 + m.s)), 4, m.s, 0, 0); r.light(m.p, 0.03, lin('#fff8d0'), k, 1, m.s, 0, 0); } else if (m.up) r.light(m.p, 0.045, lin('#fbf6ea'), 0.8 * k, 9, m.s, m.t, 0); else r.light(m.p, 0.022, lin('#fff4cf'), 0.6 * k, 1, m.s, 0, 0); return true; });
  }
  motes(p) { this.air?.push({ p: [p[0] + (Math.random() - 0.5) * 0.7, p[1] - 0.2, p[2] + (Math.random() - 0.5) * 0.7], t: 0, long: 1.8, s: Math.random() * 9, fly: true, up: false }); }
  burst(p, tall = 1.7) { const { fluid } = this.renderer, q = this.renderer.project(p); if (q && fluid.on) for (let i = 0; i < 5; i++) { const a = i * 1.26; fluid.splat(q.x + Math.cos(a) * 0.02, q.y + Math.sin(a) * 0.02, 0.02 + tall * 0.004, ['#b9a0d0', '#a0c4e0', '#e8c890', '#d8a0a0', '#a8d0b0'][i], 0.28, 0); fluid.push(q.x, q.y, 0.05, Math.cos(a) * 1.3, Math.sin(a) * 1.3); } for (let i = 0; i < 14; i++) this.motes([p[0], p[1] + (Math.random() - 0.5) * tall, p[2]]); }
  /** Over the village in the early light, going round. */
  titleCamera() { const [x, z] = region.readme.at, y = this.world.ground(x, z); if (TITLE.a === null) { let top = 99; for (let i = 0; i < 40; i++) { const t = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.06, X = x + Math.sin(t) * 27, Z = z + Math.cos(t) * 27; let bad = Math.abs(t) * 2; for (let d = 27; d > 3; d -= 1.5) for (const s of [-0.3, -0.15, 0, 0.15, 0.3]) if (!this.world.clear(X - Math.sin(t + s) * (27 - d), Z - Math.cos(t + s) * (27 - d), d > 18 ? 2.2 : 0.8)) bad += d > 18 ? 1.5 : 0.25; if (bad < top) { top = bad; TITLE.a = t; } } } const a = TITLE.a, sway = Math.sin(this.clock * 0.11) * 0.5; TITLE.eye = [x + Math.sin(a) * 27, y + 2.5, z + Math.cos(a) * 27]; return { eye: [TITLE.eye[0] + Math.cos(a) * sway, TITLE.eye[1] + Math.sin(this.clock * 0.17) * 0.12, TITLE.eye[2] - Math.sin(a) * sway], at: [x, y + 3.6, z], fov: 0.8 }; }
  /** The four of them on the green, looking at it. */
  titleFolk(dt) {
    this.four ??= ['kernel', 'bristle', 'nix', 'patch'].map((id, i) => { const b = heroBody(this.renderer, id, [{ arms: 'gateblade', garb: 'captainsmail' }, { arms: 'hedgetwig', garb: 'homespun' }, { arms: 'breadknife', garb: 'patchedcoat' }, { arms: 'novice', garb: 'ragpaper' }][i]); b.play({ clip: 'idle' }); b.clock = i * 1.7; return b; }); const [x, z] = region.readme.at, y = this.world.ground(x, z), a = TITLE.a, f = [-Math.sin(a), -Math.cos(a)], q = [f[1], -f[0]];
    this.four.forEach((b, i) => { const s = -[1.5, 2.6, 3.75, 4.75][i], d = [9.4, 8.2, 8.9, 7.9][i], X = TITLE.eye[0] + f[0] * d + q[0] * s, Z = TITLE.eye[2] + f[1] * d + q[1] * s; b.p = [X, this.world.floor(X, Z), Z]; b.yaw = a + [0.5, -0.45, -0.35, -0.5][i]; b.step(dt); b.draw(true); }); void x; void z; void y;
  }

  // ———————————————————————————————————————————————— where things are
  /** What the main story wants next. */
  goal() { return BEATS[this.state.beat] ?? null; }
  chapterOf(b) { return CHAPTERS.find((c) => c.beats.includes(b)) ?? null; }
  past(id) { return NTH.has(id) ? this.state.beat > NTH.get(id) : !!this.state.flags[`did.${id}`]; }
  /** Every errand that is open, with the step it is at. */
  asks() { if (this.asked?.at === this.state.beat && this.asked.n === JSON.stringify(this.state.errands)) return this.asked.list; const list = []; for (const e of ERRANDS) { const step = this.state.errands[e.id] ?? 0; if (step >= e.beats.length || (!step && !this.past(e.from))) continue; list.push({ errand: e, step, beat: e.beats[step] }); } this.asked = { at: this.state.beat, n: JSON.stringify(this.state.errands), list }; return list; }
  /** The marker at the edge of the page, toward what is wanted. */
  pointOut() {
    const B = this.field.goal, e = this.state.flags.follow ? this.asks().find((x) => x.errand.id === this.state.flags.follow && x.step > 0) : null, b = e?.beat ?? B, { ui } = this, p = this.field.p; if (!b || b.r > 900) { ui.aim(b ? b.aim : this.state.license ? 'Go anywhere' : '', ''); ui.point(null); return; }
    const [x, z] = spot(b.at), d = Math.hypot(x - p[0], z - p[2]), far = d > 40 ? `${region[b.at[0]].name}, ${Math.round(d / 10) * 10} paces` : ''; ui.aim(b.aim, e ? `${e.errand.name}${far ? ` · ${far}` : ''}` : far); if (d < 9) { ui.point(null); return; }
    const q = this.renderer.project([x, this.world.ground(x, z) + 3, z]), W = innerWidth, H = innerHeight, m = 56, c = this.field.cy, a = Math.atan2(x - p[0], z - p[2]) - c, X = -Math.sin(a), Y = -Math.cos(a); if (q && q.x > 0.06 && q.x < 0.94 && q.y > 0.1 && q.y < 0.92) { ui.point(null); return; } const k = Math.min((W / 2 - m) / Math.max(1e-3, Math.abs(X)), (H / 2 - m) / Math.max(1e-3, Math.abs(Y))); ui.point({ x: W / 2 + X * k, y: H / 2 + Y * k, a: Math.atan2(X, -Y) });
  }
  focusOn(n) { this.field.focus = n; }

  // ———————————————————————————————————————————————— what happens
  press(a, again) { if (this.ui.press(a, again) || again) return; if (this.scene !== 'field' || this.busy) return; if (a === 'ok') this.act(); else if (a === 'menu' || (a === 'back' && this.input.mode !== 'pad')) this.openMenu(); else if (a === 'map') this.openMap(); else if (a === 'behind') this.field.ahead = 0.7; } // (Thumbs that hurry through a talk with "back" shouldn't open the book at the end of it.)
  /** Where nobody is walking about, turning turns nothing, now or later; a pad's stick moves the page instead. */
  unread() { const { input } = this; if (this.ui.busy) { if (input.roll) this.ui.scroll(input.roll); input.still(); } else if (this.scene !== 'field' || this.busy) input.still(); input.roll = 0; }
  /** The controller has gone: nothing goes on until somebody is there again. */
  unplugged() { this.ui.toast('The controller has gone'); if (!this.busy) this.openMenu(); }
  tapped() { if (this.scene === 'field' && !this.ui.busy) this.act(); else if (this.ui.layers.at(-1)?.el?.classList.contains('talk')) this.ui.press('ok'); }
  act() { const s = this.field.stop; if (this.scene === 'field' && !this.ui.busy && !this.busy && s) { this.sound('ok'); this.ui.prompt(null); this.field.stop = null; s.do(); } }
  async guard(f) { if (this.busy) return; this.busy = true; try { return await f(); } finally { this.busy = false; } }
  tell(beat, errand = null) { return this.guard(() => this.director.play(beat, errand)); }
  beatDone(beat) { const s = this.state; s.beat = Math.max(s.beat, NTH.get(beat.id) + 1); this.asked = null; this.field.recast(true); this.save(true); const n = this.goal(); if (n && n.r < 900) this.ui.toast(n.aim); if (beat.id === BEATS[0].id) this.teach(); }
  /** How one gets about, said once. */
  teach() { const m = this.input.mode, L = m === 'touch' ? ['Left thumb walks', 'Right thumb looks around', 'Tap to talk, open, and go in'] : m === 'pad' ? [`Left stick walks, ${this.input.name('run')} runs`, `Right stick looks around, ${this.input.name('in')} comes closer`, `${this.input.name('ok')} to do things, ${this.input.name('menu')} for your book, ${this.input.name('map')} for the map`] : ['WASD or arrows to walk, Shift to run', 'Drag to look around, wheel to come closer', 'E to do things, Tab for your book, M for the map']; L.forEach((t, i) => setTimeout(() => this.ui.toast(t), 900 + i * 2600)); }
  errandDone({ errand, step }) { const s = this.state; s.errands[errand.id] = step + 1; s.flags[`did.${errand.beats[step].id}`] = 1; this.asked = null; const over = step + 1 >= errand.beats.length; if (!over) s.flags.follow = errand.id; else if (s.flags.follow === errand.id) delete s.flags.follow; this.field.recast(true); this.sound('quest'); this.ui.toast(over ? `Errand done: ${errand.name}` : `Errand: ${errand.beats[step + 1].aim}`); this.save(true); }
  battle(ids, o) { return fight(this, ids, o); }
  /** A meeting on the road. */
  clash(ids, level) { return this.guard(async () => { const kept = JSON.stringify(this.state.heroes); this.ui.field(false); const r = await this.battle(ids, { level }); if (r === 'lost') { const lost = Math.round(this.state.tokens * 0.1); this.state.heroes = JSON.parse(kept); this.state.tokens -= lost; await this.wake(); this.ui.toast(lost ? `The Mirror remembers you. ${lost.toLocaleString('en-US')} Tokens are gone.` : 'The Mirror remembers you.'); } this.ui.field(true); this.scene = 'field'; }); }
  /** Comes to by the last Mirror. */
  async wake() { const s = this.state; for (const id of s.party) mend(s.heroes[id]); const [x, z] = this.beside(s.last); await this.turnPage(async () => { this.field.place(x, z, 0); s.hour = 7; }); }
  beside(id) { const m = this.world.places[id].mirror; return [m[0] + 1.6, m[1] + 1.9]; }
  goTo(id) { return this.guard(async () => { const [x, z] = this.beside(id); this.state.last = id; this.sound('found'); await this.turnPage(async () => { this.field.place(x, z, 0); this.field.towns.clear(); for (const n of this.field.folk) n.b.free(); this.field.folk = []; this.field.around(); }); this.save(true); }); }
  async short(c) { const n = this.state.pages.length, b = c.beat; this.scene = 'talk'; this.focusOn(c); await this.ui.say(c.name, b.pages > 20 ? `${n} of ${b.pages}, honey. The rest are out there somewhere, being rained on. They shine a little. Look off the road.` : `${n} of ${b.pages}! I can hold them *all*. I can hold *all* of them. Look off the road, where it shines!`, { face: this.faces.of(c.id) }); this.focusOn(null); this.scene = 'field'; }
  learnFoe(id, { all = false, weak = null, beaten = false } = {}) { const k = (this.state.seen[id] ??= { weak: [], n: 0 }); if (all) k.all = true; if (weak && !k.weak.includes(weak)) k.weak.push(weak); if (beaten) k.n = (k.n ?? 0) + 1; }
  learnMix(m) { if (!this.state.mixes[m.name]) { this.state.mixes[m.name] = 1; } }
  save(quiet = false) { const s = this.state, f = this.field; s.at = [f.p[0], f.p[2]]; s.yaw = f.yaw; const ok = save(s); if (!quiet) { this.sound('save'); this.ui.toast(ok ? 'Saved' : 'Saved, until this page is closed'); } }
  keep() { settings(this.settings); this.audio.volume = { music: this.settings.music, sound: this.settings.sound, voice: this.settings.voice }; this.audio.level(); this.size(); }

  // ———————————————————————————————————————————————— books that open
  openMenu(tab) { if (this.scene === 'field' && !this.ui.busy) showMenu(this, tab); }
  openMap() { if (this.scene === 'field' && !this.ui.busy) showMap(this, null); }
  openShop(kind, town) { return showShop(this, kind, town); }
  openMirror(id) { const s = this.state; if (!s.mirrors.includes(id)) { s.mirrors.push(id); this.sound('found'); this.ui.toast('This Mirror knows you now'); } s.last = id; return showMirror(this, id); }
  readPage(text, n) { return showPage(this, text, n); }
  pickLicense() { return showLicense(this); }
  credits() { return showCredits(this); }

  /** The first page. */
  async title() { this.playing = false; this.scene = 'title'; this.ui.field(false); this.hold = 1; this.veil = 0; this.audio.play('title'); const what = await showTitle(this, load()); await this.begin(what === 'new' ? newGame() : load()); }
  async begin(state) { this.state = state; for (const b of this.four ?? []) setTimeout(() => b.free(), 700); this.four = null; this.faces.kept.clear(); this.asked = null; await this.turnPage(async () => { for (const [k, v] of Object.entries(state.freed)) { this.world.freed[k] = v; } this.world.free('readme', state.freed.readme, false); Object.assign(this.world.shown, this.world.freed); this.world.free('readme', state.freed.readme, true); this.field.enter(); this.scene = 'field'; this.playing = true; this.ui.field(true); }); }
}
export { clamp };
