import test from 'node:test';
import assert from 'node:assert/strict';
import { clips, does, people } from '../scripts/clip.mjs';
import { treads } from '../scripts/feet.mjs';
import { pieceForm } from '../src/figures/clothes.js';
import { ALL_BONES } from '../src/figures/figure.js';

const names = ALL_BONES.map(([n]) => n), all = people(), party = ['bristle twig', 'bristle commons', 'patch novice', 'patch morningstar', 'kernel sword', 'kernel greatsword'].map((n) => all.find(([q]) => q === n) ?? assert.fail(`nobody is called ${n}`)).concat([all.find(([q]) => q.startsWith('nix'))]);

test('nothing anybody in the party holds or wears goes through them, whatever they do', () => { for (const [name, make, pieces] of party) assert.deepEqual(clips(make(), pieces, does(name)).slice(0, 3), [], name); });
test('and the rest keep clear of themselves as they stand, walk, run, talk and fall', () => {
  let bad = 0, n = 0; for (const [i, [name, make, pieces]] of all.entries()) { if (i % 4) continue; const poses = does(name).filter(([c], k) => ['idle', 'walk', 'run', 'ko'].includes(c) && k % 2 === 0); n += poses.length; bad += new Set(clips(make(), pieces, poses).map((g) => g.pose)).size; }
  assert.ok(n > 150); assert.ok(bad <= 1, `${bad} of ${n} poses`);
});
test('sleeves go with the arms that are in them, and with nothing else', () => {
  for (const kind of ['robe', 'suit']) { const f = pieceForm(kind); for (let v = f.sleeves[0]; v < f.sleeves[1]; v++) for (let k = 0; k < 4; k++) if (f.W[v * 4 + k] > 0.02 && f.P[v * 3 + 1] < 1.15) assert.match(names[f.B[v * 4 + k]], /^(clavicle|arm|fore|hand|thumb|index|middle|ring|pinky)/, `${kind}: part of a sleeve is sewn to something else`); }
});
test('feet stay on the ground, where it is flat and where it is steep', () => { for (const slope of [0, 0.45]) for (const clip of ['idle', 'walk', 'run']) for (const way of [0, Math.PI]) { const [deep] = treads(slope, clip, way); assert.ok(deep < 0.045, `${clip} on a slope of ${slope}: ${(deep * 100).toFixed(1)} cm into the ground`); } });
