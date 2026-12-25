/** Keys, mouse, touch and pad, as a few plain actions: which way, how the head turns, and what was pressed. */
import { assign, eased, flick, labelOf, orderOf, read, WAYS } from './pad.js';

const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', KeyE: 'ok', KeyF: 'ok', Escape: 'back', Backspace: 'back', KeyX: 'back', Tab: 'menu', KeyC: 'menu', KeyI: 'menu', KeyM: 'map', KeyQ: 'prev', KeyR: 'next', PageUp: 'prev', PageDown: 'next', ShiftLeft: 'run', ShiftRight: 'run', KeyH: 'help', KeyV: 'behind' };
/** How far a pad's stick turns the view in a second, in pixels of a mouse's. */
const TURN = [660, 480];
export class Input {
  /** `settings()` gives how things are set: `flip`, `rumble`, and `pads`, the player's own order of buttons for each pad. */
  constructor(el, settings = () => ({})) {
    this.el = el; this.settings = settings; this.held = new Set(); this.stick = [0, 0]; this.look = [0, 0]; this.zoom = 0; this.roll = 0; this.pointer = { x: 0, y: 0, down: false, seen: false }; this.press = () => {}; this.touch = matchMedia?.('(pointer: coarse)').matches ?? false; this.mode = this.touch ? 'touch' : 'keys'; this.drags = new Map();
    this.pad = new Set(); this.padAxis = [0, 0]; this.live = null; this.push = []; this.rest = {}; this.way_ = { a: '', next: 0, n: 0 }; this.dash = false; this.barred = false;
    addEventListener('keydown', (e) => { const a = KEYS[e.code]; if (!a || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)) return; e.preventDefault(); this.by('keys'); if (!this.held.has(e.code) || (e.repeat && WAYS.includes(a))) this.press(a, e.repeat); this.held.add(e.code); });
    addEventListener('keyup', (e) => this.held.delete(e.code)); addEventListener('blur', () => { this.held.clear(); this.stick = [0, 0]; this.drags.clear(); });
    addEventListener('pointerdown', (e) => this.by(e.pointerType === 'mouse' ? 'keys' : 'touch'), { capture: true });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => { this.see(e); this.pointer.down = true; try { el.setPointerCapture(e.pointerId); } catch { /* (a pointer already gone) */ } const left = e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && ![...this.drags.values()].some((d) => d.stick); this.drags.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, stick: left, t: performance.now(), far: 0 }); });
    el.addEventListener('pointermove', (e) => { this.see(e); const d = this.drags.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.far += Math.hypot(dx, dy); if (d.stick) { const X = e.clientX - d.x0, Y = e.clientY - d.y0, l = Math.hypot(X, Y), m = 56; if (l > m) { d.x0 = e.clientX - (X / l) * m; d.y0 = e.clientY - (Y / l) * m; } this.stick = [X / Math.max(m, l), Y / Math.max(m, l)]; this.knob = d; } else { this.look[0] += dx; this.look[1] += dy; } });
    const up = (e) => { const d = this.drags.get(e.pointerId); this.pointer.down = false; if (!d) return; this.drags.delete(e.pointerId); if (d.stick) { this.stick = [0, 0]; this.knob = null; } if (d.far < 9 && performance.now() - d.t < 350) this.tap?.(e.clientX, e.clientY, e.pointerType); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }
  see(e) { this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.pointer.seen = true; }
  /** What the player has in hand now; `changed` is told, so that what is written on the page can follow. */
  by(m) { if (m === this.mode) return; this.mode = m; this.changed?.(m); }
  is(a) { for (const k of this.held) if (KEYS[k] === a) return true; return this.pad.has(a) || (a === 'run' && this.dash); }

  // ———————————————————————————————————————————————— the pad
  /** The one in use: the last on which something was pressed. */
  find() {
    let all; try { all = [...(navigator.getGamepads?.() ?? [])].filter((g) => g?.connected); this.barred = false; } catch { this.barred = true; return null; } // (A page can be shown somewhere that forbids it.)
    const down = (g) => g.buttons.some((b) => b.pressed), now = all.find((g) => g.index === this.live?.index && g.id === this.live.id); if (now && down(now)) return now; return all.find((g) => g !== now && down(g)) ?? now ?? all.find((g) => g.mapping === 'standard') ?? all[0] ?? null;
  }
  get order() { const id = this.live?.id; return orderOf(id, this.settings().pads?.[id]); }
  /** Reads the pad; called once a frame, and between frames too, so that a slow machine doesn't miss a quick thumb. */
  poll() {
    const now = performance.now(), dt = Math.min(0.1, Math.max(0, now - (this.read_ ?? now)) / 1000); this.read_ = now;
    const p = this.find(); if (!p) { if (this.live) this.lose(); return; }
    if (p.index !== this.live?.index || p.id !== this.live?.id) { this.rest = {}; this.push = []; this.pad = new Set(); this.known = true; } this.live = p; this.timer ??= globalThis.document ? setInterval(() => { if (!document.hidden) this.poll(); }, 8) : 0;
    const { left, right, push, ways, known } = read(p, this.rest), was = this.push, order = this.order, on = (v) => v > 0.45; this.push = push; this.known = known;
    const fresh = push.map((_, i) => i).filter((i) => on(push[i]) && !on(was[i] ?? 0)); if (fresh.length || Math.hypot(...left) > 0.5 || Math.hypot(...right) > 0.5) this.by('pad');
    if (this.listen) { this.pad = new Set(); this.padAxis = [0, 0]; if (fresh.length) this.listen(fresh[0]); return; }
    const before = this.pad; this.pad = new Set(push.map((v, i) => (on(v) ? order[i] : null)).filter(Boolean)); if (ways) for (const w of WAYS) if (ways[w]) this.pad.add(w);
    this.padAxis = eased(left); if (!this.padAxis[0] && !this.padAxis[1]) this.dash = false; const [x, y] = eased(right, 0.16), far = Math.hypot(x, y) ** 0.6; // (Finer near the middle.)
    this.look[0] += x * far * TURN[0] * dt; this.look[1] += y * far * TURN[1] * dt * (this.settings().flip ? -1 : 1); this.roll += y * far * 900 * dt; const pull = (a) => push.reduce((m, v, i) => (order[i] === a ? Math.max(m, v) : m), 0); this.zoom += (pull('out') - pull('in')) * 7 * dt;
    for (const a of this.pad) if (!WAYS.includes(a) && !before.has(a)) { if (a === 'dash') this.dash = !!(this.padAxis[0] || this.padAxis[1]); this.press(a, false); if (this.listen) return; }
    // Up, down and across go again while they are held, as a key's do.
    this.flicked = flick(left, this.flicked); const w = this.way_, a = WAYS.find((k) => this.pad.has(k)) ?? this.flicked; if (a !== w.a) { w.a = a; w.n = 0; w.next = now + 380; if (a) this.press(a, false); } else if (a && now >= w.next) { w.n++; w.next = now + Math.max(55, 125 - w.n * 7); this.press(a, true); }
  }
  lose() { this.live = null; this.pad = new Set(); this.push = []; this.padAxis = [0, 0]; this.flicked = ''; this.way_.a = ''; this.dash = false; this.zoom = 0; const had = this.mode === 'pad'; if (had) { this.by(this.touch ? 'touch' : 'keys'); this.lost?.(); } }
  /** Shakes the pad in the hand, if it can: `v` from 0 to 1. */
  rumble(v, ms = 90 + v * 260) { if (this.mode !== 'pad' || this.settings().rumble === 0 || !this.live) return; const p = this.live; try { const r = p.vibrationActuator?.playEffect ? p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, v), weakMagnitude: Math.min(1, v * 0.8 + 0.1) }) : p.hapticActuators?.[0]?.pulse?.(Math.min(1, v), ms); r?.catch?.(() => {}); } catch { /* (one that can't) */ } }
  /** Gives `task` the button `i` of the pad in use; gives back all that is now set, to be kept. */
  give(task, i) { return { ...this.settings().pads, [this.live.id]: assign(this.order, task, i) }; }
  /** What is written on the button that does `a`. */
  button(a) { const o = this.order, i = Object.keys(o).map(Number).find((k) => o[k] === a); return i === undefined ? '—' : labelOf(this.live?.id, i, this.known !== false); }

  /** Which way to go, [right, forward], no longer than 1. */
  get way() { let x = this.stick[0] + this.padAxis[0], y = -this.stick[1] - this.padAxis[1]; if (this.is('left')) x -= 1; if (this.is('right')) x += 1; if (this.is('up')) y += 1; if (this.is('down')) y -= 1; const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; }
  /** How far the head has been turned since last asked. */
  turn() { const l = this.look; this.look = [0, 0]; return l; }
  /** Forgets turning and coming closer: nobody was looking. */
  still() { this.look = [0, 0]; this.zoom = 0; }
  name(a) { if (this.mode === 'pad') return this.button(a); return { keys: { ok: 'E', back: 'Esc', menu: 'Tab', map: 'M', run: 'Shift', prev: 'Q', next: 'R', behind: 'V' }, touch: { ok: 'Tap', back: 'Back', menu: 'Menu', map: 'Map', run: '' } }[this.mode][a] ?? a; }
}
