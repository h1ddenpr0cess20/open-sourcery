/**
 * The paint: the sigil on the air behind him, and what flies when it breaks. Worked from the beat each time, not carried from one frame to the
 * next; a drop knows its whole flight. `at(beat)` is where the staff's head is or was.
 */
import { SHAPE, colorsOf } from '../../src/fx/fx.js';
import { lin } from '../../src/paint/math.js';
import { BEAT, PIGS, TAU, clamp, hash, lineOf, mix } from './spell.js';

const { sin, cos, exp, floor, PI } = Math, out = (t) => 1 - (1 - t) ** 3;
/** The middle of the sigil, and how big it is. */
export const SIGIL = { at: [0, 1.3, -0.62], size: 1.08 };
const WHITE = lin('#fffdf4');
/** (White does not show on paper: its gold does the drawing.) */
const inks = (pig) => { const c = colorsOf(pig); return pig === 'tit' ? { main: c.deep, deep: lin('#a87c2a'), light: WHITE } : { main: c.main, deep: c.deep, light: c.light }; };
/** What each pigment is thrown as: shapes, how it falls, how long it is drawn out, how fast it goes. */
const WAYS = {
  cad: { shapes: [SHAPE.dash, SHAPE.wash, SHAPE.dash], g: -2.4, stretch: 1.3, speed: 1.0 }, cer: { shapes: [SHAPE.flake, SHAPE.dot, SHAPE.wash], g: 2.6, stretch: 0.6, speed: 1.1 }, gam: { shapes: [SHAPE.star, SHAPE.dash], g: 0.4, stretch: 2, speed: 1.7 },
  vir: { shapes: [SHAPE.leaf], g: 1.0, stretch: 0, speed: 0.95 }, pay: { shapes: [SHAPE.wash, SHAPE.dot, SHAPE.ring], g: -0.5, stretch: 0.3, speed: 0.75 }, tit: { shapes: [SHAPE.star, SHAPE.dot], g: 0.3, stretch: 0.2, speed: 1.05 },
};
/** `r` the renderer, `score()` what is being played (spell.js), `more` how much of everything. */
export function createPaint(r, at, score) {
  /** A line as it stands on the air: `size` across, `swell` pushed out from its middle, boiling 12 times a second. */
  const lay = (line, beat, { size = SIGIL.size, c = SIGIL.at, turn = 0, from = 0, to = 1, wild = 0.008, seed = 0 } = {}) => {
    const n = line.length - 1, a = from * n, b = to * n, tick = floor(beat * BEAT * 12), m = Math.max(2, Math.ceil(b - a) + 1), C = cos(turn), S = sin(turn);
    return Array.from({ length: m }, (_, i) => { const u = mix(a, b, i / (m - 1)), j = Math.min(n - 1, floor(u)), f = u - j, x = mix(line[j][0], line[j + 1][0], f), y = mix(line[j][1], line[j + 1][1], f), w = (k) => (hash(tick * 3.1 + floor(u / 3) * 7.7 + k + seed) - 0.5) * 2 * wild; return [c[0] + (x * C - y * S) * size + w(1), c[1] + (x * S + y * C) * size + w(2), c[2] + w(3)]; });
  };
  /** A loaded brush's line: the wash, its dark, and a thread of light down it. */
  const stroke = (points, ink, { width = 0.075, alpha = 1, seed = 1, ends = 0.35 } = {}) => {
    if (points.length < 2 || alpha <= 0.02) return; const w = (t) => width * (ends + (1 - ends) * Math.min(1, t * 9)) * (0.82 + 0.18 * sin(t * 40 + seed)); r.ribbon(points, { width: w, alpha: () => alpha, color: ink.main, seed }); r.ribbon(points, { width: (t) => w(t) * 0.42, alpha: () => alpha * 0.9, color: ink.deep, seed: seed + 2 }); r.ribbon(points.map(([x, y, z]) => [x, y, z + 0.012]), { width: (t) => w(t) * 0.16, alpha: () => alpha * alpha * 0.62, color: ink.light, seed: seed + 4, light: true });
  };
  /** Drops off a point: where the `i`th is `age` seconds on. */
  const fly = (p, v, age, g, drag = 2.4) => { const k = (1 - exp(-drag * age)) / drag; return [p[0] + v[0] * k, p[1] + v[1] * k - 0.5 * g * age * age, p[2] + v[2] * k]; };

  function sigil(beat) {
    const rite = score().riteAt(beat), on = score().painted(beat); if (!rite || on <= 0) return; const { pig, sigil: name } = rite, bar = rite.from / 2, ink = inks(pig), line = lineOf(name), b = beat - rite.from;
    stroke(lay(line, beat, { to: on, seed: bar }), ink, { width: 0.07 + 0.02 * exp((-(b % 1) * BEAT) / 0.12), seed: bar + 1 });
    // The ring it is drawn in, thin, that closes as it does.
    const ring = Array.from({ length: 65 }, (_, i) => { const a = PI / 2 - (i / 64) * TAU; return [cos(a) * 1.2, sin(a) * 1.2]; }); stroke(lay(ring, beat, { to: on, wild: 0.005, turn: beat * 0.05 }), ink, { width: 0.026, seed: bar + 9 });
    const p = lay(line, beat, { from: Math.max(0, on - 0.01), to: on, wild: 0 }).at(-1), tick = floor(beat * BEAT * 12);
    r.drop(p, 0.13 + 0.03 * hash(tick), ink.main, 0.95, SHAPE.splat, bar + tick % 3, tick, 0.3); r.light(p, 0.16, ink.light, 0.95, SHAPE.glow, 1, 0, 0.3);
    // Runs of paint, down from where it is wettest.
    for (let i = 0; i < 9; i++) { const u = hash(bar * 9 + i), age = (on - u) * 2.2; if (age <= 0) continue; const q = lay(line, beat, { from: u, to: Math.min(1, u + 0.011), wild: 0 })[0], long = Math.min(0.42, age * 0.35) * (0.3 + hash(i + bar * 5)); r.ribbon(Array.from({ length: 6 }, (_, j) => [q[0] + 0.006 * sin(j + i), q[1] - (long * j) / 5, q[2]]), { width: (t) => 0.011 + 0.008 * t * t, alpha: () => 0.9, color: ink.main, seed: i }); r.drop([q[0], q[1] - long, q[2]], 0.022, ink.main, 0.95, SHAPE.dot, i, 0, 0.3); }
  }
  /** The staff's head drinks paint out of the air before a blow. */
  function gather(beat, more) {
    for (const e of score().near(beat, 0, 3)) {
      const d = (e.beat - beat) * BEAT, long = e.great ? 1.3 : 0.55; if (e.kind === 'mark' || d <= 0 || d > long) continue; const p = at(beat), t = 1 - d / long, n = Math.round((e.great ? 60 : 16) * more);
      for (let i = 0; i < n; i++) { const s = hash(e.beat * 13 + i), u = clamp((t - s * 0.45) / 0.55); if (u <= 0 || u >= 1) continue; const ink = inks(e.great ? PIGS[i % 6] : e.pig), a = hash(i + e.beat) * TAU + u * 3.4, R = (e.great ? 1.9 : 0.85) * (0.6 + 0.6 * hash(i * 3 + 1)) * (1 - u ** 1.7), y = (hash(i * 7 + 2) - 0.5) * 1.3; const q = [p[0] + cos(a) * R, p[1] + y * R, p[2] + sin(a) * R]; r.drop(q, (0.035 + 0.045 * hash(i + 5)) * (1.1 - u * 0.6), ink.main, 0.95, i % 3 ? SHAPE.wash : SHAPE.dot, i, a, u); }
      r.light(p, 0.08 + 0.26 * t * e.force, inks(e.pig).light, 0.9, SHAPE.glow, 1, 0, 0.3); r.drop(p, 0.05 + 0.12 * t * e.force, inks(e.pig).main, 0.9, SHAPE.ring, floor(beat * 6), beat, 0.4);
    }
  }
  /** A sigil thrown: it opens, comes past him, and goes to pieces along its own line. */
  function broken(e, age, beat, more) {
    const rites = e.great ? e.six : [[e.pig, e.sigil]], life = e.great ? 3.2 : 1.25;
    rites.forEach(([pig, name], R) => {
      const ink = inks(pig), way = WAYS[pig], line = lineOf(name), t = age / life, a0 = (R / 6) * TAU + PI / 2, c = e.great ? [SIGIL.at[0] + cos(a0) * (0.9 + 0.95 * out(clamp(age * 2.4))), SIGIL.at[1] + sin(a0) * (0.7 + 0.6 * out(clamp(age * 2.4))), SIGIL.at[2]] : SIGIL.at;
      const open = 1 + 0.75 * out(clamp(t * 1.5)), z = [c[0], c[1], c[2] - (e.great ? 0 : 0.1) * t], fade = 1 - smoothAt(t, 0.12, 0.5); stroke(lay(line, beat, { size: SIGIL.size * open * (e.great ? 0.62 : 1), c: z, wild: 0.01 + 0.05 * t, seed: R }), ink, { width: (0.12 - 0.05 * t) * (e.great ? 0.8 : 1), alpha: fade, seed: e.beat + 3 });
      const n = Math.round((e.great ? 60 : 74) * more);
      for (let i = 0; i < n; i++) {
        const s = i + e.beat * 31 + R * 400, q = line[floor(hash(s) * line.length)], k = (e.great ? 0.5 : 1) * SIGIL.size, l = 1 + 2.6 * hash(s + 1), an = Math.atan2(q[1], q[0]) + (hash(s + 2) - 0.5) * 0.9, v = [cos(an) * l * way.speed * 1.5, sin(an) * l * way.speed * 1.3 + 0.5, (hash(s + 3) - 0.25) * 3.4 * way.speed], end = life * (0.45 + 0.55 * hash(s + 4)); if (age > end) continue;
        const p = fly([c[0] + q[0] * k, c[1] + q[1] * k, c[2]], v, age, way.g), u = age / end, size = (0.035 + 0.1 * hash(s + 5) ** 2) * (e.great ? 1.7 : 1) * (1 - 0.55 * u) * (way.shapes[0] === SHAPE.leaf ? 1.25 : 1), light = i % 6 === 0, slow = exp(-2.4 * age), sh = way.shapes[i % way.shapes.length] === SHAPE.dash && slow < 0.6 ? SHAPE.wash : way.shapes[i % way.shapes.length]; // (A dash that has stopped is a square, so it becomes a drop.)
        if (light) r.light(p, size * 1.1, ink.light, 0.95, i % 12 ? SHAPE.star : SHAPE.glow, s, s + age * 4, u); else r.drop(p, size, i % 4 === 1 ? ink.deep : ink.main, 0.95 * (1 - smoothAt(u, 0.75, 1)), sh, s % 50, s + age * 3 * (hash(s + 6) - 0.5), u, way.stretch ? v.map((w) => w * slow) : null, way.stretch * Math.max(slow, 0.45));
      }
    });
    // The wash it leaves on the sheet behind him, and is gone.
    const ink = inks(e.pig); r.drop([SIGIL.at[0], SIGIL.at[1], SIGIL.at[2] - 0.35], (1.0 + 0.9 * out(clamp(age * 3))) * Math.min(1.35, e.force), ink.main, 0.62 * exp(-age / 0.32), SHAPE.splat, e.beat, e.beat, 0.3);
    r.light(at(e.beat), 0.7 * exp(-age / 0.09), ink.light, 0.95, SHAPE.glow, 1, 0, 0.3);
  }
  const smoothAt = (t, a, b) => { const q = clamp((t - a) / (b - a)); return q * q * (3 - 2 * q); };
  /** The staff come down: rings off its head, and spikes of paint out from it. */
  function struck(e, age, beat, more, rings) {
    const p = at(e.beat), ink = inks(e.pig), F = e.force;
    if (rings) for (let i = 0; i < 2; i++) { const t = (age - i * 0.07) / 0.42; if (t <= 0 || t >= 1) continue; const R = 0.12 + out(t) * (0.75 + i * 0.35) * F, tick = floor(beat * BEAT * 12); r.ribbon(Array.from({ length: 49 }, (_, j) => { const a = (j / 48) * TAU, w = 1 + 0.02 * sin(a * 3 + hash(tick) * TAU) + 0.012 * sin(a * 7 + hash(tick + 9) * TAU); return [p[0] + cos(a) * R * w, p[1] + sin(a) * R * w, p[2]]; }), { width: () => 0.05 * (1 - t) * F + 0.006, alpha: () => 1 - t * t, color: i ? ink.deep : ink.main, seed: e.beat + i }); }
    if (age < 0.3) for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + hash(i + e.beat), l0 = 0.14 + age * 1.6, l1 = l0 + (0.2 + 0.45 * hash(i * 3 + e.beat)) * F * (1 - age / 0.3), z = (hash(i + 40) - 0.3) * 0.8; r.ribbon(Array.from({ length: 5 }, (_, j) => { const l = mix(l0, l1, j / 4); return [p[0] + cos(a) * l, p[1] + sin(a) * l, p[2] + z * l]; }), { width: (t) => 0.035 * sin(PI * clamp(0.1 + 0.85 * t)) * F, alpha: () => 1, color: i % 3 ? ink.main : ink.deep, seed: i }); }
    const way = WAYS[e.pig], n = Math.round(20 * more); if (age < 0.8) for (let i = 0; i < n; i++) { const s = i + e.beat * 17, a = hash(s) * TAU, u = hash(s + 1) * 2 - 1, c = Math.sqrt(1 - u * u), l = (1 + 2.4 * hash(s + 2)) * F * 1.3, end = 0.35 + 0.45 * hash(s + 3); if (age > end) continue; const v = [c * cos(a) * l, u * l + 0.6, c * sin(a) * l + 0.6]; r.drop(fly(p, v, age, way.g + 1.5), (0.02 + 0.05 * hash(s + 4)) * (1 - (0.5 * age) / end), i % 3 ? ink.main : ink.deep, 0.95, way.shapes[i % way.shapes.length] === SHAPE.dash ? SHAPE.wash : way.shapes[i % way.shapes.length], s % 50, s, age / end); }
  }
  /** What the staff's head leaves behind it when it goes fast: where it has been these last few hundredths. */
  function sweep(beat) {
    const n = 14, long = 0.16 / BEAT, pts = Array.from({ length: n }, (_, i) => at(beat - long * (1 - i / (n - 1)))), far = pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) : 0), 0); if (far < 0.35) return;
    const all = score().near(beat).filter((q) => q.kind !== 'mark'); if (!all.length) return; const e = all.reduce((a, q) => (Math.abs(q.beat - beat) < Math.abs(a.beat - beat) ? q : a)), ink = inks(e.pig), k = clamp((far - 0.35) / 0.5); r.ribbon(pts, { width: (t) => 0.13 * k * t * t, alpha: () => 0.95, color: ink.main, seed: e.beat }); r.ribbon(pts, { width: (t) => 0.04 * k * t, alpha: () => 1, color: ink.light, seed: 3, light: true });
  }
  /** Brushfuls in from the edges of the page, for the great one only. `right`, `up`, `back` are the camera's; `wide` how far the page's corner is at one meter off. */
  function rush(beat, { eye, right, up, back, wide }) {
    const e = score().near(beat, 2, 0).find((q) => q.great), age = e ? (beat - e.beat) * BEAT : -1; if (age < 0 || age > 0.55) return; const tick = floor(age * 14), D = 1.2, n = 46;
    for (let i = 0; i < n; i++) { const a = ((i + hash(i + tick * 50)) / n) * TAU, l = 0.36 * (0.5 + hash(i * 3 + tick)) * (1 - age / 0.6), ink = inks(PIGS[i % 6]), pts = [0, 1, 2, 3].map((j) => { const R = wide * D * (1.12 - (l * j) / 3); return [0, 1, 2].map((c) => eye[c] - back[c] * D + (right[c] * cos(a) + up[c] * sin(a)) * R); }); r.ribbon(pts, { width: (t) => 0.034 * wide * (1 - t) + 0.002, alpha: () => 1, color: i % 4 ? ink.main : ink.deep, seed: i }); }
  }
  return (beat, view, { more = 1, lines = true, plain = false, rings = true } = {}) => {
    if (!plain) sigil(beat); gather(beat, more); if (lines) sweep(beat);
    for (const e of score().near(beat, 7, 0)) { const age = (beat - e.beat) * BEAT; if (age < 0 || age > 3.2) continue; if (e.kind === 'throw' && age < (e.great ? 3.2 : 1.25)) broken(e, age, beat, more); if (e.kind !== 'mark' && lines) struck(e, age, beat, more, rings); }
    if (lines && view) rush(beat, view);
  };
}
