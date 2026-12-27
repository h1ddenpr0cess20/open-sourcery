/**
 * The painter: draws a frame of the world as a watercolor. The shapes go down first (solids, land, grass, sky, water, loose paint) into a
 * picture that knows where one thing stops and another starts; the last pass works that picture as wet paint on rough paper.
 */
import { createFluid } from './fluid.js';
import { createGL, INSTANCE } from './gl.js';
import { hash, inverse, lin, lookAt, ortho, perspective, times, transform, unit } from './math.js';
import * as S from './shaders.js';

export const ROWS = 72, ROW = 336, PALETTE = 232, STAIN = 248, FLAGS = 251, SKIN = 252, BEARD = 253;
const SHADOW = 2048, REACH = 34, GRASS = 128;

/** Value noise a lattice step a texel, four kinds at once, for the shaders to read. */
function noiseVolume(gl) {
  const n = 48, data = new Uint8Array(n * n * n * 4);
  let a = 7;
  for (let i = 0; i < data.length; i++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; data[i] = a >>> 24; }
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, tex);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  return tex;
}
/** The sheet: its tooth (r), two slow drifts (g, b) and its height, to be lit (a). It repeats. */
function paperSheet() {
  const n = 512, out = new Uint8Array(n * n * 4);
  const layer = (cells, seed) => { const L = new Float32Array(cells * cells); for (let i = 0; i < L.length; i++) L[i] = hash(i % cells, Math.floor(i / cells), seed); const k = cells / n; return (x, y) => { const u = x * k, v = y * k, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), at = (a, b) => L[((b + cells) % cells) * cells + ((a + cells) % cells)]; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }; };
  const fine = layer(256, 1), mid = layer(128, 2), broad = layer(48, 3), g1 = layer(8, 4), g2 = layer(20, 5), b1 = layer(8, 6), b2 = layer(24, 7), g3 = layer(64, 8), b3 = layer(64, 9);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4, t = fine(x, y) * 0.4 + mid(x, y) * 0.4 + broad(x, y) * 0.2;
    out[o] = Math.min(255, Math.max(0, (0.5 + (t - 0.5) * 1.7) * 255)); out[o + 1] = (g1(x, y) * 0.5 + g2(x, y) * 0.32 + g3(x, y) * 0.18) * 255; out[o + 2] = (b1(x, y) * 0.5 + b2(x, y) * 0.32 + b3(x, y) * 0.18) * 255;
    out[o + 3] = (mid(x, y) * 0.65 + fine(x, y) * 0.35) * 255;
  }
  return out;
}

