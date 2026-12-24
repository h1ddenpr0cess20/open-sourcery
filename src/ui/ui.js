/** What lies over the picture: words, lists one picks from, and small notices. One thing at a time has the keys: the top of `layers`. */
import './style.css';
import { dress } from './paper.js';

/** An element: h('div.sheet', { onclick }, 'text', child…). */
export function h(what, props = null, ...kids) {
  const [tag, ...cls] = what.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  if (props) for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') Object.assign(e.style, v); else if (k === 'vars') for (const [a, b] of Object.entries(v)) e.style.setProperty(`--${a}`, b); else if (k in e && k !== 'role') e[k] = v; else e.setAttribute(k, v); }
  for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); return e;
}
/** Puts `kids` (and lists of them) in `e`, in place of what was there. */
export const fill = (e, ...kids) => e.replaceChildren(...h('div', null, kids).childNodes);
export const bar = (kind, v) => h(`div.bar.${kind}`, { vars: { v: Math.max(0, Math.min(1, v)) } }, h('i'));
export const mark = (pig) => h('span.mark', { style: { backgroundImage: `var(--blot-${pig})` } });

/** A list to pick from. `items`: { label, right, off, mark }. `o.pick(i)`, `o.move(i)`, `o.back()`. */
export class List {
  constructor(items, o = {}) { this.o = o; this.i = 0; this.el = h(`div.list${o.cls ? `.${o.cls}` : ''}`, { role: 'listbox' }); this.set(items, o.at ?? 0); }
  set(items, at = this.i) {
    this.items = items; this.el.replaceChildren(...items.map((t, i) => h(`button.pick${t.off ? '.off' : ''}`, { type: 'button', role: 'option', tabIndex: -1, onpointerenter: (e) => { if (e.pointerType === 'mouse' && this.i !== i) this.go(i, true); }, onclick: (e) => { e.stopPropagation(); this.go(i, true); this.pick(); } }, h('span', null, t.mark ? mark(t.mark) : null, t.label), h('span.right.num', null, t.right ?? ''))));
    this.i = Math.max(0, Math.min(items.length - 1, at)); this.show(); Promise.resolve().then(() => { if (this.items.length && this.el.isConnected) this.o.move?.(this.i); });
  }
  show() { [...this.el.children].forEach((c, i) => { c.classList.toggle('on', i === this.i); c.setAttribute('aria-selected', i === this.i); }); this.el.children[this.i]?.scrollIntoView?.({ block: 'nearest' }); }
  go(i, quiet = false) { if (!this.items.length) return; this.i = (i + this.items.length) % this.items.length; this.show(); this.o.move?.(this.i); if (!quiet) this.o.sound?.('move'); }
  pick() { const t = this.items[this.i]; if (!t) return; if (t.off) { this.o.sound?.('no'); return; } this.o.sound?.('ok'); this.o.pick?.(this.i, t); }
  key(a) { const n = this.o.columns ?? 1; if (a === 'up') this.go(this.i - n); else if (a === 'down') this.go(this.i + n); else if (n > 1 && a === 'left') this.go(this.i - 1); else if (n > 1 && a === 'right') this.go(this.i + 1); else if (a === 'ok') this.pick(); else if (a === 'back' && this.o.back) { this.o.sound?.('back'); this.o.back(); } else return false; return true; }
}

export class UI {
  constructor(root, game) {
    dress(); this.root = root; this.game = game; this.layers = []; this.sound = (n) => game.sound(n);
    this.where = h('div.where', { hidden: true }); this.goal = h('div.goal', { hidden: true }); this.toasts = h('div.toasts'); this.toasts.setAttribute('aria-live', 'polite'); this.promptEl = h('button.prompt.slip', { type: 'button', hidden: true, tabIndex: -1, onclick: () => game.act() }); this.compass = h('div.compass', { hidden: true }); this.compass.innerHTML = '<svg viewBox="-50 -50 100 100"><path d="M0,-38 C10,-10 16,8 21,27 C10,20 5,17 0,17 C-5,17 -10,20 -21,27 C-16,8 -10,-10 0,-38Z" fill="#c1493f" stroke="#7a2a24" stroke-width="3" stroke-linejoin="round" opacity=".9"/></svg>';
    this.knob = h('div.knob', { hidden: true }, h('i')); this.corner = h('div.corner', { hidden: true }, h('button.slip', { type: 'button', tabIndex: -1, onclick: () => game.openMenu() }, 'Menu'), h('button.slip', { type: 'button', tabIndex: -1, onclick: () => game.openMap() }, 'Map'));
    root.append(this.where, this.goal, this.toasts, this.compass, this.knob, this.corner, this.promptEl);
  }
  add(e) { this.root.append(e); return e; }
  push(l) { this.layers.push(l); return l; }
  drop(l) { this.layers = this.layers.filter((x) => x !== l); l.el?.remove(); }
  get busy() { return this.layers.length > 0; }
  press(a) { const l = this.layers[this.layers.length - 1]; if (!l) return false; l.key?.(a); return true; }

