// Loads the world once, then `view(query)` stands somewhere in it and looks; `sheet(queries, columns)` puts many on one sheet.
import { createRenderer } from '../src/paint/renderer.js';
import { World } from '../src/world/world.js';
import { region } from '../src/world/land.js';
import { lookFor } from '../src/world/looks.js';
import { Figure, loadFigures, PATCH } from '../src/figures/figure.js';
const top = new URLSearchParams(location.search), canvas = document.getElementById('c');
const r = createRenderer(canvas); loadFigures(r);
const w = await World.make(r, {}), f = new Figure(r, {});
let clock = 5;
const { Creature } = await import('../src/figures/creatures.js'), zoo = new Map();
const LOOK = { imp: { a: '#c99552', b: '#5a3422' }, scroll: { a: '#b8302c', c: '#8a5a34', b: '#4a5a80' }, golem: { a: '#a8a29a', b: '#7f7a78', c: '#5a86b0', glow: '#e8604a' }, spider: { a: '#4a4f63', b: '#7a86a0', glow: '#e8503a' }, scraper: { a: '#c98a2e', b: '#6d6a70', c: '#a8a8b0', glow: '#ff6a3a' }, bird: { a: '#4a9a5a', b: '#c8412f', c: '#e8c34a', eye: '#3a3a40' }, slime: { a: '#a0a860', b: '#8a7a50', c: '#c08a9a' }, gate: { a: '#8a8f9c', b: '#5a6172', c: '#c8a03a', glow: '#e8503a' }, lock: { a: '#c79a3a', b: '#8a8f9c', c: '#8a2f34', eye: '#c84a5a', glow: '#ff7a3a' }, serpent: { a: '#3f8a86', b: '#c8503a', c: '#d8d09a', glow: '#ffd040' }, eye: { a: '#6a4a86', b: '#8a6aa8', c: '#c8504a', glow: '#e0a83a' }, wasp: { a: '#e8b030', c: '#bcd8e8', glow: '#8ade5a' }, server: { a: '#4a5162', b: '#7d8696', c: '#e05a4a', eye: '#f0c040', glow: '#7fe0a8' }, ghost: { a: '#b8c4e0' }, hand: { a: '#e8c4a4', b: '#2c2c38', c: '#e0b040', glow: '#e0b040' }, eraser: { a: '#e89aa0', b: '#3f6da3', c: '#c8707a' }, llama: { a: '#efe4cc', b: '#d3b894', c: '#c1493f', eye: '#e8b040' }, penguin: { a: '#26303f', eye: '#f0a030', glow: '#f0c040' }, whale: { a: '#3f5f8c', b: '#5a7aa0' }, dragon: { a: '#3f7f5a', b: '#5a6070', c: '#c8b04a', glow: '#8aff6a' }, bubble: { a: '#e8b8d0', b: '#e0b040', glow: '#e0b040' }, absolute: { a: '#d9a93e', b: '#c89a30', c: '#c8412f', glow: '#ffe9a0' }, drop: { a: '#3f8ac8' } };
const beast = (n) => { if (!zoo.has(n)) zoo.set(n, new Creature(r, { rig: n, look: LOOK[n] })); return zoo.get(n); };
window.view = (query) => {
  const q = new URLSearchParams(query), W = +(q.get('w') ?? 900), H = +(q.get('h') ?? 560); r.resize(W, H, +(q.get('dpr') ?? 1));
  if (q.has('freed')) { for (const s of q.get('freed').split(',')) { const [k, v] = s.split(':'); w.free(k, +v, true); } }
  const [px, pz] = q.has('town') ? region[q.get('town')].at.map((v, i) => v + +(q.get('off') ?? '0,14').split(',')[i]) : q.get('at').split(',').map(Number), yaw = +(q.get('yaw') ?? Math.PI), y = w.floor(px, pz); let back = +(q.get('back') ?? 7), eye;
  do { eye = [px - Math.sin(yaw) * back, 0, pz - Math.cos(yaw) * back]; back *= 0.8; } while (!w.clear(eye[0], eye[2], 0.5) && back > 1.5);
  eye[1] = Math.max(y + +(q.get('up') ?? 2.6), w.floor(eye[0], eye[2]) + 1.0); f.p = [px, y, pz]; f.yaw = yaw; f.play({ clip: 'idle' });
  const at = [px + Math.sin(yaw) * 6, y + +(q.get('look') ?? 2.2), pz + Math.cos(yaw) * 6];
  w.update(0.1, eye, Math.sin(yaw), Math.cos(yaw)); f.step(0.05); if (!q.has('empty')) f.draw(); (q.get('who')?.split(',') ?? []).forEach((n, i, all) => { const b = beast(n), x = (i - (all.length - 1) / 2) * +(q.get('gap') ?? 1.7), c = Math.cos(yaw), k = Math.sin(yaw), d = 1.5; b.p = [px + x * c + k * d, 0, pz - x * k + c * d]; b.p[1] = w.floor(b.p[0], b.p[2]); b.yaw = yaw + Math.PI + 0.35; b.play({ clip: q.get('clip') ?? 'idle', t: 0.4 }); b.step(0.05).draw(); }); clock += 0.4;
  r.draw({ camera: { eye, at, fov: +(q.get('fov') ?? 0.95) }, look: lookFor(+(q.get('hour') ?? 10), px, pz, +(q.get('drained') ?? 0)), time: clock, dt: 0.1, paint: PATCH, statics: w.statics, focus: f.p, page: { border: 0.6 } });
  return canvas;
};
window.sheet = (queries, columns = 3) => { const out = document.createElement('canvas'), g = out.getContext('2d'); queries.forEach((q, i) => { const c = window.view(q); if (!i) { out.width = c.width * columns; out.height = c.height * Math.ceil(queries.length / columns); } g.drawImage(c, (i % columns) * c.width, Math.floor(i / columns) * c.height); }); return out.toDataURL('image/png'); };
if (top.has('town') || top.has('at')) window.view(location.search);
window.done = true;
