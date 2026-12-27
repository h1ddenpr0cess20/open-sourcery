/**
 * What it is like in there: the last pass, over the leaf he has been drawn on. Behind him paint moves in bands (GROUND); out of him grow echoes
 * of himself, each a color on (PAST); a blow sends a ring through all of it; and some scenes are folded, as in a kaleidoscope. He himself stays
 * sharp, with a rim of bare paper left round him, or there would be nothing to hold on to.
 */
import { rgb } from '../../src/paint/math.js';
import { INKS } from './spell.js';

const VERTEX = `#version 300 es
out vec2 vUv; void main() { vec2 q = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = q * 0.5 + 0.5; gl_Position = vec4(q, 0.0, 1.0); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; out vec4 oColor;
uniform sampler2D uLeaf, uPast, uPaper; uniform vec2 uSize, uCenter; uniform float uTime, uSeed, uFar;
const float TAU = 6.28318531;
float rand(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float lump(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rand(i), rand(i + vec2(1, 0)), f.x), mix(rand(i + vec2(0, 1)), rand(i + 1.0), f.x), f.y); }
float fbm(vec2 p) { return lump(p) * 0.5 + lump(p * 2.03 + 7.1) * 0.27 + lump(p * 4.1 + 3.7) * 0.15 + lump(p * 8.3 + 1.9) * 0.08; }
`;
/** The echoes: what was there a moment ago, a little bigger, a little round, and older; then him, as he is now, on top. r light and dark, g age, a there or not. */
const PAST = `${HEAD}
uniform vec4 uGo; uniform float uTrail, uKeep;
void main() {
  float A = uSize.x / uSize.y; vec2 p = (vUv - uCenter) * vec2(A, 1.0); float c = cos(uGo.y), s = sin(uGo.y); p = mat2(c, -s, s, c) * p / (1.0 + uGo.x) - uGo.zw;
  p += (vec2(fbm(p * 2.2 + uTime * 0.3), fbm(p * 2.2 + 31.0 - uTime * 0.3)) - 0.48) * 0.012 * uFar;
  vec4 h = texture(uPast, p / vec2(A, 1.0) + uCenter), f = texture(uLeaf, vUv); float age = h.g + 1.0 / 90.0, a = smoothstep(0.3, 0.7, h.a) * step(age, uTrail) * uKeep;
  oColor = mix(vec4(h.r, age, 0.0, a), vec4(dot(f.rgb, vec3(0.3, 0.55, 0.15)) / max(f.a, 0.01), 0.0, 0.0, 1.0), smoothstep(0.45, 0.6, f.a));
}`;
const LAST = `${HEAD}
uniform vec3 uInks[5]; uniform int uGround; uniform float uFold, uWhole, uSpin, uArms, uHit, uWarp, uFlood, uRim; uniform vec4 uRings; uniform vec2 uHim;
// Flat bands of paint, wet at the joins: color, and how dark the edge has dried.
vec4 band(float x) { x = fract(x) * 5.0; int i = int(x) % 5; float f = fract(x), e = exp(-abs(f - 0.94) * 26.0) + exp(-(f + 0.06) * 26.0); return vec4(mix(uInks[i], uInks[(i + 1) % 5], smoothstep(0.90, 0.98, f)), e); }
float ground(vec2 p) {
  float r = length(p) + 1e-4, a = atan(p.y, p.x), t = uTime, L = log(r); t *= 0.7;
  if (uGround == 1) { vec2 q = p * 1.25 + uSeed; for (int i = 0; i < 4; i++) q += 0.62 * vec2(sin(q.y * 1.9 + t * 0.42 + float(i)), cos(q.x * 1.7 - t * 0.35 + float(i) * 1.7)); return length(q - uSeed) * 0.34 + 0.35 * fbm(q * 0.8) - t * 0.10; }
  if (uGround == 2) return a / TAU * uArms + L * 0.9 + 0.05 * sin(a * 5.0 + t * 1.3) + 0.06 * sin(L * 5.0 - t) - t * 0.28;
  if (uGround == 3) return L * 0.8 - t * 0.34 + 0.4 * step(0.5, fract(a / TAU * (4.0 + uArms) + 0.14 * sin(L * 3.0 + t * 0.8))) + 0.03 * sin(a * 9.0);
  if (uGround == 4) { vec2 q = p * 1.9 + 0.35 * vec2(sin(p.y * 2.0 + t * 0.5), cos(p.x * 2.0 - t * 0.4)), i = floor(q), f = fract(q); float d = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); float k = rand(i + o + uSeed); vec2 c = o + 0.5 + 0.42 * vec2(sin(t * 0.7 + k * TAU), cos(t * 0.6 + k * 17.0)); float e = length(f - c) - 0.12 * k; if (e < d) { d = e; id = k; } } return floor(id * 5.0) / 5.0 + d * 0.75 - t * 0.12; }
  if (uGround == 5) { float n = 3.0 + uArms; return r * 0.62 * (1.0 + 0.30 * cos(a * n + t * 0.5) + 0.12 * cos(a * n * 2.0 - t * 0.9)) + 0.07 * fbm(p * 2.0) - t * 0.20; }
  if (uGround == 6) return fbm(p * 0.85 + vec2(uSeed, t * 0.12)) * 2.3 + 0.15 * p.y - t * 0.07;
  vec2 q = p + 0.16 * vec2(sin(p.y * 3.1 + t * 0.8), sin(p.x * 2.7 - t * 0.7)); return 0.22 * (sin(q.x * 3.4 + t * 0.6) + sin(q.y * 3.9 - t * 0.5) + sin((q.x + q.y) * 2.6 + t * 0.4)) + length(q) * 0.25 - t * 0.12;
}
vec2 fold(vec2 p, float n) { float r = length(p), k = TAU / n, a = atan(p.y, p.x) + uSpin; a = abs(mod(a, k) - k * 0.5); return r * vec2(cos(a), sin(a)); }
void main() {
  float A = uSize.x / uSize.y; vec2 wide = vec2(A, 1.0), p0 = (vUv - uCenter) * wide * 2.0, p = p0; vec4 paper = texture(uPaper, vUv); float tooth = dot(paper.rgb, vec3(0.333)) / 0.925;
  // Rings go out from where he is, through everything.
  float r0 = length(p0), push = 0.0; for (int i = 0; i < 2; i++) { float age = i == 0 ? uRings.x : uRings.z, f = i == 0 ? uRings.y : uRings.w, d = r0 - age * 2.6; push += f * exp(-age * 2.4) * exp(-d * d * 26.0); }
  vec2 out_ = p0 / max(r0, 0.02); p -= out_ * push * 0.16 * uFar; p *= 1.0 - 0.035 * uHit * uFar;
  p += (vec2(fbm(p * 1.6 + uTime * 0.25), fbm(p * 1.6 + 19.0 - uTime * 0.22)) - 0.48) * 0.30 * uWarp;
  vec2 pf = uFold > 0.5 ? fold(p, uFold) : p, back = uFold > 0.5 ? pf : p, own = p0 - out_ * push * 0.05 * uFar;
  // (Folded whole, he stands in every wedge, his feet to the middle.)
  if (uWhole > 0.5) own = vec2(-pf.y, pf.x - 0.60) * uWhole;
  vec3 c = paper.rgb;
  if (uGround > 0) {
    vec4 b = band(ground(back) + uSeed * 0.13); float wash = fbm(back * 2.6 + uSeed), g = 0.80 + 0.42 * wash; vec3 w = pow(max(b.rgb, vec3(0.015)), vec3(g)) * (1.0 - 0.34 * b.a) * mix(1.0, tooth, 1.6);
    // (It floods the paper from behind him.)
    float n = fbm(p0 * 2.4 + 5.0) - 0.48, d = uFlood * 3.6 - r0 - n * 1.1, in_ = smoothstep(0.0, 0.05, d); w *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.12, d)) * step(uFlood, 0.999); c = mix(c, w, in_);
  }
  // (Over the edge of what was kept, it goes back the way it came.)
  vec2 at = 1.0 - abs(mod(back * 0.5 / wide + uCenter, 2.0) - 1.0); vec4 h = texture(uPast, at); float there = smoothstep(0.42, 0.58, h.a);
  if (there > 0.0) { vec4 b = band(h.g * 1.2 + uSeed * 0.31 + 0.1); float edge = abs(h.a - 0.5) < 0.14 ? 1.0 : 0.0; vec3 w = b.rgb * (0.74 + 0.36 * h.r) * (1.0 - 0.32 * b.a) * (0.86 + 0.28 * fbm(back * 5.0)) * mix(1.0, tooth, 1.6); c = mix(c, w * (1.0 - 0.3 * edge), there); }
  vec2 u = own * 0.5 / wide + (uWhole > 0.5 ? uHim : uCenter); vec2 split = out_ / wide * 0.006 * uHit * uFar; vec4 f = texture(uLeaf, u); f.r = texture(uLeaf, u + split).r; f.b = texture(uLeaf, u - split).b;
  float rim = 0.0; if (uRim > 0.0) { for (int i = 0; i < 12; i++) { float a = float(i) * TAU / 12.0; rim = max(rim, texture(uLeaf, u + vec2(cos(a), sin(a)) * uRim / uSize).a); } rim = smoothstep(0.35, 0.75, rim); }
  c = mix(c, paper.rgb, rim * 0.94); c = f.rgb + c * (1.0 - f.a); oColor = vec4(min(c, vec3(1.0)), 1.0);
}`;

