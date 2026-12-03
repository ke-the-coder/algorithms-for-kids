# Little Train Yard · 火车排排队

A small browser game for children aged about 6 to 10: the railway shunting puzzle, told as a toy train yard. Carriages wait on a track, a dead-end siding runs off to one side, and an engine waits by the platform with a dotted picture behind it showing the order the carriages must join it in. Each tap moves one carriage: the front waiting carriage rolls into the siding, or the siding's carriage nearest the way out rolls out and couples onto the train.

The point is what it teaches, which is **a dead-end siding is a stack: the last carriage in is the first one out, so some trains can't be made at all.** Three carriages can leave in 6 orders and the yard can make only 5 of them; four can make 14 of 24. Four things carry it:

- **Stuck.** When the carriage the train needs is in the siding with another carriage in front of it, the card says exactly that: "The train needs the yellow carriage, but the blue one is in front of it." This is where "last in, first out" is felt.
- **Can't be done?** From level 4, a big plum button lets the child claim that the picture can't be made. On a train that can be made, the hedgehog kindly says so and nothing else happens. On one that can't, the child is right, and proving it is the win. The button arrives on a level whose train *can* be made, so pressing it is never the answer by itself.
- **The bridges.** Write the moves in a row and join each carriage's "in" to its "out" with a bridge. A made train's bridges sit inside each other and never cross, like brackets; the win card draws them. For a train that can't be made, the "You're right!" card shows that two bridges would have to cross.
- **The map.** After a win or a correct claim, every way to shunt the carriages is drawn as a tree, and the trains that can't be made sit apart with no line leading to them.

A wrong move is never "game over". "Not yet!" rolls the carriage back as if nothing happened, "It's blocked!" just says which carriage can move, and "Stuck!" has one button: Undo. There are no stars: each picture can be made in only one way, so there is no "fewest".

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** railway shunting with a single dead-end siding, the setting Donald Knuth used in *The Art of Computer Programming* (1968) to introduce stacks.

**谜题：** 只有一条尽头岔道的铁路调车。高德纳在《计算机程序设计艺术》（1968 年）里就是用它来介绍栈的。

**Algorithm: stacks (last in, first out), and which orders a stack can make.** A dead-end siding is a stack. Carriages go in in their arrival order and come out in any order the stack allows, and not every order is possible: 2 of 2, 5 of 6, 14 of 24 and 42 of 120 (the Catalan numbers). An order is impossible exactly when it has three carriages *a*, *b*, *c* that it wants in that order but that arrived as *b*, *c*, *a*: for *a* to go out first, *b* and *c* must both wait in the siding with *c* in front, so *b* can never leave before *c*. Drawn as matching "in" and "out" brackets, every possible order nests and never crosses: the same idea as checking balanced brackets in code.

**算法：栈（后进先出），以及栈能排出哪些顺序。** 尽头岔道就是一个栈。车厢按到达的顺序进去，再按栈允许的顺序出来，不是每种顺序都排得出来：2 种里排得出 2 种，6 种里 5 种，24 种里 14 种，120 种里 42 种（卡特兰数）。一个顺序排不出来，当且仅当其中有三节车厢 *a*、*b*、*c*，它要的顺序是 *a*、*b*、*c*，到达的顺序却是 *b*、*c*、*a*：*a* 要先出去，*b* 和 *c* 就得都在岔道里等，而且 *c* 在前面，*b* 永远没法比 *c* 先出来。把"进"和"出"画成一对对括号，所有排得出来的顺序，括号都一层套一层、从不交叉，这和检查代码里的括号是否配对是同一个道理。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/train-yard   # play at http://localhost:5173
npm test                          # the logic tests (every game's)
npm run release                   # type-check, then build to play/train-yard/index.html
```

The build is a single file, `play/train-yard/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Tap a carriage to move it.** Each carriage has only one place it can go: the front waiting carriage rolls round the curve into the siding (the rest of the line rolls up by one), and the siding's carriage nearest the way out rolls up the curve and couples onto the train. The points lever flips toward where it is going. Make the train look like the dotted picture.
- **Not yet!** Sending out a carriage the dotted picture doesn't want yet: it rolls partway up the curve, stops and shakes, the next dotted slot turns yellow, and the card says which carriage goes next. **Roll it back**, Escape or a tap in the yard rolls it back. Nothing is counted.
- **It's blocked!** Tapping a carriage that can't move shakes it, and the card names the one that can: the front of the line, or the one nearest the way out. Tapping a carriage already on the train gives a small happy bounce.
- **Stuck!** When the carriage the train needs is buried in the siding, a dashed coral ring marks it and the card's one button is **Undo**. Nothing moves until then. On a level whose train can't be made, from the second time stuck the card asks "Can this train be made at all?" and the centre button pulses.
- **Can't be done?** (from level 4, or the C key). Right on levels 5 and 7: the button turns yellow, the hedgehog cheers, and the card shows the bridges that would have to cross and the reason in words. On the other levels, "It can be done! Keep trying, or tap Hint." The first time level 4 opens, a one-time card introduces the button.
- **Hint** first asks a question ("Which carriage does the train need next? Can it get out right now?"), and asked again gives the next move, with a bouncing pointer and a pulsing ring. Once stuck it says to undo; on a level whose train can't be made it leads toward the furthest the picture can get, which walks into the stuck, and then asks whether the train can be made at all.
- **Undo** takes back the last move; **Restart** starts the level again (a fresh train rolls out of the tunnel). On level 1 a caption teaches the control; from level 2 the slot stays quiet unless there is a hint or a card.
- **Winning** (or a correct claim) completes the level and opens the next. The win card shows the move count and the child's moves as bridges, with **See the map** and **Next level**. Progress (levels completed, the furthest level, whether the level 4 card has been shown) is kept in the browser, and the game opens at the furthest level reached.

