/**
 * What happens, and when: the one list that the wizard, the paint, the cuts, the colors and the sound are all read from. Nothing here draws.
 *
 * It has no end. A lap starts small, goes through every scene there is, throws everything at once, and is quiet; then another is made up, in
 * another order, with other sigils, blows and sides. All of it comes from a seed, so the same seed is the same film.
 *
 * The rite: he paints a sigil on the air, a quarter of it at a time; when it is whole it is thrown, on the beat, and breaks.
 */
import { SIGILS, even } from '../../src/battle/sigils.js';

export const BPM = 118, BEAT = 60 / BPM, TAU = 2 * Math.PI;
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/** Numbers from 0 to 1, one after another, always the same for the same seed. */
const dice = (seed) => { let a = (seed * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export const PIGS = ['cad', 'cer', 'gam', 'vir', 'pay', 'tit'];
const LINES = Object.fromEntries(Object.keys(SIGILS).map((s) => [s, even(SIGILS[s], 97)]));
export const lineOf = (sigil) => LINES[sigil];

/** The scenes that may come up (main.js and montage.js have them), and how many bars each is. A lap has every one of them, in another order. */
export const SCENES = { face: 1, giant: 1, six: 1, through: 1, cutup: 1, fall: 2, staff: 1, three: 1, halves: 1, spokes: 1, pan: 1, close: 1 };
/** Those that fill the page. Loud and not go by turns, as far as they can. */
const LOUD = ['face', 'giant', 'cutup', 'staff', 'close', 'halves'];

export function createScore(seed = 1) {
  const roll = dice(seed), pick = (l) => l[Math.floor(roll() * l.length) % l.length], shuffle = (l) => l.map((v) => [roll(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v), side = () => (roll() < 0.5 ? 1 : -1);
  const scenes = [], rites = [], events = []; let laps = 0; const bags = {};
  /** One of `list`: each once before any comes round again, and never twice running. */
  const deal = (name, list) => { const b = (bags[name] ??= { left: [], was: null }); if (!b.left.length) { b.left = shuffle(list); if (b.left.length > 1 && b.left[0] === b.was) b.left.push(b.left.shift()); } return (b.was = b.left.shift()); };
  const end = () => scenes.at(-1)?.to ?? 0;

  /** A bar of work: what is painted in it, and where the blows fall. */
  function work(bar, kind) {
    const at = bar * 4; if (kind === 'none') return;
    const rite = { from: at, to: at + 4, pig: deal('pig', PIGS), sigil: deal('sigil', Object.keys(SIGILS)) }; rites.push(rite); for (const q of [1, 2, 3]) events.push({ beat: at + q, force: 0.35, kind: 'mark', pig: rite.pig }); events.push({ beat: rite.to, force: 1, kind: 'throw', pig: rite.pig, sigil: rite.sigil });
    const blows = { slow: [2], fast: [1, 2, 3], gallop: [1.5, 3], push: [2, 3], late: [2.5] }[kind]; for (const b of blows) events.push({ beat: at + b, force: blows.length > 1 ? 0.7 : 0.6, kind: 'strike', pig: pick(PIGS) });
  }
  function add(name, bars, lap, kinds) {
    const from = end(); scenes.push({ n: scenes.length ? scenes.at(-1).n + 1 : 0, name, from, to: from + bars * 4, bars, side: side(), seed: 1 + Math.floor(roll() * 9999), lap });
    for (let i = 0; i < bars; i++) work(from / 4 + i, typeof kinds === 'string' ? kinds : pick(kinds));
  }
  function made() {
    const lap = { n: laps, from: end(), key: laps ? pick([0, 0, -2, 3, -4, 2]) : 0, mute: Math.floor(roll() * 99) }, left = shuffle([...Object.keys(SCENES), 'cutup']);
    // Small, on a great deal of paper.
    add('first', 2, lap, 'slow');
    for (let k = 0; left.length; k++) {
      const was = scenes.at(-1).name, fits = left.filter((n) => n !== was), of = fits.filter((n) => LOUD.includes(n) === (k % 2 === 0)), name = (of.length ? of : fits)[0]; if (!name) break; left.splice(left.indexOf(name), 1);
      add(name, SCENES[name], lap, name === 'cutup' ? 'fast' : ['slow', 'slow', 'push', 'late', 'gallop']);
    }
    // Everything there is; and then nothing.
    const at = end(), six = shuffle(Object.keys(SIGILS)).slice(0, 6).map((s, i) => [PIGS[i], s]), i = events.findIndex((e) => e.beat === at && e.kind === 'throw'); if (i >= 0) events.splice(i, 1);
    events.push({ beat: at, force: 1.6, kind: 'throw', pig: six[0][0], sigil: six[0][1], great: true, six }); add('great', 1, lap, 'none'); add('after', 1, lap, 'none'); laps++; events.sort((a, b) => a.beat - b.beat);
  }
  const reach = (beat) => { while (end() <= beat) made(); };
  const near = (beat, back = 7, ahead = 3) => { reach(beat + ahead); let i = events.length; while (i > 0 && events[i - 1].beat > beat + ahead) i--; const out = []; while (i-- > 0 && events[i].beat > beat - back) out.unshift(events[i]); return out; };
  const sceneAt = (beat) => { reach(beat + 8); let i = scenes.length - 1; while (i > 0 && scenes[i].from > beat + 1e-6) i--; return scenes[i]; };
  const riteAt = (beat) => { reach(beat + 8); let i = rites.length - 1; while (i >= 0 && rites[i].from > beat + 1e-6) i--; const r = rites[i]; return r && beat < r.to - 1e-6 ? r : null; };
  /** How much of the last `kind` is still felt, `tau` seconds being how fast it dies. */
  const feel = (beat, kind, tau) => near(beat, 6, 0).reduce((v, e) => (e.kind === kind && e.beat <= beat + 1e-6 ? Math.max(v, e.force * Math.exp(((e.beat - beat) * BEAT) / tau)) : v), 0);
  /** How far this rite's sigil has been painted, 0 to 1: it goes in quarters, each quick at first and there before its time is out. */
  function painted(beat) { const r = riteAt(beat); if (!r) return 0; const b = ((beat - r.from) / (r.to - r.from)) * 4, q = Math.min(3, Math.floor(b + 1e-9)); return (q + 1 - (1 - clamp((b - q) / 0.92)) ** 2.4) / 4; }

  /**
   * What he is at: `lift` the staff going up before a blow (0 to 1), `blow` it coming down (1 on the event itself), `brush` where the free hand paints.
   * The wind-up starts before the event, so that the blow lands on it.
   */
  function gesture(beat) {
    let lift = 0, blow = 0;
    for (const e of near(beat)) {
      if (e.kind === 'mark') continue; const d = (beat - e.beat) * BEAT, f = Math.min(1.25, e.force), long = e.great ? 0.95 : e.kind === 'throw' ? 0.6 : 0.4; if (d < -long || d > 2.5) continue;
      if (d < 0) { const up = smooth((d + long) / (long - 0.13)), down = clamp((d + 0.13) / 0.13) ** 2; lift = Math.max(lift, f * up * (1 - down)); blow = Math.max(blow, f * down); } else blow = Math.max(blow, f * Math.exp(-d / (e.great ? 0.6 : 0.2)) * (1 - (e.great ? 0 : 0.12) * Math.sin(d * 34) * Math.exp(-d / 0.12)));
    }
    const on = painted(beat), line = LINES[riteAt(beat)?.sigil ?? 'ring'], i = on * (line.length - 1), a = line[Math.floor(i)], b = line[Math.min(line.length - 1, Math.floor(i) + 1)], t = i % 1;
    return { lift: Math.min(1.2, lift), blow: Math.min(1.3, blow), brush: on > 0 ? [mix(a[0], b[0], t), mix(a[1], b[1], t)] : [0, 0] };
  }
  /** Puts him in it: the angles of his bones (`k`, over the engine's own standing). */
  function pose(k, beat) {
    const { lift: L, blow: B, brush: [x, y] } = gesture(beat), t = beat * BEAT, set = (n, a, b, c) => { const r = k.bone(n).rot; r[0] = a; r[1] = b; r[2] = c; }, breath = Math.sin(t * 1.9), free = 1 - clamp(B * 0.9);
    // (He hangs in the air, there being no floor, and drops to a blow.)
    k.move('hips', 0.02 * x, 0.05 * L - 0.13 * B + 0.012 * breath, 0.05 * B - 0.05 * L);
    k.turn('spine', -0.16 * L + 0.24 * B, 0.12 * x * free - 0.25 * L + 0.3 * B, 0); k.turn('chest', -0.14 * L + 0.16 * B + 0.015 * breath, 0.14 * x * free - 0.15 * L + 0.2 * B, 0.03 * x);
    k.turn('head', -0.22 * L + 0.02 * B - 0.1 * y * free, 0.28 * x * free + 0.2 * L - 0.35 * B, 0.05 * Math.sin(t * 1.1));
    k.turn('thighR', 0.3 * B, 0, -0.08 * B); k.turn('shinR', 0.25 * B, 0, 0); k.turn('thighL', -0.5 * B, 0, 0.08 * B); k.turn('shinL', 0.55 * B, 0, 0);
    set('armR', -0.42 - 0.75 * L - 0.95 * B, 0, -0.45 - 1.15 * L - 0.1 * B); set('foreR', -0.95 + 0.35 * L + 0.55 * B, -0.1, 0);
    // (The free hand goes well out to the side as the staff goes up, clear of his face.)
    set('armL', mix(-0.35, -0.95 - 0.4 * y, free) + 0.65 * L + 0.75 * B, 0, 0.62 + 0.38 * x * free + 0.65 * B + 0.85 * L); set('foreL', -0.5 - 0.25 * (1 - y) * free * (1 - 0.7 * L), 0.2 * free, 0); set('handL', -0.25 * free, 0, 0.2 * x * free);
  }
  /** Which way the staff points. */
  const staffAt = (beat) => { const { lift: L, blow: B } = gesture(beat); return [-0.05 - 0.12 * L + 0.2 * B, Math.max(0.35, 1 - 0.42 * B), 0.1 - 0.3 * L + 0.85 * B]; };
  return {
    seed, near, sceneAt, riteAt, feel, painted, gesture, pose, staffAt,
    /** Where the cuts inside a bar fall: on its blows. */
    accents: (bar) => { const own = near(bar * 4 + 3.99, 3.9, 0).filter((e) => e.kind === 'strike').map((e) => e.beat - bar * 4); return own.length ? own : [2]; },
    /** The first lap. */
    get first() { reach(0); return scenes.filter((s) => s.lap.n === 0); },
    /** Forgets what was over long before `beat`. */
    prune(beat) { while (scenes[1]?.to < beat - 32) scenes.shift(); while (events[0]?.beat < beat - 32) events.shift(); while (rites[0]?.to < beat - 32) rites.shift(); },
  };
}
