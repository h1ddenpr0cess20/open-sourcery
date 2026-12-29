/**
 * The dub: everything said in the game, by ElevenLabs, into public/voices.
 *
 *   node scripts/dub.mjs --dry                    what is new or changed, and about how many credits
 *   node scripts/dub.mjs                          make that, and no more
 *   node scripts/dub.mjs --only ann,bob           some of them; --match 'beans' only lines with that in them; --keys a,b only those
 *   node scripts/dub.mjs --again --keys a         another take, whether it has changed or not
 *   node scripts/dub.mjs --press                  the post-processing over again, from the recordings: no credits
 *   node scripts/dub.mjs --audition ann           the voices that might do for Ann, saying her lines
 *   node scripts/dub.mjs --lines                  write .dub/lines.json, for dubcheck.py
 *
 * Needs Node 22 and ffmpeg. The key is only read from ELEVENLABS_API_KEY.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { CAST } from './dub/cast.mjs';
import { beatTimes, direct, gain, isLoud, trim } from './dub/direct.mjs';
import { everyLine } from './dub/lines.mjs';

const flag = { type: 'boolean' }, text = { type: 'string' };
const { values: o } = parseArgs({ options: { dry: flag, again: flag, press: flag, lines: flag, audition: text, only: text, match: text, keys: text, jobs: { type: 'string', default: '3' } } });

const MODEL = 'eleven_v4', API = 'https://api.elevenlabs.io/v1/text-to-speech', KEY = process.env.ELEVENLABS_API_KEY;
const RATE = 44100, TRIES = 5;
/** Credits per character of what is sent, directions included, as billed in December 2026. Check it against `spent` after the first few lines. */
const CREDITS = 0.22;
/** What the game plays. `book.json` says of each line when its beats begin and when it ends. */
const OUT = fileURLToPath(new URL(process.env.DUB_OUT ?? '../public/voices/', import.meta.url)), BOOK = `${OUT}book.json`;
/** The recordings as they came: key.mp3, key.json (when each letter is said), and key.dry.wav if the room has been taken out of it. Not in the repository, but keep a copy: they cost money. */
const RAW = fileURLToPath(new URL(process.env.DUB_RAW ?? '../.dub/', import.meta.url));

/** Rumble and mud out, a little presence, esses held down, quiet ends brought up. A shout is thinner and tighter. No reverb or echo: a room belongs to the game, not to the file. */
const SOUND = {
  said: 'highpass=f=75,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=4200:t=q:w=1.2:g=1.5,deesser=i=0.35,acompressor=threshold=-24dB:ratio=2.5:attack=8:release=140',
  shouted: 'highpass=f=130,equalizer=f=300:t=q:w=1:g=-2.5,equalizer=f=2800:t=q:w=1.2:g=2,deesser=i=0.35,acompressor=threshold=-26dB:ratio=4:attack=4:release=90',
};

let spent = 0;
const sum = (list) => list.reduce((a, b) => a + b, 0), pause = (ms) => new Promise((r) => setTimeout(r, ms));
const PCM = ['-f', 's16le', '-ar', `${RATE}`, '-ac', '1'];
const samples = (b) => new Int16Array(new Uint8Array(b.subarray(0, b.length & ~1)).buffer), bytes = (pcm) => Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
const ffmpeg = (args, input) => new Promise((done, fail) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args]), out = [];
  let why = '';
  p.stdout.on('data', (x) => out.push(x)); p.stderr.on('data', (x) => { why += x; }); p.stdin.on('error', () => {}); p.on('error', fail);
  p.on('close', (code) => (code ? fail(new Error(`ffmpeg: ${why}`)) : done(Buffer.concat(out))));
  p.stdin.end(input);
});

