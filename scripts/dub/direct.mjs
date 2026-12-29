/** A line as the actor is given it, and the arithmetic on what comes back. Nothing here touches the network or the disk. */
import { CAST, DIRECTED, LOUD, MOODS, SAID } from './cast.mjs';

export const isLoud = (line) => LOUD.includes(line.mood);

const uncapped = (s) => s.toLowerCase().replace(/(^|[.!?…]\s+)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\bi\b/g, 'I');

/** *Like this* is leaning on a word, which one says by capitals: a word or two of it, that is. A whole sentence in italics is only a quotation. */
const leaned = (s) => s.replaceAll('**', '').replace(/\*([^*\s][^*]*)\*/g, (_, t) => (t.trim().split(/\s+/).length < 3 && /[\p{L}]{2}/u.test(t) ? t.toUpperCase() : t));

/** The words with how to say them in brackets; `starts` is where in that text each beat's first letter is. */
export function direct(line) {
  const c = CAST[line.as ?? line.who];
  if (!c) throw new Error(`Nobody has been cast as ${line.as ?? line.who} (${line.where}) (cast.mjs)`);
  const own = DIRECTED.find(([who, start]) => who === line.who && line.words.startsWith(start.replace('{B}', 'Bristle')));
  const how = own?.[2] ?? MOODS[line.mood] ?? c.how, turns = Object.entries(own?.[3] ?? {}), starts = [];
  let text = how ? `[${how}]` : '';
  for (const beat of line.beats) {
    let s = c.plain ? uncapped(beat) : beat;
    for (const [words, turn] of turns) s = s.replace(words, () => `[${turn}] ${words}`);
    s = leaned(s);
    for (const [word, spelled] of Object.entries(SAID)) s = s.replaceAll(word, () => spelled);
    if (text) text += ' ';
    // The first letter that is spoken: what is in brackets does not count.
    starts.push(text.length + Math.max(0, s.replace(/\[[^\]]*\]/g, (t) => ' '.repeat(t.length)).search(/[\p{L}\d]/u)));
    text += s;
  }
  return { text, starts, voice: c.voice, steady: c.steady ?? (isLoud(line) ? 0.35 : 0.5) };
}

const HOP = 0.01;
/** How loud it is, a hundredth of a second at a time, and below what nobody is talking. */
function shape(pcm, rate) {
  const n = Math.round(rate * HOP), loud = [];
  for (let i = 0; i + n <= pcm.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) s += pcm[j] ** 2; loud.push(Math.sqrt(s / n)); }
  return { n, loud, floor: loud.reduce((a, b) => Math.max(a, b), 1) * 0.03 };
}

/** Without the silence at both ends (a breath is left), and how many seconds went from the front. */
export function trim(pcm, rate) {
  const { n, loud, floor } = shape(pcm, rate), first = loud.findIndex((v) => v > floor);
  if (first < 0) return { pcm, cut: 0 };
  const last = loud.findLastIndex((v) => v > floor), from = Math.max(0, first * n - Math.round(rate * 0.06));
  return { pcm: pcm.slice(from, Math.min(pcm.length, (last + 1) * n + Math.round(rate * 0.18))), cut: from / rate };
}

/** What brings it to the same loudness as everybody else, going by the loud parts only; a shout is about 3 dB over (and more to the ear). */
export function gain(pcm, rate, loudly) {
  const { loud, floor } = shape(pcm, rate), on = loud.filter((v) => v > floor * 2);
  return on.length ? Math.min(8, (loudly ? 5200 : 3700) / Math.sqrt(on.reduce((a, v) => a + v * v, 0) / on.length)) : 1;
}

/** When each beat begins, a moment before its first letter does; always in order, and inside the clip. */
export function beatTimes(starts, letters, cut, long) {
  const at = [0];
  for (let i = 1; i < starts.length; i++) at.push(Math.min(long - 0.01 * (starts.length - i), Math.max(at[i - 1] + 0.01, (letters[starts[i]] ?? long) - cut - 0.04)));
  return at;
}
