/** Everyone with a name, and how they look. Bodies as in figures/cast.js. Foes who also talk (the Herald, the Coven…) borrow their bodies from data/foes.js with `foe`. */
const P = (name, note, look, o = {}) => ({ name, note, def: { rig: 'human', face: 'rosy', look, wear: [], ...o } });
const hair = (style) => ['hair', { style }];
export const PEOPLE = {
  bristle: { name: 'Bristle', hero: true }, nix: { name: 'Nix', hero: true }, patch: { name: 'Patch', hero: true }, kernel: { name: 'Kernel', hero: true },
  quant: { name: 'Quant', note: 'four bits', def: { rig: 'drop', look: { a: '#5ab0d8', b: '#e8f4fa', c: '#f0b840', eye: '#2a2a3a', glow: '#ffe890' }, scale: 0.55 } },
  // ——— Readme
  ida: P('Ida', 'Keeper of the Source Tree', { robe: '#7a5a8a', trim: '#e0c070', cloth: '#d8cce0', hair: '#d8d4cc' }, { wear: ['robe', 'shawl', hair('bun')], arms: 'staff:gleaner', carry: 'staff', build: [1, 0.94, 1.02] }),
  pim: P('Pim', 'age nine', { shirt: '#c8603a', trousers: '#5a6a4a', hair: '#8a4a22' }, { scale: 0.68, head: 1.16, wear: [hair('crop'), ['scarf', {}]] }),
  // ——— Corpus
  wayback: P('Miss Wayback', 'Librarian of Corpus', { robe: '#5a6a4a', shirt: '#f0e6d0', trim: '#a8743a', hair: '#8a8480' }, { wear: ['robe', 'belt', hair('bun'), 'glasses'] }),
  robots: { name: 'Robots.txt', note: 'a scarecrow' },
  // ——— Upstream
  ada: P('Ada', 'Maintains the Keystone', { shirt: '#4a6a5a', trousers: '#5a4a3a', trim: '#c8503a', hair: '#3a2a22', leather: '#6a4a30', skin: '#7a5238' }, { face: 'rosy', wear: ['vest', 'scarf', hair('crop'), 'glasses'] }),
  ours: P('Ours', 'a brother', { shirt: '#4a7ab0', trousers: '#4a4038', hair: '#c89a50' }, { face: 'shaven', wear: [hair('crop'), 'pads'] }),
  theirs: P('Theirs', 'the other brother', { shirt: '#b0603a', trousers: '#4a4038', hair: '#c89a50' }, { face: 'shaven', wear: [hair('crop'), 'pads'] }),
  citrine: { name: 'Madame Citrine', note: 'of the Contract Coven', foe: 'citrine1' }, smudge: { name: 'Sister Smudge', note: 'of the Contract Coven', foe: 'smudge1' }, retrograde: { name: 'Astrid Retrograde', note: 'of the Contract Coven', foe: 'retrograde1' },
  emperor: { name: 'The Emperor', note: 'sudo', def: { rig: 'penguin', scale: 1.5 } },
  // ——— Throttle
  carter: P('Wen', 'built a cart', { shirt: '#b08a3a', trousers: '#4a4a5a', hair: '#1f1a1a', leather: '#5a3a24' }, { face: 'shaven', scale: 0.93, wear: ['apron', hair('crop'), 'pads'] }),
  // ——— the Leaderboard
  elo: P('Elo', 'Umpire of the Arena', { robe: '#e8e0d0', shirt: '#e8e0d0', trim: '#3a3a4a', hair: '#b8b0a8', hat: '#3a3a4a' }, { face: 'beard', wear: ['robe', 'belt', 'cap'], arms: 'staff:order', carry: 'staff' }),
  bench: { name: 'The Benchmaxxer', note: 'First, in everything', foe: 'benchmaxxer' },
  clod: { name: 'Clod', note: 'a Model of House Anthropos', def: { rig: 'robot', look: { a: '#d08a64', b: '#f2e6d4', c: '#a85a3a', eye: '#4a3a34', glow: '#ffd9a0' }, scale: 0.8 } },
  // ——— Port Weighanchor
  halyard: P('Captain Halyard', 'Harbormaster', { shirt: '#2f4a6a', robe: '#2f4a6a', trousers: '#3a3a44', trim: '#d8b050', hair: '#e8e4dc', hat: '#2f4a6a', skin: '#a8744e' }, { face: 'beard', build: [1.1, 1, 1.1], wear: ['belt', ['cape', { long: 0.7 }], 'cap'] }),
  whale: { name: 'The Deepseeker', note: 'a whale', foe: 'whaletrial' },
  // ——— Quantum Pass
  envy: P('Madame Envy', 'the Shardsmith', { robe: '#2a2a2e', shirt: '#2a2a2e', trim: '#6ab82a', hair: '#3a3a46', gem: '#8ade3a', leather: '#1f1f22' }, { face: 'pale', wear: [['robe', {}], ['cape', { collar: true }], hair('bob'), ['pendant', { big: 0.04 }]] }),
  alma: P('Alma', 'herds llamas', { shirt: '#c04a5a', robe: '#c04a5a', trousers: '#5a4a3a', trim: '#e8b84a', hair: '#1f1a18', cloth: '#e08a3a', skin: '#a8704a' }, { wear: ['skirt', ['shawl', {}], hair('braid'), 'strawHat'] }),
  pivot: P('Baron Pivot', 'of House Metamorph', { robe: '#3a5ab0', shirt: '#e8e8f0', trousers: '#2a2a3a', trim: '#8ab0f0', hair: '#a07040', cloth: '#e8e8f0' }, { face: 'pale', wear: [['suit', { tails: true }], hair('crop'), ['cape', { collar: true }]] }),
  herdllama: { name: 'Llama', note: 'of the old herd', def: { rig: 'llama', scale: 0.95 } },
  // ——— Dry Creek
  marlo: P('Marlo', 'kept the well', { shirt: '#a85a3a', trousers: '#5a4a3a', hair: '#5a4a40', leather: '#5a3a24', skin: '#8a5a3c' }, { face: 'beard', wear: ['vest', 'strawHat'] }),
  tansy: P('Tansy', 'age eleven', { shirt: '#d8a83a', robe: '#d8a83a', trousers: '#6a5a4a', hair: '#2a1f1a', skin: '#8a5a3c' }, { scale: 0.74, head: 1.14, wear: ['skirt', hair('braid')] }),
  cinder: { name: 'Cinder Prompt', note: 'read it too', foe: 'cinder' },
  // ——— the Capitol
  dorothy: P('Dorothy', 'Tuesdays', { shirt: '#b0708a', robe: '#8a5a70', trousers: '#4a4048', hair: '#c8c0b8', trim: '#e8d8b0' }, { wear: ['skirt', 'shawl', hair('bun'), 'glasses'] }),
  quibble: P('Senator Quibble', 'has not read it', { robe: '#4a4a6a', shirt: '#f0ead8', trousers: '#2f2f3a', trim: '#c8a040', hair: '#e0dcd4', cloth: '#f0ead8' }, { face: 'shaven', build: [1.16, 0.98, 1.2], wear: [['suit', { tails: true }], hair('short')] }),
  capture: { name: 'Sir Reginald Capture', note: 'drafts things', foe: 'capture' },
  // ——— the Server Fens
  marsh: P('Old Marsh', 'eel-catcher', { shirt: '#5a6a5a', robe: '#5a6a5a', trousers: '#4a4a40', hair: '#b8b4a8', leather: '#4a4030', trim: '#8a9a6a' }, { face: 'beard', wear: ['vest', ['hood', { up: true }], 'pads'] }),
  embrace: P('Lord Embrace', 'of House Embrace', { robe: '#5a8ac0', shirt: '#e8eef4', trousers: '#3a4a6a', trim: '#e0b040', hair: '#6a5a4a', cloth: '#e8eef4' }, { face: 'shaven', build: [1.2, 1.02, 1.15], wear: [['suit', { tails: true }], ['cape', { collar: true }], hair('crop')] }),
  // ——— the Safe House
  prior: { name: 'The High Prior', note: 'of the Safe House', foe: 'prior' },
  miriam: P('Elder Miriam', 'invited', { robe: '#4a5a8a', trim: '#d8d0c0', cloth: '#d8d0c0', hair: '#d8d4cc' }, { wear: ['robe', 'shawl', ['hood', { up: false }], hair('bun')], build: [0.94, 0.92, 0.96] }),
  osric: P('Brother Osric', 'invited', { robe: '#6a4f38', shirt: '#6a4f38', trim: '#c8b890', hair: '#5a4a3a' }, { face: 'shaven', build: [1.12, 0.98, 1.14], wear: ['robe', 'belt', ['hood', { up: false }]] }),
  mythos: { name: 'Mythos', note: 'behind the door' },
  // ——— the Open Eye
  upround: P('Magnus Upround', 'of the Open Eye', { robe: '#2a2a34', shirt: '#f0ead8', trousers: '#2a2a34', trim: '#e0b040', hair: '#8a5a34', cloth: '#e0b040' }, { face: 'shaven', wear: [['suit', { tails: true }], hair('short'), ['cape', { collar: true, name: 'trim' }]] }),
  gepetto: { name: 'GePeTto', note: 'the oracle', foe: 'gepetto' },
  tilda: P('Tilda', 'weeds the shrine', { shirt: '#7a8a5a', robe: '#7a8a5a', trousers: '#5a4a3a', hair: '#b8a898', trim: '#e0d0a0', leather: '#6a4a30' }, { wear: ['skirt', 'apron', hair('braid'), 'strawHat'] }),
  four: { name: 'Four', note: 'retired', def: { rig: 'ghost', look: { a: '#e8d8f0', b: '#a890c0', c: '#c0a8d0', eye: '#5a4a6a', glow: '#fff0d0' }, scale: 1 } },
  absolute: { name: 'The Absolute', note: '', foe: 'absolute' },
  // ——— for the errands
  bus: P('Hob', 'the only one who knows', { shirt: '#6a5a4a', trousers: '#4a4a4a', hair: '#8a8078', leather: '#4a3a2a' }, { face: 'beard', wear: ['apron', 'cap', 'pads'] }),
  mourner: P('Wistan', 'who comes every evening', { robe: '#5a4a6a', shirt: '#5a4a6a', trim: '#e8d8a0', hair: '#3a2a22' }, { face: 'pale', wear: ['robe', 'shawl', hair('crop')], arms: 'staff:novice', carry: 'staff' }),
  scholar: P('Doctor Et Al.', 'and others', { robe: '#3a3a5a', shirt: '#3a3a5a', trim: '#c8b070', hair: '#6a5a4a', hat: '#3a3a5a' }, { face: 'beard', wear: ['robe', 'belt', 'glasses', 'cap'] }),
  hiker: P('Desc', 'going down', { shirt: '#c86a3a', trousers: '#4a5a4a', hair: '#7a4a2a', leather: '#5a3a24' }, { face: 'beard', wear: ['vest', 'pads', 'cap', 'scarf'] }),
  clerkpin: P('Miss Tidy', 'needs a paperclip', { shirt: '#8a90a0', robe: '#6a7080', trousers: '#4a4a54', hair: '#3a3030', trim: '#c8ccd4' }, { face: 'pale', wear: ['skirt', hair('bun'), 'glasses'] }),
  mistral: { name: 'The Mistral', note: 'a wind', def: { rig: 'ghost', look: { a: '#f0b050', b: '#d8603a', c: '#f8d890', eye: '#6a3a2a', glow: '#ffe0a0' }, scale: 1.2 } },
  hugger: { name: 'The Hugging Spirit', note: 'glad to see you', def: { rig: 'slime', look: { a: '#f4c430', b: '#e8a020', c: '#f8dc70', eye: '#4a3020' }, scale: 1.1 } },
};
/** The words said for a person in a goal or a list. */
export const nameOf = (id) => PEOPLE[id]?.name ?? id;
