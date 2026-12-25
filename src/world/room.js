/**
 * How much of the ground each thing takes up, for those that are not just as wide as they are `solid`: `walls` [x, z, wide, deep], `rounds` [x, z, r],
 * and `treads` one can walk on [x, z, wide, deep, how high]. A list of lists goes by the thing's variant. (Houses work out their own.)
 */
const { sin, cos, PI } = Math, ring = (n, r, w, from = 0, to = 2 * PI) => Array.from({ length: n }, (_, i) => { const a = from + ((to - from) * i) / (n - 1); return [sin(a) * r, cos(a) * r, w]; });
const stairs = (z, wide, deep, n) => Array.from({ length: n }, (_, i) => [0, z - i * 0.35, wide, deep, 0.2 + i * 0.2]);
export const ROOM = {
  hedge: { walls: [[0, 0, 2.1, 0.8]] }, log: { walls: [[0, 0, 3.2, 0.66]] }, pipe: { walls: [[0, 0, 4.8, 1.1]] }, rail: { walls: [[0, 0, 2.5, 0.24]] }, crate: { walls: [[0.05, 0.2, 2.7, 1.6]] },
  rack: { walls: [[0.17, -0.45, 1.5, 1.95]] }, frame: { by: [{ walls: [[0.1, -0.2, 2.9, 0.5]] }, { walls: [[-0.2, 0.25, 2.9, 0.5]] }] }, rock: { rounds: [[0.1, 0, 0.95]] }, shard: { rounds: [[-0.05, -0.2, 1.1]] }, cactus: { rounds: [[0, 0, 0.5]] },
  pine: { rounds: [[0, 0, 1.25]] }, snowpine: { rounds: [[0, 0, 1.35]] }, cypress: { rounds: [[0, 0, 0.5]] }, cherry: { by: [{ rounds: [[-0.15, 0, 0.45]] }, { rounds: [[0.2, 0, 0.45]] }] },
  chest: { walls: [[0, 0.02, 1.04, 0.74]] }, stall: { walls: [[0, 0, 2.86, 1.24]] }, planter: { walls: [[0, 0, 1.62, 0.66]] }, bench: { walls: [[0, -0.05, 1.8, 0.6]] }, barrels: { walls: [[0.36, 0.1, 1.55, 1.05]] }, scarecrow: { walls: [[0, 0, 2, 0.4]] },
  tent: { rounds: [[0, 0, 2]] }, sourcetree: { rounds: [[0, 0, 2.45]] }, greatfork: { rounds: [[0, 0, 3.4], ...ring(9, 3.7, 0.6)] }, watertower: { rounds: [[0, 0, 2.45]] }, eyetower: { rounds: [[0, 0, 6.9]] }, windmill: { rounds: [[0, 0, 2.6]] },
  hoard: { rounds: [[0, 0, 5], ...Array.from({ length: 9 }, (_, i) => { const a = -2.4 + i * 0.6; return [sin(a) * 7.5, 1 - cos(a) * 7.5, 2.4]; })] },
  // (Its tiers go round three sides of the sand.)
  arena: { rounds: ring(26, 13.6, 2.75, PI - 2.2, PI + 2.2) },
  greatframe: { walls: [[0, 0, 20.4, 1.5]] },
  capitol: { walls: [[0, -5, 20.3, 9.2], ...Array.from({ length: 8 }, (_, i) => [-7.7 + i * 2.2, 0.8, 1.3, 1.3])], treads: stairs(3.4, 18, 4, 6) },
  cathedral: { walls: [[0, -9.25, 12.2, 18.9]], rounds: [[5.2, 0.8, 1.95], [-5.2, 0.8, 1.95]], treads: stairs(3.2, 11, 4, 4) },
  hall: { walls: [[0, -3.9, 18.3, 8.5]] },
};
/** What `kind` (its variant `v`) takes up, or null if it only has its `solid`. */
export const roomOf = (kind, v = 0) => { const r = ROOM[kind]; return r ? (r.by ? r.by[v % r.by.length] : r) : null; };
