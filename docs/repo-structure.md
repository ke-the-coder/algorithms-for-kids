# Repo structure: `algorithms-for-kids`

Status: **applied.** Steps 1 and 2 are done, and games 3 to 14 are in: River Crossing, Golden Acorn (take-away), Turtle Tower (tower-of-hanoi), Shy Dragons (n-queens), Treasure Cave (wumpus-world), Little Train Yard (train-yard), Elephant Shop (coin-change), Lantern Bridge (bridge-and-torch), Little Crane (blocks-world), Icy Pond (grid-world), Say Cheese! (sliding-puzzle), Island Hop (minimum-spanning-tree) and Light the Lamp (logic-gates) live in `games/`, and `shared/` holds their common code, including the breadth-first search. Shy Dragons keeps its depth-first search in its own `logic/`: it crosses things out and backtracks rather than looking for a shortest route, so the shared search wasn't bent to fit it. Treasure Cave keeps its reasoning (the notebook's pictures, fitting, "safe in every picture") in its own `logic/`, and uses the shared search only for Pip's walking route. Little Train Yard asks the shared search everything about where the yard can go (hints, "Can't be done?", stuck), but enumerates its map directly, since every way to shunt forms a tree. Elephant Shop uses no search at all: its hints, jars and map all come from a fewest-coins table (dynamic programming) in its own `logic/`. Lantern Bridge needs the fewest *minutes*, not the fewest moves, so it keeps a uniform-cost search in its own `logic/search.ts`, written in the shape of the shared breadth-first search (a key, the steps out of a state with their costs, the goal) so it can move to `shared/` as it is when a second game needs it; the shared search was left unchanged. Little Crane asks the shared search for everything: the fewest moves, the hint's next move, plans checked against the shortest, and the map's distances, over whole arrangements of blocks. Icy Pond's lesson is value iteration, which lives in its own `logic/solver.ts`; it uses the shared search only for walking distance from the fish, to find the long-way squares (where the best signpost leads further from the fish on foot). Say Cheese! uses the shared search for the slides to the photo on 2×2 and 2×3, but keeps two things in its own `logic/` until a second game needs them: A\* (`astar.ts`, the shared `Problem` shape plus a guess), which works out Owl's looks for the map, and the 3×3 table (`table.ts`), a breadth-first search over permutation ranks into a byte array, since 181,440 string keys are too heavy for the shared search. A\* with a guess of 0 is Lantern Bridge's uniform-cost search, so the two are the candidate for a shared search with costs and a guess. Island Hop keeps union-find (`groups.ts`, which islands are joined and the flag colour each group flies) and the cheapest-way solver (`solver.ts`: the cheapest way, the question for the rope on offer, and the cheapest finish from any position) in its own `logic/`, since no other game needs them yet; it uses the shared search only for the way round between two islands on a given set of ropes (`paths.ts`). Light the Lamp uses no search: its levels are small enough to list every circuit, so circuit evaluation (`rules.ts`, the power at every spot and lamp), every circuit and what it makes the lamp do (`circuits.ts`), the checking and Try every way (`play.ts`), the hints (`hints.ts`) and the map's numbers (`map.ts`) all live in its own `logic/`. A folder that holds only design documents, such as a mock (`dining-philosophers`, `twenty-questions`, `twisty-cube`, `weigh-and-sort`), is a game still being designed; the build skips it until it has an `index.html`. Written 2026-11-23, simplified 2026-11-27, brought up to date 2026-12-05.

This repo holds small browser games that teach children computer-science ideas. River Crossing (农夫过河) is the first, Golden Acorn (金橡子, the take-away game against a robot) the second, Turtle Tower (乌龟搬家, the Tower of Hanoi) the third, Shy Dragons (害羞的小龙, the N-queens puzzle) the fourth, Treasure Cave (寻宝山洞, the wumpus world) the fifth, Little Train Yard (火车排排队, railway shunting with a stack) the sixth, Elephant Shop (大象小卖部, the coin change problem) the seventh and Lantern Bridge (夜过独木桥, the bridge and torch problem) the eighth (see [next-game-options.md](next-game-options.md)). This document says where things go and how to get there.

The guiding rule: **one package, plain folders.** No npm workspaces, no per-game `package.json`, no internal packages. Add structure only when a real game needs it.

