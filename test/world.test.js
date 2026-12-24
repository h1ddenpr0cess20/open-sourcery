import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/world/world.js';
import { region, REGIONS } from '../src/world/land.js';
import { room, spot, treasure, PAGES } from '../src/field/places.js';
import { ONE } from '../src/story/one.js';
import { TWO } from '../src/story/two.js';
import { THREE } from '../src/story/three.js';
import { ERRANDS } from '../src/story/errands.js';

const world = await World.make({ setLand() {}, repaint() {} }, {});
const BEATS = [...ONE, ...TWO, ...THREE].flatMap((c) => c.beats), ASKED = ERRANDS.flatMap((e) => e.beats);
/** Everywhere one can walk to from Readme, on a net of 2 m. */
const reach = (() => { const S = 2, N = 800, seen = new Uint8Array(N * N), at = (x, z) => Math.round(z / S + N / 2) * N + Math.round(x / S + N / 2), stack = [[-416, 388]]; seen[at(-416, 388)] = 1; while (stack.length) { const [x, z] = stack.pop(); for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const X = x + a, Z = z + b; if (Math.abs(X) > 780 || Math.abs(Z) > 780 || seen[at(X, Z)]) continue; let p = [x, 0, z]; for (let i = 1; i <= 4; i++) { const q = world.walk(p, x + (a * i) / 4, z + (b * i) / 4); p = [q[0], 0, q[1]]; } if (Math.hypot(p[0] - X, p[2] - Z) > 0.7) continue; seen[at(X, Z)] = 1; stack.push([X, Z]); } } return (x, z, r) => { for (let i = -r; i <= r; i += 1) for (let j = -r; j <= r; j += 1) if (Math.hypot(i, j) < r && seen[at(x + i, z + j)]) return true; return false; }; })();

test('every step of the story can be walked to', () => { for (const b of BEATS) { const [x, z] = spot(b.at); if (b.r < 900) assert.ok(reach(x, z, b.who ? 5 : b.r - 0.5), `${b.id} cannot be reached`); const [X, Z] = room(world, x, z, 0.5); assert.ok(Math.hypot(X - x, Z - z) < Math.min(b.r, 8), `${b.id}: the nearest place to stand is ${Math.hypot(X - x, Z - z).toFixed(1)} m off`); } });
test('and every errand', () => { for (const b of ASKED) { const [x, z] = spot(b.at); assert.ok(reach(x, z, b.who ? 5 : b.r - 0.5), `${b.id} cannot be reached`); } });
test('there are forty pages, and chests, where one can get at them', () => { const { chests, pages } = treasure(world); assert.equal(pages.length, 40); assert.equal(PAGES.length, 40); assert.ok(chests.length > 80); for (const p of [...pages, ...chests]) assert.ok(reach(p.at[0], p.at[1], 2.5), `${p.id} cannot be reached`); });
test('every town has its Mirror, and doors one can get to', () => { for (const R of REGIONS) { const T = world.places[R.id]; assert.ok(T?.mirror, R.id); assert.ok(reach(T.mirror[0], T.mirror[1], 2.6), `the Mirror of ${R.id}`); for (const [k, s] of Object.entries(T.shops)) assert.ok(reach(s.door[0], s.door[1], 2.6), `${k} in ${R.id}`); } });
void region;
