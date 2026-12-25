/**
 * Is each thing in one piece? Every part of a model must touch the rest of it. `loose(form)` gives the parts that do not, and how far off they are.
 * node scripts/pieces.mjs [name…] looks at everything there is (creatures and clothes in every pose), and says what is loose.
 */
import { K } from '../src/paint/form.js';

const near2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
/** The parts of `f` (whatever its triangles join), each as points all over it no more than `fine` apart, and its triangles. `P` may give other places for its vertices. */
export function parts(f, fine, P = f.P) {
  const n = P.length / 3, up = Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { up[root(a)] = root(b); };
  const at = new Map(); for (let i = 0; i < n; i++) { const k = `${f.P[i * 3].toFixed(4)},${f.P[i * 3 + 1].toFixed(4)},${f.P[i * 3 + 2].toFixed(4)},${f.M[i * 4 + 1] === K.leaf ? i >> 2 : ''}`; if (at.has(k)) join(i, at.get(k)); else at.set(k, i); }
  for (let i = 0; i < f.I.length; i += 3) { join(f.I[i], f.I[i + 1]); join(f.I[i], f.I[i + 2]); }
  const out = new Map(), v = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  for (let i = 0; i < f.I.length; i += 3) {
    const r = root(f.I[i]); if (!out.has(r)) out.set(r, { points: [], tris: [], kind: f.M[f.I[i] * 4 + 1], bone: f.B[f.I[i] * 4], color: f.M[f.I[i] * 4] === 255 ? f.C.slice(f.I[i] * 4, f.I[i] * 4 + 3).map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('') : `slot ${f.M[f.I[i] * 4]}` });
    const o = out.get(r), [a, b, c] = [v(f.I[i]), v(f.I[i + 1]), v(f.I[i + 2])];
    if (o.kind === K.leaf) { if (!o.points.length) { o.points.push(a); o.reach = 0.5 * Math.hypot(f.U[f.I[i] * 2], f.U[f.I[i] * 2 + 1]); } continue; }
    o.tris.push([a, b, c]);
    const m = Math.min(40, Math.max(1, Math.ceil(Math.sqrt(Math.max(near2(a, b), near2(b, c), near2(a, c))) / fine)));
    for (let s = 0; s <= m; s++) for (let t = 0; t <= m - s; t++) { const p = s / m, q = t / m, r2 = 1 - p - q; o.points.push([a[0] * r2 + b[0] * p + c[0] * q, a[1] * r2 + b[1] * p + c[1] * q, a[2] * r2 + b[2] * p + c[2] * q]); }
  }
  for (const o of out.values()) { o.lo = [9e9, 9e9, 9e9]; o.hi = [-9e9, -9e9, -9e9]; for (const p of o.points) for (let a = 0; a < 3; a++) { o.lo[a] = Math.min(o.lo[a], p[a]); o.hi[a] = Math.max(o.hi[a], p[a]); } o.mid = o.lo.map((l, a) => (l + o.hi[a]) / 2); o.reach ??= 0; o.size = Math.hypot(...o.hi.map((h, a) => h - o.lo[a])) + 2 * o.reach; }
  return [...out.values()];
}
/** Where the wind puts the vertices of `f` when it blows as hard as it does. (As in paint/shaders.js.) */
export function blown(f) { const P = f.P.slice(); for (let i = 0; i < P.length / 3; i++) { const g = f.M[i * 4 + 2] / 255; P[i * 3] += 0.6 * g; P[i * 3 + 2] += 0.2 * g; P[i * 3 + 1] += 0.1 * g; } return P; }
/** Whether `p` is inside `o` (by how many of its triangles a line up from `p` goes through). */
function inside(p, o) {
  if (o.kind === K.leaf || p.some((v, a) => v < o.lo[a] || v > o.hi[a])) return false; return [[0.2071, 0.8915, 0.4031], [-0.7713, 0.1329, 0.6224], [0.3911, -0.4127, -0.8226]].every((d) => { let n = 0;
  for (const [a, b, c] of o.tris) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], h = [d[1] * g[2] - d[2] * g[1], d[2] * g[0] - d[0] * g[2], d[0] * g[1] - d[1] * g[0]], k = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(k) < 1e-12) continue; const s = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / k; if (u < 0 || u > 1) continue; const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / k; if (w < 0 || u + w > 1) continue; if ((g[0] * q[0] + g[1] * q[1] + g[2] * q[2]) / k > 0) n++; }
  return n % 2 === 1; });
}
/** How far part `a` is from part `b` (0 if they touch or one is in the other), looking no further than `most`. */
function gap(a, b, most, fine) {
  const r = a.reach + b.reach; for (let k = 0; k < 3; k++) if (a.lo[k] - b.hi[k] > most + r || b.lo[k] - a.hi[k] > most + r) return Infinity;
  let least = Infinity; const [s, t] = a.points.length < b.points.length ? [a, b] : [b, a], cell = Math.max(most, fine);
  if (!t.grid) { t.grid = new Map(); t.cell = cell; for (const p of t.points) { const k = p.map((v) => Math.floor(v / t.cell)).join(); (t.grid.get(k) ?? t.grid.set(k, []).get(k)).push(p); } }
  if (r > 0) { for (const p of s.points) for (const q of t.points) { const d = near2(p, q); if (d < least) least = d; } } else for (const p of s.points) { const c = p.map((v) => Math.floor(v / t.cell)); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const q of t.grid.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) ?? []) { const d = near2(p, q); if (d < least) least = d; } if (least < (fine * 0.6) ** 2) return 0; }
  least = Math.max(0, Math.sqrt(least) - r - fine * 0.6);
  if (least > 0 && (inside(a.points[0], b) || inside(b.points[0], a) || inside(a.mid, b))) return 0;
  return least;
}
/** Whether part `a` is no further than `slack` from part `b`: what `gap` says, without how far it is. */
function touch(a, b, slack, fine) {
  const r = a.reach + b.reach, L = slack + fine * 0.6 + r; for (let k = 0; k < 3; k++) if (a.lo[k] - b.hi[k] > L || b.lo[k] - a.hi[k] > L) return false;
  const [s, t] = a.points.length < b.points.length ? [a, b] : [b, a], C = slack + fine * 0.6, [l0, l1, l2] = t.lo, [h0, h1, h2] = t.hi, key = (x, y, z) => ((x + 32768) * 65536 + y + 32768) * 65536 + z + 32768;
  if (!r && !t.near) { t.near = new Map(); for (const p of t.points) { const k = key(Math.floor(p[0] / C), Math.floor(p[1] / C), Math.floor(p[2] / C)), q = t.near.get(k); if (q) q.push(p); else t.near.set(k, [p]); } }
  for (const p of s.points) {
    if (p[0] < l0 - L || p[0] > h0 + L || p[1] < l1 - L || p[1] > h1 + L || p[2] < l2 - L || p[2] > h2 + L) continue;
    if (r) { for (const q of t.points) if (near2(p, q) <= L * L) return true; continue; }
    const X = Math.floor(p[0] / C), Y = Math.floor(p[1] / C), Z = Math.floor(p[2] / C); for (let x = X - 1; x <= X + 1; x++) for (let y = Y - 1; y <= Y + 1; y++) for (let z = Z - 1; z <= Z + 1; z++) { const c = t.near.get(key(x, y, z)); if (c) for (const q of c) if (near2(p, q) <= L * L) return true; }
  }
  return inside(a.points[0], b) || inside(b.points[0], a) || inside(a.mid, b);
}
/** The parts of `f` that touch nothing that touches the main of it: [{ off, mid, size, color, kind }], `off` how far they are from it. `ground` at that height counts as part of it. */
export function loose(f, { fine = 0.01, most = 0.3, P, ground = null, slack = 0 } = {}) {
  const all = parts(f, fine, P), n = all.length, big = all.reduce((b, p, i) => (p.kind !== K.leaf && p.size > (all[b].kind === K.leaf ? 0 : all[b].size) ? i : b), 0), on = new Set([big]), wait = [big];
  if (ground !== null) all.forEach((p, i) => { if (p.lo[1] - p.reach <= ground && !on.has(i)) { on.add(i); wait.push(i); } });
  while (wait.length) { const a = wait.pop(); for (let b = 0; b < n; b++) if (!on.has(b) && touch(all[a], all[b], slack, fine)) { on.add(b); wait.push(b); } }
  const off = all.map((p, i) => (on.has(i) ? 0 : Math.min(...[...on].map((o) => gap(all[o], p, most, fine)))));
  return all.map((p, i) => ({ ...p, off: off[i], i })).filter((p) => !on.has(p.i)).map(({ off: o, mid, size, color, kind, bone }) => ({ off: o, mid: mid.map((v) => +v.toFixed(3)), size: +size.toFixed(3), color, kind, bone }));
}

