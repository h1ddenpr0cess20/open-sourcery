/** Bakes madness-engine's own wizard's staff (weapons/staff.js), in its woods, metals and toppers, simplified. Writes src/bake/staves.js. */
import { writeFileSync } from 'node:fs';
import * as GFX from 'madness-engine/gfx';
import * as W from 'madness-engine/weapons';
import { WOOD_SPECIES } from 'madness-engine/textures/wood';
import { jewelHex } from 'madness-engine/heroes/rock-jewel';
import { join, pack, simplify, weld } from './pack.mjs';

const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`, SEEDS = [7, 3, 11], GEMS = W.STAFF_TOPPERS.filter((t) => ['sapphire', 'ruby', 'emerald', 'amber', 'amethyst', 'topaz', 'aquamarine', 'garnet', 'peridot', 'tourmaline'].includes(t));
/** The staff's parts of one sort, joined and cut to about `target` triangles. */
function part(group, want, target, error = 0.35) {
  const all = []; group.updateMatrixWorld(true); group.traverse((o) => { if (o.isMesh && o.visible && want(o)) all.push(o); }); 
  const size = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, share = all.reduce((s, o) => s + Math.sqrt(size(o)), 0);
  const mesh = join(all.map((o) => {
    const g = o.geometry, at = g.attributes, n = at.position.count, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), v = new GFX.Vector3(), N = new GFX.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(at.position, i).applyMatrix4(o.matrixWorld).toArray(position, i * 3); v.fromBufferAttribute(at.normal, i).applyMatrix3(N).normalize().toArray(normal, i * 3); }
    return simplify(weld({ position, normal, index: g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i) }, ['position', 'normal']), Math.max(20, (target * Math.sqrt(size(o))) / share), { error, weights: [0.05, 0.05, 0.05] });
  }));
  return { mesh };
}
const named = (r) => (o) => r.test(o.material.name) && !/vision|mist|halo/i.test(`${o.material.name} ${o.name}`), make = (o) => W.createStaff(GFX, { species: 'walnut', ...o }), out = { wood: {}, topper: {}, gem: {}, woods: {}, metals: {} };
for (const [n, s] of Object.entries(WOOD_SPECIES)) out.woods[n] = hex(s.base.map((v, k) => v * 0.6 + s.heart[k] * 0.4));
for (const [n, m] of Object.entries(W.METALS)) out.metals[n] = m.color;
for (const seed of SEEDS) out.wood[seed] = pack(part(make({ topper: 'orb', seed }).group, named(/walnut/), 3600).mesh);
out.wood.egg = pack(part(make({ topper: 'egg', seed: 7 }).group, named(/walnut/), 3600).mesh);
const plain = make({ topper: 'orb' }).group; out.grip = pack(part(plain, named(/leather/), 120).mesh); out.thread = pack(part(plain, named(/thread/), 900).mesh);
out.topper.orb = pack(part(plain, named(/glass/), 420).mesh); out.topper.egg = pack(part(make({ topper: 'egg' }).group, named(/glass/), 480).mesh);
out.topper.gem = pack(part(make({ topper: 'ruby' }).group, named(/jewel/), 420, 4).mesh); for (const g of GEMS) out.gem[g] = new GFX.Color(jewelHex(g)).getHexString().padStart(7, '#');
const text = `/** The wizard's staff from madness-engine/weapons, cut down for the game by scripts/bake-staves.mjs. Not edited by hand. */\nexport default ${JSON.stringify(out)};\n`;
writeFileSync(new URL('../src/bake/staves.js', import.meta.url), text);
console.log(`src/bake/staves.js: ${(text.length / 1024) | 0} KB`, Object.fromEntries([...Object.entries(out.wood), ...Object.entries(out.topper)].map(([k, p]) => [k, p.count])), out.gem, out.woods);
