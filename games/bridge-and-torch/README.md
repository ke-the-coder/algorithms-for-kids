# Lantern Bridge · 夜过独木桥

A small browser game for children aged about 6 to 10: the bridge and torch puzzle, told as animal friends walking home at night over a narrow log bridge with one lantern. At most two friends cross at a time, a pair walks at the slower friend's pace, and someone has to carry the lantern back for the others. Each friend wears a badge with the minutes they take to cross, and the lantern's candle lasts a fixed number of minutes.

The point is what it teaches, which is **when steps cost different amounts, the obvious plan is not the cheapest.** With friends who take 1, 2, 5 and 10 minutes, the obvious plan (the quickest friend walks everyone over and comes back each time) takes 19 minutes; the best takes 17, by sending the two slowest over together so their slowness is paid only once. Both take 5 crossings, so the lesson is about minutes, not trips. Four things carry it:

- **The light.** On every level the lantern lasts exactly the quickest time, shown in the top bar as one pip per minute. Picking friends previews the pips their crossing will use, and walking burns them one at a time. The obvious plan runs out of light during its last crossing.
- **"Even faster?"** When everyone gets home but the light ran out on the way, the Moon says so warmly, shows the child's crossings beside the same number of "?" crossings with the quicker total, and never says how. **Keep it** is always there.
- **The map.** After a level, every position of the puzzle is a small picture labelled with the fewest minutes it takes to reach it (the numbers uniform-cost search works out), with the child's route in orange and the quickest in green, each crossing marked with its minutes.
- **Level 4 (1, 4, 5, 6)**, where the trick doesn't help: Bunny walking everyone over takes 17 and the two slowest together take 19. The lesson becomes "add up the minutes", not "always send the slowest two together".

The child makes every choice: there is no auto-play or "watch the solution", and the hint gives one crossing at a time.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the bridge and torch problem. Four friends must cross a narrow bridge at night with one torch (here, a lantern). At most two cross at a time, at the slower one's speed, and someone must bring the light back. They take 1, 2, 5 and 10 minutes. The best is 17 minutes.

**谜题：** 手电筒过桥问题（游戏里是一盏灯笼）。四个朋友晚上要过一座窄桥，每次最多两个一起过，按慢的那个的速度走，过去以后还得有人把灯送回来。他们过桥分别要 1、2、5、10 分钟，最快一共 17 分钟。

