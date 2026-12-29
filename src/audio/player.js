/** Works the instruments out beside the game (a worker), so that no frame ever waits for one. */
import { box } from 'madness-engine/audio/synth';
import { hall, make, WOOD } from './instruments.js';

self.onmessage = ({ data: { rate, key, inst, m, take, long } }) => {
  const channels = inst === 'hall' ? hall(rate) : inst === 'wood' ? [box(rate, WOOD[m], { seed: 3 })] : [make(rate, inst, m, take, long)];
  self.postMessage({ key, channels }, channels.map((d) => d.buffer));
};
