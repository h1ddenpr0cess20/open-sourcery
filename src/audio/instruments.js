/** What the band plays on: the engine's instruments (madness-engine/audio/synth), set up as wood and gut and small bells. Numbers in, samples out; audio/player.js works them out beside the game. */
import { BREATH, bronze, finish, hz, kick, modes, blank, room, sing, snare, string } from 'madness-engine/audio/synth';

/** How far apart (in keys) the strings are worked out; those between are the nearest, tuned. */
export const STEP = 3;
/** How many of each there are, so that no two in a row are the same. */
export const TAKES = { pluck: 2, harp: 2, low: 2, bass: 2, choir: 1, bell: 1, drum: 3, snare: 4, tap: 4 };
const STRINGS = {
  pluck: { seconds: 2.2, ring: 3.2, dull: 0.42, pick: 0.2, ear: 0.22, hard: 0.35, stiff: 0.05, sharp: 4, scrape: 0.07 },
  harp: { seconds: 3, ring: 5, dull: 0.3, pick: 0.36, ear: 0.3, hard: 0.2, stiff: 0.03, sharp: 2, scrape: 0.02 },
  low: { seconds: 2.4, ring: 3.4, dull: 0.55, pick: 0.34, ear: 0.42, hard: 0.25, stiff: 0.06, sharp: 5, scrape: 0.05 },
  bass: { seconds: 2.6, ring: 4, dull: 0.62, pick: 0.42, ear: 0.48, hard: 0.2, stiff: 0.05, sharp: 4, scrape: 0.03 },
};
/** A small bell: a round one's hum and strike note, over a bar's thin overtones. */
const BELL = [[1, 1, 1.15], [2.004, 0.2, 0.8], [2.756, 0.24, 0.36], [5.404, 0.08, 0.13], [8.933, 0.03, 0.05]];
/** Is this one of ours? (The winds and bows are still made note by note, in audio.js.) */
export const has = (inst) => inst in TAKES;

/** `inst` at key `m`, take number `take`; `long` seconds, for those who sing. One channel. */
export function make(rate, inst, m, take = 0, long = 1) {
  const seed = 1 + take * 7 + m * 0.13;
  if (STRINGS[inst]) { const { seconds, ...how } = STRINGS[inst]; return string(rate, hz(m), seconds, { ...how, seed }); }
  if (inst === 'bell') return finish(modes(blank(rate, 3.6), rate, BELL.filter(([k]) => hz(m) * k < rate * 0.42).map(([k, a, tau], i) => [hz(m) * k, a, tau * Math.min(1.6, (620 / hz(m)) ** 0.35), i]), 0, 1), 1, rate * 0.3);
  if (inst === 'choir') { // Three of them, none quite with the others.
    const all = [0, 1, 2].map((i) => sing(rate, [{ at: 0, long, note: m, sound: i === 1 ? 'oh' : 'ah', word: '', k: 0.5 }], { seed: seed + i * 13, power: 0.3, cents: [-7, 1, 8][i], late: 0.05 })), from = Math.floor((BREATH - 0.06) * rate);
    return finish(Float32Array.from({ length: all[0].length - from }, (_, i) => all.reduce((s, d) => s + d[i + from], 0) * Math.min(1, i / (rate * 0.14))), 1, rate * 0.25);
  }
  if (inst === 'drum') return kick(rate, { seed, hard: 0.35 });
  if (inst === 'snare') return snare(rate, { seed, hard: 0.55 });
  return bronze(rate, { seconds: 0.16, low: 4600, high: 13500, count: 70, tau: 0.03, wash: 0.5, rise: 0.001, seed });
}
/** The room it is all in, both sides of it: stone and timber, and not too large. */
export const hall = (rate) => [0, 1].map((side) => room(rate, { die: [1.9, 2.1, 1.1], wait: 0.018, walls: 10, near: 0.3, size: 0.03, seed: 5, side }));
/** The bodies the strings are heard through: [Hz, dB]. */
export const WOOD = {
  bass: [[20, -20], [40, 0], [90, 2], [200, 0], [500, -4], [1000, -9], [2500, -20], [6000, -40], [20000, -60]],
  lute: [[20, -34], [80, -10], [110, 1], [190, 3], [320, 0], [800, -1], [2200, 1], [4200, -3], [7000, -10], [12000, -24], [20000, -44]],
  fiddle: [[20, -42], [180, -12], [280, 1], [460, 2], [700, -4], [1100, -1], [2600, 2], [4200, -4], [7000, -16], [12000, -30], [20000, -50]],
  cello: [[20, -36], [60, -10], [100, 1], [180, 1], [400, -2], [900, -5], [2000, 0], [3500, -7], [7000, -20], [12000, -34], [20000, -50]],
};
