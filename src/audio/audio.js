/** Everything one hears, made on the spot: plucked strings, a flute, bowed strings, bells, a choir, drums, and the noises paint makes. The strings, bells, voices, drums and the room are the engine's (audio/instruments.js); until they have been worked out, and wherever they can't be, simpler ones stand in. */
import { has, STEP, TAKES } from './instruments.js';
import { speaker } from './key.js';
import { SCALES, SONGS } from './songs.js';
import { createVoice } from './voice.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
/** Reads a tune (audio/songs.js) into [beat, degree, length], and how long it is. */
export function read(tune) {
  const out = []; let at = 0;
  for (const w of tune.replace(/\|/g, ' ').split(/\s+/).filter(Boolean)) { const [n, d] = w.split(':'), long = d === undefined ? 1 : +d; if (!(long > 0)) throw new Error(`a note without a length: ${w}`); if (n !== '-') { if (n[0] === '@') out.push([at, n, long]); else { const m = /^([#b]?)(\d+)([',]*)$/.exec(n); if (!m) throw new Error(`not a note: ${w}`); const oct = [...m[3]].reduce((s, c) => s + (c === "'" ? 1 : -1), 0); out.push([at, { deg: +m[2] - 1 + oct * 7, sharp: m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0 }, long]); } } at += long; }
  return { notes: out, long: Math.round(at * 1000) / 1000 };
}
export const pitch = (key, scale, deg, sharp = 0) => { const S = SCALES[scale], o = Math.floor(deg / 7), step = ((deg % 7) + 7) % 7; const s = S[step]; return key + o * 12 + (sharp === 1 && SCALES[scale] !== SCALES.major && step === 6 && s === 11 ? 11 : s + sharp); };

/** Where each of them sits, left to right. */
const SEAT = { pluck: -0.28, harp: 0.3, low: -0.08, bass: 0, flute: 0.16, reed: -0.2, fiddle: -0.24, cello: 0.24, strings: 0.1, horn: 0.2, snare: 0.06, tap: 0.26 };
/** What each is heard through, and how loud it is beside what stood in for it. */
const BODY = { pluck: 'lute', harp: 'lute', low: 'lute', bass: 'bass', fiddle: 'fiddle', cello: 'cello', strings: 'cello' };
const LOUD = { pluck: 1.12, harp: 0.65, low: 1.75, bass: 3.6, choir: 1.05, bell: 0.8, drum: 1.6, snare: 0.45, tap: 2 };

export class Audio {
  constructor() { this.volume = { music: 0.7, sound: 0.8, voice: 0.9 }; this.under = false; this.song = null; this.wanted = null; this.voices = 0; }
  /** Only a gesture may start it. */
  start() {
    if (this.c) { this.c.resume?.(); return; } const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!AC) return; try { this.c = new AC(); } catch { return; }
    const c = this.c; this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 5; this.out.connect(c.destination); this.music = c.createGain(); this.fx = c.createGain(); this.music.connect(this.out); this.fx.connect(this.out);
    const long = 2.6, n = Math.floor(c.sampleRate * long), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.45 * t); d[i] = lp * (1 - t) ** 3.2; } } this.verb = c.createConvolver(); this.verb.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.55; this.verb.connect(wet); wet.connect(this.out);
    this.musicVerb = c.createGain(); this.musicVerb.gain.value = 0.42; this.music.connect(this.musicVerb); this.musicVerb.connect(this.verb); this.fxVerb = c.createGain(); this.fxVerb.gain.value = 0.3; this.fx.connect(this.fxVerb); this.fxVerb.connect(this.verb);
    const w = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = w.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.white = w; this.strings = new Map(); this.hire(); this.speech = c.createGain(); this.speech.connect(c.destination); this.voice = createVoice({ ctx: c, out: this.speech, from: `${import.meta.env?.BASE_URL ?? '/'}voices/`, duck: (on) => { this.under = on; this.level(); } }); this.level(); if (this.wanted) { const s = this.wanted; this.wanted = null; this.play(s); } this.timer = setInterval(() => this.ahead(), 110);
  }
  level() { if (!this.c) return; this.music.gain.setTargetAtTime(this.volume.music * (this.under ? 0.17 : 0.42), this.c.currentTime, this.under ? 0.1 : 0.45); this.speech.gain.setTargetAtTime(this.volume.voice, this.c.currentTime, 0.05); this.fx.gain.setTargetAtTime(this.volume.sound * 1.7, this.c.currentTime, 0.05); }
  /** The recording of `who` saying `words`, ready to begin, or null: nobody ever waits long for one. */
  async spoken(who, words) { return this.c && this.volume.voice > 0 ? this.voice.ready(who, words) : null; }
  /** These are about to be said: [[who, words], ...]. */
  expect(lines) { if (this.c && this.volume.voice > 0) void this.voice.expect(lines); }
  /** Called out in the middle of a fight. */
  shout(id, words) { if (this.c && this.volume.voice > 0) this.voice.shout(speaker(id), words); }
  /** Sends for the band. */
  hire() {
    this.made = new Map(); this.seats = new WeakMap(); this.turn = 0; try { this.player = new Worker(new URL('./player.js', import.meta.url), { type: 'module' }); } catch { this.player = null; return; }
    this.player.onerror = () => { this.player = null; };
    this.player.onmessage = ({ data: { key, channels } }) => { const b = this.c.createBuffer(channels.length, channels[0].length, this.c.sampleRate); channels.forEach((d, i) => b.copyToChannel(d, i)); this.made.set(key, b); if (key === 'hall') this.verb.buffer = b; };
    this.send('hall', { inst: 'hall' }); for (const m of ['lute', 'bass', 'fiddle', 'cello']) this.send(m, { inst: 'wood', m }); for (const inst of ['drum', 'snare', 'tap']) for (let take = 0; take < TAKES[inst]; take++) this.send(`${inst}/0/${take}`, { inst, m: 0, take });
  }
  /** Something the band has worked out, or null (and then it is asked for). */
  send(key, what) { const b = this.made.get(key); if (b !== undefined) return b; if (this.player) { this.made.set(key, null); this.player.postMessage({ rate: this.c.sampleRate, key, ...what }); } return null; }
  /** Its place in the room, and the wood around it, on the way to `to`. */
  seat(inst, to) {
    let all = this.seats.get(to); if (!all) this.seats.set(to, (all = {})); const wood = BODY[inst] ? this.made.get(BODY[inst]) : null, had = all[inst]; if (had && (had.wood || !wood)) return had.in;
    const side = this.c.createStereoPanner(); side.pan.value = to === this.fx ? 0 : SEAT[inst] ?? 0; side.connect(to); let head = side; if (wood) { head = this.c.createConvolver(); head.normalize = false; head.buffer = wood; head.connect(side); } all[inst] = { in: head, wood: !!wood }; return head;
  }
  /** Plays `inst` as the band has it. False if they haven't yet. */
  band(inst, m, t, d, v, to) {
    const sung = inst === 'choir', base = sung ? m : inst === 'bell' ? m : Math.round(m / STEP) * STEP, long = sung ? Math.ceil(d * 4) / 4 : 0, take = this.turn++ % TAKES[inst], b = this.send(`${inst}/${base}/${sung ? long : take}`, { inst, m: base, take, long }); if (!b) return false;
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), loud = v * LOUD[inst], off = sung ? 0.35 : 0.05; s.buffer = b; s.playbackRate.value = 2 ** ((m - base) / 12); g.gain.setValueAtTime(loud, t); s.connect(g); g.connect(this.seat(inst, to)); s.start(t); if (sung || inst === 'low' || inst === 'bass') { g.gain.setTargetAtTime(0, t + d, off); s.stop(t + d + off * 7); } return true;
  }
  /** A plucked string at one pitch, worked out once (Karplus and Strong's). */
  string(m, bright) {
    const base = Math.round(m / 5) * 5, key = `${base}/${bright}`; let b = this.strings.get(key); if (!b) { const c = this.c, sr = c.sampleRate, p = sr / hz(base), N = Math.floor(p), long = bright > 0.6 ? 2.4 : 1.7, n = Math.floor(sr * long); b = c.createBuffer(1, n, sr); const d = b.getChannelData(0), ring = new Float32Array(N + 1); let lp = 0; for (let i = 0; i <= N; i++) { lp += ((Math.random() * 2 - 1) - lp) * bright; ring[i] = lp * Math.sin((Math.PI * i) / N) ** 0.3; } let k = 0, peak = 0; const keep = Math.min(0.9985, 0.988 + base * 0.00006 + bright * 0.006); for (let i = 0; i < n; i++) { const a = ring[k], e = ring[(k + 1) % N]; d[i] = a; ring[k] = (a * 0.5 + e * 0.5) * keep; k = (k + 1) % N; peak = Math.max(peak, Math.abs(a)); } for (let i = 0; i < n; i++) d[i] = (d[i] / peak) * Math.min(1, (n - i) / (sr * 0.1)); b.base = base; b.tune = hz(base) / (sr / N); this.strings.set(key, b); }
    return [b, (hz(m) / hz(b.base)) * b.tune];
  }
  gain(t, a, peak, hold, off, to) { const g = this.c.createGain(), p = g.gain; p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(peak, t + a); p.setValueAtTime(peak, t + Math.max(a, hold)); p.exponentialRampToValueAtTime(0.0001, t + Math.max(a, hold) + off); g.connect(to); return g; }
  osc(type, f, t, end, to, cents = 0) { const o = this.c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = cents; o.connect(to); o.start(t); o.stop(end); return o; }
  filter(type, f, q, to) { const n = this.c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; }
  noise(t, long, to, rate = 1) { const s = this.c.createBufferSource(); s.buffer = this.white; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, Math.random()); s.stop(t + long); return s; }

  /** One note of `inst` at `m` (a key's number) from time `t` for `d` seconds. */
  note(inst, m, t, d, v, to = this.music) {
    if (this.player && has(inst) && this.band(inst, m, t, d, v, to)) { if (inst !== 'bass' || d < 0.9) return; v *= 0.85; } // (A plucked bass dies away: a long note is held up from below.)
    to = this.seat(inst, to);
    const c = this.c, f = hz(m), end = t + d;
    switch (inst) {
      case 'pluck': case 'harp': case 'low': { const [b, r] = this.string(m, inst === 'harp' ? 0.85 : inst === 'low' ? 0.28 : 0.5), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = v * (inst === 'low' ? 1.5 : 1.15); s.connect(g); g.connect(to); s.start(t); if (inst === 'low') { g.gain.setTargetAtTime(0, end + 0.02, 0.05); s.stop(end + 0.4); } return; }
      case 'flute': { const g = this.gain(t, 0.05, v, d - 0.03, 0.16, to), o = this.osc('sine', f, t, end + 0.3, g), h = c.createGain(); h.gain.value = 0.22; h.connect(g); this.osc('triangle', f * 2, t, end + 0.3, h); if (d > 0.3) { const w = c.createGain(); w.gain.setValueAtTime(0, t); w.gain.linearRampToValueAtTime(9, t + Math.min(d, 0.5)); w.connect(o.detune); this.osc('sine', 5.1, t, end + 0.3, w); } const n = c.createGain(); n.gain.value = v * 0.13; n.connect(g); this.noise(t, d + 0.1, this.filter('bandpass', f * 2, 3, n)); return; }
      case 'reed': { const g = this.gain(t, 0.04, v * 0.75, d - 0.03, 0.12, to), k = this.filter('lowpass', Math.min(5200, f * 5), 1.6, g); this.osc('square', f, t, end + 0.2, k, -3); const o = this.osc('sawtooth', f, t, end + 0.2, k, 4); if (d > 0.35) { const w = c.createGain(); w.gain.value = 8; w.connect(o.detune); this.osc('sine', 5.6, t, end + 0.2, w); } return; }
      case 'fiddle': { const g = this.gain(t, 0.07, v * 0.9, d - 0.02, 0.18, to), k = this.filter('lowpass', Math.min(6500, 1300 + f * 3), 0.8, g), a = this.osc('sawtooth', f, t, end + 0.3, k, -5), b = this.osc('sawtooth', f, t, end + 0.3, k, 6), w = c.createGain(); w.gain.setValueAtTime(0, t); w.gain.linearRampToValueAtTime(12, t + 0.35); w.connect(a.detune); w.connect(b.detune); this.osc('sine', 5.8, t, end + 0.3, w); return; }
      case 'cello': { const g = this.gain(t, 0.14, v, d - 0.05, 0.4, to), k = this.filter('lowpass', 900, 0.7, g); this.osc('sawtooth', f, t, end + 0.6, k, -4); this.osc('sawtooth', f, t, end + 0.6, k, 5); return; }
      case 'strings': { const g = this.gain(t, Math.min(0.6, d * 0.35), v * 0.62, d - 0.05, 0.7, to), k = this.filter('lowpass', 1500, 0.5, g); this.osc('sawtooth', f, t, end + 0.9, k, -9); this.osc('sawtooth', f, t, end + 0.9, k, 8); return; }
      case 'horn': { const g = this.gain(t, 0.06, v, d - 0.04, 0.2, to), k = this.filter('lowpass', 500, 0.9, g); k.frequency.setValueAtTime(420, t); k.frequency.linearRampToValueAtTime(1500 + f, t + 0.10); k.frequency.linearRampToValueAtTime(900 + f, end); this.osc('sawtooth', f, t, end + 0.3, k, -4); this.osc('sawtooth', f, t, end + 0.3, k, 4); return; }
      case 'choir': { const g = this.gain(t, 0.22, v, d - 0.05, 0.5, to); for (const [F, q, a] of [[620, 5, 1], [1050, 7, 0.6], [2600, 9, 0.2]]) { const G = c.createGain(); G.gain.value = a * 1.6; G.connect(g); const k = this.filter('bandpass', F, q, G); this.osc('sawtooth', f, t, end + 0.6, k, -8 + F * 0.002); this.osc('sawtooth', f, t, end + 0.6, k, 7); } return; }
      case 'hum': { const g = this.gain(t, 0.8, v, d - 0.3, 1.0, to); this.osc('sine', f, t, end + 1.2, g); this.osc('triangle', f * 1.003, t, end + 1.2, g); const G = c.createGain(); G.gain.value = 0.15; G.connect(g); this.osc('sine', f * 3.01, t, end + 1.2, G); return; }
      case 'bell': { const g = this.gain(t, 0.004, v, 0.01, Math.max(1.2, Math.min(3.5, d + 1.0)), to), o = this.osc('sine', f, t, t + 4.5, g), w = c.createGain(); w.gain.setValueAtTime(f * 1.6, t); w.gain.exponentialRampToValueAtTime(1, t + 0.7); w.connect(o.frequency); this.osc('sine', f * 3.5, t, t + 1, w); return; }
      case 'bass': { const g = this.gain(t, 0.012, v, d * 0.7, 0.14, to), k = this.filter('lowpass', 520, 0.8, g); this.osc('triangle', f, t, end + 0.3, k); this.osc('sine', f, t, end + 0.3, k); return; }
      default: return;
    }
  }
  hit(kind, t, v, to = this.music) {
    const b = this.made.get(`${kind}/0/${this.turn++ % (TAKES[kind] ?? 1)}`); if (b) { const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; g.gain.value = v * LOUD[kind]; s.connect(g); g.connect(this.seat(kind, to)); s.start(t); return; }
    const c = this.c; if (kind === 'drum') { const g = this.gain(t, 0.002, v * 1.4, 0.02, 0.26, to), o = this.osc('sine', 130, t, t + 0.4, g); o.frequency.exponentialRampToValueAtTime(46, t + 0.14); this.noise(t, 0.03, this.filter('lowpass', 900, 0.7, this.gain(t, 0.001, v * 0.5, 0.005, 0.03, to))); }
    else if (kind === 'snare') { this.noise(t, 0.2, this.filter('bandpass', 1900, 0.6, this.gain(t, 0.001, v, 0.01, 0.13, to))); const o = this.osc('triangle', 210, t, t + 0.12, this.gain(t, 0.001, v * 0.5, 0.01, 0.07, to)); o.frequency.exponentialRampToValueAtTime(120, t + 0.08); }
    else if (kind === 'tap') this.noise(t, 0.06, this.filter('highpass', 5200, 0.7, this.gain(t, 0.001, v, 0.004, 0.04, to))); void c;
  }

  // ———————————————————————————————————————————————— songs
  /** Changes to song `name`, letting go of the last. */
  play(name) {
    if (this.song?.name === name || this.wanted === name && !this.c) return; if (!this.c) { this.wanted = name; return; } const t = this.c.currentTime; if (this.song) { const g = this.song.g; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.35); setTimeout(() => g.disconnect(), 2600); } this.song = null; const S = SONGS[name]; if (!S) return;
    const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.5); g.connect(this.music); const parts = S.parts.map((p) => ({ ...p, read: p.tune ? read(p.tune) : null })); this.song = { name, S, g, parts, bar: 0, at: t + 0.12 }; this.rehearse(this.song); this.ahead();
  }
  ahead() {
    const s = this.song; if (!s || this.c.state !== 'running') { if (s) s.at = Math.max(s.at, this.c.currentTime + 0.1); return; } if (s.at < this.c.currentTime - 0.2) s.at = this.c.currentTime + 0.05;
    while (s.at < this.c.currentTime + 1.3) { this.bar(s); s.bar++; s.at += (60 / s.S.bpm) * s.S.beat; }
  }
  /** Has every note of a song worked out before it is wanted, the first bars first. */
  rehearse(s) { if (!this.player) return; const note = this.note, hit = this.hit, bar = s.bar; this.note = (inst, m, t, d) => { if (!has(inst)) return; const sung = inst === 'choir', base = sung || inst === 'bell' ? m : Math.round(m / STEP) * STEP, long = Math.ceil(d * 4) / 4; for (let take = 0; take < TAKES[inst]; take++) this.send(`${inst}/${base}/${sung ? long : take}`, { inst, m: base, take, long }); }; this.hit = () => {}; const n = Math.max(s.S.chords.length, ...s.parts.map((p) => s.S.chords.length * (p.in?.length ?? 1)), ...s.parts.map((p) => Math.ceil((p.read?.long ?? 0) / s.S.beat))); for (s.bar = 0; s.bar < n; s.bar++) this.bar(s); s.bar = bar; this.note = note; this.hit = hit; }
  chord(S, bar) { const d = S.chords[bar % S.chords.length] - 1; return d > 4 ? d - 7 : d; }
  bar(s) {
    const { S } = s, b = 60 / S.bpm, n = S.chords.length, pass = Math.floor(s.bar / n), root = this.chord(S, s.bar), P = (deg, oct = 0, sharp = 0) => pitch(S.key + oct * 12, S.scale, deg, sharp), human = () => (Math.random() - 0.5) * 0.012;
    for (const p of s.parts) {
      if (p.in && !p.in[pass % p.in.length]) continue; const oct = p.oct ?? 0;
      if (p.pad) { for (const k of [0, 2, 4]) this.note(p.inst, P(root + k + (root + k > 5 ? -7 : 0), oct), s.at, S.beat * b, p.vel * 0.5, s.g); }
      else if (p.arp) { const tones = [0, 4, 7, 9, 11, 14]; p.arp.forEach((k, i) => { if (k < 0 || i >= S.beat * p.per) return; this.note(p.inst, P(root + (p.inst === 'low' ? [0, 2, 4, 7] : tones)[k], oct), s.at + (i / p.per) * b + human(), (1 / p.per) * b, p.vel * (i % p.per ? 0.78 : 1), s.g); }); }
      else if (p.beat) { [...p.beat].forEach((k, i) => { if (k !== '.' && i < S.beat * p.per) this.hit(p.inst, s.at + (i / p.per) * b + human() * 0.5, p.vel * (k === 'x' ? 1 : 0.6), s.g); }); }
      else { const L = p.read.long, from = (s.bar * S.beat) % L; for (const [at, d, long] of p.read.notes) for (let k = -L; k <= L; k += L) { const x = at + k - from; if (x < -1e-6 || x >= S.beat - 1e-6) continue; const m = typeof d === 'string' ? P(root + (d === '@fifth' ? 4 : 0), -2 + (p.inst === 'bass' && S.key < 56 ? 1 : 0)) : P(d.deg, oct, d.sharp); this.note(p.inst, m, s.at + x * b + human() * 0.5, long * b, p.vel, s.g); } }
    }
  }

  // ———————————————————————————————————————————————— noises
  sweep(t, long, v, f0, f1, { type = 'bandpass', q = 1.2, a = 0.05, rate = 1 } = {}) { const g = this.gain(t, a, v, long * 0.4, long * 0.6, this.fx), k = this.filter(type, f0, q, g); k.frequency.setValueAtTime(f0, t); k.frequency.exponentialRampToValueAtTime(f1, t + long); this.noise(t, long + 0.2, k, rate); }
  tone(t, m, long, v, type = 'sine', to = null) { const g = this.gain(t, 0.006, v, long * 0.3, long * 0.7, this.fx), o = this.osc(type, hz(m), t, t + long + 0.1, g); if (to) o.frequency.exponentialRampToValueAtTime(hz(to), t + long); }
  /** The noise a pigment makes going out (`big` for the great ones). */
  pigment(pig, t, big = false) {
    const v = big ? 0.5 : 0.32, L = big ? 1.5 : 0.7; switch (pig) {
      case 'cad': this.sweep(t, L, v, 300, 1700, { q: 0.6, a: 0.08 }); this.sweep(t + L * 0.35, L, v * 0.9, 900, 110, { type: 'lowpass', q: 1 }); for (let i = 0; i < (big ? 16 : 7); i++) this.hit('tap', t + 0.1 + Math.random() * L, 0.1 + Math.random() * 0.14, this.fx); return;
      case 'cer': this.sweep(t, L, v, 700, 2600, { q: 2, a: 0.15 }); this.sweep(t + L * 0.4, L * 1.1, v, 2400, 260, { q: 0.7 }); for (let i = 0; i < (big ? 14 : 6); i++) this.tone(t + 0.15 + Math.random() * L, 78 + Math.random() * 20, 0.07, 0.06, 'sine', 90 + Math.random() * 16); return;
      case 'gam': for (let i = 0; i < (big ? 9 : 4); i++) { const q = t + i * 0.055 + Math.random() * 0.03; this.sweep(q, 0.08, v, 4200, 900, { q: 0.8, a: 0.002 }); this.tone(q, 90 - i * 3, 0.06, 0.07, 'square', 50); } this.sweep(t + 0.24, L * 0.9, v * 0.9, 240, 60, { type: 'lowpass', a: 0.005 }); return;
      case 'vir': [0, 4, 7, 11, 14, 16].forEach((k, i) => this.note('pluck', 60 + k, t + i * 0.05, 0.3, 0.2, this.fx)); this.sweep(t, L, v * 0.6, 260, 900, { q: 3, a: 0.2, rate: 0.5 }); return;
      case 'pay': this.tone(t, 45, L * 1.3, v * 0.9, 'sine', 24); this.sweep(t, L, v * 0.7, 1200, 90, { type: 'lowpass', q: 4 }); return;
      case 'all': for (const [i, p] of ['cad', 'cer', 'gam', 'vir', 'tit'].entries()) this.pigment(p, t + i * 0.11, true); return;
      default: [0, 4, 7, 12, 16, 19].forEach((k, i) => this.note('bell', 72 + k, t + i * 0.045, 0.6, 0.10, this.fx)); this.sweep(t, L, v * 0.5, 2600, 7500, { q: 0.8, a: 0.2 });
    }
  }
  sound(name, arg) {
    if (name === 'shout') { this.shout(arg.id, arg.text); return; }
    if (!this.c || this.c.state !== 'running' || this.volume.sound <= 0) return; const t = this.c.currentTime + 0.005, n = (m, at = 0, d = 0.2, v = 0.16, i = 'bell') => this.note(i, m, t + at, d, v, this.fx);
    if (name.startsWith('voice:')) { const id = name.slice(6); let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997; const base = 52 + (h % 20), type = ['triangle', 'sine', 'square', 'triangle'][h % 4]; this.tone(t, base + Math.random() * 4, 0.045, type === 'square' ? 0.02 : 0.05, type); return; }
    switch (name) {
      case 'move': this.sweep(t, 0.05, 0.10, 2600, 3600, { q: 2, a: 0.004 }); return; case 'ok': n(76, 0, 0.1, 0.07); n(83, 0.05, 0.1, 0.07); return; case 'back': n(71, 0, 0.1, 0.06); return; case 'no': this.tone(t, 50, 0.12, 0.1, 'triangle', 46); return;
      case 'page': this.sweep(t, 0.16, 0.13, 1500, 5200, { q: 0.7, a: 0.03 }); return; case 'brush': this.sweep(t, 0.14, 0.09, 900 + Math.random() * 900, 2600, { q: 1.1, a: 0.03 }); return; case 'turn': n(69, 0, 0.1, 0.05); n(76, 0.07, 0.1, 0.05); return;
      case 'mark': n(74 + arg * 5, 0, 0.3, 0.14); return; case 'sigil': (arg > 1.4 ? [0, 4, 7, 12, 16] : arg > 1.2 ? [0, 4, 7, 12] : [0, 4, 7]).forEach((k, i) => n(69 + k, i * 0.05, 0.6, 0.12)); return;
      case 'cast': this.sweep(t, 0.55, 0.16, 500, 3000, { q: 2.5, a: 0.3 }); return; case 'go': if (arg.pig) this.pigment(arg.pig, t, (arg.pow ?? 1) > 2 || !!arg.summon); else if (arg.kind === 'phys') this.sweep(t + 0.18, 0.16, 0.26, 3000, 700, { q: 1.2, a: 0.01 }); else if (arg.kind === 'heal' || arg.kind === 'help') [0, 4, 7, 11, 14].forEach((k, i) => this.note('harp', 67 + k, t + i * 0.07, 0.6, 0.18, this.fx)); return;
      case 'hit': if (arg.pig) { this.sweep(t, 0.24, arg.weak ? 0.36 : 0.24, 1500, 200, { q: 0.7, a: 0.004 }); this.hit('drum', t, arg.crit ? 0.4 : 0.22, this.fx); } else { this.hit('snare', t, arg.crit ? 0.42 : 0.26, this.fx); this.hit('drum', t, 0.28, this.fx); if (arg.crit) this.tone(t, 88, 0.3, 0.06, 'triangle', 86); } return;
      case 'miss': this.sweep(t, 0.16, 0.14, 1200, 3600, { q: 1.4 }); return; case 'tick': this.sweep(t, 0.2, 0.14, 700, 300, { q: 1.5 }); return; case 'ko': this.sweep(t, 0.9, arg?.boss ? 0.45 : 0.24, 1300, 90, { type: 'lowpass', q: 1.5 }); if (arg?.side === 'party') this.tone(t, 60, 0.8, 0.12, 'triangle', 41); return;
      case 'raise': case 'good': [0, 5, 9, 12].forEach((k, i) => n(72 + k, i * 0.05, 0.3, 0.07)); return; case 'bad': this.tone(t, 63, 0.3, 0.07, 'triangle', 57); return; case 'soaked': this.sweep(t, 0.7, 0.42, 3000, 160, { q: 0.6, a: 0.004 }); this.hit('drum', t, 0.5, this.fx); n(57, 0, 0.8, 0.14); return;
      case 'phase': this.tone(t, 38, 1.4, 0.34, 'sawtooth', 30); this.sweep(t, 1.2, 0.3, 200, 1800, { q: 1 }); return; case 'join': this.sweep(t, 0.3, 0.2, 300, 1300); return; case 'coin': n(88, 0, 0.1, 0.09); n(95, 0.06, 0.3, 0.09); return; case 'item': this.sweep(t, 0.2, 0.14, 1800, 4200); n(79, 0.06, 0.2, 0.07); return;
      case 'step': this.sweep(t, 0.07, arg === 'water' ? 0.09 : 0.045, arg === 'stone' ? 900 : arg === 'water' ? 1800 : 420, arg === 'stone' ? 500 : 260, { q: 1, a: 0.004 }); return; case 'splash': this.sweep(t, 0.6, 0.3, 2600, 300, { q: 0.6, a: 0.01 }); return;
      case 'chest': [0, 4, 7, 12, 16].forEach((k, i) => this.note('harp', 62 + k, t + i * 0.07, 0.7, 0.24, this.fx)); return; case 'found': [0, 7, 12, 19].forEach((k, i) => n(74 + k, i * 0.09, 0.8, 0.10)); return; case 'save': [0, 2, 7, 9, 14].forEach((k, i) => n(69 + k, i * 0.12, 1, 0.11)); return; case 'level': [0, 4, 7, 12, 7, 12, 16].forEach((k, i) => this.note('harp', 62 + k, t + i * 0.08, 0.8, 0.26, this.fx)); return;
      case 'quest': [0, 7, 5, 12].forEach((k, i) => this.note('harp', 62 + k, t + i * 0.12, 0.8, 0.22, this.fx)); return; case 'buy': n(83, 0, 0.1, 0.08); n(88, 0.07, 0.2, 0.08); n(95, 0.14, 0.3, 0.06); return; case 'ambush': this.sweep(t, 0.7, 0.4, 260, 3800, { q: 0.7, a: 0.35 }); this.hit('drum', t + 0.5, 0.6, this.fx); return;
      case 'freed': [0, 4, 7, 12, 16, 19, 24].forEach((k, i) => { this.note('harp', 50 + k, t + i * 0.16, 1.4, 0.26, this.fx); n(74 + k, 0.5 + i * 0.16, 1.4, 0.07); }); this.sweep(t, 3.2, 0.22, 300, 5000, { q: 0.6, a: 1.4 }); return; case 'rest': [0, 4, 7, 11, 14].forEach((k, i) => this.note('harp', 65 + k, t + i * 0.22, 1.2, 0.18, this.fx)); return; default:
    }
  }
}
