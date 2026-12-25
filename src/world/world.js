/** The Commons, standing: draws what is near, stops people walking through walls, and lets the color back in. */
import { clamp, hash, lerp, place, smooth } from '../paint/math.js';
import { INSTANCE } from '../paint/gl.js';
import { Form } from '../paint/form.js';
import { GRID, COLORS, PAINT_SIZE, REGIONS, WORLD, deckAt, groundColors, heightAt, makeLand, paintMap, regionAt } from './land.js';
import { makeLayout } from './layout.js';
import { BUILDINGS } from './buildings.js';
import { PROPS, propForm } from './props.js';
import { roomOf } from './room.js';
import { leanTo, upFrom } from '../figures/feet.js';

const CELL = 32, CELLS = WORLD / CELL, cellOf = (v) => clamp(Math.floor((v + WORLD / 2) / CELL), 0, CELLS - 1);

/** Where the leaves of each tree are: how far out, from how high, to how high. */
const CROWN = { oak: [2.6, 2.9, 6.3], birch: [1.5, 3.0, 6.7], poplar: [0.95, 1.9, 8.7], cypress: [0.7, 0.8, 8.2], cherry: [2.7, 2.7, 5.7], willow: [2.9, 0.7, 5.8], pine: [1.9, 0.8, 8.4], snowpine: [1.9, 0.8, 7.4], goldtree: [1.8, 3.0, 6.1], olive: [2.1, 1.7, 3.9], forktree: [3.4, 4.6, 9.4], sourcetree: [6.6, 7.4, 14], greatfork: [9, 11.5, 18.5] };
/** How high the low things come, which one can look over. */
const HIGH = { planter: 1.1, bench: 1.2, barrels: 1.2, crate: 1.3, chest: 1.0, lectern: 1.6, log: 0.9, stump: 0.8, rock: 1.3, well: 2.7, stall: 2.8, drywell: 0.9, lamp: 3.2, signpost: 2.7, scarecrow: 2.2, bridge: 0.2, cone: 0.9, eye: 2.4, statue: 3, mirror: 3 };

/** No grass where something stands, to come up through it. */
function mown(colors, things) {
  const n = COLORS, size = WORLD / n; for (const t of things) { const d = PROPS[t.kind] ?? BUILDINGS[t.kind], own = roomOf(t.kind, t.v), S = typeof t.s === 'number' ? t.s : 1; if (d.small || (!own && !d.walls && !(d.solid > 0.5))) continue;
    const c = Math.cos(t.yaw), s = Math.sin(t.yaw), spots = []; for (const [x, z, w, h] of [...(own?.walls ?? (own ? [] : d.walls) ?? []), ...(own?.treads ?? [])]) for (let a = -w / 2; a <= w / 2 + 0.01; a += Math.max(0.5, w / Math.ceil(w / 1.4))) for (let b = -h / 2; b <= h / 2 + 0.01; b += Math.max(0.5, h / Math.ceil(h / 1.4))) spots.push([x + a, z + b]); for (const [x, z, r] of own?.rounds ?? (own || d.walls ? [] : [[0, 0, d.solid]])) for (let a = -r; a <= r; a += 1) for (let b = -r; b <= r; b += 1) if (a * a + b * b <= r * r) spots.push([x + a, z + b]);
    for (const [x, z] of spots) { const X = t.x + (x * c + z * s) * S, Z = t.z + (-x * s + z * c) * S, i = Math.floor((X + WORLD / 2) / size), j = Math.floor((Z + WORLD / 2) / size); if (i >= 0 && j >= 0 && i < n && j < n) colors[(j * n + i) * 4 + 3] = 0; }
  } return colors;
}

