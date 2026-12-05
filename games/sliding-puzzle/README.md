# Say Cheese! · 拍全家福

A small browser game for children aged about 6 to 10: the sliding tile puzzle, told as animal friends lining up for a family photo. Each friend has their own spot in the picture on the easel. Tap a friend next to the empty spot and they slide into it. Get everyone into their own spot, and Owl hops into the empty corner and takes the photo.

The point is what it teaches, which is **a good guess of how far you still have to go tells you where to look first, but sometimes you have to step away to get closer.** Four things carry it:

- **Footprints.** Each friend wears a little badge with their steps from their spot: rows apart plus columns apart. The counter in the top bar adds them up as one pip per step, in each friend's colour, next to the slides so far. Every slide changes the total by exactly one, so the caption can always say "one footprint fewer" or "one more footprint", and the footprints at the start are the fewest slides it could possibly take.
- **Making way.** From level 3 on, the friends sometimes have to step aside: in a stuck position, where every slide adds a footprint, the caption says so and asks "Who could make way?". On level 5 there's a trap: the slide that takes a footprint away isn't the best one.
- **"Even better?"** When everyone is in place but some slides went away from the spots, Owl says what a lovely photo it is, shows the child's slides (green − for a step closer, plum + for a step away) beside the same number of "?" slides with the quicker total, and never says how. **Keep this photo** is always there.
- **The map.** After a level, the ways the friends can stand are laid out by how many slides they are from the photo, with the child's route in orange and the quickest in green. On the bonus level there are 181,440 ways, far too many to draw, so the map draws only the 20 that Owl looked at, and a panel shows how many Owl would have looked at counting friends not in place (132) or not counting at all (3,697).

The child makes every choice: there is no auto-play or "watch the solution", and the hint gives one slide at a time.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the sliding tile puzzle (the 8-puzzle on 3×3). Slide pieces into the empty space until the picture is put back together. The game grows from 2×2 (12 ways to stand) to 2×3 (360) to 3×3 (181,440).

**谜题：** 滑块拼图（3×3 的叫八数码）。把一块块往空格里滑，直到拼回原来的图。游戏从 2×2（12 种站法）到 2×3（360 种）再到 3×3（181,440 种）。

**Algorithm: heuristic search and A\*.** A heuristic is a quick guess at how far you are from done. A\* always looks next at the position with the smallest "slides so far + guess to go", and as long as the guess never says more than the truth, the first time it reaches the goal it has a shortest way. The footprints are such a guess (the Manhattan distance), and a good one: on the bonus level, A\* with footprints looks at 20 positions where blind breadth-first search looks at 3,697.

**算法：启发式搜索和 A\*。** 启发函数是对"离完成还有多远"的快速估计。A\* 总是先看"已经走的步数 + 估计还要走的步数"最小的局面；只要估计从不比实际多，它第一次走到终点时找到的就是最短的走法。脚印数（曼哈顿距离）就是这样的估计，而且很准：在奖励关里，用脚印的 A\* 只看了 20 个局面，盲目的广度优先搜索要看 3,697 个。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

### For grown-ups: why it works

**Footprints are the Manhattan distance.** A friend's footprints are the rows plus the columns between where they stand and their spot; the total adds them up over every friend (not Owl, not the empty square). A slide moves one friend one square along a row or a column, so it changes the total by exactly 1, up or down. Three things follow, and the game leans on all of them:

- the slides left are never fewer than the footprints, so the footprints never overestimate (the guess is *admissible*);
- the guess drops by at most 1 per slide, which costs 1 (it is *consistent*), so A\* never has to look at a position twice;
- slides left minus footprints is always even, so a finished game took the starting footprints plus 2 for every slide that added one. That is exactly what "Even better?" shows: each + in the child's trail cost two slides.

On 2×2 the footprints are exact in all 12 ways to stand, which is why level 1's countdown to 0 always works. On 2×3, 63 of the 360 are exact and 89 are stuck; on 3×3, 2,351 of 181,440 are exact and 44,291 are stuck.

**The Owl looks comparison.** On the map, "To find the quickest way, how many ways did Owl look at?" compares three A\* runs from the level's start. Each counts a position as looked at when it comes off the queue, the photo included. Counting footprints is A\* with the Manhattan distance; counting friends not in place is A\* with the misplaced-pieces guess (also admissible, but weaker); not counting at all is A\* with a guess of 0, which is breadth-first search. Ties go to the smaller guess, then to the position found first.

