/**
 * Bristle, casting: a montage of one wizard, that has no end and is never the same twice. `npm run dev`, then /dev/montage/ (`?seed=7` for the
 * same one again). spell.js says what happens and when, paint.js what flies, montage.js where the camera is, page.js how the views lie on the
 * leaf, trip.js what becomes of it all.
 * `window.film` is for scripts/film.cjs, which makes contact sheets and video of it.
 */
import { Audio, read as readTune } from '../../src/audio/audio.js';
import { SONGS } from '../../src/audio/songs.js';
import { PIGMENTS } from '../../src/data/pigments.js';
import { heroBody } from '../../src/figures/cast.js';
import { Clear } from '../../src/figures/clear.js';
import { ALL_BONES, PATCH, loadFigures } from '../../src/figures/figure.js';
import { createRenderer } from '../../src/paint/renderer.js';
import { lookFor } from '../../src/world/looks.js';
import { SCENES, createMontage, lens, projectionOf, viewOf } from './montage.js';
import { createPage } from './page.js';
import { createPaint } from './paint.js';
import { BEAT, INKS, TAU, clamp, createScore, hash, mix, smooth } from './spell.js';
import { createTrip } from './trip.js';

const params = new URLSearchParams(location.search), canvas = document.querySelector('canvas'), leaf = document.createElement('canvas'), easel = document.createElement('canvas'), r = createRenderer(easel, { alpha: true }); loadFigures(r);
const he = heroBody(r, 'bristle', { arms: 'hedgetwig' }); he.seed = 3; he.p = [0, 0, 0];
let now = -1, much = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'clean' : 'fried', score = createScore(Number(params.get('seed') ?? 0) || 1 + Math.floor(Math.random() * 1e6));
/** `far`: how much of trip.js there is. */
const HOW = { clean: { more: 0.6, jolt: 0, lines: false, far: 0 }, lines: { more: 1, jolt: 1, lines: true, far: 0.5 }, fried: { more: 1.2, jolt: 0.7, lines: true, far: 1 } };

// ———————————————————————————————————————————————— him
const STEP = 1 / 60, trail = [];
/** Moves him on to beat `b`. His hat, beard and robe swing after him, so he is always walked up to a moment and never put down in it. */
function act(t) {
  const beat = t / BEAT; he.state = { clip: 'cast', t: 0, pose: (k) => score.pose(k, beat), staff: score.staffAt(beat) }; he.p[1] = 0.05 * Math.sin(t * 1.3); he.yaw = 0.06 * Math.sin(t * 0.8); he.clock = t; he.fade = 9; he.step(STEP); he.clock = t;
  trail.push([beat, he.tip()]); if (trail.length > 200) trail.shift();
}
function go(t) { if (t < now - 1e-6 || t > now + 0.5) { now = Math.max(-0.5, t - 0.6); trail.length = 0; he.posed = false; he.turns = 0; he.clear = new Clear(he.skeleton, ALL_BONES, he.drape, he.robed); he.clock = now; he.sway = { x: 0, z: 0, vx: 0, vz: 0, last: null }; act(now); } while (now + STEP <= t + 1e-6) { now += STEP; act(now); } }
/** Where the staff's head was at a beat. */
const tipAt = (beat) => { let i = trail.length - 1; while (i > 0 && trail[i - 1][0] >= beat) i--; const [b, q] = trail[i] ?? [0, [0, 2, 0]], [a, p] = trail[i - 1] ?? [b, q], t = b > a ? clamp((beat - a) / (b - a)) : 1; return p.map((v, c) => mix(v, q[c], t)); };
const paint = createPaint(r, tipAt, () => score);