export class World {
  /** `tell(share)` is called as the land is made, and may return a promise to let the page breathe. */
  static async make(renderer, freed, tell = async () => {}) {
    const w = new World(); w.r = renderer;
    await tell(0.05); w.land = makeLand(); await tell(0.4);
    w.freed = { ...freed }; w.shown = { ...freed }; w.paint = paintMap(w.shown);
    const layout = makeLayout(w.land); // (Which levels the ground where houses stand, so it comes first.)
    renderer.setLand({ world: WORLD, grid: GRID, heights: w.land.heights, ground: (w.colors = mown(groundColors(w.land), layout.things)), groundSize: COLORS, paint: w.paint, paintSize: PAINT_SIZE });
    w.places = layout.places; w.decks = layout.things.filter((t) => t.kind === 'pier').map((t) => ({ at: [t.x + Math.sin(t.yaw) * 8.6, t.z + Math.cos(t.yaw) * 8.6], yaw: t.yaw, long: 18, ends: [t.y + 1.26, t.y + 1.26], arch: 0, wide: 1.6 })); await tell(0.85);
    w.cells = Array.from({ length: CELLS * CELLS }, () => ({ things: [], walls: [] })); w.kinds = new Map();
    for (const t of layout.things) w.add(t);
    return w;
  }
  add(t) {
    if (t.kind === 'chest') t.up ??= upFrom((x, z) => this.ground(x, z), t.x, t.z, 0.5);
    const cell = this.cells[cellOf(t.z) * CELLS + cellOf(t.x)]; t.m = new Float32Array(INSTANCE);
    place(t.m, 0, [t.x, t.y, t.z], { yaw: t.yaw, pitch: -(t.tilt ?? 0), scale: t.s, seed: t.seed, row: t.kind === 'mirror' ? -2 : -1 }); t.def = PROPS[t.kind] ?? BUILDINGS[t.kind]; cell.things.push(t);
    if (t.up) { const L = leanTo(t.up), o = t.m.slice(0, 12); for (let g = 0; g < 3; g++) for (let r = 0; r < 3; r++) t.m[r * 4 + g] = L[r * 3] * o[g] + L[r * 3 + 1] * o[4 + g] + L[r * 3 + 2] * o[8 + g]; }
    const d = t.def, s = typeof t.s === 'number' ? t.s : 1; if (!d) throw new Error(`nothing is called ${t.kind}`);
    const c = Math.cos(t.yaw), n = Math.sin(t.yaw), at = (x, z) => [t.x + (x * c + z * n) * s, t.z + (-x * n + z * c) * s], own = roomOf(t.kind, t.v);
    const into = (list, W) => { for (let j = cellOf(W.z - W.r); j <= cellOf(W.z + W.r); j++) for (let i = cellOf(W.x - W.r); i <= cellOf(W.x + W.r); i++) (this.cells[j * CELLS + i][list] ??= []).push(W); };
    const wall = ([x, z, w, h]) => { const [X, Z] = at(x, z); into('walls', { of: t, x: X, z: Z, yaw: t.yaw, w: (w * s) / 2, h: (h * s) / 2, r: (Math.hypot(w, h) * s) / 2 }); }, round = ([x, z, r]) => { const [X, Z] = at(x, z); into('walls', { of: t, x: X, z: Z, r: r * s, round: true }); };
    (t.walls ?? own?.walls ?? (own ? null : d.walls) ?? []).forEach(wall); own?.rounds?.forEach(round); if (!own && !d.walls && !t.walls && d.solid) round([0, 0, d.solid]);
    for (const [x, z, w, h, y] of own?.treads ?? []) { const [X, Z] = at(x, z); into('treads', { x: X, z: Z, yaw: t.yaw, w: (w * s) / 2, h: (h * s) / 2, r: (Math.hypot(w, h) * s) / 2, y: t.y + y * s }); }
    return t;
  }
  ground(x, z) { return heightAt(this.land.heights, x, z); }
  /** The height one stands at: the ground, or a bridge over it, or a step. */
  floor(x, z) {
    let y = Math.max(this.ground(x, z), deckAt(this.land.bridges, x, z) ?? -99, deckAt(this.decks, x, z) ?? -99); const T = this.cells[cellOf(z) * CELLS + cellOf(x)].treads;
    if (T) for (const t of T) if (t.y > y) { const dx = x - t.x, dz = z - t.z, c = Math.cos(t.yaw), n = Math.sin(t.yaw); if (Math.abs(dx * c - dz * n) < t.w && Math.abs(dx * n + dz * c) < t.h) y = t.y; } return y;
  }
  region(x, z) { return regionAt(x, z); }
  paintAt(x, z) { const i = clamp(Math.floor((x / WORLD + 0.5) * PAINT_SIZE), 0, PAINT_SIZE - 1), j = clamp(Math.floor((z / WORLD + 0.5) * PAINT_SIZE), 0, PAINT_SIZE - 1); return this.paint[j * PAINT_SIZE + i] / 255; }
  /** Moves someone `r` wide from `p` to (x, z), round what is in the way; gives where they end up. */
  walk(p, x, z, r = 0.35, swim = false) {
    for (let pass = 0; pass < 2; pass++) for (const w of this.cells[cellOf(z) * CELLS + cellOf(x)].walls) {
      if (w.of.gone > 0.5) continue; const dx = x - w.x, dz = z - w.z;
      if (w.round) { const d = Math.hypot(dx, dz), R = w.r + r; if (d < R && d > 1e-4) { x = w.x + (dx / d) * R; z = w.z + (dz / d) * R; } } else {
        const c = Math.cos(w.yaw), n = Math.sin(w.yaw), a = dx * c - dz * n, b = dx * n + dz * c, W = w.w + r, H = w.h + r;
        if (Math.abs(a) < W && Math.abs(b) < H) { let A = a, B = b; if (W - Math.abs(a) < H - Math.abs(b)) A = Math.sign(a || 1) * W; else B = Math.sign(b || 1) * H; x = w.x + A * c + B * n; z = w.z - A * n + B * c; }
      }
    }
    const lim = WORLD / 2 - 8; x = clamp(x, -lim, lim); z = clamp(z, -lim, lim);
    if (!swim) { const y = this.floor(x, z), was = this.floor(p[0], p[2]); if (y < -0.55 && y <= was) { if (this.floor(x, p[2]) >= -0.55) z = p[2]; else if (this.floor(p[0], z) >= -0.55) x = p[0]; else { x = p[0]; z = p[2]; } } }
    return [x, z];
  }
  /** Whether nothing stands within `r` of (x, z). */
  clear(x, z, r) { for (let j = cellOf(z - r); j <= cellOf(z + r); j++) for (let i = cellOf(x - r); i <= cellOf(x + r); i++) for (const w of this.cells[j * CELLS + i].walls) if (!(w.of.gone > 0.5) && Math.hypot(w.x - x, w.z - z) < w.r + r) return false; return true; }

