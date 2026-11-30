# Little Maths Town

A playful maths game for Kindergarten (ages 4–6). Pip the felt rabbit guides children through 30 chapters
(K01–K30) of numbers, counting, colouring, tracing, drawing and shapes, with a free-play Doodle Pad.

- Design spec: [`docs/Little_Maths_Town_GDD.md`](docs/Little_Maths_Town_GDD.md) (PDF copy alongside)
- Curriculum reference: [`docs/KG_Maths_Worksheet_Reference_K01-K30.pdf`](docs/KG_Maths_Worksheet_Reference_K01-K30.pdf) (page N = lesson KN)

## Quick start

Requires Node 18+ (20 recommended).

```bash
npm install
npm run dev        # http://127.0.0.1:5173
```

Useful URLs while developing:

| URL | What it does |
| --- | --- |
| `/?play=K05` | Jump straight into chapter K05 (picks a variant) |
| `/?play=K05-B` | Jump into one specific variant |
| `&fresh` | Add to either of the above to skip first-time tutorials |

The grown-ups menu (gear icon, top right) unlocks chapters, switches variants on/off, resets progress
and shows credits. Its gate asks you to tap two numbers written as words.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-check and build a static site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm test` | Vitest content tests (every chapter/variant generates valid, solvable instances) |
| `npm run typecheck` | TypeScript only |
| `npm run voice:build` | Re-record narration (see "Voice lines" below) |

## Publishing

It is a fully static site; host `dist/` anywhere. The game must be served over HTTP (audio is fetched),
so opening `index.html` from disk will not work.

**Netlify:** "Add new site → Import from Git", choose this repo/branch, set **Base directory** to
`little-maths-town`. `netlify.toml` supplies the build command (`npm run build`) and publish folder (`dist`).
Or from a terminal: `npm run build && npx netlify-cli deploy --dir dist --prod`.

## Project layout

```
src/
  main.ts          boot, screen scaling, audio unlock, debug URL hooks
  core/            rng (seeded), geometry, DOM/tween helpers, save store, audio (WebAudio SFX + music), voice
  content/         curriculum data: chapters & variants (chapters.ts), numerals, shapes, colours,
                   dot-to-dot paths, paint-by-key layouts, every spoken line (lines.ts)
  engine/          generator (seeded instances + validation), scheduler (what to play next), progress
  modules/         the 8 gameplay modules: identify, count, match, connect, create, paint,
                   trace (trace/write), countSides; plus sketch.ts (crayon strokes, masked colouring,
                   coverage) and tools.ts (crayon box, paper card)
  art/             all illustration as SVG strings: Pip & residents, objects, backdrops, town map, icons
  ui/              app shell (welcome, map, sticker book), activity runner, stage/HUD, grown-ups menu,
                   doodle pad
public/audio/      sfx/ (CC0), music/ (CC0), vo/ (pre-rendered narration + manifest.json)
scripts/           voice pipeline and automated play-through tools
tests/             content tests
docs/              GDD and worksheet reference
```

Everything is drawn in a fixed 1280×720 design space that is scaled to fit the window (`#game` in `main.ts`).

### Adding or changing content

- Chapters and variants live in `src/content/chapters.ts`. Each variant is a list of module steps.
- Any new spoken text must go through `L` in `src/content/lines.ts`, then run `npm run voice:build` so it
  gets a recording. Lines without a recording fall back to the browser's speech synthesis.
- `npm test` checks every variant can be generated and solved; run it after content edits.

### Voice lines

Narration is pre-rendered with [Piper](https://github.com/rhasspy/piper) (en_GB "Cori" voice):

```bash
pip install piper-tts                     # plus ffmpeg on PATH
# download en_GB-cori-high.onnx (+ .json) from the Piper voices repo, then:
PIPER_MODEL=/path/to/en_GB-cori-high.onnx npm run voice:build
```

Existing recordings are reused; only new or changed lines are rendered.

### Automated play-through (QA)

With the dev server running and Chrome installed:

```bash
CHROME_PATH="/path/to/chrome" node scripts/play.mjs K05-A screens/k05   # one variant, screenshots
scripts/batch.sh run1 K01-A K02-A K03-A                                  # several, 4 at a time
```

Each run prints `RESULT reward` when the variant was completed to the reward screen. Screenshots go to
`screens/` (git-ignored).

## Status and known limits

- All 30 chapters × 4 variants are implemented and pass the automated play-through in desktop Chrome.
- Not yet tested by hand on real tablets/phones or with touch input; please check drag comfort and
  target sizes on a real device.
- **K11 is provisional**: the worksheet's Lesson 11 page repeats Lesson 1, so K11 currently reuses the
  numbers 1–5 content (see the note in `chapters.ts`).
- Progress is saved in the browser's `localStorage` only (no accounts or server).

## Credits

- Interface sounds and jingles: Kenney (kenney.nl), CC0 1.0.
- Pencil writing and erasing, chalk, swishes, pops, bubble and balloon pops, frog ribbit, bird chirp, whoosh:
  OpenGameArt.org contributors, CC0 1.0.
- Music "Flowerbed Fields" by Zane Little Music, CC0 1.0 (OpenGameArt.org).
- Narration: Piper text-to-speech (MIT) with the en_GB "Cori" voice (public domain recordings).
- Font: Fredoka, SIL Open Font License 1.1.
