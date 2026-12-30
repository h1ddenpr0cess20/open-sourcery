/**
 * The paint. Paint Guy's own (madness-engine/people/drawn/watercolor.js) is the model for all of it: a wash is a color laid over the
 * paper as pigment is, so that half of it is a tint and twice of it a shade; it pools in blotches and dries with an edge, a second
 * wash is laid over the first where the form turns from the light, and it settles into the tooth of the paper. Here the whole world
 * takes it, and a last pass (COMPOSITE) treats the picture as wet paper does: edges darken, colors bleed, the border is left bare.
 *
 * The tooth of the paper belongs to the thing painted, and never to the screen (PAGE). Grain that is laid on the screen stays put when the
 * view turns, and the world slides about beneath it like something seen through a dirty window. So nothing here that is not the page's own
 * border may be looked up by gl_FragCoord. (test/paint.test.js holds it to that.)
 */

export const NOISE = `
uniform sampler3D uNoise; uniform sampler2D uPaper;
const vec3 PAPER = vec3(0.930, 0.879, 0.783);
vec4 lump4(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(uNoise, (i + f + 0.5) / 48.0); }
float lump(vec3 p) { return lump4(p).r; }
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 pigment(vec3 c, float depth) { return PAPER * exp(log(clamp(c / PAPER, vec3(0.012), vec3(1.0))) * max(depth, 0.0)); }
`;

/** The paper's tooth, on the surface at `p` (in its own space): always about as coarse to the eye, in sizes that fade each into the next as it is walked up to. */
export const PAGE = `
const mat3 ASKEW = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60);
float foot(vec3 dx, vec3 dy) {
  // How much of the surface a pixel covers, between the longer way over it and the shorter.
  float a = dot(dx, dx), b = dot(dy, dy), c = dot(dx, dy), s = 0.5 * (a + b), r = sqrt(max(0.25 * (a - b) * (a - b) + c * c, 0.0)), far = sqrt(s + r), near = sqrt(max(s - r, 0.0));
  return max(sqrt(far * near), far * 0.55) * max(uPixel, 0.8);
}
// Two sizes of a noise, one gone over to the other. (Halfway over they cancel, in part: made up for.)
vec4 sizes(vec3 p, float unit) {
  float level = log2(max(unit, 1e-6)), l0 = floor(level), b = smoothstep(0.15, 0.85, level - l0); vec3 q = ASKEW * p * exp2(-l0); // (Askew, so that no wall or floor lies along the noise's own grid.)
  return (mix(lump4(q), lump4(q * 0.5 + 17.3), b) - 0.5) / sqrt(b * b + (1.0 - b) * (1.0 - b)) + 0.5;
}
float toothOn(vec3 p) { float f = foot(dFdx(p), dFdy(p)); vec4 a = sizes(p, f * 2.8), b = sizes(p + 5.0, f * 6.5); return clamp(0.5 + 0.95 * (a.r - 0.5) + 0.35 * (a.g - 0.5) + 0.55 * (b.r - 0.5), 0.0, 1.0); }
`;

/** What every surface shares: the painter's light, the shadow washed over it, the air between, and where the land has lost its paint. */
export const LIGHT = `
uniform vec3 uEye; uniform vec3 uSun; uniform vec3 uShade; uniform vec3 uHaze; uniform vec4 uAir; uniform float uTime; uniform float uNight;
uniform sampler2DShadow uShadow; uniform mat4 uShadowMatrix; uniform float uShadowOn; uniform sampler2D uLand; uniform float uWorld; uniform vec4 uDomain; uniform vec4 uDomainLook;
float shadowed(vec3 world, vec3 n, float wobble) {
  if (uShadowOn < 0.5) return 0.0;
  vec4 p = uShadowMatrix * vec4(world + n * 0.09 + vec3(wobble, 0.0, -wobble) * 0.55, 1.0);
  vec3 q = p.xyz * 0.5 + 0.5;
  float edge = max(abs(p.x), abs(p.y));
  if (edge > 1.0 || q.z > 1.0) return 0.0;
  float lit = 0.0; const float e = 0.00055;
  lit += texture(uShadow, vec3(q.xy + vec2(e, e * 0.4), q.z - 0.00045)); lit += texture(uShadow, vec3(q.xy + vec2(-e * 0.4, e), q.z - 0.00045));
  lit += texture(uShadow, vec3(q.xy + vec2(-e, -e * 0.4), q.z - 0.00045)); lit += texture(uShadow, vec3(q.xy + vec2(e * 0.4, -e), q.z - 0.00045));
  return (1.0 - lit * 0.25) * (1.0 - smoothstep(0.82, 1.0, edge));
}
// How much paint there is on the land at a point: 0 bare paper, 1 painted. The spell's own circle can drain it too.
float painted(vec3 world) {
  float n = lump(world * 0.23 + 5.0) * 0.6 + lump(world * 0.9) * 0.4;
  float p = texture(uLand, world.xz / uWorld + 0.5).r;
  p = smoothstep(n * 0.62, n * 0.62 + 0.16, p);
  if (uDomain.w > 0.0) {
    float d = length(world.xz - uDomain.xz) + (n - 0.5) * 5.0;
    float inside = 1.0 - smoothstep(uDomain.w - 1.6, uDomain.w, d);
    p = min(p, mix(1.0, uDomainLook.a > 0.0 ? 1.0 - inside : inside, abs(uDomainLook.a)));
  }
  return p;
}
vec3 air(vec3 color, float far, float height) {
  float thick = 1.0 - exp(-max(far - uAir.x, 0.0) * uAir.y * (0.55 + 0.45 * exp(-max(height, 0.0) * 0.03)));
  return mix(color, uHaze, clamp(thick, 0.0, uAir.z));
}
`;

export const SOLID_VERTEX = `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aMat; layout(location=4) in vec2 aUv; layout(location=5) in vec4 aBone; layout(location=6) in vec4 aWeight;
layout(location=7) in vec4 iX; layout(location=8) in vec4 iY; layout(location=9) in vec4 iZ; layout(location=10) in vec4 iTint; layout(location=11) in vec4 iMisc;
uniform mat4 uView; uniform mat4 uProjection; uniform sampler2D uBones; uniform float uTime; uniform vec4 uWind; uniform vec3 uEye; uniform vec2 uLine;
out vec3 vN; out vec3 vPage; out vec3 vRest; out vec3 vWorld; out vec3 vView; out vec2 vUv; out vec4 vCol; flat out vec4 vMat; flat out vec4 vMisc; flat out vec4 vTint;
void boneAt(int b, int row, float w, inout vec4 X, inout vec4 Y, inout vec4 Z) { if (w <= 0.0) return; X += w * texelFetch(uBones, ivec2(b * 3, row), 0); Y += w * texelFetch(uBones, ivec2(b * 3 + 1, row), 0); Z += w * texelFetch(uBones, ivec2(b * 3 + 2, row), 0); }
void main() {
  vec3 p = aPos, n = aNor.xyz; int row = int(iMisc.y + 0.5), kind = int(aMat.y + 0.5);
  vec2 uv = aUv;
  if (iMisc.y > -0.5) {
    vec4 X = vec4(0.0), Y = vec4(0.0), Z = vec4(0.0);
    boneAt(int(aBone.x), row, aWeight.x, X, Y, Z); boneAt(int(aBone.y), row, aWeight.y, X, Y, Z); boneAt(int(aBone.z), row, aWeight.z, X, Y, Z); boneAt(int(aBone.w), row, aWeight.w, X, Y, Z);
    float s = 1.0 / max(aWeight.x + aWeight.y + aWeight.z + aWeight.w, 0.001); X *= s; Y *= s; Z *= s;
    vec4 q = vec4(p, 1.0); p = vec3(dot(X, q), dot(Y, q), dot(Z, q)); n = vec3(dot(X.xyz, n), dot(Y.xyz, n), dot(Z.xyz, n));
  }
  vec4 q = vec4(p, 1.0);
  vec3 world = vec3(dot(iX, q), dot(iY, q), dot(iZ, q));
  vec3 N = normalize(vec3(dot(iX.xyz, n), dot(iY.xyz, n), dot(iZ.xyz, n)) + vec3(1e-6));
  float size = length(iX.xyz);
  // Leaves, grass and cloth give to the wind, those further from the root the more.
  if (aMat.z > 0.0 && iMisc.y < -0.5) {
    float give = aMat.z / 255.0 * uWind.z, t = uTime * 1.7 + dot(world.xz, vec2(0.21, 0.17));
    world.xz += uWind.xy * give * (0.5 + 0.35 * sin(t) + 0.15 * sin(t * 2.7 + world.y)) * size;
    world.y += 0.12 * give * sin(t * 1.9 + aUv.x * 9.0) * size;
  }
#ifdef OUTLINE
  float far = distance(world, uEye);
  world += N * clamp(far * 0.0019, 0.004, 0.028) * (0.4 + aMat.w / 255.0) * uLine.x * mix(1.0, size, 0.25);
#endif
  vec4 view = uView * vec4(world, 1.0);
  if (kind == 7) {
    // A dab of the brush, turned to the eye.
    view.xy += aUv * size; vec2 c = sign(aUv); uv = c;
  }
  if (kind == 10) {
    // A pen line along a form: as wide to the eye whichever way it is turned.
    vec4 ahead = uView * vec4(N, 0.0); vec2 side = normalize(vec2(-ahead.y, ahead.x) + 1e-5);
    float half_ = clamp(-view.z * 0.0016, 0.0035, 0.012) * size * aMat.w / 255.0; view.xy += side * (aUv.x * 2.0 - 1.0) * half_; view.z += 0.008 * (aMat.w > 128.0 ? 1.0 : 0.35);
  }
  vN = N; vPage = (aMat.y > 6.5 && aMat.y < 7.5 ? aPos + vec3(aUv, 0.0) : aPos); vRest = aPos; vWorld = world; vView = view.xyz; vUv = uv; vCol = aCol; vMat = aMat; vMisc = iMisc; vTint = iTint;
  gl_Position = uProjection * view;
}`;

