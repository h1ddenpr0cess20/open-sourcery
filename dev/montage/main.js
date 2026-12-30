/**
 * Bristle, casting: a montage of one wizard on an empty sheet of paper, cut to the coven's tune, that has no end and is never cut the same way
 * twice. `npm run dev`, then /dev/montage/ (`?seed=7` for the same one again).
 * spell.js says what happens and when, paint.js what flies, montage.js where the camera is, page.js how the views lie on the sheet.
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
import { SCENES, createMontage, projectionOf, viewOf } from './montage.js';
import { createPage } from './page.js';
import { createPaint } from './paint.js';
import { BEAT, PIGS, clamp, createScore, hash, mix, smooth } from './spell.js';

const canvas = document.querySelector('canvas'), easel = document.createElement('canvas'), r = createRenderer(easel, { alpha: true }); loadFigures(r);
const he = heroBody(r, 'bristle', { arms: 'hedgetwig' }); he.seed = 3; he.p = [0, 0, 0];
let now = -1, much = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'clean' : 'lines';
const params = new URLSearchParams(location.search), score = createScore(Number(params.get('seed') ?? 0) || 1 + Math.floor(Math.random() * 1e6)), { feel } = score;
const HOW = { clean: { more: 0.6, jolt: 0, lines: false }, lines: { more: 1, jolt: 1, lines: true }, fried: { more: 1.8, jolt: 1.7, lines: true, ghosts: true } };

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
  first: { bars: 2, make: ({ t, tall }) => ({ views: [shotAt([mix(1.5, 0.3, t), 0.9, 6], [0, 1.25, 0], 32, { x: tall ? -0.2 : mix(-0.6, -0.5, t), y: mix(-0.3, -0.22, t), k: mix(0.34, 0.46, t) })] }) },
  // His face, and the paint going by behind it.
  face: { bars: 1, make: ({ t, tall }) => ({ views: [shotAt([mix(0.55, 0.2, t), 1.5, mix(1.55, 1.3, t)], [0, 1.72, 0.05], 38, { x: tall ? 0 : 0.34, close: true }, mix(0.14, 0.02, t))] }) },
  // On the floor there is not, looking up the length of him.
  giant: { bars: 1, make: ({ t, tall }) => ({ views: [shotAt([mix(-0.95, -0.45, smooth(t)), mix(0.0, 0.2, t), mix(1.45, 1.3, t)], [0, 1.4, 0], 76, { x: tall ? 0 : -0.2, k: tall ? 0.8 : 1.12 }, mix(0.24, -0.06, t))] }) },
  // Down through himself, hat first.
  fall: { bars: 2, make: ({ t, beat, side }) => ({ views: [shotAt([side * mix(1.1, 0.5, t), mix(3.6, 4.1, t), mix(2.2, 1.5, t)], [0, 1.3, -0.1], 46, { k: 0.72 }, side * mix(-0.5, 0.9, t))], effect: 'tunnel', count: beat }) },
  halves: { bars: 1, make: ({ t }) => ({ views: [shotAt([1.7, 0.5, 3.0], [0, 1.25, 0], 52, { x: mix(-0.38, -0.14, smooth(t)) }, 0.1)], effect: 'mirror' }) },
  spokes: { bars: 1, make: ({ t, side, tall }) => ({ views: [shotAt([mix(-1.2, 1.2, t), 0.8, 4.2], [0, 1.2, 0], 36, tall ? { y: 0.36, k: 0.24 } : { y: 0.58, k: 0.44 })], effect: 'wheel', turn: side * t * 1.3 }) },
  // The camera is the head of the staff, and looks down it at who is holding on.
  staff: { bars: 1, make: ({ t, side, tall }) => { const p = he.tip(); return { views: [shotAt([p[0] * 0.55 + 0.1, 2.5 - 0.1 * t, 0.85], [0.02, 1.5, 0], 78, { x: tall ? 0 : side * 0.12, k: tall ? 1 : 1.25 }, side * mix(0.5, 0.15, t))] }; } },
  // From behind the figure as he paints it, so that it is between.
  through: { bars: 1, make: ({ t, tall }) => ({ views: [shotAt([mix(0.7, -0.5, t), mix(0.7, 1.1, t), -3.5], [0, 1.35, 0], tall ? 66 : 48, {}, mix(-0.12, 0.08, t))] }) },
  // All six, one after another, each in a robe of its own.
  six: { bars: 1, make: ({ beat, tall }) => { const i = Math.min(5, Math.floor(beat * 2)); return { views: Array.from({ length: i + 1 }, (_, j) => ({ ...shotAt([0.5 * (j % 2 ? 1 : -1), 0.55, 4.6], [0, 1.15, 0], 34, tall ? { x: j % 2 ? 0.42 : -0.42, y: 0.62 - Math.floor(j / 2) * 0.62, k: 0.36 } : { x: -0.8 + j * 0.32, y: j % 2 ? 0.16 : -0.14, k: 0.52 }), robe: j, plain: true })) }; } },
  // The great one: far off, then right under it.
  great: { bars: 1, make: ({ t, tall }) => { const d = mix(2.0, 3.7, 1 - (1 - t) ** 3); return { views: [shotAt([0.4, 0.25, d], [0, 1.35, 0], tall ? 82 : 66, { y: -0.04 }, mix(0.12, -0.05, t))] }; } },
  // And nobody about.
  after: { bars: 1, make: ({ t, tall }) => ({ views: [shotAt([-1.6, 1.0, 5.4], [0, 1.1, 0], 34, { x: tall ? 0.2 : 0.5, y: mix(-0.34, -0.3, t), k: 0.27 })] }) },
};
const show = createMontage({
  center: [0, 1.12, 0], radius: 1.18, scenes: { ...SCENES, ...OWN },
  parts: { face: { at: [0, 1.66, 0.05], radius: 0.22, from: [0.45, -0.1, 1], fov: 40 }, hand: { at: [0.42, 1.36, 0.42], radius: 0.26, from: [0.7, 0.2, 1], fov: 52 }, head: { at: [-0.18, 1.82, 0.16], radius: 0.5, from: [-0.5, -0.45, 1], fov: 58 } },
});

// ———————————————————————————————————————————————— the picture
const look = { ...lookFor(10, -420, 380, 0), blank: 1, shadows: false }, HUES = PIGS.map((p) => (p === 'tit' ? '#d9b25a' : PIGMENTS[p].color)); let sheet = null, dpr = 1;
/** The bare sheet everything is laid on: painted once for a size of page. */
function paper(g, W, H) {
  if (!sheet || sheet.width !== W || sheet.height !== H) { r.resize(W / dpr, H / dpr, dpr); r.draw({ camera: { eye: [0, 1, 40], at: [0, 1, 0], fov: 0.4, exact: true }, look, time: 0, dt: 0, paint: PATCH, void: true, page: { border: 0 } }); sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; sheet.getContext('2d').drawImage(easel, 0, 0, W, H); sheet.fill = g.createPattern(sheet, 'no-repeat'); }
  return sheet.fill;
}
const page = createPage(canvas, { paper, copies: 5 });
/** One view of him and his paint, cut out, on `g`. */
function draw(g, view, W, H) {
  const beat = now / BEAT, how = HOW[much], m = viewOf(view), up = [m[1], m[5], m[9]], zoom = 1 + how.jolt * (0.045 * feel(beat, 'throw', 0.12) + 0.02 * feel(beat, 'strike', 0.07)), v = { ...view, k: view.k * zoom }, robe = view.robe;
  r.resize(W / dpr, H / dpr, dpr); if (robe !== undefined) he.dress({ robe: HUES[robe], hat: HUES[robe], shirt: HUES[robe] });
  // (His trim takes the color of what he throws, and gives it back.)
  const last = score.near(beat, 8, 0).filter((e) => e.kind !== 'mark').at(-1), glow = last ? last.force * Math.exp(((last.beat - beat) * BEAT) / 0.5) : 0; he.flash = 0.1 * Math.min(1, glow) * Math.exp(((last?.beat ?? 0) - beat) * 3);
  he.draw(true);
  paint(beat, { eye: view.at, right: [m[0], m[4], m[8]], up, back: [m[2], m[6], m[10]], wide: Math.tan((view.fov * Math.PI) / 360) / v.k * Math.hypot(1, W / H) }, { more: how.more * (view.plain ? 0.35 : 1), lines: how.lines, plain: view.plain, rings: !view.close });
  r.draw({ camera: { eye: view.at, at: view.look, up, fov: 1, exact: true, projection: projectionOf(v, W / H, 0.05, 60) }, look, time: Math.floor(now * 12) / 12, dt: 0, paint: PATCH, void: true, page: { border: 0, vignette: 0, cut: true } });
  if (how.ghosts && glow > 0.08) { g.globalAlpha = 0.3 * Math.min(1, glow); const d = 0.03 * glow * W; g.drawImage(easel, -d, d * 0.3, W, H); g.drawImage(easel, d, -d * 0.3, W, H); g.globalAlpha = 1; }
  g.drawImage(easel, 0, 0, W, H); if (robe !== undefined) he.dress({ robe: '#3f6da3', hat: '#355f94', shirt: '#3f6da3' });
}
function seek(t) {
  go(t); const beat = Math.max(0, t / BEAT), way = Math.floor(t * 30) % 2 ? 1 : -1, J = HOW[much].jolt;
  const s = score.sceneAt(beat), plan = show(s.name, { into: beat - s.from, bars: s.bars, side: s.side, seed: s.seed, tall: canvas.width < canvas.height, cuts: score.accents(Math.floor(beat / 4 + 1e-9)) }); plan.scene = s.n; plan.cut = `${s.n}/${plan.cut}`;
  // (From the one side or the other, and never quite from the same place.)
  const flip = ['fall', 'halves', 'spokes', 'staff'].includes(s.name) ? 1 : s.side; if (s.name in OWN) plan.views = plan.views.map((v) => ({ ...v, at: [v.at[0] * flip + 0.16 * (hash(s.seed) - 0.5), v.at[1] + 0.14 * (hash(s.seed + 1) - 0.5), v.at[2]], x: v.x * flip, roll: v.roll * flip, k: v.k * mix(0.94, 1.08, hash(s.seed + 2)) }));
  page.print(plan, draw, { jolt: { x: J * 0.011 * way * feel(beat, 'strike', 0.07), y: J * 0.014 * feel(beat, 'throw', 0.09), turn: J * 0.006 * way * feel(beat, 'throw', 0.07) } });
}

