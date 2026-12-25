/**
 * The Commons, as numbers: where the regions are, how the ground rises and falls, where the water runs and the roads go. No drawing here,
 * so that tests can walk it too.
 */
import { clamp, hash, lerp, smooth } from '../paint/math.js';

export const WORLD = 1600, GRID = 801, STEP = WORLD / (GRID - 1), COLORS = 800, PAINT_SIZE = 256;

/**
 * The regions: `at` their town's square, `r` how far they reach, `h` how high they lie, `hill` how rolling and `peak` how steep; the colors of
 * their grass, dry ground, road and rock; `flora` what grows there and how thick, per 100 square meters or so.
 */
export const REGIONS = [
  { id: 'readme', name: 'Readme', land: 'The Readme Hills', at: [-420, 380], r: 190, h: 7, hill: 9, peak: 0, grass: '#8fa650', dry: '#c3a266', road: '#d8bd8b', rock: '#a39d92', lush: 0.95, flora: { oak: 1.0, birch: 0.35, bush: 0.7, flowers: 0.9, rock: 0.15 }, sky: 'morning' },
  { id: 'corpus', name: 'Corpus', land: 'The Scraped Fields', at: [-150, 420], r: 175, h: 6, hill: 4, peak: 0, grass: '#cdb057', dry: '#c99a58', road: '#dcc296', rock: '#a99c88', lush: 0.8, flora: { pages: 0.5, poplar: 0.3, oak: 0.12, bush: 0.12, wheat: 3.2 }, sky: 'gold' },
  { id: 'forkwood', name: 'Upstream', land: 'Forkwood', at: [-480, 60], r: 200, h: 9, hill: 12, peak: 0, grass: '#5d7f4a', dry: '#7d6a45', road: '#b39a6c', rock: '#7f8a80', lush: 0.9, flora: { forktree: 2.6, pine: 0.9, fern: 1.5, mushroom: 0.5, log: 0.18, rock: 0.3 }, sky: 'forest' },
  { id: 'tollgate', name: 'Throttle', land: 'The Tollgate', at: [-150, 60], r: 170, h: 8, hill: 7, peak: 0, grass: '#a9a35a', dry: '#c08a55', road: '#d6b184', rock: '#b08a6a', lush: 0.55, flora: { poplar: 0.5, bush: 0.45, stump: 0.4, rock: 0.5, cone: 0.15 }, sky: 'day' },
  { id: 'leaderboard', name: 'Leaderboard', land: 'The Leaderboard', at: [180, 260], r: 170, h: 8, hill: 7, peak: 0, grass: '#93ad5c', dry: '#c9a070', road: '#e0c69a', rock: '#b3a69a', lush: 0.9, flora: { cherry: 1.0, bush: 0.4, flowers: 1.1, banner: 0.08 }, sky: 'festival' },
  { id: 'moat', name: 'Port Weighanchor', land: 'The Moat', at: [470, 440], r: 175, h: 4.4, hill: 4, peak: 0, grass: '#7fa06a', dry: '#d3b98c', road: '#dbc7a0', rock: '#8f97a0', lush: 0.7, flora: { willow: 0.45, reed: 1.6, bush: 0.3, rock: 0.4, crate: 0.06 }, sky: 'harbor' },
  { id: 'shard', name: 'Quantum Pass', land: 'The Shard Mountains', at: [-270, -300], r: 220, h: 34, hill: 16, peak: 62, grass: '#8b9a86', dry: '#8d8791', road: '#b9afa6', rock: '#82829a', lush: 0.35, flora: { pine: 1.1, snowpine: 0.8, shard: 0.55, rock: 0.9 }, sky: 'snow' },
  { id: 'drycreek', name: 'Dry Creek', land: 'Dry Creek', at: [310, 70], r: 120, h: 9, hill: 5, peak: 0, grass: '#bfa062', dry: '#cf955d', road: '#ddb98a', rock: '#b27c58', lush: 0.28, flora: { deadtree: 0.8, scrub: 1.1, rock: 0.6, cactus: 0.2 }, sky: 'drought' },
  { id: 'capitol', name: 'The Capitol', land: 'The Capitol', at: [110, -90], r: 150, h: 12, hill: 6, peak: 0, grass: '#86a566', dry: '#c8b48e', road: '#e6dac0', rock: '#c0b8ac', lush: 0.8, flora: { poplar: 0.8, hedge: 0.5, cherry: 0.3, statue: 0.06, bush: 0.3 }, sky: 'day' },
  { id: 'cloud', name: 'The Server Fens', land: 'The Cloud', at: [540, 110], r: 150, h: 4.5, hill: 4, peak: 0, grass: '#6e8c7c', dry: '#7e7a6c', road: '#a9a395', rock: '#6f7a86', lush: 0.6, flora: { deadtree: 0.5, reed: 2.0, rack: 0.9, pipe: 0.25, pool: 0 }, sky: 'fog' },
  { id: 'safehouse', name: 'The Safe House', land: 'The Cloister', at: [270, -420], r: 170, h: 22, hill: 10, peak: 10, grass: '#a7b27c', dry: '#d9cdb4', road: '#efe5d0', rock: '#d2cabb', lush: 0.85, flora: { cypress: 1.2, lavender: 1.8, hedge: 0.6, olive: 0.5, rail: 0.3 }, sky: 'hush' },
  { id: 'openeye', name: 'The Open Eye', land: 'The Gilded Quarter', at: [580, -330], r: 180, h: 14, hill: 7, peak: 0, grass: '#8a8a62', dry: '#a88f5c', road: '#cdb36f', rock: '#5d5a66', lush: 0.4, flora: { goldtree: 0.9, obelisk: 0.35, eye: 0.14, hedge: 0.4 }, sky: 'dusk' },
  { id: 'blank', name: 'The Blank', land: 'The Blank', at: [0, -650], r: 190, h: 10, hill: 7, peak: 0, grass: '#9c9488', dry: '#a69d8f', road: '#cfc4b2', rock: '#aaa296', lush: 0.5, flora: { oak: 0.4, frame: 0.12, rock: 0.3 }, sky: 'blank' },
];
export const region = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
const RI = REGIONS.map((r) => ({ ...r }));

