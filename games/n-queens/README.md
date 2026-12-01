# Shy Dragons · 害羞的小龙

A small browser game for children aged about 6 to 10: the N-queens puzzle, told as baby dragons moving into caves on a cliff. Each dragon owns one ledge and needs a cave on it. Dragons are shy: no dragon may see another along its ledge, straight up or down, or slantwise. The child moves them in one at a time, top ledge first.

The point is what it teaches, which is **cross out what a choice rules out, and when you're stuck, go back to your last choice and try the next one** (constraint propagation and backtracking). Three things carry it. When a dragon moves in, its sight lines flash out and every cave it can see on the ledges still to fill gets a ✗ in its colour, so a dead end shows before the child gets there. **Go back**, the big button in the middle, sends the last dragon out; if the child was stuck, the cave it left gets footprints, because that choice is used up. And after a win, a map draws the whole search as a tree, with the child's own path on it.

A wrong move is never "game over". "I can see you!" shows who sees whom, and **Put it back** returns the dragon as if nothing happened. There is no score: going back is the method here, not a mistake.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the N-queens puzzle, which grew out of the eight queens puzzle posed by Max Bezzel in 1848. Place *N* queens on an *N*×*N* board so that no two share a row, column or diagonal. A 4×4 board has 2 solutions, 5×5 has 10, 6×6 has 4 and the standard 8×8 board has 92.

**谜题：** N 皇后问题，源自马克斯·贝瑟尔在 1848 年提出的八皇后问题。在 *N*×*N* 的棋盘上放 *N* 个皇后，任意两个都不在同一行、同一列或同一条斜线上。4×4 的棋盘有 2 种解法，5×5 有 10 种，6×6 有 4 种，标准的 8×8 棋盘有 92 种。

**Algorithm: backtracking, with constraint propagation.** Place one queen per row, top to bottom. After each placement, cross out every square it attacks in the rows below (constraint propagation, or forward checking), so dead ends show up early. When a row has no square left, go back to the last choice and try its next option (backtracking). This is a depth-first search over partial solutions, and its tree is small enough to draw.

**算法：回溯，加上约束传播。** 每行放一个皇后，从上往下放。每放一个，就把它在下面各行能攻击到的格子都划掉（约束传播，也叫前向检查），这样死胡同会提前显现出来。当某一行没有格子可放时，就回到上一个选择，试它的下一个选项（回溯）。这是对部分解的深度优先搜索，它的搜索树小到可以画出来。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/n-queens   # play at http://localhost:5173
npm test                        # the logic tests (every game's)
npm run release                 # type-check, then build to play/n-queens/index.html
```

The build is a single file, `play/n-queens/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Tap a cave on the glowing ledge.** The next dragon flies beside its ledge, which glows yellow; each ledge flies a pennant in its dragon's colour. The dragon flies across, ducks into the cave, pops up and looks around: its sight lines flash out in eight directions, and ✗ marks pop in on every cave it can see on the ledges still to fill. A ✗ takes the colour of the topmost dragon that sees that cave. Then the next dragon hops out of the nest.
- **Taps that can't do anything** get a small movement and nothing else: a cave on another ledge waves that ledge's pennant, and footprints wiggle. Tapping a dragon that has moved in flashes its sight lines again.
- **The wrong move.** Tapping a cave with a ✗ flies the dragon in anyway. It and every dragon that can see it cover their eyes and shiver, a coral line with a "!" joins them, and the card offers **Put it back**. Nothing is counted.
- **Stuck.** When every cave on the glowing ledge has a ✗ ("nowhere to go"), or a ✗ or footprints ("tried every cave"), or a ledge further down is already all ✗ ("dead end ahead"), the empty ledge gets a dashed coral ring and a "!", the last choice's cave pulses yellow, and Go back turns orange. In the dead-end-ahead case the child may still move the flying dragon in.
- **Go back** sends the last dragon to move in back out beside its ledge, and the flying one back to the nest. Footprints go on the cave it left only if the child was stuck; otherwise they were just changing their mind. Footprints only ever sit on the glowing ledge and the ledges above it.
- **Hint** first asks a question ("Look ahead…", or when stuck, "Which choice did you make last?"), and asked again gives the move: a cave, with a bouncing pointer and a pulsing ring, or "go back". The move comes from a search from wherever the child is and prefers a way they haven't found yet.
- **Restart** empties the cliff. On level 1 the message slot teaches the control with captions; from level 2 it stays quiet unless there is a hint or a card.
- **Winning** shows the shelf of ways found on this level ("1 / 2"), whether this way is new, and how many times the child went back, as a plain fact. **Find another way** starts the level again keeping the shelf, **See the map** shows the search tree, and **Next level** moves on. Finding one way opens the next level. Progress (the ways found on each level and the furthest level) is kept in the browser, and the game opens at the furthest level reached.

