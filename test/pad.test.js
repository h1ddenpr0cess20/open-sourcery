/** Controllers: made-up ones, held by nobody, on a clock that goes when it is told to. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assign, eased, flick, labelOf, maker, ORDER, orderOf, read, TASKS } from '../src/core/pad.js';

let clock = 0, pads = []; const hears = {};
globalThis.addEventListener = (n, f) => (hears[n] ??= []).push(f); globalThis.matchMedia = () => ({ matches: false }); globalThis.innerWidth = 800; performance.now = () => clock;
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => { if (pads === 'no') throw new DOMException('not here', 'SecurityError'); return pads; } }, configurable: true });
const { Input } = await import('../src/core/input.js');
const XBOX = 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', button = (v = 0) => ({ pressed: v > 0.1, touched: v > 0, value: v });
const pad = (o = {}) => ({ index: 0, id: XBOX, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => button()), ...o });
const hold = (p, i, v = 1) => { p.buttons[i] = button(v); }, free = (p, i) => { p.buttons[i] = button(); };
/** An Input with nothing behind it, and all it was heard to say. */
const make = (set = {}) => { const said = [], i = new Input({ addEventListener() {} }, () => set); i.press = (a, again) => said.push(again ? `${a}+` : a); return { i, said }; };
const run = (i, s, hz = 60) => { for (let k = 0; k < Math.round(s * hz); k++) { clock += 1000 / hz; i.poll(); } };

