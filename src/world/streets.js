/** How each town builds: the blocks (world/houses.js) of its houses and of its five shops. */

// ———————————————————————————————————————————————— shapes of house, in any town's stuff
/** One room and a loft, its chimney up the end wall. */
const cottage = (s, o = {}) => [{ ...s, w: 5.8, d: 4.6, h: 2.75, floors: 1, front: 'w d w', back: 'w . w', left: 'w', right: '.', stack: { side: 'right' }, dormers: s.roof.type ? null : [{ x: -1.45 }, { x: 1.45, lit: false }], ...o, roof: { up: 2.5, ...s.roof, ...o.roof } }];
/** A long house with a wing toward the street. */
const ell = (s, o = {}) => [
  { ...s, w: 6.2, d: 4.2, z: -0.85, h: 2.75, floors: 1, front: 'w1.55 d1.5 .3.15', back: 'w . w', left: 'w', right: '.', hood: false, stack: { side: 'left' }, attic: null, ...o, left: '.', roof: { up: 2.35, ...s.roof, ...o.roof } },
  { ...s, x: 1.55, z: 1.45, w: 2.9, d: 2.5, h: 2.75, floors: 1, front: 'W', left: '.', right: 'w', back: '.', plainBack: true, attic: 'v', ...o, stack: null, chimney: null, dormers: null, roof: { up: 1.75, ...s.roof, ...o.roof, ridge: 'z', verge: [0.38, 0], over: 0.36 } }];
/** Two floors, the upper one leaning out over the lower. */
const jettied = (s, o = {}) => [
  { ...s, w: 5.0, d: 4.3, h: 2.7, floors: 1, front: 'w d w', back: 'w . w', left: 'w', right: 'w', roof: null, ...o.lower },
  { ...s, y: 0.32 + 2.7, z: 0.16, w: 5.3, d: 4.75, h: 2.5, floors: 1, front: 'w w w', back: 'w . w', left: 'w', right: 'w', jetty: 0.24, crossed: true, attic: 'v', chimney: [-1.35, -1.0], ...o.upper, roof: { up: 2.6, ...s.roof, ridge: 'z', ...o.roof } }];
/** Two floors, plain and square. */
const upright = (s, o = {}) => [{ ...s, w: 5.2, d: 4.5, h: 2.6, floors: 2, front: ['w d w', 'w w w'], back: ['w . w', 'w . w'], left: ['w', 'w'], right: ['.', '.'], stack: { side: 'right' }, hood: true, ...o, roof: { up: 2.2, ...s.roof, ...o.roof } }];
/** Tall and thin, its gable to the street. */
const tall = (s, o = {}) => [{ ...s, w: 4.3, d: 5.0, h: 2.55, floors: 3, front: ['w1.6 d1.7', 't t', 't t'], back: ['w', 'w w', 'w w'], left: ['.', '.', '.'], right: ['.', 'w', 'w'], chimney: [-1.0, -1.2], ...o, roof: { up: 2.3, ridge: 'z', ...s.roof, ...o.roof } }];
/** A shop: a door, a wide window with an awning, and what it sells over them on a board. */
const shop = (s, sells, o = {}) => [{ ...s, w: 5.8, d: 4.6, h: 3.05, floors: 1, front: 'd1.7 S3.1', back: 'w . w', left: '.', right: 'w', box: null, shutters: false, attic: 'e', stack: { side: 'left' }, chimney: null, dormers: null, hood: false, shop: sells, ...o, roof: { up: 2.75, ridge: 'z', ...s.roof, ...o.roof } }];

