/**
 * Clothes for Paint Guy: each piece is built round him as he stands at rest, and moves as the skin nearest it does. The colors are the
 * palette's (figure.js's SLOTS), so one robe is a wizard's, a monk's or a founder's.
 */
import { clamp, smooth } from '../paint/math.js';
import { Form, K } from '../paint/form.js';
import { FIRST, hung } from './drape.js';
import { bodyData, boneIndex, slotOf } from './figure.js';

const TAU = Math.PI * 2, B = (n) => boneIndex.get(n);
/** Skins form `f` as the body nearest it (only where `from(slot, y)` says), mixing toward `toward(p)` ([bone, share]). */
function sew(f, from = null, toward = null) {
  const { count, position, bone, weight, mat } = bodyData()[1], arm = [], still = [];
  // (Only sleeves, `f.sleeves` in the form, go with a forearm or a hand, and they with nothing else; a skirt hangs beside those, and does not.)
  for (let v = 0; v < count; v++) if (mat[v * 4 + 1] < 7 && (!from || from(mat[v * 4], position[v * 3 + 1]))) { if (HANDS.has(bone[v * 4]) || (SHOULDERS.has(bone[v * 4]) && Math.abs(position[v * 3]) > 0.13)) arm.push(v); if (!HANDS.has(bone[v * 4]) && !(SHOULDERS.has(bone[v * 4]) && position[v * 3 + 1] < 1.24)) still.push(v); }
  for (let i = 0; i < f.count; i++) {
    if (f.fixed?.has(i)) continue;
    const x = f.P[i * 3], y = f.P[i * 3 + 1], z = f.P[i * 3 + 2], best = [];
    for (const v of f.sleeves && i >= f.sleeves[0] && i < f.sleeves[1] ? arm : still) { const d = (position[v * 3] - x) ** 2 + (position[v * 3 + 1] - y) ** 2 + (position[v * 3 + 2] - z) ** 2; if (best.length < 10) { best.push([d, v]); if (best.length === 10) best.sort((a, b) => a[0] - b[0]); } else if (d < best[9][0]) { let j = 9; while (j > 0 && best[j - 1][0] > d) { best[j] = best[j - 1]; j--; } best[j] = [d, v]; } }
    const sum = new Map(); let all = 0;
    for (const [d, v] of best) { const w = 1 / (d + 2e-4); for (let k = 0; k < 4; k++) { const q = (weight[v * 4 + k] / 255) * w; if (q) { sum.set(bone[v * 4 + k], (sum.get(bone[v * 4 + k]) ?? 0) + q); all += q; } } }
    for (const [k, v] of sum) sum.set(k, v / all);
    // (Sleeves go with his arms and with nothing else.)
    const t = f.sleeves && i >= f.sleeves[0] && i < f.sleeves[1] ? null : toward?.([x, y, z]);
    if (t) { for (const [k, v] of sum) sum.set(k, v * (1 - t[1])); sum.set(t[0], (sum.get(t[0]) ?? 0) + t[1]); }
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), total = top.reduce((s, [, w]) => s + w, 0);
    for (let k = 0; k < 4; k++) { f.B[i * 4 + k] = top[k]?.[0] ?? 0; f.W[i * 4 + k] = (top[k]?.[1] ?? 0) / total; }
  }
  return f;
}
/**
 * Lets out what is between points `from` and `to` of form `f` till it lies `room` outside him as he stands at rest (`arms`: outside his arms, and not the rest of him).
 * `below`, `over`: only between those heights.
 */
function fit(f, room, { from = 0, to = f.count, arms = false, below = 9, over = 0 } = {}) {
  const { count, position: P, normal: N, bone, mat } = bodyData()[1], near = []; for (let v = 0; v < count; v++) if (mat[v * 4 + 1] < 7 && (arms ? HANDS.has(bone[v * 4]) || SHOULDERS.has(bone[v * 4]) : !HANDS.has(bone[v * 4]) && !(SHOULDERS.has(bone[v * 4]) && P[v * 3 + 1] < 1.2))) near.push(v);
  for (let i = from; i < to; i++) { if (f.P[i * 3 + 1] > below || f.P[i * 3 + 1] < over) continue; for (let go = 0; go < 4; go++) {
    const x = f.P[i * 3], y = f.P[i * 3 + 1], z = f.P[i * 3 + 2], best = []; for (const v of near) { const d = (P[v * 3] - x) ** 2 + (P[v * 3 + 1] - y) ** 2 + (P[v * 3 + 2] - z) ** 2; if (best.length < 5) { best.push([d, v]); if (best.length === 5) best.sort((a, b) => a[0] - b[0]); } else if (d < best[4][0]) { let j = 4; while (j > 0 && best[j - 1][0] > d) { best[j] = best[j - 1]; j--; } best[j] = [d, v]; } }
    let off = 0, all = 0; const n = [0, 0, 0]; for (const [d, v] of best) { const w = 1 / (d + 1e-4), m = [N[v * 3] / 127, N[v * 3 + 1] / 127, N[v * 3 + 2] / 127]; off += w * ((x - P[v * 3]) * m[0] + (y - P[v * 3 + 1]) * m[1] + (z - P[v * 3 + 2]) * m[2]); for (let k = 0; k < 3; k++) n[k] += m[k] * w; all += w; }
    off /= all; if (off >= room - 1e-3) break; const l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) f.P[i * 3 + k] += (n[k] / l) * (room - off);
  } }
  return f;
}
/** Has what is between points `from` and `to` of form `f` (all of it, if not said), below `top`, hang on the panels round his hips (drape.js). `whole`: as one stiff thing. */
function hang(f, { from = 0, to = f.count, top = 0.985, whole = false } = {}) {
  let mid = null; if (whole) { mid = [0, 0, 0]; for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) mid[k] += f.P[i * 3 + k] / (to - from); }
  for (let i = from; i < to; i++) { const [x, y, z] = mid ?? [f.P[i * 3], f.P[i * 3 + 1], f.P[i * 3 + 2]]; if (y > top) continue; const on = hung(x, y, z, B('hips')).sort((a, b) => b[1] - a[1]).slice(0, 4), all = on.reduce((s, [, w]) => s + w, 0); for (let k = 0; k < 4; k++) { f.B[i * 4 + k] = on[k]?.[0] ?? 0; f.W[i * 4 + k] = (on[k]?.[1] ?? 0) / all; } }
  return f;
}
const SHOULDERS = new Set(['armL', 'armR'].map(B)), HANDS = new Set(['L', 'R'].flatMap((S) => ['fore', 'hand', ...['thumb', 'index', 'middle', 'ring', 'pinky'].flatMap((n) => [`${n}1`, `${n}2`, `${n}3`])].map((n) => B(n + S))));
const slot = (f, name, kind = K.cloth) => f.slot(slotOf(name)).kind(kind);
const folds = (n, deep, seed = 0) => (a, t) => 1 + deep * t * (Math.sin(a * n + seed) * 0.6 + Math.sin(a * (n * 2 + 1) + seed * 2) * 0.4);

