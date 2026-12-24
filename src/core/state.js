/** What is kept: who is in the party and how far they have come. Plain data, so that it can be saved, and tests can play with it. */
import { HEROES, MOST, nextLevel } from '../data/heroes.js';
import { learnable } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { heroStats } from '../battle/engine.js';
import { REGIONS } from '../world/land.js';

const GEAR = { bristle: { arms: 'hedgetwig', garb: 'homespun', charm: null }, nix: { arms: 'breadknife', garb: 'patchedcoat', charm: null }, patch: { arms: 'novice', garb: 'ragpaper', charm: null }, kernel: { arms: 'gateblade', garb: 'captainsmail', charm: null } };
/** What each may carry. */
export const CARRIES = Object.fromEntries(Object.values(HEROES).map((h) => [h.id, { arms: h.arms, garb: h.garb }]));
export const fits = (id, item) => item && (item.kind === 'charm' || CARRIES[id][item.kind] === item.type);
export function newHero(id, level, name = HEROES[id].name) { const h = { id, name, level, exp: 0, hp: 1, mp: 1, gear: { ...GEAR[id] }, skills: learnable(id).filter((s) => s.level <= level).map((s) => s.id) }; return mend(h); }
export function mend(h) { const s = heroStats(h); h.hp = s.hp; h.mp = s.mp; return h; }
export const statsOf = heroStats;
export function newGame() {
  return { v: 1, started: Date.now(), time: 0, name: 'Bristle', beat: 0, errands: {}, flags: {}, hour: 8.5, at: [-416, 388], yaw: Math.PI, party: ['bristle'], heroes: { bristle: newHero('bristle', 1) }, bag: { ink: 3, tube: 1 }, own: {}, keys: [], tokens: 60, freed: Object.fromEntries(REGIONS.map((r) => [r.id, r.id === 'readme' ? 1 : r.id === 'blank' ? 0 : 0.52])), seen: {}, mixes: {}, pages: [], chests: [], mirrors: ['readme'], last: 'readme', merge: 0, license: null, won: 0 };
}
/** Puts `n` of something where it belongs. */
export function give(state, id, n = 1) { const i = ITEMS[id]; if (!i) throw new Error(`nothing is called ${id}`); if (i.kind === 'key') { if (!state.keys.includes(id)) state.keys.push(id); } else { const to = i.kind === 'use' ? state.bag : state.own; to[id] = (to[id] ?? 0) + n; } return i; }
export function take(state, id, n = 1) { if (ITEMS[id].kind === 'key') { state.keys = state.keys.filter((k) => k !== id); return; } const from = ITEMS[id].kind === 'use' ? state.bag : state.own; from[id] = (from[id] ?? 0) - n; if (!(from[id] > 0)) delete from[id]; }
/** `id` puts on `item` (or, with null, takes off a charm); what they had goes back in the bag. */
export function equip(state, id, slot, item) { const h = state.heroes[id], was = h.gear[slot]; if (item === was) return; if (item) take(state, item); if (was) give(state, was); h.gear[slot] = item; const s = heroStats(h); h.hp = Math.min(h.hp, s.hp); h.mp = Math.min(h.mp, s.mp); }
/** Somebody comes along, at about the others' level. */
export function join(state, id) { if (state.party.includes(id)) return state.heroes[id]; const L = Math.max({ nix: 4, patch: 8, kernel: 12 }[id] ?? 1, Math.round(state.party.reduce((s, p) => s + state.heroes[p].level, 0) / state.party.length)); state.heroes[id] = newHero(id, L); state.party.push(id); return state.heroes[id]; }
/** Everyone learns by it. Gives who rose, from what to what, and what they learned. */
export function gain(state, exp) {
  const rose = []; for (const id of state.party) { const h = state.heroes[id], from = h.level, had = new Set(h.skills), was = heroStats(h); h.exp += exp; while (h.level < MOST && h.exp >= nextLevel(h.level)) { h.exp -= nextLevel(h.level); h.level++; } if (h.level > from) { for (const s of learnable(id)) if (s.level <= h.level && !had.has(s.id)) h.skills.push(s.id); const now = heroStats(h); if (h.hp > 0) { h.hp = Math.min(now.hp, h.hp + now.hp - was.hp); h.mp = Math.min(now.mp, h.mp + now.mp - was.mp); } rose.push({ id, from, to: h.level, learned: h.skills.filter((s) => !had.has(s)) }); } } return rose;
}
export const levelOf = (state) => state.party.reduce((s, p) => s + state.heroes[p].level, 0) / state.party.length;

// ———————————————————————————————————————————————— keeping it
const KEY = 'open-sourcery', box = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
let held = null;
export function save(state) { held = JSON.stringify(state); try { box()?.setItem(KEY, held); return !!box(); } catch { return false; } }
export function load() { let t = held; try { t = box()?.getItem(KEY) ?? held; } catch { /* (nowhere to keep it but here) */ } if (!t) return null; try { const s = JSON.parse(t); return s?.v === 1 ? { ...newGame(), ...s } : null; } catch { return null; } }
export function settings(v) { try { if (v) box()?.setItem(`${KEY}-settings`, JSON.stringify(v)); else return JSON.parse(box()?.getItem(`${KEY}-settings`) ?? 'null'); } catch { return null; } return v; }
