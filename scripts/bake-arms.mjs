/** Bakes the weapons the game takes from madness-engine/weapons, simplified, each material a flat color. Writes src/bake/arms.js. */
import { writeFileSync } from 'node:fs';
import * as GFX from 'madness-engine/gfx';
import * as W from 'madness-engine/weapons';
import { join, pack, simplify, weld } from './pack.mjs';

/** What the engine colors with a texture, or draws in glass, has no flat color of its own: these are it. */
const COLORS = [[/granite/, '#77747c'], [/walnut/, '#5b3a26'], [/ash/, '#c9a673'], [/pine/, '#b98d58'], [/eggshell/, '#7fd0c4'], [/spark/, '#f08a5a'], [/glass|jewel|gem/, '#8fd3e8'], [/ray skin/, '#e8e3d3']];
const MAKE = {
  krystalSword: ['createKrystalSword'], krystalDagger: ['createKrystalDagger'], eggGreatsword: ['createMagicEggGreatsword'], eggDagger: ['createMagicEggDagger'],
  giantSword: ['createMadnessGiantSword'], greatsword: ['createRegularGreatsword'], sword: ['createRegularSword'], dagger: ['createRegularDagger'], katana: ['createKatana'],
  matthewsBlade: ['createMatthewsBlade'], spear: ['createSpear'], shield: ['createShield'], morningstar: ['createRegularMorningstar'], madnessMorningstar: ['createMadnessMorningstar'], marcsMorningstar: ['createMarcsMorningstar'], bananaSword: ['createBananaBroadsword'], bananaDagger: ['createBananaDagger'],
  graniteSword: ['createGraniteSword'], graniteDagger: ['createGraniteDagger'], bat: ['createBaseballBat'],
};
const out = {};
let total = 0;
for (const [name, [make]] of Object.entries(MAKE)) {
  const thing = W[make](GFX), group = thing.group ?? thing, meshes = [], all = [];
  group.updateMatrixWorld(true);
  group.traverse((o) => { if (o.isMesh && o.visible && !/vision|mist/i.test(o.material.name) && !/vision|mist|halo/i.test(o.name)) all.push(o); });
  const size = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, whole = all.reduce((s, o) => s + size(o), 0), budget = 1900;
  for (const o of all) {
    const g = o.geometry, at = g.attributes, n = at.position.count, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), v = new GFX.Vector3(), N = new GFX.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(at.position, i).applyMatrix4(o.matrixWorld).toArray(position, i * 3);
      v.fromBufferAttribute(at.normal, i).applyMatrix3(N).normalize().toArray(normal, i * 3);
    }
    if (position.some((x) => !Number.isFinite(x))) continue;
    const named = `${o.material.name}`, over = COLORS.find(([r]) => r.test(named)), c = new GFX.Color(over ? over[1] : o.material.color ?? '#ffffff'), hex = c.getHex();
    const color = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), metal = (o.material.metalness ?? 0) > 0.5, glass = /glass|spark|egg|jewel/.test(named);
    for (let i = 0; i < n; i++) { color.set([(hex >> 16) & 255, (hex >> 8) & 255, hex & 255, 255], i * 4); mat.set([255, glass ? 11 : metal ? 6 : 4, 0, 255], i * 4); }
    let mesh = weld({ position, normal, color, mat, index: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) }, ['position', 'normal']);
    mesh = simplify(mesh, Math.max(24, budget * Math.sqrt(size(o) / whole) * 0.45), { error: 0.6, weights: [0.05, 0.05, 0.05] });
    if (mesh.index.length) meshes.push(mesh);
  }
  const m = join(meshes);
  total += m.index.length / 3;
  out[name] = { ...pack(m), grip: thing.gripBounds ?? null };
  console.log(name, m.count, m.index.length / 3);
}
const text = `/** Weapons from madness-engine/weapons, cut down for the game by scripts/bake-arms.mjs. Not edited by hand. */\nexport default ${JSON.stringify(out)};\n`;
writeFileSync(new URL('../src/bake/arms.js', import.meta.url), text);
console.log(`src/bake/arms.js: ${(text.length / 1024) | 0} KB, ${total} triangles`);
