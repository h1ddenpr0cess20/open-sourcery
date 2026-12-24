/**
 * The story is written as plain lines, one thing to a line:
 *
 *   ida: words            someone speaks                 * words              told by nobody
 *   ? one | two           the player picks; lines after begin with `1)` or `2)` if they belong to one answer
 *   ?name: one | two      the same, and what was picked is remembered as `name` (1, 2…)
 *   !fight a,b            a direction (DIRECTIONS below) with its words
 *
 * `{B}` is whatever Bristle has been named. `parse` reads it and says what is wrong with it; core/director.js carries it out.
 */
/** Directions and how many words each must have. */
export const DIRECTIONS = { enter: 3, exit: 1, act: 2, face: 2, walk: 3, fight: 1, free: 1, drain: 1, give: 1, take: 1, tokens: 1, key: 1, join: 1, learn: 1, heal: 0, music: 1, sound: 1, shake: 0, fade: 1, wait: 1, hour: 1, card: 1, flag: 1, shot: 1, mirror: 1, level: 1, name: 0, quest: 1, credits: 0, warp: 3, splash: 1, license: 0, gone: 1 };
const seen = new Map();
export function parse(text) {
  if (seen.has(text)) return seen.get(text); const out = [];
  for (const raw of text.split('\n')) {
    let line = raw.trim(), only = 0; if (!line) continue; const m = /^(\d)\)\s*/.exec(line); if (m) { only = +m[1]; line = line.slice(m[0].length); }
    if (line[0] === '*') out.push({ t: 'tell', text: line.slice(1).trim(), only });
    else if (line[0] === '?') { const q = /^\?(\w+)?:?\s*(.*)$/.exec(line); out.push({ t: 'ask', flag: q[1] && line.startsWith(`?${q[1]}:`) ? q[1] : null, options: (q[1] && line.startsWith(`?${q[1]}:`) ? q[2] : line.slice(1)).split('|').map((s) => s.trim()), only: 0 }); }
    else if (line[0] === '!') { const [name, ...words] = line.slice(1).split(/\s+/); if (!(name in DIRECTIONS)) throw new Error(`no such direction: ${line}`); if (words.length < DIRECTIONS[name]) throw new Error(`too few words: ${line}`); out.push({ t: 'do', name, words, only }); }
    else { const s = /^([a-z]+):\s+(.+)$/.exec(line); if (!s) throw new Error(`cannot read: ${line}`); out.push({ t: 'say', who: s[1], text: s[2], only }); }
  }
  seen.set(text, out); return out;
}
/** One step of the story: `at` is [region, east, south] of its square; `cast` who waits there, from that spot; `o.r` how near sets it off, unless `o.who` must be spoken to. */
export const beat = (id, aim, at, o, text) => ({ id, aim, at, r: 6, cast: {}, ...o, text });