// ———————————————————————————————————————————————— what each town has
const S = {
  readme: { wall: '#f1e7ce', trim: '#6b4a34', timber: true, door: '#5f8a6a', box: '#e0574a', stone: '#aba298', roof: { color: '#c9a45c', thatch: true } },
  corpus: { wall: '#e2c088', trim: '#5e4030', timber: true, door: '#7a3f34', box: '#e8a53c', shutters: true, shutter: '#4f7a78', stone: '#b09c84', roof: { color: '#a9583e' } },
  forkwood: { wall: '#a5815a', trim: '#4a3628', wallKind: 'wood', boards: 'log', timber: false, door: '#5a3a28', box: '#e8c04a', shutters: true, shutter: '#5d7c4e', stone: '#8f8a80', roof: { color: '#5c7a56' } },
  tollgate: { wall: '#c9ab88', trim: '#6b5a50', wallKind: 'stone', quoins: '#dcc7a4', timber: false, door: '#5a4a6a', shutters: true, shutter: '#7a4a44', stone: '#a08672', roof: { color: '#6d7488' } },
  leaderboard: { wall: '#f3e3cc', trim: '#f7efe2', trimKind: 'wood', timber: false, door: '#4f7aa6', shutters: true, shutter: '#d2705a', box: '#f0b2c4', stone: '#c0b2a0', roof: { color: '#c1674a' } },
  moat: { wall: '#a9543f', trim: '#f0e8d8', timber: false, door: '#3f5f6a', stone: '#9a948e', bands: true, roof: { color: '#56616e' } },
  shard: { wall: '#b4aa9e', trim: '#5c463a', wallKind: 'stone', timber: false, door: '#4a6f8a', shutters: true, shutter: '#8a4a3c', stone: '#8a8890', roof: { color: '#5a6078', snow: true } },
  drycreek: { wall: '#d9a778', trim: '#7a5438', timber: false, door: '#4f8a8a', stone: '#b28a68', stepless: false, roof: { color: '#a5714c' } },
  capitol: { wall: '#f1ead9', trim: '#d6ccb6', trimKind: 'stone', frameKind: 'stone', timber: false, door: '#3a4a5e', shutters: true, shutter: '#4a5f74', stone: '#cfc6b4', bands: true, pilasters: true, roof: { color: '#7d8a9c' } },
  cloud: { wall: '#9aa3a8', trim: '#4d5560', wallKind: 'metal', boards: 'plank', timber: false, door: '#c08a3a', stone: '#8d8f94', roof: { color: '#66727f', kind: 'metal' } },
  safehouse: { wall: '#f8f2e6', trim: '#cdb795', timber: false, door: '#7a86b4', box: '#a08ac6', stone: '#dccfb8', roof: { color: '#c98e68' } },
  openeye: { wall: '#6a6472', trim: '#d2a544', trimKind: 'metal', timber: false, door: '#2e2a36', stone: '#4e4a56', bands: true, pilasters: true, roof: { color: '#3d3947' } },
  blank: { wall: '#e0d6c6', trim: '#a89c8c', timber: true, door: '#b8ac9a', stone: '#cfc6b8', roof: { color: '#a39a8e' } },
};
const arched = (blocks) => blocks.map((b) => ({ ...b, ...Object.fromEntries(['front', 'back', 'left', 'right'].map((k) => [k, [].concat(b[k] ?? '.').map((t) => t.replace(/[wt]/g, 'a').replace(/d/g, 'A'))])) }));
const mansard = (color) => ({ type: 'hip', profile: [[0, 0], [0.55, 1.75], [1.35, 2.15]], color, over: 0.22 });
/** A rack of pipes and a turning vent, such as they put on everything in the Cloud. */
const vents = (q, b, H) => { const y = H + (b.roof.parapet ?? 0) - 0.4; q.color('#7d8894').kind('metal'); for (const x of [-1.2, 0.9]) q.at([x, y, -0.4], null, (s) => s.lathe([[0.30, 0], [0.30, 0.9], [0.46, 0.95], [0.46, 1.12], [0, 1.34]], 12)); q.tube([[b.w / 2 + 0.16, 0, 0.9], [b.w / 2 + 0.16, H + 0.75, 0.9], [b.w / 2 - 0.7, H + 0.75, 0.9], [b.w / 2 - 0.7, H - 0.1, 0.9]], 0.11, { sides: 8 }); for (const v of [0.6, H * 0.6]) q.at([b.w / 2 + 0.08, v, 0.9], null, (s) => s.box(0.2, 0.09, 0.34)); };
const ladder = (x, z, h) => (q) => { q.color('#8a6040').kind('wood'); for (const m of [-0.24, 0.24]) q.tube([[x + m, -0.32, z + 0.55], [x + m, h, z + 0.02]], 0.04, { sides: 5 }); for (let y = 0.1; y < h - 0.1; y += 0.36) { const Z = z + 0.55 - 0.53 * ((y + 0.32) / (h + 0.32)); q.tube([[x - 0.28, y, Z], [x + 0.28, y, Z]], 0.03, { sides: 5 }); } };

