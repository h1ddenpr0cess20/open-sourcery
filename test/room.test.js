import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/world/world.js';
import { REGIONS } from '../src/world/land.js';
import { wrong } from '../scripts/places.mjs';
import { spots } from '../scripts/spots.mjs';

const world = await World.make({ setLand() {}, repaint() {} }, {});
for (const R of REGIONS) test(`in ${R.id} nothing goes through anything else, hangs in the air or stands before a door`, () => { const { looked, out } = wrong(world, R); assert.ok(looked > 5); assert.deepEqual(out.filter((o) => o.by > 0.15), []); });
test('there is room for every fight', async () => { const { n, out } = await spots(16, world); assert.ok(n > 150); assert.deepEqual(out, []); });