## Target structure

```
algorithms-for-kids/
├─ package.json          one set of dependencies and scripts
├─ package-lock.json
├─ tsconfig.json         type-checks every game and shared/
├─ vite.config.ts        one build and test setup for every game
├─ README.md             what the project is, the list of games, how to run them
├─ .gitignore
│
├─ games/
│  ├─ river-crossing/
│  │  ├─ index.html
│  │  ├─ README.md       how to play, how it is put together
│  │  ├─ src/
│  │  │  ├─ logic/       rules and solver: pure TypeScript, no DOM
│  │  │  ├─ art/
│  │  │  ├─ ui/
│  │  │  ├─ i18n.ts
│  │  │  ├─ main.ts
│  │  │  └─ styles.css
│  │  ├─ tests/
│  │  └─ docs/           this game's brief and mock
│  ├─ take-away/         same shape
│  ├─ tower-of-hanoi/    same shape
│  ├─ n-queens/          same shape
│  ├─ wumpus-world/      same shape
│  ├─ train-yard/        same shape
│  ├─ coin-change/       same shape
│  ├─ bridge-and-torch/  same shape, with its own uniform-cost search in logic/
│  ├─ blocks-world/      same shape
│  ├─ grid-world/        same shape, with its own value iteration in logic/
│  ├─ sliding-puzzle/    same shape, with its own A* and 3×3 table in logic/
│  ├─ minimum-spanning-tree/  same shape, with its own union-find and cheapest-way solver in logic/
│  └─ logic-gates/       same shape, with its own circuit evaluation, checking and hints in logic/
│
├─ shared/               code that two or more games actually use
│  ├─ search.ts          breadth-first search (River Crossing, Tower of Hanoi, Treasure Cave's walking route, Train Yard, Little Crane, Icy Pond's walking distances, Say Cheese!'s slides to the photo on 2×2 and 2×3, Island Hop's ways round)
│  └─ tests/
│
├─ scripts/
│  ├─ build.mjs          builds every game
│  └─ hub.mjs            writes play/index.html and play/404.html
│
├─ play/                 committed builds, ready to double-click or upload as a website
│  ├─ index.html         the hub: pick a game
│  ├─ 404.html           shown by the web host for a wrong address
│  ├─ river-crossing/index.html
│  ├─ take-away/index.html
│  ├─ tower-of-hanoi/index.html
│  ├─ n-queens/index.html
│  ├─ wumpus-world/index.html
│  ├─ train-yard/index.html
│  ├─ coin-change/index.html
│  ├─ bridge-and-torch/index.html
│  ├─ blocks-world/index.html
│  ├─ grid-world/index.html
│  ├─ sliding-puzzle/index.html
│  ├─ minimum-spanning-tree/index.html
│  └─ logic-gates/index.html
│
└─ docs/                 repo-wide docs only: this file, next-game-options.md, algorithms.md
```

## Rules

### Games

- Each game lives in `games/<slug>/`. The slug is the puzzle's name in kebab-case (`river-crossing`, `take-away`), not the algorithm it teaches.
- A game owns its rules, art, strings, tests and design docs. Deleting the folder removes the game.
- Games never import from each other. Anything two games need goes into `shared/`.
- Keep the rules separate from the drawing: `src/logic/` is pure TypeScript with no DOM, and is where the tests point. Build the logic and its tests before the drawing.

### Shared code (`shared/`)

- A plain folder, imported as `@shared/<file>` (for example `import { el } from '@shared/dom'`). The alias is set once, in `tsconfig.json` and `vite.config.ts`.
- Code moves into `shared/` only when a second game needs it. Do not extract in advance.
- It holds no game content: no strings, no art, no cue scores. Those stay in the game.
- Vite only bundles what a game imports, so a game never carries shared code it does not use.

### Build

