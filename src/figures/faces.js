/**
 * The heads' paint. Paint Guy's is the painting's own, laid round his head; the others are made of it: the beard taken off by carrying
 * the forehead's washes down over it, and a mouth, cheeks and lashes put on with a few strokes of the same brush.
 */
import { hash } from '../paint/math.js';

export const FACE = { beard: 0, shaven: 1, rosy: 2, pale: 3 };

const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
/** The painting as RGBA (as people/drawn/watercolor.js reads it). */
function painting({ width: W, height: H, light, red, blue }) {
  const Y = bytes(light), R = bytes(red), B = bytes(blue), out = new Uint8Array(W * H * 4), h = H / 2, w = W / 2;
  const between = (c, x, y) => { const u = (x - 0.5) / 2, v = Math.min(h - 1, Math.max(0, (y - 0.5) / 2)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = Math.min(h - 1, j + 1), a = (i + w) % w, b = (i + 1) % w; return ((c[j * w + a] * (1 - f) + c[j * w + b] * f) * (1 - g) + (c[k * w + a] * (1 - f) + c[k * w + b] * f) * g - 128) / 127 * 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, r = Y[i] + between(R, x, y), b = Y[i] + between(B, x, y), g = (Y[i] - 0.25 * (r + b)) / 0.5; out[i * 4] = Math.min(255, Math.max(0, r)); out[i * 4 + 1] = Math.min(255, Math.max(0, g)); out[i * 4 + 2] = Math.min(255, Math.max(0, b)); out[i * 4 + 3] = 255; }
  return out;
}

export function makeFaces(PAINT) {
  const { width: W, height: H } = PAINT, own = painting(PAINT);
  const shave = () => {
    const out = own.slice(), line = 0.545;
    for (let y = 0; y < H * (line + 0.06); y++) for (let x = 0; x < W; x++) {
      const v = (y + 0.5) / H, n = (hash(x >> 3, y >> 3, 5) - 0.5) * 0.03, k = Math.min(1, Math.max(0, (line + 0.05 + n - v) / 0.06));
      if (k <= 0) continue;
      const up = Math.min(H - 1, Math.max(0, Math.round((line + 0.07 + (line - v) * 0.62) * H))), sx = (x + Math.round(18 * Math.sin(v * 21))) % W, a = (up * W + ((sx + W) % W)) * 4, o = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) out[o + c] = out[o + c] * (1 - k) + own[a + c] * k;
    }
    return out;
  };
  /** A wash of `color` over an ellipse at (u, v), `deep` at its middle. */
  const wash = (out, u, v, ru, rv, color, deep, edge = 0.4) => {
    for (let y = Math.floor((v - rv * 1.3) * H); y < (v + rv * 1.3) * H; y++) for (let x = Math.floor((u - ru * 1.3) * W); x < (u + ru * 1.3) * W; x++) {
      const d = Math.hypot(((x + 0.5) / W - u) / ru, ((y + 0.5) / H - v) / rv) + (hash(x >> 1, y >> 1, 9) - 0.5) * 0.16, k = deep * Math.min(1, Math.max(0, (1 - d) / edge)); if (k <= 0) continue;
      const o = (((y + H) % H) * W + ((x + W) % W)) * 4; for (let c = 0; c < 3; c++) out[o + c] *= 1 - k * (1 - color[c]);
    }
  };
  const shaven = shave(), rosy = shaven.slice(), pale = shaven.slice();
  const mouth = (o, wide, color, deep, y = 0.352) => { for (let i = -6; i <= 6; i++) wash(o, 0.5 + (i / 6) * wide, y + 0.012 * (i / 6) ** 2, 0.009, 0.010 - 0.005 * Math.abs(i / 6), color, deep, 0.5); };
  mouth(shaven, 0.040, [0.42, 0.22, 0.2], 0.75); wash(shaven, 0.5, 0.445, 0.020, 0.045, [0.85, 0.62, 0.52], 0.5, 0.9);
  mouth(rosy, 0.030, [0.78, 0.22, 0.24], 0.9); mouth(rosy, 0.018, [0.75, 0.2, 0.22], 0.6, 0.335);
  for (const s of [-1, 1]) { wash(rosy, 0.5 + s * 0.092, 0.455, 0.046, 0.062, [1, 0.52, 0.48], 0.62, 0.9); wash(shaven, 0.5 + s * 0.098, 0.455, 0.042, 0.055, [1, 0.72, 0.64], 0.5, 0.9); }
  wash(rosy, 0.5, 0.445, 0.014, 0.034, [0.95, 0.68, 0.6], 0.5, 0.9);
  for (let i = 0; i < pale.length; i += 4) { const g = pale[i] * 0.3 + pale[i + 1] * 0.5 + pale[i + 2] * 0.2; pale[i] = Math.min(255, pale[i] * 0.4 + g * 0.66); pale[i + 1] = Math.min(255, pale[i + 1] * 0.4 + g * 0.68); pale[i + 2] = Math.min(255, pale[i + 2] * 0.4 + g * 0.72); }
  mouth(pale, 0.050, [0.3, 0.2, 0.24], 0.8);
  return { layers: [own, shaven, rosy, pale], width: W, height: H };
}
