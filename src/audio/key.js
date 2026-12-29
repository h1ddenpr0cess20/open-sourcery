/** What a line is called in the dub (public/voices). Shared by the game and scripts/dub.mjs, so that both know it by the same name. Change the words and it is a new line. */
export function keyOf(who, words) {
  let h = 0x811c9dc5;
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 0x01000193) >>> 0;
  return `${who}-${h.toString(36)}`;
}
/** Whether there is anything to say aloud ("…" is somebody saying nothing). */
export const aloud = (words) => /[\p{L}\d]/u.test(words);
/** Who speaks for a foe that is somebody in the story under another name. The rest speak for themselves. */
const FOES_ARE = { citrine1: 'citrine', citrine2: 'citrine', smudge1: 'smudge', smudge2: 'smudge', retrograde1: 'retrograde', retrograde2: 'retrograde', captain: 'kernel', benchmaxxer: 'bench', whaletrial: 'whale' };
export const speaker = (id) => FOES_ARE[id] ?? id;
/** The two who are nobody in particular: whoever tells the story, and the people of the towns. */
export const TELLER = 'narrator', FOLKS = 'folk';