// ———————————————————————————————————————————————— the camera
const shotAt = (at, look, fov, place = {}, roll = 0) => ({ shot: 'own', at, look, fov, roll, x: 0, y: 0, k: 1, ...place });
/** The scenes only he could have. */
const OWN = {
  // Far off, and small, and the whole of what he is painting plain to see.
  first: { bars: 2, make: ({ t, tall, side, seed }) => ({ views: [shotAt([side * mix(1.5, 0.3, t), 0.9, 6], [0, 1.25, 0], 32, { x: side * (tall ? 0.2 : mix(0.6, 0.5, t)), y: (hash(seed) < 0.6 ? -1 : 1) * mix(0.3, 0.22, t), k: mix(0.34, 0.46, t) })] }) },
  // His face, and the paint going by behind it.
  face: { bars: 1, make: ({ t, tall }) => ({ views: [shotAt([mix(0.55, 0.2, t), 1.5, mix(1.55, 1.3, t)], [0, 1.72, 0.05], 38, { x: tall ? 0 : 0.34, close: true }, mix(0.14, 0.02, t))] }) },
  // On the floor there is not, looking up the length of him.
  giant: { bars: 1, make: ({ t, tall }) => ({ views: [shotAt([mix(-0.95, -0.45, smooth(t)), mix(0.0, 0.2, t), mix(1.45, 1.3, t)], [0, 1.4, 0], 76, { x: tall ? 0 : -0.2, k: tall ? 0.8 : 1.12 }, mix(0.24, -0.06, t))] }) },
  // Down through himself, hat first.
  fall: { bars: 2, make: ({ t, beat, side }) => ({ views: [shotAt([side * mix(1.1, 0.5, t), mix(3.6, 4.1, t), mix(2.2, 1.5, t)], [0, 1.3, -0.1], 46, { k: 0.72, plain: true }, side * mix(-0.5, 0.9, t))], effect: 'tunnel', count: beat }) },
  halves: { bars: 1, make: ({ t }) => ({ views: [shotAt([1.7, 0.5, 3.0], [0, 1.25, 0], 52, { x: mix(-0.38, -0.14, smooth(t)) }, 0.1)], effect: 'mirror' }) },
  spokes: { bars: 1, make: ({ t, side, tall }) => ({ views: [shotAt([mix(-1.2, 1.2, t), 0.8, 4.2], [0, 1.2, 0], 36, tall ? { y: 0.36, k: 0.24 } : { y: 0.58, k: 0.44 })], effect: 'wheel', turn: side * t * 1.3 }) },
  // The camera is the head of the staff, and looks down it at who is holding on.
  staff: { bars: 1, make: ({ t, side, tall }) => { const p = he.tip(); return { views: [shotAt([p[0] * 0.55 + 0.1, 2.5 - 0.1 * t, 0.85], [0.02, 1.5, 0], 78, { x: tall ? 0 : side * 0.12, k: tall ? 1 : 1.25 }, side * mix(0.5, 0.15, t))] }; } },
  // From behind the figure as he paints it, so that it is between.
  through: { bars: 1, make: ({ t, tall }) => ({ views: [shotAt([mix(0.7, -0.5, t), mix(0.7, 1.1, t), -3.5], [0, 1.35, 0], tall ? 66 : 48, {}, mix(-0.12, 0.08, t))] }) },
  // All six, one after another, each in a robe of its own.
  six: { bars: 1, make: ({ beat, tall }) => { const i = Math.min(5, Math.floor(beat * 2)); return { views: Array.from({ length: i + 1 }, (_, j) => ({ ...shotAt([0.5 * (j % 2 ? 1 : -1), 0.55, 4.6], [0, 1.15, 0], 34, tall ? { x: j % 2 ? 0.42 : -0.42, y: 0.62 - Math.floor(j / 2) * 0.62, k: 0.36 } : { x: -0.8 + j * 0.32, y: j % 2 ? 0.16 : -0.14, k: 0.52 }), robe: j, plain: true })) }; } },
  // From anywhere, to anywhere: no two of these are the same.
  roam: { bars: 1, make: ({ t, seed, side, tall }) => { const R = (i) => hash(seed * 1.7 + i), a = side * mix(0.1, 1.5, R(1)), b = a + side * mix(-1.4, 1.4, R(2)), e = mix(-0.75, 0.95, R(3)), f = e + mix(-0.5, 0.5, R(4)), u = smooth(t), A = mix(a, b, u), E = mix(e, f, u), fov = mix(34, 84, R(5) ** 1.5), d = 1.5 * mix(0.75, 1.35, R(6)) / Math.tan((fov * Math.PI) / 360); return { views: [shotAt([Math.sin(A) * Math.cos(E) * d, 1.25 + Math.sin(E) * d, Math.cos(A) * Math.cos(E) * d], [0, 1.25, 0], fov, { x: tall ? 0 : side * mix(-0.4, 0.4, R(7)), y: mix(-0.1, 0.1, R(8)), k: mix(0.8, 1.35, R(9)) }, mix(-0.5, 0.5, R(10)) + (R(11) < 0.3 ? side * t * 1.6 : 0))] }; } },
  // All the way round him.
  orbit: { bars: 2, make: ({ t, seed, side }) => { const a = side * (hash(seed) * 2 - 1 + t * TAU * 0.8), y = mix(-0.9, 1.4, hash(seed + 1)); return { views: [shotAt([Math.sin(a) * 3.4, 1.25 + y * mix(1, -0.6, t), Math.cos(a) * 3.4], [0, 1.3, 0], 46, {}, side * 0.35 * Math.sin(t * TAU))] }; } },
  rings: { bars: 2, make: ({ t, side, seed, beat }) => ({ views: [shotAt([side * mix(0.9, -0.9, t), 0.9, 4.4], [0, 1.25, 0], 36)], effect: 'rings', turn: side * t * mix(1.2, 2.6, hash(seed)), heart: 0.62 + 0.1 * Math.exp(-(beat % 1) * 4) }) },
  tiles: { bars: 2, make: ({ t, side, seed }) => ({ views: [shotAt([side * mix(-1.4, 1.4, t), mix(0.4, 1.8, hash(seed)), 4.2], [0, 1.25, 0], 36)], effect: 'tiles', turn: side * t * 2, rows: 2 + Math.floor(hash(seed + 3) * 3), lean: 0.25 * Math.sin(t * TAU) }) },
  stairs: { bars: 2, make: ({ t, beat, side, seed }) => ({ views: [shotAt([side * 1.3, mix(-0.2, 1.9, hash(seed)), 3.6], [0, 1.25, 0], 42)], effect: 'stairs', count: beat / 2, turn: t * 1.2 }) },
  // The great one: far off, then right under it.
  great: { bars: 1, make: ({ t, tall }) => { const d = mix(2.0, 3.7, 1 - (1 - t) ** 3); return { views: [shotAt([0.4, 0.25, d], [0, 1.35, 0], tall ? 82 : 66, { y: -0.04 }, mix(0.12, -0.05, t))] }; } },
  // And nobody about.
  after: { bars: 1, make: ({ t, tall }) => ({ views: [shotAt([-1.6, 1.0, 5.4], [0, 1.1, 0], 34, { x: tall ? 0.2 : 0.5, y: mix(-0.34, -0.3, t), k: 0.27 })] }) },
};
const show = createMontage({
  center: [0, 1.12, 0], radius: 1.18, scenes: { ...SCENES, ...OWN },
  parts: { face: { at: [0, 1.66, 0.05], radius: 0.22, from: [0.45, -0.1, 1], fov: 40 }, hand: { at: [0.34, 1.42, 0.36], radius: 0.36, from: [0.7, 0.2, 1], fov: 52 }, head: { at: [-0.18, 1.82, 0.16], radius: 0.5, from: [-0.5, -0.45, 1], fov: 58 } },
});

