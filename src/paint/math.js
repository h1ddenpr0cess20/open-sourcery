/** Column-major 4×4 matrices and small vectors, as plain arrays. */
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const step = (a, b, x) => smooth((x - a) / (b - a));
export const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function random(seed = 1) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const angleTo = (from, to) => { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
}
export function ortho(half, near, far) { return [1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]; }
export function lookAt(eye, at, up = [0, 1, 0]) {
  const z = unit(sub(eye, at)), x = unit(cross(up, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
export function times(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
export function inverse(m) {
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m;
  const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * o - j * n, H = i * p - k * n, I = i * q - l * n, J = j * p - k * o, K = j * q - l * o, L = k * q - l * p;
  const det = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  return [(f * L - g * K + h * J) * det, (c * K - b * L - d * J) * det, (o * F - p * E + q * D) * det, (k * E - j * F - l * D) * det, (g * I - e * L - h * H) * det, (a * L - c * I + d * H) * det, (p * C - n * F - q * B) * det, (i * F - k * C + l * B) * det, (e * K - f * I + h * G) * det, (b * I - a * K - d * G) * det, (n * E - o * C + q * A) * det, (j * C - i * E - l * A) * det, (f * H - e * J - g * G) * det, (a * J - b * H + c * G) * det, (o * B - n * D - p * A) * det, (i * D - j * B + k * A) * det];
}
export function transform(m, [x, y, z], w = 1) { return [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w]; }

/** '#rrggbb' (or [r, g, b] already, 0 to 1) as sRGB 0 to 1. */
export const rgb = (c) => (typeof c === 'string' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) : c);
export const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const lin = (c) => rgb(c).map(linear);

/** An instance: at `p`, turned `yaw` (then tipped `pitch` and `roll`), `scale` a number or three; written into `out` at `o`. */
export function place(out, o, p, { yaw = 0, pitch = 0, roll = 0, scale = 1, tint = null, seed = 0, row = -1, gone = 0, flash = 0 } = {}) {
  const [sx, sy, sz] = typeof scale === 'number' ? [scale, scale, scale] : scale;
  const cy = Math.cos(yaw), s1 = Math.sin(yaw), cx = Math.cos(pitch), s2 = Math.sin(pitch), cz = Math.cos(roll), s3 = Math.sin(roll);
  // Ry · Rx · Rz
  out[o] = (cy * cz + s1 * s2 * s3) * sx; out[o + 1] = (-cy * s3 + s1 * s2 * cz) * sy; out[o + 2] = s1 * cx * sz; out[o + 3] = p[0];
  out[o + 4] = cx * s3 * sx; out[o + 5] = cx * cz * sy; out[o + 6] = -s2 * sz; out[o + 7] = p[1];
  out[o + 8] = (-s1 * cz + cy * s2 * s3) * sx; out[o + 9] = (s1 * s3 + cy * s2 * cz) * sy; out[o + 10] = cy * cx * sz; out[o + 11] = p[2];
  out[o + 12] = tint?.[0] ?? 1; out[o + 13] = tint?.[1] ?? 1; out[o + 14] = tint?.[2] ?? 1; out[o + 15] = tint?.[3] ?? 0;
  out[o + 16] = seed; out[o + 17] = row; out[o + 18] = gone; out[o + 19] = flash;
  return out;
}
