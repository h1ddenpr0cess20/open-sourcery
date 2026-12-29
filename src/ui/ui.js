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

/** Where the mouse was last seen. A page that changes under a mouse lying still says that it has come in; that isn't anybody pointing. */
const mouse = { x: NaN, y: NaN };
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (e.clientX !== mouse.x || e.clientY !== mouse.y) document.body.classList.add('moused'); mouse.x = e.clientX; mouse.y = e.clientY; }, { capture: true });
export const pointed = (e) => e.pointerType === 'mouse' && (e.clientX !== mouse.x || e.clientY !== mouse.y);
/** The nearest thing over (or in) `e` that has more in it than shows; the last such, which is where the reading is. */
const longer = (e) => [e, ...e.querySelectorAll('*')].filter((x) => x.scrollHeight > x.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(x).overflowY)).pop();
export const scroll = (e, by) => { const x = e && longer(e); if (!x) return false; const was = x.scrollTop; x.scrollTop += by; return x.scrollTop !== was; };

/** A list to pick from. `items`: { label, right, off, mark }. `o.pick(i)`, `o.move(i)`, `o.back()`. */
export class List {
  constructor(items, o = {}) { this.o = o; this.i = 0; this.el = h(`div.list${o.cls ? `.${o.cls}` : ''}`, { role: 'listbox' }); this.set(items, o.at ?? 0); }
  set(items, at = this.i) {
    this.items = items; this.el.replaceChildren(...items.map((t, i) => h(`button.pick${t.off ? '.off' : ''}`, { type: 'button', role: 'option', tabIndex: -1, onpointerenter: (e) => { if (pointed(e) && this.i !== i) this.go(i, true); }, onclick: (e) => { e.stopPropagation(); this.go(i, true); this.pick(); } }, h('span', null, t.mark ? mark(t.mark) : null, t.label), h('span.right.num', null, t.right ?? ''))));
    this.i = Math.max(0, Math.min(items.length - 1, at)); this.show(); Promise.resolve().then(() => { if (this.items.length && this.el.isConnected) this.o.move?.(this.i); });
  }
  show() { [...this.el.children].forEach((c, i) => { c.classList.toggle('on', i === this.i); c.setAttribute('aria-selected', i === this.i); }); this.el.children[this.i]?.scrollIntoView?.({ block: 'nearest' }); }
  go(i, quiet = false) { if (!this.items.length) return; this.i = (i + this.items.length) % this.items.length; this.show(); this.o.move?.(this.i); if (!quiet) this.o.sound?.('move'); }
  pick() { const t = this.items[this.i]; if (!t) return; if (t.off) { this.o.sound?.('no'); return; } this.o.sound?.('ok'); this.o.pick?.(this.i, t); }
  key(a) { const n = this.o.columns ?? 1, i = this.i, all = this.items.length; if (a === 'up') this.go(i >= n ? i - n : i + n * Math.floor((all - 1 - i) / n)); else if (a === 'down') this.go(i + n < all ? i + n : i % n); else if (n > 1 && a === 'left') this.go(this.i - 1); else if (n > 1 && a === 'right') this.go(this.i + 1); else if (a === 'ok') this.pick(); else if (a === 'back' && this.o.back) { this.o.sound?.('back'); this.o.back(); } else return false; return true; }
}

export class UI {
  constructor(root, game) {
    dress(); this.root = root; this.game = game; this.layers = []; this.sound = (n) => game.sound(n);
    this.where = h('div.where', { hidden: true }); this.goal = h('div.goal', { hidden: true }); this.toasts = h('div.toasts'); this.toasts.setAttribute('aria-live', 'polite'); this.promptEl = h('button.prompt.slip', { type: 'button', hidden: true, tabIndex: -1, onclick: () => game.act() }); this.compass = h('div.compass', { hidden: true }); this.compass.innerHTML = '<svg viewBox="-50 -50 100 100"><path d="M0,-38 C10,-10 16,8 21,27 C10,20 5,17 0,17 C-5,17 -10,20 -21,27 C-16,8 -10,-10 0,-38Z" fill="#c1493f" stroke="#7a2a24" stroke-width="3" stroke-linejoin="round" opacity=".9"/></svg>';
    this.knob = h('div.knob', { hidden: true }, h('i')); this.corner = h('div.corner', { hidden: true }, h('button.slip', { type: 'button', tabIndex: -1, onclick: () => game.openMenu() }, 'Menu'), h('button.slip', { type: 'button', tabIndex: -1, onclick: () => game.openMap() }, 'Map'));
    root.append(this.where, this.goal, this.toasts, this.compass, this.knob, this.corner, this.promptEl); this.told();
  }
  /** The key, or the pad's button, that does `a`: it changes with what is in the player's hand. */
  key(a) { return h('span.key', { 'data-does': a }, this.game.input.name(a)); }
  /** Has everything on the page speak of what is in the player's hand now. */
  told() { const { input } = this.game; document.body.dataset.by = input.mode; if (input.mode === 'pad') { document.body.classList.remove('moused'); if (/INPUT/.test(document.activeElement?.tagName)) document.activeElement.blur(); } for (const e of this.root.querySelectorAll('[data-does]')) e.textContent = input.name(e.dataset.does); this.layers.at(-1)?.told?.(); }
  /** The pad's other stick moves whatever is too long for the page. */
  scroll(by) { return scroll(this.layers.at(-1)?.el, by); }
  add(e) { this.root.append(e); return e; }
  push(l) { this.layers.push(l); return l; }
  drop(l) { this.layers = this.layers.filter((x) => x !== l); l.el?.remove(); }
  get busy() { return this.layers.length > 0; }
  press(a, again) { const l = this.layers[this.layers.length - 1]; if (!again) this.from = l; if (!l) return false; if (!again || l === this.from) l.key?.(a); return true; } // (What was held down before a page opened isn't meant for it.)

