/**
 * Bristle, casting: a montage of one wizard on an empty sheet of paper, cut to the coven's tune. `npm run dev`, then /dev/montage/.
 * spell.js says what happens and when, paint.js what flies, montage.js where the camera is, page.js how the views lie on the sheet.
 * `window.film` is for scripts/film.cjs, which makes contact sheets and video of it.
 */
import { Audio } from '../../src/audio/audio.js';
import { PIGMENTS } from '../../src/data/pigments.js';
import { heroBody } from '../../src/figures/cast.js';
import { Clear } from '../../src/figures/clear.js';
import { ALL_BONES, PATCH, loadFigures } from '../../src/figures/figure.js';
import { createRenderer } from '../../src/paint/renderer.js';
import { lookFor } from '../../src/world/looks.js';
import { SCENES, createMontage, projectionOf, viewOf } from './montage.js';
import { createPage } from './page.js';
import { createPaint } from './paint.js';
import { BARS, BEAT, DURATION, EVENTS, GREAT, QUIET, RITES, accents, clamp, feel, hash, mix, pose, riteOf, smooth, staffAt } from './spell.js';

const canvas = document.querySelector('canvas'), easel = document.createElement('canvas'), r = createRenderer(easel, { alpha: true }); loadFigures(r);
const he = heroBody(r, 'bristle', { arms: 'hedgetwig' }); he.seed = 3; he.p = [0, 0, 0];
let now = -1, much = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'clean' : 'lines';
const HOW = { clean: { more: 0.6, jolt: 0, lines: false }, lines: { more: 1, jolt: 1, lines: true }, fried: { more: 1.8, jolt: 1.7, lines: true, ghosts: true } };

// ———————————————————————————————————————————————— him
const STEP = 1 / 60, trail = [];
/** Moves him on to beat `b`. His hat, beard and robe swing after him, so he is always walked up to a moment and never put down in it. */
function act(t) {
  const beat = t / BEAT; he.state = { clip: 'cast', t: 0, pose: (k) => pose(k, beat), staff: staffAt(beat) }; he.p[1] = 0.05 * Math.sin(t * 1.3); he.yaw = 0.06 * Math.sin(t * 0.8); he.clock = t; he.fade = 9; he.step(STEP); he.clock = t;
  trail.push([beat, he.tip()]); if (trail.length > 200) trail.shift();
}
function go(t) { if (t < now - 1e-6 || t > now + 0.5) { now = Math.max(-0.5, t - 0.6); trail.length = 0; he.posed = false; he.turns = 0; he.clear = new Clear(he.skeleton, ALL_BONES, he.drape, he.robed); he.clock = now; he.sway = { x: 0, z: 0, vx: 0, vz: 0, last: null }; act(now); } while (now + STEP <= t + 1e-6) { now += STEP; act(now); } }
/** Where the staff's head was at a beat. */
const tipAt = (beat) => { let i = trail.length - 1; while (i > 0 && trail[i - 1][0] >= beat) i--; const [b, q] = trail[i] ?? [0, [0, 2, 0]], [a, p] = trail[i - 1] ?? [b, q], t = b > a ? clamp((beat - a) / (b - a)) : 1; return p.map((v, c) => mix(v, q[c], t)); };
const paint = createPaint(r, tipAt);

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
const REEL = ['first', 'face', 'giant', 'six', 'through', 'cutup', 'fall', 'staff', ['three', 1], 'halves', 'spokes', 'cutup', 'great', 'after'];
const montage = createMontage({
  center: [0, 1.12, 0], radius: 1.18, scenes: { ...SCENES, ...OWN }, reel: REEL, seed: 4,
  parts: { face: { at: [0, 1.66, 0.05], radius: 0.22, from: [0.45, -0.1, 1], fov: 40 }, hand: { at: [0.42, 1.36, 0.42], radius: 0.26, from: [0.7, 0.2, 1], fov: 52 }, head: { at: [-0.4, 1.95, 0.25], radius: 0.36, from: [-0.5, -0.45, 1], fov: 58 } },
});

// ———————————————————————————————————————————————— the picture
const look = { ...lookFor(10, -420, 380, 0), blank: 1, shadows: false }, HUES = RITES.map(([p]) => (p === 'tit' ? '#d9b25a' : PIGMENTS[p].color)); let sheet = null, dpr = 1;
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
  const last = EVENTS.filter((e) => e.kind !== 'mark' && e.beat <= beat).at(-1), glow = last ? last.force * Math.exp(((last.beat - beat) * BEAT) / 0.5) : 0; he.flash = 0.1 * Math.min(1, glow) * Math.exp(((last?.beat ?? 0) - beat) * 3);
  he.draw(true);
  paint(beat, { eye: view.at, right: [m[0], m[4], m[8]], up, back: [m[2], m[6], m[10]], wide: Math.tan((view.fov * Math.PI) / 360) / v.k * Math.hypot(1, W / H) }, { more: how.more * (view.plain ? 0.35 : 1), lines: how.lines, plain: view.plain, rings: !view.close });
  r.draw({ camera: { eye: view.at, at: view.look, up, fov: 1, exact: true, projection: projectionOf(v, W / H, 0.05, 60) }, look, time: Math.floor(now * 12) / 12, dt: 0, paint: PATCH, void: true, page: { border: 0, vignette: 0, cut: true } });
  if (how.ghosts && glow > 0.08) { g.globalAlpha = 0.3 * Math.min(1, glow); const d = 0.03 * glow * W; g.drawImage(easel, -d, d * 0.3, W, H); g.drawImage(easel, d, -d * 0.3, W, H); g.globalAlpha = 1; }
  g.drawImage(easel, 0, 0, W, H); if (robe !== undefined) he.dress({ robe: '#3f6da3', hat: '#355f94', shirt: '#3f6da3' });
}
function seek(t) {
  go(t); const beat = Math.max(0, t / BEAT), way = Math.floor(t * 30) % 2 ? 1 : -1, J = HOW[much].jolt;
  page.print(montage.plan(beat, { tall: canvas.width < canvas.height, accents }), draw, { jolt: { x: J * 0.011 * way * feel(beat, 'strike', 0.07), y: J * 0.014 * feel(beat, 'throw', 0.09), turn: J * 0.006 * way * feel(beat, 'throw', 0.07) } });
}