  /** Whether (x, z) is inside something solid, or within `r` of it: exact, where `clear` goes by circles. */
  solid(x, z, r = 0.3) { for (const w of this.cells[cellOf(z) * CELLS + cellOf(x)]?.walls ?? []) { if (w.of.gone > 0.5) continue; const dx = x - w.x, dz = z - w.z; if (w.round) { if (Math.hypot(dx, dz) < w.r + r) return true; } else { const c = Math.cos(w.yaw), n = Math.sin(w.yaw); if (Math.abs(dx * c - dz * n) < w.w + r && Math.abs(dx * n + dz * c) < w.h + r) return true; } } return false; }

  /** Whether a camera at (x, y, z) would be in something, or within `r` of it: a wall or the eaves over it, or the ground. */
  blocked(x, y, z, r = 0.35) {
    if (this.ground(x, z) > y - 0.28) return true; for (const w of this.cells[cellOf(z) * CELLS + cellOf(x)]?.walls ?? []) {
      if (w.of.gone > 0.5 || y > w.of.y + (HIGH[w.of.kind] ?? 40) * (typeof w.of.s === 'number' ? w.of.s : 1)) continue; const dx = x - w.x, dz = z - w.z, R = r + (w.of.def.blocks ? 0.55 : 0);
      if (w.round) { if (Math.hypot(dx, dz) < w.r + R) return true; } else { const c = Math.cos(w.yaw), n = Math.sin(w.yaw); if (Math.abs(dx * c - dz * n) < w.w + R && Math.abs(dx * n + dz * c) < w.h + R) return true; }
    } return false;
  }

  // ———————————————————————————————————————————————— color coming back
  /** Sets how free region `id` is; the paint follows over some seconds. */
  free(id, v = 1, now = false) { this.freed[id] = v; if (now) { this.shown[id] = v; paintMap(this.shown, this.paint); this.r.repaint(this.paint); } }
  get drying() { return REGIONS.some((r) => Math.abs((this.shown[r.id] ?? 1) - (this.freed[r.id] ?? 1)) > 0.004); }

