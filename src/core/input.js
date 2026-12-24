/** Keys, mouse, touch and pad, as a few plain actions: which way, how the head turns, and what was pressed. */
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', KeyE: 'ok', KeyF: 'ok', Escape: 'back', Backspace: 'back', KeyX: 'back', Tab: 'menu', KeyC: 'menu', KeyI: 'menu', KeyM: 'map', KeyQ: 'prev', KeyR: 'next', PageUp: 'prev', PageDown: 'next', ShiftLeft: 'run', ShiftRight: 'run', KeyH: 'help' };
const PAD = { 0: 'ok', 1: 'back', 2: 'run', 3: 'menu', 4: 'prev', 5: 'next', 8: 'map', 9: 'menu', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
export class Input {
  constructor(el) {
    this.el = el; this.held = new Set(); this.stick = [0, 0]; this.look = [0, 0]; this.zoom = 0; this.pointer = { x: 0, y: 0, down: false, seen: false }; this.press = () => {}; this.touch = matchMedia?.('(pointer: coarse)').matches ?? false; this.pad = new Set(); this.padAxis = [0, 0]; this.mode = this.touch ? 'touch' : 'keys'; this.drags = new Map();
    addEventListener('keydown', (e) => { const a = KEYS[e.code]; if (!a || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)) return; e.preventDefault(); this.mode = 'keys'; if (!this.held.has(e.code) || (e.repeat && ['up', 'down', 'left', 'right'].includes(a))) this.press(a, e.repeat); this.held.add(e.code); });
    addEventListener('keyup', (e) => this.held.delete(e.code)); addEventListener('blur', () => { this.held.clear(); this.stick = [0, 0]; this.drags.clear(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => { this.see(e); this.pointer.down = true; try { el.setPointerCapture(e.pointerId); } catch { /* (a pointer already gone) */ } const left = e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && ![...this.drags.values()].some((d) => d.stick); this.drags.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, stick: left, t: performance.now(), far: 0 }); if (e.pointerType === 'touch') this.mode = 'touch'; });
    el.addEventListener('pointermove', (e) => { this.see(e); const d = this.drags.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.far += Math.hypot(dx, dy); if (d.stick) { const X = e.clientX - d.x0, Y = e.clientY - d.y0, l = Math.hypot(X, Y), m = 56; if (l > m) { d.x0 = e.clientX - (X / l) * m; d.y0 = e.clientY - (Y / l) * m; } this.stick = [X / Math.max(m, l), Y / Math.max(m, l)]; this.knob = d; } else { this.look[0] += dx; this.look[1] += dy; } });
    const up = (e) => { const d = this.drags.get(e.pointerId); this.pointer.down = false; if (!d) return; this.drags.delete(e.pointerId); if (d.stick) { this.stick = [0, 0]; this.knob = null; } if (d.far < 9 && performance.now() - d.t < 350) this.tap?.(e.clientX, e.clientY, e.pointerType); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }
  see(e) { this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.pointer.seen = true; }
  is(a) { for (const k of this.held) if (KEYS[k] === a) return true; return this.pad.has(a); }
  /** Reads the pad; called once a frame. */
  poll() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected); if (!p) return; const was = this.pad, now = new Set(); p.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) now.add(PAD[i]); }); const dead = (v) => (Math.abs(v) < 0.18 ? 0 : v); this.padAxis = [dead(p.axes[0] ?? 0), dead(p.axes[1] ?? 0)];
    const f = this.flick ?? ''; let g = ''; if (Math.abs(this.padAxis[0]) > 0.6) g = this.padAxis[0] > 0 ? 'right' : 'left'; else if (Math.abs(this.padAxis[1]) > 0.6) g = this.padAxis[1] > 0 ? 'down' : 'up'; if (g && g !== f) { this.mode = 'pad'; this.press(g); } this.flick = g; for (const a of now) if (!was.has(a)) { this.mode = 'pad'; this.press(a); } this.pad = now; this.look[0] -= -dead(p.axes[2] ?? 0) * 11; this.look[1] += dead(p.axes[3] ?? 0) * 8;
  }
  /** Which way to go, [right, forward], no longer than 1. */
  get way() { let x = this.stick[0] + this.padAxis[0], y = -this.stick[1] - this.padAxis[1]; if (this.is('left')) x -= 1; if (this.is('right')) x += 1; if (this.is('up')) y += 1; if (this.is('down')) y -= 1; const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; }
  /** How far the head has been turned since last asked. */
  turn() { const l = this.look; this.look = [0, 0]; return l; }
  name(a) { return { keys: { ok: 'E', back: 'Esc', menu: 'Tab', map: 'M', run: 'Shift' }, pad: { ok: 'A', back: 'B', menu: 'Y', map: 'View', run: 'X' }, touch: { ok: 'Tap', back: 'Back', menu: 'Menu', map: 'Map', run: '' } }[this.mode][a] ?? a; }
}
