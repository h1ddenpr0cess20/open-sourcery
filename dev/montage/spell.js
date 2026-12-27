/**
 * What happens, and when: the one list that the wizard, the paint, the cuts, the colors and the sound are all read from. Nothing here draws.
 *
 * It has no end. A trip starts small, on bare paper, gets stranger, goes off all at once, and is quiet; then another is made up, with other
 * sigils, other views, other colors and another tune. All of it comes from a seed, so the same seed is the same film.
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

/** The scenes that may come up (montage.js and main.js have them), and how many bars each is. */
export const PLAIN = { face: 1, giant: 1, six: 1, through: 1, staff: 1, three: 1, cutup: 1, roam: 1, pan: 1, close: 1, orbit: 2 };
export const TRIPPY = { fall: 2, halves: 1, spokes: 1, rings: 2, tiles: 2, stairs: 2, roam: 2, prints: 1, orbit: 2 };
const LOUD = ['cutup', 'face', 'giant', 'spokes', 'halves', 'prints', 'six'];
/** Those so near that quick work would only flicker. */
const NEAR = ['face', 'giant', 'staff', 'close', 'three'];
/** What the paint behind him does (trip.js draws them): 0 is bare paper. */
export const GROUNDS = { paper: 0, marble: 1, spiral: 2, tunnel: 3, oil: 4, petals: 5, hills: 6, weave: 7 };
/** Posters' colors, five at a time. */
export const INKS = [
  ['#ff2e88', '#ff8a00', '#ffd500', '#00a896', '#3b1fa8'], ['#10239e', '#00b4f0', '#f7efd6', '#ff3d7f', '#ffb000'], ['#5a0f8a', '#ff4fc8', '#19d8a8', '#fff04a', '#ff5a1f'], ['#0c5a46', '#8edc00', '#ffe600', '#ff3f3f', '#ff9edb'],
  ['#1d1140', '#7b2cff', '#ff2fa8', '#ff9f1c', '#3de4f5'], ['#e3170a', '#ffb627', '#f7efd6', '#1b6ca8', '#0a2342'], ['#00695c', '#f7efd6', '#f4511e', '#8e24aa', '#fdd835'], ['#c2185b', '#4527a0', '#00acc1', '#c0ca33', '#f7efd6'],
];
const TUNES = ['coven', 'covenfight', 'battle', 'boss', 'festival', 'dust', 'march'];

