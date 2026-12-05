# Little Crane · 小吊车

A small browser game for children aged about 6 to 10: the blocks world from introductory AI, told as a toy crane on a building site. Coloured blocks stand on the ground, and a picture board shows the tower to build. The child works the crane: tap a block to lift it, then tap where it goes. The crane can only lift a block with nothing on top of it.

The point is what it teaches, which is **planning, and goals that get in each other's way: a block counts as done when it sits on what the picture says, but more blocks done doesn't always mean closer, and sometimes you have to take a finished part apart.** The board puts a ✓ by each block that is already sitting on the right thing, so counting ✓ is tempting. Level 4 (the Sussman anomaly) starts in its trap: red already sits on green, so two of the three blocks have their ✓, yet the picture is still three moves away, because red has to come off again before green can go on blue. The map after the win shows it. Levels 5 and 6 go further: the child plans every move in the head first, then presses Go and watches the crane run the plan.

Nothing is ever "game over". A covered block makes the crane stop on top of the stack with a friendly "It's stuck!", and nothing is counted; a long route just costs stars, and the map shows it.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the blocks world, the standard example in AI planning, and its best-known trap, the Sussman anomaly (described by Gerald Sussman in the early 1970s). A robot arm moves one clear block at a time to build a target stack. In the anomaly, the start is C on A with B alone, and the goal is A on B on C. Doing either half of the goal first gets in the way of the other.

**谜题：** 积木世界，是人工智能规划里的标准例子，还有它最有名的陷阱：Sussman 异常（杰拉尔德·萨斯曼在 20 世纪 70 年代初提出）。机械臂每次移动一块上面没有东西的积木，要搭出目标的那一叠。在这个异常里，开始时 C 压在 A 上、B 单独放着，目标是 A 在 B 上、B 在 C 上。先完成目标的哪一半，都会妨碍另一半。

**Algorithm: STRIPS planning, and why goals interact.** STRIPS describes each action by what must be true before it and what it changes, and a plan is a sequence of actions that reaches the goal. A simple planner that finishes one subgoal at a time, counting goals done, fails on the Sussman anomaly: sometimes you must undo progress to get the whole goal. Searching over whole arrangements (13 for three blocks, 73 for four) with breadth-first search always finds the shortest plan, 3 moves here.

**算法：STRIPS 规划，以及目标为什么会互相影响。** STRIPS 用"做之前必须成立什么"和"做之后改变什么"来描述每个动作，一个计划就是能达到目标的一串动作。一个一次完成一个子目标、数着完成了几个目标的简单规划器，会在 Sussman 异常上失败：有时你必须拆掉已经完成的部分，才能达成整个目标。对所有摆法（3 块积木有 13 种，4 块有 73 种）做广度优先搜索，总能找到最短的计划，这里是 3 步。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/blocks-world   # play at http://localhost:5173
npm test                            # the logic tests (every game's)
npm run release                     # type-check, then build to play/blocks-world/index.html
```

The build is a single file, `play/blocks-world/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Tap a block, then tap where it goes.** Tapping anywhere in a spot's column means its top block. The crane glides over, lowers, grips with a clack and lifts the block; dashed outlines appear where it could land (they never say which is right). Tap another spot to put it there, on top of whatever stands there, or its own spot to put it back, which costs nothing. An empty spot with nothing held just wiggles.
- **Only what sits on what matters.** The picture doesn't care which spot a tower stands on. So moving a lone block from the ground to another empty spot is just tidying: it happens, but it isn't counted and isn't a step on the map.
- **It's stuck!** Tapping a block with something on it sends the crane down onto the top of that stack, where it can't reach. The tapped block shivers, the ones above wobble, a dashed coral ring and a "!" mark the stack, and a card names the block sitting on it. **OK** raises the grabber; tapping any block also closes the card and goes ahead. Nothing is counted.
- **So close?** After a move, when the block just moved has its ✓ but a block somewhere under it doesn't, the beaver's lavender card points out that the block underneath still has to move and the new one is in the way. It stays until the next tap. It shows on plan levels too, as a move is planned.
- **Hint** first asks a question about the bottom of the picture, with that block ringed. Asked again, it shows the next move of a shortest solution from wherever the child is, with a bouncing pointer and a pulsing ring: which block to lift, where to put the held one, or (holding a block no shortest solution moves next) to put it back. Asked a third time it switches off. It stays on across moves.
- **Undo** takes back the last move; with a block lifted, it just puts it back. **Restart** starts the level again.
- **Stars.** Three for the fewest moves, two for up to twice that, one for more. Winning once opens the next level. Progress (stars and the furthest level) is kept in the browser, and the game opens at the furthest level reached.
- After a win, **See the map** shows every way the blocks can stand and the child's path through them, with any "on, then off again" loop drawn as a loop and labelled.

