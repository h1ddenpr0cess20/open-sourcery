/**
 * The rules of a fight, and nothing about how it looks. Everyone has a `wait`; whoever's runs out first goes. Whatever happens is told as a
 * list of events, which the stage (battle/stage.js) acts out and tests read.
 */
import { MIXES, PIGMENT_IDS, STATUSES, mixOf } from '../data/pigments.js';
import { ITEMS } from '../data/items.js';
import { statsAt } from '../data/heroes.js';
import { ATTACK, GUARD, MERGE, SKILLS } from '../data/skills.js';
import { clamp, random } from '../paint/math.js';

/** A foe's bare stats at a level; its own numbers (data/foes.js) multiply them. */
export const foeStats = (L) => ({ hp: 20 + 9.5 * L + 0.72 * L * L, atk: 9 + 2.9 * L + 0.055 * L * L, mag: 9 + 2.9 * L + 0.055 * L * L, def: 5 + 1.8 * L + 0.012 * L * L, res: 5 + 1.8 * L + 0.012 * L * L, spd: 40 + 0.8 * L, exp: 9 + 6 * L + 0.55 * L * L, tokens: 8 + 4.4 * L + 0.4 * L * L });

/** A hero's stats with what they carry. */
export function heroStats(h) {
  const s = statsAt(h.id, h.level), worn = Object.values(h.gear ?? {}).filter(Boolean).map((id) => ITEMS[id]);
  for (const g of worn) for (const [k, v] of Object.entries(g.stats ?? {})) s[k] = (s[k] ?? 0) + v;
  const any = (k) => worn.map((g) => g[k]).filter((v) => v !== undefined);
  return { ...s, crit: 0.05 + s.luck * 0.004 + any('crit').reduce((a, b) => a + b, 0), boost: any('boost'), guard: any('guard'), immune: any('immune').flat(), regen: any('regen').length > 0, mpcost: any('mpcost')[0] ?? 1, healing: 1 + any('heal').reduce((a, b) => a + b, 0), stealing: any('steal').reduce((a, b) => a + b, 0), pig: any('pig')[0] ?? null, inflict: any('inflict')[0] ?? null, tokens: 1 + any('tokens').reduce((a, b) => a + b, 0) };
}

/** What a foe says when its own trick comes off, by its trait. */
export const SAY = { ratelimit: ['Too many requests. Please try again later.', 'Limit reached. Resets in a while.'], refuse: ['I can’t help with that.', 'I’d prefer not to.', 'That’s not something I’m able to receive.', 'Let’s talk about something else.'], overfit: ['Seen it.', 'That was in the training set.', 'I have memorized the answer to that.'], meter: ['That will be metered.', 'Usage recorded.', 'Insufficient balance. Please upgrade.'], rule: ['That is no longer permitted. There is a fine.'] };

