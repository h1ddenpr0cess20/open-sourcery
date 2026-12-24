/** Shared by the bake scripts: simplifies meshes and packs them as base64 typed arrays the game unpacks (src/paint/unpack.js). */
import { MeshoptSimplifier } from 'meshoptimizer';

await MeshoptSimplifier.ready;

export const b64 = (typed) => Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString('base64');

/** `mesh` ({ position, normal, index, ...per-vertex arrays }) cut to about `target` triangles, its unused vertices dropped. */
export function simplify(mesh, target, { error = 0.05, extra = null, weights = [0.4, 0.4, 0.4], lock = false } = {}) {
  let index = Uint32Array.from(mesh.index);
  if (index.length / 3 > target) {
    const attributes = extra ?? mesh.normal, stride = extra ? extra.length / (mesh.position.length / 3) : 3;
    [index] = MeshoptSimplifier.simplifyWithAttributes(index, mesh.position, 3, attributes, stride, extra ? new Array(stride).fill(0.5) : weights, null, Math.floor(target) * 3, error, lock ? ['LockBorder'] : []);
  }
  const remap = new Map(), out = [];
  for (const i of index) { if (!remap.has(i)) { remap.set(i, out.length); out.push(i); } }
  const count = mesh.position.length / 3, result = { index: Uint32Array.from(index, (i) => remap.get(i)), count: out.length };
  for (const [key, a] of Object.entries(mesh)) {
    if (key === 'index' || !a?.length || !ArrayBuffer.isView(a)) continue;
    const size = a.length / count, b = new a.constructor(out.length * size);
    out.forEach((i, j) => { for (let k = 0; k < size; k++) b[j * size + k] = a[i * size + k]; });
    result[key] = b;
  }
  return result;
}

/** Vertices at one place with one normal made one, so there is an edge to collapse. */
export function weld(mesh, keys = ['position'], grain = 1e5) {
  const count = mesh.position.length / 3, seen = new Map(), map = new Uint32Array(count), keep = [];
  for (let v = 0; v < count; v++) {
    const key = keys.map((k) => { const size = mesh[k].length / count, g = k === 'position' ? grain : 8; let s = ''; for (let j = 0; j < size; j++) s += `${Math.round(mesh[k][v * size + j] * g)},`; return s; }).join('|');
    if (!seen.has(key)) { seen.set(key, keep.length); keep.push(v); }
    map[v] = seen.get(key);
  }
  const out = {};
  for (const [k, a] of Object.entries(mesh)) {
    if (k === 'index' || !ArrayBuffer.isView(a)) continue;
    const size = a.length / count, b = new a.constructor(keep.length * size);
    keep.forEach((i, j) => { for (let q = 0; q < size; q++) b[j * size + q] = a[i * size + q]; });
    out[k] = b;
  }
  out.index = Uint32Array.from(mesh.index, (i) => map[i]);
  return out;
}

/** Joins meshes with the same arrays into one. */
export function join(meshes) {
  const keys = Object.keys(meshes[0]).filter((k) => ArrayBuffer.isView(meshes[0][k]) && k !== 'index'), out = {};
  for (const k of keys) { const n = meshes.reduce((s, m) => s + m[k].length, 0); out[k] = new meshes[0][k].constructor(n); let at = 0; for (const m of meshes) { out[k].set(m[k], at); at += m[k].length; } }
  const total = meshes.reduce((s, m) => s + m.index.length, 0), index = new Uint32Array(total);
  let at = 0, base = 0;
  for (const m of meshes) { for (const i of m.index) index[at++] = i + base; base += m.position.length / 3; }
  return { ...out, index, count: base };
}

/** Packs positions to 16 bits within their bounds, normals to 8, the index as small as it goes; other arrays as they are. */
export function pack(mesh) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], P = mesh.position, n = P.length / 3;
  for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  const q = new Uint16Array(P.length);
  for (let i = 0; i < P.length; i++) q[i] = Math.round(((P[i] - lo[i % 3]) / (hi[i % 3] - lo[i % 3] || 1)) * 65535);
  const nor = Int8Array.from(mesh.normal, (v) => Math.max(-127, Math.min(127, Math.round(v * 127))));
  const out = { count: n, lo: lo.map((v) => +v.toFixed(5)), hi: hi.map((v) => +v.toFixed(5)), position: b64(q), normal: b64(nor), index: b64(n < 65536 ? Uint16Array.from(mesh.index) : mesh.index) };
  for (const k of ['color', 'mat', 'bone', 'weight']) if (mesh[k]) out[k] = b64(mesh[k]);
  if (mesh.uv) out.uv = b64(Uint16Array.from(mesh.uv, (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535)));
  return out;
}
