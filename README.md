# Open Sourcery

**An epic of wet paint and open books.** A watercolor open-world JRPG that runs in a browser. A hedge-wizard and three friends walk thirteen painted regions to keep magic open, against the Closed Cabal, which would like to charge for it.

![The title screen: four heroes on a village green beside a great tree](docs/pictures/title.jpg)

| | |
|---|---|
| ![A phoenix of brushstrokes over a burning sigil](docs/pictures/phoenix.jpg) | ![An emperor penguin in a crown, twice the height of a tree](docs/pictures/penguin.jpg) |
| ![The party in the fields by the Leaderboard](docs/pictures/field.jpg) | ![Madame Citrine of the Contract Coven, on the Capitol steps](docs/pictures/talk.jpg) |

## Play

Needs Node 22.12 or newer, and a browser with WebGL 2.

```bash
npm install
```

```bash
npm run dev
```

Then open <http://localhost:5199>. `npm run build` makes a `dist` folder that any web server can hand out.

| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Walk, run | WASD or arrows, Shift | Left stick or D-pad; hold X, or click the stick | Left thumb |
| Look, closer or further | Drag, wheel | Right stick or LB and RB; RT and LT; click the stick to look ahead | Right thumb |
| Talk, open, go in | E, Enter or Space | A | Tap |
| Your book, the map | Tab, M | Y, View | The buttons |

The buttons are shown by the names your controller gives them (Xbox, PlayStation, or Nintendo). The Controller page of your book changes what each one does, tips the right stick the other way, and turns the rumble off. A browser only sees a controller once a button on it has been pressed.

The game saves in the browser, at every step of the story, at every Mirror, and once a minute.

## What is in it

- **A long story**: 71 scenes in thirteen chapters, 16 errands, 40 lost Pages to find, and three endings that differ by the license you write on the last page.
- **Four heroes**: Bristle the wizard, Nix the thief, Patch the healer, and Kernel the warrior, each with their own skills up to level 40 and past it.
- **Staves, blades, and robes**: 48 arms, 26 garments, and 21 charms. Each town's shops carry better ones, and what a hero wears and holds is what is drawn.
- **Spells you paint**: the picture drains to bare paper around the caster, and you trace a sigil in wet paint with a mouse, a finger, or a pen. Trace it well and it hits half as hard again. On a keyboard or gamepad the brush moves by itself, and you press as it crosses each mark. Six pigments mix into fifteen effects, and there is a Merge that everyone does at once.
- **68 foes**, 25 of them bosses: Cookie Imps, Paywalls, a Benchmaxxer who has seen the test, a dragon asleep on all the graphics cards, and a very helpful heap of slop.
- **An open world** of about a square kilometer, with weather in the paper, days and nights, and color that comes back to a region when you free it.
- **24 pieces of music**, played as they are written, by the browser. The strings, bells, choir, drums, and the room they are in come from [madness-engine](https://github.com/h1ddenpr0cess20/madness-engine)’s sound synthesis.
- **Voices** for the whole story, the townsfolk, and the bosses: 80 of them, all American but one French wind. They are AI-generated, with ElevenLabs. The settings have a slider for them, and the game plays the same without them.

## What it is about

Who gets to read the source, who pays for the water, what the word “open” means, and what ought to happen before something sharp is handed out. It is satire. The houses, covens, and oracles are invented, and so is everything they say; nobody in it is a portrait of a real person. The arguments are real ones, and [docs/sources.md](docs/sources.md) says what each part comes from, what was only alleged, and what is made up.

The game was written, painted, and scored in code by Claude, which is made by Anthropic, one of the houses it makes fun of. The story gives that house its own chapter, and lets the people inside it make their case.

## How it is made

The voices aside, there are no image, sound, or model files to load. It is all drawn from code, over the figure from [madness-engine](https://github.com/h1ddenpr0cess20/madness-engine), Paint Guy, whose brushwork sets the style for everything else.

| | |
|---|---|
| `src/paint` | The watercolor renderer (WebGL 2): washes, granulation, dark edges, paper, and a small fluid simulation for wet paint |
| `src/figures` | People, from Paint Guy's figure, and twenty-odd creatures |
| `src/world` | The land, towns, trees, weather, and light |
| `src/battle` | The rules of a fight (`engine.js`, plain logic), and the stage that acts them out |
| `src/fx` | Spells |
| `src/story` | The script, as plain text stage directions |
| `src/audio` | The songs, the instruments, and the player for the voices |
| `scripts/dub.mjs`, `scripts/dub` | Records the voices: who is cast as whom, and how each line is said |
| `src/core`, `src/field`, `src/ui` | The game itself, walking about, and the books and menus |

```bash
npm test
```

**When a line changes, its voice is out of date**, and it is only read until it is recorded again: `node scripts/dub.mjs --dry` lists what is new and what it will cost, and `node scripts/dub.mjs` records just that (it needs an `ELEVENLABS_API_KEY`). A test fails until it is done. All text is in American English.

The tests check that everything in the story can be walked to, that everyone in it exists, that fights at each level can be won, and that no tune drops a beat. `node scripts/playthrough.cjs 0 71` (with `npm run dev` going, and Playwright about) plays the whole story by itself, and `node scripts/pad.cjs` plays the start, the books, a shop, and a fight with nothing but a made-up controller.

`dev/montage/` (with `npm run dev` going, <http://localhost:5199/dev/montage/>) is Bristle casting, on an empty sheet of paper, cut to the coven's tune. It has no end, and is never cut the same way twice (`?seed=7` for the same one again). `node scripts/film.cjs sheet 'http://localhost:5199/dev/montage/?seed=7' sheet.png` makes a contact sheet of the first forty seconds or so, and `video` in place of `sheet` an MP4 (with ffmpeg).

More scripts look for what the eye would catch, and need no browser: `pieces.mjs` (parts of a model that float apart from the rest), `clip.mjs` (weapons, arms and clothes that go through people), `places.mjs` (things in the towns that go through one another), `feet.mjs` (feet in the ground on slopes) and `spots.mjs` (room for every fight), each in `scripts`.
