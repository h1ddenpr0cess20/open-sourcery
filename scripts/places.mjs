/**
 * Does everything in the towns have room to stand? Looks for things that go through one another (by filling space with small cubes), things that hang over the
 * ground or are buried in it, and doors with something in front of them. node scripts/places.mjs [town…] [k/n] lists what it finds.
 */
import { World } from '../src/world/world.js';
import { BUILDINGS } from '../src/world/buildings.js';
import { PROPS, propForm } from '../src/world/props.js';
import { Form } from '../src/paint/form.js';
import { REGIONS } from '../src/world/land.js';
import { leanTo } from '../src/figures/feet.js';

const CUBE = 0.25, shapes = new Map(), PLANT = new Set(Object.keys(PROPS).filter((k) => !['shard', 'rack', 'pipe', 'frame', 'banner', 'crate', 'cone', 'statue', 'obelisk', 'eye', 'rail', 'rock'].includes(k)));
/** Points all over a thing, no more than `fine` apart, as it is before it is placed. */
export function points(kind, v = 0, fine = 0.2) {
  const key = `${kind}/${v}`; if (shapes.has(key)) return shapes.get(key); let f; if (PROPS[kind]) f = propForm(kind, v, 0); else { f = new Form(11); BUILDINGS[kind].make(f); }
  const out = [], P = f.P; for (let i = 0; i < f.I.length; i += 3) { const [a, b, c] = [f.I[i] * 3, f.I[i + 1] * 3, f.I[i + 2] * 3], l = (p, q) => Math.hypot(P[p] - P[q], P[p + 1] - P[q + 1], P[p + 2] - P[q + 2]), m = Math.min(60, Math.max(1, Math.ceil(Math.max(l(a, b), l(b, c), l(a, c)) / fine))); for (let s = 0; s <= m; s++) for (let t = 0; t <= m - s; t++) { const p = s / m, q = t / m, r = 1 - p - q; out.push(P[a] * r + P[b] * p + P[c] * q, P[a + 1] * r + P[b + 1] * p + P[c + 1] * q, P[a + 2] * r + P[b + 2] * p + P[c + 2] * q); } }
  const seen = new Set(), few = []; for (let i = 0; i < out.length; i += 3) { const k = `${Math.round(out[i] / fine)},${Math.round(out[i + 1] / fine)},${Math.round(out[i + 2] / fine)}`; if (!seen.has(k)) { seen.add(k); few.push(out[i], out[i + 1], out[i + 2]); } } shapes.set(key, few); return few;
}
/** Those points in the world. */
export function placed(t) { const P = points(t.kind, t.v), out = new Float64Array(P.length), s = typeof t.s === 'number' ? [t.s, t.s, t.s] : t.s, c = Math.cos(t.yaw), n = Math.sin(t.yaw); const L = t.up ? leanTo(t.up) : [1, 0, 0, 0, 1, 0, 0, 0, 1]; for (let i = 0; i < P.length; i += 3) { const x = P[i] * s[0], y = P[i + 1] * s[1], z = P[i + 2] * s[2], X = x * c + z * n, Z = z * c - x * n; out[i] = t.x + L[0] * X + L[1] * y + L[2] * Z; out[i + 1] = t.y + L[3] * X + L[4] * y + L[5] * Z; out[i + 2] = t.z + L[6] * X + L[7] * y + L[8] * Z; } return out; }
/** What is wrong in town `R` of `world`: [{ what, how, by }]. */
export function wrong(world, R) {
  const all = world.cells.flatMap((c) => c.things).filter((t) => Math.hypot(t.x - R.at[0], t.z - R.at[1]) < 72 && !t.def.small && !/^(flag\d|bridge)/.test(t.kind)), space = new Map(), pairs = new Map(), out = [], name = (t) => `${t.kind} (${Math.round(t.x - R.at[0])}, ${Math.round(t.z - R.at[1])})`;
  all.forEach((t, i) => {
    const P = placed(t), mine = new Set(), feet = new Map(), plant = PLANT.has(t.kind);
    for (let k = 0; k < P.length; k += 3) {
      const x = P[k], y = P[k + 1], z = P[k + 2]; mine.add(`${Math.round(x / CUBE)},${Math.round(y / CUBE)},${Math.round(z / CUBE)}`);
      if (!plant) { const f = `${Math.round(x / 0.4)},${Math.round(z / 0.4)}`, o = feet.get(f); if (!o || y < o[1]) feet.set(f, [x, y, z]); }
    }
    for (const q of mine) { const o = space.get(q); if (o === undefined) space.set(q, i); else { if (plant && PLANT.has(all[o].kind)) continue; const k = `${o}/${i}`; pairs.set(k, (pairs.get(k) ?? 0) + 1); } }
    if (!plant && !['ship', 'pier', 'banner'].includes(t.kind)) {
      // (Only what comes down to the ground, or nearly, anywhere has to all round.)
      let hang = 0, at = null; const low = [...feet.values()].map(([x, y, z]) => [y - world.ground(x, z), y - t.y, x, z]).filter((q) => q[1] < 0.12); for (const q of low) if (q[0] > hang) { hang = q[0]; at = q; } if (hang > 0.12) out.push({ what: name(t), how: 'hangs over the ground', by: +hang.toFixed(2) });
    }
    const b = BUILDINGS[t.kind]; if (b?.blocks) {
      let deep = 0; for (const [x, z, w, d] of b.walls) for (let i2 = 0; i2 <= 6; i2++) for (let j = 0; j <= 6; j++) { const X = x + (i2 / 6 - 0.5) * w, Z = z + (j / 6 - 0.5) * d, c = Math.cos(t.yaw), n = Math.sin(t.yaw); deep = Math.max(deep, world.ground(t.x + X * c + Z * n, t.z - X * n + Z * c) - t.y); } if (deep > 0.35) out.push({ what: name(t), how: 'has the ground up its walls', by: +deep.toFixed(2) });
      if (b.door) { const [x, z] = b.door, c = Math.cos(t.yaw), n = Math.sin(t.yaw), X = t.x + x * c + z * n, Z = t.z - x * n + z * c; const step = world.ground(X, Z) - t.y; if (Math.abs(step) > 0.45) out.push({ what: name(t), how: 'has its step off the ground by', by: +step.toFixed(2) }); if (world.solid(X, Z, 0.35)) out.push({ what: name(t), how: 'has something in front of its door', by: 1 }); }
    }
  });
  for (const [k, n] of pairs) { const [a, b] = k.split('/').map((i) => all[i]); if (n > 2) out.push({ what: name(a), how: `goes through ${name(b)}`, by: n }); }
  return { looked: all.length, out: out.sort((a, b) => b.by - a.by) };
}
if (process.argv[1]?.endsWith('places.mjs')) {
  const world = await World.make({ setLand() {}, repaint() {} }, {}), [k, n] = (process.argv.find((a) => /^\d+\/\d+$/.test(a)) ?? '0/1').split('/').map(Number), want = process.argv.slice(2).filter((a) => !/^\d+\/\d+$/.test(a)); let bad = 0;
  for (const [i, R] of REGIONS.entries()) { if (i % n !== k || (want.length && !want.includes(R.id))) continue; const { looked, out } = wrong(world, R); bad += out.length; console.log(`${R.id}: ${looked} looked at, ${out.length} wrong`); for (const o of out.slice(0, 40)) console.log(`   ${o.what} ${o.how}: ${o.by}`); }
  process.exitCode = bad ? 1 : 0;
}