Everything works with the keyboard as well: Tab moves through the top bar, the caves of the glowing ledge and the dock; Enter or Space on a cave moves the dragon in; the keys 1 to 6 pick a cave on the glowing ledge, counting from the left; Backspace is Go back; Escape puts a dragon back after a wrong move, and closes a hint or the map. Each cave's label says whose ledge it is and what is in it, and moves are read out in a polite live region.

## The levels

| Level | Dragons and cliff | Ways | Map | New here |
|---|---|---|---|---|
| 1 | 4, 4×4 | 2, mirror images of each other | 17 boards: 4 dead ends, 2 ways | the captions; going back |
| 2 | 5, 5×5 | 10 | 54 boards: 4 dead ends, 10 ways | lucky first tries; many ways to collect |
| 3 | 6, 6×6 | 4 | 131 choices, drawn as dots: 44 dead ends (20 of them ahead), 4 ways | dead ends ahead |

The cliff face is a fixed square, so the caves get smaller as the levels grow, and the dragons scale with them.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    rules.ts    seeing, the ✗ marks, moving in (or why not), going back and footprints, the stuck cases, winning
    levels.ts   the three levels, as data
    search.ts   every way to fill a cliff, a way that can still be finished from here, the hint
    tree.ts     the search tree for the map, its tidy layout, and the child's path through it
    progress.ts the ways found on each level, the furthest level, saving
  art/        hand-drawn inline SVG: the six dragons, the cliff and scenery, ✗ marks, footprints, little boards, icons
  ui/         the scene and its motion, the cards, the map view, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles. It does not use the shared breadth-first search: this game's search is depth first and crosses things out, so it lives in its own `logic/`.

Three things worth knowing before changing anything:

- **The rules are data.** A `Level` is an id, a size and how many ways there are; a cliff in progress is the cave of each dragon that has moved in (top ledge first) and the footprints on each ledge. The ✗ marks, the stuck cases, the hints and the map all follow from that, and the tests check the counts (2, 10 and 4 ways; 17, 54 and 131 boards) against the logic.
- **The search is the source of truth for hints and the map.** The hint's move comes from a depth-first search from wherever the child is, skipping footprints and preferring a way not yet found. The map's tree, its layout (leaves left to right, each parent centred over its children) and the child's numbered path all come from `logic/tree.ts`; nothing on the map is typed in.
- **One scene, three layouts.** The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges. On tablets and laptops the message card sits to the right of the cliff (not top centre, where it would cover the top ledges); the game measures the cliff's right edge and starts the card just past it. On upright phones a fixed band for the card sits above the scene, which is cropped to the cliff; on phones held sideways the card moves to a side column. The CSS in `styles.css` and `layout()` in `ui/game.ts` do all three.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are at the top of `ui/audio.ts`. Every cave has a note, low on the left and high on the right, so a dragon moving in plays its cave's note, and a finished way plays as a tune, one note per dragon from the top ledge down: every way sounds different, and a way and its mirror image sound like each other upside down. With "reduce motion" switched on in the operating system, every change still happens (dragons move, ✗ marks and footprints appear) at once and without travel, sight lines show briefly without moving, and the idle animation and confetti are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