const PIECES = {
  /** A robe to the ankles, its sleeves wide, a band of trim round its hem. */
  robe(f, { hem = 0.13, wide = 0.31, sleeve = 0.10, trim = true, open = false } = {}) {
    slot(f, 'robe').lathe([[wide, hem], [wide * 0.96, hem + 0.12], [wide * 0.82, 0.45], [0.215, 0.72], [0.178, 0.95], [0.172, 1.02]], 30, { deep: 0.80, wave: (a, t) => folds(7, 0.075)(a, 1 - t) });
    f.lathe([[0.172, 1.0], [0.178, 1.12], [0.192, 1.24], [0.196, 1.33], [0.160, 1.405], [0.075, 1.455]], 22, { deep: 0.74 });
    if (trim) slot(f, 'trim').lathe([[wide * 1.02, hem - 0.012], [wide * 1.01, hem + 0.045]], 30, { deep: 0.80, wave: (a) => folds(7, 0.075)(a, 1) });
    slot(f, 'robe', K.fold); for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.33 + 0.1 * Math.sin(i * 7), l = 0.30 + 0.28 * ((i * 5) % 4) / 4, w = (y) => wide * (1.0 - 0.30 * clamp((y - hem) / 0.75)) * 1.012, q = (y, b) => { const r = w(y) * folds(7, 0.075)(a + b, 1 - (y - hem) / 0.89); return [Math.sin(a + b) * r, y, Math.cos(a + b) * r * 0.80]; }; f.stroke(q(hem + 0.06, 0), q(hem + 0.06 + l, 0.03), 0.030, [Math.sin(a), 0, Math.cos(a)]); }
    if (open) { const rows = [[wide, hem], [wide * 0.96, hem + 0.12], [wide * 0.82, 0.45], [0.215, 0.72], [0.178, 0.95], [0.178, 1.12], [0.192, 1.24], [0.196, 1.33]], last = 5; slot(f, 'trim').sheet((u, v) => { const y = hem + 0.03 + v * (1.33 - hem - 0.03), k = Math.max(1, rows.findIndex((q) => q[1] >= y)), t = (y - rows[k - 1][1]) / (rows[k][1] - rows[k - 1][1]), a = (u - 0.5) * (0.62 - 0.12 * v), low = y < 1.0, r = (rows[k - 1][0] + (rows[k][0] - rows[k - 1][0]) * t) * (low ? folds(7, 0.075)(a, 1 - (Math.min(k - 1 + t, last) / last)) : 1) + 0.008; return [Math.sin(a) * r, y, Math.cos(a) * r * (low ? 0.80 : 0.80 - 0.06 * Math.min(1, (y - 1) / 0.12))]; }, 8, 30); }
    const first = f.count;
    for (const m of [1, -1]) {
      slot(f, 'robe').tube([[0.145 * m, 1.385, -0.015], [0.185 * m, 1.30, -0.016], [0.205 * m, 1.19, -0.018], [0.225 * m, 1.09, -0.016], [0.233 * m, 0.99, 0], [0.243 * m, 0.895, 0.012]], [0.066, 0.075, 0.070, 0.074, sleeve * 0.86, sleeve], { sides: 10, cap: false });
      if (trim) slot(f, 'trim').tube([[0.2415 * m, 0.912, 0.010], [0.2445 * m, 0.884, 0.013]], [sleeve * 1.015, sleeve * 1.04], { sides: 10, cap: false });
    }
    f.sleeves = [first, f.count]; fit(f, 0.012, { to: first, over: 0.98 }); fit(f, 0.010, { from: first, arms: true });
    return sew(f, (s, y) => s !== 0 || y < 1.0, ([, y]) => (y < 1.0 ? [B('hips'), 0.6] : [B('chest'), 0])) && hang(f, { to: first });
  },
  belt(f, { y = 1.0, buckle = true, sash = false } = {}) {
    slot(f, 'leather', K.wood).lathe([[0.176, y - 0.022], [0.184, y], [0.176, y + 0.022]], 22, { deep: 0.78 });
    if (buckle) slot(f, 'metal', K.metal).at([0, y, 0.146], null, (q) => q.box(0.05, 0.045, 0.014, { foot: false, wob: 0.05 }));
    const own = f.count; if (sash) slot(f, 'trim').sheet((u, v) => [0.07 + (u - 0.5) * 0.07, y - 0.02 - v * 0.46, 0.15 + 0.045 * v + 0.01 * Math.sin(v * 9)], 2, 7);
    return hang(sew(f, (s) => s === 1 || s === 2, () => [B('hips'), 0.7]), { from: own });
  },
  /** The hat: a wide brim that will not lie flat, a crown that gave up halfway. */
  wizardHat(f, { tall = 0.52, brim = 0.30, stars = false, sharp = false } = {}) {
    const at = [0, 1.708, 0.012];
    f.push().move(...at).turn(-0.10, 0, 0.03);
    slot(f, 'hat').bone(B('head'));
    f.lathe([[brim, 0.012], [brim * 0.98, 0.022], [0.17, 0.030], [0.128, 0.045]], 28, { wave: (a, t) => 1 + 0.05 * (1 - t) * Math.sin(a * 3 + 1), deep: 1.02 });
    f.lathe([[brim, 0.012], [0.12, 0.018]], 28, { wave: (a, t) => 1 + 0.05 * (1 - t) * Math.sin(a * 3 + 1), deep: 1.02 });
    const lean = (t) => (sharp ? [0, -0.02 * t] : [0.06 * t * t, -0.17 * t * t * t]);
    f.lathe([[0.131, 0.03], [0.119, 0.10], [0.100, 0.19], [0.078, 0.28], [0.050, tall * 0.72], [0.026, tall * 0.9], [0.004, tall]], 18, { shift: lean, wave: (a, t) => 1 + 0.06 * Math.sin(a * 2 + t * 14) * t });
    for (let i = 0; i < f.count; i++) if (f.P[i * 3 + 1] > 1.92 && f.B[i * 4] === B('head')) { f.B[i * 4 + 1] = B('hat1'); const t = clamp((f.P[i * 3 + 1] - 1.92) / 0.12); f.W[i * 4] = 1 - t; f.W[i * 4 + 1] = t; }
    slot(f, 'trim').lathe([[0.133, 0.042], [0.1285, 0.085]], 18, {});
    if (stars) for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.12 + i * 0.035, r = 0.118 - y * 0.16; slot(f, 'gem', K.gem).at([Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0], (q) => q.ball(0.014, 0.014, 0.006, { fine: 5 })); }
    f.pop();
    return f;
  },
  hood(f, { up = true, deep = 1, name = 'robe' } = {}) {
    slot(f, name);
    if (up) f.bone(B('head')).at([0, 1.625, 0.005], [-0.12, 0, 0], (q) => { q.sheet((u, v) => { const a = (u - 0.5) * 4.35 + Math.PI, lat = -0.95 + v * 2.42, r = 0.158 + 0.02 * Math.cos(a - Math.PI) * deep; return [Math.sin(a) * Math.cos(lat) * r * 0.96, Math.sin(lat) * 0.198 + 0.02 * v, Math.cos(a) * Math.cos(lat) * r * 1.14 - 0.012]; }, 16, 12); });
    const first = f.count;
    f.lathe([[0.232, 1.285], [0.222, 1.345], [0.182, 1.40], [0.125, 1.45], [0.094, 1.487]], 22, { deep: 0.80, wave: folds(5, 0.03) }); fit(f, 0.024, { from: first });
    const skip = new Set(); for (let i = 0; i < first; i++) skip.add(i); f.fixed = skip;
    return sew(f, (s) => s === 1 || s === 0, () => [B('chest'), 0.6]);
  },
  /** A cape, hung from the shoulders, on bones of its own. */
  cape(f, { long = 1, wide = 1, name = 'robe', collar = false } = {}) {
    slot(f, name);
    const end = 1.40 - 1.17 * long;
    f.sheet((u, v) => { const x = (u - 0.5) * 2, y = 1.415 - v * (1.415 - end), w = (0.145 + 0.17 * v) * wide; const lie = [[1.43, 0.118], [1.37, 0.166], [1.30, 0.184], [1.10, 0.180], [0.95, 0.182], [0, 0.225]], i = Math.max(1, lie.findIndex((q) => y >= q[0])), deep = lie[i][1] + ((lie[i - 1][1] - lie[i][1]) * (y - lie[i][0])) / (lie[i - 1][0] - lie[i][0]); return [x * w, y - 0.035 * x * x * (1 - v), -deep * Math.sqrt(Math.max(0.05, 1 - ((x * w) / 0.36) ** 2)) - 0.018 * Math.cos(x * 9) * v]; }, 14, 16);
    for (let i = 0; i < f.count; i++) { const y = f.P[i * 3 + 1], c = [B('chest'), B('cape1'), B('cape2'), B('cape3')], t = clamp((1.42 - y) / 0.36, 0, 2.999), k = Math.floor(t), r = t - k; f.B.splice(i * 4, 4, c[k], c[k + 1], 0, 0); f.W.splice(i * 4, 4, 1 - r, r, 0, 0); }
    if (collar) { slot(f, 'trim').bone(B('chest')).sheet((u, v) => { const a = Math.PI + (u - 0.5) * 3.6, r = 0.115 + 0.05 * v; return [Math.sin(a) * r, 1.42 + 0.17 * v * (1 - 0.35 * Math.abs(u - 0.5) * 2), Math.cos(a) * r * 0.9 - 0.01]; }, 12, 4); }
    return f;
  },
  /** Paint Guy's beard, let grow. */
  beard(f, { long = 0.26, wide = 0.074 } = {}) {
    f.slot(slotOf('hair')).kind(K.hair);
    f.push().move(0, 1.515, 0.085).turn(0.10);
    f.lathe([[0.006, -long], [wide * 0.36, -long * 0.86], [wide * 0.72, -long * 0.55], [wide, -long * 0.18], [wide * 1.02, 0.03], [wide * 0.7, 0.075]], 16, { deep: 0.62, wave: (a, t) => 1 + 0.10 * Math.sin(a * 5 + t * 6) * (1.2 - t), shift: (t) => [0.018 * (1 - t) ** 2, 0.02 * Math.sin(t * 3)] });
    f.pop();
    for (let i = 0; i < f.count; i++) { const t = clamp((1.52 - f.P[i * 3 + 1]) / 0.12); f.B.splice(i * 4, 4, B('jaw'), B('beard1'), 0, 0); f.W.splice(i * 4, 4, 1 - t, t, 0, 0); }
    return f;
  },
  hair(f, { style = 'long' } = {}) {
    slot(f, 'hair', K.hair).bone(B('head'));
    const cap = (low, r = 0.118, front = 0.55) => f.at([0, 1.635, 0.018], [-0.18, 0, 0], (q) => q.sheet((u, v) => { const a = (u - 0.5) * TAU + Math.PI, face = Math.max(0, Math.cos(a)), lat = low + face * front * 1.05 + v * (1.57 - low - face * front * 1.05), k = 1 + 0.02 * Math.sin(a * 11 + v * 4); return [Math.sin(a) * Math.cos(lat) * r * 0.97 * k, Math.sin(lat) * 0.166 * k, Math.cos(a) * Math.cos(lat) * r * 1.2 * k]; }, 24, 9));
    if (style === 'short') cap(-0.35, 0.122, 0.75);
    if (style === 'crop') { cap(0.05, 0.119, 0.55); for (let i = 0; i < 26; i++) { const a = i * 2.4, l = 0.5 + (i % 7) * 0.14; f.at([Math.sin(a) * Math.cos(l) * 0.115, 1.645 + Math.sin(l) * 0.155, 0.012 + Math.cos(a) * Math.cos(l) * 0.135], [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9], (q) => q.lathe([[0.022, 0], [0.013, 0.035], [0.001, 0.068]], 5)); } }
    if (style === 'bun') { cap(-0.25, 0.121, 0.8); f.ball(0, 0, 0, { fine: 3 }); f.at([0, 1.775, -0.085], null, (q) => q.ball(0.056, 0.05, 0.056, { fine: 10, lumpy: 0.05 })); }
    if (style === 'bob' || style === 'long') {
      cap(-0.55, 0.126, 1.05);
      const n = style === 'long' ? 15 : 13, drop = style === 'long' ? 0.36 : 0.15;
      for (let i = 0; i < n; i++) { const a = Math.PI + ((i / (n - 1)) - 0.5) * 4.0, x = Math.sin(a), z = Math.cos(a), l = drop * (0.85 + 0.3 * ((i * 7) % 5) / 5), low = B(style === 'long' && l > 0.2 ? 'cape1' : 'head'); f.tube([[x * 0.112, 1.66, z * 0.13 + 0.006], [x * 0.128, 1.56, z * 0.142 - 0.004], [x * 0.128, 1.56 - l * 0.55, z * 0.142 - 0.012], [x * 0.108, 1.56 - l, z * 0.135 - 0.02]], [0.034, 0.037, 0.030, 0.006], { sides: 6, flat: 0.7, bones: [B('head'), B('head'), z < 0.2 ? low : B('head'), z < 0.2 ? low : B('head')] }); }
    }
    if (style === 'braid') { cap(-0.45, 0.123, 0.95); for (let i = 0; i < 6; i++) f.bone(i < 1 ? B('head') : B('cape1')).at([0.075 - i * 0.004, 1.50 - i * 0.055, 0.02 + i * 0.016], [0.2, 0, i % 2 ? 0.4 : -0.4], (q) => q.ball(0.030 - i * 0.002, 0.038, 0.026, { fine: 7 })); }
    if (style === 'topknot') { cap(0.15, 0.119, 0.7); f.at([0, 1.80, -0.02], [-0.3, 0, 0], (q) => q.lathe([[0.018, 0], [0.034, 0.03], [0.026, 0.09], [0.001, 0.15]], 8)); }
    return f;
  },
  /** Plate: a breast and back, shoulders like bowls, and the arms and shins done in the same. */
  plate(f, { heavy = 1, crest = false } = {}) {
    slot(f, 'metal', K.metal).lathe([[0.176, 1.02], [0.182, 1.10], [0.205, 1.22], [0.208, 1.31], [0.170, 1.395], [0.105, 1.435]], 20, { deep: 0.80 });
    slot(f, 'trim', K.metal).lathe([[0.181, 1.00], [0.189, 1.03], [0.182, 1.05]], 20, { deep: 0.80 });
    const flaps = [f.count]; slot(f, 'leather', K.wood); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.35; f.at([Math.sin(a) * 0.178, 1.0, Math.cos(a) * 0.140], [0, a, 0], (q) => q.at([0, -0.10, 0.012], [-0.12, 0, 0], (w) => w.box(0.10, 0.20, 0.014, { foot: false, wob: 0.06, taper: 0.9 }))); flaps.push(f.count); }
    const body = f.count; fit(f, 0.014, { over: 1.0 }); sew(f, (s) => s === 1 || s === 2, ([, y]) => [B(y > 1.05 ? 'chest' : 'hips'), 0.75]); for (let i = 0; i < 9; i++) hang(f, { from: flaps[i], to: flaps[i + 1], whole: true });
    for (const [S, m] of [['L', 1], ['R', -1]]) {
      slot(f, 'metal', K.metal).bone(B(`arm${S}`)); f.at([0.185 * m, 1.375, -0.016], [0, 0, -0.35 * m], (q) => { q.ball(0.092 * heavy, 0.085 * heavy, 0.098 * heavy, { fine: 12, from: -0.25 }); slot(q, 'trim', K.metal).lathe([[0.094 * heavy, -0.028], [0.099 * heavy, -0.012], [0.093 * heavy, 0.004]], 12, { deep: 1.05 }); });
      slot(f, 'metal', K.metal).bone(B(`fore${S}`)).tube([[0.224 * m, 1.07, -0.018], [0.230 * m, 0.98, -0.004], [0.2355 * m, 0.905, 0.010]], [0.050, 0.046, 0.053], { sides: 9, cap: false });
      f.bone(B(`shin${S}`)).tube([[0.084 * m, 0.50, 0.004], [0.088 * m, 0.40, -0.003], [0.093 * m, 0.24, -0.014], [0.095 * m, 0.13, -0.022]], [0.076, 0.080, 0.068, 0.070], { sides: 9, cap: false });
      slot(f, 'trim', K.metal).at([0.084 * m, 0.50, 0.062], null, (q) => q.ball(0.044, 0.050, 0.024, { fine: 8 }));
    }
    return body && f;
  },
  helmet(f, { crest = true, visor = false } = {}) {
    slot(f, 'metal', K.metal).bone(B('head')).at([0, 1.628, 0.010], [-0.06, 0, 0], (q) => {
      q.sheet((u, v) => { const a = (u - 0.5) * TAU + Math.PI, face = Math.max(0, Math.cos(a)) ** 0.7, low = -0.75 + face * (visor ? 0.55 : 1.15), lat = low + v * (1.57 - low); return [Math.sin(a) * Math.cos(lat) * 0.128, Math.sin(lat) * 0.178, Math.cos(a) * Math.cos(lat) * 0.152]; }, 22, 9);
      slot(q, 'trim', K.metal).tube([[-0.118, 0.060, 0.045], [-0.075, 0.066, 0.118], [0, 0.074, 0.146], [0.075, 0.066, 0.118], [0.118, 0.060, 0.045]], 0.011, { sides: 5 });
      if (crest) slot(q, 'robe', K.hair).sheet((u, v) => { const a = -0.55 + u * 2.5, r = 0.172 + v * (0.095 + 0.02 * Math.sin(u * 20)); return [0.008 * Math.sin(u * 30), Math.cos(a) * r * 1.02, -Math.sin(a) * r * 0.92 + 0.0]; }, 14, 4);
    });
    return f;
  },
  scarf(f, { mask = false, tail = true, name = 'trim' } = {}) {
    slot(f, name).bone(B('neck')); f.lathe([[0.098, 1.425], [0.112, 1.452], [0.104, 1.485], [0.086, 1.505]], 16, { deep: 1.0, wave: (a, t) => 1 + 0.07 * Math.sin(a * 4 + t * 5) });
    if (mask) f.bone(B('head')).at([0, 1.563, 0.012], null, (q) => q.sheet((u, v) => { const a = (u - 0.5) * 3.7, r = 0.119 - 0.012 * (1 - v); return [Math.sin(a) * r * 0.97, -0.075 + v * 0.105, Math.cos(a) * r * 1.13]; }, 14, 5));
    if (tail) f.sheet((u, v) => [-0.06 + (u - 0.5) * 0.10 * (1 - 0.3 * v), 1.46 - v * 0.62, -0.115 - 0.085 * v], 3, 10, { bone: (u, v) => B(v < 0.15 ? 'neck' : v < 0.55 ? 'cape1' : 'cape2') });
    return f;
  },
  vest(f, { short = false } = {}) {
    slot(f, 'leather', K.wood).sheet((u, v) => { const a = 0.32 + u * (TAU - 0.64), t = v, r = [0.186, 0.182, 0.196, 0.205, 0.168][Math.min(4, Math.round(t * 4))]; return [Math.sin(a) * r, (short ? 1.06 : 0.90) + t * (short ? 0.33 : 0.49), Math.cos(a) * r * 0.78]; }, 22, 8);
    const own = f.count;
    slot(f, 'cloth', K.wood).tube([[-0.150, 1.350, 0.092], [-0.10, 1.30, 0.146], [-0.05, 1.24, 0.170], [0.01, 1.17, 0.172], [0.06, 1.11, 0.160], [0.11, 1.05, 0.130], [0.165, 0.985, 0.076]], 0.014, { sides: 6, flat: 0.6 }); for (let i = 0; i < 4; i++) slot(f, 'metal', K.metal).at([-0.078 + i * 0.042, 1.274 - i * 0.049, [0.170, 0.182, 0.186, 0.180][i]], [0, 0, -0.9], (q) => q.box(0.018, 0.055, 0.016, { foot: false }));
    fit(f, 0.012, { to: own });
    return hang(sew(f, (s) => s === 1 || s === 2), { top: 0.95 });
  },
  skirt(f, { hem = 0.30, wide = 0.27, name = 'robe', top = 1.02 } = {}) { slot(f, name).lathe([[wide, hem], [wide * 0.86, hem + (top - hem) * 0.35], [0.20, hem + (top - hem) * 0.75], [0.172, top]], 26, { deep: 0.82, wave: (a, t) => folds(6, 0.09)(a, 1 - t) }); return hang(sew(f, (s) => s === 2 || s === 1, () => [B('hips'), 0.45])); },
  apron(f) { slot(f, 'cloth').sheet((u, v) => [(u - 0.5) * (0.24 + 0.10 * (v < 0.55 ? 1 : 0.2)) , 0.52 + v * 0.80, 0.150 + 0.028 * Math.cos((u - 0.5) * 3) + (v < 0.5 ? 0.02 : 0)], 6, 10); return hang(sew(f, (s) => s === 1 || s === 2, () => [B('hips'), 0.3]), { top: 0.95 }); },
  /** A good suit: lapels, a white shirt between them, a tie like an arrow pointing down. */
  suit(f, { tails = false } = {}) {
    slot(f, 'robe').sheet((u, v) => { const cut = [[0.80, 0.205], [0.93, 0.190], [1.05, 0.187], [1.17, 0.201], [1.27, 0.213], [1.34, 0.214], [1.385, 0.194], [1.425, 0.150], [1.462, 0.092]], k = Math.min(7, Math.floor(v * 8)), t = v * 8 - k, y = cut[k][0] + (cut[k + 1][0] - cut[k][0]) * t, r = cut[k][1] + (cut[k + 1][1] - cut[k][1]) * t, a = (y > 1.1 ? 0.20 + 0.16 * Math.min(1, (y - 1.1) / 0.2) : 0.20), b = a + u * (TAU - 2 * a); return [Math.sin(b) * r, y, Math.cos(b) * r * (y > 1.38 ? 0.80 : 0.77)]; }, 28, 16);
    const first = f.count; for (const m of [1, -1]) slot(f, 'robe').tube([[0.148 * m, 1.375, -0.015], [0.190 * m, 1.28, -0.016], [0.224 * m, 1.09, -0.016], [0.238 * m, 0.91, 0.012]], [0.070, 0.074, 0.060, 0.052], { sides: 9, cap: false }); f.sleeves = [first, f.count];
    for (const m of [1, -1]) { slot(f, 'hat').face(m > 0 ? [[0.020, 1.12, 0.158], [0.085, 1.31, 0.150], [0.052, 1.43, 0.085]] : [[-0.052, 1.43, 0.085], [-0.085, 1.31, 0.150], [-0.020, 1.12, 0.158]]); if (tails) slot(f, 'robe').sheet((u, v) => [m * (0.03 + u * 0.13), 0.82 - v * 0.42, -0.150 - 0.03 * v], 3, 6); }
    slot(f, 'cloth').face([[-0.045, 1.13, 0.149], [0.045, 1.13, 0.149], [0.066, 1.42, 0.088], [-0.066, 1.42, 0.088]]);
    slot(f, 'trim').face([[0, 1.03, 0.164], [0.026, 1.10, 0.164], [0.012, 1.385, 0.112], [-0.012, 1.385, 0.112], [-0.026, 1.10, 0.164]]);
    fit(f, 0.012, { to: first }); fit(f, 0.010, { from: first, to: f.sleeves[1], arms: true });
    sew(f, (s, y) => s !== 0 || y < 1.0); hang(f, { to: first, top: 0.96 }); return hang(f, { from: f.sleeves[1], top: 0.96 });
  },
  topHat(f, { tall = 0.24 } = {}) { slot(f, 'hat').bone(B('head')).at([0, 1.725, 0.012], [-0.08, 0, 0.05], (q) => { q.lathe([[0.19, 0.0], [0.19, 0.012], [0.121, 0.02], [0.113, 0.09], [0.120, tall], [0.0, tall + 0.004]], 20, { deep: 1.08 }); q.lathe([[0.12, -0.004], [0.19, 0.0]], 20, { deep: 1.08 }); slot(q, 'trim').lathe([[0.1235, 0.018], [0.1185, 0.062]], 20, { deep: 1.08 }); }); return f; },
  cap(f, { peak = true } = {}) { slot(f, 'hat').bone(B('head')).at([0, 1.690, 0.004], [-0.10, 0, 0], (q) => { q.lathe([[0.127, 0], [0.136, 0.045], [0.10, 0.098], [0.0, 0.112]], 16, { deep: 1.16 }); if (peak) q.sheet((u, v) => { const a = (u - 0.5) * 2.0; return [Math.sin(a) * (0.12 + v * 0.045), 0.012 - 0.012 * v, Math.cos(a) * (0.138 + v * 0.085)]; }, 8, 2); }); return f; },
  strawHat(f) { slot(f, 'cloth', K.hair).bone(B('head')).at([0, 1.712, 0.008], [-0.12, 0, 0.04], (q) => { q.lathe([[0.27, -0.02], [0.18, 0.01], [0.13, 0.03], [0.118, 0.10], [0.07, 0.135], [0, 0.14]], 22, { deep: 1.05, wave: (a, t) => 1 + 0.03 * Math.sin(a * 5) * (1 - t) }); q.lathe([[0.12, 0.0], [0.27, -0.02]], 22, { deep: 1.05 }); slot(q, 'trim').lathe([[0.1275, 0.034], [0.1225, 0.066]], 18, { deep: 1.05 }); }); return f; },
  /** A miter: tall, split and very sure of itself. */
  miter(f) { slot(f, 'robe').bone(B('head')).at([0, 1.70, 0.008], [-0.06, 0, 0], (q) => { for (const m of [1, -1]) q.sheet((u, v) => { const x = (u - 0.5) * 2, h = 0.40 * (1 - 0.42 * Math.abs(x) ** 1.6); return [x * 0.128 * (1 + 0.10 * Math.sin(v * 3)), v * h, m * (0.146 * Math.sqrt(Math.max(0, 1 - x * x * 0.92)) * (1 - v * 0.85))]; }, 10, 7); slot(q, 'trim').lathe([[0.131, 0.0], [0.133, 0.05]], 20, { deep: 1.12 }); q.sheet((u, v) => [(u - 0.5) * 0.042, 0.04 + v * 0.29, 0.150 * (1 - v * 0.68) + 0.004], 1, 5); }); return f; },
  crown(f) { slot(f, 'trim', K.metal).bone(B('head')).at([0, 1.735, 0.008], [-0.1, 0, 0], (q) => { q.lathe([[0.120, 0], [0.126, 0.05]], 20, { deep: 1.12 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; q.at([Math.sin(a) * 0.125, 0.045, Math.cos(a) * 0.14], [0, a, 0], (w) => { w.lathe([[0.022, 0], [0.002, 0.07]], 5); slot(w, 'gem', K.gem).at([0, 0.075, 0], null, (z) => z.ball(0.012, 0.012, 0.012, { fine: 6 })); slot(w, 'trim', K.metal); }); } }); return f; },
  /** The Open Eye's sign, worn behind the head like a saint's. */
  halo(f) { slot(f, 'trim', K.metal).bone(B('head')); f.at([0, 1.66, -0.15], null, (q) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; q.at([Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0], [0, 0, -a], (w) => w.lathe([[0.016, -0.03], [0.001, i % 2 ? 0.07 : 0.13]], 4)); } const ring = Array.from({ length: 25 }, (_, i) => [Math.sin((i / 24) * TAU) * 0.22, Math.cos((i / 24) * TAU) * 0.22, 0]); q.tube(ring, 0.015, { sides: 6, cap: false }); }); return f; },
  shawl(f, { name = 'cloth' } = {}) { slot(f, name).lathe([[0.292, 1.155], [0.284, 1.24], [0.262, 1.33], [0.212, 1.395], [0.135, 1.448], [0.092, 1.476]], 26, { deep: 0.74, wave: (a, t) => 1 + 0.06 * (1 - t) * Math.sin(a * 6) }); slot(f, 'trim').lathe([[0.297, 1.128], [0.293, 1.168]], 26, { deep: 0.74, wave: (a) => 1 + 0.062 * Math.sin(a * 6) }); fit(f, 0.034); return sew(f, (s) => s === 1 || s === 0, () => [B('chest'), 0.5]); },
  /** Beads and stones on a cord, a big one in the middle. */
  pendant(f, { big = 0.028 } = {}) { slot(f, 'leather', K.wood).bone(B('chest')); f.tube([[-0.07, 1.44, 0.055], [-0.055, 1.35, 0.128], [0, 1.275, 0.165], [0.055, 1.35, 0.128], [0.07, 1.44, 0.055]], 0.006, { sides: 4 }); slot(f, 'gem', K.gem).at([0, 1.255, 0.170], [0, 0, 0.785], (q) => q.box(big * 1.4, big * 1.4, big, { foot: false, wob: 0.15 })); for (const m of [-1, 1]) f.at([m * 0.035, 1.312, 0.150], null, (q) => q.ball(0.012, 0.014, 0.012, { fine: 6 })); return f; },
  satchel(f) { slot(f, 'leather', K.wood).tube([[0.13, 1.40, 0.03], [0.04, 1.28, 0.150], [-0.09, 1.10, 0.140], [-0.172, 0.95, 0.03]], 0.012, { sides: 5, flat: 0.6 }); const bag = f.count; f.at([-0.215, 0.88, 0.0], [0, 0.1, 0.08], (q) => { q.box(0.075, 0.17, 0.20, { foot: false, wob: 0.06 }); slot(q, 'trim', K.wood).box(0.085, 0.05, 0.205, { foot: false, wob: 0.06 }); }); hang(sew(f, (s) => s === 1 || s === 2, () => [B('hips'), 0.55]), { from: bag, whole: true });
    // (Where the bag is, for what he holds to go round.)
    const v = (f.count - 1) * 4; f.bag = { on: [0, 1, 2, 3].map((k) => [f.B[v + k], f.W[v + k]]).filter(([, w]) => w > 0), a: [-0.215, 0.88, -0.045], b: [-0.215, 0.88, 0.045], r: 0.085 }; return f; },
  pads(f) { slot(f, 'leather', K.wood); for (const [S, m] of [['L', 1], ['R', -1]]) { f.bone(B(`arm${S}`)).at([0.18 * m, 1.372, -0.016], [0, 0, -0.35 * m], (q) => q.ball(0.080, 0.062, 0.086, { fine: 10, from: -0.2 })); f.bone(B(`fore${S}`)).tube([[0.226 * m, 1.05, -0.016], [0.2355 * m, 0.905, 0.010]], [0.044, 0.047], { sides: 8, cap: false }); f.bone(B(`shin${S}`)).tube([[0.086 * m, 0.40, 0.0], [0.095 * m, 0.10, -0.022]], [0.083, 0.076], { sides: 9, cap: false }); } return f; },
  glasses(f) { f.slot(slotOf('metal')).kind(K.metal).bone(B('head')); for (const m of [-1, 1]) { const ring = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return [m * 0.044 + Math.cos(a) * 0.029, 1.632 + Math.sin(a) * 0.026, 0.158 - 0.012 * Math.abs(m * 0.044 + Math.cos(a) * 0.029) * 14 * 0.6]; }); f.tube(ring, 0.0042, { sides: 5, cap: false }); f.tube([[m * 0.072, 1.638, 0.148], [m * 0.108, 1.640, 0.045]], 0.0036, { sides: 4 }); } f.tube([[-0.016, 1.634, 0.159], [0.016, 1.634, 0.159]], 0.0036, { sides: 4 }); return f; },
  /** A roll of red tape that has got out of hand, or bandages. */
  tape(f, { name = 'trim', turns = 9 } = {}) { slot(f, name, K.paper); const wind = (cx, cz, y0, y1, r0, r1, n, bone, dx = 0) => f.bone(bone).tube(Array.from({ length: n * 9 + 1 }, (_, i) => { const t = i / (n * 9), a = i * (TAU / 9), r = r0 + (r1 - r0) * t; return [cx + dx * t + Math.sin(a) * r, y0 + (y1 - y0) * t, cz + Math.cos(a) * r * 0.86]; }), 0.024, { sides: 4, flat: 0.25 }); wind(0, -0.004, 1.0, 1.40, 0.186, 0.196, turns >> 1, B('chest')); wind(0, 0.01, 1.52, 1.76, 0.115, 0.112, 4, B('head')); for (const [S, m] of [['L', 1], ['R', -1]]) { wind(0.175 * m, -0.016, 1.34, 1.10, 0.056, 0.05, 3, B(`arm${S}`), 0.045 * m); wind(0.226 * m, -0.01, 1.07, 0.90, 0.044, 0.042, 3, B(`fore${S}`), 0.012 * m); wind(0.076 * m, -0.01, 0.84, 0.50, 0.090, 0.078, 3, B(`thigh${S}`), 0.01 * m); wind(0.086 * m, -0.01, 0.46, 0.14, 0.074, 0.066, 3, B(`shin${S}`), 0.01 * m); } return f; },
  /** A paper mask with somebody else's smile on it. */
  mask(f, { smile = true } = {}) { slot(f, 'cloth', K.paper).bone(B('head')).at([0, 1.625, 0.018], null, (q) => { q.sheet((u, v) => { const a = (u - 0.5) * 2.2, l = -1.0 + v * 2.0; return [Math.sin(a) * Math.cos(l * 0.8) * 0.128, Math.sin(l) * 0.150, Math.cos(a) * Math.cos(l * 0.62) * 0.155]; }, 12, 10); slot(q, 'ink').kind(K.brush); const w = (x, y) => [x, y, 0.158 * Math.cos(x * 5.2) * Math.cos(y * 2.6) + 0.004]; for (const m of [-1, 1]) q.stroke(w(m * 0.022, 0.035), w(m * 0.070, 0.045), 0.020, [0, 0, 1], smile ? 0.012 * m : 0); if (smile) { slot(q, 'mouth').kind(K.brush); q.stroke(w(-0.062, -0.040), w(0, -0.074), 0.017, [0, 0, 1]); q.stroke(w(0, -0.074), w(0.062, -0.040), 0.017, [0, 0, 1]); } }); return f; },
};
export const pieceForm = (name, options = {}) => PIECES[name](new Form(5), options);
const cache = new Map();
/** The mesh of piece `name` made as `options` say (made once). */
export function piece(renderer, name, options = {}) {
  const key = name + JSON.stringify(options);
  if (!cache.has(key)) { const f = pieceForm(name, options), mesh = renderer.mesh(f.done(), { outline: true }); mesh.shape = { P: f.P, B: f.B, W: f.W, I: f.I, bag: f.bag, covers: ['robe', 'skirt', 'suit', 'vest', 'plate', 'shawl', 'apron'].includes(name) }; mesh.skirted = name === 'robe' || name === 'skirt'; mesh.cape = name === 'cape'; mesh.hangs = f.B.some((b) => b >= FIRST); cache.set(key, mesh); }
  return cache.get(key);
}
/** `['robe', { hem: 0.2 }]` or `'belt'`, for each piece worn. */
export const wear = (renderer, list) => list.map((p) => (typeof p === 'string' ? piece(renderer, p) : piece(renderer, ...p)));
export const PIECE_NAMES = Object.keys(PIECES);