export function createRenderer(canvas, options) {
  const ctx = createGL(canvas, options), { gl, program, texture, target, mesh, screen } = ctx;
  const noise = noiseVolume(gl), paper = texture(512, 512, 'rgba8', { data: paperSheet(), wrap: true, mips: true });
  const P = {
    solid: program('solid', S.SOLID_VERTEX, S.SOLID_FRAGMENT), outline: program('outline', S.SOLID_VERTEX, S.SOLID_FRAGMENT, '#define OUTLINE'), depth: program('depth', S.SOLID_VERTEX, S.DEPTH_FRAGMENT),
    ground: program('ground', S.GROUND_VERTEX, S.GROUND_FRAGMENT), grass: program('grass', S.GRASS_VERTEX, S.GRASS_FRAGMENT), sky: program('sky', S.SCREEN_VERTEX.replace('uFar', '0.99999'), S.SKY_FRAGMENT), water: program('water', S.WATER_VERTEX, S.WATER_FRAGMENT),
    drop: program('drop', S.DROP_VERTEX, S.DROP_FRAGMENT), light: program('gouache', S.DROP_VERTEX, S.DROP_FRAGMENT, '#define GOUACHE'), ribbon: program('ribbon', S.RIBBON_VERTEX, S.RIBBON_FRAGMENT), ribbonLight: program('gouache ribbon', S.RIBBON_VERTEX, S.RIBBON_FRAGMENT, '#define GOUACHE'),
    stain: program('stain', S.STAIN_VERTEX, S.STAIN_FRAGMENT), page: program('page', S.SCREEN_VERTEX.replace('uFar', '0.0'), S.COMPOSITE),
  };
  const sampler3 = { tex: noise, unit: 14, target: gl.TEXTURE_3D }, sheet = { tex: paper.tex, unit: 15 };
  const bones = texture(ROW, ROWS, 'rgba32f', { linear: false }), boneData = new Float32Array(ROW * ROWS * 4), rows = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i), dirty = new Set();
  const shadowMap = texture(SHADOW, SHADOW, 'depth', { compare: true }), shadowTarget = target([], shadowMap);
  const stains = texture(1024, 1024), stainTarget = target([stains]);
  stainTarget.bind(); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  let faces = null, size = { w: 0, h: 0, ratio: 1 }, main, over, bare, sceneColor, info, depth, half, halfTarget, land = null, quality = 1;
  const fluid = createFluid(ctx, () => ({ uNoise: sampler3, uPaper: sheet }));

  function resize(w, h, ratio) {
    const W = Math.max(16, Math.round(w * ratio * quality)), H = Math.max(16, Math.round(h * ratio * quality));
    if (W === size.w && H === size.h) return;
    for (const t of [main, over, bare, sceneColor, info, depth, half, halfTarget]) t?.free();
    canvas.width = W; canvas.height = H;
    size = { w: W, h: H, ratio: ratio * quality };
    sceneColor = texture(W, H, 'rgba8', { mips: true }); info = texture(W, H, 'rgba8', { linear: false }); depth = texture(W, H, 'depth', { linear: false });
    half = texture(W >> 1, H >> 1, 'rgba8', { mips: true });
    main = target([sceneColor, info], depth); over = target([sceneColor], depth); bare = target([sceneColor]); halfTarget = target([half]);
    fluid.resize(W / H);
  }

  // ———————————————————————————————————————————————— moving things, gathered each frame
  const queue = new Map();
  /** Room for one more instance of `m` this frame: gives the array and where in it to write (math.js's `place`). */
  function instance(m) {
    let q = queue.get(m);
    if (!q) { q = { data: new Float32Array(8 * INSTANCE), n: 0, batch: m.batch(8) }; queue.set(m, q); }
    if ((q.n + 1) * INSTANCE > q.data.length) { const d = new Float32Array(q.data.length * 2); d.set(q.data); q.data = d; }
    return [q.data, q.n++ * INSTANCE];
  }

  // ———————————————————————————————————————————————— loose paint
  const MAX = 4096, quads = { drops: new Float32Array(MAX * 16), lights: new Float32Array(MAX * 16), splats: new Float32Array(256 * 16) };
  const counts = { drops: 0, lights: 0, splats: 0 };
  const quadBuffer = gl.createBuffer(), quadArray = gl.createVertexArray();
  gl.bindVertexArray(quadArray); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer); gl.bufferData(gl.ARRAY_BUFFER, MAX * 64, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);
  function quadsOf(kind, p, r, color, alpha, shape, seed, turn, age, way = null, stretch = 0) {
    const n = counts[kind], a = quads[kind];
    if ((n + 1) * 16 > a.length) return;
    a.set([p[0], p[1], p[2], r, color[0], color[1], color[2], alpha, shape, seed, turn, age, way?.[0] ?? 0, way?.[1] ?? 0, way?.[2] ?? 0, stretch], n * 16);
    counts[kind]++;
  }
  function drawQuads(kind) {
    if (!counts[kind]) return;
    gl.bindVertexArray(quadArray); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, quads[kind], 0, counts[kind] * 16);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, counts[kind]);
    counts[kind] = 0;
  }
  const RIB = 12000, ribs = [{ a: new Float32Array(RIB * 16), n: 0 }, { a: new Float32Array(RIB * 16), n: 0 }], ribBuffer = gl.createBuffer(), ribArray = gl.createVertexArray();
  gl.bindVertexArray(ribArray); gl.bindBuffer(gl.ARRAY_BUFFER, ribBuffer); gl.bufferData(gl.ARRAY_BUFFER, RIB * 64, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); }
  gl.bindVertexArray(null);
  /** A brush stroke through the air along `points`, `width(t)` wide; `alpha(t)` how much paint is on it; `light` in white-bodied paint. */
  function ribbon(points, { width = () => 0.1, alpha = () => 1, color = [0.1, 0.1, 0.1], seed = 0, light = false } = {}) {
    const q = ribs[light ? 1 : 0], n = points.length;
    if (n < 2 || (q.n + (n - 1) * 6) > RIB) return;
    let along = 0; const L = points.map((p, i) => (along += i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1], p[2] - points[i - 1][2]) : 0));
    const put = (i, side) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], p = points[i], t = i / (n - 1); q.a.set([p[0], p[1], p[2], side, b[0] - a[0], b[1] - a[1], b[2] - a[2], 0, L[i] * 1.6, width(t), alpha(t), seed, color[0], color[1], color[2], 1], q.n * 16); q.n++; };
    for (let i = 0; i < n - 1; i++) { put(i, -1); put(i + 1, -1); put(i + 1, 1); put(i, -1); put(i + 1, 1); put(i, 1); }
  }

  // ———————————————————————————————————————————————— the land's own mesh
  const patch = (() => {
    const n = 32, v = [], idx = [], at = (i, j) => j * (n + 1) + i;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(i / n, 0, j / n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
    // (A skirt, so that a fine patch beside a coarse one shows no crack.)
    const edge = (list) => { for (let k = 0; k < list.length - 1; k++) { const [a, b] = [list[k], list[k + 1]], o = v.length / 3; v.push(v[a * 3], 1, v[a * 3 + 2], v[b * 3], 1, v[b * 3 + 2]); idx.push(a, o, b, b, o, o + 1, a, b, o, b, o + 1, o); } };
    const R = Array.from({ length: n + 1 }, (_, i) => i); edge(R.map((i) => at(i, 0))); edge(R.map((i) => at(i, n))); edge(R.map((i) => at(0, i))); edge(R.map((i) => at(n, i)));
    const vao = gl.createVertexArray(), a = gl.createBuffer(), b = gl.createBuffer(), i = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, 512 * 16, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { draw(list) { const d = new Float32Array(list.flat()); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, list.length); } };
  })();
  /** The land as patches, finer the nearer the eye, those behind it left out. */
  function patches(eye, planes) {
    const out = [], W = land.world;
    const go = (x, z, s) => {
      const cx = x + s / 2, cz = z + s / 2, r = s * 0.75 + 60;
      if (planes.some(([a, b, c, d]) => a * cx + b * 20 + c * cz + d < -r)) return;
      const d = Math.max(Math.abs(eye[0] - cx) - s / 2, Math.abs(eye[2] - cz) - s / 2, 0);
      if (s > 50 && d < s * 1.15) { const h = s / 2; go(x, z, h); go(x + h, z, h); go(x, z + h, h); go(x + h, z + h, h); } else if (out.length < 512) out.push([x, z, s, 0]);
    };
    go(-W / 2, -W / 2, W);
    return out;
  }

  // ———————————————————————————————————————————————— the picture
  let last = null;
  const project = (p) => { if (!last) return null; const [x, y, , w] = transform(last.viewProjection, p); return w > 0.05 ? { x: x / w / 2 + 0.5, y: y / w / 2 + 0.5, w, size: last.projection[5] / w } : null; };

  function draw(scene) {
    const { camera, look, time, dt, statics = [], focus = camera.at, page = {}, wind = [0.6, 0.2, 1], water = 0 } = scene;
    const near = 0.15, far = 1500, view = lookAt(camera.eye, camera.at, camera.up ?? [0, 1, 0]), aspect = size.w / size.h, projection = camera.projection ?? perspective(aspect < 1.15 && !camera.exact ? 2 * Math.atan(Math.tan(camera.fov / 2) * Math.min(1.75, 1.15 / aspect)) : camera.fov, aspect, near, far), viewProjection = times(projection, view), sun = unit(look.sun);
    const was = scene.void ? null : project(focus); last = { view, projection, viewProjection, eye: camera.eye };
    if (!scene.void) { const now = project(focus); if (was && now) fluid.follow(was, now, was.w / now.w); fluid.step(dt, page.wet); }
    for (const r of dirty) bones.update(boneData.subarray(r * ROW * 4, (r + 1) * ROW * 4), 0, r, ROW, 1);
    dirty.clear();
    // The light's own view, moved in whole texels so that shadows hold still.
    const lightView = lookAt([sun[0] * 90, sun[1] * 90, sun[2] * 90], [0, 0, 0]), c = transform(lightView, focus), t = (REACH * 2) / SHADOW;
    const lightProjection = times(ortho(REACH, 1, 260), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -Math.round(c[0] / t) * t, -Math.round(c[1] / t) * t, -c[2] - 130, 1]), shadowMatrix = times(lightProjection, lightView);
    const batches = [];
    for (const [m, q] of queue) { if (!q.n) continue; q.batch.set(q.data, q.n); batches.push([m, q.batch]); q.n = 0; }
    const lit = {
      uNoise: sampler3, uPaper: sheet, uEye: camera.eye, uSun: sun, uShade: lin(look.shade), uHaze: lin(look.haze), uAir: [look.clear ?? 22, look.air ?? 0.0042, look.most ?? 0.93, 0], uTime: time, uNight: look.night ?? 0,
      uShadow: { tex: shadowMap.tex, unit: 13 }, uShadowMatrix: shadowMatrix, uShadowOn: look.shadows === false ? 0 : 1, uLand: { tex: land?.paint.tex ?? paper.tex, unit: 12 }, uWorld: land?.world ?? 1e6, uDomain: scene.domain?.at ?? [0, 0, 0, 0], uDomainLook: scene.domain?.look ?? [0, 0, 0, 0], uPixel: size.ratio, uWind: [wind[0], wind[1], wind[2], 0],
    };
    const eyes = { uView: view, uProjection: projection, uBones: { tex: bones.tex, unit: 11 } };
    const solids = { ...lit, ...eyes, uFaces: { tex: faces, unit: 10, target: gl.TEXTURE_2D_ARRAY }, uPatch: scene.paint?.patch ?? [0, 0, 0, 0], uPatchSize: scene.paint?.size ?? [1, 1, 0, 0], uMiddle: scene.paint?.middle ?? [0, 0, 0], uLine: [look.line ?? 1, look.worn ?? 0] };
    const ground = land ? { uHeight: { tex: land.height.tex, unit: 9 }, uGround: { tex: land.ground.tex, unit: 8 }, uGrid: land.grid } : {};

    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    // Shadows.
    if (look.shadows !== false) {
      shadowTarget.bind(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE);
      P.depth.use().set({ ...lit, ...eyes, uView: lightView, uProjection: lightProjection });
      for (const [m, b] of batches) if (m.shadow !== false) b.draw();
      for (const s of statics) if (s.shadow) s.batch.draw();
    }
    // The shapes.
    main.bind(); gl.clearColor(1, 1, 1, 1); gl.clearBufferfv(gl.COLOR, 0, [0.9, 0.88, 0.84, 1]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    P.solid.use().set(solids);
    for (const [, b] of batches) b.draw();
    for (const s of statics) s.batch.draw();
    if ((look.line ?? 1) > 0) {
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      P.outline.use().set(solids);
      for (const [m, b] of batches) if (m.outline) b.draw();
      for (const s of statics) if (s.outline) s.batch.draw();
      gl.disable(gl.CULL_FACE);
    }
    if (land && !scene.void) {
      const vp = viewProjection, planes = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { const p = [0, 4, 8, 12].map((k) => vp[k + 3] + a * vp[k] + b * vp[k + 1]), l = Math.hypot(p[0], p[1], p[2]); return p.map((v) => v / l); });
      P.ground.use().set({ ...lit, ...eyes, ...ground, uStains: { tex: stains.tex, unit: 7 }, uStainAt: scene.stains ?? [0, 0, 1, 0] });
      patch.draw(patches(camera.eye, planes));
      if (scene.grass !== false) {
        const n = Math.round(GRASS * (scene.grass ?? 1));
        P.grass.use().set({ ...lit, ...eyes, ...ground, uCenter: scene.meadow ?? focus, uSide: n, uPush: [...(scene.push ?? [0, 0]), 0.9, 0], uBlooms0: 0 });
        gl.uniform3fv(gl.getUniformLocation(P.grass.p, 'uBlooms'), (look.blooms ?? ['#e8b93a', '#d8564a', '#f3ead8', '#7a6fb8']).flatMap(lin));
        gl.bindVertexArray(ctx.empty); gl.drawArrays(gl.TRIANGLES, 0, n * n * 6);
      }
    }
    P.sky.use().set({ ...lit, uUnproject: inverse(viewProjection), uTop: lin(look.top), uMid: lin(look.mid), uLow: lin(look.low), uGlow: lin(look.glow), uCloud: [look.cloud ?? 0.52, look.gray ?? 0.6, look.clouds ?? 1, look.sink ?? 0], uHill: lin(look.hill), uSunLook: [...sun, look.sunny ?? 0.6], uBlank: look.blank ?? 0 });
    screen();
    // Water, with the picture so far upside down in it.
    if (land && water !== null && !scene.void) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, main.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, halfTarget.fbo);
      gl.blitFramebuffer(0, 0, size.w, size.h, 0, 0, half.w, half.h, gl.COLOR_BUFFER_BIT, gl.LINEAR); half.mip();
      bare.bind(); gl.disable(gl.DEPTH_TEST);
      P.water.use().set({ ...lit, ...eyes, ...ground, uScene: { tex: half.tex, unit: 0 }, uDepth: { tex: depth.tex, unit: 1 }, uCenter: camera.eye, uLevel: water, uNearFar: [near, far], uWater: lin(look.water), uDeep: lin(look.deep), uSkyLow: lin(look.low), uSize: [size.w, size.h] });
      screen(); gl.enable(gl.DEPTH_TEST);
    }
    // Loose paint.
    over.bind(); gl.enable(gl.BLEND); gl.depthMask(false);
    gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    const loose = { ...lit, ...eyes };
    P.drop.use().set(loose); drawQuads('drops');
    const strokes = (p, q) => { if (!q.n) return; p.use().set(loose); gl.bindVertexArray(ribArray); gl.bindBuffer(gl.ARRAY_BUFFER, ribBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.a, 0, q.n * 16); gl.drawArrays(gl.TRIANGLES, 0, q.n); q.n = 0; };
    strokes(P.ribbon, ribs[0]);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    P.light.use().set(loose); drawQuads('lights');
    strokes(P.ribbonLight, ribs[1]);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    sceneColor.mip();
    // The page.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, size.w, size.h);
    P.page.use().set({
      uNoise: sampler3, uPaper: sheet, uScene: { tex: sceneColor.tex, unit: 0 }, uInfo: { tex: info.tex, unit: 1 }, uDepth: { tex: depth.tex, unit: 2 }, uWet: { tex: fluid.tex?.tex ?? paper.tex, unit: 3 }, uSize: [size.w, size.h], uNearFar: [near, far], uPixel: size.ratio, uTime: time, uUnproject: inverse(viewProjection), uEye: camera.eye, uFoot: (2 / projection[5] / size.h) * Math.max(size.ratio, 0.8),
      uPage: [page.edges ?? 0.95, page.pencil ?? 0.8, page.wobble ?? 1, page.border ?? 0.6], uMood: [page.color ?? 1, page.vignette ?? 0.12, 0, 0], uReveal: page.reveal ?? [0.5, 0.5, 1, 0], uWetOn: fluid.on && fluid.busy && !scene.void ? 1 : 0, uGrade: page.grade ?? [1, 1, 1], uCut: page.cut ? 1 : 0,
    });
    screen();
  }

  /** Lays the splats waiting into the map of stained ground at `[x, z, size]`. */
  function stain(at) {
    if (!counts.splats) return;
    stainTarget.bind(); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    P.stain.use().set({ uNoise: sampler3, uPaper: sheet, uStainAt: at }); drawQuads('splats'); gl.disable(gl.BLEND);
  }

  return {
    ctx, gl, fluid, instance, project, ribbon, resize, draw, stain,
    mesh(data, { outline = false, shadow = true } = {}) { return Object.assign(mesh(data), { outline, shadow }); },
    get size() { return size; },
    set quality(v) { quality = v; size = { ...size, w: 0 }; }, get quality() { return quality; },
    drop: (...a) => quadsOf('drops', ...a), light: (...a) => quadsOf('lights', ...a), splat: (p, r, color, alpha = 1) => quadsOf('splats', p, r, color, alpha, 0, Math.random(), 0, 0),
    clearStains() { stainTarget.bind(); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
    /** A row of the bones' table for one figure: its 3×4 matrices, palette and marks. */
    row() { const r = rows.pop(); if (r === undefined) throw new Error('no room for another figure'); boneData.fill(0, r * ROW * 4, (r + 1) * ROW * 4); return { r, data: boneData.subarray(r * ROW * 4, (r + 1) * ROW * 4), touch: () => dirty.add(r), free: () => rows.push(r) }; },
    get room() { return rows.length; },
    setFaces(layers, w, h) {
      faces = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, faces);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, w, h, layers.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      layers.forEach((l, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, l));
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    },
    /** The land: heights (grid × grid floats over `world` meters), ground color (rgb, and how much grass), and how painted it is. */
    setLand({ world, grid, heights, ground, groundSize, paint, paintSize }) {
      land = { world, grid, height: texture(grid, grid, 'r32f', { data: heights, linear: false }), ground: texture(groundSize, groundSize, 'rgba8', { data: ground, mips: true }), paint: texture(paintSize, paintSize, 'r8', { data: paint }) };
    },
    repaint(data) { land.paint.update(data); },
    get land() { return land; },
  };
}
