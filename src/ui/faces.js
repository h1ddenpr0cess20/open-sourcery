/** Small portraits, painted by the same brush as everything else: a figure on bare paper, looked at close, kept as a little picture. Painted at the start of a frame, before the world is. */
import { body, heroBody } from '../figures/cast.js';
import { PATCH } from '../figures/figure.js';
import { lookFor } from '../world/looks.js';
import { FOES } from '../data/foes.js';
import { PEOPLE } from '../story/people.js';
const S = 168;
export class Faces {
  constructor(game) { this.g = game; this.kept = new Map(); this.wait = []; }
  /** A canvas that shows `id` (a hero, a person or a foe; `def` if it is nobody known). Each is its own, copied from one that is painted once. */
  of(id, def = null) { const c = document.createElement('canvas'); c.width = c.height = S; let k = this.kept.get(id); if (!k) { k = { pic: null, want: [] }; this.kept.set(id, k); this.wait.push({ id, def }); } if (k.pic) c.getContext('2d').drawImage(k.pic, 0, 0); else k.want.push(c); return c; }
  forget(id) { this.kept.delete(id); }
  /** Paints one that is waited for. */
  step() {
    const w = this.wait.shift(); if (!w) return false; const { renderer: r } = this.g, { id } = w, k = this.kept.get(id); if (!k || r.room < 2) return false; let b; const P = PEOPLE[id], hero = P?.hero, def = w.def ?? P?.def ?? FOES[P?.foe ?? id]; if (!hero && !def) return false;
    b = hero ? heroBody(r, id, { garb: this.g.state?.heroes[id]?.gear?.garb }) : body(r, def); b.p = [0, 0, 0]; b.yaw = 0.42; b.play({ clip: 'idle' }); b.clock = 1; b.step(0.02); b.draw(true);
    const human = hero || def.rig === 'human', top = b.top, s = (def?.scale ?? 1), h = human ? (def?.head ?? 1) * s : 0, y = human ? 1.60 * s + 0.12 * (h - s) : top * 0.52, d = human ? 1.42 * h : Math.max(1.2, top * 1.75);
    const c = r.gl.canvas, look = { ...lookFor(10, -420, 380, 0), shadows: false }; r.draw({ camera: { eye: [d * 0.10, y + d * 0.06, d], at: [0, y, 0], fov: 0.52 }, look: { ...look, blank: 1, sun: [0.6, 0.65, 0.6] }, void: true, time: 3, dt: 0, paint: PATCH, page: { border: 0, vignette: 0 } }); b.free();
    const pic = document.createElement('canvas'); pic.width = pic.height = S; const g = pic.getContext('2d'), q = Math.min(c.width, c.height) * 0.96; g.drawImage(c, (c.width - q) / 2, (c.height - q) / 2, q, q, 0, 0, S, S); k.pic = pic; for (const t of k.want) t.getContext('2d').drawImage(pic, 0, 0); k.want = []; return true;
  }
}
