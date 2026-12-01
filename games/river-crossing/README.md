# River Crossing · 农夫过河

A small browser game for children aged about 6 to 10, built around the classic puzzle: a farmer has to get a wolf, a sheep and a cabbage across a river, and the boat only holds the farmer and one passenger.

The point is the thinking, not the puzzle: looking ahead, seeing a situation as a state you can reason about, and finding out for yourself that sometimes you have to bring something back to go forwards. So a wrong move is never "game over". The boat goes, the bank left behind shows what would happen (nothing is ever eaten), and one tap puts everything back.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the wolf, goat and cabbage problem (also told as a fox, a goose and a bag of beans), one of the river-crossing puzzles collected by Alcuin of York around the year 800. Here the goat is a sheep. The boat holds the farmer and one passenger; left alone, the wolf eats the sheep and the sheep eats the cabbage.

**谜题：** 狼、羊和白菜过河问题（也有狐狸、鹅和一袋豆子的版本），是约克的阿尔昆在公元 800 年前后收集的过河谜题之一。原题是山羊，这里是绵羊。船上除了农夫只能再坐一个；没人看着的时候，狼会吃羊，羊会吃白菜。

**Algorithm: state-space search, breadth-first search.** Describe the puzzle as *states* (who is on which bank) joined by *moves* (one crossing), and it becomes a maze from the start state to the goal state. Breadth-first search explores the maze in rings (every state 1 move away, then 2, and so on), so the first time it reaches the goal it has found a shortest route. There are 10 safe states, and the shortest solution takes 7 crossings, including bringing the sheep back: going backwards to go forwards.

**算法：状态空间搜索，广度优先搜索。** 把谜题写成一个个"状态"（谁在河的哪一边），用"走法"（过一次河）把状态连起来，谜题就变成一座从起始状态通向目标状态的迷宫。广度优先搜索一圈一圈地探索它（先是走 1 步能到的所有状态，再是 2 步，依此类推），所以第一次碰到目标时，找到的就是一条最短的路。这个谜题有 10 个安全状态，最短的解法要过 7 次河，其中要把羊带回去一次：退一步才能前进。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/river-crossing   # play at http://localhost:5173
npm test                              # the logic tests (every game's)
npm run release                       # type-check, then build to play/river-crossing/index.html
```

The build is a single file, `play/river-crossing/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- Tap the wolf, the sheep or the cabbage to put them in the boat; tap again to take them out. Tapping a second passenger swaps them. Dragging a passenger onto the boat works too.
- Tap **Go** (or the boat) to cross. The farmer always rows, and whoever rode along hops out on arrival.
- **Undo** steps back one crossing, **Restart** starts over, and **Hint** first asks a question and then, if asked again, shows the next move.
- The round button with four corners, top right, fills the whole screen (handy on a tablet); tap it again, or swipe down, to come back. It only appears where the browser can do this, so not on an iPhone.
- After a win, **See the map** shows the whole puzzle as a maze, with your path and the shortest one.

Everything works with the keyboard as well: Tab moves between the passengers, Go and the buttons; Enter or Space presses; Escape closes a hint or the map.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    puzzle.ts   state, legal moves, applying a move, unsafe pairs, winning
    levels.ts   the classic level, as data
    solver.ts   breadth-first search: shortest routes, distances to the goal
    hints.ts    which question and which next tap to hint at
    graph.ts    the puzzle as a maze, for the map
  art/        hand-drawn inline SVG: the cast, the two backdrops, icons
  ui/         the scene, the buttons and cards, the map view, sound, layout
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic and the map layout
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

Three things worth knowing before changing anything:

- **The rules are data.** `Level` says who has to cross, who can row, how many seats the boat has, and who can't be left with whom. The logic, the solver, the hints and the map are all driven from that. A new level is a new `Level` plus a `Skin` (which drawing each item uses); the hand-tuned map positions in `ui/mapLayout.ts` fall back to an automatic arrangement for a level that has none.
- **The solver is the source of truth for hints and the map.** Hints are computed from wherever the player is. The map's pictures, dead ends and both paths come from `buildPuzzleMap` and the solver; only the positions are typed in, and a test checks that they match the graph exactly.
- **There are two scene designs.** `land` (1024×768) is used for tablets, laptops and phones held sideways; `port` (390×844) turns the river on its side for phones held upright. `ui/layouts.ts` holds the coordinates for both and picks whichever draws the characters larger in the window.

Sound is synthesised in the browser, so there are no audio files. Each key moment has a short musical cue in the same key: hopping in rises and hopping out falls, setting off across rises and rowing back falls, a wrong move gets a soft sung "uh-oh", and a win gets a fanfare with one chime per star. The scores are plain data at the top of `ui/audio.ts`, and `MASTER` in the same file is the overall volume.

With "reduce motion" switched on in the operating system, pieces still move to their new places, but quickly and in a straight line, and the idle animation, hops, wake and falling confetti are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