// ———————————————————————————————————————————————— the sound
/** The game's own coven tune, its instruments and its noises, bar by bar, from the same list; on `ctx`, whichever kind it is. */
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
      const at = bar * 4, s = from.sceneAt(at), T = s.lap, n = bar - T.from / 4;
      if (song?.lap !== T) { const g = ctx.createGain(), S = { ...SONGS.coven, bpm: 60 / BEAT, beat: 4 }; S.key += T.key; if (song) song.g.gain.setTargetAtTime(0, t, 0.3); g.connect(a.music); song = { lap: T, S, g, all: S.parts.map((p) => ({ ...p, in: undefined, read: p.tune ? readTune(p.tune) : null })) }; }
      // (It comes in part by part, and now and then a part sits out four bars.)
      if (!['great', 'after'].includes(s.name)) { song.bar = n; song.at = t + 0.015; song.parts = song.all.filter((p, i) => (n < 1 ? p.inst === 'pluck' : n < 2 ? p.inst !== 'tap' && p.inst !== 'bass' : i === 0 || n < 6 || hash(T.mute + i * 7 + Math.floor(n / 4) * 3) > 0.2)); a.bar(song); }
      for (const e of from.near(at + 3.999, 4.0005, 0)) {
        const w = t + (e.beat - at) * BEAT; if (e.beat < at - 1e-6) continue; if (e.kind === 'mark') { a.sweep(Math.max(t, w - 0.02), 0.16, 0.09, 1100, 3400, { q: 1.1, a: 0.02 }); continue; }
        a.hit('drum', w, e.great ? 0.95 : e.kind === 'throw' ? 0.62 : 0.4, a.fx); if (e.kind === 'throw') { a.sweep(Math.max(t, w - 0.4), 0.4, 0.12, 400, 3000, { q: 2.5, a: 0.3 }); a.pigment(e.great ? 'all' : e.pig, w, false); } else a.hit('snare', w, 0.2, a.fx);
      }
      if (s.name === 'after') { a.note('bell', T.key + 58, t, 2, 0.2, a.fx); a.note('bell', T.key + 65, t + BEAT, 2, 0.12, a.fx); }
    },
  };
}