/** One take, kept as it came. */
async function record(d, file) {
  if (!d.voice) throw new Error('No voice has been chosen (cast.mjs)');
  for (let n = 1; ; n++) {
    let why, final = false;
    try {
      const r = await fetch(`${API}/${d.voice}/with-timestamps?output_format=mp3_44100_128`, {
        method: 'POST', headers: { 'xi-api-key': KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(90000),
        body: JSON.stringify({ text: d.text, model_id: MODEL, voice_settings: { stability: d.steady, similarity_boost: 0.75 } }),
      });
      if (r.ok) {
        spent += +(r.headers.get('character-cost') ?? 0);
        const { audio_base64: mp3, alignment: a } = await r.json();
        const timed = a?.characters.join('') === d.text;
        // (A take costs the same whether or not its times are any good, so it is not thrown away and asked for again.)
        if (!timed) console.warn(`The times are not for these words, so its beats are guessed: ${d.text}`);
        await rm(`${file}.dry.wav`, { force: true });
        await writeFile(`${file}.mp3`, Buffer.from(mp3, 'base64'));
        await writeFile(`${file}.json`, JSON.stringify({ text: d.text, letters: timed ? a.character_start_times_seconds : null }));
        return;
      }
      why = new Error(`${r.status} ${(await r.text()).slice(0, 300)}`); final = r.status < 500 && ![409, 429].includes(r.status);
    } catch (e) { why = e; }
    if (final || n >= TRIES) throw why;
    await pause(1000 * 2 ** n + Math.random() * 500);
  }
}

/** A recording made fit to be heard, and its entry in the book. */
async function press(line, d, from, to) {
  const was = JSON.parse(await readFile(`${from}.json`, 'utf8'));
  if (was.text !== d.text) throw new Error('What was recorded is not what it says now: make it again without --press');
  const source = existsSync(`${from}.dry.wav`) ? `${from}.dry.wav` : `${from}.mp3`, loudly = isLoud(line);
  const { pcm, cut } = trim(samples(await ffmpeg(['-i', source, ...PCM, '-'])), RATE), long = pcm.length / RATE;
  const filters = [CAST[line.as ?? line.who].sound, SOUND[loudly ? 'shouted' : 'said']].filter(Boolean).join(',');
  const done = samples(await ffmpeg([...PCM, '-i', '-', '-af', filters, ...PCM, '-'], bytes(pcm)));
  await ffmpeg([...PCM, '-i', '-', '-af', `volume=${gain(done, RATE, loudly).toFixed(3)},alimiter=limit=0.89:level=0:latency=1`, '-ar', `${RATE}`, '-b:a', '64k', to], bytes(done));
  const letters = was.letters ?? Array.from({ length: d.text.length }, (_, i) => cut + (i / d.text.length) * long);
  return { at: beatTimes(d.starts, letters, cut, long).map((t) => +t.toFixed(2)), end: +long.toFixed(2) };
}

function ready() {
  if (!KEY && !o.press) throw new Error('ELEVENLABS_API_KEY is not set');
  if (spawnSync('ffmpeg', ['-version']).error) throw new Error('ffmpeg is not installed');
}
/** A few at a time. If the first three all fail it is not the lines, and it stops. */
async function each(list, f) {
  const left = [...list], bad = [];
  let n = 0;
  await Promise.all(Array.from({ length: Math.min(+o.jobs, list.length) }, async () => {
    for (let x = left.shift(); x; x = left.shift()) {
      try { await f(x); } catch (e) { bad.push([x, e.message]); if (bad.length >= 3 && bad.length > n) left.length = 0; }
      if (++n % 50 === 0) console.log(`${n} of ${list.length}`);
    }
  }));
  for (const [l, why] of bad) console.error(`${l.key}  "${l.words}"\n    ${why}`);
  if (bad.length) process.exitCode = 1;
}

async function dub(lines, all) {
  const book = JSON.parse(await readFile(BOOK, 'utf8').catch(() => '{}')), there = new Set(await readdir(OUT).catch(() => [])), jobs = [];
  for (const l of lines) {
    const d = direct(l), made = createHash('sha256').update(JSON.stringify([MODEL, d, l.beats])).digest('hex').slice(0, 10);
    if (o.press || o.again || book[l.key]?.made !== made || !there.has(`${l.key}.mp3`)) jobs.push({ ...l, d, made });
  }
  jobs.sort((a, b) => (a.as ?? a.who).localeCompare(b.as ?? b.who));
  console.log(`${lines.length} lines, ${jobs.length} to ${o.press ? 'press' : 'make'}: about ${o.press ? 0 : Math.round(sum(jobs.map((j) => j.d.text.length)) * CREDITS)} credits`);
  if (o.dry) { for (const j of jobs) console.log(`${(j.as ?? j.who).padEnd(12)} ${j.d.text}`); return; }
  ready(); await mkdir(OUT, { recursive: true }); await mkdir(RAW, { recursive: true });
  // The book is kept up as it goes, so that a run that is stopped goes on from there.
  let writing = Promise.resolve(), done = 0;
  const save = () => (writing = writing.then(() => writeFile(BOOK, `{\n${Object.keys(book).sort().map((k) => `${JSON.stringify(k)}: ${JSON.stringify(book[k])}`).join(',\n')}\n}\n`)));
  await each(jobs, async (j) => {
    if (!o.press) await record(j.d, RAW + j.key);
    book[j.key] = { ...await press(j, j.d, RAW + j.key, `${OUT}${j.key}.mp3`), made: j.made }; done++; await save();
  });
  // What nobody says any more goes from the game; its recording stays in RAW.
  const wanted = new Set(all.map((l) => l.key));
  for (const k of Object.keys(book)) if (!wanted.has(k)) { delete book[k]; await rm(`${OUT}${k}.mp3`, { force: true }); }
  await save();
  console.log(`${done} made for ${spent} credits, ${jobs.length - done} not; ${Object.keys(book).length} in the book, ${(sum(Object.values(book).map((b) => b.end)) / 60).toFixed(1)} minutes`);
}

/** Each candidate says the same three lines, one after another, in a file of their own: auditions/who/name.mp3. */
async function audition(who) {
  const c = CAST[who];
  if (!c) throw new Error(`Nobody is called ${who}`);
  ready(); const out = `auditions/${who}`; await mkdir(out, { recursive: true }); await mkdir(RAW, { recursive: true });
  const mine = everyLine().filter((l) => (l.as ?? l.who) === who).sort((a, b) => isLoud(a) - isLoud(b) || b.words.length - a.words.length);
  const few = [...new Set([mine[0], mine[mine.length >> 2], mine[mine.length >> 1]])].filter(Boolean);
  const voices = [[c.name, c.voice], ...Object.entries(c.others ?? {})].filter(([, v]) => v);
  await each(voices.map(([name, voice]) => ({ key: voice, words: name, name, voice })), async ({ name, voice }) => {
    const takes = [];
    for (const [i, l] of few.entries()) { const d = { ...direct(l), voice }, raw = `${RAW}try-${voice}-${i}`; await record(d, raw); await press(l, d, raw, `${raw}.pressed.mp3`); takes.push(`${raw}.pressed.mp3`); }
    const file = `${out}/${name.replace(/[^\w-]+/g, '_') || voice}.mp3`;
    await ffmpeg([...takes.flatMap((t) => ['-i', t]), '-filter_complex', `${takes.map((_, i) => `[${i}:a]apad=pad_dur=0.6[a${i}]`).join(';')};${takes.map((_, i) => `[a${i}]`).join('')}concat=n=${takes.length}:v=0:a=1`, '-b:a', '128k', file]);
    console.log(`${file}  ${voice}`);
  });
  console.log(`${spent} credits`);
}

const all = everyLine();
if (o.lines) { await mkdir(RAW, { recursive: true }); await writeFile(`${RAW}lines.json`, JSON.stringify(all.map((l) => ({ ...l, sent: direct(l).text, loud: isLoud(l) })))); console.log(`${all.length} lines in ${RAW}lines.json`); }
else if (o.audition) await audition(o.audition);
else {
  const who = o.only?.split(','), keys = o.keys?.split(',');
  await dub(all.filter((l) => (!who || who.includes(l.as ?? l.who)) && (!keys || keys.includes(l.key)) && (!o.match || l.words.toLowerCase().includes(o.match.toLowerCase()))), all);
}
