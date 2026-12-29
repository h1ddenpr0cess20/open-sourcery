/**
 * Plays the dub in a browser game (Web Audio). A line that is not in the book, or does not come in time, is only read: the game never waits on a voice.
 *
 *   const voice = createVoice({ ctx, out: voicesGain, duck: (on) => ..., from: `${import.meta.env.BASE_URL}voices/` });
 *   voice.expect(scene.lines);                         // [[who, words], ...], as the scene loads
 *   const line = (await voice.ready(who, words))?.begin();
 *   // each frame: show the last beat i with line.at[i] <= line.time; go on when line.over; line.to(i) when the player skips ahead
 *   voice.shout(who, words, { gain, pan });            // over the action: never waited for, two at once at most
 */
import { aloud, keyOf } from './key.js';

const PATIENCE = 700, KEPT = 90;

export function createVoice({ ctx, out, duck = () => {}, from = '/voices/', get = (url) => fetch(url) }) {
  const kept = new Map(), going = new Set(), packs = new Map();
  let book = null, opened = null, held = false, scene = null;
  const open = () => (opened ??= get(`${from}book.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((b) => (book = b)));

  /** A clip's bytes: from a file of its own, or from a pack of them (scripts/pack-voices.mjs), and then the next pack is sent for too. */
  const file = (name) => get(`${from}${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))));
  const packed = (n) => { let p = packs.get(n); if (!p) { p = file(`pack-${n}`); packs.set(n, p); p.catch(() => packs.delete(n)); } return p; };
  async function bytes(key) {
    const at = book?.[key]?.in; if (!at) return file(key);
    const all = await packed(at[0]); if (Object.values(book).some((b) => b.in?.[0] === at[0] + 1)) void packed(at[0] + 1).catch(() => {});
    return all.slice(at[1], at[1] + at[2]);
  }

  function fetched(key) {
    let p = kept.get(key);
    if (p) kept.delete(key); // (and in again, as the newest)
    else p = bytes(key).then((b) => ctx.decodeAudioData(b)).catch(() => { kept.delete(key); return null; });
    kept.set(key, p); if (kept.size > KEPT) kept.delete(kept.keys().next().value);
    return p;
  }

  function start(buffer, { at = [0], end }, { gain = 1, pan = 0, over: after = () => {} } = {}) {
    const level = ctx.createGain(), side = ctx.createStereoPanner();
    level.gain.value = gain; side.pan.value = pan; level.connect(side).connect(out);
    let source = null, began = 0, gone = 0, over = false;
    const quiet = () => { if (!source) return; source.onended = null; source.stop(); source.disconnect(); source = null; };
    const play = (t) => {
      quiet(); gone = Math.max(0, t);
      if (held || over) return;
      if (gone >= buffer.duration) { line.stop(); return; }
      source = ctx.createBufferSource(); source.buffer = buffer; source.connect(level);
      source.onended = () => { source = null; gone = buffer.duration; line.stop(); };
      began = ctx.currentTime - gone; source.start(0, gone);
    };
    const line = {
      at, end, get over() { return over; }, get time() { return source ? ctx.currentTime - began : gone; },
      /** On to beat `n`, if it is not there already. */
      to(n) { if (!over && at[n] !== undefined && Math.abs(line.time - at[n]) > 0.12) play(at[n]); },
      hold(on) { if (on) { gone = line.time; quiet(); } else play(gone); },
      stop() { if (over) return; gone = line.time; over = true; quiet(); level.disconnect(); side.disconnect(); going.delete(line); after(); },
    };
    going.add(line); play(0); return line;
  }

  void open().then((b) => { if (Object.values(b)[0]?.in) void packed(0).catch(() => {}); });
  const voice = {
    async expect(lines) { await open(); for (const [who, words] of lines) { const key = keyOf(who, words); if (book[key]) void fetched(key); } },
    /** The line, ready to be said, or null if it is not to be had: { at, end, begin() }. */
    async ready(who, words) {
      if (ctx.state !== 'running' || !aloud(words)) return null;
      let bell;
      const late = new Promise((r) => { bell = setTimeout(() => r(null), PATIENCE); });
      const line = (async () => {
        await open(); const key = keyOf(who, words), b = book[key], buffer = b && await fetched(key);
        return buffer ? { ...b, begin() { scene?.stop(); duck(true); const mine = start(buffer, b, { over: () => { if (scene === mine) { scene = null; duck(false); } } }); scene = mine; return mine; } } : null;
      })();
      try { return await Promise.race([line, late]); } finally { clearTimeout(bell); }
    },
    shout(who, words, { gain = 1, pan = 0 } = {}) {
      if (!book) { void voice.expect([[who, words]]); return; }
      const key = keyOf(who, words), b = book[key], asked = ctx.currentTime;
      if (!b || gain <= 0.02 || going.size > 1) return;
      void fetched(key).then((buffer) => { if (buffer && ctx.currentTime - asked < 0.7 && going.size < 2) start(buffer, b, { gain, pan }); });
    },
    hush() { for (const l of [...going]) l.stop(); },
    /** The game is paused, or goes on. */
    hold(on) { held = on; for (const l of [...going]) l.hold(on); },
  };
  return voice;
}
