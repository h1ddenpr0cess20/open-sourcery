import test from 'node:test';
import assert from 'node:assert/strict';
import { claim, crosses, plan } from '../src/world/houses.js';
import { BUILDINGS } from '../src/world/buildings.js';

const houses = Object.entries(BUILDINGS).filter(([, b]) => b.blocks), walls = houses.flatMap(([n, b]) => b.blocks.flatMap((k, i) => plan(k).map((w) => ({ ...w, name: `${n}, block ${i + 1}, ${w.name}` }))));
const box = (o) => [o.x - claim(o), o.x + claim(o), o.y, o.y + o.h];

test('there are houses, with windows and timber', () => { assert.ok(houses.length > 60, `${houses.length}`); assert.ok(walls.some((w) => w.beams.length > 6)); assert.ok(walls.reduce((a, w) => a + w.opens.length, 0) > 500); });
test('no beam crosses a window or a door', () => { for (const w of walls) for (const o of w.opens) for (const b of w.beams) if (o.type !== 'k') assert.ok(!crosses(o, b) || b[1] === b[3] && (b[1] <= o.y || b[1] >= o.y + o.h), `${w.name}: a beam ${b.map((v) => v.toFixed(2))} over ${o.type} at ${o.x.toFixed(2)}, ${o.y.toFixed(2)}`); });
test('no window runs into another, or off its wall', () => {
  for (const w of walls) for (const [i, o] of w.opens.entries()) {
    if (o.type !== 'k') assert.ok(Math.abs(o.x) + o.w / 2 < w.W / 2, `${w.name}: ${o.type} off the end`); const a = box(o);
    for (const q of w.opens.slice(i + 1)) { const b = box(q); assert.ok(a[1] <= b[0] + 0.03 || b[1] <= a[0] + 0.03 || a[3] <= b[2] + 0.03 || b[3] <= a[2] + 0.03, `${w.name}: ${o.type} at ${o.x.toFixed(2)} and ${q.type} at ${q.x.toFixed(2)}`); }
  }
});
