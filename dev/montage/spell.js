/**
 * What happens, and when: the one list that the wizard, the paint, the cuts and the sound are all read from. Nothing here draws. All of it is
 * worked from the beat alone, so that the same beat always gives the same picture.
 *
 * The rite: through a bar he paints a sigil on the air, a quarter of it to a beat; on the next downbeat it is thrown, and breaks.
 */
import { SIGILS, even } from '../../src/battle/sigils.js';

export const BPM = 118, BEAT = 60 / BPM, BARS = 16, DURATION = BARS * 4 * BEAT, TAU = 2 * Math.PI;
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** The six, in the order they are thrown, each with its figure. */
export const RITES = [['cad', 'flame'], ['cer', 'wave'], ['gam', 'bolt'], ['vir', 'leaf'], ['pay', 'moon'], ['tit', 'star']];
/** The bars that go by fast (they are the ones cut up), the one where everything goes at once, and the one after it, where nothing does. */
export const FAST = [6, 13], GREAT = 14, QUIET = 15;
/** The rite of a bar: what is being painted in it, [pigment, sigil]. */
export const riteOf = (bar) => RITES[((bar % 6) + 6) % 6];
const LINES = Object.fromEntries(RITES.map(([, s]) => [s, even(SIGILS[s], 97)]));
export const lineOf = (sigil) => LINES[sigil];

/**
 * { beat, force, kind, pig, sigil }. 'throw': a sigil breaks; 'strike': the staff comes down between; 'mark': the brush gets to the end of a quarter.
 */
export const EVENTS = [];
for (let bar = 0; bar < QUIET; bar++) {
  const at = bar * 4, [pig, sigil] = riteOf(bar - 1), [next] = riteOf(bar);
  if (bar === GREAT) { EVENTS.push({ beat: at, force: 1.6, kind: 'throw', pig, sigil, great: true }); continue; }
  if (bar) EVENTS.push({ beat: at, force: 1, kind: 'throw', pig, sigil });
  if (FAST.includes(bar)) for (const [i, b] of [1, 2, 3].entries()) EVENTS.push({ beat: at + b, force: 0.7, kind: 'strike', pig: riteOf(bar + i + 1)[0] }); else if (bar > 1) EVENTS.push({ beat: at + 2, force: 0.6, kind: 'strike', pig: next });
  for (const b of [1, 2, 3]) EVENTS.push({ beat: at + b, force: 0.35, kind: 'mark', pig: next });
}
EVENTS.sort((a, b) => a.beat - b.beat);
const BLOWS = EVENTS.filter((e) => e.kind !== 'mark');
/** How much of the last `kind` is still felt, `tau` seconds being how fast it dies. */
export const feel = (beat, kind, tau) => EVENTS.reduce((v, e) => (e.kind === kind && e.beat <= beat + 1e-6 ? Math.max(v, e.force * Math.exp(((e.beat - beat) * BEAT) / tau)) : v), 0);
/** Where the cuts inside a bar may fall. */
export const accents = (bar) => (FAST.includes(bar) ? [1, 2, 3] : [2]);

/** How far the sigil of this bar has been painted, 0 to 1: it goes in quarters, each quick at first and there before the beat is out. */
export function painted(beat) {
  const bar = Math.floor(beat / 4 + 1e-9), b = beat - bar * 4, q = Math.min(3, Math.floor(b + 1e-9));
  return bar >= GREAT ? 0 : (q + 1 - (1 - clamp((b - q) / 0.92)) ** 2.4) / 4;
}

/**
 * What he is at: `lift` the staff going up before a blow (0 to 1), `blow` it coming down (1 on the event itself), `brush` where the free hand paints.
 * The wind-up starts before the event, so that the blow lands on it.
 */
export function gesture(beat) {
  let lift = 0, blow = 0;
  for (const e of BLOWS) {
    const d = (beat - e.beat) * BEAT, f = Math.min(1.25, e.force), long = e.great ? 0.95 : e.kind === 'throw' ? 0.6 : 0.4;
    if (d < -long || d > 2.5) continue;
    if (d < 0) { const up = smooth((d + long) / (long - 0.13)), down = clamp((d + 0.13) / 0.13) ** 2; lift = Math.max(lift, f * up * (1 - down)); blow = Math.max(blow, f * down); } else blow = Math.max(blow, f * Math.exp(-d / (e.great ? 0.6 : 0.2)) * (1 - (e.great ? 0 : 0.12) * Math.sin(d * 34) * Math.exp(-d / 0.12)));
  }
  const on = painted(beat), [, sigil] = riteOf(Math.floor(beat / 4 + 1e-9)), line = LINES[sigil], i = on * (line.length - 1), a = line[Math.floor(i)], b = line[Math.min(line.length - 1, Math.floor(i) + 1)], t = i % 1;
  return { lift: Math.min(1.2, lift), blow: Math.min(1.3, blow), brush: on > 0 ? [mix(a[0], b[0], t), mix(a[1], b[1], t)] : [0, 0] };
}

/** Puts him in it: the angles of his bones (`k`, over the engine's own standing), and which way the staff points. */
export function pose(k, beat) {
  const { lift: L, blow: B, brush: [x, y] } = gesture(beat), t = beat * BEAT, set = (n, a, b, c) => { const r = k.bone(n).rot; r[0] = a; r[1] = b; r[2] = c; }, breath = Math.sin(t * 1.9), free = 1 - clamp(B * 0.9);
  // (He hangs in the air, there being no floor, and drops to a blow.)
  k.move('hips', 0.02 * x, 0.05 * L - 0.13 * B + 0.012 * breath, 0.05 * B - 0.05 * L);
  k.turn('spine', -0.16 * L + 0.24 * B, 0.12 * x * free - 0.25 * L + 0.3 * B, 0); k.turn('chest', -0.14 * L + 0.16 * B + 0.015 * breath, 0.14 * x * free - 0.15 * L + 0.2 * B, 0.03 * x);
  k.turn('head', -0.22 * L + 0.02 * B - 0.1 * y * free, 0.28 * x * free + 0.2 * L - 0.35 * B, 0.05 * Math.sin(t * 1.1));
  k.turn('thighR', 0.3 * B, 0, -0.08 * B); k.turn('shinR', 0.25 * B, 0, 0); k.turn('thighL', -0.5 * B, 0, 0.08 * B); k.turn('shinL', 0.55 * B, 0, 0);
  set('armR', -0.42 - 0.75 * L - 0.95 * B, 0, -0.45 - 1.15 * L - 0.1 * B); set('foreR', -0.95 + 0.35 * L + 0.55 * B, -0.1, 0);
  set('armL', mix(-0.35, -1.15 - 0.5 * y, free) + 0.45 * L + 0.75 * B, 0, 0.5 + 0.42 * x * free + 0.65 * B + 0.75 * L); set('foreL', -0.55 - 0.25 * (1 - y) * free, 0.2 * free, 0); set('handL', -0.25 * free, 0, 0.2 * x * free);
}
export const staffAt = (beat) => { const { lift: L, blow: B } = gesture(beat); return [-0.05 - 0.12 * L + 0.2 * B, Math.max(0.35, 1 - 0.42 * B), 0.1 - 0.3 * L + 0.85 * B]; };
