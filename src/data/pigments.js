/** The six pigments of sourcery, and what comes of laying one over another while it is still wet. */
export const PIGMENTS = {
  cad: { name: 'Cadmium', what: 'fire', color: '#cf3b2a', deep: '#8c1f1c', light: '#f59a4a', mark: '♨' },
  cer: { name: 'Cerulean', what: 'water and ice', color: '#2c6fb3', deep: '#1c4684', light: '#9fd0e6', mark: '❄' },
  gam: { name: 'Gamboge', what: 'lightning', color: '#e5a51d', deep: '#a86a12', light: '#ffe58a', mark: 'ϟ' },
  vir: { name: 'Viridian', what: 'growing things', color: '#3c8a5c', deep: '#1f5640', light: '#a9cf6e', mark: '❦' },
  pay: { name: 'Payne’s Gray', what: 'shadow', color: '#4a5368', deep: '#232838', light: '#9a94b8', mark: '☾' },
  tit: { name: 'Titanium White', what: 'light', color: '#f7f2e4', deep: '#d9b25a', light: '#ffffff', mark: '✶' },
};
export const PIGMENT_IDS = Object.keys(PIGMENTS);
const key = (a, b) => [a, b].sort().join('+');
/** Mixtures: `pow` the extra damage (a share of the hit's), `soak` how wet it leaves them, `status` what it does, `heal` what it gives back. */
export const MIXES = {
  [key('cad', 'cer')]: { id: 'violet', name: 'Violet Bruise', color: '#7a4a9a', pow: 0.6, soak: 24, status: { id: 'sunder', turns: 3 }, note: 'Fire over water: the washes run together and the armor gives.' },
  [key('cad', 'gam')]: { id: 'orange', name: 'Orange Blaze', color: '#e8782a', pow: 1.0, soak: 20, status: { id: 'burn', turns: 3 }, note: 'Fire over lightning: it all goes up at once.' },
  [key('cer', 'gam')]: { id: 'green', name: 'Short Circuit', color: '#5a9a4a', pow: 0.7, soak: 26, status: { id: 'shock', turns: 2 }, note: 'Lightning in water: everything stops.' },
  [key('cer', 'vir')]: { id: 'teal', name: 'Teal Bloom', color: '#3a9a94', pow: 0.3, soak: 18, heal: 0.09, note: 'Water on growing things: the party drinks too.' },
  [key('gam', 'vir')]: { id: 'lime', name: 'Overgrowth', color: '#a8b83a', pow: 0.5, soak: 22, status: { id: 'root', turns: 2 }, note: 'Lightning wakes the seeds. They hold on.' },
  [key('cad', 'vir')]: { id: 'umber', name: 'Burnt Umber', color: '#7a4a30', pow: 0.6, soak: 20, status: { id: 'glare', turns: 3 }, note: 'Fire in the green wood: smoke in everybody’s eyes.' },
  [key('pay', 'tit')]: { id: 'gray', name: 'Middle Gray', color: '#8f8f98', pow: 0.5, soak: 24, status: { id: 'hush', turns: 2 }, note: 'Light and dark cancel, and nobody can cast in it.' },
  [key('cad', 'pay')]: { id: 'shade', name: 'Deep Madder', color: '#6a2434', pow: 0.6, soak: 16, status: { id: 'weaken', turns: 3 }, note: 'Shadow over fire: the strength goes out of them.' },
  [key('cer', 'pay')]: { id: 'shade', name: 'Indigo Deep', color: '#26315c', pow: 0.6, soak: 18, status: { id: 'chill', turns: 3 }, note: 'Shadow over water: the cold gets in.' },
  [key('gam', 'pay')]: { id: 'shade', name: 'Raw Umber', color: '#5c4a26', pow: 0.6, soak: 16, status: { id: 'sunder', turns: 3 }, note: 'Shadow over lightning: a dull, bruised yellow.' },
  [key('vir', 'pay')]: { id: 'shade', name: 'Hooker’s Dark', color: '#2a4030', pow: 0.6, soak: 16, status: { id: 'root', turns: 2 }, note: 'Shadow in the leaves: the wood closes.' },
  [key('cad', 'tit')]: { id: 'tint', name: 'Rose Lift', color: '#f0a8a0', pow: 0.5, soak: 18, mp: 0.06, note: 'White lifts the red: some of the pigment comes back.' },
  [key('cer', 'tit')]: { id: 'tint', name: 'Sky Lift', color: '#b4d4ea', pow: 0.5, soak: 18, mp: 0.06, note: 'White lifts the blue: some of the pigment comes back.' },
  [key('gam', 'tit')]: { id: 'tint', name: 'Naples Lift', color: '#f6e0a0', pow: 0.5, soak: 18, mp: 0.06, note: 'White lifts the yellow: some of the pigment comes back.' },
  [key('vir', 'tit')]: { id: 'tint', name: 'Celadon Lift', color: '#bcdcc0', pow: 0.4, soak: 16, heal: 0.06, mp: 0.03, note: 'White lifts the green, and something in you with it.' },
};
export const mixOf = (a, b) => (a && b && a !== b ? MIXES[key(a, b)] ?? null : null);

