/**
 * Bakes Paint Guy (madness-engine/people/paint) for the game: his 74,000 vertices cut down to what a party, a town and a mob
 * of him can be drawn with at once, posed on the GPU. Writes src/bake/figure.js. Run `npm run bake`.
 */
import { writeFileSync } from 'node:fs';
import { BONES, FINGERS, PAINT, PARTS, BOUNDS } from 'madness-engine/people/paint/data';
import { decodePart } from 'madness-engine/people/shonen';
import { join, pack, simplify } from './pack.mjs';

/** How each of his materials is drawn: [palette slot, wash] (src/paint/washes.js), and how many triangles it keeps near and far. */
const USE = {
  head: [0, 3], skin: [0, 2], shirt: [1, 0], trousers: [2, 1], shoe: [3, 1], sole: [4, 1],
  brush: [5, 8], mouth: [6, 8], fold: [1, 9], crease: [2, 9], lace: [4, 8], ink: [7, 10],
};
const KEEP = {
  face: [3600, 900], neck: [420, 90], shirt: [4600, 1000], trousers: [3600, 800], 'arm left': [2400, 420], 'arm right': [2400, 420],
  'shoe left': [520, 120], 'shoe right': [520, 120], 'sole left': [240, 60], 'sole right': [240, 60],
};
/** Small marks left off him far away. */
const NEAR_ONLY = new Set(['shirt marks', 'trouser marks', 'arm marks left', 'arm marks right', 'laces left', 'laces right']);

const lods = [0, 1].map((lod) => join(PARTS.filter((p) => p.name !== 'face lining' && !(lod && NEAR_ONLY.has(p.name))).map((part) => {
  const d = decodePart(part, BOUNDS), [slot, wash] = USE[d.material], ink = d.material === 'ink';
  const uv = new Float32Array(d.count * 2);
  if (d.uv) uv.set(d.uv);
  // An ink line is two edges, drawn turned to the eye: its middle, which way it goes (as the normal) and which side (uv).
  if (ink) {
    const rows = d.count / 2, P = d.position, middle = [];
    for (let r = 0; r < rows; r++) middle.push([0, 1, 2].map((a) => (P[r * 6 + a] + P[r * 6 + 3 + a]) / 2));
    const first = new Uint8Array(rows).fill(1);
    for (let i = 0; i < d.index.length; i += 3) first[Math.max(d.index[i] >> 1, d.index[i + 1] >> 1, d.index[i + 2] >> 1)] = 0;
    for (let r = 0; r < rows; r++) {
      const half = Math.hypot(P[r * 6] - P[r * 6 + 3], P[r * 6 + 1] - P[r * 6 + 4], P[r * 6 + 2] - P[r * 6 + 5]) / 2;
      const a = first[r] ? r : r - 1, b = r + 1 < rows && !first[r + 1] ? r + 1 : r, w = [0, 1, 2].map((k) => middle[b][k] - middle[a][k]), l = Math.hypot(...w) || 1;
      for (let s = 0; s < 2; s++) { P.set(middle[r], r * 6 + s * 3); d.normal.set(w.map((v) => v / l), r * 6 + s * 3); uv.set([s, Math.min(1, half * 100)], (r * 2 + s) * 2); }
    }
  }
  const mat = new Uint8Array(d.count * 4), bone = Uint8Array.from(d.skinIndex), weight = new Uint8Array(d.count * 4);
  for (let v = 0; v < d.count; v++) { mat.set([slot, wash, 0, 255], v * 4); for (let k = 0; k < 4; k++) weight[v * 4 + k] = Math.round(d.skinWeight[v * 4 + k] * 255); }
  const mesh = { position: d.position, normal: d.normal, uv, mat, bone, weight, index: Uint32Array.from(d.index) };
  const target = KEEP[d.name]?.[lod];
  return target ? simplify(mesh, target, { error: 0.2 }) : simplify(mesh, Infinity);
})));
lods.forEach((m, i) => console.log(`lod ${i}: ${m.count} vertices, ${m.index.length / 3} triangles`));

const out = `/** Paint Guy, cut down for the game by scripts/bake-figure.mjs from madness-engine/people/paint. Not edited by hand. */
export const BONES = ${JSON.stringify(BONES)};
export const FINGERS = ${JSON.stringify(FINGERS)};
export const PAINT = ${JSON.stringify(PAINT)};
export const LODS = ${JSON.stringify(lods.map(pack))};
`;
writeFileSync(new URL('../src/bake/figure.js', import.meta.url), out);
console.log(`src/bake/figure.js: ${(out.length / 1024) | 0} KB`);
