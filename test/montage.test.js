import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT, EVENTS, GREAT, QUIET, gesture, painted } from '../dev/montage/spell.js';

test('in the montage every blow lands on its beat, and not before or after', () => {
  for (const e of EVENTS.filter((q) => q.kind !== 'mark')) {
    let best = -1, at = 0; for (let d = -0.2; d <= 0.2; d += 0.005) { const { blow } = gesture(e.beat + d / BEAT); if (blow > best + 1e-9) { best = blow; at = d; } }
    assert.ok(Math.abs(at) < 0.011, `the ${e.kind} at beat ${e.beat} lands ${Math.round(at * 1000)} ms off`);
  }
});
test('and a sigil is whole by the time it is thrown', () => {
  for (const e of EVENTS.filter((q) => q.kind === 'throw')) assert.ok(painted(e.beat - 0.02) > 0.999, `beat ${e.beat}`);
  assert.equal(painted(GREAT * 4 + 1), 0); assert.ok(!EVENTS.some((e) => e.beat >= QUIET * 4), 'something happens in the quiet');
});
