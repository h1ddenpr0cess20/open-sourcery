/**
 * node scripts/pack-voices.mjs — after a build, joins the voices in dist into files of about 1 MB, for a host that would rather not have a
 * thousand small ones. They go in the order of the story, and book.json says where each is: `in: [pack, first byte, bytes]` (src/audio/voice.js).
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { everyLine } from './dub/lines.mjs';

const FROM = new URL('../public/voices/', import.meta.url), TO = new URL('../dist/voices/', import.meta.url), FULL = 1e6;
const book = JSON.parse(readFileSync(new URL('book.json', FROM))), packs = [[]]; let size = 0;
for (const { key } of everyLine()) {
  const clip = readFileSync(new URL(`${key}.mp3`, FROM)); if (size && size + clip.length > FULL) { packs.push([]); size = 0; }
  book[key].in = [packs.length - 1, size, clip.length]; packs.at(-1).push(clip); size += clip.length;
}
rmSync(TO, { recursive: true, force: true }); mkdirSync(TO, { recursive: true });
packs.forEach((clips, i) => writeFileSync(new URL(`pack-${i}.mp3`, TO), Buffer.concat(clips))); writeFileSync(new URL('book.json', TO), JSON.stringify(book));
console.log(`${Object.keys(book).length} voices in ${packs.length} packs`);