/** How each kind of surface takes the paint, by number (aMat.y): [thin, thick, blotch, glaze], [edge, tooth, shade, streak], [warm, cool, ink, grain]. */
export const WASHES = [
  /* 0 cloth */ [0.62, 1.15, 0.55, 0.30, 0.45, 0.22, 0.75, 0, 0.15, 0.25, 1.0, 0.5],
  /* 1 rough cloth */ [0.70, 1.15, 0.45, 0.24, 0.45, 0.35, 0.70, 0.1, 0.2, 0.2, 1.0, 0.7],
  /* 2 skin */ [0.8, 1.1, 0.10, 0.10, 0.1, 0.12, 0.45, 0, 0, 0, 1.0, 0.3],
  /* 3 the head's painting */ [1.0, 1.0, 0.0, 0.0, 0.0, 0.12, 0.38, 0, 0, 0, 1.0, 0.3],
  /* 4 wood, leather */ [0.75, 1.25, 0.45, 0.25, 0.4, 0.3, 0.7, 0.45, 0.35, 0.15, 0.8, 0.6],
  /* 5 stone, plaster */ [0.55, 1.1, 0.75, 0.40, 0.4, 0.45, 0.75, 0, 0.35, 0.45, 0.8, 0.9],
  /* 6 metal */ [0.45, 1.3, 0.35, 0.35, 0.7, 0.15, 1.0, 0.15, 0.1, 0.4, 1.0, 0.2],
  /* 7 foliage */ [0.70, 1.2, 0.35, 0.20, 0.0, 0.3, 0.85, 0, 0.55, 0.5, 0.25, 0.5],
  /* 8 a brush stroke */ [1.0, 1.0, 0.1, 0.0, 0.0, 0.2, 0.0, 0.4, 0, 0, 0.0, 0.3],
  /* 9 a fold */ [1.5, 1.5, 0.2, 0.0, 0.0, 0.2, 0.2, 0.5, 0, 0, 0.0, 0.3],
  /* 10 ink */ [1.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0, 0, 0, 0.0, 0.1],
  /* 11 gem, glow */ [0.35, 1.2, 0.35, 0.3, 0.8, 0.05, 0.4, 0, 0, 0.2, 0.7, 0.1],
  /* 12 ground */ [0.55, 1.1, 0.75, 0.45, 0.0, 0.4, 0.75, 0, 0.5, 0.5, 0.3, 1.0],
  /* 13 paper */ [0.8, 1.3, 0.35, 0.22, 0.6, 0.35, 0.6, 0, 0.25, 0.1, 1.0, 0.6],
  /* 14 hair, fur, thatch */ [0.7, 1.2, 0.3, 0.2, 0.3, 0.2, 0.65, 0.75, 0.3, 0.2, 1.0, 0.4],
  /* 15 ghost */ [0.25, 0.9, 0.6, 0.45, 1.0, 0.2, 0.3, 0.2, 0.0, 0.4, 0.5, 0.5],
];
const F = (v) => (Number.isInteger(v) ? `${v}.0` : `${v}`);
const TABLE = [0, 4, 8].map((o, i) => `const vec4 W${i}[${WASHES.length}] = vec4[${WASHES.length}](${WASHES.map((w) => `vec4(${w.slice(o, o + 4).map(F).join(',')})`).join(',')});`).join('\n');

