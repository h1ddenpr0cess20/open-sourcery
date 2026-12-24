import test from 'node:test';
import assert from 'node:assert/strict';
import { SCALES, SONGS } from '../src/audio/songs.js';
import { pitch, read } from '../src/audio/audio.js';

test('every tune fills whole bars, and can be heard', () => {
  for (const [id, S] of Object.entries(SONGS)) {
    assert.ok(SCALES[S.scale], id); assert.ok(S.chords.length && S.parts.length, id);
    for (const p of S.parts) { if (!p.tune) continue; const { notes, long } = read(p.tune); assert.ok(Math.abs(long / S.beat - Math.round(long / S.beat)) < 1e-6, `${id}: ${long} beats in bars of ${S.beat}`); for (const [, n] of notes) if (n.deg !== undefined) { const m = pitch(S.key + (p.oct ?? 0) * 12, S.scale, n.deg, n.sharp); assert.ok(m > 26 && m < 112, `${id}: ${m}`); } }
  }
});
