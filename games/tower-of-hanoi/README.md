# Turtle Tower · 乌龟搬家

A small browser game for children aged about 6 to 10: the Tower of Hanoi, told as a turtle family moving house. The turtles are stacked on the left rock in a pond, biggest at the bottom, and want to get to the sunny rock on the right. They move one at a time, and a big turtle can never sit on a smaller one.

The point is what it teaches, which is **recursion: to move a big tower, first move the smaller tower on top of it out of the way. That is the same puzzle, one size down.** Two things in the game carry it. Once the child has moved a tower of 2 by hand, Frog learns how, and on the next level Frog can carry the 2 smallest turtles as a tower (still one turtle at a time, just fast), so 3 turtles become "Frog's tower to the middle, big turtle across, Frog's tower on top". And the win card shows the fewest moves for each tower so far (3, 7, …) and asks the child to guess the next one: double it and add one. After a win, a map shows every situation in the puzzle; laid out by the recursion, it comes out as a Sierpiński triangle.

A wrong move is never "game over". "Too heavy!" puts the turtle back, lifted and ready, as if nothing happened; a long route just costs stars, and the map shows it.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the Tower of Hanoi, invented by Édouard Lucas in 1883. Move a tower of discs from one peg to another, one disc at a time, never putting a bigger disc on a smaller one.

**谜题：** 汉诺塔，由爱德华·卢卡斯在 1883 年发明。把一叠圆盘从一根柱子搬到另一根，每次只能搬一个，大盘子永远不能压在小盘子上。

**Algorithm: recursion.** To move a tower of *n*, move the tower of *n* − 1 on top out of the way, move the biggest disc, then move the *n* − 1 tower back on top: the same puzzle, one size down. The fewest moves are 1, 3, 7, 15, 31, …, or 2ⁿ − 1 (double the last and add one). All 3ⁿ positions, drawn with their moves, form a Sierpiński triangle: a picture of the recursion.

**算法：递归。** 要搬 *n* 个圆盘的塔，先把上面 *n* − 1 个的塔挪开，再搬最大的那个，然后把 *n* − 1 个的塔搬回它上面：同一个谜题，小了一号。最少的步数是 1、3、7、15、31……也就是 2ⁿ − 1（把上一个数翻倍再加一）。把全部 3ⁿ 个局面和它们之间的走法画出来，就是一个谢尔宾斯基三角形：递归的一幅画像。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/tower-of-hanoi   # play at http://localhost:5173
npm test                              # the logic tests (every game's)
npm run release                       # type-check, then build to play/tower-of-hanoi/index.html
```

The build is a single file, `play/tower-of-hanoi/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Tap a turtle, then tap a rock.** Tapping anywhere in a rock's column picks up its top turtle; it lifts with a glow, and dashed rings appear on the other two rocks (the rings never say which rock is allowed). Tap another rock to put it down there, or its own rock to put it back, which costs nothing. An empty rock gives a small friendly shake.
- **Too heavy.** Putting a turtle on a smaller one shows what would happen (a wobble, a squashed "oof"), a dashed ring and a "!", and one button: **Put it back**. Nothing is counted.
- **Frog's trick** (the big green button). Frog learns towers from the child: winning a level with k turtles teaches it towers of k. On a level with n turtles it offers the biggest tower it knows, up to n − 1. Tap it and Frog lifts the k smallest turtles as one tower, if they are stacked together; tap a rock and Frog plays the moves quickly, one turtle at a time, and they count like any other moves. Tap the tower's own rock or the button again to cancel. On level 1 Frog is still watching.
- **Hint** first asks a question ("The big turtle wants the sun. Who is in its way?"), and asked again shows the next move of a shortest solution from wherever the child is, with a pointer and a pulsing ring, or suggests Frog when a shortest solution starts with Frog's whole tower.
- **Undo** takes back the last move, or the whole of Frog's last trick; with a turtle lifted, it just puts it back. **Restart** starts the level again.
- **Stars.** Three for the fewest moves, two for up to twice that, one for more. Winning once opens the next level. Progress (stars, the furthest level, what Frog knows) is kept in the browser, and the game opens at the furthest level reached.
- After a win, **See the map** shows every situation and the child's path, with a shortest path dashed alongside when theirs was longer.

Everything works with the keyboard as well: Tab moves through the top bar, the three rocks and the dock; Enter or Space on a rock picks up or puts down; the keys 1, 2 and 3 do the same for the left, middle and sunny rock; F toggles Frog's trick; Escape puts a lifted turtle back and closes a card or the map. Moves are read out in a polite live region.

## The levels

| Level | Turtles | Fewest moves | Frog's tower (once learned) | Map |
|---|---|---|---|---|
| 1 | 2 | 3 | none: Frog is watching | 9 situations |
| 2 | 3 | 7 | 2 | 27 situations |
| 3 | 4 | 15 | 3 | 81 situations |
| 4 (bonus) | 5 | 31 | 4 | 243, drawn as dots |

On the last level the ladder's "?" is for 6 turtles, which has no level; tapping it shows 63.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    rules.ts    states, legal moves, applying a move (or why not), winning, 2ⁿ − 1
    levels.ts   the four levels, as data
    solver.ts   shortest solutions from anywhere, through the shared breadth-first search
    frog.ts     Frog's tower: where it can be lifted from, and its plan, written as the recursion
    hint.ts     the question's turtle, the next move, and when to suggest Frog
    map.ts      every state and move, each state's place in the Sierpiński triangle, paths
    progress.ts stars, the furthest level, what Frog knows, saving
  art/        hand-drawn inline SVG: the turtles, Frog, the pond and rocks, icons
  ui/         the scene and its motion, the cards, the map view, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the breadth-first search (`search.ts`, which River Crossing uses too), the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles.

Three things worth knowing before changing anything:

- **The rules are data.** A `Level` is just an id and a number of turtles; a state is the rock each turtle is on, smallest first. The search, the hints, Frog's offer and the map all follow from that.
- **The solver is the source of truth for hints and the map.** Hints come from a breadth-first search from wherever the child is, not from the formula. Frog's plan is the classic recursion, and the tests check that it agrees with the search. The map's positions come from the recursion too (the biggest turtle's rock picks a corner, the rest are placed inside it with the other two rocks swapped), so nothing on the map is typed in, and a test checks that every move joins two places exactly one step apart.
- **One scene, three layouts.** The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges. On tablets and laptops the message card floats over the sky; on upright phones the scene is a band on top of the dock with the card above it; on phones held sideways the card moves to a side column. The CSS in `styles.css` does all three.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are at the top of `ui/audio.ts`. Each turtle has its own note, lower for bigger turtles, played when it is picked up and when it lands, so Frog's trick plays the recursion as a little tune. With "reduce motion" switched on in the operating system, every move still happens (quickly and in a straight line, Frog's included), and the idle animation, hops, cheering and falling confetti are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
