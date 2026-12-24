import test from 'node:test';
import assert from 'node:assert/strict';
import { ONE } from '../src/story/one.js';
import { TWO } from '../src/story/two.js';
import { LICENSES, THREE } from '../src/story/three.js';
import { ERRANDS } from '../src/story/errands.js';
import { DRESS, FOLK } from '../src/story/folk.js';
import { PEOPLE } from '../src/story/people.js';
import { DIRECTIONS, parse } from '../src/story/script.js';
import { FOES } from '../src/data/foes.js';
import { ITEMS, TOWN_ORDER } from '../src/data/items.js';
import { SKILLS } from '../src/data/skills.js';
import { FIELD, SONGS } from '../src/audio/songs.js';
import { region } from '../src/world/land.js';
import { TALL } from '../src/figures/creatures.js';

const CHAPTERS = [...ONE, ...TWO, ...THREE], MAIN = CHAPTERS.flatMap((c) => c.beats), ASKED = ERRANDS.flatMap((e) => e.beats), ALL = [...MAIN, ...ASKED], known = (id) => PEOPLE[id] || FOES[id];

test('the chapters go through every region, in order', () => { assert.deepEqual(CHAPTERS.map((c) => c.id), TOWN_ORDER); assert.ok(MAIN.length > 60); assert.equal(new Set(ALL.map((b) => b.id)).size, ALL.length, 'two steps share a name'); });
test('everyone who speaks, comes, fights, or is given exists', () => {
  for (const b of ALL) {
    assert.ok(region[b.at[0]], `${b.id} is nowhere`); for (const c of Object.keys(b.cast)) assert.ok(known(c), `${b.id}: ${c}`); if (b.who) assert.ok(b.cast[b.who], `${b.id}: ${b.who} is not there to talk to`); const lines = parse(b.text); assert.ok(lines.length, b.id);
    for (const l of lines) {
      if (l.t === 'say') assert.ok(known(l.who), `${b.id}: ${l.who} speaks`); if (l.t !== 'do') continue; const [a, c] = l.words; assert.ok(l.name in DIRECTIONS, `${b.id}: ${l.name}`);
      if (l.name === 'fight') { assert.ok(+c > 0, `${b.id}: a fight at no level`); for (const f of a.split(',')) assert.ok(FOES[f], `${b.id}: ${f}`); } if (['give', 'take', 'key'].includes(l.name)) assert.ok(ITEMS[a], `${b.id}: ${a}`); if (l.name === 'learn') assert.ok(SKILLS[a], `${b.id}: ${a}`); if (l.name === 'music') assert.ok(SONGS[a], `${b.id}: ${a}`); if (l.name === 'enter') assert.ok(known(a), `${b.id}: ${a}`); if (['free', 'drain', 'mirror'].includes(l.name)) assert.ok(region[a], `${b.id}: ${a}`);
    }
  }
});
test('the party comes together, and every region is freed', () => { const all = MAIN.flatMap((b) => parse(b.text)).filter((l) => l.t === 'do'), of = (n) => all.filter((l) => l.name === n).map((l) => l.words[0]); assert.deepEqual(of('join').sort(), ['kernel', 'nix', 'patch']); for (const t of TOWN_ORDER) assert.ok(of('free').includes(t) || t === 'readme', `${t} is never freed`); assert.ok(of('license').length === 1 || all.some((l) => l.name === 'license')); assert.ok(all.some((l) => l.name === 'credits')); assert.equal(LICENSES.length, 3); });
test('every boss is met somewhere', () => { const met = new Set(ALL.flatMap((b) => parse(b.text)).filter((l) => l.t === 'do' && l.name === 'fight').flatMap((l) => l.words[0].split(','))); for (const f of Object.values(FOES)) if (f.boss) assert.ok(met.has(f.id), f.id); });
test('errands start somewhere, and pay', () => { const ids = new Set(ALL.map((b) => b.id)); for (const e of ERRANDS) { assert.ok(ids.has(e.from), e.id); assert.ok(e.beats[0].who, `${e.id}: nobody asks`); assert.ok(e.gives); assert.ok(e.beats.some((b) => /!(give|tokens|learn|key)/.test(b.text)), `${e.id} gives nothing`); } });
test('every town has folk, who say one thing before and another after', () => { for (const t of TOWN_ORDER) { if (t === 'blank') { assert.equal(FOLK[t].length, 0, 'nobody lives in the Blank'); continue; } assert.ok(FOLK[t]?.length >= 3, t); for (const [sort, name, before, after] of FOLK[t]) { assert.ok(DRESS[sort], `${t}/${name}: ${sort}`); assert.ok(before && after, `${t}/${name}`); } assert.ok(SONGS[FIELD[t]], t); } });
test('American spelling', () => { const words = /\b(colour|grey|honour|favour|labour|neighbour|centre|theatre|realis|organis|recognis|apologis|licence|defence|offence|travell|cancell|jewell|plough|whilst|programme|cheque|tyre)\w*/i; for (const b of ALL) assert.equal(b.text.match(words)?.[0] ?? null, null, b.id); for (const [t, L] of Object.entries(FOLK)) for (const p of L) assert.equal(`${p[2]} ${p[3]}`.match(words)?.[0] ?? null, null, `${t}/${p[1]}`); });
test('every body has a height, for the camera', () => { for (const [id, p] of [...Object.entries(PEOPLE), ...Object.entries(FOES).map(([k, f]) => [k, { def: f }])]) { const rig = p.def?.rig; if (rig && rig !== 'human') assert.ok(TALL[rig] > 0, `${id}: ${rig}`); } });