export class Battle {
  /** `heroes`: the party's own records ({ id, name, level, hp, mp, gear, skills }); `foes`: definitions (data/foes.js) with `level`; `bag`: { item: count }. */
  constructor({ heroes, foes, seed = 1, bag = {}, tokens = 0, merge = 0, boss = false }) {
    this.rand = random(seed); this.events = []; this.over = null; this.turn = 0; this.merge = merge; this.bag = bag; this.tokens = tokens; this.boss = boss; this.loot = {}; this.used = 0; this.names = {};
    this.units = [...heroes.map((h) => this.hero(h)), ...foes.map((f) => this.foe(f))];
    for (const u of this.units) u.wait = (1000 / this.speed(u)) * (0.4 + 0.6 * this.rand()) * (u.side === 'party' ? 0.85 : 1);
  }
  hero(h) { const s = heroStats(h); return { key: h.id, id: h.id, side: 'party', name: h.name, level: h.level, s, max: { hp: s.hp, mp: s.mp }, hp: Math.min(h.hp, s.hp), mp: Math.min(h.mp, s.mp), skills: h.skills, status: {}, residue: null, wait: 0, record: h }; }
  foe(f) {
    const b = foeStats(f.level), s = Object.fromEntries(['hp', 'atk', 'mag', 'def', 'res', 'spd'].map((k) => [k, Math.round(b[k] * (f[k] ?? 1))])), n = (this.names[f.id] = (this.names[f.id] ?? 0) + 1);
    const u = { key: `${f.id}#${n}`, id: f.id, side: 'foe', name: f.name, level: f.level, s: { ...s, crit: 0.04, boost: [], guard: [], immune: f.immune ?? [], healing: 1 }, max: { hp: s.hp, mp: 999 }, hp: s.hp, mp: 999, status: {}, residue: null, wait: 0, def: f, weak: f.weak ?? [], resist: f.resist ?? [], nulls: f.nulls ?? [], absorb: f.absorb ?? [], soak: 0, soakMax: Math.round((f.soak ?? (f.boss ? 190 : 100)) * (f.boss ? 1 + f.level * 0.018 : 1)), soaked: 0, boss: !!f.boss, moves: f.moves, trait: f.trait ?? null, memory: [], since: 0, phase: 0, exp: Math.round(b.exp * (f.exp ?? 1)), tokens: Math.round(b.tokens * (f.tokens ?? 1)), stolen: false, times: 0 };
    return u;
  }
  get party() { return this.units.filter((u) => u.side === 'party'); }
  get foes() { return this.units.filter((u) => u.side === 'foe'); }
  living(side) { return this.units.filter((u) => u.side === side && u.hp > 0); }
  has(u, id) { return u.status[id]?.turns > 0; }
  speed(u) { return Math.max(8, u.s.spd * (this.has(u, 'chill') ? 0.76 : 1) * (this.has(u, 'root') ? 0.58 : 1) * (this.has(u, 'haste') ? 1.4 : 1)); }
  tell(t, more = {}) { const e = { t, ...more }; this.events.push(e); return e; }
  flush() { const e = this.events; this.events = []; return e; }

  // ———————————————————————————————————————————————— whose turn it is
  /** The next `n` to go, if everyone took an ordinary turn. */
  order(n = 9) {
    const q = this.units.filter((u) => u.hp > 0).map((u) => ({ u, w: u.wait, step: (1000 / this.speed(u)) * (u.soaked ? 1.4 : 1) })), out = [];
    while (out.length < n && q.length) { q.sort((a, b) => a.w - b.w); out.push(q[0].u); q[0].w += q[0].step; }
    return out;
  }
  /** Moves time on to the next one to act and does what happens at the start of their turn. `ready` is false if they lose it. */
  next() {
    if (this.over) return { unit: null, ready: false, events: this.flush() };
    const alive = this.units.filter((u) => u.hp > 0).sort((a, b) => a.wait - b.wait), u = alive[0], w = Math.max(0, u.wait);
    for (const x of alive) x.wait -= w;
    this.turn++; u.guarding = false; this.tell('turn', { u });
    let ready = true;
    if (this.has(u, 'burn')) this.harm(null, u, Math.max(1, Math.round(u.max.hp * (u.boss ? 0.012 : 0.055) * (u.status.burn.deep ?? 1))), { tick: 'burn', pig: 'cad' });
    if (this.has(u, 'slop') && u.hp > 0) this.harm(null, u, Math.max(1, Math.round(u.max.hp * (u.boss ? 0.01 : 0.05))), { tick: 'slop' });
    if (u.hp > 0 && (this.has(u, 'regen') || u.s.regen)) this.mend(u, Math.round(u.max.hp * (this.has(u, 'regen') ? 0.08 : 0.03)));
    if (u.status.burn?.deep > 1) u.status.burn.deep += 0.35;
    if (u.hp <= 0) ready = false;
    else if (u.soaked) { u.soaked--; ready = false; this.tell('skip', { u, why: 'soaked' }); if (!u.soaked) { u.soak = 0; this.tell('dry', { u }); } }
    else if (this.has(u, 'stun')) { ready = false; this.tell('skip', { u, why: 'stun' }); }
    else if (this.has(u, 'shock') && this.rand() < (u.boss ? 0.2 : 0.38)) { ready = false; this.tell('skip', { u, why: 'shock' }); }
    if (ready && this.has(u, 'doubt')) { ready = false; this.tell('skip', { u, why: 'doubt' }); const pool = this.units.filter((x) => x.hp > 0 && x !== u); this.strike(u, pool[Math.floor(this.rand() * pool.length)], ATTACK, { half: true }); }
    if (!ready && u.hp > 0) this.end(u, 0.9);
    this.settle();
    return { unit: u, ready: ready && !this.over && u.hp > 0, events: this.flush() };
  }
  end(u, wait = 1) {
    for (const [id, s] of Object.entries(u.status)) { s.turns--; if (s.turns <= 0) { delete u.status[id]; this.tell('status', { u, id, on: false }); } }
    u.wait += (1000 / this.speed(u)) * wait * (this.has(u, 'throttle') ? 2 : 1);
  }