  /** Someone speaks (or, without a name, nobody does), aloud if there is a `voice` for it (audio.spoken): the words come as they are said. Resolves when the page is turned. */
  say(name, text, { face = null, note = null, voice = null } = {}) {
    return new Promise((done) => {
      const p = h('p'), more = h('span.more', { hidden: true }, '▾'), el = h(`div.talk.sheet${name ? '' : '.plain'}`, { onclick: () => on('ok') }, name ? h('div.face', { style: { backgroundImage: 'var(--blot-paper)' } }, face ?? '') : null, h('div', null, name ? h('h3', null, name, note ? h('small', null, note) : null) : null, p), more);
      let n = 0, last = performance.now(), over = false; const line = voice?.begin() ?? null, fast = this.game.settings.text, rate = [38, 70, 9999][fast ?? 1]; const runs = String(text).split(/(?<!\*)\*([^*\s][^*]*)\*(?!\*)/).map((t, i) => { const seen = document.createTextNode(''), hid = h('span', { style: { opacity: 0 } }, t); p.append(i % 2 ? h('em', null, seen, hid) : h('span', null, seen, hid)); return { t, seen, hid }; }), long = runs.reduce((s, r) => s + r.t.length, 0), upto = (k) => { for (const r of runs) { const m = Math.max(0, Math.min(r.t.length, k)); if (r.seen.data.length !== m) { r.seen.data = r.t.slice(0, m); r.hid.textContent = r.t.slice(m); } k -= r.t.length; } };
      const tick = (now) => { if (over) return; const was = n | 0; n = Math.min(long, line && !line.over && rate < 100 ? Math.max(n, (long * (line.time + 0.15)) / Math.max(0.5, line.end)) : n + ((now - last) / 1000) * rate); last = now; if ((n | 0) !== was) { upto(n | 0); if ((n | 0) % 3 === 0 && name && !line) this.sound(`voice:${name}`); } if (n >= long) { more.hidden = false; return; } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      const on = (a) => { if (over || (a !== 'ok' && a !== 'back')) return; if (n < long) { n = long; upto(n); more.hidden = false; return; } over = true; line?.stop(); this.sound('page'); this.drop(l); done(); }; const l = this.push({ el: this.add(el), key: on });
    });
  }
  /** Picks one of `options` (words); gives its number. */
  ask(options, { back = null, title = null } = {}) { return new Promise((done) => { const end = (i) => { this.drop(l); done(i); }, list = new List(options.map((o) => (typeof o === 'string' ? { label: o } : o)), { pick: end, back: back === null ? undefined : () => end(back), sound: this.sound }), l = this.push({ el: this.add(h('div.asks.sheet', null, title ? h('div.hand', { style: { fontSize: '1.4rem', padding: '0 .8rem .2rem' } }, title) : null, list.el)), key: (a) => list.key(a) }); }); }
  toast(text, pig = null) { const e = h('div.toast.slip', null, pig ? mark(pig) : null, text); this.toasts.append(e); while (this.toasts.children.length > 6) this.toasts.firstChild.remove(); setTimeout(() => e.remove(), 4100); }
  card(top, title, line = '') { return new Promise((done) => { const el = this.add(h('div.card', null, h('div.hand', null, top), h('h1', null, title), line ? h('p', null, line) : null)); let over = false; const end = () => { if (over) return; over = true; el.remove(); this.drop(l); done(); }, l = this.push({ el, key: (a) => { if (a === 'ok' && el.age > 1) end(); } }); el.age = 0; setTimeout(() => (el.age = 2), 900); el.addEventListener('animationend', end); setTimeout(end, 4600); }); }
  /** Asks for a line of writing. A pad has letters to pick from: the first takes the place of what was there. */
  write(title, value) {
    return new Promise((done) => {
      const most = 14, { input: hand } = this.game, L = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '’', '-', '␣', '⌫'], N = 10, END = L.length; let fresh = true, big = true, i = END, over = false;
      const end = () => { if (over) return; over = true; this.drop(l); done(input.value.trim() || value); }, input = h('input', { type: 'text', value, maxLength: most, 'aria-label': title, oninput: () => { fresh = false; } });
      const cells = L.map((c, k) => h('button.pick', { type: 'button', tabIndex: -1, 'aria-label': { '␣': 'Space', '⌫': 'Rub out' }[c] ?? c, onpointerenter: (e) => { if (pointed(e)) go(k, true); }, onclick: () => { i = k; put(c); show(); } }, c)), ok = h('button.pick', { type: 'button', tabIndex: -1, onpointerenter: (e) => { if (pointed(e)) go(END, true); }, onclick: end }, 'That’s the name');
      const pads = h('div.letters', null, cells), show = () => { [...cells, ok].forEach((c, k) => c.classList.toggle('on', k === i || (k === END && hand.mode !== 'pad'))); pads.classList.toggle('small', !big); }, go = (k, quiet = false) => { i = k; show(); if (!quiet) this.sound('move'); };
      const rub = () => { if (!input.value) { this.sound('no'); return; } fresh = false; input.value = input.value.slice(0, -1); big = !input.value || /[ -]$/.test(input.value); this.sound('back'); show(); };
      const put = (c) => { if (c === '⌫') return rub(); if (fresh) { input.value = ''; fresh = false; } if (input.value.length >= most || (c === '␣' && !input.value.trim())) { this.sound('no'); return; } const t = c === '␣' ? ' ' : big ? c : c.toLowerCase(); input.value += t; big = /[ -]$/.test(t); this.sound('ok'); show(); };
      const key = (a) => {
        if (hand.mode !== 'pad') { if (a === 'ok') end(); return; } const last = i === END, x = i % N, y = Math.floor(i / N);
        if (a === 'up') go(last ? END - N + 4 : y ? i - N : END); else if (a === 'down') go(last ? 4 : i + N < END ? i + N : END); else if (a === 'left' && !last) go(y * N + ((x + N - 1) % N)); else if (a === 'right' && !last) go(y * N + ((x + 1) % N)); else if (a === 'ok') { if (last) { this.sound('ok'); end(); } else put(L[i]); } else if (a === 'back') rub(); else if (a === 'run') { big = !big; this.sound('move'); show(); } else if (a === 'menu') { this.sound('ok'); end(); }
      };
      const el = this.add(h('div.asks.naming.sheet', null, h('div.hand', { style: { fontSize: '1.6rem' } }, title), input, pads, h('div.foot', null, h('span.soft.withpad', null, this.key('back'), ' rub out  ', this.key('run'), ' capitals  ', this.key('menu'), ' done'), h('div.done', null, ok)))), l = this.push({ el, key, told: show });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.stopPropagation(); end(); } else e.stopPropagation(); }); show(); if (hand.mode !== 'pad') setTimeout(() => { input.focus(); input.select(); }, 60);
    });
  }
  prompt(text) { if (text === this.prompted) return; this.prompted = text; this.promptEl.hidden = !text; if (text) this.promptEl.replaceChildren(this.key('ok'), ` ${text}`); }
  place(name, sub) { const k = name + sub; if (k === this.placed) return; this.placed = k; this.where.replaceChildren(h('h2', null, name), h('div', null, sub)); }
  aim(text, sub = '') { const k = text + sub; if (k === this.aimed) return; this.aimed = k; this.goal.replaceChildren(h('div.hand', null, text), h('div', null, sub)); }
  /** What of it is up, out in the fields. */
  field(on) { on = on && this.game.scene !== 'title'; this.afield = on; for (const e of [this.where, this.goal, this.corner]) e.hidden = !on; if (!on) { this.prompt(null); this.compass.hidden = true; this.knob.hidden = true; } }
  /** Points at (x, y) of the window from its edge, or not at all. */
  point(p) { if (this.afield === false) p = null; this.compass.hidden = !p; if (p) { this.compass.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.a}rad)`; } }
  stick(d, s) { this.knob.hidden = !d; if (d) { this.knob.style.transform = `translate(${d.x0}px, ${d.y0}px)`; this.knob.firstChild.style.transform = `translate(${s[0] * 40}px, ${s[1] * 40}px)`; } }
}
