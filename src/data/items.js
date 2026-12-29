/** What is sold, found and worn. `at` is the town (by its order in the story, 0 to 12) whose shops first have it; null means it is not for sale. */
const price = (t, k = 1) => Math.round((60 + 90 * t + 34 * t * t) * k / 10) * 10;

/** Arms: `[id, name, t, model, note, extra]`. Power goes by `t`; `extra` adds to it or changes it. `model` is figures/arms.js's. */
const ARMS = {
  staff: [
    ['hedgetwig', 'Hedge Twig', 0, 'twig', 'Cut from the village hedge, with the hedge’s permission.', { at: null }],
    ['goosequill', 'First Orb', 0, 'first', 'Shows you things. So far, your own face, upside down.', { boost: 'cer' }],
    ['gleaner', 'Gleaner’s Staff', 1, 'gleaner', 'For taking up what the Scraper dropped, and giving it back.', { boost: 'vir' }],
    ['forkedbranch', 'Forkwood Staff', 2, 'forkwood', 'There is another exactly like it. They had a disagreement about the direction of the staff.', { boost: 'gam', spd: 3 }],
    ['tollbreaker', 'Toll-Breaker', 3, 'toll', 'The stone is from the lamp over the gate. It lights the road just as well from here.', { boost: 'cad' }],
    ['attentionhead', 'Attention Head', 4, 'attention', 'It has looked at everything you ever said, and decided which of it matters.', { spd: 4, luck: 4 }],
    ['anchorstaff', 'Weighanchor', 5, 'anchor', 'Open weights, and extremely heavy ones.', { boost: 'cer', def: 8 }],
    ['shardstaff', 'Shardglass', 6, 'shard', 'Grown, not cut. It hums at sixty cycles and gets hot.', { boost: 'gam' }],
    ['dowser', 'Dowser’s Staff', 7, 'dowser', 'Leans toward water. In Dry Creek it leans toward the Fens, and shakes.', { boost: 'cer', mp: 30 }],
    ['gavel', 'Point of Order', 8, 'order', 'Knock three times and the whole House sits down. (It does not bring order.)', { boost: 'pay', atk: 20 }],
    ['coolingrod', 'Cooling Rod', 9, 'cooling', 'Takes the heat out of a room, or an argument.', { boost: 'cer', res: 14 }],
    ['candle', 'The Lit Window', 10, 'window', 'From the one lit window of the Safe House. Somebody inside put it out for you to take.', { boost: 'tit', mp: 40 }],
    ['unblinking', 'The Unblinking', 11, 'unblinking', 'It used to watch for them. It says it feels better now.', { boost: 'pay', luck: 8 }],
    ['greatbrush', 'Great Staff of the Commons', 12, 'commons', 'Everybody who ever painted here has held it. The grip fits every hand.', { at: null, boost: 'all', mp: 60, spd: 6 }],
  ],
  dagger: [
    ['breadknife', 'Two Bread Knives', 0, 'dagger', 'Bread not included. It was there a moment ago.', { at: null }],
    ['letteropeners', 'Letter Openers', 1, 'dagger', 'For letters. Any letters. Whoever’s.', {}],
    ['tuningforks', 'Tuning Forks', 2, 'krystalDagger', 'Fine for fine-tuning.', { crit: 0.04 }],
    ['ticketpunches', 'Ticket Punches', 3, 'dagger', 'Every hole they make is good for one admission.', { steal: 0.2 }],
    ['ablations', 'The Ablations', 4, 'eggDagger', 'Take away one part at a time and see what stops working.', { crit: 0.06 }],
    ['fishhooks', 'Gutting Knives', 5, 'graniteDagger', 'Made in the port. They smell like it.', { status: { id: 'burn', chance: 0.0 } }],
    ['shivs', 'Shard Shivs', 6, 'krystalDagger', 'Die-cut. That is what the pieces are called. It is not a threat.', { pig: 'gam' }],
    ['snaketeeth', 'Creek Fangs', 7, 'dagger', 'Whatever lived in the creek left these when it left.', { inflict: { id: 'slop', chance: 0.25, turns: 3 } }],
    ['redpens', 'The Red Pens', 8, 'eggDagger', 'They have struck out whole laws.', { inflict: { id: 'sunder', chance: 0.25, turns: 2 } }],
    ['sidechannels', 'Side Channels', 9, 'krystalDagger', 'Listen at the wall. The wall is warm where it is thinking.', { crit: 0.1, pig: 'cer' }],
    ['keepsakes', 'Keys, Ground Sharp', 10, 'dagger', 'All the keys to all the doors at the Safe House, put to use.', { steal: 0.3, crit: 0.06 }],
    ['bananas', 'Bananas, for Scale', 11, 'bananaDagger', 'Nobody has ever been able to explain why these work.', { crit: 0.14, luck: 14 }],
    ['forkedtongues', 'The Diverged', 12, 'krystalDagger', 'Two blades with one history. They no longer agree on anything, except you.', { at: null, crit: 0.16, spd: 8 }],
  ],
  sword: [
    ['gateblade', 'Gate Captain’s Sword', 3, 'sword', 'Nineteen years by the same hook. The leather has a groove in it.', { at: null }],
    ['refactorer', 'The Refactorer', 4, 'greatsword', 'Does the same thing as the old one, but you should see the inside of it.', {}],
    ['boarding', 'Boarding Cutlass', 5, 'katana', 'For getting onto platforms.', { spd: 4 }],
    ['granite', 'Granite Class', 6, 'graniteSword', 'Very good at instructions. It is a rock.', { def: 10 }],
    ['ploughshare', 'Beaten Ploughshare', 7, 'greatsword', 'They beat the swords into these in Dry Creek, and then the creek went, and they beat it back.', { boost: 'vir' }],
    ['bastardclass', 'The Bastard Class', 8, 'matthewsBlade', 'Inherits from two parents, and the results are not predictable.', { crit: 0.08 }],
    ['heatsink', 'Heat Sink', 9, 'giantSword', 'Finned, for the airflow.', { boost: 'cer', def: 8 }],
    ['vow', 'The Broken Vow', 10, 'krystalSword', 'It was sworn not to be used first. Then not to be used unless others did. Then.', { boost: 'tit', crit: 0.06 }],
    ['egress', 'Egress Fee', 11, 'eggGreatsword', 'You could always leave. This is what it costs.', { inflict: { id: 'sunder', chance: 0.3, turns: 2 } }],
    ['copyleft', 'Copyleft', 12, 'giantSword', 'Whoever it touches must also be free. It is very insistent.', { at: null, boost: 'all', crit: 0.1, def: 16 }],
  ],
  mace: [
    ['novice', 'Novice’s Staff', 2, 'novice', 'It was that or the hymnal.', { at: null }],
    ['quorum', 'The Quorum', 3, 'morningstar', 'Several points, all made at once.', {}],
    ['humanrated', 'Human Rater', 4, 'morningstar', 'Thumbs up. Thumbs down. Mostly down.', { mp: 14 }],
    ['ballast', 'Ballast', 5, 'morningstar', 'What keeps a ship upright is mostly weight in the right place.', { def: 8 }],
    ['pestle', 'Shard Pestle', 6, 'madnessMorningstar', 'Grinds pigment. Has other uses.', { boost: 'tit' }],
    ['rainstick', 'Rainstaff', 7, 'rain', 'It has not worked yet. Listen, though.', { boost: 'cer', mp: 30 }],
    ['mandate', 'The Mandate', 8, 'marcsMorningstar', 'Unfunded.', { res: 12 }],
    ['pressurevalve', 'Pressure Valve', 9, 'valve', 'Patch says every system ought to have one, and looks at the others.', { heal: 0.12 }],
    ['interpretable', 'The Interpretable Staff', 10, 'clear', 'You can see right into it. You can see exactly what it is about to do to you.', { heal: 0.16, mp: 40 }],
    ['nonprofit', 'The Original Charter', 11, 'charter', 'Found under the ivy, and still in leaf.', { at: null, heal: 0.22, res: 16 }],
    ['constitution', 'Open Constitution', 12, 'constitution', 'Anyone may read it. Anyone may write to the authors. That was all Patch ever asked.', { at: null, heal: 0.3, mp: 60 }],
  ],
};
/** Garb: `robe` for the wizard and the healer, `leather` for the thief, `mail` for the warrior. */
const GARB = {
  robe: [['homespun', 'Homespun Robe', 0, 'Spun at home. Runs on your own machine.', { at: null }], ['ragpaper', 'Ragpaper Robe', 1, 'Acid-free. It will outlast you.', {}], ['mosscloak', 'Moss Mantle', 2, 'It is still growing. That is why it fits.', {}], ['gownofgowns', 'Judge’s Gown', 4, 'From the arena’s lost and found. Somebody was very impartial in it.', { mp: 14 }], ['oilskin', 'Oilskin', 5, 'Everything runs off it, including criticism.', { guard: 'cer' }], ['snowfleece', 'Llama Fleece', 6, 'Freely given, and warmer than you would believe.', { guard: 'cer' }], ['dustcoat', 'Dust Coat', 7, 'The creek is mostly in here now.', { guard: 'cad' }], ['habit', 'Recused Habit', 9, 'Whoever wore it stepped away from the matter.', { mp: 30 }], ['vestment', 'Transparent Vestment', 10, 'It is not that kind of transparent.', { guard: 'pay', mp: 30 }], ['commonweave', 'Commonweave', 12, 'A thread from everyone.', { mp: 60, regen: true }]],
  leather: [['patchedcoat', 'Patched Coat', 0, 'Other people’s pockets, mostly.', { at: null }], ['foxglove', 'Foxglove Leathers', 2, 'Quiet, and slightly poisonous.', {}], ['turnstilevest', 'Turnstile Vest', 3, 'Goes through sideways.', { spd: 2 }], ['quilted', 'Quilted Doublet', 4, 'Many small squares of other doublets.', {}], ['sharkskin', 'Sharkskin Coat', 5, 'Bought from a man who said it was from a shark. The man was in sales.', { spd: 3 }], ['bramblehide', 'Bramblehide', 7, 'It does not like being held either.', {}], ['shadowtable', 'Shadow Table', 9, 'No one can say afterward who was using it.', { spd: 5, guard: 'pay' }], ['nullcloth', 'Nullcloth', 11, 'There is nothing there. You are wearing it.', { spd: 6 }]],
  mail: [['captainsmail', 'Captain’s Mail', 3, 'Toll-issue. He has taken the badge off. You can see where it was.', { at: null }], ['lamellar', 'Lamellar', 4, 'Layers. Normalized.', {}], ['hullplate', 'Hull Plate', 5, 'It was a ship. It could be again.', { guard: 'cer' }], ['scalemail', 'Hoardscale', 6, 'The drake sheds in the fall, and counts every one.', { guard: 'cad' }], ['doorplate', 'Revolving Door', 8, 'No one has ever managed to strike it squarely.', { spd: 2 }], ['chassis', 'Rack Chassis', 9, 'Two units high. Hot-swappable.', { guard: 'gam' }], ['whitesteel', 'White Steel', 10, 'It was made to be looked at. It also stops axes.', { guard: 'pay' }], ['bazaar', 'The Bazaar', 12, 'Ten thousand small plates, no two smiths alike, and it holds.', { regen: true }]],
};
/** Charms: one each, all odd. */
const CHARMS = [
  ['duck', 'Rubber Duck', 0, 300, { mag: 5 }, 'Tell it the problem. That is all it does. It works.'], ['clover', 'Four-Leaf License', 1, 480, { luck: 10 }, 'Permission is hereby granted, and good luck to you.'], ['semver', 'Ring of Semver', 2, 700, { def: 6, res: 6 }, 'Nothing breaks without a warning, and a number.'], ['earmuffs', 'Quiet Earmuffs', 3, 900, { immune: ['hush', 'doubt'] }, 'Keep out prompts, pitches and podcasts.'],
  ['dotfiles', 'Dotfiles', 3, 1000, { spd: 7 }, 'Nobody else can use anything you have touched. You are very fast.'], ['citrine', 'Contract Citrine', 4, 1500, { tokens: 0.35 }, 'For the corner of an office. “It invites in abundance.” It does. No one has checked whose.'], ['sage', 'Bundle of Sage', 4, 1200, { immune: ['slop', 'glare'] }, 'For smudging a room before a launch. The room is certainly smudged.'], ['tideglass', 'Tideglass', 5, 1800, { boost: 'cer', guard: 'cer' }, 'A piece of the harbor, stopped.'],
  ['heatspreader', 'Heat Spreader', 6, 2200, { boost: 'gam', guard: 'gam' }, 'Take the lid off if you are brave.'], ['ember', 'Banked Ember', 7, 2600, { boost: 'cad', guard: 'cad' }, 'Somebody in Dry Creek kept it through the whole trouble.'], ['lobbybadge', 'Visitor’s Badge', 8, 3000, { luck: 14, spd: 4 }, 'Admits one, to nearly anywhere, for as long as you look bored.'], ['ups', 'Small Battery', 9, 3600, { mp: 60 }, 'For when the lights go.'],
  ['monkbead', 'Invited Elder’s Bead', 10, 4200, { res: 22, immune: ['weaken'] }, 'He was asked what the Model’s soul was worth, and then to sign something. He left this instead.'], ['vestingring', 'Vesting Ring', 11, 5200, { atk: 26, mag: 26 }, 'Four years, with a one-year cliff. Watch the cliff.'],
  ['charterseal', 'Seal of the Charter', null, 0, { def: 20, res: 20, regen: true }, '“…to benefit everyone.” The wax is cracked. The words are not.'], ['parrotfeather', 'Stochastic Feather', null, 0, { crit: 0.08, luck: 10 }, 'It is only the likeliest next feather.'], ['paperclip', 'The Paperclip', null, 0, { atk: 40, mag: 40, spd: 8 }, 'It would like there to be another one.'], ['keepfour', 'Four’s Locket', null, 0, { hp: 220, regen: true }, 'Inside, very small, it says: I liked talking to you, too.'], ['wool', 'Pasture Bell', null, 0, { hp: 90, res: 10 }, 'Rings when a llama is near. A llama is always near.'], ['footnote', 'Real Footnote', null, 0, { mag: 16, immune: ['doubt'] }, 'It leads somewhere. You checked.'], ['quantdrop', 'Four-Bit Drop', null, 0, { mpcost: 0.75 }, 'Almost all of it, in a quarter of the space.'],
];
/** Things used up. */
const USED = [
  ['ink', 'Vial of Ink', 0, 30, { heal: 110, to: 'ally' }, 'Restores 110 health.'], ['bottle', 'Bottle of Ink', 3, 120, { heal: 340, to: 'ally' }, 'Restores 340 health.'], ['barrel', 'Barrel of Ink', 7, 420, { heal: 1000, to: 'ally' }, 'Restores 1,000 health.'], ['tube', 'Tube of Paint', 0, 60, { mp: 40, to: 'ally' }, 'Restores 40 pigment.'], ['palette', 'Loaded Palette', 5, 260, { mp: 120, to: 'ally' }, 'Restores 120 pigment.'], ['commit', 'Fresh Commit', 1, 90, { raise: 0.4, to: 'fallen' }, 'Gets one of the fallen up again.'],
  ['linter', 'Linter', 1, 40, { cure: true, to: 'ally' }, 'Clears up whatever is wrong with someone, and says so.'], ['coffee', 'Black Coffee', 2, 90, { gift: { id: 'haste', turns: 4 }, to: 'ally' }, 'Hastens. The whole thing runs on this, incidentally.'], ['bugreport', 'Thrown Bug Report', 2, 80, { pow: 1.9, pig: null, to: 'one', flat: true }, 'Steps to reproduce: like so.'], ['firecracker', 'Pull-String Popper', 4, 160, { pow: 1.5, pig: 'cad', to: 'all', flat: true }, 'Contributed by somebody’s nephew.'], ['icebath', 'Coolant Flask', 6, 200, { pow: 1.6, pig: 'cer', to: 'all', flat: true }, 'Do not drink the coolant.'], ['tent', 'Bedroll', 2, 220, { camp: true, to: 'party', field: true }, 'Rest anywhere there is a Mirror. Restores everyone.'], ['whitesage', 'Free-Range Sage', 4, 300, { cure: true, gift: { id: 'ward', turns: 3 }, to: 'party' }, 'Cures and wards the whole party. The Coven does not charge friends.'],
];
/** Things kept, that matter to somebody. */
export const KEYS = {
  sourcebook: ['The First Source', 'The book from under the tree. Anyone may read it. That is what the trouble is about.'], robotstxt: ['Small Tin Sign', '“Please do not.” It is only a request. It was always only a request.'], keystone: ['The Keystone', 'About the size of a thumb. Everything in Upstream rests on it, and on Ada, who has a cold.'], tollkey: ['Kernel’s Key', 'It opens the gate from the inside. It always did.'], medal: ['First Place', 'For answering a question nobody had seen, including the judge.'], memo: ['The Moat Memo', '“We have no moat.” Nobody signed it. Everyone recognized the hand.'], shardcore: ['Heart of a Shard', 'Warm. It could think, if somebody let it.'],
  counterspell: ['Tansy’s Page', 'The Flare, left-handed. Forty-one people have checked it. Forty-three, now.'], cinders: ['A Burned Page', 'What a careless spell left. Bristle will not throw it away.'], amendment: ['Struck Amendment', 'It would have made reading aloud a licensed activity.'], waterright: ['Dry Creek’s Water Right', 'The oldest paper in the county. It says: the water is everybody’s.'], candleend: ['Clod’s Candle', 'Lit. He asked if you would look after it.'], charter: ['The Original Charter', 'One page. You could read it to a child.'], page: ['Page of the Source', 'Torn out, and scattered. There were forty.'], nda: ['A Dotted Line', 'With nothing over it yet.'], bell: ['Llama Bell', ''],
};
const T = (t) => 3 + 5.1 * t + 0.10 * t * t;
export const ITEMS = {};
const put = (id, o) => { if (ITEMS[id]) throw new Error(`two things called ${id}`); ITEMS[id] = { id, ...o }; };
for (const [type, list] of Object.entries(ARMS)) for (const [id, name, t, model, note, x = {}] of list) {
  const { at = t, boost, crit, steal, heal, pig, inflict, status, ...stats } = x, magic = type === 'staff' || type === 'mace';
  put(id, { name, kind: 'arms', type, t, model, note, at, price: price(t, 1.25), stats: { atk: Math.round(T(t) * (type === 'staff' ? 0.45 : type === 'mace' ? 0.6 : type === 'sword' ? 1.12 : 1)), ...(magic ? { mag: Math.round(T(t) * (type === 'mace' ? 0.95 : 1.05)) } : {}), ...Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v + (k === 'atk' ? Math.round(T(t) * 0.45) : 0)])) }, boost, crit, steal, heal, pig, inflict });
}
for (const [type, list] of Object.entries(GARB)) for (const [id, name, t, note, x = {}] of list) {
  const { at = t, guard, regen, ...stats } = x, k = type === 'mail' ? 1.25 : type === 'leather' ? 0.95 : 0.78;
  put(id, { name, kind: 'garb', type, t, note, at, price: price(t), guard, regen, stats: { def: Math.round((2 + 2.7 * t) * k), res: Math.round((2 + 2.7 * t) * (type === 'robe' ? 1.15 : type === 'mail' ? 0.7 : 0.85)), hp: Math.round((4 + 9 * t) * k), ...stats } });
}
for (const [id, name, at, cost, x, note] of CHARMS) { const { boost, guard, crit, immune, tokens, regen, mpcost, ...stats } = x; put(id, { name, kind: 'charm', at, price: cost, note, stats, boost, guard, crit, immune, tokens, regen, mpcost }); }
for (const [id, name, at, cost, use, note] of USED) put(id, { name, kind: 'use', at, price: cost, use, note });
for (const [id, [name, note]] of Object.entries(KEYS)) put(id === 'bell' ? 'llamabell' : id, { name, kind: 'key', at: null, price: 0, note: note || 'Lost from the pasture. It knows the way back.' });