Everything works with the keyboard as well: Tab moves through the top bar, every carriage not yet on the train, and the dock; Enter or Space taps the focused carriage; ← brings the front waiting carriage in and → sends the siding's carriage nearest the way out out; C is Can't be done?; Escape closes a card (rolling back a "Not yet!") or the map. Each carriage's label says where it is, the scene's label gives the dotted picture and what comes next, and moves are read out in a polite live region.

## The levels

| Level | Carriages | Dotted picture | Made? | Moves | Yards | Stuck | New here |
|---|---|---|---|---|---|---|---|
| 1 · In and out | red, yellow | red, yellow | yes | 4 | 6 | 1 | the control; stuck if both go in |
| 2 · Swap | red, yellow | yellow, red | yes | 4 | 5 | 0 | the siding swaps them; "Not yet!" if red goes straight back out |
| 3 · Turn it round | red, yellow, blue | blue, yellow, red | yes | 6 | 7 | 0 | the siding turns a whole train round |
| 4 · Mix | red, yellow, blue | yellow, red, blue | yes | 6 | 9 | 2 | out at the right moment; Can't be done? arrives, and this train *can* be made |
| 5 · Can it be done? | red, yellow, blue | blue, red, yellow | no | | 5 | 1 | the impossible train |
| 6 · Four | red, yellow, blue, green | yellow, blue, red, green | yes | 8 | 13 | 3 | longer bridges, more chances to bury the one you need |
| 7 · Four, or not? | red, yellow, blue, green | yellow, green, red, blue | no | | 9 | 2 | the impossible part hides inside a longer train |

Carriages are listed in arrival order, front first, and pictures from the engine back. "Yards" counts every position the two moves can reach; "Stuck" counts the stuck positions a child can get to. The game freezes at a stuck yard, so on levels 6 and 7 one of the "Yards" (a carriage pushed in on top of a stuck yard) is never seen in play. The tests hold all of these numbers.

Carriages are named by colour, and each has a passenger who tells it apart without colour vision: red a fox, yellow a chick, blue a bunny, green a bear. Four carriages are smaller than three (so four fit on every track), and on an upright phone a dismissable chip suggests turning the phone sideways for bigger trains.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    rules.ts    the yard, the two moves, what a tap does (move, not yet, blocked, on the train), stuck
    levels.ts   the seven levels, as data
    picture.ts  which pictures can be made, the reason (a, b, c), the moves a picture would need
    bridges.ts  the bridges from a list of moves, and which ones cross
    solver.ts   through the shared breadth-first search: can it be made, moves left, the next move, the furthest start
    hint.ts     the question's carriage, and the move, the undo or the question
    claim.ts    "Can't be done?": right (with the proof for the card) or "it can be done"
    map.ts      every way to shunt as a tree, its layout, the trains that can't be made, the dead-end line, the path
    progress.ts levels completed, the furthest level, the level 4 card, saving
  art/        hand-drawn inline SVG: the carriages and passengers, the engine, the hedgehog, the yard, icons, little pictures
  ui/         the track geometry and rolling, the scene, the cards, the map view, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the breadth-first search (`search.ts`), the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles.

Three things worth knowing before changing anything:

- **The rules are data.** A `Level` is its carriages in arrival order and its dotted picture; a yard is three lists (waiting, siding, train). The level's `canBeMade` flag is never read by the game: a test checks it against the search, which is what decides.
- **The search is the source of truth.** The hints, the claim, "stuck" and the levels' numbers all come from the shared breadth-first search over yards, with "out" allowed only for the carriage the picture wants next: a picture can be made exactly when the start has a distance to the finished train. The reason in words (`picture.ts`) is checked against the search on every picture of 2 to 5 carriages. The map ignores the picture, and since each moment can be reached in only one way it is enumerated directly as a tree; a test proves each moment has one parent. Nothing on the map is typed in.
- **One scene, three layouts.** The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges. Carriages roll along the rails, round the curves, tilting with them (`ui/track.ts`). On tablets and laptops the message card floats over the sky, and the win card moves to the left over the empty siding so the finished train stays in view; on upright phones the sky is cropped and the card stacks above the scene; on phones held sideways the card moves to a side column. The CSS in `styles.css` and `layout()` in `ui/game.ts` do all three.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are at the top of `ui/audio.ts`. Each carriage has its own note (red lowest, then yellow, blue, green), played softly as it starts to roll and again, brighter, as it couples, so a whole win plays the dotted picture as a tune. A soft clickety-clack runs under each roll. With "reduce motion" switched on in the operating system, every move still happens at once, and the rolling, shakes, bounces, smoke, marching rings and falling confetti are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
