/** A party that plays itself, fairly well, for tests and for tuning. */
import { Battle } from '../src/battle/engine.js';
import { ATTACK, GUARD, MERGE, SKILLS, learnable } from '../src/data/skills.js';
import { FOES } from '../src/data/foes.js';
import { heroStats } from '../src/battle/engine.js';
import { ITEMS, TOWN_ORDER } from '../src/data/items.js';
import { mixOf } from '../src/data/pigments.js';
Battle.lookup = (id) => FOES[id];

export function hero(id, level, t) {
  const best = (type) => Object.values(ITEMS).filter((i) => i.type === type && i.at !== null && i.at <= t).sort((a, b) => b.t - a.t)[0]?.id ?? Object.values(ITEMS).filter((i) => i.type === type).sort((a, b) => a.t - b.t)[0].id;
  const gear = { bristle: { arms: best('staff'), garb: best('robe') }, nix: { arms: best('dagger'), garb: best('leather') }, patch: { arms: best('mace'), garb: best('robe') }, kernel: { arms: best('sword'), garb: best('mail') } }[id];
  const h = { id, name: id, level, gear, skills: learnable(id).filter((s) => s.level <= level).map((s) => s.id) }, s = heroStats(h);
  return { ...h, hp: s.hp, mp: s.mp };
}
/** One hero's choice. */
export function choose(b, u, power = 1.12) {
  const us = b.living('party'), foes = b.living('foe'), low = us.slice().sort((a, c) => a.hp / a.max.hp - c.hp / c.max.hp)[0], down = b.party.filter((p) => p.hp <= 0), know = (id) => u.skills.includes(id) && b.can(u, SKILLS[id]) && !(b.lawgiver() && b.banned === SKILLS[id].kind);
  if (b.merge >= 100) return { skill: MERGE };
  const hurt = us.filter((p) => p.hp < p.max.hp * 0.55).length;
  if (down.length) { if (know('rollback')) return { skill: SKILLS.rollback, target: down[0] }; if (b.bag.commit) return { item: 'commit', target: down[0] }; }
  if (u.id === 'patch') { if (hurt >= 2 && know('patchall')) return { skill: SKILLS.patchall }; if (low.hp < low.max.hp * 0.5 && know('hotfix')) return { skill: SKILLS.hotfix, target: low }; if (know('lts') && !us[0].status.regen && b.boss) return { skill: SKILLS.lts }; }
  if (low.hp < low.max.hp * 0.35) for (const i of ['barrel', 'bottle', 'ink']) if (b.bag[i]) return { item: i, target: low };
  if (u.mp < 8 && b.bag.tube && u.id !== 'kernel') return { item: 'tube', target: u };
  if (u.id === 'kernel' && b.boss && know('firewall') && !u.status.ward) return { skill: SKILLS.firewall };
  let best = { skill: ATTACK, target: foes.slice().sort((a, c) => a.hp - c.hp)[0] }, top = 0;
  for (const id of [...u.skills.filter(know), 'attack']) {
    const s = id === 'attack' ? ATTACK : SKILLS[id]; if (s.kind !== 'mag' && s.kind !== 'phys') continue;
    for (const f of s.to === 'one' ? foes : [foes[0]]) {
      const aim = s.to === 'one' ? [f] : foes, pig = s.pig ?? 'phys'; let v = 0;
      for (const t of aim) { let k = t.weak.includes(pig) ? 1.6 : t.resist.includes(pig) ? 0.5 : 1; if (t.absorb.includes(pig)) k = -1; if (t.trait === 'overfit' && t.memory.includes(pig)) k = 0.1; if (t.trait === 'submerge' && t.under) k = pig === 'gam' ? 2 : 0.2; if (mixOf(t.residue, s.pig)) k += 0.5; const a = s.kind === 'mag' ? u.s.mag : u.s.atk, d = s.kind === 'mag' ? t.s.res : t.s.def; v += Math.min(t.hp, ((a * a) / (a + 1.45 * d)) * s.pow * (s.to === 'random' ? (s.hits ?? 1) / foes.length : (s.hits ?? 1)) * k); }
      v -= s.cost * u.max.mp * 0.002 * (b.boss ? 1 : 3); if (v > top) { top = v; best = { skill: s, target: s.to === 'one' ? f : undefined, power: s.sigil ? power : 1 }; }
    }
  }
  return best;
}
export function fight({ heroes, foes, seed = 1, bag = {}, tokens = 500, boss = false, limit = 600, watch = null }) {
  const b = new Battle({ heroes, foes, seed, bag: { ...bag }, tokens, boss }); let n = 0;
  while (!b.over && n++ < limit) { const { unit, ready, events } = b.next(); watch?.(events, b); if (!ready || !unit) continue; const e = unit.side === 'party' ? b.act(unit, choose(b, unit)) : b.foeAct(unit); watch?.(e, b); }
  return { over: b.over ?? 'stuck', turns: n, left: b.party.reduce((s, p) => s + p.hp, 0) / b.party.reduce((s, p) => s + p.max.hp, 0), mp: b.party.reduce((s, p) => s + p.mp, 0) / b.party.reduce((s, p) => s + p.max.mp, 0), down: b.party.filter((p) => p.hp <= 0).length, spoils: b.spoils, b };
}
export { FOES, GUARD, TOWN_ORDER };