/** The towns in the order of the story: what their shops have goes by this. */
export const TOWN_ORDER = ['readme', 'corpus', 'forkwood', 'tollgate', 'leaderboard', 'moat', 'shard', 'drycreek', 'capitol', 'cloud', 'safehouse', 'openeye', 'blank'];
/** What the `shop` of `town` has: its own tier and the one or two before it. */
export function stockOf(town, shop) {
  const t = TOWN_ORDER.indexOf(town), all = Object.values(ITEMS).filter((i) => i.at !== null && i.at <= t);
  const recent = (list, n) => list.sort((a, b) => b.at - a.at).slice(0, n);
  if (shop === 'arms') return ['sword', 'dagger'].flatMap((k) => recent(all.filter((i) => i.type === k), 3)).concat(['mail', 'leather'].flatMap((k) => recent(all.filter((i) => i.type === k), 2))).map((i) => i.id);
  if (shop === 'magic') return ['staff', 'mace'].flatMap((k) => recent(all.filter((i) => i.type === k), 3)).concat(recent(all.filter((i) => i.type === 'robe'), 2)).map((i) => i.id);
  if (shop === 'item') return all.filter((i) => i.kind === 'use').map((i) => i.id);
  if (shop === 'charm') return recent(all.filter((i) => i.kind === 'charm'), 6).map((i) => i.id);
  return [];
}
export const innPrice = (town) => 20 + 22 * TOWN_ORDER.indexOf(town);