/** On `canvas`: `draw(leaf, how)`, `leaf` being a 2D canvas with him on it and nothing behind him, `how` the scene (spell.js) and the moment. */
export function createTrip(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) throw new Error('This needs WebGL 2.');
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const program = (source) => { const p = gl.createProgram(); for (const [type, s] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]]) { const q = gl.createShader(type); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.linkProgram(p); const at = new Map(); return { p, at: (n) => { if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n)); return at.get(n); } }; };
  const past = program(PAST), last = program(LAST), blank = gl.createVertexArray();
  const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const leaf = texture(), sheet = texture(), two = [0, 1].map(() => ({ t: texture(), f: gl.createFramebuffer() })); let W = 0, H = 0, w = 0, h = 0, on = 0, tick = -1, bare = null;
  const wipe = () => { if (!W) return; for (const b of two) { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } tick = -1; };
  function fit() {
    if (canvas.width === W && canvas.height === H) return; W = canvas.width; H = canvas.height; const k = Math.min(1, 1280 / Math.max(W, H)); w = Math.round(W * k); h = Math.round(H * k);
    for (const b of two) { gl.bindTexture(gl.TEXTURE_2D, b.t); if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.t, 0); } wipe();
  }
  const load = (t, from) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); };
  function paint(q, to, x, y, set) { gl.useProgram(q.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, x, y); [[leaf, 'uLeaf'], [two[on].t, 'uPast'], [sheet, 'uPaper']].forEach(([t, n], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(q.at(n), i); }); gl.activeTexture(gl.TEXTURE0); for (const [n, v] of Object.entries(set)) { const l = q.at(n); if (l === null || v === null) continue; if (!Array.isArray(v)) gl.uniform1f(l, v); else gl[`uniform${v.length}f`](l, ...v); } gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  return {
    wipe,
    /** `time` in seconds, `center` what it all goes out from (0 to 1, up), `him` where he is, if there is one of him, and `size` how much of the page's height he takes, `hit` how hard he has just been felt, `rings` [age, force] of the last two blows, `flood` how far the paint has got (0 to 1), `far` how far gone (0 is the plain picture), `rim` in pixels. */
    draw(from, paper, how, { time, center, him, size, hit, rings, flood, far, rim }) {
      fit(); load(leaf, from); if (bare !== paper) { load(sheet, paper); bare = paper; } gl.disable(gl.BLEND);
      const common = { uSize: [W, H], uCenter: center, uTime: time, uSeed: how.knot ?? 0, uFar: far }, now = Math.floor(time * 30 + 1e-6);
      // (The echoes go by a clock of their own, 30 to the second, so that they grow no faster on a faster screen.)
      if (how.trail && far > 0) { if (tick < 0 || now < tick) tick = now - 1; for (let i = Math.min(6, now - tick); i > 0; i--) { paint(past, two[1 - on].f, w, h, { ...common, uGo: [how.grow, how.turn, ...how.drift], uTrail: how.trail, uKeep: 1 }); on = 1 - on; } tick = now; } else if (tick >= 0) wipe();
      gl.useProgram(last.p); gl.uniform1i(last.at('uGround'), far > 0 ? how.ground : 0); gl.uniform3fv(last.at('uInks'), INKS[how.inks ?? 0].flatMap(rgb));
      paint(last, null, W, H, { ...common, uFold: far > 0 ? how.fold : 0, uHim: him, uWhole: how.whole && far > 0 && him ? size : 0, uSpin: how.spin * time, uArms: how.arms ?? 1, uHit: hit, uWarp: how.warp * far, uFlood: flood, uRim: how.ground && far > 0 ? rim : 0, uRings: rings.flat() });
    },
  };
}