export const SOLID_FRAGMENT = `
in vec3 vN; in vec3 vPage; in vec3 vRest; in vec3 vWorld; in vec3 vView; in vec2 vUv; in vec4 vCol; flat in vec4 vMat; flat in vec4 vMisc; flat in vec4 vTint;
layout(location=0) out vec4 oColor; layout(location=1) out vec4 oInfo;
uniform sampler2D uBones; uniform sampler2DArray uFaces; uniform vec4 uPatch; uniform vec4 uPatchSize; uniform vec3 uMiddle; uniform vec2 uLine; uniform float uPixel; uniform float uClipY;
${NOISE}${PAGE}${LIGHT}${TABLE}
vec3 paintAt(vec2 at, float layer, vec3 skin, vec3 beard) {
  vec3 q = texture(uFaces, vec3(at, layer)).rgb; vec3 t = q * q * 1.55;
  return clamp(t * mix(beard, skin, smoothstep(0.12, 0.36, dot(t, vec3(0.3, 0.5, 0.2)))), vec3(0.006), vec3(1.0));
}
void main() {
  int kind = int(vMat.y + 0.5), row = int(vMisc.y + 0.5); bool figure = vMisc.y > -0.5;
  float seed = vMisc.x;
  vec3 at = vRest + seed * 1.37; float tooth = toothOn(vPage + seed * 1.37);
#ifdef OUTLINE
  if (kind == 7 || kind == 8 || kind == 9 || kind == 10 || kind == 15) discard;
  // The pen comes and goes.
  float pen = lump(at * 5.5) * 0.65 + lump(at * 13.0 + 7.0) * 0.35;
  if (pen < 0.34 + uLine.y) discard;
  // (Over 1: gone to look at, though it still throws its shadow.)
  float left = vMisc.z > 1.0 ? vMisc.z - 1.0 : vMisc.z; if (left > 0.0 && lump(at * 9.0 + 3.0) * 0.6 + lump(at * 23.0) * 0.4 < left * 1.15) discard;
  float bare = painted(vWorld);
  oColor = vec4(toSRGB(air(mix(vec3(0.10, 0.085, 0.09), vec3(0.12, 0.118, 0.13), 1.0 - bare), length(vView), vWorld.y)), 1.0); oInfo = vec4(0.03, 0.0, 0.0, tooth);
  return;
#else
  vec4 A = W0[kind], B = W1[kind], C = W2[kind];
  if (kind == 7) {
    float r = length(vUv), a = atan(vUv.y, vUv.x), n = lump(vec3(vUv * 2.6, seed + vCol.a * 40.0)) * 0.7 + lump(vec3(vUv * 7.0, vCol.a * 90.0)) * 0.3;
    if (r > 0.52 + 0.62 * n) discard;
  }
  if (kind == 8 || kind == 9) {
    float side = abs(vUv.y - 0.5) * 2.0, bristle = lump(vec3(vUv.y * 9.0, vUv.x * 2.2, seed)) * 0.65 + lump(vec3(vUv.y * 21.0, vUv.x * 5.0, seed)) * 0.35;
    if (side > 0.8 + 0.35 * bristle) discard;
    if (kind == 9 && bristle < 0.55 * smoothstep(0.25, 1.0, vUv.x)) discard;
  }
  vec3 N = normalize(vN); if (!gl_FrontFacing && kind != 7) N = -N;
  float slot = vMat.x;
  vec3 base = slot < 100.0 && figure ? texelFetch(uBones, ivec2(232 + int(slot + 0.5), row), 0).rgb : toLinear(vCol.rgb) * vTint.rgb;
  if (kind == 10) { oColor = vec4(toSRGB(base), 1.0); oInfo = vec4(0.03, 0.0, 0.0, tooth); return; }
  float grain = kind == 12 || kind == 5 ? 0.45 : 1.0;
  vec4 broad4 = lump4(at * 3.1 * grain + 3.0), fine4 = lump4(at * 11.0 * grain + 11.0);
  float broad = broad4.r, fine = fine4.r, grit = lump(at * 42.0);
  float blotch = broad * 0.6 + fine * 0.28 + grit * 0.12;
  vec3 V = normalize(uEye - vWorld); float facing = dot(N, V);
  float rim = facing / max(fwidth(facing), 1e-4);
  float edge = (1.0 - smoothstep(0.8, 4.5, rim)) * step(0.0, facing) * (kind == 7 || kind == 12 ? 0.0 : 1.0);
  // The light: painted, not measured. Past the turn a second wash goes on, and it stops at an edge.
  float nl = dot(N, uSun) + (fine - 0.5) * 0.42 + (broad - 0.5) * 0.25;
  float turned = 1.0 - smoothstep(-0.18, 0.62, nl), core = 1.0 - smoothstep(0.02, 0.14, nl);
  float thrown = shadowed(vWorld, N, (fine - 0.5) * 0.22);
  float dark = clamp(max(turned * 0.72 + core * 0.28, thrown * 0.92), 0.0, 1.0);
  float depth = mix(A.x, A.y, 0.5 + 0.5 * dark);
  depth *= 1.0 + A.z * 1.5 * (blotch - 0.5);
  depth += A.w * smoothstep(0.50, 0.55, broad4.g * 0.8 + fine4.g * 0.2);
  float dried = (1.0 - smoothstep(0.0, 0.05, abs(broad4.b + fine4.b * 0.25 - 0.62))) * smoothstep(0.45, 0.7, broad4.a);
  depth += A.z * 0.25 * dried + B.x * edge * 0.55 + B.y * 0.9 * (tooth - 0.5) + B.z * dark * 0.62;
  float hairs = lump(vec3(vRest.x * 90.0, vRest.y * 9.0, vRest.z * 90.0) + seed);
  depth *= mix(1.0, 0.4 + 1.2 * hairs, B.w);
  // Wet into wet: warmer here and cooler there, never one color.
  vec3 c = base;
  float w1 = smoothstep(0.46, 0.8, lump(at * 2.3 + 40.0)), w2 = smoothstep(0.46, 0.8, lump(at * 1.9 + 70.0));
  c = mix(c, c * vec3(1.22, 0.93, 0.62), C.x * w1); c = mix(c, c * vec3(0.66, 0.96, 1.20), C.y * w2);
  vec3 color;
  if (kind == 3 || kind == 2) {
    vec4 skin = texelFetch(uBones, ivec2(252, row), 0), beard = texelFetch(uBones, ivec2(253, row), 0);
    if (kind == 3) { vec3 d = normalize(vRest - uMiddle); color = PAPER * pow(paintAt(vec2(atan(d.x, d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5), skin.a, skin.rgb, beard.rgb), vec3(0.95 + 0.6 * dark + edge * 0.3)); }
    else { vec2 q = vec2(vUv.x * 0.30 + 0.013 * sin(vRest.y * 23.0), vRest.y + 0.01 * sin(vRest.y * 31.0 + vUv.x * 4.0)) / uPatchSize.xy; color = PAPER * pow(paintAt(uPatch.xy + (abs(fract(q / 4.0) * 4.0 - 2.0) - 1.0) * uPatch.zw, 0.0, skin.rgb, skin.rgb), vec3(depth + edge * 0.3)); }
  } else color = pigment(c, depth);
  // Shadow is a glaze of its own color, over whatever is there.
  color *= mix(vec3(1.0), uShade, dark * 0.75 * (kind == 8 ? 0.4 : 1.0));
  // Where the paint is lifted to the paper: the glint on metal, the light in a gem.
  if (kind == 6) color = mix(color, PAPER, 0.7 * smoothstep(0.93, 1.0, dot(reflect(-V, N), uSun) + (fine - 0.5) * 0.34));
  if (kind == 11) { float g = 0.5 + 0.5 * sin(uTime * 1.7 + seed * 7.0); color = mix(color, mix(PAPER, c, 0.25), smoothstep(0.45, 1.0, facing) * (0.55 + 0.25 * g)); color = max(color, base * 0.8 * (0.35 + uNight)); }
  if (figure) {
    // What spells have left on it.
    vec4 stain = texelFetch(uBones, ivec2(248, row), 0);
    if (stain.a > 0.0) { float m = smoothstep(1.0 - stain.a, 1.08 - stain.a * 0.9, broad4.g * 0.7 + fine4.b * 0.3 + 0.18); color = mix(color, color * pow(stain.rgb / PAPER, vec3(1.0 + 0.4 * dried)) , m); }
  }
  if (vMisc.w > 0.0) color = mix(color, PAPER * vec3(1.05), vMisc.w * (0.6 + 0.4 * tooth));
  float gone = vMisc.z > 1.0 ? vMisc.z - 1.0 : vMisc.z;
  if (gone > 0.0) {
    float n = lump(at * 9.0 + 3.0) * 0.6 + lump(at * 23.0) * 0.4;
    if (n < gone * 1.15) discard;
    color = mix(color, color * color, 1.0 - smoothstep(0.0, 0.12, n - gone * 1.15));
  }
  if (vTint.a > 0.0) color = mix(color, base, vTint.a);
  float p = painted(vWorld);
  if (figure) p = max(p, 0.92 * step(0.5, texelFetch(uBones, ivec2(251, row), 0).a)); else if (vMisc.y < -1.5) p = max(p, 0.92);
  float line = kind == 7 ? 0.0 : dark * 0.16;
  // Bare paper: an outline of itself in pencil, hatched where it would be dark.
  float hatch = smoothstep(0.55, 0.7, fract((vPage.x + vPage.y + vPage.z * 0.7) * 11.0 + fine * 0.4));
  vec3 blank = PAPER * (1.0 - line * hatch - 0.05 * dark) * (0.97 + 0.05 * tooth);
  float wet = p * (1.0 - p) * 4.0;
  color = mix(blank, color * (1.0 - 0.25 * wet), p);
  color = air(color, length(vView), vWorld.y);
  oColor = vec4(toSRGB(color), 1.0);
  oInfo = vec4(fract(seed * 0.618 + float(kind) * 0.137 + (figure ? slot * 0.071 : dot(vCol.rgb, vec3(1.3, 2.7, 0.9)) * 0.5)) * 0.9 + 0.08, C.z * (0.35 + 0.65 * (1.0 - p) + 0.0), C.w, tooth);
#endif
}`;

export const DEPTH_FRAGMENT = `in vec2 vUv; flat in vec4 vMat; flat in vec4 vMisc; in vec4 vCol; ${NOISE}
void main() { int kind = int(vMat.y + 0.5); if (kind == 8 || kind == 9 || kind == 10 || kind == 15) discard; if (vMisc.z > 0.35 && vMisc.z <= 1.0) discard; if (kind == 7 && length(vUv) > 0.62 + 0.4 * lump(vec3(vUv * 2.6, vMisc.x + vCol.a * 40.0))) discard; }`;

// ———————————————————————————————————————————————— the land

