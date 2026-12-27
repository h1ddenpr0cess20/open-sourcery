import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT, PLAIN, TRIPPY, createScore } from '../dev/montage/spell.js';

const SEEDS = [1, 7, 21, 333, 90210], LONG = 64 * 4, all = (score) => { const seen = new Set(); for (let b = 0; b < LONG; b += 4) for (const e of score.near(b)) seen.add(e); return [...seen].filter((e) => e.beat < LONG); };

test('in the montage every blow lands on its beat, and not before or after', () => {
  for (const seed of SEEDS) {
    const score = createScore(seed);
    for (const e of all(score).filter((q) => q.kind !== 'mark')) {
      let best = -1, at = 0; for (let d = -0.2; d <= 0.2; d += 0.005) { const { blow } = score.gesture(e.beat + d / BEAT); if (blow > best + 1e-9) { best = blow; at = d; } }
      assert.ok(Math.abs(at) < 0.011, `${seed}: the ${e.kind} at beat ${e.beat} lands ${Math.round(at * 1000)} ms off`);
    }
  }
});
test('and a sigil is whole by the time it is thrown, and nothing happens in the quiet', () => {
  for (const seed of SEEDS) {
    const score = createScore(seed), events = all(score); assert.ok(events.length > 100);
    for (const e of events.filter((q) => q.kind === 'throw' && !q.great)) assert.ok(score.painted(e.beat - 0.01) > 0.999, `${seed}: beat ${e.beat}`);
    for (let b = 0; b < LONG; b += 4) { const s = score.sceneAt(b); if (s.name === 'after') assert.ok(!events.some((e) => e.beat >= s.from && e.beat < s.to)); }
  }
});
test('it has no end, no scene follows itself, and the same seed is the same film', () => {
  const list = (seed, by) => { const score = createScore(seed), out = []; for (let b = 0; b < 4000; b += by) { const s = score.sceneAt(b); if (out.at(-1)?.n !== s.n) out.push(s); score.prune(b); } return out; }, a = list(5, 4);
  assert.ok(a.length > 500 && a.at(-1).trip.n > 10); for (let i = 1; i < a.length; i++) { assert.notEqual(a[i].name, a[i - 1].name); assert.equal(a[i].from, a[i - 1].to); }
  for (const name of Object.keys({ ...PLAIN, ...TRIPPY })) assert.ok(a.some((s) => s.name === name), `${name} never comes up`);
  assert.deepEqual(a, list(5, 2)); assert.notDeepEqual(a.slice(0, 12).map((s) => s.name), list(6, 4).slice(0, 12).map((s) => s.name));
});
