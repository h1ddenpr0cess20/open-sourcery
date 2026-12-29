/** Everything said aloud, once each: { key, who, words, beats, mood, where, as }. It walks the game's own script; nothing is copied here. `as` is the voice, if it isn't `who`'s own. */
import { aloud, FOLKS, keyOf, speaker, TELLER } from '../../src/audio/key.js';
import { SAY } from '../../src/battle/engine.js';
import { newGame } from '../../src/core/state.js';
import { FOES } from '../../src/data/foes.js';
import { ERRANDS } from '../../src/story/errands.js';
import { FOLK } from '../../src/story/folk.js';
import { ONE } from '../../src/story/one.js';
import { parse } from '../../src/story/script.js';
import { THREE } from '../../src/story/three.js';
import { TWO } from '../../src/story/two.js';
import { TOWNSFOLK } from './cast.mjs';

export function everyLine() {
  // (Somebody who has renamed Bristle reads the few lines with his name in them: they are other words, so they have other keys, and no clip.)
  const out = new Map(), { name } = newGame();
  const add = (where, who, text, as) => { const words = text.replaceAll('{B}', name), key = keyOf(who, words); if (aloud(words) && !out.has(key)) out.set(key, { key, who, words, beats: [words], mood: null, where, as }); };
  for (const chapter of [...ONE, ...TWO, ...THREE, ...ERRANDS]) for (const beat of chapter.beats) for (const l of parse(beat.text)) { if (l.t === 'say') add(beat.id, l.who, l.text); else if (l.t === 'tell') add(beat.id, TELLER, l.text); }
  for (const [town, folk] of Object.entries(FOLK)) for (const [, name, ...said] of folk) for (const text of said) add(`folk.${town}`, FOLKS, text, TOWNSFOLK[name]);
  // (What stands wholly in brackets is about them, not said by them.)
  // In a fight only the bosses are heard: the small fry say the same few things all day.
  for (const [id, foe] of Object.entries(FOES)) if (foe.boss) for (const text of [...foe.moves ?? [], ...foe.phases ?? []].flatMap((x) => x.say ?? []).concat(SAY[foe.trait] ?? [])) if (!/^\([^()]*\)$/.test(text)) add(`fight.${id}`, speaker(id), text);
  return [...out.values()];
}