export const LAND_COMMON = `
uniform highp sampler2D uHeight; uniform float uWorld; uniform float uGrid;
float heightAt(ivec2 c) { return texelFetch(uHeight, clamp(c, ivec2(0), ivec2(int(uGrid) - 1)), 0).r; }
float height(vec2 xz) { vec2 g = (xz / uWorld + 0.5) * (uGrid - 1.0); vec2 i = floor(g), f = g - i; ivec2 c = ivec2(i); return mix(mix(heightAt(c), heightAt(c + ivec2(1, 0)), f.x), mix(heightAt(c + ivec2(0, 1)), heightAt(c + ivec2(1, 1)), f.x), f.y); }
vec3 slope(vec2 xz) { float e = uWorld / (uGrid - 1.0); return normalize(vec3(height(xz - vec2(e, 0.0)) - height(xz + vec2(e, 0.0)), 2.0 * e, height(xz - vec2(0.0, e)) - height(xz + vec2(0.0, e)))); }
`;
export const GROUND_VERTEX = `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 iPlace;
uniform mat4 uView; uniform mat4 uProjection; ${LAND_COMMON}
out vec3 vWorld; out vec3 vView;
void main() {
  vec2 xz = iPlace.xy + aPos.xz * iPlace.z; float y = height(xz) - aPos.y * iPlace.z * 0.05;
  vWorld = vec3(xz.x, y, xz.y); vec4 v = uView * vec4(vWorld, 1.0); vView = v.xyz; gl_Position = uProjection * v;
}`;
export const GROUND_FRAGMENT = `
in vec3 vWorld; in vec3 vView; layout(location=0) out vec4 oColor; layout(location=1) out vec4 oInfo;
uniform sampler2D uGround; uniform sampler2D uStains; uniform vec4 uStainAt; uniform float uPixel; ${NOISE}${PAGE}${LIGHT}${LAND_COMMON.replace('uniform float uWorld; ', '')}
void main() {
  float far = length(vView);
  vec3 N = slope(vWorld.xz);
  vec4 big = lump4(vec3(vWorld.xz * 0.055, 3.0)), mid = lump4(vec3(vWorld.xz * 0.23, 9.0)), small = lump4(vec3(vWorld.xz * 1.1, 21.0));
  // Read a little off to the side, unevenly, so that where one wash meets the next is drawn by hand.
  vec2 off = (vec2(mid.r, mid.g) - 0.5) * 4.6 + (vec2(small.r, small.g) - 0.5) * 1.5;
  vec4 g = texture(uGround, (vWorld.xz + off) / uWorld + 0.5);
  vec3 base = toLinear(g.rgb);
  float tooth = toothOn(vWorld);
  float near = 1.0 - smoothstep(14.0, 60.0, far);
  float blotch = big.r * 0.45 + mid.r * 0.35 + small.r * 0.2;
  float nl = dot(N, uSun) + (mid.g - 0.5) * 0.3;
  float turned = 1.0 - smoothstep(0.12, 0.74, nl);
  float thrown = shadowed(vWorld, N, (small.g - 0.5) * 0.55 + (mid.b - 0.5) * 0.5);
  float dark = clamp(max(turned * 0.8, thrown * 0.95), 0.0, 1.0);
  float depth = 0.72 + 0.42 * dark;
  depth *= 1.0 + 1.25 * (blotch - 0.5);
  depth += 0.20 * smoothstep(0.52, 0.56, big.g * 0.75 + mid.g * 0.25) + 0.13 * smoothstep(0.55, 0.58, mid.b * 0.8 + small.b * 0.2) * near;
  depth += 0.16 * (1.0 - smoothstep(0.0, 0.035, abs(big.b + mid.b * 0.3 - 0.66))) * smoothstep(0.4, 0.65, mid.a);
  // Strokes of a small brush, up close, along the way the ground lies.
  float blades = lump(vec3(vWorld.x * 7.0 + mid.r * 6.0, vWorld.z * 2.4, 2.0)) * 0.6 + lump(vec3(vWorld.x * 15.0, vWorld.z * 5.0 + mid.g * 5.0, 8.0)) * 0.4;
  depth += near * 0.34 * (smoothstep(0.55, 0.72, blades) - 0.25) * g.a;
  depth += 0.34 * (tooth - 0.5);
  vec3 c = base;
  c = mix(c, c * vec3(1.25, 0.98, 0.52), 0.55 * smoothstep(0.42, 0.78, big.a)); c = mix(c, c * vec3(0.62, 0.95, 1.12), 0.5 * smoothstep(0.42, 0.78, mid.a * 0.4 + big.b * 0.6));
  vec3 color = pigment(c, depth);
  color *= mix(vec3(1.0), uShade, dark * 0.8);
  vec2 s = (vWorld.xz - uStainAt.xy) / uStainAt.z + 0.5;
  if (uStainAt.w > 0.0 && all(greaterThan(s, vec2(0.0))) && all(lessThan(s, vec2(1.0)))) {
    vec4 stain = texture(uStains, s + (vec2(small.r, small.b) - 0.5) * 0.012);
    vec3 spilt = toLinear(stain.rgb); float amount = length(1.0 - spilt);
    color *= mix(vec3(1.0), spilt, uStainAt.w);
  }
  // The damp edge of the sea.
  float shore = smoothstep(1.1, 0.15, vWorld.y + (mid.r - 0.5) * 0.8); color = mix(color, color * vec3(0.72, 0.66, 0.60), shore * 0.7);
  float p = painted(vWorld), wet = p * (1.0 - p) * 4.0;
  float contour = 1.0 - smoothstep(0.0, fwidth(vWorld.y) * 1.4 + 0.004, abs(fract(vWorld.y / 2.5 + (mid.r - 0.5) * 0.25) - 0.5) * 2.5);
  float hatch = smoothstep(0.62, 0.7, fract((vWorld.x + vWorld.z * 0.6) * 1.1 + mid.g)) * dark * near;
  vec3 blank = PAPER * (0.985 - 0.13 * contour * smoothstep(160.0, 20.0, far) * step(0.35, small.b) - 0.10 * hatch - 0.05 * dark + 0.05 * (tooth - 0.5));
  color = mix(blank, color * (1.0 - 0.3 * wet), p);
  color = air(color, far, vWorld.y);
  oColor = vec4(toSRGB(color), 1.0); oInfo = vec4(0.02, 0.12, 1.0, tooth);
}`;

export const GRASS_VERTEX = `
uniform mat4 uView; uniform mat4 uProjection; uniform vec3 uCenter; uniform float uTime; uniform vec4 uWind; uniform float uSide; uniform sampler2D uGround; uniform sampler2D uLand; uniform vec4 uPush;
${LAND_COMMON}${NOISE}
out vec2 vUv; out vec3 vWorld; out vec3 vView; out vec3 vBase; flat out float vSeed; flat out float vBloom;
float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  int blade = gl_VertexID / 6, k = gl_VertexID % 6; float n = uSide; const float gap = 0.52;
  vec2 cell = vec2(float(blade % int(n)), float(blade / int(n))) - n * 0.5 + floor(uCenter.xz / gap);
  float id = dot(cell, vec2(12.9898, 78.233)), a = h11(id), b = h11(id + 1.3), c = h11(id + 2.7);
  vec2 xz = (cell + vec2(a, b)) * gap; float far = distance(xz, uCenter.xz), reach = n * gap * 0.5;
  vec4 g = texture(uGround, xz / uWorld + 0.5);
  float keep = g.a * smoothstep(reach, reach * 0.7, far) * step(0.35, texture(uLand, xz / uWorld + 0.5).r);
  float clump = lump(vec3(xz * 0.35, 4.0));
  float tall = (0.22 + 0.42 * c) * smoothstep(0.30, 0.62, clump + 0.12 * a) * step(0.4 + 0.2 * b, keep) * (0.7 + 0.6 * clump);
  vBloom = step(0.93, h11(id + 5.1)) * step(0.5, clump) * keep;
  vec2 corner = vec2(k == 1 || k == 2 || k == 4 ? 1.0 : 0.0, k == 2 || k == 4 || k == 5 ? 1.0 : 0.0);
  float y = height(xz); vec3 p = vec3(xz.x, y - 0.03, xz.y);
  float w = 0.05 + 0.10 * b; if (vBloom > 0.5) { w = 0.10; }
  vec4 v = uView * vec4(p, 1.0);
  float lean = (a - 0.5) * 0.35, gust = sin(uTime * 1.9 + dot(xz, vec2(0.23, 0.31))) * 0.10 * uWind.z;
  vec2 push = xz - uPush.xy; float near = 1.0 - smoothstep(0.0, uPush.z, length(push));
  float up = corner.y * tall * (1.0 - 0.6 * near);
  v.xyz += (uView * vec4((lean + gust + uWind.x * 0.05) * up + normalize(push + 1e-4).x * near * up, up, gust * up + normalize(push + 1e-4).y * near * up, 0.0)).xyz;
  v.x += (corner.x - 0.5) * w * mix(1.0, vBloom > 0.5 ? 1.0 : 0.25, corner.y) * step(0.01, tall);
  vUv = corner; vWorld = vec3(xz.x, y + up, xz.y); vView = v.xyz; vBase = toLinear(g.rgb); vSeed = a; gl_Position = tall < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : uProjection * v;
}`;
export const GRASS_FRAGMENT = `
in vec2 vUv; in vec3 vWorld; in vec3 vView; in vec3 vBase; flat in float vSeed; flat in float vBloom; layout(location=0) out vec4 oColor; layout(location=1) out vec4 oInfo;
${NOISE}${LIGHT}
uniform float uPixel; uniform vec3 uBlooms[4];
void main() {
  float side = abs(vUv.x - 0.5) * 2.0, n = lump(vec3(vUv.x * 5.0, vUv.y * 3.0, vSeed * 40.0));
  vec3 c = vBase * mix(vec3(0.8, 0.95, 0.9), vec3(1.05, 1.1, 0.7), vSeed);
  float depth = 0.72 + 0.8 * vUv.y * (0.45 + n);
  bool bloom = vBloom > 0.5 && vUv.y > 0.72;
  if (bloom) { vec2 q = vec2(vUv.x - 0.5, (vUv.y - 0.86) * 3.6) * 2.0; if (length(q) > 0.7 + 0.4 * n) discard; c = uBlooms[int(vSeed * 3.99)]; depth = 0.8 + 0.5 * n; }
  else if (vBloom > 0.5 ? side > 0.18 : side > 0.75 + 0.4 * n) discard;
  float thrown = shadowed(vWorld, vec3(0.0, 1.0, 0.0), 0.0);
  vec3 color = pigment(c, depth + thrown * 0.35) * mix(vec3(1.0), uShade, thrown * 0.7);
  float p = painted(vWorld); if (p < 0.5) discard;
  color = air(color, length(vView), vWorld.y);
  oColor = vec4(toSRGB(color), 1.0); oInfo = vec4(0.02, 0.0, 0.4, n);
}`;