/** The roads: through which towns, and the bends between them. */
export const ROADS = [
  [[-420, 380], [-370, 398], [-300, 378], [-225, 404], [-150, 420]],
  [[-420, 380], [-432, 320], [-402, 262], [-440, 196], [-462, 130], [-480, 60]],
  [[-150, 420], [-168, 350], [-128, 282], [-158, 206], [-132, 134], [-150, 60]],
  [[-480, 60], [-410, 38], [-342, 72], [-276, 40], [-212, 68], [-150, 60]],
  [[-150, 60], [-88, 92], [-34, 142], [32, 178], [104, 224], [180, 260]],
  [[180, 260], [244, 298], [306, 344], [388, 392], [470, 440]],
  [[180, 260], [218, 200], [252, 140], [310, 70]],
  [[310, 70], [372, 92], [452, 88], [540, 110]],
  [[310, 70], [250, 12], [186, -38], [110, -90]],
  [[-150, 60], [-96, 12], [-28, -30], [44, -66], [110, -90]],
  [[-150, 60], [-190, -20], [-172, -96], [-226, -168], [-238, -236], [-270, -300]],
  [[110, -90], [152, -160], [206, -238], [220, -330], [270, -420]],
  [[270, -420], [352, -402], [430, -352], [510, -352], [580, -330]],
  [[540, 110], [566, 20], [548, -90], [588, -206], [580, -330]],
  [[-270, -300], [-206, -392], [-138, -470], [-70, -560], [0, -650]],
  [[270, -420], [204, -498], [120, -566], [54, -610], [0, -650]],
  [[470, 440], [520, 380], [508, 300], [548, 210], [540, 110]],
];
/** The rivers, and how wide they run. The first is the creek the Fens drink dry. */
export const RIVERS = [
  { id: 'dry', wide: 9, dry: true, line: [[560, 170], [470, 40], [400, 20], [330, 20], [262, 78], [214, 110], [140, 110], [40, 118]] },
  { id: 'commit', wide: 15, line: [[-330, -230], [-352, -150], [-318, -76], [-330, 10], [-296, 90], [-322, 170], [-286, 250], [-300, 330], [-262, 460], [-280, 590], [-300, 760]] },
  { id: 'stream', wide: 13, line: [[-120, -250], [-60, -160], [-78, -80], [-20, 20], [22, 90], [60, 150], [72, 260], [40, 350], [84, 460], [60, 600], [90, 780]] },
];
/** The sea comes in at the port; ponds, here and there. */
export const PONDS = [[-372, 330, 22], [-560, 130, 26], [575, 60, 34], [500, 150, 26], [610, 150, 30], [330, -350, 20], [150, 330, 17], [-215, 470, 18]];