export const STREETS = {
  readme: [cottage(S.readme), ell(S.readme, { box: '#5a72c4', wall: '#eddcbc', door: '#3f6da3' }), jettied({ ...S.readme, door: '#8a4a34', roof: { color: '#a65c40' } })],
  corpus: [cottage(S.corpus, { dormers: null, attic: 'v' }), jettied({ ...S.corpus, wall: '#e9d3a4', shutters: false, door: '#4f7a78' }), ell({ ...S.corpus, wall: '#d9ae72', roof: { color: '#cda75a', thatch: true } })],
  forkwood: [cottage(S.forkwood, { roof: { up: 3.1 }, attic: 'v' }), ell({ ...S.forkwood, roof: { color: '#6b6a4a' } }), upright({ ...S.forkwood, wall: '#96724e', roof: { color: '#5c7f7a' } }, { roof: { up: 2.8 } })],
  tollgate: [cottage(S.tollgate, { dormers: null, attic: 'v' }), upright(S.tollgate, { roof: { type: 'hip', profile: [[0, 0], [2.67, 2.2]], up: 2.2 }, stack: null, chimney: [-1.6, -0.6], right: ['w', 'w'] }), ell({ ...S.tollgate, roof: { color: '#84503c' } })],
  leaderboard: [cottage(S.leaderboard), tall({ ...S.leaderboard, wall: '#c9dbe0', door: '#d2705a', shutters: false, roof: { color: '#4f7aa6' } }, { floors: 2, front: ['w1.6 d1.7', 'w w'], back: ['w', 'w w'], left: ['.', '.'], right: ['w', 'w'], attic: 'o' }), upright({ ...S.leaderboard, wall: '#f0d9a6', shutter: '#5f8f54', roof: { color: '#d29a42' } })],
  moat: [tall(S.moat, { stepped: true, hoist: true, attic: 'v' }), tall({ ...S.moat, wall: '#8fb0ba', door: '#a9543f' }, { floors: 2, h: 2.7, w: 4.7, front: ['W1.9 d1.7', 't t'], back: ['w', 'w w'], left: ['.', '.'], right: ['w', 'w'], attic: 'o', roof: { up: 2.7 } }), tall({ ...S.moat, wall: '#e2ae98' }, { stepped: true, attic: 'o', roof: { up: 2.6 } })],
  shard: [cottage(S.shard, { dormers: null, attic: 'v', roof: { over: 0.75, verge: [0.6, 0.6] } }), [
    { ...S.shard, w: 5.4, d: 4.6, h: 2.5, floors: 1, front: 'w d w', back: 'w . w', left: 'w', right: '.', roof: null },
    { ...S.shard, y: 2.82, w: 5.75, d: 4.95, h: 2.4, floors: 1, front: 'w w w', back: 'w . w', left: 'w', right: '.', wall: '#8a6248', wallKind: 'wood', boards: 'log', box: '#d9574a', shutters: false, attic: 'v', jetty: 0.18, chimney: [-1.4, -1.0], roof: { ...S.shard.roof, up: 2.3, ridge: 'z', over: 0.8, verge: [0.8, 0.6] } }]],
  drycreek: [
    [{ ...S.drycreek, w: 5.8, d: 4.6, h: 2.95, floors: 1, front: 'w d w', back: 'w . w', left: 'w', right: 'w', vigas: true, roof: { type: 'flat', parapet: 0.45 } }],
    [{ ...S.drycreek, wall: '#cf9668', w: 6.4, d: 4.6, h: 2.95, floors: 1, front: '.0.5 w1.8 d1.8 w1.8', back: 'w . w', left: 'w', right: 'w', vigas: true, roof: { type: 'flat', parapet: 0.45 }, ladder: -2.82, more: ladder(-2.82, 2.32, 3.5) }, { ...S.drycreek, wall: '#d6a070', x: 1.2, y: 0.32 + 2.9, z: -0.7, w: 3.3, d: 2.9, h: 2.7, floors: 1, front: 'd1.7 .1.4', back: 'w', left: '.', right: 'w', stepless: true, vigas: true, roof: { type: 'flat', parapet: 0.36 }, }],
    [{ ...S.drycreek, wall: '#dcb48a', wallKind: 'wood', boards: 'plank', w: 5.6, d: 4.8, h: 2.9, floors: 1, front: 'w d w', back: 'w . w', left: 'w', right: 'w', falseFront: 1.75, chimney: [-1.5, -1.1], roof: { color: '#a5714c', up: 1.5, ridge: 'z' } }]],
  capitol: [upright(S.capitol, { w: 6.0, h: 2.8, stack: null, right: ['w', 'w'], chimney: [-2.0, -0.6], hood: true, roof: { type: 'hip', profile: [[0, 0], [2.67, 1.7]], up: 1.7 } }), upright({ ...S.capitol, wall: '#e6dac0' }, { w: 5.2, h: 2.6, floors: 3, front: ['w d w', 'w w w', 'w w w'], back: ['w . w', 'w . w', 'w . w'], left: ['w', 'w', 'w'], right: ['w', 'w', 'w'], stack: null, chimney: [-1.6, -0.6], roof: { type: 'hip', profile: [[0, 0], [2.67, 1.8]], up: 1.8 } })],
  cloud: [[{ ...S.cloud, w: 6.0, d: 4.8, h: 3.0, floors: 1, front: 'W d', back: 'w . w', left: 'w', right: '.', roof: { ...S.cloud.roof, up: 1.35, over: 0.35, plain: false }, more: (q, b, H) => vents(q, { ...b, roof: { parapet: 1.15 } }, H) }], [{ ...S.cloud, wall: '#8d979c', w: 5.6, d: 4.8, h: 2.6, floors: 2, front: ['w d w', 'W W'], back: ['w . w', 'w . w'], left: ['w', 'w'], right: ['.', '.'], bands: true, roof: { type: 'flat', parapet: 0.4, coping: true }, more: vents }]],
  safehouse: [arched(cottage(S.safehouse, { dormers: null, box: null, hood: false, attic: 'o', roof: { up: 1.8 } })), arched(upright(S.safehouse, { stack: null, right: ['w', 'w'], chimney: [-1.5, -0.8], roof: { type: 'hip', profile: [[0, 0], [2.67, 1.35]], up: 1.35 } }))],
  openeye: [upright(S.openeye, { w: 5.0, h: 2.8, stack: null, right: ['t', 't'], left: ['t', 't'], front: ['t d t', 't t t'], chimney: null, roof: mansard('#3d3947') }), tall({ ...S.openeye, wall: '#55505f' }, { w: 4.6, d: 4.6, h: 2.7, front: ['t1.4 d1.7 t1.4', 't t t', 't t t'], left: ['t', 't', 't'], right: ['t', 't', 't'], back: ['t t', 't t', 't t'], chimney: null, roof: mansard('#b98f3a') })],
  blank: [cottage(S.blank, { dormers: null })],
};
const WARES = { arms: { color: '#b9483c', sign: 'arms' }, magic: { color: '#3f6da3', sign: 'staff' }, item: { color: '#5f8f54', sign: 'potion' }, inn: { color: '#c08a3a', sign: 'bed' }, charm: { color: '#80589a', sign: 'charm' } };
const TINT = { corpus: ['#e2c088', '#d9ae72', '#e9d3a4'], forkwood: ['#a5815a', '#96724e'], leaderboard: ['#f3e3cc', '#c9dbe0', '#f0d9a6', '#ecc9b8'], moat: ['#a9543f', '#8fb0ba', '#e2ae98', '#d9c08a'], readme: ['#f1e7ce', '#eddcbc'] };
export const SHOPS = {}; for (const town of Object.keys(S)) SHOPS[town] = Object.fromEntries(Object.entries(WARES).map(([kind, sells], i) => {
  const s = { ...S[town], wall: TINT[town]?.[i % TINT[town].length] ?? S[town].wall }, o = town === 'drycreek' ? { falseFront: 2.3, attic: null, wallKind: 'wood', boards: 'plank', roof: { up: 1.5 }, stack: null, chimney: [-1.5, -1.2] } : town === 'moat' ? { stepped: true, stack: null, chimney: [-1.5, -1.2], bands: false } : { bands: false };
  return [kind, town === 'safehouse' ? shop(s, sells, { ...o, roof: { up: 2.5 } }).map((b) => ({ ...b, front: 'A1.7 S3.1', back: 'a . a', right: 'a' })) : shop(s, sells, o)];
}));