export const WATER_VERTEX = `
uniform mat4 uView; uniform mat4 uProjection; uniform vec3 uCenter; uniform float uLevel; out vec3 vWorld; out vec4 vClip;
void main() { vec2 q = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vWorld = vec3(uCenter.x + q.x * 1500.0, uLevel, uCenter.z + q.y * 1500.0); vClip = uProjection * uView * vec4(vWorld, 1.0); gl_Position = vClip; }`;
export const WATER_FRAGMENT = `
in vec3 vWorld; in vec4 vClip; layout(location=0) out vec4 oColor;
uniform sampler2D uScene; uniform sampler2D uDepth; uniform mat4 uProjection; uniform mat4 uView; uniform vec2 uNearFar; uniform vec3 uWater; uniform vec3 uDeep; uniform vec2 uSize; uniform vec3 uSkyLow; uniform float uPixel;
${NOISE}${PAGE}${LIGHT}${LAND_COMMON.replace('uniform float uWorld; ', '')}
float eyeDepth(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x)); }
void main() {
  vec2 uv = vClip.xy / vClip.w * 0.5 + 0.5; float tooth = toothOn(vWorld), far = vClip.w, there = eyeDepth(texture(uDepth, uv).r);
  if (there < far) discard;
  float bed = max(abs(vWorld.x), abs(vWorld.z)) > uWorld * 0.5 ? -12.0 : height(vWorld.xz), deep = vWorld.y - bed;
  float t = uTime * 0.35;
  vec4 a = lump4(vec3(vWorld.x * 0.16 + t * 0.4, vWorld.z * 0.42, t * 0.5)), b = lump4(vec3(vWorld.x * 0.7 - t * 0.5, vWorld.z * 1.9, t)), big = lump4(vec3(vWorld.xz * 0.045, 2.0));
  vec3 ray = normalize(vWorld - uEye); vec3 n = normalize(vec3((a.r - 0.5) * 0.16 + (b.r - 0.5) * 0.07, 1.0, (a.g - 0.5) * 0.10 + (b.g - 0.5) * 0.05));
  vec3 r = reflect(ray, n); r.y = abs(r.y);
  // What stands on the shore, upside down and run together: marched for in the picture so far.
  vec3 seen = uSkyLow; float got = 0.0; float stepBy = 0.6; vec3 p = vWorld;
  for (int i = 0; i < 18; i++) {
    p += r * stepBy; stepBy *= 1.33; vec4 q = uProjection * uView * vec4(p, 1.0); vec2 s = q.xy / q.w * 0.5 + 0.5;
    if (q.w < 0.0 || s.x < 0.0 || s.x > 1.0 || s.y > 1.0 || s.y < 0.0) break;
    float d = eyeDepth(texture(uDepth, s).r);
    if (d < q.w && d > q.w - stepBy * 2.5 - 1.0) { seen = toLinear(textureLod(uScene, s, 1.5).rgb); got = 1.0; break; }
    if (i == 17 || d > 900.0) { seen = toLinear(textureLod(uScene, s, 2.5).rgb); got = 0.6; }
  }
  float fres = 0.25 + 0.75 * pow(1.0 - max(dot(-ray, n), 0.0), 3.0);
  vec3 c = mix(uWater, uDeep, smoothstep(0.3, 6.0, deep + (big.r - 0.5) * 3.0));
  float depth = 0.55 + 0.55 * smoothstep(0.0, 5.0, deep) + 0.7 * (big.g - 0.5) + 0.25 * smoothstep(0.5, 0.54, a.b * 0.7 + b.b * 0.3);
  vec3 color = pigment(c, depth);
  color = mix(color, color * 0.35 + seen * 0.75, fres * (0.55 + 0.25 * got));
  // Bare paper left for the light on it, in flat strokes.
  float glint = smoothstep(0.70, 0.73, a.a * 0.55 + b.a * 0.45 + 0.05 * sin(uTime + vWorld.x * 0.3)) * smoothstep(260.0, 12.0, far);
  color = mix(color, PAPER * 1.02, glint * 0.8);
  // The wash stops short of the shore, and dries there with an edge.
  float lap = deep + (b.r - 0.5) * 0.35 + 0.10 * sin(uTime * 0.9 + a.g * 7.0);
  float line = 1.0 - smoothstep(0.0, 0.10, abs(lap - 0.30)); color = mix(color, color * color * 1.1, line * 0.45);
  float foam = 1.0 - smoothstep(0.10, 0.20, lap); color = mix(color, PAPER, foam * 0.85);
  float thrown = shadowed(vWorld, vec3(0.0, 1.0, 0.0), (a.r - 0.5) * 1.6); color *= mix(vec3(1.0), uShade, thrown * 0.5);
  color *= 1.0 + 0.25 * (tooth - 0.5);
  float pt = painted(vWorld); vec3 blank = PAPER * (0.97 - 0.12 * smoothstep(0.62, 0.64, b.a)); color = mix(blank, color, pt);
  color = air(color, far, 0.0);
  oColor = vec4(toSRGB(color), 1.0);
}`;

export const SCREEN_VERTEX = `out vec2 vUv; void main() { vec2 q = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = q * 0.5 + 0.5; gl_Position = vec4(q, uFar, 1.0); }`;

/** The sky: a wash laid wet, clouds the paper left dry in it, hills behind hills. */
export const SKY_FRAGMENT = `
in vec2 vUv; layout(location=0) out vec4 oColor; layout(location=1) out vec4 oInfo;
uniform mat4 uUnproject; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uLow; uniform vec3 uGlow; uniform vec4 uCloud; uniform vec3 uHill; uniform vec4 uSunLook; uniform float uPixel; uniform float uBlank;
${NOISE}${PAGE}${LIGHT}
float fbm(vec3 p) { return lump(p) * 0.5 + lump(p * 2.1 + 3.0) * 0.27 + lump(p * 4.3 + 9.0) * 0.15 + lump(p * 9.1 + 1.0) * 0.08; }
float ridge(float a, float k, float s) { return lump(vec3(cos(a) * k, sin(a) * k, s)) * 0.6 + lump(vec3(cos(a) * k * 2.7, sin(a) * k * 2.7, s + 4.0)) * 0.28 + lump(vec3(cos(a) * k * 7.0, sin(a) * k * 7.0, s + 8.0)) * 0.12; }
void main() {
  vec4 q = uUnproject * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(q.xyz / q.w - uEye);
  float up = d.y, a = atan(d.x, d.z), tooth = toothOn(d);
  vec3 at = vec3(d.x, d.y * 1.8, d.z) * 3.0;
  float drift = uTime * 0.012;
  float run = fbm(at * 1.1 + vec3(drift, 0.0, 3.0)), pool = fbm(at * 2.3 + 20.0);
  float h = up + (run - 0.5) * 0.24;
  vec3 c = mix(uLow, uMid, smoothstep(-0.02, 0.26, h)); c = mix(c, uTop, smoothstep(0.18, 0.72, h));
  float depth = 0.85 + 0.9 * (pool - 0.5) + 0.18 * smoothstep(0.52, 0.55, fbm(at * 1.7 + 50.0));
  // Backruns: where a drop fell in the wash as it dried.
  float bloom = fbm(at * 1.3 + 80.0); depth += 0.28 * (1.0 - smoothstep(0.0, 0.02, abs(bloom - 0.56))) * smoothstep(0.5, 0.7, run);
  vec3 color = pigment(c, depth);
  float sun = dot(d, uSunLook.xyz); color = mix(color, uGlow, uSunLook.w * 0.8 * smoothstep(0.80, 1.0, sun + (run - 0.5) * 0.14));
  // Clouds: flat below, piled above, the paper's own white, with a gray wash under them.
  vec2 cp = d.xz / max(up + 0.16, 0.06); vec3 cq = vec3(cp * 0.75 + drift * 2.0, 5.0);
  float puff = fbm(cq + vec3(0.0, up * 2.0, 0.0)), below = fbm(cq + vec3(uSunLook.x, 0.3, uSunLook.z) * 0.22);
  float mask = smoothstep(uCloud.x, uCloud.x + 0.05, puff + 0.05 * (tooth - 0.5)) * smoothstep(-0.02, 0.10, up);
  float rim = (1.0 - smoothstep(0.0, 0.035, abs(puff - uCloud.x))) * smoothstep(0.0, 0.12, up);
  vec3 cloud = mix(PAPER * 1.03, pigment(uShade * 0.75, 0.95), uCloud.y * smoothstep(-0.05, 0.13, below - puff + 0.11 + 0.4 * (puff - uCloud.x)));
  color = mix(color, cloud, mask * uCloud.z); color = mix(color, color * uTop * 1.3, rim * 0.28 * uCloud.z);
  // The sun is where nothing was painted.
  float disc = smoothstep(0.99885, 0.99905, sun + (lump(d * 90.0) - 0.5) * 0.0004); color = mix(color, uNight > 0.5 ? PAPER : PAPER * vec3(1.06, 1.02, 0.92), disc);
  if (uNight > 0.02) { vec3 s = d * 95.0; float star = lump(s) * lump(s * 1.7 + 3.0); float spat = smoothstep(0.80, 0.84, star) * step(0.05, up); color = mix(color, PAPER, spat * uNight * (0.6 + 0.4 * sin(uTime * 2.0 + star * 60.0)) * (1.0 - mask)); }
  // Hills behind hills, each paler than the one before, its color run down to the foot of it.
  for (int i = 0; i < 4; i++) {
    float f = float(i), top = (0.135 - f * 0.030) * (0.35 + ridge(a, 2.2 + f * 1.3, f * 13.0 + 2.0) * 1.15) - 0.018 * f - uCloud.w * 0.02;
    float in_ = smoothstep(0.0, 0.0022, top - up);
    vec3 hill = mix(uHaze, uHill, 0.30 + 0.20 * f); float fall = clamp((top - up) * 13.0, 0.0, 1.0);
    vec3 painted_ = pigment(hill, (1.0 - 0.62 * fall) * (0.75 + 0.6 * lump(vec3(a * 9.0, up * 30.0, f)))); painted_ = mix(painted_, painted_ * hill * 1.2, (1.0 - smoothstep(0.0, 0.010, top - up)) * 0.55);
    color = mix(color, painted_, in_ * 0.92);
  }
  color = mix(color, uHaze, smoothstep(0.02, -0.06, up));
  color = mix(color, PAPER * (0.97 + 0.05 * tooth), uBlank * (0.85 + 0.15 * smoothstep(0.3, 0.6, run)));
  oColor = vec4(toSRGB(color), 1.0); oInfo = vec4(0.0, 0.0, 0.6, tooth);
}`;