| Level | Footprints | Friends not in place | No counting |
|---|---|---|---|
| 1 · Three friends | 5 | 5 | 8 |
| 2 · Picnic photo | 7 | 8 | 32 |
| 3 · Make way | 8 | 10 | 33 |
| 4 · By the pond | 24 | 56 | 146 |
| 5 · Big group photo | 20 | 132 | 3,697 |

**Why half the arrangements can't be solved.** Read the friends row by row, skipping the empty square, and count the pairs that are in the wrong order (*inversions*). A slide along a row doesn't change the reading order at all. On a board with an odd number of columns (3×3), a slide up or down jumps one friend past an even number of others (C − 1 = 2), so the number of inversions stays even or stays odd. The photo has none, so an arrangement with an odd count can never become the photo. On 2×2 and 2×3 (an even number of columns) the same argument works with the inversions plus the empty square's row. Every arrangement can reach every other one with the same parity, so exactly half are reachable: 12 of 24, 360 of 720 and 181,440 of 362,880. The game never shows this to children; a test checks that every level's start is reachable.

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/sliding-puzzle   # play at http://localhost:5173
npm test                              # the logic tests (every game's)
npm run release                       # type-check, then build to play/sliding-puzzle/index.html
```

The build is a single file, `play/sliding-puzzle/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Slide.** Tap a friend next to the empty spot (a small chevron shows which way they can go) and they slide into it. The badge on each friend shows their footprints, with a green tick when they're in their spot. The caption says what happened ("Fox is one step closer to their spot: one footprint fewer!"), a little −1 or +1 floats up from the friend, and the counter's pips go out or come in.
- **A friend not next to the empty spot** shakes. The first time on each level, a coral "Can't jump!" card explains; after that, only the caption does.
- **Stuck.** When every slide adds a footprint, the caption says so and asks who could make way, and Owl thinks.
- **The photo.** With everyone in their spot, Owl hops into the empty corner, the camera flashes, and then:
  - in the quickest number of slides, it's a win: the friends cheer, confetti falls, and the win card shows the stars, the slides and the trail of − and +, with **Play again**, **See the map** and **Next level**;
  - in more, it's **"Even better?"** (Keep this photo completes the level with 2 or 1 stars; Try again starts it again). Stars: 3 for the quickest, 2 for up to 4 slides more, 1 for more than that.
- **Hint** first asks a question that fits the moment:
  - "Think: which slide takes a footprint away?" usually;
  - "every slide here adds a footprint. Who could step aside now and come back later?" when stuck;
  - "the slide that takes a footprint away isn't always the best one. Is someone in the others' way?" at a trap.

  Under the question are the friends who can slide, each with the −1 or +1 their slide would give. Asked again, the hint names one slide ("Slide Bear right.", or "Let Cat make way for now: slide down."), with a yellow ring on the friend and an arrow into the empty spot. Off a quickest way the hint leads to the photo from where the board is now; after "Even better?" it steps back to the last moment the quickest way was still open, and asks its question there. The hint turns off after each slide.
- **Undo** takes back the last slide; **Restart** starts the level again. Neither costs anything.
- **The album** (the grid button in the top bar) shows each level's photo, board size, footprints at the start and best stars. Levels not yet reached are faded with a padlock, and shake when tapped. A win or Keep this photo completes a level and unlocks the next; progress (best stars, furthest level) is kept in the browser, and the game opens at the furthest level reached.

Everything works with the keyboard as well: Tab moves through the top bar, the friends in reading order and the dock; Enter or Space taps the focused friend; an arrow key slides the friend that would move that way into the empty spot (← slides the friend to its right); Escape closes a card, the map or the album. After a slide, focus stays with the friend who moved, and after an ending it goes to the card's main button. Each friend's label says who they are, where they stand, their footprints and whether they can slide; slides, stuck positions, endings and hints are read out in a polite live region.

## The levels