- Every game builds to **one self-contained HTML file** (script, styles and SVG art inlined) that runs when double-clicked from a shared drive. The `singleFile` plugin in `vite.config.ts` does this, with the older-tablet targets (Safari 14, Chrome 87).
- There is one `vite.config.ts` for all games. A game folder is passed to it by path.
- `play/` is committed so nobody needs Node to play. Only `npm run release` writes to it; never edit it by hand. Run it when a version is ready to hand out, not on every commit.
- `npm run release` also writes `play/index.html`, the hub page that links every game, and `play/404.html` (`scripts/hub.mjs`). It takes each game's name, blurb and icon from the `<title>`, `<meta name="description">` and icon in `games/<slug>/index.html`, so write the title as `English · 中文` and the description as English then Chinese. The hub uses the same `algorithms-for-kids.lang` setting as the games.
- To deploy, upload the `play/` folder itself (for example by drag and drop to Cloudflare Pages), at the site root. Links between pages are relative, except that `404.html` links home with `/`, because the host serves it at any wrong address, at any depth. That one link only works on the live site.
- Each game's `dist/` is scratch output and stays git-ignored.

### Docs

- A game's brief and mocks live in `games/<slug>/docs/`. Its player-facing and developer notes live in `games/<slug>/README.md`.
- Root `docs/` is only for things that span games.

### Saved settings

- The language choice is shared across games: store it under `algorithms-for-kids.lang`.
- Everything else is per game, under `<slug>.<name>` (for example `river-crossing.muted`).

### Credit line

- Every game shows the credit as plain text with no links, in its `index.html` inside `#app`: `<div class="kf-foot">© 2026 Ke Yang 杨珂</div>`. Children play these, and a stray tap must not lead out of the game. Its style moves to `shared/` along with the other shared styles.
- The full credit, with the Home and LinkedIn links (opening in a new tab), goes in the READMEs and on the two site pages, `play/index.html` and `play/404.html`, which are for grown-ups as much as children.

## Root files

`package.json`:

```json
{
  "name": "algorithms-for-kids",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --config vite.config.ts",
    "test": "vitest run",
    "build": "tsc --noEmit && node scripts/build.mjs",
    "release": "tsc --noEmit && node scripts/build.mjs --release"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vite": "^6.0.0",
    "vitest": "^3.0.0"
  }
}
```

Day to day:

```
npm run dev -- games/take-away     # play one game at http://localhost:5173
npm test                           # every game's tests and shared/'s
npm run build                      # type-check, build every game to its dist/
npm run release                    # same, but into play/<slug>/index.html
```

`vite.config.ts` keeps today's settings and the `singleFile` plugin, and adds:

```ts
resolve: { alias: { '@shared': fileURLToPath(new URL('./shared', import.meta.url)) } },
test: { include: ['games/*/tests/**/*.test.ts', 'shared/tests/**/*.test.ts'], environment: 'node' },
```

`tsconfig.json` keeps today's `compilerOptions`, and adds `"paths": { "@shared/*": ["./shared/*"] }` and `"include": ["games/*/src", "games/*/tests", "shared", "vite.config.ts"]`.

`scripts/build.mjs`:

```js
import { build } from 'vite';
import { existsSync, readdirSync } from 'node:fs';

const release = process.argv.includes('--release');
// A game joins the build once it has an index.html; a new game can start as docs only.
const slugs = readdirSync('games', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(`games/${entry.name}/index.html`))
  .map((entry) => entry.name);

for (const slug of slugs) {
  await build({
    root: `games/${slug}`,
    configFile: 'vite.config.ts',
    build: { outDir: release ? `../../play/${slug}` : 'dist', emptyOutDir: true },
  });
}
```

## Applying it

### Step 1: move River Crossing into `games/` (before game 2 starts) — done

1. `git mv` `index.html`, `src/` and `tests/` into `games/river-crossing/`.
2. `git mv` `docs/river-crossing-build-prompt.md` and `docs/ui-mock/` into `games/river-crossing/docs/`.
3. Split the README: the game's sections (how to play, how it is put together) move to `games/river-crossing/README.md`; the root README becomes a short list of games plus how to run them.
4. Update `package.json`, `tsconfig.json` and `vite.config.ts` as above, and add `scripts/build.mjs`.
5. Verify: `npm test` and `npm run build` pass, then `npm run release` and double-click `play/river-crossing/index.html`.
6. Commit the moves on their own, so history shows them as renames.

### Step 2: start game 2 (`take-away`) — done

