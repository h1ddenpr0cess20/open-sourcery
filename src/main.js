import { Game } from './core/game.js';
import { save } from './core/state.js';

const wait = document.getElementById('wait'), fill = document.getElementById('fill'), hot = window.claude?.hot;
const breathe = () => new Promise((ok) => { let over = false; const go = () => { if (!over) { over = true; ok(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); });
let begun = false;
/** `kept`: what the page this one takes the place of was holding, where it is shown by something that reloads it with a new version. */
async function start(kept) {
  if (begun) return; begun = true; if (kept?.state) save(kept.state);
  try {
    await breathe(); const game = await Game.start(document.getElementById('view'), document.getElementById('ui'), async (v) => { fill.style.transform = `scaleX(${v})`; await breathe(); });
    globalThis.game = game; hot?.snapshot?.(() => { if (game.scene === 'title' || !game.state) return {}; if (game.scene === 'field' && !game.busy) game.save(true); return { state: JSON.parse(JSON.stringify(game.state)) }; });
    game.run(); game.title(); wait.classList.add('gone'); setTimeout(() => wait.remove(), 900);
  } catch (e) { console.error(e); document.getElementById('say').textContent = /WebGL/i.test(e.message) ? 'This picture needs WebGL 2, and this browser doesn’t have it to lend.' : `Something spilled: ${e.message}`; }
}
if (hot?.ready) { hot.ready(start); setTimeout(start, 2500); } else start(hot?.data);
