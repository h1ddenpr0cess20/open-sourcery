/**
 * The page: puts a plan's views on a 2D canvas, by whichever trick it asks for. `draw(g, view)` draws one view on `g`, with nothing behind it
 * (from a WebGL canvas, that is g.drawImage of it: make its context with alpha, and draw and copy in the same task).
 */
export function createPage(canvas, { paper = '#000', copies = 6 } = {}) {
  const g = canvas.getContext('2d'), sheet = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; };
  const cel = sheet(), prints = sheet(), trail = Array.from({ length: copies }, sheet);
  let W = 0, H = 0, was = {}, laid = -1;
  const wipe = (s) => { s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.clearRect(0, 0, W, H); };
  const place = (c, x, y, turn, k, alpha = 1, flip = 1) => { g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(turn); g.scale(k * flip, k); g.translate(-x, -y); g.drawImage(c, 0, 0); g.restore(); };
  const reset = () => { [cel, prints, ...trail].forEach(wipe); was = {}; laid = -1; };
  return {
    reset,
    /** `jolt` is { x, y (parts of the page), turn }: the whole page knocked. `under(g)` draws behind him, on the paper. */
    print(plan, draw, { jolt = {}, under } = {}) {
      if (canvas.width !== W || canvas.height !== H) { W = canvas.width; H = canvas.height; for (const s of [cel, prints, ...trail]) { s.c.width = W; s.c.height = H; } reset(); }
      if (plan.cut !== was.cut) {
        // What was moving a moment ago stays where it was.
        if (plan.effect === 'prints' && was.effect === 'prints' && plan.scene === was.scene) prints.g.drawImage(cel.c, 0, 0); else wipe(prints);
        if (plan.scene !== was.scene) { trail.forEach(wipe); laid = -1; }
        was = { cut: plan.cut, scene: plan.scene, effect: plan.effect };
      }
      const size = Math.min(W, H), { effect, side = 1 } = plan, { c } = cel;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); if (paper) { g.fillStyle = paper; g.fillRect(0, 0, W, H); }
      g.translate(W / 2 + (jolt.x ?? 0) * size, H / 2 + (jolt.y ?? 0) * size); g.rotate(jolt.turn ?? 0); g.translate(-W / 2, -H / 2);
      if (!effect) { under?.(g, W, H); for (const view of plan.views) { g.save(); draw(g, view, W, H); g.restore(); } return; }
      wipe(cel);
      for (const view of plan.views) { cel.g.save(); draw(cel.g, view, W, H); cel.g.restore(); }
      if (effect === 'prints') { g.drawImage(prints.c, 0, 0); g.drawImage(c, 0, 0); }
      if (effect === 'hall') for (let i = 8; i >= 0; i--) place(c, W * (0.5 + 0.4 * side), H * 0.36, 0, 0.72 ** i);
      if (effect === 'mirror') for (const flip of [1, -1]) { g.save(); g.beginPath(); g.rect(flip > 0 ? -W : W / 2, -H, W * 1.5, H * 3); g.clip(); place(c, W / 2, H / 2, 0, 1, 1, flip); g.restore(); }
      if (effect === 'wheel') for (let i = 0; i < 6; i++) place(c, W / 2, H / 2, plan.turn + (i / 6) * 2 * Math.PI, 1);
      // Two rows of him going round, one against the other, and one of him in the middle.
      if (effect === 'rings') { for (const [n, R, k, m] of [[14, 0.46, 0.36, 1], [8, 0.27, 0.42, -1]]) for (let i = 0; i < n; i++) { const a = plan.turn * m + (i / n) * 2 * Math.PI; g.save(); g.translate(W / 2 + Math.cos(a) * R * size, H / 2 + Math.sin(a) * R * size); g.rotate(a + Math.PI / 2); g.scale(k, k); g.drawImage(c, -W / 2, -H / 2); g.restore(); } place(c, W / 2, H / 2, 0, plan.heart ?? 0.5); }
      // Wallpaper: rows of him, going past each other.
      if (effect === 'tiles') { const n = plan.rows ?? 3, k = 1 / n, dx = size * 0.62 * k * 1.15, dy = H * k; for (let j = -1; j <= n; j++) { const m = j % 2 ? 1 : -1, off = ((plan.turn * m * dx * 2) % dx + dx) % dx; for (let x = -dx * 2 + off; x < W + dx * 2; x += dx) { g.save(); g.translate(x, (j + 0.5) * dy); g.scale(k * (j % 2 ? 1 : -1), k); g.rotate(plan.lean ?? 0); g.drawImage(c, -W / 2, -H / 2); g.restore(); } } }
      // A stair that goes round and in, for good.
      if (effect === 'stairs') { const into = plan.count % 1; for (let i = -2; i < 13; i++) { const n = i + 1 - into, a = side * (n * 0.72 + plan.turn), k = 0.78 ** n, R = 0.62 * size * k; g.save(); g.globalAlpha = Math.min(1, Math.max(0, 13 - n) / 2); g.translate(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R); g.rotate(a + side * Math.PI / 2 * 0 + Math.PI / 2); g.scale(k * 0.9, k * 0.9); g.drawImage(c, -W / 2, -H / 2); g.restore(); } }
      if (effect === 'tunnel') {
        // Each time the count goes up a picture is let go, and falls toward the eye.
        const now = Math.floor(plan.count + 1e-6), into = plan.count - now;
        if (now !== laid) { laid = now; const s = trail.pop(); wipe(s); s.g.drawImage(c, 0, 0); trail.unshift(s); }
        for (let i = trail.length - 1; i >= 0; i--) { const n = i + into; place(trail[i].c, W / 2, H / 2, side * 0.13 * n, 1.36 ** n, Math.min(1, Math.max(0, (trail.length - n) / 2))); }
        g.drawImage(c, 0, 0);
      }
    },
  };
}
