/** The fight's own page: the party's health, whose turn it is, what one may do, and every number and name that goes up. */
import { PIGMENTS, STATUSES } from '../data/pigments.js';
import { ITEMS } from '../data/items.js';
import { ATTACK, GUARD, MERGE, SKILLS } from '../data/skills.js';
import { h, bar, List, mark } from './ui.js';

const TO = { one: 'One foe', all: 'All foes', random: 'Foes at random', ally: 'One ally', party: 'Everyone', self: 'Self', fallen: 'The fallen' };
export class Hud {
  constructor(game) { this.g = game; this.ui = game.ui; }
  open(battle, stage) {
    this.b = battle; this.stage = stage; this.tags = new Map(); this.floats = []; this.stagger = new Map(); this.el = this.ui.add(h('div.fight'));
    this.crew = h('div.crew'); this.orders = h('div.orders'); this.pull = h('div.pull', null, h('span', null, 'Merge'), bar('merge', battle.merge / 100)); this.el.append(this.crew, this.orders, this.pull);
    this.mates = new Map(battle.party.map((u) => { const e = { root: h('div.mate.slip'), hp: bar('hp', 1), mp: bar('mp', 1), nhp: h('span.right.num'), nmp: h('span.right.num'), st: h('div.states') }; e.root.append(h('div.top', null, h('span', null, u.name), h('span.soft.num', { style: { font: '0.9rem Alegreya' } }, `Lv ${u.level}`)), h('div.rows', null, h('span', null, '♥'), e.hp, e.nhp, h('span', null, '✎'), e.mp, e.nmp), e.st); this.crew.append(e.root); return [u, e]; }));
    const chief = battle.foes.find((f) => f.boss && f.def.lead); if (chief) { this.chief = chief; this.chiefEl = h('div.chief', null, h('h3', null, chief.name), bar('hp', 1), bar('soak', 0), h('div.marks')); this.el.append(this.chiefEl); } else this.chief = null; this.refresh();
  }
  close() { this.el?.remove(); this.el = null; this.floats = []; for (const t of this.tags?.values() ?? []) t.el.remove(); this.tags = new Map(); }
  itemName(id) { return ITEMS[id]?.name ?? id; }
  marks(u) { return Object.keys(u.status).map((id) => h('span', { title: STATUSES[id].name, style: { color: STATUSES[id].color } }, `${STATUSES[id].mark}`)); }
  refresh() {
    if (!this.el) return; for (const [u, e] of this.mates) { e.hp.style.setProperty('--v', u.hp / u.max.hp); e.mp.style.setProperty('--v', u.mp / u.max.mp); e.nhp.textContent = u.hp; e.nmp.textContent = u.mp; e.root.classList.toggle('down', u.hp <= 0); e.nhp.className = `right num${u.hp < u.max.hp * 0.25 ? ' red' : ''}`; e.st.replaceChildren(...this.marks(u)); }
    if (this.chief) { const c = this.chief, [, hp, soak, m] = this.chiefEl.children; hp.style.setProperty('--v', c.hp / c.max.hp); soak.style.setProperty('--v', c.soaked ? 1 : c.soak / c.soakMax); m.replaceChildren(...this.marks(c)); }
    this.gauge(this.b.merge); this.line();
  }
  line() { const L = this.b.order(innerHeight < 640 ? 6 : 8); this.orders.replaceChildren(...L.map((u) => h('div', { title: u.name, style: { backgroundImage: `var(--blot-${u.side === 'party' ? u.id : 'foe'})` } }, this.g.faces.of(u.side === 'party' ? u.id : u.id, u.side === 'party' ? null : u.def)))); }
  gauge(n) { this.pull.children[1].style.setProperty('--v', n / 100); this.pull.classList.toggle('full', n >= 100); this.pull.firstChild.textContent = n >= 100 ? 'Merge! Ready' : 'Merge'; }
  turn(u) { for (const [x, e] of this.mates) e.root.classList.toggle('on', x === u); this.line(); }
  status() { this.refresh(); }
  scan(u) { this.g.learnFoe(u.id, { all: true }); this.refresh(); }