  mesh(kind, v, lod) {
    const key = `${kind}/${v}/${lod}`; let m = this.kinds.get(key);
    if (!m) { const P = PROPS[kind]; let f; if (P) f = propForm(kind, v, lod); else { f = new Form(11); BUILDINGS[kind].make(f); } m = { mesh: this.r.mesh(f.done()), data: new Float32Array(INSTANCE * 16), n: 0, batch: null, shadow: P ? !P.small : BUILDINGS[kind].shadow !== false, outline: false }; m.batch = m.mesh.batch(16); this.kinds.set(key, m); }
    return m;
  }
  /** Chooses what is drawn from `eye` looking along (fx, fz). `far` scales how far one sees. */
  update(dt, eye, fx, fz, far = 1) {
    if (this.drying) { this.wait = (this.wait ?? 0) - dt; if (this.wait <= 0) { for (const r of REGIONS) { const a = this.shown[r.id] ?? 1, b = this.freed[r.id] ?? 1; this.shown[r.id] = Math.abs(b - a) < 0.01 ? b : a + Math.sign(b - a) * Math.min(Math.abs(b - a), 0.016); } paintMap(this.shown, this.paint); this.r.repaint(this.paint); this.wait = 0.08; } }
    const L = this.last; if (L && Math.hypot(L.x - eye[0], L.z - eye[2]) < 4 && L.fx * fx + L.fz * fz > 0.985 && L.far === far && !this.stale) return;
    this.last = { x: eye[0], z: eye[2], fx, fz, far }; this.stale = false; this.turn = (this.turn ?? 0) + 1;
    for (const m of this.kinds.values()) m.n = 0;
    const R = 420 * far, i0 = cellOf(eye[0] - R), i1 = cellOf(eye[0] + R), j0 = cellOf(eye[2] - R), j1 = cellOf(eye[2] + R);
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const cx = (i + 0.5) * CELL - WORLD / 2 - eye[0], cz = (j + 0.5) * CELL - WORLD / 2 - eye[2], d = Math.hypot(cx, cz), inside = i >= i0 && i <= i1 && j >= j0 && j <= j1;
      if (d > 70 && (cx * fx + cz * fz) / d < 0.42) continue;
      for (const t of this.cells[j * CELLS + i].things) {
        const range = t.def.range ?? (t.def.small ? 74 : 300); if (!inside && range < 500) continue;
        const q = Math.hypot(t.x - eye[0], t.z - eye[2]); if (q > range * far) continue;
        // (Farther off, fewer of them, each standing for its neighbors.)
        if (!t.def.small && !t.def.range && q > 170 * far && hash(t.x * 3, t.z * 3) > 0.62) continue;
        const m = this.mesh(t.kind, t.v, PROPS[t.kind] && !t.def.lodless && q > (t.def.small ? 26 : 52) * far ? 1 : 0);
        if ((m.n + 1) * INSTANCE > m.data.length) { const b = new Float32Array(m.data.length * 2); b.set(m.data); m.data = b; }
        const o = m.n++ * INSTANCE; m.data.set(t.m, o);
        // Small things sink out of sight at the edge of sight.
        if (t.def.small) { const k = 1 - smooth((q / (range * far) - 0.72) / 0.28); m.data[o + 5] *= Math.max(0.05, k); m.data[o + 1] *= k; m.data[o + 9] *= k; }
        if (t.gone) m.data[o + 18] = t.gone; else if (t.thin) m.data[o + 18] = 1 + t.thin; t.on = m; t.at = o; t.turn = this.turn;
      }
    }
    this.statics = []; for (const m of this.kinds.values()) if (m.n) { m.batch.set(m.data, m.n); this.statics.push(m); }
  }
  /** Lets the leaves thin out between `eye` and `at`, so that one can see who is under them. Goes by what `update` last chose. */
  thin(dt, eye, at) {
    const now = new Set(), lx = at[0] - eye[0], lz = at[2] - eye[2], L = lx * lx + lz * lz || 1e-6, k = 1 - Math.exp(-dt * 7), i0 = cellOf(Math.min(eye[0], at[0]) - 4), i1 = cellOf(Math.max(eye[0], at[0]) + 4), j0 = cellOf(Math.min(eye[2], at[2]) - 4), j1 = cellOf(Math.max(eye[2], at[2]) + 4), dirty = new Set();
    for (let j = j0; j <= Math.min(j1, j0 + 2); j++) for (let i = i0; i <= Math.min(i1, i0 + 2); i++) for (const t of this.cells[j * CELLS + i].things) {
      const C = CROWN[t.kind]; if (!C) continue; const [R, lo, hi] = C, q = clamp(((t.x - eye[0]) * lx + (t.z - eye[2]) * lz) / L, 0, 0.9), d = Math.hypot(eye[0] + lx * q - t.x, eye[2] + lz * q - t.z), y = eye[1] + (at[1] - eye[1]) * q; if (d < R * t.s && y > t.y + lo * t.s - 0.3 && y < t.y + hi * t.s + 0.4) now.add(t);
    }
    for (const t of now) (this.thinned ??= new Set()).add(t);
    for (const t of this.thinned ?? []) { const to = now.has(t) ? 0.82 : 0, was = t.thin ?? 0; t.thin = Math.abs(to - was) < 0.01 ? to : was + (to - was) * k; if (t.thin === was && to) continue; if (!t.thin) this.thinned.delete(t); if (t.turn === this.turn && t.on) { t.on.data[t.at + 18] = t.gone || (t.thin ? 1 + t.thin : 0); dirty.add(t.on); } }
    for (const m of dirty) if (m.n) m.batch.set(m.data, m.n);
  }
}
export { lerp };
