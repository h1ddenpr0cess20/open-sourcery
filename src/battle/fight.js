/** Runs a fight from the first look to the last: whose turn, what they choose, the drawing of it, and what was won. */
import { speaker } from '../audio/key.js';
import { Battle, MERGE, SAY } from './engine.js';
import { SIGILS } from './sigils.js';
import { findSpot } from './stage.js';
import { FOES } from '../data/foes.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { gain, give } from '../core/state.js';
import { drawSigil } from '../ui/sigil.js';
import { h, bar } from '../ui/ui.js';
import { nextLevel } from '../data/heroes.js';
Battle.lookup = (id) => FOES[id];

/** `ids`: which foes, at `level`. Resolves to 'won', 'lost' or 'fled'; the party's health is written back unless they lost. */
export async function fight(game, ids, { level, boss = false, song = 'battle', near = null } = {}) {
  const { state, stage, hud, ui, field } = game, [x, , z] = field.p, foes = ids.map((id) => { const d = FOES[id]; if (!d) throw new Error(`no foe is called ${id}`); return { ...d, level: Math.max(1, level + (d.boss || ids.length < 2 ? 0 : 0)) }; });
  for (const id of ids) game.learnFoe(id, {});
  const heroes = state.party.map((id) => { const r = state.heroes[id]; return { ...r, hp: Math.max(1, r.hp) }; }), battle = new Battle({ heroes, foes, seed: (Math.random() * 1e9) | 0, bag: state.bag, tokens: state.tokens, merge: state.merge, boss });
  game.audio.expect(foes.filter((f) => f.boss).flatMap((f) => [...f.moves ?? [], ...f.phases ?? []].flatMap((x) => x.say ?? []).concat(SAY[f.trait] ?? []).map((t) => [speaker(f.id), t])));
  game.audio.play(song); game.sound('ambush'); await game.turnPage(async () => { const s = findSpot(game.world, ...(near ?? [x, z]), 7, field.yaw, game.look().sun); stage.open(battle, s, field.bodies); hud.open(battle, stage); game.scene = 'fight'; battle.flush(); });
  let result = null; const auto = game.auto ?? game.bot; // (Tests play it by themselves.)
  if (!state.flags.taught) { state.flags.taught = 1; ui.toast('Weakness, and two colors mixed, soak a foe through.'); }
  while (!battle.over) {
    const { unit: u, ready, events } = battle.next(); hud.quiet = false; await stage.tell(events); if (battle.over || !ready || !u) continue;
    if (u.side === 'foe') { await stage.fx.wait(0.12); await stage.tell(battle.foeAct(u)); continue; }
    const c = auto ? auto(battle, u) : await hud.command(u); if (c.flee) { await stage.tell(battle.flee(u)); continue; } if (c.item) { await stage.tell(battle.act(u, c)); continue; }
    let power = c.power ?? 1; const s = c.skill; if (s.sigil && SIGILS[s.sigil] || s.id === MERGE.id) { const big = s.summon || s.level >= 24 || s.id === MERGE.id ? 3 : s.to === 'one' ? 1 : 2; stage.bare(u, s.pig ?? 'gam', big).cam('caster', stage.of(u)); stage.of(u).play('cast', 9, { t: 0 }); game.sound('cast'); hud.quiet = true; await stage.fx.wait(0.18); if (!auto) power = await drawSigil(game, s.sigil ?? 'star', s.pig ?? 'gam', { big }); hud.quiet = false; stage.of(u).act = null; }
    const e = battle.act(u, { ...c, power }); if (battle.party.some((p) => p === u) && s.pig) for (const x2 of e) if (x2.t === 'hit' && (x2.weak || x2.resist) && x2.u.side === 'foe') game.learnFoe(x2.u.id, { weak: s.pig }); if (s.kind === 'phys') for (const x2 of e) if (x2.t === 'hit' && (x2.weak || x2.resist) && x2.u.side === 'foe' && !x2.pig) game.learnFoe(x2.u.id, { weak: 'phys' });
    await stage.tell(e);
  }
  result = battle.over; const keep = () => { for (const p of battle.party) { const r = state.heroes[p.id]; r.hp = Math.max(result === 'lost' ? r.hp : 1, p.hp); r.mp = p.mp; } state.tokens = Math.max(0, Math.round(battle.tokens)); state.merge = battle.merge; };
  if (result === 'won') {
    keep(); state.won++; for (const f of battle.foes) game.learnFoe(f.id, { beaten: true }); const s = battle.spoils, was = Object.fromEntries(state.party.map((id) => [id, { ...state.heroes[id] }])), rose = gain(state, s.exp); state.tokens += s.tokens; for (const [id, n] of Object.entries(s.drops)) give(state, id, n); await stage.fx.wait(boss ? 1.6 : 0.5); stage.victory(); hud.el.classList.add('over'); game.audio.play('victory'); if (rose.length) game.sound('level'); await stage.fx.wait(0.7); await spoils(game, s, was, rose);
  } else if (result === 'fled') { keep(); ui.toast('Away, and in one piece.'); }
  else { game.audio.play('sorrow'); await stage.fx.wait(1.6); hud.big('The page is spoiled'); await stage.fx.wait(1.6); }
  await game.turnPage(async () => { hud.close(); stage.close(); game.scene = 'field'; field.settle(); }); if (result !== 'lost') game.audio.play(game.song()); return result;
}
/** The page of what was won. */
function spoils(game, s, was, rose) {
  const { ui, state } = game; if (game.auto) return Promise.resolve();
  return new Promise((done) => {
    const drops = Object.entries(s.drops).map(([id, n]) => `${ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`), rows = state.party.map((id) => { const r = state.heroes[id], up = rose.find((x) => x.id === id), b = bar('xp', up ? 0 : was[id].exp / nextLevel(was[id].level)); setTimeout(() => b.style.setProperty('--v', r.exp / nextLevel(r.level)), 350); return h('div.who', null, game.faces.of(id), h('div', null, h('div', { style: { display: 'flex', justifyContent: 'space-between' } }, h('b', null, r.name), h('span', null, up ? h('b.gold', null, `Level ${r.level}!`) : `Lv ${r.level}`)), b, up?.learned.length ? h('div.blue', { style: { color: 'var(--blue)' } }, `Learned ${up.learned.map((k) => SKILLS[k].name).join(' and ')}`) : null)); });
    const el = ui.add(h('div.won.spoils.sheet', { onclick: () => end() }, h('h2', null, 'Well painted'), h('div', { style: { textAlign: 'center', marginBottom: '.5rem', fontSize: '1.15rem' } }, `${s.exp} experience   ·   ${s.tokens.toLocaleString('en-US')} Tokens`, drops.length ? h('div.green', null, `Found: ${drops.join(', ')}`) : null), h('div.cards', null, rows))); let over = false; const t0 = performance.now(), end = () => { if (over || performance.now() - t0 < 350) return; over = true; game.sound('page'); ui.drop(l); done(); }, l = ui.push({ el, key: (a) => { if (a === 'ok' || a === 'back') end(); } });
  });
}
