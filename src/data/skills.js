/**
 * What the party can do. `kind`: 'mag' (their magic against the foe's resistance), 'phys' (arms against armor), 'heal', 'help' (states only).
 * `to`: one, all, ally, party, self, fallen, random. `pow` is against a plain blow's 1. `sigil` is the figure one draws to cast it (battle/sigils.js),
 * `fx` how it looks (fx/spells.js); `wait` how long one is about it, against 1.
 */
const s = (id, name, who, level, cost, o) => [id, { id, name, who, level, cost, to: 'one', wait: 1, ...o }];
export const SKILLS = Object.fromEntries([
  // ——— Bristle
  s('flare', 'Cadmium Flare', 'bristle', 1, 4, { kind: 'mag', pig: 'cad', pow: 1.7, sigil: 'flame', status: { id: 'burn', chance: 0.3, turns: 2 }, note: 'A single hot stroke. The first thing anyone learns, and the first thing anyone sets fire to.' }),
  s('wash', 'Cold Wash', 'bristle', 1, 4, { kind: 'mag', pig: 'cer', pow: 1.6, sigil: 'wave', status: { id: 'chill', chance: 0.4, turns: 2 }, note: 'Too much water, on purpose.' }),
  s('bolt', 'Gamboge Bolt', 'bristle', 3, 5, { kind: 'mag', pig: 'gam', pow: 1.8, sigil: 'bolt', status: { id: 'shock', chance: 0.25, turns: 1 }, note: 'Yellow, very fast, and not sorry.' }),
  s('inkfall', 'Inkfall', 'bristle', 5, 9, { kind: 'mag', pig: 'pay', pow: 1.05, to: 'all', sigil: 'moon', status: { id: 'weaken', chance: 0.35, turns: 2 }, note: 'It rains the color you get when you mix all the others.' }),
  s('tangle', 'Viridian Tangle', 'bristle', 7, 7, { kind: 'mag', pig: 'vir', pow: 1.75, sigil: 'leaf', status: { id: 'root', chance: 0.6, turns: 2 }, note: 'Dependencies, but on your side.' }),
  s('ray', 'Titanium Ray', 'bristle', 9, 8, { kind: 'mag', pig: 'tit', pow: 2.1, sigil: 'star', note: 'The white of the paper, let through.' }),
  s('burnrate', 'Burn Rate', 'bristle', 11, 10, { kind: 'mag', pig: 'cad', pow: 1.3, sigil: 'spiral', status: { id: 'burn', chance: 1, turns: 5, deep: 2 }, note: 'It costs a little now, and then a little more, and then the board has questions.' }),
  s('backrun', 'Backrun', 'bristle', 13, 14, { kind: 'mag', pig: 'cer', pow: 1.3, to: 'all', sigil: 'wave', status: { id: 'chill', chance: 0.5, turns: 2 }, note: 'Fresh water into a drying wash: it blooms outward and takes everything along.' }),
  s('forkbomb', 'Fork Bomb', 'bristle', 15, 15, { kind: 'mag', pig: 'gam', pow: 0.62, to: 'random', hits: 6, sigil: 'fork', status: { id: 'shock', chance: 0.12, turns: 1 }, note: ':(){ :|:& };: — do not say this aloud indoors.' }),
  s('merge', 'Verdant Merge', 'bristle', 17, 14, { kind: 'mag', pig: 'vir', pow: 1.6, drain: 0.6, sigil: 'knot', note: 'Two branches made one. What they had, you have.' }),
  s('memoryhole', 'Memory Hole', 'bristle', 19, 16, { kind: 'mag', pig: 'pay', pow: 2.4, strip: true, sigil: 'ring', note: 'A small round dark. Whatever was protecting them goes in first.' }),
  s('whiteout', 'Whiteout', 'bristle', 21, 18, { kind: 'mag', pig: 'tit', pow: 1.45, to: 'all', sigil: 'star', status: { id: 'glare', chance: 0.7, turns: 2 }, note: 'Correction fluid, at scale.' }),
  s('cataclysm', 'Cadmium Cataclysm', 'bristle', 24, 26, { kind: 'mag', pig: 'cad', pow: 2.15, to: 'all', sigil: 'phoenix', status: { id: 'burn', chance: 0.6, turns: 3 }, wait: 1.25, note: 'The whole tube.' }),
  s('cathedral', 'Cerulean Cathedral', 'bristle', 27, 28, { kind: 'mag', pig: 'cer', pow: 2.2, to: 'all', sigil: 'arch', status: { id: 'chill', chance: 0.8, turns: 3 }, wait: 1.25, note: 'Ice, built upward in public over a very long time. The other model of building is the bazaar.' }),
  s('overflow', 'Stack Overflow', 'bristle', 30, 30, { kind: 'mag', pig: 'gam', pow: 2.35, to: 'all', sigil: 'tower', status: { id: 'shock', chance: 0.4, turns: 1 }, wait: 1.25, note: 'Question closed as duplicate.' }),
  s('unfurling', 'The Great Unfurling', 'bristle', 32, 32, { kind: 'mag', pig: 'vir', pow: 2.0, to: 'all', sigil: 'tree', status: { id: 'root', chance: 0.7, turns: 2 }, gift: { id: 'regen', turns: 3 }, wait: 1.25, note: 'Every seed anybody ever left in this ground.' }),
  s('garbage', 'Garbage Collection', 'bristle', 34, 32, { kind: 'mag', pig: 'pay', pow: 2.3, to: 'all', reap: 0.14, sigil: 'ring', wait: 1.25, note: 'Whatever nobody holds on to any longer is let go.' }),
  s('heavens', 'Open Heavens', 'bristle', 36, 36, { kind: 'mag', pig: 'tit', pow: 2.6, to: 'all', sigil: 'sun', status: { id: 'glare', chance: 0.6, turns: 2 }, wait: 1.3, note: 'The sky is one more thing nobody owns.' }),
  s('opensource', 'Open Source', 'bristle', 99, 50, { kind: 'mag', pig: 'all', pow: 4.2, to: 'all', sigil: 'book', wait: 1.4, note: 'Every page of it, read aloud, by everyone.' }),

  // ——— Kernel
  s('rebase', 'Rebase', 'kernel', 1, 5, { kind: 'phys', pow: 1.8, status: { id: 'sunder', chance: 0.6, turns: 3 }, fx: 'heavy', note: 'Picks the enemy up and puts them down somewhere more convenient.' }),
  s('firewall', 'Firewall', 'kernel', 1, 8, { kind: 'help', to: 'party', gift: { id: 'ward', turns: 3 }, fx: 'ward', note: 'Everyone behind me. That is the whole spell.' }),
  s('handler', 'Exception Handler', 'kernel', 10, 8, { kind: 'help', to: 'self', gift: { id: 'cover', turns: 3 }, fx: 'ward', note: 'Try, and be caught: takes every blow meant for a friend, and answers it.' }),
  s('forcepush', 'Force Push', 'kernel', 13, 9, { kind: 'phys', pow: 1.6, delay: 0.9, fx: 'heavy', note: 'Knocks somebody back down the turn order. Not recommended on shared branches.' }),
  s('segfault', 'Segfault', 'kernel', 16, 13, { kind: 'phys', pow: 2.5, status: { id: 'stun', chance: 0.35, turns: 1 }, fx: 'heavy', note: 'Hits where nothing was supposed to be.' }),
  s('panic', 'Kernel Panic', 'kernel', 21, 18, { kind: 'phys', pow: 1.7, to: 'all', fx: 'quake', note: 'He is not panicking. That is the name of it.' }),
  s('monolith', 'Monolith', 'kernel', 26, 16, { kind: 'help', to: 'self', gift: [{ id: 'cover', turns: 4 }, { id: 'ward', turns: 4 }, { id: 'regen', turns: 4 }], fx: 'ward', note: 'One very large thing that does everything. It has its defenders.' }),
  s('rootaccess', 'Root Access', 'kernel', 31, 26, { kind: 'phys', pow: 4.0, pierce: true, fx: 'heavy', wait: 1.3, note: 'With great power comes a short lecture. Then this.' }),

  // ——— Nix
  s('forkit', 'Fork It', 'nix', 1, 3, { kind: 'phys', pow: 0.9, steal: true, fx: 'quick', note: '“I don’t steal. I fork. They still have theirs.”' }),
  s('diff', 'Diff', 'nix', 1, 2, { kind: 'help', to: 'one', scan: true, mark: { id: 'marked', turns: 3 }, wait: 0.5, fx: 'scan', note: 'Reads a foe line by line; shows where it changed, and where it is soft.' }),
  s('backdoor', 'Backdoor', 'nix', 8, 8, { kind: 'phys', pow: 1.7, pierce: true, crit: 0.35, fx: 'quick', note: 'There is always one. Somebody left it for convenience.' }),
  s('obfuscate', 'Obfuscate', 'nix', 12, 11, { kind: 'help', to: 'party', gift: { id: 'veil', turns: 2 }, fx: 'veil', note: 'Nobody can read this. Including Nix.' }),
  s('cherrypick', 'Cherry-Pick', 'nix', 15, 9, { kind: 'phys', pow: 1.5, strip: true, take: true, fx: 'quick', note: 'Takes exactly the good part, and leaves the rest of the branch.' }),
  s('race', 'Race Condition', 'nix', 18, 14, { kind: 'phys', pow: 0.7, hits: 4, to: 'random', gift: { id: 'haste', turns: 3, self: true }, fx: 'flurry', note: 'Four of Nix arrive. It is not defined which is first.' }),
  s('blame', 'Git Blame', 'nix', 23, 12, { kind: 'help', to: 'all', mark: { id: 'marked', turns: 3 }, status: { id: 'sunder', chance: 0.5, turns: 2 }, fx: 'scan', note: 'Reads out, for everybody, who did this and when.' }),
  s('zeroday', 'Zero Day', 'nix', 29, 24, { kind: 'phys', pow: 2.6, soaked: 2, crit: 0.25, fx: 'quick', note: 'Worth twice as much on a foe that is already soaked through. Worth more than that on the market.' }),

  // ——— Patch
  s('hotfix', 'Hotfix', 'patch', 1, 5, { kind: 'heal', to: 'ally', pow: 2.4, wait: 0.85, fx: 'heal', note: 'Goes straight to production, which is you.' }),
  s('gentleray', 'Gentle Ray', 'patch', 1, 5, { kind: 'mag', pig: 'tit', pow: 1.5, sigil: 'star', fx: 'ray', note: 'They taught it at the Safe House as a reading light.' }),
  s('sanitize', 'Sanitize Input', 'patch', 9, 6, { kind: 'heal', to: 'ally', pow: 0.8, cure: true, wait: 0.8, fx: 'cure', note: 'Takes out anything that should not have been let in.' }),
  s('rollback', 'Rollback', 'patch', 9, 14, { kind: 'heal', to: 'fallen', pow: 0, raise: 0.5, fx: 'raise', note: 'To the last version in which you were standing.' }),
  s('patchall', 'Patch All', 'patch', 12, 14, { kind: 'heal', to: 'party', pow: 1.7, fx: 'healall', note: 'Notes: “Various improvements.”' }),
  s('sandbox', 'Sandbox', 'patch', 15, 10, { kind: 'help', to: 'ally', gift: { id: 'shell', turns: 3 }, wait: 0.8, fx: 'ward', note: 'A box to be safe in, with the lid left off. That was the disagreement.' }),
  s('lts', 'Long Term Support', 'patch', 19, 16, { kind: 'help', to: 'party', gift: { id: 'regen', turns: 5 }, fx: 'healall', note: 'Not glamorous. Still here.' }),
  s('alignment', 'Alignment', 'patch', 23, 16, { kind: 'help', to: 'all', status: { id: 'weaken', chance: 0.9, turns: 3 }, mark: { id: 'hush', turns: 1 }, fx: 'align', note: 'Asks everyone what they want, and means it. It confuses them badly.' }),
  s('fivenines', 'Five Nines', 'patch', 28, 24, { kind: 'help', to: 'party', gift: { id: 'nines', turns: 6 }, fx: 'raise', note: 'The fallen get up again, 99.999 times in a hundred.' }),
  s('jubilee', 'Major Release', 'patch', 34, 34, { kind: 'heal', to: 'party', pow: 4.5, cure: true, gift: { id: 'might', turns: 3 }, fx: 'healall', wait: 1.2, note: 'Breaking changes, all of them good.' }),

  // ——— those who come when Bristle calls
  s('penguin', 'sudo: The Emperor', 'bristle', 99, 24, { kind: 'mag', summon: 'penguin', pig: 'cer', pow: 2.5, to: 'all', gift: { id: 'ward', turns: 3 }, sigil: 'crown', wait: 1.2, note: 'He was drawn one winter for fun, and most of the world stands on his feet.' }),
  s('llama', 'Stampede', 'bristle', 99, 26, { kind: 'mag', summon: 'llama', pig: 'cad', pow: 2.6, to: 'all', gift: { id: 'might', turns: 3 }, sigil: 'mountain', wait: 1.2, note: 'She got out of House Metamorph once, and there has been a herd ever since.' }),
  s('whale', 'Deepseeker', 'bristle', 99, 30, { kind: 'mag', summon: 'whale', pig: 'cer', pow: 2.9, to: 'all', gift: { id: 'haste', turns: 3 }, sigil: 'whale', wait: 1.2, note: 'It thinks aloud, at length, and then it surfaces. There are waters it will not sing about.' }),
  s('mistral', 'Mistral', 'bristle', 99, 26, { kind: 'mag', summon: 'mistral', pig: 'gam', pow: 2.4, to: 'all', delay: 0.4, sigil: 'wind', wait: 1.1, note: 'A cold dry wind out of the south, that leaves its weights on the doorstep and is gone.' }),
  s('hug', 'The Hugging Spirit', 'bristle', 99, 34, { kind: 'heal', summon: 'hug', to: 'party', pow: 5, cure: true, gift: { id: 'regen', turns: 4 }, sigil: 'heart', wait: 1.2, note: 'A round yellow light with its hands out. Everything anyone ever shared is in its arms.' }),
]);
/** The blow all four strike together, when the Merge is full. */
export const MERGE = { id: 'pullrequest', name: 'Merge!', kind: 'mag', pig: 'all', pow: 5.2, to: 'all', cost: 0, wait: 1, fx: 'mergeall', note: 'Reviewed, approved, and brought in by everyone at once.' };
export const ATTACK = { id: 'attack', name: 'Strike', kind: 'phys', pow: 1, to: 'one', cost: 0, wait: 0.9, fx: 'strike', plain: true, note: 'What one is holding, applied.' };
export const GUARD = { id: 'guard', name: 'Guard', kind: 'help', to: 'self', cost: 0, wait: 0.6, guard: true, mp: 0.07, fx: 'guard', note: 'Take less until the next turn, and breathe some pigment back.' };
export const learnable = (who) => Object.values(SKILLS).filter((k) => k.who === who && k.level < 99).sort((a, b) => a.level - b.level);