// ———————————————————————————————————————————————— the sound
/** The game's own coven tune, its instruments and its noises, played into a buffer from the same list. */
async function score(rate) {
  const was = [globalThis.AudioContext, globalThis.setInterval], c = new OfflineAudioContext(2, Math.ceil(DURATION * rate), rate), a = new Audio();
  // (It asks the browser for a live one, and for a clock to look ahead by: here it is given neither.)
  globalThis.AudioContext = function () { return c; }; c.resume = () => {}; globalThis.setInterval = () => 0; try { a.start(); } finally { [globalThis.AudioContext, globalThis.setInterval] = was; }
  a.play('coven'); const s = a.song, parts = s.parts, bar = 4 * BEAT; s.g.gain.cancelScheduledValues(0); s.g.gain.value = 1;
  for (let i = 0; i < BARS; i++) { s.bar = i; s.at = i * bar + 0.02; s.parts = parts.filter((p) => (i >= GREAT ? false : i < 1 ? p.inst === 'pluck' : i < 2 ? p.inst !== 'tap' && p.inst !== 'bass' : true)); a.bar(s); }
  for (const e of EVENTS) {
    const t = e.beat * BEAT; if (e.kind === 'mark') { a.sweep(t - 0.02, 0.16, 0.10, 1100, 3400, { q: 1.1, a: 0.02 }); continue; }
    a.hit('drum', t, e.great ? 0.95 : e.kind === 'throw' ? 0.62 : 0.4, a.fx); if (e.kind === 'throw') { a.sweep(t - 0.4, 0.4, 0.12, 400, 3000, { q: 2.5, a: 0.3 }); a.pigment(e.great ? 'all' : e.pig, t, false); } else a.hit('snare', t, 0.2, a.fx);
  }
  a.note('bell', 58, QUIET * bar, 2, 0.2, a.fx); a.note('bell', 65, QUIET * bar + BEAT, 2, 0.12, a.fx);
  // (Several drums and all six pigments at once go over the top: the top is rounded off, not cut.)
  const made = await c.startRendering(); for (let k = 0; k < 2; k++) { const d = made.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = 0.95 * Math.tanh(d[i]); } return made;
}
const sound = async (rate) => { const b = await score(rate); return [b.getChannelData(0), b.getChannelData(1)]; };

// ———————————————————————————————————————————————— the page it is on
const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr); }; fit(); addEventListener('resize', fit);
document.querySelector('p').remove();
window.film = { canvas, duration: DURATION, cuts: montage.cuts(BARS * 4).map((c) => c.beat * BEAT), keeps: montage.cuts(BARS * 4).map((c) => c.name === 'fall'), reset() { page.reset(); now = -9; }, seek, sound, get tip() { return he.tip(); }, tipAt, events: EVENTS.map((e) => ({ ...e, time: e.beat * BEAT })), set much(v) { much = v; } };
if (!new URLSearchParams(location.search).has('still')) {
  const nav = document.querySelector('nav'), button = document.querySelector('#sound'), amounts = [...document.querySelectorAll('[data-much]')], show = () => amounts.forEach((b) => b.setAttribute('aria-pressed', b.dataset.much === much)); show();
  let quiet = 0; const wake = () => { nav.classList.add('on'); clearTimeout(quiet); quiet = setTimeout(() => nav.classList.remove('on'), 2600); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake); wake();
  for (const b of amounts) b.onclick = () => { much = b.dataset.much; show(); };
  // Time is the tune's own once there is one: what is heard, not what is on its way to being.
  let ctx = null, gain = null, began = 0, zero = performance.now() / 1000, busy = false; const heard = () => (ctx ? ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - began : performance.now() / 1000 - zero);
  button.onclick = async () => {
    if (busy) return; if (ctx) { const on = button.getAttribute('aria-pressed') !== 'true'; button.setAttribute('aria-pressed', on); gain.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.03); return; }
    busy = true; button.textContent = 'Tuning…'; const live = new AudioContext(); try { await live.resume(); const b = await score(live.sampleRate), s = live.createBufferSource(); gain = live.createGain(); s.buffer = b; s.loop = true; s.loopEnd = DURATION; s.connect(gain); gain.connect(live.destination); began = live.currentTime + 0.1; s.start(began); ctx = live; button.setAttribute('aria-pressed', true); } finally { busy = false; button.textContent = 'Sound'; }
  };
  // (A slow machine gets a coarser brush, not fewer pictures.)
  let slow = 0, last = 0; requestAnimationFrame(function loop(ms) { const dt = ms - last; last = ms; slow = mix(slow, clamp(dt, 0, 200) > 26 ? 1 : 0, 0.03); if (slow > 0.7 && r.quality > 0.45) { r.quality *= 0.8; slow = 0; } const t = heard(); if (t >= 0) seek(t % DURATION); requestAnimationFrame(loop); });
}
