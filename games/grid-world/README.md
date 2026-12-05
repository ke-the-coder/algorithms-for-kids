# Icy Pond · 滑滑冰湖

A small browser game for children aged about 6 to 10: the 4×3 grid world from introductory AI, told as a frozen pond. Penguin chicks want the fish on the far side, but the ice is slippery: a step goes the way it aims 8 times in 10 and slides sideways otherwise, and next to the water a slide means a splash.

The point is what it teaches, which is **planning when moves are chancy: the answer is not one path but a signpost on every square, because a chick might end up anywhere, and near danger the safe long way round beats the short way.** Level 1 is a short tutorial: the child steers Bobo alone, one step at a time, and a spinner decides each step. From level 2 the child puts up signposts (a policy) and presses Go, and ten chicks follow them at once, each with its own luck. One run shows roughly the average, and the score is the exact average. The short way along the water loses chicks to splashes; the long way round brings nearly all of them home. The map after a run shows value iteration working each square's number out, round by round.

Nothing is ever "game over". A splash sends a chick to the bank, where the seal pushes it out and takes a fish as thanks; a chick that wanders too long is carried home tired. Poor signposts just cost stars, and the map shows why.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the 4×3 grid world from Russell and Norvig's textbook. On a slippery grid, a move goes the intended way 8 times in 10 and slips sideways otherwise. One square holds a reward and one a penalty.

**谜题：** 拉塞尔和诺维格教科书里的 4×3 网格世界。在打滑的网格上，每走一步，10 次里有 8 次朝想走的方向走，其余时候会往旁边滑。有一个格子有奖励，有一个格子有惩罚。

**Algorithm: Markov decision processes (MDPs), policies and value iteration.** When moves are chancy, the answer is a *policy*: what to do from every square. Each square's *value* is the average reward from there when following the best policy. Value iteration works the values out in rounds: each round, every square looks at where each move could land, weighs those squares' values by their chances, takes the best move, and subtracts the cost of a step (the Bellman update). After enough rounds the numbers stop changing, and the best move on each square is the best policy.

**算法：马尔可夫决策过程（MDP）、策略和值迭代。** 当每一步都有运气成分时，答案是一个"策略"：从每个格子出发该怎么走。每个格子的"价值"，就是从那里出发、按最好的策略走，平均能得到的回报。值迭代一轮一轮地把价值算出来：每一轮，每个格子都看看每种走法可能落到哪里，按机会大小把那些格子的价值加权，选最好的走法，再减去走一步的代价（贝尔曼更新）。算到足够多轮，数字就不再变化，每个格子上最好的走法合起来就是最好的策略。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/grid-world   # play at http://localhost:5173
npm test                          # the logic tests (every game's)
npm run release                   # type-check, then build to play/grid-world/index.html
```

The build is a single file, `play/grid-world/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

### Level 1: learn the ice

- **Tap a square next to Bobo** (not the rock) to pick it. A yellow ring, a fan of arrows (orange "8/10" ahead, "1/10" to each side, red with a water drop where a slide means the water, gold for the fish) and a verdict ("Up: 8 times in 10 Bobo gets there. But 1 time in 10 he slides into the water!") show what could happen, and the ice wheel is recoloured for that move.
- **Go**, or a second tap on the same square, spins the wheel, and the slice it stops on is what happens. The outcome is decided first and the wheel then stops inside a slice that belongs to it, so the wheel never lies. Bobo waddles, belly-slides sideways, or bumps the rock or bank with dizzy stars, leaving footprints and skid marks.
- **A splash** puts Bobo's head up in the water with a coral ring. The card has one button, **Back to the start**: he climbs out by the igloo and waddles back. Steps keep counting.
- Reaching the fish wins. The tutorial isn't graded: no stars, no map.

### Signpost levels (2 to 4)

