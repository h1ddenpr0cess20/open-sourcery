/** Who is who: turns a hero, someone in a town or a foe (a plain description) into a body that can be posed and drawn. */
import { ITEMS } from '../data/items.js';
import { arm } from './arms.js';
import { wear } from './clothes.js';
import { Creature } from './creatures.js';
import { Figure } from './figure.js';

/** How each sort of garb looks, from the first to the last one can buy. */
const ROBES = { homespun: ['#3f6da3', '#d9a441'], ragpaper: ['#a89468', '#5a6fa0'], mosscloak: ['#4f7a4a', '#c8b04a'], gownofgowns: ['#3a3450', '#d8c8e8'] };
const CYCLE = { robe: ['#3f6da3', '#a89468', '#4f7a4a', '#7a4a6a', '#3a3f6a', '#2f7a80', '#5a6a9a', '#a85a34', '#6a2f3a', '#3f6a78', '#c4633f', '#4a3a6a', '#2f5a9a'], leather: ['#7a4a2c', '#6a4a5a', '#5a3a6a', '#8a6a3a', '#4a5a6a', '#3a5a5a', '#5a5a78', '#9a5a34', '#5a2f34', '#3f5a62', '#8a5a4a', '#3a3044', '#2a2a3a'], mail: ['#8f9aa6', '#8f9aa6', '#8f9aa6', '#8f9aa6', '#a89878', '#6f8a9a', '#7a9a88', '#a87a54', '#7a6a78', '#6a8090', '#b8a890', '#8a7a9a', '#d0b060'] };
const HERO = {
  bristle: { look: { robe: '#3f6da3', hat: '#355f94', shirt: '#3f6da3', trim: '#d9a441', hair: '#2b2727' }, face: 'beard', wear: ['robe', 'belt', ['hair', { style: 'bob' }], 'wizardHat', 'beard', 'satchel'], carry: 'staff' },
  nix: { look: { shirt: '#3d3a46', trousers: '#4a4350', leather: '#7a4a2c', trim: '#c0483a', hair: '#7a3b1d', robe: '#4b4458', brush: '#5a3220' }, face: 'rosy', build: [0.9, 0.95, 0.9], wear: ['vest', 'pads', 'scarf', ['hair', { style: 'bob' }], ['hood', { up: false }]], carry: 'low' },
  patch: { look: { robe: '#e6dcc4', shirt: '#e6dcc4', trim: '#5f9a78', hair: '#c9a24e', skin: '#8a5a3c', gem: '#5fb58a', brush: '#6a4a20' }, face: 'rosy', build: [0.93, 0.98, 0.93], wear: [['robe', { open: true }], 'belt', ['hair', { style: 'long' }], ['shawl', { name: 'trim' }], 'pendant'], carry: 'staff' },
  kernel: { look: { shirt: '#6b3630', trousers: '#4b3a34', metal: '#8f9aa6', trim: '#c28a3a', robe: '#a83a30', hair: '#5a3322', skin: '#b87f5a', beard: '#5a3322' }, face: 'beard', build: [1.14, 1.05, 1.14], wear: ['plate', 'helmet', ['cape', {}]], carry: 'low' },
};
export function heroBody(renderer, id, gear = {}) { const d = HERO[id], f = new Figure(renderer, { ...d, wear: wear(renderer, d.wear) }); f.hero = id; return armHero(renderer, f, gear); }
/** Puts what a hero has on them: their arms in their hands, their garb's color on their back. */
export function armHero(renderer, f, gear = {}) {
  const id = f.hero, a = ITEMS[gear.arms], g = ITEMS[gear.garb];
  if (a) { const t = arm(renderer, a.model, a.id); f.hold(t); f.carry = t.staff ? 'staff' : HERO[id].carry === 'staff' ? 'low' : HERO[id].carry; if (id === 'nix') f.hold(t, 'L'); }
  if (g && g.t > 0) { const c = ROBES[g.id]?.[0] ?? CYCLE[g.type][g.t]; if (id === 'bristle') f.dress({ robe: c, shirt: c, hat: shade(c, 0.86), trim: ROBES[g.id]?.[1] ?? '#d9a441' }); else if (id === 'patch') f.dress({ trim: c }); else if (id === 'nix') f.dress({ leather: c, robe: shade(c, 0.7) }); else f.dress({ metal: c }); }
  return f;
}
const shade = (c, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
/** A dark color, let up a little: paint this thick goes nearly black. */
const lift = (c) => { if (typeof c !== 'string') return c; const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), y = 0.3 * v[0] + 0.55 * v[1] + 0.15 * v[2], k = Math.max(0, 0.42 - y) * 0.55; return `#${v.map((a) => Math.round(Math.min(1, a * (1 + k * 1.6) + k * 0.28) * 255).toString(16).padStart(2, '0')).join('')}`; };
/** Anybody else. `d`: rig, look, options, scale; and for people face, build, head, wear, arms, carry. */
export function body(renderer, d) {
  const lifted = Object.fromEntries(Object.entries(d.look ?? {}).map(([k, v]) => [k, k === 'dark' || k === 'eye' ? v : lift(v)]));
  if (d.rig !== 'human') return new Creature(renderer, { rig: d.rig, look: lifted, options: d.options, scale: d.scale ?? 1 });
  const look = lifted; if ((d.wear ?? []).some((w) => [].concat(w)[0] === 'robe') && !look.shirt) look.shirt = look.robe;
  const f = new Figure(renderer, { look, face: d.face ?? 'beard', build: d.build, head: d.head ?? 1, wear: wear(renderer, d.wear ?? []), carry: d.carry ?? 'low', scale: d.scale ?? 1 });
  if (d.arms) { const name = d.arms.replace('staff:', ''); f.hold(arm(renderer, name)); if (d.arms.startsWith('staff:')) f.carry = 'staff'; if (d.arms === 'dagger') f.hold(arm(renderer, name), 'L'); }
  return f;
}