// ———————————————————————————————————————————————— the picture
const look = { ...lookFor(10, -420, 380, 0), blank: 1, shadows: false }, HUES = ['cad', 'cer', 'gam', 'vir', 'pay'].map((p) => PIGMENTS[p].color).concat('#d9b25a'), trip = createTrip(canvas); let sheet = null, dpr = 1;
/** The bare sheet everything is laid on: painted once for a size of page. */
function paper(W, H) {
  if (!sheet || sheet.width !== W || sheet.height !== H) { r.resize(W / dpr, H / dpr, dpr); r.draw({ camera: { eye: [0, 1, 40], at: [0, 1, 0], fov: 0.4, exact: true }, look, time: 0, dt: 0, paint: PATCH, void: true, page: { border: 0 } }); sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; sheet.getContext('2d').drawImage(easel, 0, 0, W, H); }
  return sheet;
}
const page = createPage(leaf, { paper: null, copies: 5 }), dyed = (c) => he.dress({ robe: c, hat: c, shirt: c }), plain = () => he.dress({ robe: '#3f6da3', hat: '#355f94', shirt: '#3f6da3' });
let robes = null;
/** One view of him and his paint, cut out, on `g`. */
function draw(g, view, W, H) {
  const beat = now / BEAT, how = HOW[much], m = viewOf(view), up = [m[1], m[5], m[9]], zoom = 1 + how.jolt * (0.045 * score.feel(beat, 'throw', 0.12) + 0.02 * score.feel(beat, 'strike', 0.07)), v = { ...view, k: view.k * zoom }, robe = view.robe !== undefined ? HUES[view.robe] : robes;
  r.resize(W / dpr, H / dpr, dpr); if (robe) dyed(robe);
  const last = score.near(beat, 6, 0).filter((e) => e.kind !== 'mark').at(-1); he.flash = last ? 0.1 * Math.min(1, last.force) * Math.exp(((last.beat - beat) * BEAT) / 0.12) : 0;
  he.draw(true);
  paint(beat, { eye: view.at, right: [m[0], m[4], m[8]], up, back: [m[2], m[6], m[10]], wide: Math.tan((view.fov * Math.PI) / 360) / v.k * Math.hypot(1, W / H) }, { more: how.more * (view.plain ? 0.35 : 1), lines: how.lines, plain: view.plain, rings: !view.close });
  r.draw({ camera: { eye: view.at, at: view.look, up, fov: 1, exact: true, projection: projectionOf(v, W / H, 0.05, 60) }, look, time: Math.floor(now * 12) / 12, dt: 0, paint: PATCH, void: true, page: { border: 0, vignette: 0, cut: true } });
  g.drawImage(easel, 0, 0, W, H); if (robe) plain();
}
let was = null;
function seek(t) {
  go(t); const beat = Math.max(0, t / BEAT), W = canvas.width, H = canvas.height, way = Math.floor(t * 30) % 2 ? 1 : -1, { jolt: J, far } = HOW[much], s = score.sceneAt(beat), tall = W < H, into = beat - s.from;
  if (leaf.width !== W || leaf.height !== H) { leaf.width = W; leaf.height = H; } const bare = paper(W, H);
  const plan = show(s.name, { into, bars: s.bars, side: s.side, seed: s.seed, tall, cuts: score.accents(Math.floor(beat / 4 + 1e-9)) }), go_ = far * (s.far > 0 ? mix(0.55, 1, s.far) : 0); plan.scene = s.n; plan.cut = `${s.n}/${plan.cut}`; if (was !== s) { trip.wipe(); was = s; }
  // (Now and then his robe goes round the colors too.)
  robes = s.robe !== null && far > 0.6 ? INKS[s.inks][(s.robe + Math.floor(into / 2)) % 5] : null; if (robes === '#f7efd6') robes = null;
  page.print(plan, draw, { jolt: { x: J * 0.011 * way * score.feel(beat, 'strike', 0.07), y: J * 0.014 * score.feel(beat, 'throw', 0.09), turn: J * 0.006 * way * score.feel(beat, 'throw', 0.07) } });
  const v = plan.views[0], q = plan.effect || plan.views.length > 1 ? null : lens(v, W, H)([0, 1.3, 0]), center = q ? [clamp(q[0] / W, 0.1, 0.9), clamp(1 - q[1] / H, 0.1, 0.9)] : [0.5, 0.5], blows = score.near(beat, 6, 0).filter((e) => e.kind !== 'mark').slice(-2).reverse(), rings = [0, 1].map((i) => (blows[i] ? [(beat - blows[i].beat) * BEAT, blows[i].force] : [9, 0]));
  trip.draw(leaf, bare, s, { time: t, center: s.fold ? [0.5, 0.5] : center, him: q ? [q[0] / W, 1 - q[1] / H] : null, size: q ? clamp((3.6 * q[2]) / H, 0.3, 1.4) : 1, hit: Math.min(1.3, score.feel(beat, 'throw', 0.16) + 0.4 * score.feel(beat, 'strike', 0.1)), rings, flood: clamp((into * BEAT) / 0.5) ** 0.7, far: go_, rim: 5 * dpr * Math.min(1, Math.min(W, H) / (560 * dpr)) });
}