Done 2026-11-27. As well as the table below, `src/ui/fullscreen.ts` moved to `shared/` (it is generic too), and the language setting moved from `river-crossing.lang` to `algorithms-for-kids.lang` (the old key is read once and copied). `shared/` now holds `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts` and `styles.css`, with tests for i18n, audio and full screen in `shared/tests/`. The shared-code move was committed on its own.


1. Create `games/take-away/` with `index.html`, `src/logic/`, `tests/` and `docs/`.
2. When it first needs them, move `src/ui/dom.ts` and `src/ui/motion.ts` into `shared/`. Both are already generic.
3. Split these only as far as the new game actually needs:

| River Crossing file | Moves to `shared/` | Stays in the game |
|---|---|---|
| `src/i18n.ts` | language detection and storage, `say`, placeholders and line wrapping | the strings |
| `src/ui/audio.ts` | Web Audio setup, synth, soft clipper, mute | the cue scores |
| `src/styles.css` | palette, buttons, cards, focus ring, font stack, credit line | scene and layout styles |

`src/logic/solver.ts` stays in River Crossing. Consider sharing search code when Tower of Hanoi (game 3) needs the same breadth-first search.

### Step 3: game 3 (`tower-of-hanoi`) shares the search — done

Done 2026-11-27. The breadth-first search moved from River Crossing's `src/logic/solver.ts` into `shared/search.ts`, over a small interface: a key for a state, the steps out of a state, and whether a state is the goal. It gives reachable states, distances to the goal (searched backwards along reversed moves, so it is right even when moves can't be undone) and shortest routes; its tests are in `shared/tests/search.test.ts`. River Crossing's `solver.ts` keeps its exports, now built on it, and its own tests pass unchanged. Tower of Hanoi's `src/logic/solver.ts` uses the same search for hints and the map. The move was committed on its own.

## Later, only when needed

- **A 3D game:** see "3D games" below.
- **CI:** once there is a remote, a job that runs `npm test` and `npm run release` and fails if `play/` changed. The same job can publish `play/` as a website.

The hub page (`play/index.html`) was added 2026-11-27.

## 3D games

A small 3D game (geometry built in code, a fixed camera, a few small textures) fits this structure as it is. It is one more folder in `games/`, with `three` added to the root `package.json`. Only games that import `three` bundle it, so the 2D games stay small. The build already inlines every imported file (`assetsInlineLimit` is set very high), so the game is still one file to double-click. Its rules and solver still go in `src/logic/` with tests, and its drawing goes in `src/render/` (scene, camera, loaders) in place of `src/art/`. The buttons, cards and other controls stay as HTML on top of the canvas and use `shared/` as usual. Keep 3D helpers in the game until a second 3D game exists.

Check these when the first 3D game starts:

1. **Per-game build settings.** Every script uses the root `vite.config.ts`, so a game cannot change a setting for itself yet. If a 3D game needs to, change `scripts/build.mjs` and the `dev` script to use `games/<slug>/vite.config.ts` when it exists, merged over the root config with Vite's `mergeConfig`. That is a few lines.
2. **Old tablets and the three.js version.** The build targets Safari 14 and Chrome 87. three.js r163 and later need WebGL2, which Safari only has on by default from version 15. Either stay on three r162 or older, or accept that 3D games won't run on those tablets. Test on a real school tablet before committing to 3D. All games share one version of `three`.
3. **Asset size.** Inlined files grow by about a third. A few MB of models and textures is fine; tens of MB is not. Draco-compressed models need a decoder loaded from separate files, which a double-clicked page cannot fetch, so avoid Draco (meshopt embeds its decoder in JavaScript). A game whose assets are too big to inline needs a web server and a build that outputs a folder (`play/<slug>/` plus an `assets/` folder), so it can no longer be handed out as one file. Prefer geometry built in code. Use Git LFS if large binaries end up in the repo.
4. **One script file only.** The `singleFile` plugin inlines only the entry script and the CSS. A Web Worker or a dynamic `import()` would stay a separate file and fail when the page is opened by double-click. This applies to 2D games too, but 3D code (physics, loaders) uses them more often. Avoid them, use Vite's `?worker&inline`, or set `build.rollupOptions.output.inlineDynamicImports: true`.

Verified so far: one root config builds a game folder by path, resolves `@shared`, and outputs one HTML file. Not yet verified: a three.js build in this setup, or opening a 3D build by double-click.