const g2 = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
const fbm = (x, y, s, n = 4) => { let a = 0, k = 0.5, t = 0; for (let i = 0; i < n; i++) { a += k * g2(x, y, s + i); t += k; k *= 0.5; x = x * 2.03 + 11; y = y * 2.03 + 7; } return a / t; };
const ridge = (x, y, s) => { let a = 0, k = 0.55, t = 0; for (let i = 0; i < 3; i++) { const n = 1 - Math.abs(g2(x, y, s + i) * 2 - 1); a += k * n * n; t += k; k *= 0.48; x = x * 2.1 + 3; y = y * 2.1 + 9; } return a / t; };
const W = new Float32Array(REGIONS.length);
/** How much of each region is at (x, z): shares that add up to one, their edges wandering. */
export function shares(x, z) {
  const wx = x + (g2(x / 60, z / 60, 31) - 0.5) * 70, wz = z + (g2(x / 60, z / 60, 47) - 0.5) * 70; let sum = 0;
  for (let i = 0; i < RI.length; i++) { const R = RI[i], d = Math.hypot(wx - R.at[0], wz - R.at[1]) / R.r, w = Math.exp(-d * d * 2.6) ** 2 + 1e-9; W[i] = w; sum += w; }
  for (let i = 0; i < W.length; i++) W[i] /= sum;
  return W;
}
/** The shares on a coarse net, for those who ask about every square meter; `at(x, z)` reads between its knots. */
const NET = 201, NS = WORLD / (NET - 1);
let net = null;
function shareNet() {
  if (net) return net;
  const n = REGIONS.length, d = new Float32Array(NET * NET * n), out = new Float32Array(n);
  for (let j = 0; j < NET; j++) for (let i = 0; i < NET; i++) d.set(shares(i * NS - WORLD / 2, j * NS - WORLD / 2), (j * NET + i) * n);
  return (net = (x, z) => {
    const u = clamp((x + WORLD / 2) / NS, 0, NET - 1.001), v = clamp((z + WORLD / 2) / NS, 0, NET - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = (j * NET + i) * n, b = a + NET * n, q = (1 - f) * (1 - g), r = f * (1 - g), s = (1 - f) * g, t = f * g;
    for (let k = 0; k < n; k++) out[k] = d[a + k] * q + d[a + n + k] * r + d[b + k] * s + d[b + n + k] * t;
    return out;
  });
}
export function regionAt(x, z) { const w = shares(x, z); let b = 0; for (let i = 1; i < w.length; i++) if (w[i] > w[b]) b = i; return REGIONS[b]; }

/** Marks how far each cell is from lines, up to `reach` meters. */
function distances(lines, reach, size) {
  const out = new Float32Array(size * size).fill(99), k = (size - 1) / WORLD;
  for (const line of lines) for (let s = 0; s < line.length - 1; s++) {
    const [a, b] = [line[s], line[s + 1]], x0 = Math.min(a[0], b[0]) - reach, x1 = Math.max(a[0], b[0]) + reach, z0 = Math.min(a[1], b[1]) - reach, z1 = Math.max(a[1], b[1]) + reach, dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
    for (let j = Math.max(0, Math.floor((z0 + WORLD / 2) * k)); j <= Math.min(size - 1, (z1 + WORLD / 2) * k); j++) for (let i = Math.max(0, Math.floor((x0 + WORLD / 2) * k)); i <= Math.min(size - 1, (x1 + WORLD / 2) * k); i++) {
      const x = i / k - WORLD / 2, z = j / k - WORLD / 2, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), o = j * size + i;
      if (d < out[o]) out[o] = d;
    }
  }
  return out;
}
/** A line through `points`, rounded (Catmull–Rom), a point every few meters. */
export function curve(points, step = 4) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]], n = Math.max(2, Math.round(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / step));
    for (let s = 0; s < n; s++) { const t = s / n; out.push([0, 1].map((a) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t * t * t))); }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Everything about the land worked out: its heights, its distance to roads and rivers, its bridges. */