// ———————————————————————————————————————————————— loose paint: drops, strokes, blooms

export const DROP_VERTEX = `
layout(location=0) in vec4 iAt; layout(location=1) in vec4 iColor; layout(location=2) in vec4 iLook; layout(location=3) in vec4 iWay;
uniform mat4 uView; uniform mat4 uProjection; out vec2 vUv; flat out vec4 vColor; flat out vec4 vLook; out vec3 vWorld;
out float vHigh; flat out float vSoft;
void main() {
  int k = gl_VertexID; vec2 q = vec2(k == 1 || k == 3 ? 1.0 : -1.0, k >= 2 ? 1.0 : -1.0);
  vec4 v = uView * vec4(iAt.xyz, 1.0); float c = cos(iLook.z), s = sin(iLook.z); vec2 p = q;
  vec3 way = (uView * vec4(iWay.xyz, 0.0)).xyz; float speed = length(way.xy);
  if (iWay.w > 0.0 && speed > 0.001) { vec2 u = way.xy / speed; p = u * q.y * (1.0 + iWay.w) + vec2(-u.y, u.x) * q.x; }
  else if (iWay.w < 0.0) { v = uView * vec4(iAt.xyz + vec3(q.x * c - q.y * s, 0.0, q.x * s + q.y * c) * iAt.w, 1.0); p = vec2(0.0); }
  else p = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  // (With a floor under it, given in place of a way to go: big washes thin out toward that, not to be cut off by the ground.)
  vHigh = iAt.y + iAt.w * (p.x * uView[1].x + p.y * uView[1].y) - (iWay.w == 0.0 && iWay.x > 0.5 ? iWay.y : -1e5); vSoft = min(1.7, iAt.w * 0.45);
  v.xy += p * iAt.w; vUv = q; vColor = iColor; vLook = iLook; vWorld = iAt.xyz; gl_Position = uProjection * v;
}`;
/** iLook: shape, seed, turn, age (0 to 1). Shapes: 0 wash, 1 drop, 2 splat, 3 stroke, 4 spark, 5 ring, 6 leaf, 7 flake, 8 smoke, 9 a zero or a one, 10 star. */
export const DROP_FRAGMENT = `
in vec2 vUv; flat in vec4 vColor; flat in vec4 vLook; in vec3 vWorld; in float vHigh; flat in float vSoft; layout(location=0) out vec4 oColor; ${NOISE}
void main() {
  int shape = int(vLook.x + 0.5); float seed = vLook.y * 37.0, age = vLook.w, r = length(vUv), an = atan(vUv.y, vUv.x), a = 0.0, dep = 1.0;
  float n = lump(vec3(vUv * 2.2, seed)) * 0.65 + lump(vec3(vUv * 6.0, seed + 5.0)) * 0.35;
  if (shape == 0) { float e = 0.55 + 0.5 * n; a = smoothstep(e, e - 0.10, r); dep = 0.55 + 0.7 * smoothstep(e - 0.32, e - 0.03, r) + 0.8 * (n - 0.5); }
  else if (shape == 1) { a = smoothstep(0.9, 0.75, r); dep = 0.7 + 0.5 * smoothstep(0.4, 0.8, r); }
  else if (shape == 2) { float arms = lump(vec3(cos(an) * 2.6, sin(an) * 2.6, seed)); float e = 0.30 + 0.62 * arms * arms * 1.6; a = smoothstep(e, e - 0.05, r); a = max(a, smoothstep(0.80, 0.83, lump(vec3(vUv * 6.5, seed + 2.0))) * step(r, 0.95)); dep = 0.75 + 0.6 * smoothstep(e - 0.2, e, r); }
  else if (shape == 3) { float b = lump(vec3(vUv.x * 7.0, vUv.y * 1.3, seed)) * 0.6 + lump(vec3(vUv.x * 18.0, vUv.y * 2.5, seed)) * 0.4; float ends = smoothstep(1.0, 0.72, abs(vUv.y)); a = step(abs(vUv.x), 0.72 + 0.3 * b) * ends * step(0.62 * smoothstep(-0.2, 1.0, vUv.y), b + 0.06); dep = 0.55 + 0.9 * b; }
  else if (shape == 4) { a = pow(max(1.0 - r, 0.0), 2.2); a = max(a, smoothstep(0.24, 0.16, r)); }
  else if (shape == 5) { float w = 0.80 + (n - 0.5) * 0.22; a = smoothstep(0.13, 0.03, abs(r - w)) * (0.45 + n); a = max(a, 0.22 * step(r, w)); dep = 0.9 + 0.5 * n; }
  else if (shape == 6) { float w = 0.42 * (1.0 - vUv.y * vUv.y); a = step(abs(vUv.x), w) * step(0.03, abs(vUv.x) + 0.02 * n); dep = 0.6 + 0.8 * n; }
  else if (shape == 7) { float k = abs(cos(an * 3.0)); a = step(r, 0.35 + 0.6 * pow(k, 6.0)); }
  else if (shape == 8) { a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9) * 0.55; dep = 0.35 + 0.8 * n; }
  else if (shape == 9) { bool one = fract(seed) > 0.5; vec2 u = vUv * vec2(1.5, 1.0); a = one ? step(abs(u.x), 0.16 + 0.05 * n) * step(abs(u.y), 0.8) : smoothstep(0.17, 0.13, abs(length(u * vec2(1.35, 0.95)) - 0.62)); }
  else { float k = pow(abs(cos(an * 2.0)), 14.0); a = max(smoothstep(0.9 * k + 0.12, 0.7 * k, r), smoothstep(0.2, 0.1, r)); }
  a *= vColor.a * smoothstep(0.0, 1.0, vHigh / max(vSoft, 1e-3) + (n - 0.5) * 0.9 * step(vHigh, 1e4)); if (a < 0.01) discard;
#ifdef GOUACHE
  oColor = vec4(toSRGB(vColor.rgb * (0.9 + 0.2 * n)), a);
#else
  oColor = vec4(mix(vec3(1.0), toSRGB(pigment(vColor.rgb, dep)) / toSRGB(PAPER), a), 1.0);
#endif
}`;

/** A stroke through the air: aRib is [x, y, z, side], [along, width, alpha, seed], color. */
export const RIBBON_VERTEX = `
layout(location=0) in vec4 aAt; layout(location=1) in vec4 aWay; layout(location=2) in vec4 aLook; layout(location=3) in vec4 aColor; uniform mat4 uView; uniform mat4 uProjection; out vec2 vUv; out vec4 vLook; out vec4 vColor;
void main() { vec4 v = uView * vec4(aAt.xyz, 1.0); vec3 w = (uView * vec4(aWay.xyz, 0.0)).xyz; vec2 s = normalize(vec2(-w.y, w.x) + 1e-5); v.xy += s * aAt.w * aLook.y; vUv = vec2(aLook.x, aAt.w); vLook = aLook; vColor = aColor; gl_Position = uProjection * v; }`;
export const RIBBON_FRAGMENT = `
in vec2 vUv; in vec4 vLook; in vec4 vColor; layout(location=0) out vec4 oColor; ${NOISE}
void main() {
  float s = vUv.y, b = lump(vec3(s * 6.0, vUv.x * 1.1, vLook.w * 31.0)) * 0.6 + lump(vec3(s * 17.0, vUv.x * 2.4, vLook.w * 31.0 + 5.0)) * 0.4, n = lump(vec3(vUv.x * 3.0, s, vLook.w * 9.0));
  float a = vLook.z; if (abs(s) > 0.72 + 0.34 * n || b < (1.0 - a) * 0.95) discard;
  float dep = 0.6 + 0.75 * b + 0.35 * smoothstep(0.55, 0.9, abs(s));
#ifdef GOUACHE
  oColor = vec4(toSRGB(vColor.rgb * (0.85 + 0.3 * b)), min(1.0, a * 1.6));
#else
  oColor = vec4(mix(vec3(1.0), toSRGB(pigment(vColor.rgb, dep)) / toSRGB(PAPER), min(1.0, a * 1.4) * vColor.a), 1.0);
#endif
}`;