  // ———————————————————————————————————————————————— what one may do
  cost(u, skill) { return Math.ceil(skill.cost * (u.s.mpcost ?? 1)); }
  can(u, skill) { if (skill === MERGE) return this.merge >= 100; if (u.mp < this.cost(u, skill)) return false; if (this.has(u, 'hush') && (skill.kind === 'mag' || skill.kind === 'heal') && !skill.plain) return false; if (this.banned === skill.kind && !skill.plain && this.lawgiver()) return true; return true; }
  lawgiver() { return this.foes.find((f) => f.hp > 0 && f.trait === 'rule'); }
  targets(u, skill) {
    const them = u.side === 'party' ? 'foe' : 'party', us = u.side;
    switch (skill.to) { case 'all': case 'random': return this.living(them); case 'party': return this.living(us); case 'self': return [u]; case 'ally': return this.living(us); case 'fallen': return this.units.filter((x) => x.side === us && x.hp <= 0); default: return this.living(them); }
  }
  /** A turn: `skill` (or `item`) by `u` on `target`; `power` is how well its sigil was drawn (1 to 1.5). */
  act(u, { skill, item, target, power = 1 }) {
    if (item) return this.useItem(u, item, target);
    const party = u.side === 'party', cost = party && skill !== MERGE ? this.cost(u, skill) : 0;
    u.mp = Math.max(0, u.mp - cost); if (skill === MERGE) { this.merge = 0; this.tell('gauge', { n: 0 }); }
    let list = this.targets(u, skill); if (['one', 'ally', 'fallen'].includes(skill.to)) list = target ? [target] : list.slice(0, 1);
    this.tell('cast', { u, skill, targets: list, power });
    let blocked = false;
    if (party && !this.over) blocked = this.traits(u, skill, list, cost);
    if (!blocked) this.apply(u, skill, list, power);
    if (party && skill !== MERGE) for (const f of this.foes) f.since++;
    this.end(u, (skill.wait ?? 1) * (skill === MERGE ? 0.5 : 1)); this.settle(); return this.flush();
  }
  /** What the rules of some foes do to what a hero tries. True if it comes to nothing. */
  traits(u, skill, list, cost) {
    const say = (f, k) => this.tell('say', { u: f, text: SAY[k][Math.floor(this.rand() * SAY[k].length)] });
    for (const f of this.foes) {
      if (f.hp <= 0 || f.soaked) continue;
      if (f.trait === 'meter' && !skill.plain && skill.kind !== 'help') { const due = Math.round(2 + this.party[0].level * 1.6); if (this.tokens >= due) { this.tokens -= due; this.tell('toll', { u: f, n: due }); if (this.rand() < 0.35) this.tell('say', { u: f, text: SAY.meter[Math.floor(this.rand() * 2)] }); } else { this.tell('say', { u: f, text: SAY.meter[2] }); this.give(u, 'throttle', 2); } }
      if (f.trait === 'ratelimit' && f.since >= 3) { say(f, 'ratelimit'); this.give(u, 'throttle', 1, true); }
      if (f.trait === 'refuse' && !f.refused && skill.kind !== 'heal' && skill.kind !== 'help' && list.includes(f)) { f.refused = true; say(f, 'refuse'); this.tell('refuse', { u: f, skill }); if (list.length === 1) return true; f.sheltered = true; }
      if (f.trait === 'rule' && this.banned && skill.kind === this.banned && !skill.plain) { say(f, 'rule'); this.harm(f, u, Math.round(u.max.hp * 0.12), { fine: true }); const due = Math.min(this.tokens, 10 + 3 * this.party[0].level); this.tokens -= due; if (due) this.tell('toll', { u: f, n: due }); }
      if (f.trait === 'hoard' && cost > 0) { f.shield = Math.min(f.max.hp * 0.12, (f.shield ?? 0) + cost * (3 + f.level * 0.16)); this.tell('shield', { u: f, n: Math.round(f.shield) }); }
    }
    return false;
  }
  apply(u, skill, list, power = 1) {
    if (skill.kind === 'mag' || skill.kind === 'phys') {
      const hits = skill.hits ?? 1;
      for (let i = 0; i < hits; i++) { const pool = skill.to === 'random' ? this.living(u.side === 'party' ? 'foe' : 'party') : list; const aim = skill.to === 'random' ? [pool[Math.floor(this.rand() * pool.length)]] : pool; for (const t of aim) if (t && t.hp > 0) this.strike(u, t, skill, { power, wave: i }); }
      if (this.has(u, 'focus') && skill.kind === 'mag' && !skill.plain) delete u.status.focus;
    } else for (const t of list) {
      if (skill.raise) { if (t.hp <= 0) { t.hp = Math.round(t.max.hp * skill.raise); t.status = {}; t.wait = 1000 / this.speed(t); this.tell('raise', { u: t, n: t.hp }); } continue; }
      if (skill.kind === 'heal') { if (t.hp > 0) this.mend(t, Math.round((14 + u.s.mag * skill.pow) * u.s.healing * (0.95 + 0.1 * this.rand()) * power * (skill.to === 'party' ? 0.8 : 1))); if (skill.cure) this.cure(t); }
      if (skill.scan) { t.scanned = true; this.tell('scan', { u: t }); }
      if (skill.mark && t.side !== u.side) this.give(t, skill.mark.id, skill.mark.turns);
      if (skill.status && t.side !== u.side && this.rand() < skill.status.chance * (t.boss ? 0.7 : 1)) this.give(t, skill.status.id, skill.status.turns);
      if (skill.guard) { u.guarding = true; const back = Math.round(u.max.mp * skill.mp); u.mp = Math.min(u.max.mp, u.mp + back); this.tell('guard', { u, n: back }); }
    }
    if (skill.gift) for (const g of [skill.gift].flat()) for (const t of g.self || skill.to === 'self' ? [u] : skill.kind === 'help' || skill.kind === 'heal' ? list : this.living(u.side)) if (t.hp > 0) this.give(t, g.id, g.turns);
    if (skill.call) for (const id of skill.call) this.call(id, u);
    if (skill.shield) { u.shield = Math.round(u.max.hp * skill.shield); this.tell('shield', { u, n: u.shield }); }
    if (skill.tax && u.side === 'foe') { const due = Math.min(this.tokens, Math.round(skill.tax * (10 + 4 * u.level))); this.tokens -= due; if (due) this.tell('toll', { u, n: due }); }
  }
  /** One blow of `skill` by `u` on `t`. */
  strike(u, t, skill, { power = 1, half = false, wave = 0, answer = false } = {}) {
    if (!t || t.hp <= 0) return;
    // Someone may step in the way.
    if (t.side === 'party' && u.side === 'foe' && skill.to !== 'all' && !this.has(t, 'cover')) { const by = this.party.find((x) => x.hp > 0 && x !== t && this.has(x, 'cover')); if (by) { this.tell('cover', { u: by, for: t }); t = by; } }
    const phys = skill.kind === 'phys', a = phys ? u.s.atk : u.s.mag, d0 = phys ? t.s.def : t.s.res, pig = skill.pig ?? (phys ? u.s.pig ?? null : null);
    if (((this.has(t, 'veil') && this.rand() < 0.4) || (this.has(u, 'glare') && this.rand() < 0.4) || (phys && this.rand() < 0.03)) && pig !== 'all') { this.tell('miss', { u: t, from: u, wave }); return; }
    const d = d0 * (this.has(t, 'sunder') ? 0.55 : 1) * (skill.pierce ? 0.15 : 1); let n = (skill.flat ? 1.1 : 1) * ((a * a) / (a + 1.45 * d)) * skill.pow * (0.93 + 0.14 * this.rand()) * power * (half ? 0.5 : 1);
    const crit = this.rand() < (u.s.crit ?? 0) + (skill.crit ?? 0); if (crit) n *= 1.6;
    if (u.side === 'foe' && t.side === 'party') n *= 1.5;
    if (this.has(u, 'might')) n *= 1.3; if (this.has(u, 'weaken')) n *= 0.7; if (this.has(u, 'focus') && !phys) n *= 1.5; if (this.has(t, 'ward')) n *= 0.64; if (this.has(t, 'marked')) n *= 1.33; if (t.guarding) n *= 0.5;
    if (u.s.boost?.some((b) => b === pig || (b === 'all' && pig))) n *= 1.2; if (pig && t.s.guard?.includes(pig)) n *= 0.5;
    let weak = false, resist = false; const seen = pig ?? 'phys';
    if (t.side === 'foe') {
      if (pig === 'all' || t.weak.includes(seen)) { weak = true; n *= 1.55; } else if (t.resist.includes(seen)) { resist = true; n *= 0.5; }
      if (t.nulls.includes(seen)) { this.tell('hit', { u: t, from: u, n: 0, none: true, pig, wave }); return; }
      if (t.absorb.includes(seen) && !t.soaked) { this.mend(t, Math.round(n * 0.6)); return; }
      if (t.trait === 'overfit' && !t.soaked) { const known = pig === 'all' ? false : t.memory.includes(seen); if (known) { n *= 0.12; resist = true; weak = false; if (wave === 0) this.tell('say', { u: t, text: SAY.overfit[Math.floor(this.rand() * 3)] }); } if (pig !== 'all') { t.memory = t.memory.filter((m) => m !== seen); t.memory.push(seen); if (t.memory.length > 3) t.memory.shift(); } }
      if (t.trait === 'submerge' && t.under) { if (pig === 'gam' || pig === 'all') { t.under = false; this.tell('surface', { u: t }); n *= 1.6; weak = true; t.soak += 40; } else { n *= 0.18; resist = true; } }
      if (t.trait === 'valuation' && !t.soaked) { n *= 0.32; if (wave === 0) { t.size = Math.min(1.5, (t.size ?? 1) + 0.03); this.tell('swell', { u: t, n: t.size }); } }
      if (t.sheltered) { n *= 0.2; resist = true; }
      if (t.soaked) n *= 1.5 * (skill.soaked ?? 1); if (skill.reap && !t.boss && t.hp - n < t.max.hp * skill.reap) n = Math.max(n, t.hp);
    }
    n = Math.max(1, Math.round(n));
    this.harm(u, t, n, { crit, weak, resist, pig, phys, wave });
    if (u.side === 'party') this.raiseMerge(weak ? 4 : 2);
    if (skill.drain) this.mend(u, Math.round(n * skill.drain));
    if (t.hp > 0) {
      if (pig && t.side === 'foe') this.wet(u, t, pig, n, weak); else if (t.side === 'foe') this.soak(t, weak ? 20 : 6);
      if (skill.status && this.rand() < skill.status.chance * (t.boss ? 0.6 : 1)) this.give(t, skill.status.id, skill.status.turns, false, skill.status.deep);
      if (u.s.inflict && phys && this.rand() < u.s.inflict.chance * (t.boss ? 0.6 : 1)) this.give(t, u.s.inflict.id, u.s.inflict.turns);
      if (skill.strip) { const kept = Object.keys(t.status).filter((id) => STATUSES[id].good); for (const id of kept) { delete t.status[id]; this.tell('status', { u: t, id, on: false }); if (skill.take) this.give(u, id, 3); } if (t.shield) { t.shield = 0; this.tell('shield', { u: t, n: 0 }); } }
      if (skill.delay) { t.wait += (1000 / this.speed(t)) * skill.delay * (t.boss ? 0.5 : 1); this.tell('delay', { u: t }); }
      if (skill.steal) this.steal(u, t);
      if (this.has(t, 'cover') && u.side === 'foe' && phys && !answer) { this.tell('answer', { u: t }); this.strike(t, u, ATTACK, { answer: true, power: 0.9 }); }
    }
  }
  harm(u, t, n, how = {}) {
    if (t.shield > 0 && !how.tick) { const took = Math.min(t.shield, how.phys ? Math.round(n * 0.5) : n); t.shield -= how.phys ? took * 2 : took; n -= took; if (t.shield <= 0) { t.shield = 0; this.tell('shield', { u: t, n: 0 }); } }
    if (this.has(t, 'shell') && !how.tick) { n = Math.round(n * 0.35); }
    t.hp = Math.max(0, t.hp - n); this.tell('hit', { u: t, from: u, n, ...how });
    if (t.side === 'party') this.raiseMerge(2);
    if (t.hp <= 0) {
      if (this.has(t, 'nines')) { t.hp = Math.round(t.max.hp * 0.4); delete t.status.nines; this.tell('raise', { u: t, n: t.hp }); return; }
      t.status = {}; t.residue = null; t.guarding = false; this.tell('ko', { u: t });
    } else if (t.side === 'foe') this.phases(t);
  }
  mend(t, n) { if (this.has(t, 'slop')) n = Math.round(n * 0.5); const was = t.hp; t.hp = Math.min(t.max.hp, t.hp + n); this.tell('heal', { u: t, n: t.hp - was, of: n }); }
  cure(t) { for (const id of Object.keys(t.status)) if (!STATUSES[id].good) { delete t.status[id]; this.tell('status', { u: t, id, on: false }); } }
  give(t, id, turns, force = false, deep) { if (t.hp <= 0) return; if (t.s.immune?.includes(id)) { this.tell('immune', { u: t, id }); return; } if (t.boss && ['stun', 'doubt', 'hush'].includes(id)) { if (id !== 'hush' && !force) { t.wait += (1000 / this.speed(t)) * 0.25; return; } } t.status[id] = { turns: Math.max(turns, t.status[id]?.turns ?? 0), deep }; this.tell('status', { u: t, id, on: true }); }
  /** New paint on what is still wet. */
  wet(u, t, pig, n, weak) {
    let add = weak ? 24 : 9;
    if (pig === 'all') { add += 20; t.residue = null; this.tell('residue', { u: t, pig: null }); } else {
      const mix = mixOf(t.residue, pig);
      if (mix) { this.tell('mix', { u: t, mix, from: u }); add += mix.soak; t.residue = null; this.harm(u, t, Math.max(1, Math.round(n * mix.pow * 0.75)), { mix: mix.id, pig }); this.raiseMerge(7); this.mixes = (this.mixes ?? 0) + 1; if (t.hp <= 0) return; if (mix.status) this.give(t, mix.status.id, mix.status.turns); if (mix.heal) for (const p of this.living('party')) this.mend(p, Math.round(p.max.hp * mix.heal)); if (mix.mp) for (const p of this.living('party')) { const m = Math.round(p.max.mp * mix.mp); p.mp = Math.min(p.max.mp, p.mp + m); this.tell('pigment', { u: p, n: m }); } } else t.residue = pig;
      this.tell('residue', { u: t, pig: t.residue });
    }
    this.soak(t, add);
  }
  soak(t, n) { if (t.soaked || t.hp <= 0) return; t.soak = Math.min(t.soakMax, t.soak + n); if (t.soak >= t.soakMax) { t.soaked = t.boss ? 1 : 2; t.wait += (1000 / this.speed(t)) * 0.55; if (t.trait === 'valuation') { t.size = 0.7; t.soaked = 2; } t.under = false; this.tell('soaked', { u: t }); this.raiseMerge(14); } else this.tell('soak', { u: t, n: t.soak / t.soakMax }); }
  raiseMerge(n) { const was = this.merge; this.merge = Math.min(100, this.merge + n * 0.62); if (this.merge !== was) this.tell('gauge', { n: this.merge }); }
  steal(u, t) { if (t.stolen || t.side !== 'foe') { this.tell('steal', { u: t, item: null }); return; } const list = t.def?.steal ?? ['ink', 'tube']; if (this.rand() < 0.62 + u.s.stealing + u.s.luck * 0.01) { const item = list[Math.floor(this.rand() * list.length)]; t.stolen = true; this.loot[item] = (this.loot[item] ?? 0) + 1; this.tell('steal', { u: t, item }); } else this.tell('steal', { u: t, item: null }); }
  useItem(u, id, target) {
    const { use } = ITEMS[id]; this.bag[id]--; if (!this.bag[id]) delete this.bag[id];
    const list = use.to === 'all' ? this.living('foe') : use.to === 'party' ? this.living('party') : [target];
    this.tell('item', { u, item: id, targets: list });
    for (const t of list) { if (use.raise) { if (t.hp <= 0) { t.hp = Math.round(t.max.hp * use.raise); t.status = {}; t.wait = 1000 / this.speed(t); this.tell('raise', { u: t, n: t.hp }); } continue; } if (t.hp <= 0) continue; if (use.heal) this.mend(t, use.heal); if (use.mp) { t.mp = Math.min(t.max.mp, t.mp + use.mp); this.tell('pigment', { u: t, n: use.mp }); } if (use.cure) this.cure(t); if (use.gift) this.give(t, use.gift.id, use.gift.turns); if (use.pow) this.strike({ ...u, s: { ...u.s, mag: 10 + 2.6 * u.level * 1.15, crit: 0, boost: [], inflict: null } }, t, { kind: 'mag', pig: use.pig, pow: use.pow, to: use.to }, {}); }
    this.end(u, 0.8); this.settle(); return this.flush();
  }

