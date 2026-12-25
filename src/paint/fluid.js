/**
 * Wet paint on the page: what a spell throws at the picture lands here, runs, swirls, bleeds and dries. A small fluid (stable fluids:
 * velocity, curl, pressure) carries pigment held as what it takes from the light, cyan, magenta and yellow, so that yellow thrown
 * on blue goes green, as paint does. The fourth channel is white, laid over (gouache), or lifted back to the paper.
 */
import { FLUID, SCREEN_VERTEX } from './shaders.js';
import { lin } from './math.js';

const PAPER = [0.930, 0.879, 0.783];
/** What color `c` takes from the light, as paint: how much of red, green and blue. */
export const takes = (c) => lin(c).map((v, i) => Math.min(2.4, -Math.log(Math.min(1, Math.max(0.03, v / PAPER[i])))));

export function createFluid(ctx, common) {
  const { gl, program, texture, target, screen, floats } = ctx;
  if (!floats) return { on: false, follow() {}, step() {}, splat() {}, push() {}, clear() {}, resize() {}, tex: null, busy: false };
  const P = Object.fromEntries(Object.entries(FLUID).map(([k, f]) => [k, program(`fluid ${k}`, SCREEN_VERTEX.replace('uFar', '0.0'), f)]));
  const pair = (w, h, format) => { const make = () => { const t = texture(w, h, format); return { t, f: target([t]) }; }; let a = make(), b = make(); return { get read() { return a.t; }, get write() { return b.f; }, swap() { [a, b] = [b, a]; }, clear() { for (const q of [a, b]) { q.f.bind(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }, free() { for (const q of [a, b]) { q.t.free(); q.f.free(); } } }; };
  let velocity, pressure, paint, curl, gather, aspect = 16 / 9, busy = 0;
  function resize(ratio, fine = 1) {
    if (velocity && Math.abs(ratio - aspect) < 0.01) return;
    aspect = ratio;
    for (const q of [velocity, pressure, paint]) q?.free();
    const h = 112, w = Math.round(h * ratio), H = Math.round(400 * fine), W = Math.round(H * ratio);
    velocity = pair(w, h, 'rg16f'); pressure = pair(w, h, 'r16f'); paint = pair(W, H, 'rgba16f');
    const c = texture(w, h, 'r16f'), g = texture(w, h, 'r16f');
    curl = { t: c, f: target([c]) }; gather = { t: g, f: target([g]) };
    velocity.clear(); pressure.clear(); paint.clear();
  }
  const run = (p, to, values, size) => { to.bind(); p.use().set({ ...common(), uTexel: [1 / size.w, 1 / size.h], uAspect: aspect, ...values }); screen(); };
  const T = (t, unit) => ({ tex: t.tex, unit });
  const api = {
    on: true, pinned: false,
    get tex() { return paint?.read; },
    get busy() { return busy > 0; },
    resize,
    /** Throws `amount` of `color` at (x, y) of the page (0 to 1, up), `size` of its height across. `white` lays that much white over, or with `lift` takes paint off. */
    splat(x, y, size, color, amount = 1, white = 0) {
      if (!paint) return;
      const q = takes(color);
      gl.disable(gl.BLEND);
      run(P.splat, paint.write, { uFrom: T(paint.read, 0), uAt: [x, y, size, Math.random()], uWhat: [q[0] * amount, q[1] * amount, q[2] * amount, white] }, paint.read);
      paint.swap();
      busy = 14;
    },
    /** Pushes the paint about at (x, y) by (vx, vy). */
    push(x, y, size, vx, vy) {
      if (!velocity) return;
      gl.disable(gl.BLEND);
      run(P.push, velocity.write, { uFrom: T(velocity.read, 0), uAt: [x, y, size, 1.6], uWhat: [vx, vy, 0, 0] }, velocity.read);
      velocity.swap();
      busy = Math.max(busy, 6);
    },
    /** The view has moved: what was at `from` of the page is at `to`, `scale` times as big. The paint goes with it, not with the glass. */
    follow(from, to, scale) {
      if (!velocity || busy <= 0 || api.pinned || (Math.abs(scale - 1) < 1e-4 && Math.hypot(to.x - from.x, to.y - from.y) < 1e-5)) return;
      if (scale < 0.3 || scale > 3.3 || Math.abs(to.x - 0.5) > 1.2 || Math.abs(to.y - 0.5) > 1.2) { api.clear(); return; }
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      for (const q of [velocity, paint]) { run(P.follow, q.write, { uFrom: T(q.read, 0), uMoved: [from.x, from.y, to.x, to.y], uScale: scale }, q.read); q.swap(); }
    },
    /** Moves the paint on by `dt`. `fade` is how much of it is left after a second. */
    step(dt, { fade = 0.62, drip = 0.02 } = {}) {
      if (!velocity || busy <= 0) return;
      busy -= dt;
      dt = Math.min(dt, 0.033);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      const V = velocity.read;
      run(P.curl, curl.f, { uVelocity: T(velocity.read, 0) }, V);
      run(P.swirl, velocity.write, { uVelocity: T(velocity.read, 0), uCurl: T(curl.t, 1), uStep: dt, uAmount: 14 }, V); velocity.swap();
      run(P.gather, gather.f, { uVelocity: T(velocity.read, 0) }, V);
      for (let i = 0; i < 12; i++) { run(P.press, pressure.write, { uFrom: T(pressure.read, 0), uGather: T(gather.t, 1) }, V); pressure.swap(); }
      run(P.settle, velocity.write, { uPressure: T(pressure.read, 0), uVelocity: T(velocity.read, 1) }, V); velocity.swap();
      const calm = 0.16 ** dt;
      run(P.carry, velocity.write, { uFrom: T(velocity.read, 0), uVelocity: T(velocity.read, 1), uStep: dt, uKeep: [calm, calm, 0, 1] }, V); velocity.swap();
      const keep = fade ** dt;
      run(P.carry, paint.write, { uFrom: T(paint.read, 0), uVelocity: T(velocity.read, 1), uStep: dt, uKeep: [keep, (fade * 0.8) ** dt, 1, 1] }, paint.read); paint.swap();
      if (busy <= 0) { velocity.clear(); paint.clear(); pressure.clear(); }
    },
    clear() { if (paint) { paint.clear(); velocity.clear(); pressure.clear(); busy = 0; } },
  };
  return api;
}