**Algorithm: uniform-cost search.** When moves cost different amounts, the fewest moves is not the cheapest plan. Uniform-cost search (the idea behind Dijkstra's algorithm) always grows the cheapest plan found so far, so the first plan to reach the goal is the cheapest. For four friends taking *a* < *b* < *c* < *d* minutes, the quickest time is the smaller of 2*a* + *b* + *c* + *d* (the quickest walks everyone over) and *a* + 3*b* + *d* (the two slowest go together); the trick wins exactly when 2*b* < *a* + *c*.

**算法：一致代价搜索。** 当每一步花的代价不一样时，步数最少不等于最省。一致代价搜索（迪杰斯特拉算法背后的思想）总是先扩展目前花费最少的方案，所以第一个到达目标的方案就是最省的。四个朋友过桥分别要 *a* < *b* < *c* < *d* 分钟时，最快的时间是 2*a* + *b* + *c* + *d*（最快的那个来回送大家）和 *a* + 3*b* + *d*（最慢的两个一起走）中较小的那个；当且仅当 2*b* < *a* + *c* 时，让最慢的两个一起走更快。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/bridge-and-torch   # play at http://localhost:5173
npm test                                # the logic tests (every game's)
npm run release                         # type-check, then build to play/bridge-and-torch/index.html
```

The build is a single file, `play/bridge-and-torch/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Pick, then Go.** Tap one or two friends on the lantern's side: a picked friend hops onto the bridge head with a yellow ring, and tapping it again puts it back. A tag over the bridge shows the crossing's minutes, the pips it will use pulse in the top bar, and the caption says what will happen ("Together they walk at the slower one's pace: 2 minutes. Press Go!"). Then press **Go!**, tap the bridge itself, or press G.
- **When the light won't last**, the caption turns coral ("Only 8 minutes of light left, but this crossing takes 10 minutes.") but Go still works: a warning, not a block.
- **Walking.** The quicker friend lifts the lantern, then the pair walks across at the slower one's pace, the slower in front and the quicker fidgeting behind with a "…" bubble. Each minute a pip goes out and the candle gets shorter. If the light runs out on the way, the lantern greys with a wisp of smoke, a dark veil falls, and they finish the crossing slowly and carefully.
- **Oops cards** (coral, dashed, nothing counted): a third friend gives "Only two at a time!", and a friend on the side without the lantern gives "Too dark over there!". Go with nobody picked shakes and says "Tap one or two friends first."
- **Endings.** Everyone home within the light is a win: the friends jump, the Moon comes out from behind its cloud, confetti falls, and the win card shows the stars, the minutes and the crossings, with **Play again**, **See the map** and **Next level**. Home but over the light is **"Even faster?"** (Keep it completes the level with 2 or 1 stars; Try again restarts). The light used up with someone still waiting is **"The light ran out"**: the friends still waiting snuggle up with "z"s till morning, and the card offers Undo and Start again.
- **Hint** first asks a question that fits the moment (off a quickest route, "those trips used a lot of minutes"; with the lantern across, "who is quickest at bringing the light back?"; otherwise the level's own question), and asked again gives the next crossing, with a bouncing pointer on the friend to tap. It follows the child's picking ("Fox can wait. Tap Fox to step back.", "That's it! Press Go.", or Undo glowing when the plan already used more minutes than it needed). The hint turns off after each crossing. After an ending, Hint steps back to the last moment the plan could still be the quickest, and asks its question there.
- **Undo** takes back the last crossing (or puts picked friends back); **Restart** starts the level again. Neither costs anything.
- **Levels** (the grid button in the top bar) opens "Who's crossing tonight?": each level's friends, light and best stars. Levels not yet reached are faded with a padlock. Getting everyone home, by a win or by Keep it, completes a level and unlocks the next; progress (best stars, furthest level) is kept in the browser and the game opens at the furthest level reached.

Everything works with the keyboard as well: Tab moves through the top bar, every friend on either bank (back row first, left to right), and the dock; Enter or Space taps the focused friend (which can give an oops, as a tap does); G presses Go; Escape closes an oops card, the map or the level picker. After a crossing focus moves to the first friend on the lantern's side, and after an ending to the card's primary button. Each friend's label says who they are, their minutes, which side they are on, whether the light is with them and whether they are picked; crossings, the light going out, endings, oops cards and hints are read out in a polite live region.

## The levels

| Level | Friends and minutes | Light (= quickest) | Fastest walks all | Slowest together | Positions | On a quickest route | Quickest plans | Crossings |
|---|---|---|---|---|---|---|---|---|
| 1 · Three friends | Bunny 1, Fox 2, Bear 5 | 8 | 8 | – | 14 | 6 | 2 | 3 |
| 2 · Four friends | Bunny 1, Fox 2, Bear 5, Snail 10 | 17 | 19 | 17 | 30 | 8 | 2 | 5 |
| 3 · Bear carries the picnic | Bunny 1, Fox 2, Bear 7 (with the basket), Snail 10 | 17 | 21 | 17 | 30 | 8 | 2 | 5 |
| 4 · Count carefully | Bunny 1, Fox 4, Bear 5, Snail 6 | 17 | 17 | 19 | 30 | 14 | 6 | 5 |
| 5 · Five friends (bonus) | Bunny 1, Fox 2, Bear 5, Snail 10, Sloth 12 | 25 | 32 | – | 62 | 18 | 8 | 7 |

Level 1 teaches the control, the light and the pace of a pair (the obvious plan is already the quickest). Level 2 is the classic: the obvious plan ends on "Even faster?". Level 3 lands the same lesson again, saving more. Level 4 is where the trick doesn't help. Level 5 needs both ideas in one plan. The tests hold every number in this table, and check that each level's light equals the search's quickest time.

The friends' looks give their order (quick Bunny with a red scarf, Fox, heavy Bear, Snail carrying its purple shell, and Sloth on the bonus level), and the badge gives the minutes, which belong to the level, not the animal.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    rules.ts    positions, crossings, what a tap does (picked, too many, no light), the endings, stars
    levels.ts   the five levels, as data
    search.ts   uniform-cost search over any puzzle whose steps have costs (shaped like shared/search.ts)
    solver.ts   through the search: fewest minutes from the start and to home, the quickest time, quickest routes and plans
    hints.ts    the first ask's question, the second ask's crossing and target, the rewind after an ending
    map.ts      every position laid out in columns, the lines, both routes, the sentence's numbers
    progress.ts best stars and the furthest level, saving
  art/        hand-drawn inline SVG from the mock: the friends, the Moon and its cloud, the lantern, the night scene, icons
  ui/         the scene geometry and walking, the cards, the map view, the level picker, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic and the cue scores
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles. It does not use the shared breadth-first search: that counts moves, not minutes.

Three things worth knowing before changing anything:

- **The search is the source of truth.** `logic/search.ts` is uniform-cost search with the same `Problem` shape as `shared/search.ts` (a key, the steps out of a state, the goal), plus a cost on each step, and a plain sorted array as its queue; a test checks it agrees with the shared breadth-first search when every step costs 1. The hints, the rewind, the light on every level and the whole map come from it: a position is on a quickest route exactly when the minutes used so far plus the fewest minutes from there to home equal the quickest time. The minutes to home come from a search run backwards from home. It stays in this game until a second game needs it.
- **The rules are data.** A `Level` is its friends quick to slow, their minutes and its light; a position is a bit mask of who is across plus the lantern's side. The `light` column is never trusted: a test checks it against the search.
- **One scene, four layouts.** The scene is drawn in a 1200 × 590 space mirrored about the middle, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges (`ui/layout.ts`). On tablets and laptops the card floats over the sky; in portrait the card stacks above a narrower scene; on upright phones the bridge is shorter still and the friends stand closer, so each friend's tap area stays about 70 px wide; on phones held sideways the card moves to a side column. Each friend's tap area is its whole place on the bank, not just its body.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are in `ui/audio.ts`. Each friend has a note, and the quicker the friend, the higher it is: played softly when picked, and lower when put back. Footsteps patter for a quick walker and plod for a slow one, so a pair sounds like the slower friend; a soft tick marks each minute of light, and a falling "fff" the light going out. A win plays the friends' notes as a rising tune, then a soft chime as the Moon comes out ("Just in time!" ends brighter than "Home!"). With "reduce motion" switched on in the operating system, every crossing still happens and the pips still change, at once, and the walking, hops, shakes, bubbles, confetti and twinkling are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and a stray tap must not lead out of the game.