// ———————————————————————————————————————————————— the sound
/** The game's own instruments, noises and tunes, bar by bar, from the same list; on `ctx`, whichever kind it is. */
function createBand(ctx) {
  const saved = [globalThis.AudioContext, globalThis.setInterval], a = new Audio();
  // (It asks the browser for a live context, and for a clock to look ahead by: it is given this one, and no clock.)
  globalThis.AudioContext = function () { return ctx; }; const resume = ctx.resume; ctx.resume = () => Promise.resolve(); globalThis.setInterval = () => 0; try { a.start(); } finally { [globalThis.AudioContext, globalThis.setInterval] = saved; ctx.resume = resume; }
  // (Several drums and all six pigments at once go over the top: the top is rounded off, not cut.)
  const round = ctx.createWaveShaper(), all = ctx.createGain(); round.curve = Float32Array.from({ length: 2049 }, (_, i) => 0.95 * Math.tanh(((i - 1024) / 1024) * 3)); const less = ctx.createGain(); less.gain.value = 1 / 3; a.out.disconnect(); a.out.connect(less); less.connect(round); round.connect(all); all.connect(ctx.destination); let song = null;
  return {
    all,
    /** Plays bar `bar` of `score`, to start at `t`. */
    bar(from, bar, t) {
      const at = bar * 4, s = from.sceneAt(at), T = s.trip, n = bar - T.from / 4, loud = s.far;
      if (song?.trip !== T) { const g = ctx.createGain(), S = { ...SONGS[T.tune], bpm: 60 / BEAT, beat: 4 }; S.key += T.key; if (song) song.g.gain.setTargetAtTime(0, t, 0.3); g.connect(a.music); song = { trip: T, S, g, all: S.parts.map((p) => ({ ...p, in: undefined, read: p.tune ? readTune(p.tune) : null })) }; }
      if (!['great', 'after'].includes(s.name)) { song.bar = n; song.at = t; song.parts = song.all.filter((p, i) => (n < 1 ? i === 0 : n < 3 ? i < 2 || p.inst === 'bass' : i === 0 || p.inst === 'bass' || loud > 0.9 || hash(T.mute + i * 7 + Math.floor(n / 4) * 3) < 0.65)); a.bar(song); if (n >= 2 && loud > 0) [...T.drums].forEach((d, i) => { if (d !== '.') a.hit('drum', t + (i / 2) * BEAT, d === 'X' ? 0.3 : 0.18); if (loud > 0.6) a.hit(i % 4 === 2 ? 'snare' : 'tap', t + (i / 2) * BEAT, i % 4 === 2 ? 0.16 : 0.08); }); }
      // (Under the strange ones, a hum that will not keep still.)
      if (s.fold || s.trail) for (const c of [0, 7, 12.1]) a.note('hum', T.key + 45 + c, t, 4 * BEAT, 0.035);
      for (const e of from.near(at + 3.999, 4.0005, 0)) {
        const w = t + (e.beat - at) * BEAT; if (e.beat < at - 1e-6) continue; if (e.kind === 'mark') { a.sweep(Math.max(t, w - 0.02), 0.16, 0.09, 1100, 3400, { q: 1.1, a: 0.02 }); continue; }
        a.hit('drum', w, e.great ? 0.95 : e.kind === 'throw' ? 0.62 : 0.4, a.fx); if (e.kind === 'throw') a.pigment(e.great ? 'all' : e.pig, w, false); else a.hit('snare', w, 0.2, a.fx);
      }
      if (s.name === 'after') { a.note('bell', T.key + 58, t, 2, 0.2, a.fx); a.note('bell', T.key + 65, t + BEAT, 2, 0.12, a.fx); }
    },
  };
}