  // ———————————————————————————————————————————————— things that go up
  /** Something short, rising off `u`. */
  number(u, text, kind = 'hit') { const p = this.stage.of(u); if (!p || !this.el) return; const now = performance.now(), last = this.stagger.get(u) ?? { t: 0, n: 0 }; last.n = now - last.t < 420 ? last.n + 1 : 0; last.t = now; this.stagger.set(u, last); const e = h(`div.n.${kind}`, null, typeof text === 'number' ? text.toLocaleString('en-US') : text), at = p.mid(); this.el.append(e); this.floats.push({ e, at: [at[0], at[1] + p.tall * 0.35, at[2]], dx: ((last.n * 37) % 90) - 30 * (last.n > 0), dy: -26 * (last.n % 4), until: now + 1050 }); }
  banner(text, by = null, pig = null) { this.bannerEl?.remove(); this.bannerEl = h('div.banner', { style: { backgroundImage: 'var(--stroke-ink)' }, onanimationend: (e) => e.target.remove() }, text, by ? h('small', null, by) : null); this.el.append(this.bannerEl); }
  big(text) { this.el.append(h('div.big', { onanimationend: (e) => e.target.remove() }, text)); }
  mix(m) { this.el.append(h('div.mixed', { style: { color: m.color }, onanimationend: (e) => e.target.remove() }, `${m.name}!`)); this.g.learnMix(m); }
  say(u, text) { const p = this.stage.of(u); if (!p) return; const e = h('div.bubble.sheet', null, text); this.el.append(e); this.floats.push({ e, at: null, u: p, until: performance.now() + Math.min(4200, 1500 + text.length * 34), bubble: true }); }

  /** Each frame: keeps what belongs to someone over them. */
  step() {
    if (!this.el) return; const W = innerWidth, H = innerHeight, now = performance.now(), put = (e, p, dx = 0, dy = 0) => { const q = this.g.renderer.project(p); if (!q) { e.style.visibility = 'hidden'; return null; } e.style.visibility = ''; const x = q.x * W + dx, y = (1 - q.y) * H + dy; e.style.left = `${x}px`; e.style.top = `${y}px`; return [x, y]; };
    this.floats = this.floats.filter((f) => { if (now > f.until) { f.e.remove(); return false; } if (f.bubble) { const h0 = f.u.head(); const q = put(f.e, [h0[0], h0[1] + 0.25, h0[2]]); if (q) { f.e.style.left = `${Math.max(170, Math.min(W - 170, q[0]))}px`; f.e.style.top = `${Math.max(120, q[1])}px`; } } else put(f.e, f.at, f.dx, f.dy); return true; });
    for (const u of this.b.foes) { if (u === this.chief) continue; let t = this.tags.get(u); if (u.hp <= 0) { if (t) { t.el.remove(); this.tags.delete(u); } continue; } if (!t) { const hp = bar('hp', 1), soak = bar('soak', 0), m = h('div.marks'), el = h('div.tag', null, h('div', null, u.name), hp, soak, m); this.el.append(el); t = { el, hp, soak, m }; this.tags.set(u, t); } const p = this.stage.of(u); if (!p) continue; const hd = p.head(); t.hp.style.setProperty('--v', u.hp / u.max.hp); t.soak.style.setProperty('--v', u.soaked ? 1 : u.soak / u.soakMax); const key = Object.keys(u.status).join(); if (t.key !== key) { t.key = key; t.m.replaceChildren(...this.marks(u)); } put(t.el, [hd[0], hd[1] + 0.35, hd[2]], 0, -46); t.el.style.opacity = this.quiet ? 0 : 1; }
    if (this.aimEl && this.aimAt) { const p = this.stage.of(this.aimAt), a = p?.head(); if (a) put(this.aimEl, [a[0], a[1] + 0.1, a[2]], 0, this.aimAt.side === 'foe' ? -84 : -18); }
  }

