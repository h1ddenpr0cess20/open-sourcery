import { createRenderer } from '../src/paint/renderer.js';
import { Form, K } from '../src/paint/form.js';
import { place, lin } from '../src/paint/math.js';
import { Figure, loadFigures, PATCH } from '../src/figures/figure.js';
import { wear } from '../src/figures/clothes.js';
import ARMS from '../src/bake/arms.js';
import { lay, unpack } from '../src/paint/unpack.js';
const q = new URLSearchParams(location.search), W = +(q.get('w') ?? 900), H = +(q.get('h') ?? 560);
const t0 = performance.now(), log = (...a) => console.log(((performance.now() - t0) | 0) + 'ms', ...a);
const r = createRenderer(document.getElementById('c')); r.resize(W, H, 1); log('renderer');
loadFigures(r); log('figures');
const G = 256, heights = new Float32Array(G * G), world = 512; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = (i / (G - 1) - 0.5) * world, z = (j / (G - 1) - 0.5) * world; heights[j * G + i] = 1.2 + Math.sin(x * 0.05) * 1.0 + Math.cos(z * 0.045) * 1.2 + Math.max(0, Math.hypot(x, z) - 60) * 0.25 * (0.6 + 0.4 * Math.sin(x * 0.03 + z * 0.02)) - 5 * Math.exp(-(((x - 26) / 14) ** 2) - ((z + 14) / 30) ** 2); }
const gs = 256, ground = new Uint8Array(gs * gs * 4); for (let i = 0; i < gs * gs; i++) { const x = i % gs, y = (i / gs) | 0, n = Math.sin(x * 0.2) * Math.cos(y * 0.17), p = Math.abs(x - 128 + Math.sin(y * 0.1) * 5) < 2; ground.set(p ? [205, 178, 130, 10] : [142 + n * 20, 160 + n * 14, 84, 230], i * 4); }
const paint = new Uint8Array(128 * 128).fill(255); if (q.has('bare')) for (let i = 0; i < 128 * 128; i++) paint[i] = Math.min(255, Math.max(0, ((i % 128) - 60) * 40));
r.setLand({ world, grid: G, heights, ground, groundSize: gs, paint, paintSize: 128 });
const at = (x, z) => { const u = (x / world + 0.5) * (G - 1), v = (z / world + 0.5) * (G - 1), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, h = (a, b) => heights[b * G + a]; return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
// a tree, a house
const tree = new Form(3); tree.color('#6a4c36').kind('wood').tube([[0, -0.3, 0], [0.1, 1.2, 0], [0, 2.6, 0.1], [0.2, 4.2, 0]], [0.32, 0.22, 0.17, 0.07]);
for (let i = 0; i < 90; i++) { const a = i * 2.4, y = 1 - (i / 89) * 1.7, R = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * R, y, Math.sin(a) * R]; tree.give(0.8).color(['#7f9a3e', '#5f8440', '#94a94a', '#4d7040'][i % 4]).dab([d[0] * 1.9 + 0.1, 4.4 + d[1] * 1.6, d[2] * 1.9], 0.62, d); }
const treeMesh = r.mesh(tree.done());
const arms = Object.fromEntries(Object.entries(ARMS).map(([k, p]) => [k, { mesh: r.mesh(lay(unpack(p)), { outline: true }), grip: p.grip }]));
log('meshes', JSON.stringify(Object.keys(arms)));
const LOOKS = {
  wizard: { look: { robe: '#3f6da3', hat: '#355f94', trim: '#d9a441', hair: '#2b2727' }, wear: ['robe', 'belt', 'wizardHat', 'beard', 'satchel'], carry: 'staff', arm: 'staff' },
  thief: { look: { shirt: '#3d3a46', trousers: '#4a4350', leather: '#7a4a2c', trim: '#c0483a', hair: '#7a3b1d', robe: '#4b4458', brush: '#5a3220' }, face: 'rosy', build: [0.9, 0.95, 0.9], wear: ['vest', 'pads', 'scarf', ['hair', { style: 'bob' }], ['hood', { up: false }]], arm: 'dagger', arm2: 'dagger' },
  healer: { look: { robe: '#e6dcc4', trim: '#5f9a78', hair: '#c9a24e', skin: '#8a5a3c', gem: '#5fb58a', brush: '#6a4a20' }, face: 'rosy', build: [0.93, 0.98, 0.93], wear: [['robe', { open: true }], 'belt', ['hair', { style: 'long' }], ['shawl', { name: 'trim' }], 'pendant'], carry: 'staff', arm: 'staff' },
  warrior: { look: { shirt: '#6b3630', trousers: '#4b3a34', metal: '#8f9aa6', trim: '#c28a3a', robe: '#a83a30', hair: '#5a3322', skin: '#b87f5a' }, build: [1.14, 1.05, 1.14], wear: ['plate', 'helmet', ['cape', {}]], arm: 'greatsword' },
  founder: { look: { robe: '#2b2b33', hat: '#1b1b20', cloth: '#f3eee0', trim: '#d9a441', skin: '#e0b699', hair: '#6a5040' }, face: 'shaven', wear: ['suit', ['hair', { style: 'short' }], 'halo'] },
  prior: { look: { robe: '#c4633f', trim: '#e8dcc0', cloth: '#f0e6d2', skin: '#d9b094' }, face: 'pale', wear: ['robe', 'miter', ['cape', { collar: true }], 'glasses'] },
  lobby: { look: { robe: '#3d5a4b', hat: '#2a3a33', trim: '#b03a3a', cloth: '#f3eee0' }, face: 'pale', wear: [['suit', { tails: true }], 'topHat', 'mask'] },
  witch: { look: { robe: '#5b3f73', hat: '#3a2a4c', trim: '#e0a93a', cloth: '#b9a6c9', hair: '#8f8a92', gem: '#f0a830' }, face: 'rosy', wear: ['robe', ['wizardHat', { sharp: true, tall: 0.5, stars: true }], ['shawl', {}], 'pendant', ['hair', { style: 'long' }]] },
  mummy: { look: { trim: '#c23a30', shirt: '#cfc4ae', trousers: '#bfb49e' }, face: 'pale', wear: ['tape'] },
  plain: {}, villager: { look: { shirt: '#a8743c', cloth: '#e0d3b8', trousers: '#6a5a40' }, wear: ['strawHat', 'apron'] },
};
const clip = q.get('clip') ?? 'idle', names = (q.get('who') ?? 'wizard,thief,healer,warrior').split(',');
const crew = names.map((n, i) => { const L = LOOKS[n], f = new Figure(r, { ...L, wear: wear(r, L.wear ?? []) }); const x = (i - (names.length - 1) / 2) * 1.05; f.p = [x, at(x, 0), 0]; if (L.arm) f.hold({ ...arms[L.arm], tip: 1.6 }); if (L.arm2) f.hold(arms[L.arm2], 'L'); f.play({ clip, t: +(q.get('t') ?? 0.5), attack: q.get('attack') ?? 'slash' }); if (q.has('yaw')) f.yaw = +q.get('yaw'); return f; });
log('crew');
const look = { sun: [0.45, 0.62, 0.55], shade: '#8d83b8', haze: '#d9dfe0', top: '#5d8fc2', mid: '#a9c8d8', low: '#f3dfc0', glow: '#fff0cf', hill: '#8fa3b8', water: '#5d95a8', deep: '#2f5f7c', clear: 26, air: 0.005 };
const [ex, ey, ez] = (q.get('eye') ?? '0,2.1,5.2').split(',').map(Number), [ax, ay, az] = (q.get('at') ?? '0,1.0,0').split(',').map(Number), g0 = at(0, 0);
const trees = [[-7, -9], [6, -12], [-12, -18], [11, -22], [-4, -26], [-19, -8], [18, -34], [2, -40], [-9, 6], [-26, -30]];
function frame(time, dt) {
  crew.forEach((f) => { f.step(dt).draw(!q.has('far')); });
  for (const [x, z] of trees) { const [d, o] = r.instance(treeMesh); place(d, o, [x, at(x, z), z], { yaw: x, scale: 1 + (x % 3) * 0.1, seed: x }); }
  if (q.has('fx')) { const p = [0, g0 + 1.4, 0.8]; for (let i = 0; i < 26; i++) { const a = i * 2.4 + time, R = 0.4 + (i % 5) * 0.25; r.drop([p[0] + Math.cos(a) * R, p[1] + Math.sin(a) * R, p[2]], 0.10 + (i % 4) * 0.09, lin(['#c8372d', '#e8902a', '#f0c040'][i % 3]), 0.9, i % 4, i, a, 0.4, [Math.cos(a), Math.sin(a), 0], 1); r.light([p[0] + Math.cos(a) * R * 1.5, p[1] + Math.sin(a) * R * 1.5, p[2]], 0.10, lin('#fff6df'), 0.9, i % 2 ? 4 : 10, i, a, 0.3); } r.ribbon(Array.from({ length: 40 }, (_, i) => [Math.cos(i * 0.16) * 1.3, g0 + 0.5 + i * 0.05, Math.sin(i * 0.16) * 1.3]), { width: (t) => 0.30 * Math.sin(Math.PI * t), color: lin('#2f62b0') }); r.ribbon(Array.from({ length: 40 }, (_, i) => [Math.cos(i * 0.16 + 3) * 1.1, g0 + 0.5 + i * 0.05, Math.sin(i * 0.16 + 3) * 1.1]), { width: (t) => 0.10 * Math.sin(Math.PI * t), color: lin('#ffe9a8'), light: true }); r.splat([0, 0, 1.5], 1.6, lin('#c8372d')); r.splat([1.4, 0, 1.2], 0.9, lin('#2f62b0')); r.stain([0, 0, 24, 1]); }
  if (q.has('wet')) for (let i = 0; i < 3; i++) { const a = time * 3 + i * 2.1; r.fluid.splat(0.5 + Math.cos(a) * 0.22, 0.5 + Math.sin(a * 1.3) * 0.25, 0.03, lin(['#c8372d', '#2f62b0', '#e8b93a'][i]), 0.8); r.fluid.push(0.5 + Math.cos(a) * 0.22, 0.5 + Math.sin(a * 1.3) * 0.25, 0.05, -Math.sin(a) * 2, Math.cos(a) * 2); }
  r.draw({ camera: { eye: [ex, ey + g0, ez], at: [ax, ay + g0, az], fov: +(q.get('fov') ?? 0.75) }, look, time, dt, paint: PATCH, statics: [], stains: [0, 0, 24, q.has('fx') ? 1 : 0], domain: q.has('domain') ? { at: [0, g0, 0, +q.get('domain')], look: [1, 0.3, 0, +(q.get('da') ?? 1)] } : null, page: { reveal: [0.5, 0.5, +(q.get('reveal') ?? 1), 0], border: +(q.get('border') ?? 0.6) } });
}
let n = 0; const total = +(q.get('frames') ?? 4);
const loop = () => { frame(3 + n * 0.12, 0.12); if (++n < total) requestAnimationFrame(loop); else { r.gl.finish(); log('done'); window.done = true; } };
requestAnimationFrame(loop);