| Level | Board | Friends | Footprints at the start | Quickest | Slides away | Ways to stand | On the quickest way | Quickest plans | Owl looks |
|---|---|---|---|---|---|---|---|---|---|
| 1 · Three friends | 2×2 | Bunny, Fox, Bear | 4 | 4 | 0 | 12 | 5 | 1 | 5 / 5 / 8 |
| 2 · Picnic photo | 2×3 | Bunny, Fox, Bear, Frog, Duck | 6 | 6 | 0 | 360 | 7 | 1 | 7 / 8 / 32 |
| 3 · Make way | 2×3 | Cat, Pig, Duck, Penguin, Frog | 4 | 6 | 1 | 360 | 7 | 1 | 8 / 10 / 33 |
| 4 · By the pond | 2×3 | Frog, Duck, Penguin, Fox, Bear | 8 | 12 | 2 | 360 | 13 | 1 | 24 / 56 / 146 |
| 5 · Big group photo (bonus) | 3×3 | Bunny, Fox, Bear, Frog, Duck, Cat, Pig, Penguin | 10 | 14 | 2 | 181,440 | 22 | 2 | 20 / 132 / 3,697 |

- Level 1 teaches the control and the counter: on 2×2 the footprints are exact, so the countdown to 0 always works.
- Level 2 rewards always taking a footprint away.
- Level 3 is the lesson: both first slides add a footprint, so a child who only ever takes footprints away is stuck at once. Making way once and coming back costs exactly 2 slides.
- Level 4 needs making way twice, at slides 3 and 7 of the quickest way.
- Level 5 is stuck at the start and has a trap at slide 8.

The tests hold every number in this table, and the hint routes from each start.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    levels.ts   the five levels, as data
    rules.ts    boards, footprints, slides, what a tap does, stuck, the ending, stars, rounds with undo
    astar.ts    A* over any puzzle with a guess (the shared/search.ts Problem shape plus h), on a binary heap; breadth-first looks
    table.ts    the 3×3 table: slides to the photo for every one of the 9! arrangements, by permutation rank
    solver.ts   the slides to the photo (shared search on 2×2 and 2×3, the table on 3×3), quickest slides, hint routes, Owl's looks
    hints.ts    the first ask's question and choices, the second ask's slide, the rewind after "Even better?"
    map.ts      which ways to stand are drawn, their columns and rows, the lines, both routes, the sentence's numbers
    progress.ts best stars and the furthest level, saving
  art/        hand-drawn inline SVG from the mock: the friends and Owl, the camera, the frame, the easel, the meadow, icons
  ui/         the scene geometry and sliding, the cards, the map view, the album, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic and the cue scores
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the breadth-first search (`distancesToGoal`, for every way to stand on 2×2 and 2×3, and the `Problem` shape that A\* extends), the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles.

Three things worth knowing before changing anything:

- **The search is the source of truth.** The hints, the rewind, the stars and the whole map come from the slides to the photo, never from the footprints: a position is on a quickest way exactly when the slides so far plus the slides from there to the photo equal the level's quickest. On 2×2 and 2×3 those come from the shared breadth-first search run backwards from the photo. On 3×3 they come from `logic/table.ts`, a breadth-first search over permutation ranks into a 362,880-byte array (255 for "can't be reached"). It is built once, in idle time while level 4 is played or when level 5 first needs it, in about 90 ms in desktop Chrome; the game root's `data-table-ms` says how long it took. A test checks the table against A\* on 300 random positions.
- **A\* is only for Owl's looks.** `logic/astar.ts` is what the map's comparison and the bonus level's 20 drawn positions come from. It stays in this game until a second game needs it. Lantern Bridge's uniform-cost search is the same thing as A\* with a guess of 0, so the two could become one shared search.
- **One scene, three layouts.** The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges (`ui/layout.ts`). The frame grows to fill its area, so 2×2, 2×3 and 3×3 all use the space. On tablets and laptops the caption and cards float over the sky; in portrait they stack above the scene; on phones held sideways they move to a side column. Each friend's tap area is their whole square.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are in `ui/audio.ts`. Each slide is a soft wooden "tok" that lifts a little for a step closer and dips for a step away. Each friend has a note, rising with their number, played when they reach their spot. A questioning "hmm?" plays on arriving at a stuck position and at "Even better?", a "boing" as Owl hops in, and the shutter clicks and whirrs. A win plays the friends' notes in order, ending on a bright chord. With "reduce motion" switched on in the operating system, every slide still happens and the counter still changes, at once, and the sliding, hops, shakes, floating numbers, flash and confetti are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and a stray tap must not lead out of the game.
