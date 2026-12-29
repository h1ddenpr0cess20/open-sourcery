/** node --test: everything said has a clip and an entry, and nothing in the casting points at a line that has gone. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { CAST, DIRECTED, MOODS } from '../scripts/dub/cast.mjs';
import { beatTimes, direct, gain, trim } from '../scripts/dub/direct.mjs';
import { everyLine } from '../scripts/dub/lines.mjs';

const OUT = new URL('../public/voices/', import.meta.url), lines = everyLine();

test('everything said has been made', () => {
  const book = JSON.parse(readFileSync(new URL('book.json', OUT)));
  assert.equal(new Set(lines.map((l) => l.key)).size, lines.length);
  for (const l of lines) {
    const b = book[l.key]; assert.ok(b && existsSync(new URL(`${l.key}.mp3`, OUT)), `${l.who}: ${l.words}`);
    assert.equal(b.at.length, l.beats.length, l.words); assert.ok(b.at.every((t, i) => t >= (b.at[i - 1] ?? 0)) && b.at.at(-1) < b.end, l.words);
  }
  assert.equal(readdirSync(OUT).filter((f) => f.endsWith('.mp3')).length, lines.length, 'and nothing that nobody says');
});
test('everybody is cast, in a voice of their own, and what is directed is there', () => {
  const voices = Object.values(CAST).map((c) => c.voice); assert.equal(new Set(voices).size, voices.length);
  for (const l of lines) { assert.ok(CAST[l.as ?? l.who]?.voice, `${l.as ?? l.who}: ${l.words}`); assert.ok(!l.mood || MOODS[l.mood], `mood ${l.mood}`); }
  for (const [who, start, , turns] of DIRECTED) {
    const l = lines.find((x) => x.who === who && x.words.startsWith(start.replace('{B}', 'Bristle'))); assert.ok(l, `${who}: ${start}`);
    for (const w of Object.keys(turns ?? {})) assert.ok(l.beats.some((b) => b.includes(w)), w);
  }
});
test('it is known where each beat begins', () => {
  for (const l of lines) { const d = direct(l); assert.equal(d.starts.length, l.beats.length); assert.ok(d.starts.every((s, i) => s > (d.starts[i - 1] ?? -1) && /[\p{L}\d]/u.test(d.text[s])), d.text); }
});
test('the ends are trimmed, and everybody is as loud as each other', () => {
  const rate = 24000, tone = (a) => Int16Array.from({ length: rate * 3 }, (_, i) => (i > rate / 2 && i < rate * 2 ? a * Math.sin(i / 9) : 0)), { pcm, cut } = trim(tone(9000), rate);
  assert.ok(Math.abs(pcm.length / rate - 1.74) < 0.03 && Math.abs(cut - 0.44) < 0.02);
  assert.ok(Math.abs(gain(tone(9000), rate) * 3 - gain(tone(3000), rate)) < 0.05);
  const many = beatTimes([0, 1, 2], [0, 5, 5], 0, 1); assert.ok(many[0] < many[1] && many[1] < many[2] && many[2] < 1);
});
