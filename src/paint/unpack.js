/** Unpacks what scripts/pack.mjs packed, into the game's vertices. */
import { STRIDE } from './gl.js';

const bytes = (text) => { const s = atob(text), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };

/** A packed mesh as plain arrays. */
export function unpack(p) {
  const q = new Uint16Array(bytes(p.position).buffer), n = p.count, position = new Float32Array(n * 3);
  for (let i = 0; i < q.length; i++) position[i] = p.lo[i % 3] + (q[i] / 65535) * (p.hi[i % 3] - p.lo[i % 3]);
  const raw = bytes(p.index).buffer, one = (k) => (p[k] ? bytes(p[k]) : null);
  return { count: n, position, normal: new Int8Array(bytes(p.normal).buffer), color: one('color'), mat: one('mat'), bone: one('bone'), weight: one('weight'), uv: p.uv ? Float32Array.from(new Uint16Array(bytes(p.uv).buffer), (v) => v / 65535) : null, index: n < 65536 ? new Uint16Array(raw) : new Uint32Array(raw) };
}

/** Plain arrays laid out as the vertex buffer has them (gl.js). */
export function lay({ count, position, normal, color, mat, uv, bone, weight, index }) {
  const vertices = new ArrayBuffer(count * STRIDE), f = new Float32Array(vertices), i8 = new Int8Array(vertices), u8 = new Uint8Array(vertices);
  let far = 0;
  for (let v = 0; v < count; v++) {
    const o = v * STRIDE, w = o / 4;
    for (let k = 0; k < 3; k++) { f[w + k] = position[v * 3 + k]; i8[o + 12 + k] = normal[v * 3 + k]; }
    for (let k = 0; k < 4; k++) { u8[o + 16 + k] = color ? color[v * 4 + k] : 255; u8[o + 20 + k] = mat ? mat[v * 4 + k] : 255; u8[o + 32 + k] = bone ? bone[v * 4 + k] : 0; u8[o + 36 + k] = weight ? weight[v * 4 + k] : k ? 0 : 255; }
    if (uv) { f[w + 6] = uv[v * 2]; f[w + 7] = uv[v * 2 + 1]; }
    far = Math.max(far, Math.hypot(position[v * 3], position[v * 3 + 1], position[v * 3 + 2]));
  }
  return { vertices, index, radius: far };
}