- **Put up signposts.** Tap an ice square to pick it, then tap one of the petals around it (up, down, left, right) to put up a signpost, or drag a path from Bobo across the ice to put one on each square it crosses. Tap the signpost's own petal again to take it down; **Clear** takes them all down. A picked square with a signpost shows the same fan as level 1, and the ice panel lists its three outcomes in words. Unlike level 1, nothing ever calls a signpost safe or risky.
- **Go** sends the ten chicks off together, one tick at a time, each following the signpost on its own square with its own luck. Chicks share squares in little crowds. Home is a fish in the bucket; a splash rings the water, the chick goes to the bank and the seal pops up for its fish. The seagull takes one fish for every 25 steps, all chicks counted together, so long wandering costs too. A chick still on the ice after 40 steps of its own is carried home tired.
- **A lost chick.** If a chick reaches a square with no signpost, the run pauses there with the square ringed, until it gets one; then the run carries on.
- **The tally** beside the pond counts fish caught, the seal's and the seagull's (with its 25-pip meter) as the run goes.
- **The result card** gives tonight's dinner (caught − seal − seagull, which can be below zero), and then the score that counts: these signposts' exact average, as fish from 100 chicks, in a bar beside the best signposts' average. If this run was far from the average, a line says the ice was kind or unkind today. **Change signposts** goes back to planning with the signposts kept (tapping the ice does too), **See the map** opens the map, and **Next level** appears from 2 stars.
- **Stars** come from the average, never from the run: three within 2 of the best, two within 15, one otherwise. Two stars open the next level. Progress (best stars, the furthest level and each level's last signposts) is kept in the browser, and the game opens at the furthest level reached with its signposts up.
- **Hint** first asks a question ("The short way goes right past the water. Is there a safer way round?"). Asked again, it picks the square that most needs a signpost or a better one, puts a pulsing ring and a pointer on it, and says which signpost to try and why. Asked a third time it switches off. Following the second hint again and again reaches the best average on every level. Level 1's hints work the same way, for Bobo's next step.

### The map

The map shows every square's value (as fish per 100 chicks, shaded from cold to warm) and its best signpost, at any round of value iteration. It opens at the settled round ("Round 18 · done"); back and forward step through the rounds, and Play runs them all in about 8 seconds with a soft plink per round. Tapping a square shows **how its number is worked out** from the round before: the best signpost, its three outcomes with their chances and the values they land on, "each step −4", and the sum. It opens on the long-way square with the lowest value, where the best signpost points back towards the start.

Everything works with the keyboard as well: Tab moves through the top bar, the squares, the cards and the dock. On level 1 an arrow key picks the square next to Bobo that way, and the same arrow again, or G, goes. On signpost levels, Enter or Space picks the focused square, the arrow keys put up a signpost on it, Backspace or Delete takes it down, and G presses Go. Escape closes a card or the map. Squares have labels such as "Row 3, square 2: ice, signpost points up, picked", and what happens is read out in a polite live region ("Off they go! Ten chicks are on the ice.").

## The levels

| Level | Pond | Ice | The short way | The best signposts | Rounds to settle |
|---|---|---|---|---|---|
| 1 · The pond | the textbook 4×3: rock, a hole in the ice, the fish | normal (8 / 1 / 1) | steered, not scored | steered, not scored | 19 |
| 2 · Open water | 5×4, a wall of rocks, open water along the bottom | normal | 9 per 100 chicks, 1 star | 56, 3 stars | 18 |
| 3 · The crack | 5×4, two rocks, a hole by the start, ice on all sides | thin (6 / 2 / 2) | −3, 1 star | 38, 3 stars | 35 |
| 4 · Bonus | level 2's pond on thin ice | thin | −52, 1 star | 30, 3 stars | 31 |

"The short way" is the signposts a child is likely to try first: right along the ice beside the water. On level 4 it loses more fish than it catches.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    rules.ts    the pond, the four directions, where a step can end up and its chances
    levels.ts   the four levels, as data
    solver.ts   value iteration: every round's values, the settled values, best signposts, long-way squares
    evaluate.ts the exact average of any set of signposts (40-step cap), and stars
    run.ts      a run of ten chicks, tick by tick: home, splash, the seal, the seagull, tired, lost
    result.ts   the result card's numbers, and whether the ice was kind or unkind
    steer.ts    level 1: Bobo's moves and the wheel's slices
    hints.ts    the question and the signpost to try
    map.ts      the map's rounds and the "how is it worked out" sum
    progress.ts stars, the furthest level, the last signposts, saving
  art/        hand-drawn inline SVG: the pond and its water, the chicks and Bobo, the seal, the seagull, scenery, icons
  ui/         the scene, the ice panel and tally, the cards, the map view, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the breadth-first search (`search.ts`, only for walking distance and to find the long-way squares), the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles.

Three things worth knowing before changing anything:

- **The score and the solver use the same numbers.** Per chick, home is +1, a splash −1 and each step −0.04 (the seagull's one fish per 25 steps). So a set of signposts' average is exactly the start square's value under those signposts, and the best signposts' average is the map's number on the start square, apart from the 40-step cap, which changes it by less than 1 on every level. The tests check the settled values, best arrows and settling rounds of all four levels, level 1 against the textbook, and that on every signpost level the short way earns 1 star and the best signposts 3.
- **The thin-ice numbers are what the rules give.** The brief's figures for levels 3 and 4 can't come from its own rules (on level 4, (3,2) pointing right works out to 45, not 54), so the levels and tests use the computed values. One square on level 4 settles below zero (−8, at the start of the bottom row's long way), which the tests allow on that level only.
- **One scene, three layouts.** The pond is drawn in a 1200 × 590 space, scaled to fit and anchored to the bottom. On tablets and laptops the side column (message, ice panel or tally) sits to the right of the pond; on upright phones it moves below a tighter view of the pond; on phones held sideways the top bar floats and the side column narrows. The game picks the scene's viewBox and places the petals so each is at least 44 px across, and `styles.css` does the rest.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are at the top of `ui/audio.ts`: soft taps for signposts, a waddle per tick, a rising "whee" for a slide and a bonk for a bump, a splash with bubbles, the seal's bark, a gulp for each chick home, the seagull's "kee-ow", the wheel's ticks slowing to a stop, and a fanfare with one chime per star. With "reduce motion" switched on in the operating system, the chicks jump square to square without sliding or waddling, a run still goes tick by tick (faster) so it can be followed, the wheel lands without spinning, the bobbing, ripples and snowflakes are left out, and the confetti lies still.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
