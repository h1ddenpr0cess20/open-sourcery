/** Is there room for a fight wherever one can start? Tries hundreds, and says when somebody would stand in a tree, a wall or somebody else, or the camera would. node scripts/spots.mjs */
import { Battle } from '../src/battle/engine.js';
import { Stage, findSpot } from '../src/battle/stage.js';
import { FOES, LEVELS, PACKS } from '../src/data/foes.js';
import { room, spot } from '../src/field/places.js';
import { ERRANDS } from '../src/story/errands.js';
import { ONE } from '../src/story/one.js';
import { parse } from '../src/story/script.js';
import { THREE } from '../src/story/three.js';
import { TWO } from '../src/story/two.js';
import { REGIONS } from '../src/world/land.js';
import { World } from '../src/world/world.js';
import { hero } from '../test/play.js';
import { plain } from './clip.mjs';

export async function spots(each = 24, world = null) {
  world ??= await World.make({ setLand() {}, repaint() {} }, {}); const quiet = new Proxy(() => quiet, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : quiet) }), renderer = new Proxy(plain, { get: (t, k) => t[k] ?? quiet }), out = []; let n = 0, seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stage = new Stage({ renderer, world, hud: quiet }), look = (name, x, z, ids, level, i) => {
    const battle = new Battle({ heroes: ['bristle', 'nix', 'patch', 'kernel'].map((h) => hero(h, level, 3)), foes: ids.map((id) => ({ ...FOES[id], level })), seed: i }), at = findSpot(world, x, z, 7, rand() * 6); n++;
    stage.open(battle, at, {}); const all = [...stage.players.values()], bad = []; for (const p of all) if (world.solid(p.b.p[0], p.b.p[2], p.wide * 0.4)) bad.push(`${p.u.id} in something`);
    for (let j = 0; j < all.length; j++) for (let k = j + 1; k < all.length; k++) { const p = all[j], q = all[k], l = Math.hypot(p.b.p[0] - q.b.p[0], p.b.p[2] - q.b.p[2]); if (l < (p.wide + q.wide) * 0.45) bad.push(`${p.u.id} in ${q.u.id}`); }
    for (const c of ['wide', 'foes', 'party']) { stage.cam(c, null, true); const { eye } = stage.camera(0.1); if (world.blocked(eye[0], eye[1], eye[2], 0.1)) bad.push(`${c} from inside something`); }
    const hs = all.map((p) => world.ground(p.b.p[0], p.b.p[2])), tilt = Math.max(...hs) - Math.min(...hs); if (tilt > 3) bad.push(`${tilt.toFixed(1)} m from the highest to the lowest`); if (bad.length) out.push(`${name} (${Math.round(at.x)}, ${Math.round(at.z)}): ${bad.join('; ')}`); stage.close();
  };
  for (const R of REGIONS) for (let i = 0; i < each; i++) { const a = rand() * 6.283, d = 60 + rand() * Math.max(20, R.r - 70), [x, z] = [R.at[0] + Math.sin(a) * d, R.at[1] + Math.cos(a) * d], pool = PACKS[R.id]; if (world.ground(x, z) < 0.8 || !world.clear(x, z, 1.4) || !pool?.length) continue; look(R.id, ...room(world, x, z, 0.5), Array.from({ length: 1 + Math.floor(rand() * 4) }, () => pool[Math.floor(rand() * pool.length)]), LEVELS[R.id], i); }
  // (And the story's own.)
  for (const b of [...ONE, ...TWO, ...THREE].flatMap((c) => c.beats).concat(ERRANDS.flatMap((e) => e.beats))) for (const l of parse(b.text)) if (l.t === 'do' && l.name === 'fight') look(b.id, ...spot(b.at), l.words[0].split(','), +l.words[1] || 20, 1);
  return { n, out };
}
if (process.argv[1]?.endsWith('spots.mjs')) { const { n, out } = await spots(+(process.argv[2] ?? 30)); console.log(`${n} fights, ${out.length} without room`); for (const o of out) console.log('  ', o); }