/** Paint spilt on the ground, laid into a map of the ground round the fight. */
export const STAIN_FRAGMENT = `
in vec2 vUv; flat in vec4 vColor; flat in vec4 vLook; layout(location=0) out vec4 oColor; ${NOISE}
void main() {
  float r = length(vUv), an = atan(vUv.y, vUv.x), seed = vLook.y * 37.0; float arms = lump(vec3(cos(an) * 2.2, sin(an) * 2.2, seed)) * 0.7 + lump(vec3(cos(an) * 6.0, sin(an) * 6.0, seed)) * 0.3;
  float e = 0.35 + 0.6 * arms, a = smoothstep(e, e - 0.06, r); a = max(a, smoothstep(0.78, 0.80, lump(vec3(vUv * 8.0, seed))) * step(r, 0.97)); if (a < 0.01) discard;
  float dep = 0.5 + 0.55 * smoothstep(e - 0.18, e - 0.01, r) + 0.7 * (lump(vec3(vUv * 3.0, seed + 3.0)) - 0.5);
  oColor = vec4(mix(vec3(1.0), toSRGB(pigment(vColor.rgb, dep)) / toSRGB(PAPER), a * vColor.a), 1.0);
}`;
export const STAIN_VERTEX = `
layout(location=0) in vec4 iAt; layout(location=1) in vec4 iColor; layout(location=2) in vec4 iLook; uniform vec4 uStainAt; out vec2 vUv; flat out vec4 vColor; flat out vec4 vLook;
void main() { int k = gl_VertexID; vec2 q = vec2(k == 1 || k == 3 ? 1.0 : -1.0, k >= 2 ? 1.0 : -1.0); vUv = q; vColor = iColor; vLook = iLook; gl_Position = vec4(((iAt.xz + q * iAt.w - uStainAt.xy) / uStainAt.z) * 2.0, 0.0, 1.0); }`;

// ———————————————————————————————————————————————— the page

export const COMPOSITE = `
in vec2 vUv; out vec4 oColor;
uniform sampler2D uScene; uniform sampler2D uInfo; uniform sampler2D uDepth; uniform sampler2D uWet; uniform vec2 uSize; uniform vec2 uNearFar; uniform float uPixel; uniform float uTime;
uniform vec4 uPage; uniform vec4 uMood; uniform vec4 uReveal; uniform float uWetOn; uniform vec3 uGrade; uniform mat4 uUnproject; uniform vec3 uEye; uniform float uFoot; uniform float uCut;
${NOISE}${PAGE}
float eyeDepth(vec2 uv) { float z = texture(uDepth, uv).r * 2.0 - 1.0; return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x)); }
vec3 S(vec2 uv, float l) { return textureLod(uScene, uv, l).rgb; }
void main() {
  vec2 e = uPixel / uSize, px = gl_FragCoord.xy / uPixel;
  vec4 paper = texture(uPaper, px / 512.0); // (The sheet itself: for the border, and nothing inside it.)
  // Where in the world this is: the hand's unsteadiness and the drying of the washes are places there, too.
  float deep = eyeDepth(vUv); for (int k = 0; k < 4; k++) deep = min(deep, eyeDepth(vUv + vec2(k < 2 ? -3.5 : 3.5, k == 0 || k == 2 ? -3.5 : 3.5) * e)); // (By the edge of a thing, the thing's own: both sides of an edge must waver as one.)
  vec4 q0 = uUnproject * vec4(vUv * 2.0 - 1.0, 0.9, 1.0); vec3 ray = normalize(q0.xyz / q0.w - uEye), here = uEye + ray * min(deep, 1400.0);
  float unit = min(deep, 1400.0) * uFoot; vec4 slow = sizes(here, unit * 120.0), mid = sizes(here + 3.0, unit * 26.0);
  vec2 uv = vUv + ((slow.gb - 0.5) * 3.4 + (mid.gb - 0.5) * 2.2) * e * uPage.z;
  // A small brush: of four corners round here, the evenest one's color.
  vec3 best = vec3(0.0); float least = 1e9;
  for (int k = 0; k < 4; k++) {
    vec2 d = vec2(k == 0 || k == 2 ? -1.0 : 1.0, k < 2 ? -1.0 : 1.0); vec3 m = vec3(0.0), q = vec3(0.0);
    for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) { vec3 c = S(uv + d * vec2(float(i), float(j)) * e * 1.05, 0.0); m += c; q += c * c; }
    m /= 9.0; q = abs(q / 9.0 - m * m); float s = q.r + q.g + q.b; if (s < least) { least = s; best = m; }
  }
  vec3 soft = S(uv, 2.6), wide = S(uv + (slow.rg - 0.5) * e * 26.0, 4.2);
  // Wet edges run a little into what is beside them.
  vec3 c = mix(best, soft, 0.16 + 0.14 * slow.r); c = mix(c, wide, 0.07);
  // Pigment is carried to the edge of a wash, and dries there.
  vec3 gx = S(uv + vec2(1.8, 0.0) * e, 0.7) - S(uv - vec2(1.8, 0.0) * e, 0.7), gy = S(uv + vec2(0.0, 1.8) * e, 0.7) - S(uv - vec2(0.0, 1.8) * e, 0.7);
  float grad = length(gx) + length(gy); float lum = dot(c, vec3(0.3, 0.55, 0.15)), around = dot(soft, vec3(0.3, 0.55, 0.15));
  float density = 1.0 + uPage.x * min(grad * 1.05, 0.62) * smoothstep(-0.02, 0.05, around - lum + 0.03);
  vec4 info = texture(uInfo, uv); float tooth = info.a;
  density += (tooth - 0.5) * (0.35 + 0.45 * info.b) * (1.0 - lum * 0.35) + (slow.r - 0.5) * 0.13 + (slow.b - 0.5) * 0.34;
  c = toLinear(c); c = PAPER * pow(clamp(c / PAPER, vec3(0.004), vec3(1.12)), vec3(density));
  // Pencil and pen, where one thing stops before another.
  float id = info.r, ink = info.g, z = eyeDepth(uv), line = 0.0; vec2 o = e * (0.9 + 0.5 * slow.g);
  vec4 r1 = texture(uInfo, uv + vec2(o.x, 0.0)), r2 = texture(uInfo, uv + vec2(0.0, o.y)), r3 = texture(uInfo, uv - vec2(o.x, 0.0)), r4 = texture(uInfo, uv - vec2(0.0, o.y));
  float zd = abs(eyeDepth(uv + vec2(o.x, 0.0)) + eyeDepth(uv - vec2(o.x, 0.0)) - 2.0 * z) + abs(eyeDepth(uv + vec2(0.0, o.y)) + eyeDepth(uv - vec2(0.0, o.y)) - 2.0 * z);
  // (On the nearer thing's own edge, not round about it.)
  float front = min(min(eyeDepth(uv + vec2(o.x, 0.0)), eyeDepth(uv - vec2(o.x, 0.0))), min(eyeDepth(uv + vec2(0.0, o.y)), eyeDepth(uv - vec2(0.0, o.y))));
  float near = 1.0 - smoothstep(25.0, 130.0, z); float top = max(max(ink, max(r1.g, r2.g)), max(r3.g, r4.g));
  line = max(smoothstep(0.05, 0.22, zd / z * 2.2) , step(0.02, abs(r1.r - id) + abs(r2.r - id) + abs(r3.r - id) + abs(r4.r - id)) * 0.75) * top;
  float hand = mid.r * 0.55 + slow.a * 0.45; line *= smoothstep(0.36, 0.6, hand + 0.12 * tooth) * mix(0.25, 1.0, near) * uPage.y * smoothstep(0.90, 0.985, front / z);
  c = mix(c, c * vec3(0.30, 0.26, 0.28), clamp(line, 0.0, 1.0) * 0.75);
  // The wet paint thrown on the page itself: cyan, magenta, yellow taken from the light, and white laid over.
  if (uWetOn > 0.5) {
    vec2 w = vUv + (mid.gb - 0.5) * e * 7.0; vec4 q = texture(uWet, w); vec2 t = vec2(1.0) / vec2(textureSize(uWet, 0));
    vec4 qx = texture(uWet, w + vec2(t.x * 1.5, 0.0)) - texture(uWet, w - vec2(t.x * 1.5, 0.0)), qy = texture(uWet, w + vec2(0.0, t.y * 1.5)) - texture(uWet, w - vec2(0.0, t.y * 1.5));
    float g = length(qx.rgb) + length(qy.rgb), much = max(q.r, max(q.g, q.b));
    vec3 take = q.rgb * (0.75 + 0.7 * tooth) * (1.0 + 1.1 * smoothstep(0.02, 0.5, g) * (1.0 - smoothstep(0.5, 1.6, much)));
    c *= exp(-take * 1.55); c = mix(c, PAPER * 1.04, clamp(q.a * (0.85 + 0.3 * tooth), 0.0, 0.97));
  }
  c = mix(vec3(dot(c, vec3(0.25, 0.6, 0.15))), c, uMood.x) * uGrade;
  if (uCut > 0.5) {
    // Cut out, to be laid on another sheet: things are solid, and loose paint takes from what is under it as it would from the paper.
    float on = (step(0.01, id) * 2.0 + step(0.01, r1.r) + step(0.01, r2.r) + step(0.01, r3.r) + step(0.01, r4.r)) / 6.0; vec3 s = toSRGB(c), p = toSRGB(PAPER * 0.985), t = min(s / p, vec3(1.0));
    float a = clamp((1.0 - min(t.r, min(t.g, t.b)) - 0.07) / 0.93, 0.0, 1.0); oColor = mix(vec4(min(max(s - (1.0 - a) * p, vec3(0.0)), vec3(a)), a), vec4(s, 1.0), on); return;
  }
  // The border, where the painter stopped.
  vec2 m = min(vUv, 1.0 - vUv) * uSize / uPixel; float away = min(m.x, m.y);
  float rough = (texture(uPaper, px / 1400.0).g - 0.5) * 64.0 + (texture(uPaper, px / 330.0).b - 0.5) * 18.0 + (paper.r - 0.5) * 5.0;
  float inside = away - uPage.w * 26.0 + rough * uPage.w * 0.55;
  float page = uPage.w > 0.0 ? smoothstep(0.0, 2.5, inside) : 1.0; c = mix(c, c * c * 1.05, (1.0 - smoothstep(1.0, 9.0, inside)) * 0.45 * step(0.01, uPage.w));
  // Painting itself in, or washing out: from a point outward, wet edge first.
  if (uReveal.z < 1.0) {
    float d = distance((vUv - uReveal.xy) * vec2(uSize.x / uSize.y, 1.0), vec2(0.0)), n = texture(uPaper, vUv * 0.55 + 0.2).g * 0.6 + texture(uPaper, vUv * 1.7).b * 0.4;
    float f = uReveal.z * 2.3 - d - (n - 0.5) * 1.1; page *= smoothstep(0.0, 0.05, f); c = mix(c, c * c, 1.0 - smoothstep(0.0, 0.10, f));
  }
  vec3 bare = PAPER * (0.985 + 0.045 * (paper.r - 0.5)); c = mix(bare, c, page);
  // The sheet, lit from the side.
  float rise = mix(paper.a - texture(uPaper, (px + vec2(-1.3, 1.3)) / 512.0).a, tooth - texture(uInfo, uv + vec2(-1.3, 1.3) * e).a, page); c *= 1.0 + 0.16 * rise;
  c = mix(c, uReveal.w > 0.0 ? PAPER : vec3(0.02, 0.018, 0.03), abs(uReveal.w));
  c *= 1.0 - uMood.y * dot(vUv - 0.5, vUv - 0.5);
  oColor = vec4(toSRGB(c), 1.0);
}`;