  /** Someone speaks (or, without a name, nobody does). Resolves when the page is turned. */
  say(name, text, { face = null, note = null } = {}) {
    return new Promise((done) => {
      const p = h('p'), more = h('span.more', { hidden: true }, '▾'), el = h(`div.talk.sheet${name ? '' : '.plain'}`, { onclick: () => on('ok') }, name ? h('div.face', { style: { backgroundImage: 'var(--blot-paper)' } }, face ?? '') : null, h('div', null, name ? h('h3', null, name, note ? h('small', null, note) : null) : null, p), more);
      let n = 0, last = performance.now(), over = false; const fast = this.game.settings.text, rate = [38, 70, 9999][fast ?? 1]; const runs = String(text).split(/(?<!\*)\*([^*\s][^*]*)\*(?!\*)/).map((t, i) => { const seen = document.createTextNode(''), hid = h('span', { style: { opacity: 0 } }, t); p.append(i % 2 ? h('em', null, seen, hid) : h('span', null, seen, hid)); return { t, seen, hid }; }), long = runs.reduce((s, r) => s + r.t.length, 0), upto = (k) => { for (const r of runs) { const m = Math.max(0, Math.min(r.t.length, k)); if (r.seen.data.length !== m) { r.seen.data = r.t.slice(0, m); r.hid.textContent = r.t.slice(m); } k -= r.t.length; } };
      const tick = (now) => { if (over) return; const was = n | 0; n = Math.min(long, n + ((now - last) / 1000) * rate); last = now; if ((n | 0) !== was) { upto(n | 0); if ((n | 0) % 3 === 0 && name) this.sound(`voice:${name}`); } if (n >= long) { more.hidden = false; return; } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      const on = (a) => { if (over || (a !== 'ok' && a !== 'back')) return; if (n < long) { n = long; upto(n); more.hidden = false; return; } over = true; this.sound('page'); this.drop(l); done(); }; const l = this.push({ el: this.add(el), key: on });
    });
  }
  /** Picks one of `options` (words); gives its number. */
  ask(options, { back = null, title = null } = {}) { return new Promise((done) => { const end = (i) => { this.drop(l); done(i); }, list = new List(options.map((o) => (typeof o === 'string' ? { label: o } : o)), { pick: end, back: back === null ? undefined : () => end(back), sound: this.sound }), l = this.push({ el: this.add(h('div.asks.sheet', null, title ? h('div.hand', { style: { fontSize: '1.4rem', padding: '0 .8rem .2rem' } }, title) : null, list.el)), key: (a) => list.key(a) }); }); }
  toast(text, pig = null) { const e = h('div.toast.slip', null, pig ? mark(pig) : null, text); this.toasts.append(e); while (this.toasts.children.length > 6) this.toasts.firstChild.remove(); setTimeout(() => e.remove(), 4100); }
  card(top, title, line = '') { return new Promise((done) => { const el = this.add(h('div.card', null, h('div.hand', null, top), h('h1', null, title), line ? h('p', null, line) : null)); let over = false; const end = () => { if (over) return; over = true; el.remove(); this.drop(l); done(); }, l = this.push({ el, key: (a) => { if (a === 'ok' && el.age > 1) end(); } }); el.age = 0; setTimeout(() => (el.age = 2), 900); el.addEventListener('animationend', end); setTimeout(end, 4600); }); }
  /** Asks for a line of writing. */
  write(title, value) { return new Promise((done) => { const input = h('input', { type: 'text', value, maxLength: 14, 'aria-label': title }), end = () => { this.drop(l); done(input.value.trim() || value); }, el = this.add(h('div.asks.sheet', { style: { bottom: '34%' } }, h('div.hand', { style: { fontSize: '1.6rem' } }, title), input, h('div.right', { style: { marginTop: '.5rem' } }, h('button.pick.on', { type: 'button', style: { display: 'inline-block', width: 'auto' }, onclick: end }, 'That’s the name')))); const l = this.push({ el, key: (a) => { if (a === 'ok') end(); } }); input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') end(); }); setTimeout(() => { input.focus(); input.select(); }, 60); }); }
  prompt(text) { if (text === this.prompted) return; this.prompted = text; this.promptEl.hidden = !text; if (text) this.promptEl.replaceChildren(h('span.key', null, this.game.input.name('ok')), ` ${text}`); }
  place(name, sub) { const k = name + sub; if (k === this.placed) return; this.placed = k; this.where.replaceChildren(h('h2', null, name), h('div', null, sub)); }
  aim(text, sub = '') { const k = text + sub; if (k === this.aimed) return; this.aimed = k; this.goal.replaceChildren(h('div.hand', null, text), h('div', null, sub)); }
  /** What of it is up, out in the fields. */
  field(on) { this.afield = on; for (const e of [this.where, this.goal, this.corner]) e.hidden = !on; if (!on) { this.prompt(null); this.compass.hidden = true; this.knob.hidden = true; } }
  /** Points at (x, y) of the window from its edge, or not at all. */
  point(p) { if (this.afield === false) p = null; this.compass.hidden = !p; if (p) { this.compass.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.a}rad)`; } }
  stick(d, s) { this.knob.hidden = !d; if (d) { this.knob.style.transform = `translate(${d.x0}px, ${d.y0}px)`; this.knob.firstChild.style.transform = `translate(${s[0] * 40}px, ${s[1] * 40}px)`; } }
}
