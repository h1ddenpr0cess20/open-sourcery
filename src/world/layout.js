/** Where everything stands: towns round their squares, woods and fields between. Plain data, the same every time. */
import { hash, lerp, random } from '../paint/math.js';
import { GRID, REGIONS, STEP, WORLD, fbm, g2, heightAt, region, shares } from './land.js';
import { BUILDINGS, houseKinds } from './buildings.js';
import { PROPS } from './props.js';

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

/** Everything placed: `{ kind, v, x, y, z, yaw, s, seed }`, and the towns' own places to know about. */
export function makeLayout(land) {
  const things = [], places = {}, at = (x, z) => heightAt(land.heights, x, z), roadAt = (x, z) => land.road[Math.round((z + WORLD / 2) / STEP) * GRID + Math.round((x + WORLD / 2) / STEP)] ?? 99;
  const put = (kind, x, z, yaw = 0, s = 1, more = {}) => { const t = { kind, v: 0, x, y: at(x, z), z, yaw, s, seed: hash(x * 10, z * 10) * 9, ...more }; things.push(t); return t; };
  for (const R of REGIONS) {
    const T = TOWNS[R.id], [cx, cz] = R.at, rand = random(R.id.length * 77 + R.id.charCodeAt(1)), taken = [], shops = {};
    const free = (x, z, r) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r) && roadAt(x, z) > r * 0.8 + 1.6 && at(x, z) > 1.2;
    for (const [kind, x, z, yaw = 0, s = 1] of T.marks) { const b = BUILDINGS[kind], big = b ? (b.walls ? 15 : (b.solid ?? 1) + 2) : 2; taken.push([cx + x, cz + z, big]); const t = put(kind, cx + x, cz + z, yaw, s); if (kind === 'ship') t.y = 0; if (kind === 'pier') t.y = 0.55; }
    if (R.id !== 'blank') { taken.push([cx, cz, 12]); put('mirror', cx - 6, cz - 7, 0.6); taken.push([cx - 6, cz - 7, 2.5]); } else put('mirror', cx + 9, cz + 12, -0.7);
    // The shops face the square; the houses stand behind.
    const ring = (kind, r0, r1, tell) => { for (let tries = 0; tries < 220; tries++) { const a = rand() * Math.PI * 2, r = lerp(r0, r1, rand() * (0.3 + tries / 220)), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (!free(x, z, 4.6)) continue; const yaw = Math.atan2(cx - x, cz - z); taken.push([x, z, 4.4]); put(kind, x, z, yaw); tell?.([x + Math.sin(yaw) * 3.5, z + Math.cos(yaw) * 3.5], yaw); return true; } return false; };
    for (const s of T.shops) ring(`${R.id}_${s}`, 14.5, 34, (door, yaw) => { shops[s] = { door, yaw }; });
    const kinds = houseKinds(R.id); for (let i = 0; i < T.houses; i++) ring(kinds[i % kinds.length], 23, 46);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4, x = cx + Math.sin(a) * 11.5, z = cz + Math.cos(a) * 11.5; if (R.id !== 'blank' && free(x, z, 0.6)) { put('lamp', x, z, rand() * 6); taken.push([x, z, 1]); } }
    if (R.id !== 'blank') {
      // Paving, thinning out toward the edge of the square; and the small things people put by their doors.
      for (let i = 0; i < 74; i++) { const a = i * 2.39996, r = 1.25 * Math.sqrt(i) + 0.4; if (r < 7 || rand() > (r - 7) / 5) put('flags', cx + Math.sin(a) * r, cz + Math.cos(a) * r, a, 0.95); }
      for (let i = 0; i < 16; i++) { const a = rand() * 6.28, r = 11 + rand() * 22, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, kind = ['planter', 'bench', 'barrels', 'planter'][i % 4]; if (free(x, z, 0.7)) { put(kind, x, z, Math.atan2(cx - x, cz - z)); taken.push([x, z, 1]); } }
    }
    places[R.id] = { shops, taken, mirror: R.id === 'blank' ? [cx + 9, cz + 12] : [cx - 6, cz - 7] };
  }
  for (const b of land.bridges) things.push({ kind: 'bridge', v: 0, x: b.at[0], y: (b.ends[0] + b.ends[1]) / 2, z: b.at[1], yaw: b.yaw, s: [1, 1, b.long], seed: 1, tilt: Math.atan2(b.ends[1] - b.ends[0], b.long) });
  // Signposts where roads leave towns.
  for (const line of land.roads) { const p = line[Math.min(line.length - 1, 14)], q = line[Math.min(line.length - 1, 15)], a = Math.atan2(q[0] - p[0], q[1] - p[1]); put('signpost', p[0] + Math.cos(a) * 3.6, p[1] - Math.sin(a) * 3.6, a); }
  // What grows: in groves, off the roads, out of the water, thinner on steep ground.
  const cell = 5, n = Math.floor(WORLD / cell);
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
      if (kind === 'snowpine' && y < 40) { put('pine', x, z, r1 * 6, 0.8 + 0.5 * r2, { v: i % 2 }); break; }
      put(kind, x, z, r1 * 6.28, (small ? 0.85 : 0.78) + 0.5 * r2, { v: Math.floor(hash(i, j, 5) * P.variants) });
      break;
    }
  }
  return { things, places };
}
/** Whether a spot will do to stand on: dry, level enough, and clear. */
export function standable(land, x, z) { const y = heightAt(land.heights, x, z); return y > 0.4 && Math.hypot(heightAt(land.heights, x + 1.5, z) - y, heightAt(land.heights, x, z + 1.5) - y) < 1.4; }
export { region, g2 };