// ———————————————————————————————————————————————— everything there is
export async function everything() {
  const [{ STAVES, staffMesh, twigForm }, { RIGS, rigForm }, { PROPS, propForm }, { BUILDINGS }, { Form }, { Skeleton }, { FOES }, { PEOPLE }] = await Promise.all(['../src/figures/arms.js', '../src/figures/creatures.js', '../src/world/props.js', '../src/world/buildings.js', '../src/paint/form.js', 'madness-engine/models/rig', '../src/data/foes.js', '../src/story/people.js'].map((p) => import(p)));
  const out = [];
  out.push({ name: 'staff twig', form: twigForm, fine: 0.006 });
  for (const n of Object.keys(STAVES)) out.push({ name: `staff ${n}`, form: () => { const m = staffMesh(n); return { P: m.position, B: new Uint8Array(m.count * 4), I: m.index, C: m.color, M: m.mat, count: m.count }; }, fine: 0.006 });
  for (const n of Object.keys(PROPS)) for (let v = 0; v < PROPS[n].variants; v++) for (let l = 0; l < (PROPS[n].lodless || PROPS[n].small ? 1 : 2); l++) out.push({ name: `prop ${n} ${v}${l ? ' far' : ''}`, form: () => propForm(n, v, l), fine: 0.05, ground: 0.06, slack: 0.012, wind: true });
  for (const [n, b] of Object.entries(BUILDINGS)) out.push({ name: `building ${n}`, form: () => { const f = new Form(n.length * 13 + 5); b.make(f); return f; }, fine: 0.09, ground: 0.06, slack: 0.02, wind: !b.blocks, steam: n === 'hall' });
  const seen = new Set(), beasts = [...Object.values(FOES), ...Object.values(PEOPLE).map((p) => p.def)].filter((d) => d?.rig && d.rig !== 'human' && RIGS[d.rig]);
  for (const d of [...Object.keys(RIGS).map((rig) => ({ rig })), ...beasts]) {
    const key = d.rig + JSON.stringify(d.options ?? {}); if (seen.has(key)) continue; seen.add(key);
    const rig = RIGS[d.rig]; let made; const form = () => (made ??= rigForm(d.rig, d.options));
    for (const [pose, s] of [['at rest', null], ...[0.3, 1.1, 2.6].map((t) => [`idle ${t}`, { t }]), ...[0.2, 0.6, 1.0].map((t) => [`walking ${t}`, { t, go: 1 }]), ['striking', { t: 1, strike: 1 }], ['casting', { t: 1, cast: 1 }], ['hit', { t: 1, hit: 1 }]]) out.push({ name: `creature ${key} ${pose}`, rig: d.rig, form, fine: ['dragon', 'bubble', 'absolute', 'drop'].includes(d.rig) ? 0.07 : 0.035, slack: 0.012, P: () => {
      const f = form(); if (!s) return f.P; const k = new Skeleton(rig.bones); k.reset(); rig.pose(k, { t: 0, go: 0, strike: 0, cast: 0, hit: 0, ...s }); k.compute(); const M = k.matrices, P = new Array(f.P.length);
      for (let i = 0; i < f.P.length / 3; i++) for (let r = 0; r < 3; r++) { let v = 0; for (let b = 0; b < 4; b++) { const w = f.W[i * 4 + b], o = f.B[i * 4 + b] * 12; if (w) v += w * (M[o + r * 4] * f.P[i * 3] + M[o + r * 4 + 1] * f.P[i * 3 + 1] + M[o + r * 4 + 2] * f.P[i * 3 + 2] + M[o + r * 4 + 3]); } P[i * 3 + r] = v; } return P;
    } });
  }
  return out;
}
if (process.argv[1]?.endsWith('pieces.mjs')) {
  const want = process.argv.slice(2).filter((a) => !/^\d+\/\d+$/.test(a)), [k, n] = (process.argv.find((a) => /^\d+\/\d+$/.test(a)) ?? '0/1').split('/').map(Number); let bad = 0, all = 0;
  for (const [i, q] of (await everything()).entries()) { if (i % n !== k || (want.length && !want.some((w) => q.name.includes(w)))) continue; all++; const o = { fine: q.fine, ground: q.ground ?? null, slack: q.slack }, l = loose(q.form(), { ...o, P: q.P?.() }); if (q.steam) l.length = l.filter((p) => p.kind !== K.leaf).length; else if (q.wind) l.push(...loose(q.form(), { ...o, P: blown(q.form()) })); if (!l.length) continue; bad++; console.log(`${q.name}: ${l.length} loose · ${l.slice(0, 5).map((p) => `${p.color} ${p.size}m at ${p.mid} off by ${p.off === Infinity ? 'a lot' : p.off.toFixed(3)}`).join(' | ')}`); }
  console.log(`${all} looked at, ${bad} in pieces`);
}