// ———————————————————————————————————————————————— the page it is on
const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr); }; fit(); addEventListener('resize', fit);
document.querySelector('p').remove();
if (params.has('still')) {
  // For scripts/film.cjs: the first lap of `?seed=`, or `&bars=` of it.
  const all = score.first, long = Math.min(Number(params.get('bars')) * 4 || Infinity, all.at(-1).to), kept = all.filter((s) => s.from < long); if (params.get('much')) much = params.get('much');
  window.film = {
    canvas, duration: long * BEAT, cuts: kept.map((s) => s.from * BEAT), names: kept.map((s) => s.name), keeps: kept.map((s) => s.name === 'fall'), reset() { page.reset(); now = -9; }, seek, get tip() { return he.tip(); }, get events() { return score.near(long, long + 1, 0).map((e) => ({ ...e, time: e.beat * BEAT })); },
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
  // (A slow machine gets a coarser brush, not fewer pictures.)
  let slow = 0, last = 0, n = 0; requestAnimationFrame(function loop(ms) { const dt = ms - last; last = ms; slow = mix(slow, clamp(dt, 0, 200) > 26 ? 1 : 0, 0.03); if (slow > 0.7 && r.quality > 0.45) { r.quality *= 0.8; slow = 0; } const t = heard(); if (t >= 0) seek(t); if (++n % 600 === 0) score.prune(t / BEAT); requestAnimationFrame(loop); });
}
