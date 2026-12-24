import { Game } from './core/game.js';
const wait = document.getElementById('wait'), fill = document.getElementById('fill');
const breathe = () => new Promise((ok) => { let over = false; const go = () => { if (!over) { over = true; ok(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); });
try {
  await breathe(); const game = await Game.start(document.getElementById('view'), document.getElementById('ui'), async (v) => { fill.style.transform = `scaleX(${v})`; await breathe(); });
  globalThis.game = game; game.run(); if (new URLSearchParams(location.search).has('bare')) { game.scene = 'field'; } else game.title(); wait.classList.add('gone'); setTimeout(() => wait.remove(), 900);
} catch (e) { console.error(e); document.getElementById('say').textContent = /WebGL/i.test(e.message) ? 'This picture needs WebGL 2, and this browser hasn’t got it to lend.' : `Something spilled: ${e.message}`; }