export function makeLand() {
  const heights = new Float32Array(GRID * GRID), roads = ROADS.map((r) => curve(r, 2)), rivers = RIVERS.map((r) => ({ ...r, line: curve(r.line) }));
  const road = distances(roads, 12, GRID), water = rivers.map((r) => distances([r.line], r.wide / 2 + 34, GRID)), of = shareNet();
  const S = [];
  for (const R of REGIONS) S.push(R);
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const x = i * STEP - WORLD / 2, z = j * STEP - WORLD / 2, w = of(x, z), o = j * GRID + i;
    let h = 0, hill = 0, peak = 0; for (let k = 0; k < S.length; k++) { h += w[k] * S[k].h; hill += w[k] * S[k].hill; peak += w[k] * S[k].peak; }
    const n = fbm(x / 95, z / 95, 3, 4) - 0.5;
    h += n * 2 * hill; if (peak > 1) h += peak * ridge(x / 185, z / 185, 21) * smooth(peak / 40) ;
    for (const R of S) { const d = Math.hypot(x - R.at[0], z - R.at[1]); if (d < 96) h = lerp(R.h + (fbm(x / 40, z / 40, 5, 2) - 0.5) * 0.5 * smooth(d / 30), h, smooth((d - 44) / 52)); }
    // The shore: an island, its edge uneven, and the harbor bitten out of it.
    const edge = Math.hypot(x * 0.98, z * 0.96) + (fbm(x / 130, z / 130, 61, 3) - 0.5) * 150, sea = smooth((edge - 690) / 95), bay = Math.max(smooth((128 - Math.hypot((x - 610) * 0.85, z - 510)) / 48), smooth((40 - Math.hypot(x - 522, z - 452)) / 26));
    h = lerp(h, -7, Math.max(sea, bay));
    for (const [px, pz, r] of PONDS) { const d = Math.hypot(x - px, z - pz) + (g2(x / 9, z / 9, 77) - 0.5) * 7; if (d < r + 22) h = lerp(-2.4, h, smooth((d - r + 5) / 25)); }
    rivers.forEach((R, k) => { const d = water[k][o] + (g2(x / 14, z / 14, 88) - 0.5) * 3; if (d < R.wide / 2 + 30) h = lerp(R.dry ? 2.4 : -2.3, h, smooth((d - R.wide / 2 + 2.5) / 30)); });
    heights[o] = h;
  }
  // The roads are graded: each takes the height of the ground along it, smoothed, and the ground beside it comes to meet it.
  const at = (x, z) => heightAt(heights, x, z), bridges = [], target = new Float32Array(GRID * GRID), near = new Float32Array(GRID * GRID).fill(99), heavy = new Float32Array(GRID * GRID);
  for (const line of roads) {
    const y = line.map(([x, z]) => at(x, z)), even = y.map((_, i) => { let s = 0, n = 0; for (let k = -10; k <= 10; k++) { const v = y[i + k]; if (v !== undefined) { s += Math.max(v, 1.3); n++; } } return s / n; });
    line.forEach(([x, z], s) => { for (let j = Math.floor((z + WORLD / 2 - 9) / STEP); j <= (z + WORLD / 2 + 9) / STEP; j++) for (let i = Math.floor((x + WORLD / 2 - 9) / STEP); i <= (x + WORLD / 2 + 9) / STEP; i++) { const d = Math.hypot(i * STEP - WORLD / 2 - x, j * STEP - WORLD / 2 - z), o = j * GRID + i; const k = 1 / (d * d * d + 0.2); if (d < near[o]) near[o] = d; if (d < 9) { target[o] += even[s] * k; heavy[o] += k; } } });
    // Where it meets a river, a bridge.
    let run = null;
    line.forEach(([x, z], s) => { const wet = rivers.some((R, k) => water[k][Math.round((z + WORLD / 2) / STEP) * GRID + Math.round((x + WORLD / 2) / STEP)] < R.wide / 2 + 3.5); if (wet) (run ??= [s, s])[1] = s; if ((!wet || s === line.length - 1) && run) { const [a, b] = [line[Math.max(0, run[0] - 1)], line[Math.min(line.length - 1, run[1] + 1)]], long = Math.hypot(b[0] - a[0], b[1] - a[1]); if (long > 6) bridges.push({ at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), long: long + 7, ends: [even[Math.max(0, run[0] - 1)], even[Math.min(even.length - 1, run[1] + 1)]] }); run = null; } });
  }
  for (let o = 0; o < heights.length; o++) if (near[o] < 9) { const wet = rivers.some((R, k) => water[k][o] < R.wide / 2 + 3.5); if (!wet) heights[o] = lerp(target[o] / heavy[o], heights[o], smooth((near[o] - 2.4) / 6.5)); }
  // (A bridge over next to nothing is only in the way.)
  const deep = (b) => { let low = 99; for (let i = -6; i <= 6; i++) low = Math.min(low, at(b.at[0] + (Math.sin(b.yaw) * b.long * i) / 16, b.at[1] + (Math.cos(b.yaw) * b.long * i) / 16)); return Math.min(...b.ends) - low; };
  return { heights, road, water, rivers, roads, bridges: bridges.filter((b) => deep(b) > 1.2) };
}
export function heightAt(heights, x, z) {
  const u = clamp((x + WORLD / 2) / STEP, 0, GRID - 1.001), v = clamp((z + WORLD / 2) / STEP, 0, GRID - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = j * GRID + i;
  return (heights[o] * (1 - f) + heights[o + 1] * f) * (1 - g) + (heights[o + GRID] * (1 - f) + heights[o + GRID + 1] * f) * g;
}
/** The top of a bridge at (x, z), or null where there is none. */
export function deckAt(bridges, x, z) {
  for (const b of bridges) { const dx = x - b.at[0], dz = z - b.at[1], c = Math.cos(b.yaw), s = Math.sin(b.yaw), along = dx * s + dz * c, across = dx * c - dz * s; if (Math.abs(across) < (b.wide ?? 2.5) && Math.abs(along) < b.long / 2) { const t = along / b.long + 0.5; return lerp(b.ends[0], b.ends[1], t) + (b.arch ?? 0.9) * Math.sin(Math.PI * t) + 0.06; } }
  return null;
}

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** The color of the ground everywhere, and how thick the grass stands on it. */
export function groundColors(land) {
  const n = COLORS, out = new Uint8Array(n * n * 4), C = REGIONS.map((r) => ({ grass: hex(r.grass), dry: hex(r.dry), road: hex(r.road), rock: hex(r.rock), lush: r.lush })), sand = [214, 192, 150], snow = [236, 238, 242], c = [0, 0, 0], d = [0, 0, 0], q = [0, 0, 0], rk = [0, 0, 0], of = shareNet();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * WORLD, z = ((j + 0.5) / n - 0.5) * WORLD, w = of(x, z), o = (j * n + i) * 4, g = Math.min(GRID - 1, Math.round((z + WORLD / 2) / STEP)) * GRID + Math.min(GRID - 1, Math.round((x + WORLD / 2) / STEP));
    let lush = 0; for (let a = 0; a < 3; a++) { c[a] = d[a] = q[a] = rk[a] = 0; for (let k = 0; k < C.length; k++) { c[a] += w[k] * C[k].grass[a]; d[a] += w[k] * C[k].dry[a]; q[a] += w[k] * C[k].road[a]; rk[a] += w[k] * C[k].rock[a]; } }
    for (let k = 0; k < C.length; k++) lush += w[k] * C[k].lush;
    const y = land.heights[g], sx = land.heights[Math.min(g + 1, land.heights.length - 1)] - y, sz = land.heights[Math.min(g + GRID, land.heights.length - 1)] - y, steep = Math.hypot(sx, sz) / STEP, patch = fbm(x / 26, z / 26, 91, 3);
    let bare = clamp(smooth((patch - 0.40 - 0.42 * lush) / 0.10) + 0.0), grass = lush * (1 - bare) * (0.75 + 0.5 * patch);
    // The scraped fields lie in furrows, some of them already picked clean.
    const crop = w[1]; if (crop > 0.35) { const s = Math.sin((x * 0.9 + z * 0.28) * 0.42 + Math.sin(z * 0.02) * 3), strip = g2(x / 42, z / 42, 17); if (strip > 0.52) { bare = Math.max(bare, 0.35 + 0.5 * smooth(s)); grass *= 0.12; } }
    for (let a = 0; a < 3; a++) c[a] = lerp(c[a], d[a], bare);
    const rock = smooth((steep - 0.62) / 0.4), high = smooth((y - 58 - 14 * patch) / 14) * (1 - smooth((steep - 1.15) / 0.5)), shore = smooth((1.5 + patch - y) / 1.0), path = 1 - smooth((land.road[g] - 2.1 - patch * 1.4) / 1.5);
    let town = 0; for (const R of REGIONS) { const r = Math.hypot(x - R.at[0], z - R.at[1]); if (r < 26) town = Math.max(town, 1 - smooth((r - 7 - 9 * patch) / 3.5)); }
    for (let a = 0; a < 3; a++) { c[a] = lerp(c[a], rk[a], rock); c[a] = lerp(c[a], snow[a], high); c[a] = lerp(c[a], sand[a], shore); c[a] = lerp(c[a], q[a], Math.max(path, town * 0.9)); out[o + a] = c[a]; }
    out[o + 3] = 255 * clamp(grass * (1 - rock) * (1 - high) * (1 - shore) * (1 - path) * (1 - town));
  }
  return out;
}
/** How painted the land is: each region by its own `freed` (0 to 1), in patches while it is not wholly so. */
export function paintMap(freed, out = new Uint8Array(PAINT_SIZE * PAINT_SIZE)) {
  const n = PAINT_SIZE, f = REGIONS.map((r) => freed[r.id] ?? 1), of = shareNet();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * WORLD, z = ((j + 0.5) / n - 0.5) * WORLD, w = of(x, z); let v = 0; for (let k = 0; k < w.length; k++) v += w[k] * f[k]; const p = fbm(x / 58, z / 58, 131, 3); out[j * n + i] = 255 * clamp(smooth((v * 1.18 - p * 0.95 + 0.12) / 0.26)); }
  return out;
}
export { fbm, g2 };