/** States: `good` ones are kept, the others cured. `tick` runs at the start of the bearer's turn. */
export const STATUSES = {
  burn: { name: 'Burning', mark: '♨', color: '#cf3b2a', note: 'Loses health each turn.' }, slop: { name: 'Slopped', mark: '≋', color: '#8a8a4a', note: 'Loses health each turn, and healing helps less.' }, chill: { name: 'Chilled', mark: '❄', color: '#4a8ac0', note: 'Slower.' }, shock: { name: 'Shorted', mark: 'ϟ', color: '#d9a020', note: 'May lose a turn.' }, root: { name: 'Rooted', mark: '⚘', color: '#4a8a5c', note: 'Much slower.' },
  sunder: { name: 'Sundered', mark: '⛉', color: '#7a4a9a', note: 'Defenses down.' }, weaken: { name: 'Weakened', mark: '↓', color: '#7a3a4a', note: 'Hits less hard.' }, glare: { name: 'Glared', mark: '✺', color: '#b09a5a', note: 'Often misses.' }, hush: { name: 'Hushed', mark: '∅', color: '#7a7a8a', note: 'Cannot cast.' }, doubt: { name: 'Prompted', mark: '?', color: '#6a9a3a', note: 'Does what it was told, by somebody else.' }, stun: { name: 'Halted', mark: '■', color: '#5a5a6a', note: 'Loses the next turn.' }, marked: { name: 'Blamed', mark: '◎', color: '#c8412f', note: 'Takes a third more from everyone.' }, throttle: { name: 'Throttled', mark: '⧗', color: '#8a6a3a', note: 'Waits twice as long after acting.' },
  might: { good: true, name: 'Emboldened', mark: '↑', color: '#c8602a', note: 'Hits harder.' }, ward: { good: true, name: 'Warded', mark: '⛨', color: '#4a7ab0', note: 'Takes less.' }, haste: { good: true, name: 'Hastened', mark: '»', color: '#d9a020', note: 'Faster.' }, regen: { good: true, name: 'Mending', mark: '✚', color: '#4a9a6a', note: 'Heals each turn.' }, veil: { good: true, name: 'Veiled', mark: '◌', color: '#8a7ab0', note: 'Often missed.' }, focus: { good: true, name: 'Focused', mark: '◉', color: '#3a6ab0', note: 'The next spell lands half again as hard.' }, cover: { good: true, name: 'Handling', mark: '⛫', color: '#8a8f9c', note: 'Takes the blows meant for others, and answers them.' }, shell: { good: true, name: 'Sandboxed', mark: '▢', color: '#b09a6a', note: 'A box between them and harm.' }, nines: { good: true, name: 'Five Nines', mark: '◈', color: '#d9b25a', note: 'Gets up again, once.' },
};
