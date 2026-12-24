// Loads the world once; `film(queries, columns)` then plays spells against foes and puts moments of them on one sheet.
// query: skill=<id>|foe=<id>&move=<n> , foes=a,b,c , at=<seconds,…> , town , off , hour , who
import { createRenderer } from '../src/paint/renderer.js';
import { World } from '../src/world/world.js';
import { region } from '../src/world/land.js';
import { lookFor } from '../src/world/looks.js';
import { loadFigures, PATCH } from '../src/figures/figure.js';
import { Battle } from '../src/battle/engine.js';
import { Stage, findSpot } from '../src/battle/stage.js';
import { FOES } from '../src/data/foes.js';
import { ATTACK, GUARD, MERGE, SKILLS } from '../src/data/skills.js';
const canvas = document.getElementById('c'), r = createRenderer(canvas); loadFigures(r); const w = await World.make(r, {}); Battle.lookup = (id) => FOES[id];
const ARMS = { bristle: ['goosequill', 'homespun'], nix: ['letteropeners', 'patchedcoat'], patch: ['novice', 'ragpaper'], kernel: ['gateblade', 'captainsmail'] };
const hud = new Proxy({}, { get: (t, k) => (k === 'itemName' ? (x) => x : (...a) => { if (window.talk) console.log(String(k), a.map((x) => (x?.name ?? x)).join(' ')); }) });
let nth = 0; const tick = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); c.port2.postMessage(0); });
window.film = async (queries, columns = 4) => {
  const out = document.createElement('canvas'), g = out.getContext('2d'), shots = [];
  for (const query of queries) {
    const q = new URLSearchParams(query), W = +(q.get('w') ?? 720), H = +(q.get('h') ?? 430), dt = 1 / 30; r.resize(W, H, +(q.get('dpr') ?? 1)); const L = +(q.get('level') ?? 30);
    const heroes = (q.get('who') ?? 'bristle,nix,patch,kernel').split(',').map((id) => ({ id, name: id, level: L, hp: 9999, mp: 999, gear: { arms: q.get(id) ?? ARMS[id][0], garb: q.get(`${id}garb`) ?? ARMS[id][1] }, skills: [] })), foes = (q.get('foes') ?? 'slop,driveby').split(',').map((id) => ({ ...FOES[id], level: L + 20 }));
    const b = new Battle({ heroes, foes, seed: 4, boss: true }), [x, z] = q.has('xz') ? q.get('xz').split(',').map(Number) : region[q.get('town') ?? 'readme'].at.map((v, i) => v + +(q.get('off') ?? '40,40').split(',')[i]), spot = q.has('fixed') ? { x, z, yaw: +(q.get('yaw') ?? 0) } : findSpot(w, x, z, 7, +(q.get('yaw') ?? 0), lookFor(+(q.get('hour') ?? 10), x, z, 0).sun), stage = new Stage({ renderer: r, world: w, hud }); stage.open(b, spot); b.flush(); if (q.has('cam')) stage.cam(q.get('cam'), stage.of(b.foes[0]), true);
    const pick = q.get('skill'), S = { attack: ATTACK, guard: GUARD, mergeall: MERGE }[pick] ?? SKILLS[pick]; let u, events; const wait = +(q.get('pre') ?? 0.5); let T = 0, i = 0, done = false; const times = (q.get('at') ?? '0.6,1.0,1.4,2.0').split(',').map(Number); r.fluid.clear();
    const frame = async () => { T += dt; stage.step(dt); if (++nth % 2 === 0) r.fluid.step(dt * 2); for (let k = 0; k < 3; k++) await tick(); if (i < times.length && T - wait >= times[i]) { const cam = stage.camera(dt); w.update(dt, cam.eye, cam.at[0] - cam.eye[0], cam.at[2] - cam.eye[2]); const D = Math.hypot(cam.at[0] - cam.eye[0], cam.at[2] - cam.eye[2]); w.last = null; w.update(dt, cam.eye, (cam.at[0] - cam.eye[0]) / D, (cam.at[2] - cam.eye[2]) / D); stage.draw(); r.draw({ camera: cam, look: { ...lookFor(+(q.get('hour') ?? 10), spot.x, spot.z, 0), blank: stage.blank }, time: T, dt: 0.001, paint: PATCH, statics: w.statics, focus: stage.c, page: { border: 0.6, grade: stage.fx.grade }, ...stage.scene }); shots.push(await createImageBitmap(canvas)); i++; } else stage.camera(dt); };
    while (T < wait) await frame();
    if (pick) { u = b.party.find((p) => p.id === (S.who ?? q.get('by') ?? 'bristle')); if (S.sigil && !q.has('nobare')) stage.bare(u, S.pig ?? 'gam', S.summon || S.level >= 24 || pick === 'mergeall' ? 3 : S.to === 'one' ? 1 : 2); b.merge = 100; const target = S.to === 'one' ? b.foes[0] : S.to === 'ally' ? b.party[1] : S.to === 'fallen' ? b.party[1] : undefined; events = b.act(u, { skill: S, target, power: 1.3 }); } else if (q.has('move')) { u = b.foes[0]; u.moves = [u.moves[+q.get('move')]]; events = b.foeAct(u); }
    if (events) stage.tell(events).then(() => { done = true; }).catch((e) => { console.error('SPELL FAILED', query, e.stack); done = true; });
    while (i < times.length && T < 14) await frame(); if (q.has('long')) while (!done && T < 14) await frame(); if (window.talk) console.log(query, 'over at', T.toFixed(1), done, 'bits', stage.fx.bits.length); stage.close();
  }
  const W = shots[0].width, H = shots[0].height; out.width = W * columns; out.height = H * Math.ceil(shots.length / columns); shots.forEach((s, i) => g.drawImage(s, (i % columns) * W, Math.floor(i / columns) * H)); return out.toDataURL('image/png');
};
window.done = true;