export function createScore(seed = 1) {
  const roll = dice(seed), pick = (l) => l[Math.floor(roll() * l.length) % l.length], shuffle = (l) => l.map((v) => [roll(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v), side = () => (roll() < 0.5 ? 1 : -1), between = (a, b) => a + (b - a) * roll();
  const scenes = [], rites = [], events = []; let trips = 0, bags = {};
  /** One of `list`: each once before any comes round again, and never twice running. */
  const deal = (name, list) => { const b = (bags[name] ??= { left: [], was: null }); if (!b.left.length) { b.left = shuffle(list); if (b.left.length > 1 && b.left[0] === b.was) b.left.push(b.left.shift()); } return (b.was = b.left.shift()); };
  const end = () => scenes.at(-1)?.to ?? 0;

  /** A bar of work: what is painted in it, and where the blows fall. */
  function work(bar, kind) {
    const at = bar * 4; if (kind === 'none') return;
    const each = kind === 'double' ? [[0, 2], [2, 4]] : [[0, 4]];
    for (const [a, b] of each) { const rite = { from: at + a, to: at + b, pig: deal('pig', PIGS), sigil: deal('sigil', Object.keys(SIGILS)) }; rites.push(rite); for (const q of [1, 2, 3]) events.push({ beat: rite.from + ((b - a) * q) / 4, force: 0.35, kind: 'mark', pig: rite.pig }); events.push({ beat: rite.to, force: kind === 'double' ? 0.85 : 1, kind: 'throw', pig: rite.pig, sigil: rite.sigil }); }
    const blows = { slow: [2], fast: [1, 2, 3], gallop: [1.5, 3], push: [2, 3], late: [2.5], double: [1, 3], still: [] }[kind]; for (const b of blows) events.push({ beat: at + b, force: blows.length > 1 ? 0.7 : 0.6, kind: 'strike', pig: pick(PIGS) });
  }
  /** What is done to the picture through a scene; `far` (0 to 1) is how far gone it all is. */
  function strange(far, bars) {
    if (far <= 0) return { ground: 0, inks: 0, fold: 0, trail: 0, grow: 0, turn: 0, drift: [0, 0], warp: 0, spin: 0, whole: false };
    const fold = roll() < 0.12 + 0.3 * far ? pick([3, 4, 5, 6, 8, 10, 12]) : 0;
    return { ground: GROUNDS[deal('ground', Object.keys(GROUNDS).filter((g) => g !== 'paper'))], inks: deal('inks', INKS.map((_, i) => i)), fold, whole: fold > 0 && roll() < 0.45, spin: side() * between(0.05, 0.35), trail: roll() < 0.25 + 0.65 * far ? between(0.6, 1) : 0, grow: between(0.006, 0.034), turn: side() * between(0, 0.045) * (roll() < 0.6 ? 1 : 0), drift: [between(-0.012, 0.012), between(-0.004, 0.014)], warp: between(0.2, 1) * far, arms: pick([1, 2, 3, 5]), knot: between(0, 50), bars };
  }
  function add(name, bars, far, trip, kinds, more = {}) {
    const from = end(), s = { n: scenes.at(-1) ? scenes.at(-1).n + 1 : 0, name, from, to: from + bars * 4, bars, side: side(), seed: 1 + Math.floor(roll() * 9999), far, trip, robe: far > 0.5 && roll() < 0.35 ? Math.floor(roll() * 5) : null, ...strange(far, bars), ...more };
    scenes.push(s); for (let i = 0; i < bars; i++) work(from / 4 + i, typeof kinds === 'string' ? kinds : pick(kinds)); return s;
  }
  function made() {
    const trip = { n: trips, from: end(), tune: deal('tune', TUNES), key: pick([0, 0, -2, 2, 3, -4, 5]), mute: Math.floor(roll() * 99), drums: pick(['X..x..X.', 'X...X.x.', 'X.xX..x.', 'X..X..X.', 'X.x.X.xx']) };
    // Small, on a great deal of paper.
    if (!trips) add('first', 2, 0, trip, 'slow'); else add('first', 1, 0, trip, 'slow');
    for (const [least, most, far] of [[2, 3, 0.35], [4, 7, 0.7], [6, 9, 1]]) {
      let left = Math.round(between(least, most)), k = 0;
      while (left > 0) {
        const all = { ...PLAIN, ...(far > 0.5 && TRIPPY) }, names = Object.keys(all).filter((n) => all[n] <= left && n !== scenes.at(-1).name && !scenes.slice(-5).some((s) => s.name === n && n !== 'roam')), loud = names.filter((n) => LOUD.includes(n) === (k % 2 === 0)), name = pick(loud.length ? loud : names.length ? names : ['roam']);
        // (Now and then a scene with nothing behind him: what is strange is strange beside something plain.)
        const s = add(name, all[name], roll() < 0.06 ? 0 : far, trip, name === 'cutup' ? 'fast' : name === 'six' || name === 'prints' ? ['push', 'double'] : NEAR.includes(name) ? ['slow', 'late'] : ['slow', 'gallop', 'push', 'late', 'double', far > 0.8 ? 'fast' : 'slow']); left -= s.bars; k++;
      }
    }
    // Everything there is; and then nothing.
    const at = end(), six = shuffle(Object.keys(SIGILS)).slice(0, 6).map((s, i) => [PIGS[i], s]), i = events.findIndex((e) => e.beat === at && e.kind === 'throw'); if (i >= 0) events.splice(i, 1);
    events.push({ beat: at, force: 1.6, kind: 'throw', pig: six[0][0], sigil: six[0][1], great: true, six }); add('great', 2, 1, trip, 'none', { fold: pick([0, 6, 8, 12]), whole: false, trail: 1, grow: 0.03, warp: 1, robe: null });
    add('after', 1, 0, trip, 'none'); trip.to = end(); trips++; events.sort((a, b) => a.beat - b.beat);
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
    seed, near, sceneAt, riteAt, feel, painted, gesture, pose, staffAt, tripAt: (beat) => sceneAt(beat).trip,
    /** Where the cuts inside a bar fall: on its blows. */
    accents: (bar) => { const own = near(bar * 4 + 3.99, 3.9, 0).filter((e) => e.kind === 'strike').map((e) => e.beat - bar * 4); return own.length ? own : [2]; },
    /** The scenes up to the end of the first trip. */
    get first() { reach(0); return scenes.filter((s) => s.trip.n === 0); },
    /** Forgets what was over long before `beat`. */
    prune(beat) { while (scenes[1]?.to < beat - 32) scenes.shift(); while (events[0]?.beat < beat - 32) events.shift(); while (rites[0]?.to < beat - 32) rites.shift(); },
  };
}
