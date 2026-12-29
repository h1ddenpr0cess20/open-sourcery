import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hall, has, make, TAKES } from '../src/audio/instruments.js';

const RATE = 22050, hz = (m) => 440 * 2 ** ((m - 69) / 12);
/** How strongly `d` rings at `f`, from a quarter of a second in. */
const at = (d, f) => { let a = 0, b = 0; const from = Math.floor(RATE * 0.2), n = Math.floor(RATE * 0.5); for (let i = 0; i < n; i++) { const p = (2 * Math.PI * f * i) / RATE; a += d[from + i] * Math.cos(p); b += d[from + i] * Math.sin(p); } return Math.hypot(a, b); };

test('every instrument makes a sound, no louder than it should be', () => {
  for (const inst of Object.keys(TAKES)) { const d = make(RATE, inst, 57, 0, 0.8); let top = 0; for (const x of d) { assert.ok(Number.isFinite(x), inst); top = Math.max(top, Math.abs(x)); } assert.ok(top > 0.9 && top < 1.001, `${inst}: ${top}`); assert.ok(Math.abs(d.at(-1)) < 0.01, `${inst} stops short`); }
  for (const d of hall(RATE)) assert.ok(d.every(Number.isFinite));
  assert.ok(!has('flute'));
});
test('and those that have a pitch are in tune', () => {
  for (const [inst, m] of [['pluck', 60], ['harp', 69], ['low', 45], ['bass', 45], ['choir', 62], ['bell', 72]]) { const d = make(RATE, inst, m, 0, 1), own = at(d, hz(m)); for (const off of [-1, 1]) assert.ok(own > 1.5 * at(d, hz(m + off)), `${inst} at ${m} is nearer ${m + off}`); }
});
