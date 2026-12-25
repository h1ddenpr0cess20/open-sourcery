/** Do feet stay on the ground where it slopes? Walks people up, down and along slopes and measures how far their soles go into it, or stand off it. node scripts/feet.mjs */
import { bodyData, boneIndex, Figure } from '../src/figures/figure.js';
import { plain } from './clip.mjs';

const FEET = ['footL', 'footR', 'toesL', 'toesR'].map((n) => boneIndex.get(n)), m = bodyData()[0], soles = []; for (let v = 0; v < m.count; v++) if (FEET.includes(m.bone[v * 4]) && m.position[v * 3 + 1] < 0.03) soles.push(v);
/** How deep, and how far off at the lower foot, over a stride: [m, m]. */
export function treads(slope, clip, heading, mind = true) {
  const f = new Figure(plain, {}), land = (x, z) => slope * z; f.yaw = heading; if (mind) f.land = land; let deep = 0, off = 0; const v = clip === 'run' ? 7 : clip === 'walk' ? 1.4 : 0;
  for (let i = 0; i < 90; i++) {
    const t = i / 60; f.p = [Math.sin(heading) * v * t, 0, Math.cos(heading) * v * t]; f.p[1] = land(f.p[0], f.p[2]); f.play({ clip, time: t * 0.9 }).step(1 / 60); if (i < 30) continue; const M = f.matrix(), B = f.skeleton.matrices; let low = 9;
    for (const s of soles) { const [x, y, z] = m.position.subarray(s * 3, s * 3 + 3), q = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = m.weight[s * 4 + k] / 255, o = m.bone[s * 4 + k] * 12; if (w) for (let r = 0; r < 3; r++) q[r] += w * (B[o + r * 4] * x + B[o + r * 4 + 1] * y + B[o + r * 4 + 2] * z + B[o + r * 4 + 3]); } const X = [0, 1, 2].map((r) => M[r * 4] * q[0] + M[r * 4 + 1] * q[1] + M[r * 4 + 2] * q[2] + M[r * 4 + 3]), h = X[1] - land(X[0], X[2]); deep = Math.max(deep, -h); low = Math.min(low, h); }
    off = Math.max(off, low);
  } return [deep, off];
}
if (process.argv[1]?.endsWith('feet.mjs')) for (const slope of [0, 0.2, 0.45, 0.7]) for (const clip of ['idle', 'walk', 'run']) console.log(`slope ${slope} ${clip}: ` + [['up', 0], ['down', Math.PI], ['along', Math.PI / 2]].map(([n, y]) => { const a = treads(slope, clip, y, false), b = treads(slope, clip, y); return `${n} ${(a[0] * 100).toFixed(0)}→${(b[0] * 100).toFixed(0)} cm in, ${(a[1] * 100).toFixed(0)}→${(b[1] * 100).toFixed(0)} off`; }).join(' | '));