### Plan levels (5 and 6)

The crane parks and the beaver thinks: the blocks fade and gain a white dashed outline inside a lavender dotted frame, because the child is moving them in the head. Each move the child makes floats the faded block to its new place and is added to the plan strip in the dock (Now, then a small picture after each move, then a "?" slot for the next one, then **Go**); the newest picture is outlined. Plans hold up to 12 moves; past that the strip shakes. When it is long, the earliest moves fold into a "+3" chip. Undo takes the last move off the plan, Restart clears it, and the counter shows the plan's length. A block that is covered in the plan gets the "It's stuck!" card, and "So close?" still shows as moves are planned. Go pulses once the imagined blocks match the picture, but can be pressed with any plan.

On **Go** the blocks snap back to where they really are and the crane runs the plan, one move after another, lighting each tile and counting up. If the plan builds the picture, the win is scored on the plan's length ("Your plan worked first time!" if it did on the first run). If not, "Not the picture yet!" shows what it built, and **Back to planning** returns to the imagined blocks with the plan kept, to change.

Everything works with the keyboard as well: Tab moves through the top bar, the blocks (or, with a block held, the spots) and the dock; Enter or Space lifts or puts down; the keys 1 to 4 do the same for each spot; G presses Go; Escape puts a lifted block back and closes a card or the map. Blocks and spots have labels such as "Blue block, on the red block" and "Spot 3: empty", and moves are read out in a polite live region ("Red block onto the green block. 2 moves. So close: green still has to move.").

## The levels

| Level | Blocks | Start → picture | Fewest moves | Map |
|---|---|---|---|---|
| 1 | 2 | blue on red → red on blue | 2 | 3 arrangements |
| 2 | 3 | all on the ground → red on green on blue | 2 | 13 |
| 3 | 3 | red on green on blue → turned upside down | 3 | 13 |
| 4 | 3 | red on green, blue alone (the Sussman anomaly, one step into its trap) → red on green on blue | 3 | 13 |
| 5 (plan) | 4 | blue on red, purple on green → purple on red on blue on green | 4 | 73, drawn in rings |
| 6 (plan) | 4 | green on purple on blue, red alone → purple on red on green on blue | 5 | 73, drawn in rings |

The maps for 2 and 3 blocks are drawn as a flower, with everything on the ground in the middle; the 73 arrangements of 4 blocks are drawn in rings by how many moves they are from that middle, with pictures only along the child's path, at the start and finish, and in the middle.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    rules.ts    spots, stacks and arrangements, lifting and moving (or why not), tidying, ✓, "So close?"
    levels.ts   the six levels, as data
    solver.ts   fewest moves and shortest plans from anywhere, through the shared breadth-first search
    hints.ts    the question's picture, and the next move for a block lifted or not
    plan.ts     plans: adding and taking off moves, the 12-move limit, running a plan
    map.ts      every arrangement and move, the flower and ring layouts, the child's path and its loops
    progress.ts stars, the furthest level, saving
  art/        hand-drawn inline SVG: the blocks, the crane, the beaver, the site and board, icons
  ui/         the scene and the crane's motion, the cards, the plan strip, the map view, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the breadth-first search (`search.ts`), the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles.

Three things worth knowing before changing anything:

- **The rules only see what sits on what.** The game keeps blocks on numbered spots, so the crane has somewhere to put them, but the solver, the ✓, the map and winning all work on the *arrangement*: the stacks, with the spots forgotten. That is why a lone block moved to another empty spot is a tidy-up, not a move, and why a picture is matched on any spots.
- **The solver is the source of truth.** Fewest moves, hints and the map's distances all come from one breadth-first search over arrangements, backwards from the picture. The tests check the numbers that make the levels work: 13 and 73 arrangements, a single shortest plan for levels 1 to 5 and two for level 6, and that "red on green" on level 4 has more ✓ than the start yet is further from the picture.
- **One scene, three layouts.** The site is drawn in a 1200 × 590 space with the ground at y = 500, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges. On tablets and laptops the message card floats over the sky and the win card sits right of the blocks; on upright phones the card has a band on top and the picture board moves up onto the crane's jib; on phones held sideways the top bar floats and the card moves to a side column. The game picks the scene's viewBox, and `styles.css` does the rest. The plan strip shares the dock row from about 900 px wide and gets its own row above it below that.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are at the top of `ui/audio.ts`. Each block has its own note (red lowest, then green, blue and purple), played when it is lifted and when it lands, with a motor hum while the crane travels, a clack as the fingers close, a chime for each ✓ earned, and a whistle for Go. With "reduce motion" switched on in the operating system, every move still happens at once, a plan still runs move by move so it can be followed, and the swaying, bouncing, marching rings and falling confetti are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