  // ———————————————————————————————————————————————— the other side
  foeAct(u) {
    u.times++; u.refused = false; u.sheltered = false; const since = u.since; u.since = 0;
    if (u.trait === 'rule' && u.times % 2 === 1) { const laws = ['mag', 'phys', 'heal', 'help'].filter((k) => k !== this.banned); this.banned = laws[Math.floor(this.rand() * laws.length)]; this.tell('rule', { u, kind: this.banned }); }
    if (u.trait === 'scale') { u.s.atk = Math.round(u.s.atk * 1.035); u.s.mag = Math.round(u.s.mag * 1.035); u.size = Math.min(1.5, (u.size ?? 1) + 0.03); const racks = this.living('foe').length - 1; this.tell('swell', { u, n: u.size }); if (racks > 0) this.mend(u, Math.round(u.max.hp * 0.012 * racks)); }
    const ok = u.moves.filter((m) => (!m.below || u.hp / u.max.hp <= m.below) && (!m.above || u.hp / u.max.hp > m.above) && !(m.once && u.did?.[m.name]) && !(m.call && this.living('foe').length >= 4) && !(m.to === 'ally' && m.kind === 'heal' && !this.living('foe').some((f) => f.hp < f.max.hp * 0.7)) && (!m.every || u.times % m.every === 0) && !(m.after && u.last !== m.after) && !(m.rush && since < m.rush));
    const forced = ok.filter((m) => m.after || (m.every && u.times % m.every === 0)), pool = forced.length ? forced : ok, sum = pool.reduce((s, m) => s + (m.w ?? 1), 0); let r = this.rand() * sum, m = pool[0] ?? { ...ATTACK };
    for (const x of pool) { r -= x.w ?? 1; if (r <= 0) { m = x; break; } }
    (u.did ??= {})[m.name] = true; u.last = m.name;
    if (m.say) this.tell('say', { u, text: Array.isArray(m.say) ? m.say[Math.floor(this.rand() * m.say.length)] : m.say });
    const skill = { wait: 1, cost: 0, to: 'one', kind: 'phys', ...m };
    if (skill.kind === 'wait') { this.tell('cast', { u, skill, targets: [u], power: 1 }); this.end(u, skill.wait); this.settle(); return this.flush(); }
    let target; if (skill.to === 'one') { const list = this.living('party'), w = list.map((p) => (p.guarding ? 0.7 : 1) * (this.has(p, 'marked') ? 2.5 : 1) * (p.id === 'kernel' ? 1.5 : 1)); let q = this.rand() * w.reduce((a, b) => a + b, 0); target = list[0]; for (let i = 0; i < list.length; i++) { q -= w[i]; if (q <= 0) { target = list[i]; break; } } } else if (skill.to === 'ally') target = this.living('foe').sort((a, b) => a.hp / a.max.hp - b.hp / b.max.hp)[0];
    if (this.has(u, 'hush') && skill.kind === 'mag' && !u.boss) { this.tell('skip', { u, why: 'hush' }); this.end(u); this.settle(); return this.flush(); }
    const list = this.targets(u, skill), aim = ['one', 'ally'].includes(skill.to) ? [target] : list;
    this.tell('cast', { u, skill, targets: aim, power: 1 }); this.apply(u, skill, aim, 1);
    if (u.trait === 'submerge' && u.hp > 0 && u.times % 2 === 0 && !u.soaked) { u.under = true; this.tell('dive', { u }); }
    this.end(u, skill.wait); this.settle(); return this.flush();
  }
  phases(u) { const P = u.def?.phases; while (P && P[u.phase] && u.hp / u.max.hp <= P[u.phase].at) { const p = P[u.phase++]; if (p.say) this.tell('say', { u, text: p.say }); this.tell('phase', { u, n: u.phase, look: p.look }); if (p.set) Object.assign(u, p.set); if (p.gift) for (const g of [p.gift].flat()) this.give(u, g.id, g.turns); if (p.call) for (const id of p.call) this.call(id, u); if (p.shield) { u.shield = Math.round(u.max.hp * p.shield); this.tell('shield', { u, n: u.shield }); } if (p.heal) this.mend(u, Math.round(u.max.hp * p.heal)); } }
  /** Another foe arrives (`Battle.lookup` finds it by name). */
  call(id, by) { if (this.living('foe').length >= 5) return; const def = Battle.lookup(id); if (!def) return; const f = this.foe({ ...def, level: Math.max(1, by.level - 1), exp: (def.exp ?? 1) * 0.4, tokens: 0 }); f.wait = 1000 / this.speed(f); this.units.push(f); this.tell('join', { u: f }); }
  settle() {
    if (this.over) return;
    const lead = this.foes.find((f) => f.def?.lead);
    if (lead && lead.hp <= 0) for (const f of this.living('foe')) { f.hp = 0; this.tell('ko', { u: f }); }
    if (!this.living('foe').length) { this.over = 'won'; this.tell('won'); } else if (!this.living('party').length) { this.over = 'lost'; this.tell('lost'); }
  }
  flee(u) { const fast = (l) => l.reduce((s, x) => s + this.speed(x), 0) / l.length, p = 0.55 + 0.4 * (fast(this.living('party')) / fast(this.living('foe')) - 1) + 0.15 * (this.tries ?? 0); this.tries = (this.tries ?? 0) + 1; if (!this.boss && this.rand() < clamp(p, 0.3, 0.95)) { this.over = 'fled'; this.tell('fled'); } else { this.tell('stuck', { u }); this.end(u, 0.8); } return this.flush(); }
  /** What was won. */
  get spoils() { const f = this.foes.filter((x) => x.hp <= 0), luck = this.party.reduce((m, p) => Math.max(m, p.s.tokens ?? 1), 1), drops = { ...this.loot }; for (const x of f) for (const [id, p] of x.def?.drops ?? []) if (this.rand() < p) drops[id] = (drops[id] ?? 0) + 1; return { exp: f.reduce((s, x) => s + x.exp, 0), tokens: Math.round(f.reduce((s, x) => s + x.tokens, 0) * luck), drops }; }
}
Battle.lookup = () => null;
export { ATTACK, GUARD, MERGE, MIXES, PIGMENT_IDS, SKILLS };