test('a button is pressed once, however long it is held', () => { const p = pad(), { i, said } = make(); pads = [p]; run(i, 0.1); hold(p, 0); run(i, 1); free(p, 0); run(i, 0.1); hold(p, 0); run(i, 0.1); assert.deepEqual(said, ['ok', 'ok']); assert.equal(i.mode, 'pad'); });
test('a direction goes again while it is held, by the cross and by the stick', () => {
  for (const push of [(p) => hold(p, 13), (p) => (p.axes = [0, 1, 0, 0])]) { const p = pad(), { i, said } = make(); pads = [p]; run(i, 0.1); push(p); run(i, 0.3); assert.deepEqual(said, ['down']); run(i, 1); assert.ok(said.length > 7 && said.length < 18, `${said.length}`); assert.ok(said.slice(1).every((a) => a === 'down+')); }
});
test('a stick that trembles at the edge says so once', () => { const p = pad(), { i, said } = make(); pads = [p]; run(i, 0.05); for (let k = 0; k < 15; k++) { p.axes = [0, k % 2 ? 0.63 : 0.55, 0, 0]; run(i, 0.017); } assert.deepEqual(said, ['down']); });
test('pulled out in the middle of a step, nobody walks on, and it is said', () => { const p = pad({ axes: [0, -1, 0.5, 0] }), { i } = make(); let lost = 0; i.lost = () => lost++; pads = [p]; hold(p, 2); run(i, 0.2); assert.ok(i.way[1] > 0.9 && i.is('run')); pads = [null]; run(i, 0.05); assert.equal(Math.hypot(...i.way), 0); assert.ok(!i.is('run')); assert.equal(lost, 1); assert.equal(i.mode, 'keys'); });
test('one that nobody is holding goes without a word', () => { const { i } = make(); let lost = 0; i.lost = () => lost++; pads = [pad()]; run(i, 0.1); pads = []; run(i, 0.1); assert.equal(lost, 0); });
test('the view turns as fast on any screen', () => { const go = (hz) => { const { i } = make(); pads = [pad({ axes: [0, 0, 1, 0] })]; i.poll(); i.turn(); run(i, 1, hz); return i.turn()[0]; }, at = [30, 60, 144].map(go); assert.ok(Math.abs(at[0] - 660) < 2 && Math.abs(at[1] - at[0]) < 2 && Math.abs(at[2] - at[0]) < 8, at.join()); });
test('looking up can be turned over', () => { const go = (flip) => { const { i } = make({ flip }); pads = [pad({ axes: [0, 0, 0, 1] })]; i.poll(); run(i, 0.5); return i.turn()[1]; }; assert.ok(go(0) > 100 && go(1) < -100); });
test('the triggers come closer and stand back', () => { const go = (b) => { const p = pad(), { i } = make(); pads = [p]; i.poll(); hold(p, b); run(i, 0.5); return i.zoom; }; assert.ok(go(7) < -2 && go(6) > 2); });
test('the second pad works too, if it is the one that is used', () => { const a = pad(), b = pad({ index: 1, id: 'DualSense Wireless Controller (Vendor: 054c Product: 0ce6)' }), { i, said } = make(); pads = [a, b]; run(i, 0.1); hold(b, 0); run(i, 0.3); assert.deepEqual(said, ['ok']); assert.equal(i.name('ok'), '✕'); free(b, 0); run(i, 0.1); hold(a, 3); run(i, 0.2); assert.deepEqual(said, ['ok', 'menu']); assert.equal(i.name('ok'), 'A'); });
test('two pads held down at once don’t take turns', () => { const a = pad(), b = pad({ index: 1 }), { i, said } = make(); pads = [a, b]; hold(a, 0); hold(b, 1); run(i, 1); assert.equal(said.length, 1); });
test('a page that forbids pads goes on without', () => { const { i, said } = make(); pads = 'no'; assert.doesNotThrow(() => run(i, 0.1)); assert.ok(i.barred); assert.deepEqual(said, []); });
test('the makers’ own names are on the buttons, and Nintendo’s say yes on the right', () => {
  assert.equal(maker('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)'), 'xbox'); assert.equal(maker('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'), 'play'); assert.equal(maker('Something or other'), 'xbox'); assert.equal(labelOf('Wireless Controller (Vendor: 054c Product: 09cc)', 8), 'Share');
  const p = pad({ id: 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)' }), { i, said } = make(); pads = [p]; i.poll(); hold(p, 1); run(i, 0.05); assert.deepEqual(said, ['ok']); assert.equal(i.name('ok'), 'A'); assert.equal(i.name('back'), 'B'); assert.equal(i.name('menu'), 'X');
});
test('an unknown pad whose triggers lie at one end doesn’t spin the view', () => {
  const linux = pad({ mapping: '', axes: [0, 0, -1, 0, 0, -1, 0, 0], buttons: Array.from({ length: 11 }, () => button()) }), { i, said } = make(); pads = [linux]; run(i, 1); assert.deepEqual(i.turn(), [0, 0]); assert.equal(i.zoom, 0); hold(linux, 7); run(i, 0.05); assert.deepEqual(said, ['menu']); linux.axes[7] = -1; run(i, 0.05); assert.equal(said.at(-1), 'up'); linux.axes[3] = 1; run(i, 0.2); assert.ok(i.turn()[0] > 50); linux.axes[5] = 1; run(i, 0.2); assert.ok(i.zoom < -0.5);
  // The same before its triggers have been touched, when they still say 0.
  const late = pad({ mapping: '', axes: [0, 0, 0, 0, 0, 0, 0, 0], buttons: Array.from({ length: 11 }, () => button()) }), two = make(); pads = [late]; run(two.i, 0.2); assert.equal(two.i.zoom, 0); late.axes[2] = -1; late.axes[5] = -1; run(two.i, 0.5); assert.deepEqual(two.i.turn(), [0, 0]); assert.equal(two.i.zoom, 0);
});
test('a hat is a cross', () => { const at = (v) => { const w = read({ mapping: '', axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, v], buttons: [] }, { at: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1.29] }).ways; return Object.keys(w).filter((k) => w[k]).sort().join(); }; assert.deepEqual([-1, -0.714, -0.429, 0.143, 0.714, 1, 1.29, 3.29].map(at), ['up', 'right,up', 'right', 'down', 'left', 'left,up', '', '']); });
test('sticks have a middle, and grow smoothly out of it', () => { assert.deepEqual(eased([0.1, 0.12]), [0, 0]); assert.ok(Math.hypot(...eased([0.22, 0])) < 0.05); assert.ok(Math.abs(Math.hypot(...eased([0.71, 0.71])) - 1) < 0.02); assert.equal(flick([0.7, 0.68], ''), ''); assert.equal(flick([0.7, 0.68], 'up'), 'up'); });
test('buttons can change places, and nothing is lost by it', () => {
  let o = orderOf(XBOX); for (const [t, b] of [['run', 4], ['ok', 1], ['menu', 0], ['back', 9]]) { o = assign(o, t, b); assert.equal(o[b], t); for (const k of Object.keys(TASKS)) assert.ok(Object.values(o).includes(k), `${k} has no button after ${t} went to ${b}`); } assert.equal(ORDER[4], 'prev');
  const set = {}, p = pad(), { i, said } = make(set); pads = [p]; i.poll(); set.pads = i.give('run', 4); hold(p, 4); run(i, 0.05); assert.ok(i.is('run') && !i.is('prev')); assert.equal(i.button('run'), 'LB'); assert.deepEqual(said, ['run']);
});
test('a push of the stick runs until one stops', () => { const p = pad({ axes: [0, -1, 0, 0] }), { i } = make(); pads = [p]; i.poll(); hold(p, 10); run(i, 0.05); free(p, 10); run(i, 0.5); assert.ok(i.is('run')); p.axes = [0, 0, 0, 0]; run(i, 0.05); p.axes = [0, -1, 0, 0]; run(i, 0.05); assert.ok(!i.is('run')); });
test('it shakes only in the hand that holds it, and only if wanted', () => { const p = pad(), felt = [], set = {}, { i } = make(set); p.vibrationActuator = { playEffect: (k, o) => { felt.push(o.strongMagnitude); return Promise.reject(new Error('no')); } }; pads = [p]; i.poll(); i.rumble(0.5); assert.equal(felt.length, 0); hold(p, 0); run(i, 0.05); i.rumble(0.5); set.rumble = 0; i.rumble(0.5); assert.deepEqual(felt, [0.5]); });
