// Anything there is, close up on bare paper: sheet(['staff=twig', 'building=readme0&yaw=0.6', 'prop=oak', 'who=bristle&arms=hedgetwig&clip=walk&t=0.3', 'rig=imp', 'foe=cookieimp'], columns).
import { createRenderer } from '../src/paint/renderer.js';
import { place } from '../src/paint/math.js';
import { loadFigures, PATCH } from '../src/figures/figure.js';
import { STAVES, arm, twigForm } from '../src/figures/arms.js';
import { Creature, TALL } from '../src/figures/creatures.js';
import { body, heroBody } from '../src/figures/cast.js';
import { propForm } from '../src/world/props.js';
import { BUILDINGS } from '../src/world/buildings.js';
import { lookFor } from '../src/world/looks.js';
import { Form } from '../src/paint/form.js';
import { FOES } from '../src/data/foes.js';
import { PEOPLE } from '../src/story/people.js';
const r = createRenderer(document.getElementById('c')); loadFigures(r); let clock = 3;
const bounds = (f) => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < f.P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], f.P[i]); hi[i % 3] = Math.max(hi[i % 3], f.P[i]); } return [lo, hi]; };
window.view = (query) => {
  const q = new URLSearchParams(query), N = (k, d) => (q.has(k) ? +q.get(k) : d), W = N('w', 460), H = N('h', 460); r.resize(W, H, N('dpr', 1)); let lo, hi, free = null; const yaw = N('yaw', 0.5), form = q.get('staff') === 'twig' ? twigForm() : q.has('prop') ? propForm(q.get('prop'), N('v', 0), N('lod', 0)) : q.has('building') ? (() => { const n = q.get('building'), f = new Form(n.length * 13 + 5); BUILDINGS[n].make(f); return f; })() : null;
  let draw; if (q.has('staff') && !form) { const a = arm(r, q.get('staff')); lo = [-0.09, 0, -0.09]; hi = [0.09, a.tip + 0.01, 0.09]; draw = () => { const [d, o] = r.instance(a.mesh); place(d, o, [0, 0, 0], { yaw, seed: 1, row: -2 }); }; } else if (form) { [lo, hi] = bounds(form); if (lo[1] < 0) lo[1] = -0.1; const m = r.mesh(form.done(), { outline: false }); draw = () => { const [d, o] = r.instance(m); place(d, o, [0, 0, 0], { yaw, seed: 1, row: -2 }); }; } else {
    const L = q.has('rig') ? { rig: q.get('rig') } : q.has('foe') ? FOES[q.get('foe')] : q.has('person') ? { ...PEOPLE[q.get('person')], ...(PEOPLE[q.get('person')].def ?? FOES[PEOPLE[q.get('person')].foe] ?? {}) } : null, f = !L ? heroBody(r, q.get('who'), { arms: q.get('arms') ?? undefined, garb: q.get('garb') ?? undefined }) : L.rig && L.rig !== 'human' ? new Creature(r, L) : body(r, L); f.yaw = yaw; f.clock = 0; f.p = [0, 0, 0];
    const s = { clip: q.get('clip') ?? 'idle', t: N('t', 0.5), attack: q.get('attack') ?? undefined, heavy: N('heavy', 0) }; f.play(s); f.fade = 9; for (let i = 0; i < 8; i++) { f.clock = N('time', 0.7) + i * 0.01; f.step(0.01); } const T = L?.rig && L.rig !== 'human' ? TALL[L.rig] * (L.scale ?? 1) : 1.95; lo = [-T * 0.42, 0, -T * 0.42]; hi = [T * 0.42, T, T * 0.42]; draw = () => f.draw(true); free = () => f.free?.(); }
  const cut = N('from', 0), cut2 = N('to', 1), y0 = lo[1] + (hi[1] - lo[1]) * cut, y1 = lo[1] + (hi[1] - lo[1]) * cut2, wide = Math.max(hi[0] - lo[0], hi[2] - lo[2]) * (cut || cut2 < 1 ? Math.min(1, (y1 - y0) * 1.3 / (hi[0] - lo[0])) : 1), at = [N('x', 0), (y0 + y1) / 2, 0], fov = 0.42, d = Math.max((y1 - y0) / 2, (wide / 2) / (W / H)) * N('zoom', 1.12) / Math.tan(fov / 2) + (hi[2] - lo[2]) * 0.3, up = N('up', 0.12);
  clock += 0.1; draw(); r.draw({ camera: { eye: [at[0], at[1] + d * up, d], at, fov, exact: true }, look: { ...lookFor(10, -420, 380, 0), blank: N('blank', 1), shadows: false }, time: clock, dt: 0.05, paint: PATCH, statics: [], void: true, page: { border: 0 } }); free?.(); return r.gl.canvas;
};
window.sheet = (queries, columns = 4) => { const out = document.createElement('canvas'), g = out.getContext('2d'); queries.forEach((q, i) => { const c = window.view(q); if (!i) { out.width = c.width * columns; out.height = c.height * Math.ceil(queries.length / columns); } const x = (i % columns) * c.width, y = Math.floor(i / columns) * c.height; g.drawImage(c, x, y); g.font = '13px sans-serif'; g.fillStyle = '#333'; g.fillText(q.replace(/&(w|h|dpr)=\d+/g, '').slice(0, 60), x + 6, y + 14); }); return out.toDataURL('image/png'); };
window.staves = ['twig', ...Object.keys(STAVES)]; window.done = true;