  // ———————————————————————————————————————————————— asking what to do
  /** Asks what `u` will do: { skill | item | flee, target }. */
  command(u) {
    const { b, ui } = this; return new Promise((done) => {
      let l; const sound = ui.sound, tip = h('div.tip.slip', { hidden: true, style: { bottom: '20.2rem' } }), end = (r) => { ui.drop(l); tip.remove(); this.aimEl?.remove(); this.aimEl = null; this.turn(null); done(r); };
      const note = (...k) => { tip.hidden = !k.length; tip.replaceChildren(...k); };
      const root = () => { const it = [{ label: 'Strike', do: () => aim(ATTACK, root) }, { label: u.id === 'bristle' ? 'Cast' : 'Skills', do: () => skills() }, { label: 'Items', off: !Object.keys(b.bag).length, do: () => items() }, { label: 'Guard', do: () => end({ skill: GUARD }) }, { label: 'Slip away', off: b.boss, do: () => end({ flee: true }) }]; if (b.merge >= 100) it.unshift({ label: h('b.gold', null, 'Merge!'), do: () => end({ skill: MERGE }) }); note(); open(it, (i) => it[i].do(), null, '', this.kept?.root ?? 0, 'root'); };
      const about = (s) => note(h('div', null, h('b', null, s.name), ' ', h('span.soft', null, `${TO[s.to] ?? ''}${s.pig && s.pig !== 'all' ? ` · ${PIGMENTS[s.pig].name}` : ''}${s.status ? ` · ${STATUSES[s.status.id].name}` : ''}`)), s.note);
      const skills = () => { const L = u.skills.map((id) => SKILLS[id]).filter(Boolean); open(L.map((s) => ({ label: s.name, mark: s.pig && s.pig !== 'all' ? s.pig : null, right: b.cost(u, s), off: !b.can(u, s) })), (i) => aim(L[i], skills), root, 'wide', this.kept?.[u.id] ?? 0, u.id, (i) => about(L[i])); };
      const items = () => { const L = Object.keys(b.bag).map((id) => ITEMS[id]).filter((i) => i?.use); open(L.map((i) => ({ label: i.name, right: `×${b.bag[i.id]}` })), (i) => aim({ to: L[i].use.raise ? 'fallen' : L[i].use.to, item: L[i].id, name: L[i].name }, items), root, 'wide', this.kept?.items ?? 0, 'items', (i) => note(h('div', null, h('b', null, L[i].name)), L[i].note)); };
      const aim = (s, back) => {
        const go = (target) => end(s.item ? { item: s.item, target } : { skill: s, target }), T = s.to; if (!['one', 'ally', 'fallen'].includes(T)) return go(); const list = T === 'one' ? b.living('foe') : T === 'ally' ? b.living('party') : b.party.filter((p) => p.hp <= 0); if (!list.length) { sound('no'); return; } if (list.length === 1 && T === 'one') return go(list[0]);
        ui.drop(l); let i = T === 'one' ? Math.max(0, list.indexOf(this.lastAim)) : T === 'ally' ? list.indexOf(list.slice().sort((a, c) => a.hp / a.max.hp - c.hp / c.max.hp)[0]) : 0; this.aimEl?.remove(); this.aimEl = h('div.aimer'); this.aimEl.innerHTML = '<svg viewBox="-50 -50 100 100" width="100%" height="100%"><path d="M0,40 C-8,14 -16,0 -22,-22 C-10,-14 10,-14 22,-22 C16,0 8,14 0,40Z" fill="#c1493f" stroke="#7a2a24" stroke-width="4" stroke-linejoin="round"/></svg>'; this.el.append(this.aimEl);
        const show = () => { this.aimAt = list[i]; const f = list[i]; if (f.side === 'foe') { const k = this.g.state?.seen?.[f.id], weak = f.weak.filter((w) => k?.all || k?.weak?.includes(w)), res = [...f.resist, ...f.absorb].filter((w) => k?.all || k?.weak?.includes(w)); note(h('div', null, h('b', null, f.name), h('span.soft', null, `  Lv ${f.level}`)), h('div', null, 'Weak: ', weak.length ? weak.map((w) => (w === 'phys' ? 'arms ' : [mark(w)])) : '?', '   Resists: ', res.length ? res.map((w) => (w === 'phys' ? 'arms ' : [mark(w)])) : '?')); } else note(h('div', null, h('b', null, f.name), ` ${f.hp}/${f.max.hp}`)); };
        const key = (a) => { if (a === 'left' || a === 'up') { i = (i + list.length - 1) % list.length; sound('move'); show(); } else if (a === 'right' || a === 'down') { i = (i + 1) % list.length; sound('move'); show(); } else if (a === 'ok') { sound('ok'); this.lastAim = list[i]; go(list[i]); } else if (a === 'back') { sound('back'); stop(); this.aimEl?.remove(); this.aimEl = null; this.aimAt = null; back(); } };
        const near = (x, y) => { let best = -1, d = 170; list.forEach((f, k) => { const p = this.stage.of(f)?.mid(), q = p && this.g.renderer.project(p); if (!q) return; const D = Math.hypot(q.x * innerWidth - x, (1 - q.y) * innerHeight - y); if (D < d) { d = D; best = k; } }); return best; }, move = (e) => { const k = near(e.clientX, e.clientY); if (k >= 0 && k !== i && e.pointerType === 'mouse') { i = k; show(); } }, tap = (e) => { const k = near(e.clientX, e.clientY); if (k >= 0) { i = k; key('ok'); } }, cover = h('div', { style: { inset: 0, position: 'absolute', pointerEvents: 'auto' }, onpointermove: move, onclick: tap }), stop = () => ui.drop(l); l = ui.push({ el: cover, key }); this.el.prepend(cover); show();
      };
      const open = (it, pick, back, cls = '', at = 0, keep = null, move = null) => { ui.drop(l ?? {}); this.aimEl?.remove(); this.aimAt = null; const list = new List(it, { at, pick, back: back ?? undefined, move: (i) => { if (keep) (this.kept ??= {})[keep] = i; move?.(i); }, sound }); const el = h(`div.moves.sheet${cls ? `.${cls}` : ''}`, null, list.el, back ? h('button.pick.soft', { type: 'button', onclick: () => { sound('back'); back(); } }, '‹ Back') : null); this.el.append(el); l = ui.push({ el, key: (a) => list.key(a) }); };
      this.el.append(tip); this.stage.cam('menu', this.stage.of(u)); this.turn(u); sound('turn'); root();
    });
  }
}