// ———————————————————————————————————————————————— wet paint, moving

const FLUID_HEAD = 'in vec2 vUv; out vec4 oOut; uniform vec2 uTexel;\n';
export const FLUID = {
  push: `${FLUID_HEAD}uniform sampler2D uFrom; uniform vec4 uAt; uniform vec4 uWhat; uniform float uAspect; void main() { vec2 p = (vUv - uAt.xy) * vec2(uAspect, 1.0); float r = dot(p, p) / (uAt.z * uAt.z); oOut = texture(uFrom, vUv) + exp(-r * uAt.w) * uWhat; }`,
  splat: `${FLUID_HEAD}${NOISE}uniform sampler2D uFrom; uniform vec4 uAt; uniform vec4 uWhat; uniform float uAspect; void main() { vec2 p = (vUv - uAt.xy) * vec2(uAspect, 1.0); float r = length(p) / uAt.z, a = atan(p.y, p.x), arms = lump(vec3(cos(a) * 2.4, sin(a) * 2.4, uAt.w * 41.0)) * 0.7 + lump(vec3(cos(a) * 6.0, sin(a) * 6.0, uAt.w * 41.0)) * 0.3; float e = 0.35 + 0.85 * arms; float d = smoothstep(e, e * 0.55, r); d = max(d, smoothstep(0.80, 0.86, lump(vec3(p / uAt.z * 4.5, uAt.w * 20.0))) * step(r, 1.35) * 0.8); vec4 was = texture(uFrom, vUv); oOut = was + d * uWhat * (0.75 + 0.5 * lump(vec3(p / uAt.z * 3.0, 3.0))); oOut = min(oOut, vec4(3.0, 3.0, 3.0, 1.4)); }`,
  follow: `${FLUID_HEAD}uniform sampler2D uFrom; uniform vec4 uMoved; uniform float uScale; void main() { vec2 at = (vUv - uMoved.zw) / uScale + uMoved.xy; oOut = texture(uFrom, at) * step(abs(at.x - 0.5), 0.5) * step(abs(at.y - 0.5), 0.5); }`,
  carry: `${FLUID_HEAD}${NOISE}uniform sampler2D uFrom; uniform sampler2D uVelocity; uniform float uStep; uniform vec4 uKeep; uniform float uAspect; void main() { vec2 v = texture(uVelocity, vUv).xy; vec2 at = vUv - uStep * v * vec2(1.0 / uAspect, 1.0) * uKeep.w; float g = uKeep.z > 0.0 ? 0.65 + 0.7 * texture(uPaper, vUv * vec2(uAspect, 1.0) * 1.7).r : 1.0; vec4 q = texture(uFrom, mix(vUv, at, g)); oOut = q * vec4(vec3(uKeep.x), uKeep.y); }`,
  curl: `${FLUID_HEAD}uniform sampler2D uVelocity; void main() { float l = texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).y, r = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).y, b = texture(uVelocity, vUv - vec2(0.0, uTexel.y)).x, t = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).x; oOut = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0); }`,
  swirl: `${FLUID_HEAD}uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float uStep; uniform float uAmount; void main() { float l = texture(uCurl, vUv - vec2(uTexel.x, 0.0)).x, r = texture(uCurl, vUv + vec2(uTexel.x, 0.0)).x, b = texture(uCurl, vUv - vec2(0.0, uTexel.y)).x, t = texture(uCurl, vUv + vec2(0.0, uTexel.y)).x, c = texture(uCurl, vUv).x; vec2 f = vec2(abs(t) - abs(b), abs(l) - abs(r)); f = f / (length(f) + 1e-4) * uAmount * c; oOut = vec4(clamp(texture(uVelocity, vUv).xy + f * uStep, -6.0, 6.0), 0.0, 1.0); }`,
  gather: `${FLUID_HEAD}uniform sampler2D uVelocity; void main() { float l = texture(uVelocity, vUv - vec2(uTexel.x, 0.0)).x, r = texture(uVelocity, vUv + vec2(uTexel.x, 0.0)).x, b = texture(uVelocity, vUv - vec2(0.0, uTexel.y)).y, t = texture(uVelocity, vUv + vec2(0.0, uTexel.y)).y; oOut = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0); }`,
  press: `${FLUID_HEAD}uniform sampler2D uFrom; uniform sampler2D uGather; void main() { float l = texture(uFrom, vUv - vec2(uTexel.x, 0.0)).x, r = texture(uFrom, vUv + vec2(uTexel.x, 0.0)).x, b = texture(uFrom, vUv - vec2(0.0, uTexel.y)).x, t = texture(uFrom, vUv + vec2(0.0, uTexel.y)).x; oOut = vec4((l + r + b + t - texture(uGather, vUv).x) * 0.25, 0.0, 0.0, 1.0); }`,
  settle: `${FLUID_HEAD}uniform sampler2D uPressure; uniform sampler2D uVelocity; void main() { float l = texture(uPressure, vUv - vec2(uTexel.x, 0.0)).x, r = texture(uPressure, vUv + vec2(uTexel.x, 0.0)).x, b = texture(uPressure, vUv - vec2(0.0, uTexel.y)).x, t = texture(uPressure, vUv + vec2(0.0, uTexel.y)).x; oOut = vec4(texture(uVelocity, vUv).xy - 0.5 * vec2(r - l, t - b), 0.0, 1.0); }`,
};