// ———————————————————————————————————————————————— the page it is on
const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr); }; fit(); addEventListener('resize', fit);
document.querySelector('p').remove();
if (params.has('still')) {
  // For scripts/film.cjs: the first trip of `?seed=`, or `&bars=` of it.
  const all = score.first, long = Math.min(Number(params.get('bars')) * 4 || Infinity, all.at(-1).to), kept = all.filter((s) => s.from < long); if (params.get('much')) much = params.get('much');
  window.film = {
    canvas, duration: long * BEAT, cuts: kept.map((s) => s.from * BEAT), names: kept.map((s) => s.name), keeps: kept.map((s) => s.name === 'fall' || s.trail > 0), reset() { page.reset(); trip.wipe(); now = -9; was = null; }, seek, get tip() { return he.tip(); }, get events() { return score.near(long, long + 1, 0).map((e) => ({ ...e, time: e.beat * BEAT })); },
    async sound(rate) { const c = new OfflineAudioContext(2, Math.ceil(long * BEAT * rate), rate), band = createBand(c); for (let b = 0; b < long / 4; b++) band.bar(score, b, b * 4 * BEAT + 0.005); const made = await c.startRendering(); return [made.getChannelData(0), made.getChannelData(1)]; },
  };
} else {
  const nav = document.querySelector('nav'), button = document.querySelector('#sound'), amounts = [...document.querySelectorAll('[data-much]')], mark = () => amounts.forEach((b) => b.setAttribute('aria-pressed', b.dataset.much === much)); mark();
  let quiet = 0; const wake = () => { nav.classList.add('on'); clearTimeout(quiet); quiet = setTimeout(() => nav.classList.remove('on'), 2600); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake); wake();
  for (const b of amounts) b.onclick = () => { much = b.dataset.much; mark(); };
  // Time is the tune's own once there is one: what is heard, not what is on its way to being.
  let ctx = null, band = null, began = 0, zero = performance.now() / 1000, next = 0; const heard = () => (ctx?.state === 'running' ? ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - began : performance.now() / 1000 - zero);
  // (Bars are put down well ahead: a page behind another is only let look at the clock once a second.)
  const ahead = () => { if (ctx?.state !== 'running') return; const t = ctx.currentTime - began; next = Math.max(next, Math.ceil(t / (4 * BEAT))); while (next * 4 * BEAT < t + 2.6) { band.bar(score, next, began + next * 4 * BEAT); next++; } }; setInterval(ahead, 200);
  function start() { if (band) { band.all.gain.setTargetAtTime(0, ctx.currentTime, 0.02); } band = createBand(ctx); next = 0; }
  button.onclick = async () => {
    if (!ctx) { const t = heard(); ctx = new AudioContext(); await ctx.resume(); began = ctx.currentTime - t; start(); button.setAttribute('aria-pressed', true); ahead(); return; }
    const on = button.getAttribute('aria-pressed') !== 'true'; button.setAttribute('aria-pressed', on); band.all.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.03);
  };
  document.querySelector('#another').onclick = () => { score = createScore(1 + Math.floor(Math.random() * 1e6)); page.reset(); was = null; now = -9; zero = performance.now() / 1000; if (ctx) { const on = button.getAttribute('aria-pressed') === 'true'; began = ctx.currentTime + 0.05; start(); if (!on) band.all.gain.value = 0; ahead(); } };
  // (A slow machine gets a coarser brush, not fewer pictures.)
  let slow = 0, last = 0, n = 0; requestAnimationFrame(function loop(ms) { const dt = ms - last; last = ms; slow = mix(slow, clamp(dt, 0, 200) > 26 ? 1 : 0, 0.03); if (slow > 0.7 && r.quality > 0.45) { r.quality *= 0.8; slow = 0; } const t = heard(); if (t >= 0) seek(t); if (++n % 600 === 0) score.prune(t / BEAT); requestAnimationFrame(loop); });
}
