/** Where everything stands: towns round their squares, woods and fields between. Plain data, the same every time. */
import { hash, lerp, random } from '../paint/math.js';
import { GRID, REGIONS, STEP, WORLD, fbm, g2, heightAt, region, shares } from './land.js';
import { BUILDINGS, houseKinds } from './buildings.js';
import { PROPS } from './props.js';
import { upFrom } from '../figures/feet.js';

/** Each town: how many houses, what stands in it (`[kind, x, z, yaw, scale]` from its square), and which shops it has. */
export const TOWNS = {
  readme: { houses: 8, marks: [['sourcetree', 0, -24, 0], ['lectern', 0, -14.5, 0], ['windmill', 34, -30, -0.6], ['well', -9, 7, 0.4], ['stall', 12, 9, -2.2]], shops: ['magic', 'item', 'inn'] },
  corpus: { houses: 6, marks: [['library', 0, -26, 0], ['stall', 11, 8, -2.4], ['scarecrow', -40, 30, 0.6], ['well', -10, -6, 0]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  forkwood: { houses: 6, marks: [['greatfork', 0, -26, 0], ['stall', -12, 9, 2.3], ['well', 11, 6, 0]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  tollgate: { houses: 7, marks: [['tollhouse', 22, 26, 0.72], ['stall', -12, 6, 1.6], ['well', 2, -11, 0]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  leaderboard: { houses: 5, marks: [['arena', 0, -34, 0], ['tent', 24, 14, -2], ['tent', -25, 13, 2, 0.9], ['tent', -30, -6, 1.6, 0.8], ['stall', 12, 8, -2.2]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  moat: { houses: 8, marks: [['lighthouse', 23, 33, 0], ['ship', 62, 8, 0.5, 1.2], ['ship', 78, 42, 2.4], ['pier', 19.5, 6, 1.5708], ['stall', -12, 9, 2], ['crate', 17, -7, 0], ['crate', 19, 12, 1]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  shard: { houses: 5, marks: [['hoard', -4, -52, 0], ['stall', 12, 7, -2.2], ['well', -9, 5, 0]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  drycreek: { houses: 6, marks: [['watertower', 22, -20, 0.4], ['drywell', 0, -6, 0], ['stall', -12, 8, 2.1]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  capitol: { houses: 8, marks: [['capitol', 0, -32, 0], ['statue', -8, -9, 0.4, 1.4], ['statue', 8, -9, -0.4, 1.4], ['stall', 14, 10, -2.3]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  cloud: { houses: 3, marks: [['hall', 0, -30, 0], ['hall', -38, -8, 1.3], ['hall', 40, -14, -1.2], ['stall', 11, 9, -2.3]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  safehouse: { houses: 5, marks: [['cathedral', 0, -26, 0], ['well', -9, 6, 0], ['statue', 9, 5, -1]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  openeye: { houses: 8, marks: [['eyetower', 0, -34, 0], ['shrine', -46, 22, 1.2], ['eye', 10, 8, -2], ['eye', -10, 8, 2], ['obelisk', 9, -14, 0], ['obelisk', -9, -14, 0]], shops: ['arms', 'magic', 'item', 'inn', 'charm'] },
  blank: { houses: 0, marks: [['greatframe', 0, -34, 0], ['frame', 16, 10, 0.4], ['frame', -18, 4, -0.5]], shops: [] },
};
const SMALL = { flowers: 3.2, fern: 3, wheat: 9, reed: 3.4, pages: 2.2, mushroom: 1.6, lavender: 4 }, PER = 400;

/** How much level ground each of the big things wants: [middle x, middle z, wide, deep]. Houses say for themselves. */
const LEVEL = { windmill: [0, 0, 5.4, 5.4], library: [0, 0, 9, 9], tollhouse: [0, 0, 19, 7], arena: [0, -2, 30, 27], lighthouse: [0, 0, 6, 6], hoard: [0, 0, 20, 18], capitol: [0, -2.5, 24, 17], hall: [0, -3.5, 21, 10], cathedral: [0, -8, 16, 24], eyetower: [0, 0, 16, 16], greatfork: [0, 0, 8, 8], greatframe: [0, 0, 22, 3], watertower: [0, 0, 5, 5], tent: [0, 0, 4.4, 4.4], stall: [0, 0, 3.4, 3], sourcetree: [0, 0, 5, 5], well: [0, 0, 2.8, 2.8], drywell: [0, 0, 3, 3], mirror: [0, 0, 3, 3], shrine: [0, 0, 2.4, 2.4] };
const spread = (blocks) => { let a = 9, b = -9, c = 9, d = -9; for (const q of blocks) { if (q.y) continue; const x = q.x ?? 0, z = q.z ?? 0; a = Math.min(a, x - q.w / 2); b = Math.max(b, x + q.w / 2); c = Math.min(c, z - q.d / 2); d = Math.max(d, z + q.d / 2); } return [(a + b) / 2, (c + d) / 2 + 0.6, b - a + 1.2, d - c + 2.4]; };
/** Levels the ground under what stands at (x, z), to the height it has in the middle of it, easing back to the lie of the land over some meters. What is level already (`held`) stays so, and what stands right by it goes to its height. */
function level(land, held, [mx, mz, w, d], x, z, yaw, s = 1) {
  const c = Math.cos(yaw), n = Math.sin(yaw), X = x + (mx * c + mz * n) * s, Z = z + (-mx * n + mz * c) * s, W = (w * s) / 2 + STEP * 0.75, D = (d * s) / 2 + STEP * 0.75, OUT = 5, reach = Math.hypot(W, D) + OUT; let sum = 0, all = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = (i / 4) * w * s, b = (j / 4) * d * s; sum += heightAt(land.heights, X + a * c + b * n, Z - a * n + b * c); all++; } let y = Math.max(0.6, sum / all);
  const lo = (v) => Math.max(0, Math.floor((v - reach + WORLD / 2) / STEP)), hi = (v) => Math.min(GRID - 1, Math.ceil((v + reach + WORLD / 2) / STEP));
  const off = (i, j) => { const dx = i * STEP - WORLD / 2 - X, dz = j * STEP - WORLD / 2 - Z, a = Math.abs(dx * c - dz * n) - W, b = Math.abs(dx * n + dz * c) - D; return Math.hypot(Math.max(0, a), Math.max(0, b)); }; let by = 0, there = 0;
  for (let j = lo(Z); j <= hi(Z); j++) for (let i = lo(X); i <= hi(X); i++) { const o = j * GRID + i; if (held[o] && off(i, j) < 2.1) { by += land.heights[o]; there++; } } if (there) y = by / there;
  for (let j = lo(Z); j <= hi(Z); j++) for (let i = lo(X); i <= hi(X); i++) { const f = off(i, j), o = j * GRID + i; if (f >= OUT || held[o]) continue; const t = 1 - f / OUT, k = t * t * (3 - 2 * t); if (f === 0) held[o] = 1; land.heights[o] += (y - land.heights[o]) * k; }
}
/** What lies as the ground does. */
const LEANS = /^(flag\d|chest|bench|barrels|planter|log|stump)$/;
/** What has to stand with its foot in the ground all round, however that slopes. */
const FOOTED = { rock: 1.4, shard: 1.3, rack: 1.0, pipe: 1.3, obelisk: 0.7, statue: 0.7, crate: 1.1, cone: 0.3, eye: 0.6, frame: 1.1, stump: 0.5, log: 1.0, barrels: 0.9, planter: 0.8, bench: 0.9, lectern: 0.5, lamp: 0.2 };

/** Everything placed: `{ kind, v, x, y, z, yaw, s, seed }`, and the towns' own places to know about. */
export function makeLayout(land) {
  const things = [], held = new Uint8Array(GRID * GRID), places = {}, at = (x, z) => heightAt(land.heights, x, z), roadAt = (x, z) => land.road[Math.round((z + WORLD / 2) / STEP) * GRID + Math.round((x + WORLD / 2) / STEP)] ?? 99;
  const put = (kind, x, z, yaw = 0, s = 1, more = {}) => { const t = { kind, v: 0, x, y: at(x, z), z, yaw, s, seed: hash(x * 10, z * 10) * 9, ...more }; things.push(t); const b = BUILDINGS[kind], flat = b?.blocks ? spread(b.blocks) : LEVEL[kind]; if (flat) level(land, held, flat, x, z, yaw, typeof s === 'number' ? s : 1); return t; };
  /** Sets a thing down on the ground as it now lies. */
  const settle = (t) => { if (LEANS.test(t.kind)) { t.y = at(t.x, t.z); const R = (t.kind.startsWith('flag') ? 1 : FOOTED[t.kind] ?? 0.7) * t.s, u = (t.up = upFrom(at, t.x, t.z, R)); let low = 0; for (let i = 0; i < 8; i++) { const a = Math.sin(i * 0.7854) * R, b = Math.cos(i * 0.7854) * R; low = Math.min(low, at(t.x + a, t.z + b) - t.y + (u[0] * a + u[2] * b) / u[1]); } t.y += low; return; } if (t.kind === 'ship') t.y = 0; else if (t.kind === 'pier') t.y = 0.55; else { t.y = at(t.x, t.z); const r = FOOTED[t.kind]; if (r) for (let i = 0; i < 8; i++) t.y = Math.min(t.y, at(t.x + Math.sin(i * 0.7854) * r * t.s, t.z + Math.cos(i * 0.7854) * r * t.s)); } };
  for (const R of REGIONS) {
    const T = TOWNS[R.id], [cx, cz] = R.at, rand = random(R.id.length * 77 + R.id.charCodeAt(1)), taken = [], shops = {};
    const [, lx, lz] = T.marks[0], look = Math.hypot(lx, lz), open = (x, z, r) => { if (look < 20 || r < 3) return true; const k = Math.max(0.2, Math.min(1, ((x - cx) * lx + (z - cz) * lz) / (look * look))); return Math.hypot(x - cx - lx * k, z - cz - lz * k) > r + 3.5; }; // (What a town is known for can be seen from its square.)
    const dry = (x, z) => land.rivers.every((v, k) => land.water[k][Math.round((z + WORLD / 2) / STEP) * GRID + Math.round((x + WORLD / 2) / STEP)] > v.wide / 2 + 5);
    const free = (x, z, r) => open(x, z, r) && (r < 3 || dry(x, z)) && taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r) && roadAt(x, z) > r * 0.8 + 1.6 && at(x, z) > 1.2;
    for (const [kind, x, z, yaw = 0, s = 1] of T.marks) { const b = BUILDINGS[kind], big = b ? (b.walls ? 15 : (b.solid ?? 1) + 2) : 2; taken.push([cx + x, cz + z, big]); put(kind, cx + x, cz + z, yaw, s); }
    if (R.id !== 'blank') { taken.push([cx, cz, 12]); put('mirror', cx - 6, cz - 7, 0.6); taken.push([cx - 6, cz - 7, 2.5]); } else put('mirror', cx + 9, cz + 12, -0.7);
    // The shops face the square; the houses stand behind.
    const ring = (kind, r0, r1, tell) => { for (let tries = 0; tries < 220; tries++) { const a = rand() * Math.PI * 2, r = lerp(r0, r1, rand() * (0.3 + tries / 220)), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (!free(x, z, 4.6)) continue; const yaw = Math.atan2(cx - x, cz - z); taken.push([x, z, 4.4]); put(kind, x, z, yaw); const [dx, dz] = BUILDINGS[kind].door; tell?.([x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)], yaw); return true; } return false; };
    for (const s of T.shops) ring(`${R.id}_${s}`, 14.5, 34, (door, yaw) => { shops[s] = { door, yaw }; });
    const kinds = houseKinds(R.id); for (let i = 0; i < T.houses; i++) ring(kinds[i % kinds.length], 23, 46);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4, x = cx + Math.sin(a) * 11.5, z = cz + Math.cos(a) * 11.5; if (R.id !== 'blank' && free(x, z, 0.6)) { put('lamp', x, z, rand() * 6); taken.push([x, z, 1]); } }
    if (R.id !== 'blank') {
      // Paving, thinning out toward the edge of the square; and the small things people put by their doors.
      // (Each stone as big as its neighbors leave it.)
      const laid = []; for (let i = 0; i < 2600 && laid.length < 330; i++) { const a = rand() * 6.2832, r = 12.4 * Math.sqrt(rand()), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (laid.every((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 > 0.95) && (r < 7 || rand() > (r - 7) / 5.6)) laid.push([x, z, 0]); }
      const gap = laid.map(([x, z], i) => Math.min(...laid.map((q, k) => (k === i ? 9 : Math.hypot(q[0] - x, q[1] - z))))); laid.forEach((q, i) => { q[2] = gap[i] / 2; }); for (let k = 0; k < 2; k++) laid.forEach((q, i) => { q[2] = Math.min(0.74, ...laid.map((o, m) => (m === i ? 9 : Math.hypot(o[0] - q[0], o[1] - q[1]) - o[2]))); });
      laid.forEach(([x, z, r], i) => { if (r > 0.3) put(`flag${i % 4}`, x, z, rand() * 6.28, r - 0.035); });
      for (let i = 0; i < 16; i++) { const a = rand() * 6.28, r = 11 + rand() * 22, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, kind = ['planter', 'bench', 'barrels', 'planter'][i % 4]; if (free(x, z, 0.7) && Math.hypot(at(x + 1, z) - at(x - 1, z), at(x, z + 1) - at(x, z - 1)) < 0.4) { put(kind, x, z, Math.atan2(cx - x, cz - z)); taken.push([x, z, 1]); } }
    }
    places[R.id] = { shops, taken, mirror: R.id === 'blank' ? [cx + 9, cz + 12] : [cx - 6, cz - 7] };
  }
  for (const b of land.bridges) things.push({ kind: 'bridge', v: 0, x: b.at[0], y: (b.ends[0] + b.ends[1]) / 2, z: b.at[1], yaw: b.yaw, s: [1, 1, b.long], walls: [[-2.55, 0, 0.3, b.long * 0.96], [2.55, 0, 0.3, b.long * 0.96]], seed: 1, tilt: Math.atan2(b.ends[1] - b.ends[0], b.long) });
  // Signposts where roads leave towns.
  for (const line of land.roads) { const p = line[Math.min(line.length - 1, 14)], q = line[Math.min(line.length - 1, 15)], a = Math.atan2(q[0] - p[0], q[1] - p[1]), open = (x, z) => Object.values(places).every((P) => P.taken.every(([u, v, w]) => Math.hypot(u - x, v - z) > w + 0.8)); for (const [side, on] of [[3.6, 0], [-3.6, 0], [3.6, 5], [-3.6, 5], [3.6, 9], [-3.6, 9]]) { const x = p[0] + Math.cos(a) * side + Math.sin(a) * on, z = p[1] - Math.sin(a) * side + Math.cos(a) * on; if (open(x, z)) { put('signpost', x, z, a); break; } } }
  for (const t of things) if (t.kind !== 'bridge') settle(t);
  // What grows: in groves, off the roads, out of the water, thinner on steep ground.
  const cell = 5, n = Math.floor(WORLD / cell), last = new Map(), wide = (kind, s) => Math.max(PROPS[kind].solid ?? 0.4, FOOTED[kind] ?? 0) * s;
  // (Nothing big grows into another.)
  const plant = (i, j, kind, x, z, yaw, s, more) => { if (!PROPS[kind].small) { const r = wide(kind, s); for (let b = j - 1; b <= j; b++) for (let a = i - 1; a <= i + 1; a++) { const o = last.get(b * n + a); if (o && Math.hypot(o[0] - x, o[1] - z) < o[2] + r + 0.5) return; } last.set(j * n + i, [x, z, r]); } settle(put(kind, x, z, yaw, s, more)); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r1 = hash(i, j, 1), r2 = hash(i, j, 2), x = (i + r1) * cell - WORLD / 2, z = (j + r2) * cell - WORLD / 2, y = at(x, z);
    if (y < -1.0) continue;
    const w = shares(x, z); let k = 0; for (let a = 1; a < w.length; a++) if (w[a] > w[k]) k = a;
    // (Where two regions meet their trees mingle.)
    let pick = hash(i, j, 3), who = k; for (let a = 0; a < w.length; a++) { pick -= w[a]; if (pick < 0) { who = a; break; } }
    const R = REGIONS[who], grove = fbm(x / 46, z / 46, 201, 2), near = roadAt(x, z), steep = Math.hypot(at(x + 2, z) - y, at(x, z + 2) - y) / 2, T = REGIONS[k], town = Math.hypot(x - T.at[0], z - T.at[1]);
    let u = hash(i, j, 4) * (PER / (cell * cell));
    for (const [kind, d] of Object.entries(R.flora)) {
      const small = SMALL[kind], P = PROPS[kind]; if (!P) continue;
      const many = d * (small ? small * (0.4 + 1.2 * grove) : kind === 'rock' || kind === 'banner' ? 1 : 2.1 * Math.max(0, (grove - 0.36) * 3.4));
      if ((u -= many) >= 0) continue;
      if (P.wet ? y > 1.4 || y < -0.4 : y < 0.9) break;
      if (near < (small ? 2.6 : 5) || (!small && steep > 1.0) || (small && steep > 0.8)) break;
      if (town < (small ? 13 : 30)) break;
      if (town < 60 && places[T.id].taken.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + (small ? -0.5 : 3.2))) break;
      if (kind === 'snowpine' && y < 40) { plant(i, j, 'pine', x, z, r1 * 6, 0.8 + 0.5 * r2, { v: i % 2 }); break; }
      plant(i, j, kind, x, z, r1 * 6.28, (small ? 0.85 : 0.78) + 0.5 * r2, { v: Math.floor(hash(i, j, 5) * P.variants) });
      break;
    }
  }
  return { things, places };
}
/** Whether a spot will do to stand on: dry, level enough, and clear. */
export function standable(land, x, z) { const y = heightAt(land.heights, x, z); return y > 0.4 && Math.hypot(heightAt(land.heights, x + 1.5, z) - y, heightAt(land.heights, x, z + 1.5) - y) < 1.4; }
export { region, g2 };
