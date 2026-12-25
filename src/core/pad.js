/**
 * Controllers, as plain actions. Browsers give most of them in one order (the "standard" one); those they don't know come in whatever order the maker chose,
 * and are put in the standard one here, or told by the player, in Settings. Nothing in here touches the page.
 */

/** What each button does, in the standard order, until the player says otherwise. */
export const ORDER = { 0: 'ok', 1: 'back', 2: 'run', 3: 'menu', 4: 'prev', 5: 'next', 6: 'out', 7: 'in', 8: 'map', 9: 'menu', 10: 'dash', 11: 'behind', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
/** What can be given another button, in words. */
export const TASKS = { ok: 'Talk, open, choose', back: 'Go back', run: 'Run, while held', menu: 'Your book', map: 'The map', prev: 'Camera left, page back', next: 'Camera right, page on', out: 'Camera further off', in: 'Camera closer', dash: 'Run, until you stop', behind: 'Camera behind you' };
export const WAYS = ['up', 'down', 'left', 'right'];
const LAST = ['↑', '↓', '←', '→'], NAMES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', ...LAST],
  play: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', ...LAST],
  nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', ...LAST],
};
/** Who made it, from what it calls itself. (An Xbox one says "Wireless Controller" too, so it is asked first.) */
export const maker = (id = '') => (/xbox|xinput|045e|28de/i.test(id) ? 'xbox' : /057e|nintendo|switch|joy-?con|pro controller/i.test(id) ? 'nin' : /054c|sony|playstation|dual ?(sense|shock)|wireless controller/i.test(id) ? 'play' : 'xbox');
/** What its buttons do. (Nintendo's say yes with the one on the right.) */
export const orderOf = (id, own) => own ?? (maker(id) === 'nin' ? { ...ORDER, 0: 'back', 1: 'ok' } : { ...ORDER });
/** What is written on button `i`. */
export const labelOf = (id, i, known = true) => (known ? (i === 8 && /dual ?shock|05c4|09cc|0268/i.test(id) ? 'Share' : NAMES[maker(id)][i]) ?? `Button ${i + 1}` : i >= 12 && i < 16 ? LAST[i - 12] : `Button ${i + 1}`);
/** `order`, with `task` on button `i`; whatever that button did goes to the one `task` had. */
export function assign(order, task, i) {
  const o = { ...order }, had = Object.keys(o).filter((k) => o[k] === task).map(Number), was = o[i]; if (was === task) return o;
  o[i] = task; if (had.length) { if (was) o[had[0]] = was; else delete o[had[0]]; } return o;
}

/** Pushed as far as [x, y]: nothing near the middle, and then smoothly from nothing to all the way. */
export function eased([x, y], dead = 0.2) { const l = Math.hypot(x, y); if (!(l > dead)) return [0, 0]; const k = Math.min(1, (l - dead) / (0.95 - dead)) / l; return [x * k, y * k]; }
/** Which way a menu should go for a stick at [x, y], when it was going `was`: it takes a push to begin, and letting go to end, so that it doesn't chatter. */
export function flick([x, y], was = '') {
  const X = Math.abs(x), Y = Math.abs(y), l = Math.max(X, Y); if (l < 0.4) return ''; if (l < 0.6) return was; if (X > Y * 1.25) return x > 0 ? 'right' : 'left'; if (Y > X * 1.25) return y > 0 ? 'down' : 'up'; return was;
}

/** Where Linux puts the buttons of an Xbox pad (eleven of them) and of a PlayStation one (thirteen), in the standard order. */
const LINUX = { 11: [0, 1, 2, 3, 4, 5, 8, 9, 16, 10, 11], 13: [0, 1, 3, 2, 4, 5, 6, 7, 8, 9, 16, 10, 11] };
/** A hat that comes as one number: eighths of a turn from up, and past 1 when let go. */
const hat = (v) => { if (!(v >= -1.05 && v <= 1.05)) return [0, 0]; const a = (Math.round((v + 1) * 3.5) * Math.PI) / 4; return [Math.sin(a), -Math.cos(a)].map((q) => (Math.abs(q) < 0.4 ? 0 : Math.sign(q))); };
/**
 * Reads a pad: { left, right: [x, y], push: how far down each button is, 0 to 1, in the standard order, ways: its cross, where that is no buttons, known: whether
 * that order is sure }. `rest` is kept between calls: where each axis lay when it was first seen, which tells a stick (in the middle) from a trigger (at one end).
 */
export function read(p, rest) {
  const axes = [...p.axes], push = p.buttons.map((b) => (typeof b === 'number' ? b : Math.max(b.value ?? 0, b.pressed ? 1 : 0)));
  if (p.mapping === 'standard') return { left: [axes[0] ?? 0, axes[1] ?? 0], right: [axes[2] ?? 0, axes[3] ?? 0], push, known: true };
  if (rest.at?.length !== axes.length) rest.at = axes.slice(); const lay = rest.at, middle = (i) => Math.abs(lay[i] ?? 9) < 0.7, mid = axes.map((_, i) => i).filter(middle), h = lay.findIndex((v) => Math.abs(v) > 1.05), linux = axes.length === 8 && h < 0, map = linux ? LINUX[push.length] : null;
  // Two sticks and two triggers in the order Linux gives them; or two sticks and a hat, as Windows and the Mac do; or whatever lies in the middle, one after another.
  const sticks = linux ? [0, 1, 3, 4] : axes.length === 10 && h === 9 && middle(2) && middle(5) ? [0, 1, 2, 5] : mid.slice(0, 4), cross = linux ? [axes[6], axes[7]] : h >= 0 ? hat(axes[h]) : mid.length >= 6 ? [axes[mid[4]], axes[mid[5]]] : [0, 0];
  const out = map ? new Array(17).fill(0) : push.slice(); if (map) push.forEach((v, i) => { out[map[i]] = v; }); if (map) for (const [a, b] of [[2, 6], [5, 7]]) { if (axes[a] !== 0) rest[a] = true; if (rest[a]) out[b] = Math.max(out[b], (axes[a] + 1) / 2); } // (A trigger says 0 until it is first pulled, and -1 from then on.)
  const at = (i) => axes[sticks[i]] ?? 0; return { left: [at(0), at(1)], right: [at(2), at(3)], push: out, ways: { left: cross[0] < -0.5, right: cross[0] > 0.5, up: cross[1] < -0.5, down: cross[1] > 0.5 }, known: !!map };
}
