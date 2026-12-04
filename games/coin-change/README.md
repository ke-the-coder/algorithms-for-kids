# Elephant Shop · 大象小卖部

A small browser game for children aged about 6 to 10: the coin change problem, told as a shop run by an elephant. The child wants something from the counter (a toy boat, an ice cream, a balloon) and pays for it from their purse. The shop's coins are mostly not everyday money but odd values such as 1, 3 and 4. The price is a row of dots on a green mat, and each coin covers as many dots as it is worth, so "pay exactly" means "fill every dot". The challenge is to do it with **as few coins as you can**.

The point is what it teaches: **grabbing the biggest coin first works for everyday money but not for odd coins, so you need to remember the best way to pay each smaller amount** (greedy versus dynamic programming). Three things carry it. **Even fewer?**: pay 6 with 4 + 1 + 1 and the elephant takes it, but says it knows a way with just 2, and the child goes looking and finds 3 + 3. **The coin jars**: on later levels the elephant keeps a jar for every amount, each holding the fewest coins that make it, so paying 10 becomes "a 3, plus jar 7"; on the last level the child fills the jars themselves, from small amounts to big ones. And after a win, **the map** draws every jar from 0 to 12 with an arc from the smaller jar it was built from, and shows where biggest-first uses more.

A wrong move is never "game over". Paying too much leaves the coin hanging past the end of the mat with a dashed outline, the elephant looks worried ("no change!"), and **Take it back** puts things right. Every exact payment is a success: three stars for the fewest coins, two for keeping a payment with more.

## The puzzle and the algorithm · 谜题和算法

**Problem:** the change-making problem: pay an exact amount with the fewest coins.

**问题：** 找零钱问题：用最少的硬币正好付清一个金额。

**Algorithm: greedy algorithms versus dynamic programming.** The greedy method takes the biggest coin that still fits, again and again. It gives the fewest coins with everyday coins (1, 2, 5), but not with odd ones: with coins 1, 3 and 4, greedy pays 6 as 4 + 1 + 1 (three coins), but 3 + 3 uses two. Dynamic programming solves every smaller amount first and remembers the answers: fewest(0) = 0, and fewest(*n*) = 1 + the smallest fewest(*n* − *c*) over the coins *c* ≤ *n*. The table of remembered answers is the algorithm, and in this game it is the shelf of coin jars.

**算法：贪心算法与动态规划。** 贪心的办法是一次次拿还放得下的最大硬币。用日常的硬币（1、2、5）时，它能得到最少的硬币，但用奇怪的硬币就不行：硬币是 1、3、4 时，贪心付 6 元是 4 + 1 + 1（三枚），而 3 + 3 只要两枚。动态规划先解决每一个更小的金额，并把答案记下来：付 0 元要 0 枚；付 *n* 元，就是一枚硬币 *c* 加上付 *n* − *c* 元最少要的硬币，每种硬币都试一遍，留下最少的。那张记下答案的表就是这个算法，在这个游戏里，它就是架子上的硬币罐子。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/coin-change   # play at http://localhost:5173
npm test                           # the logic tests (every game's)
npm run release                    # type-check, then build to play/coin-change/index.html
```

The build is a single file, `play/coin-change/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Tap a coin on the purse.** One like it arcs over to the mat and lands at the next free dot; its bar grows across the dots it covers, with a notch at each dot it passes, so a 4 visibly covers four dots. The purse never runs out. Each dot has a note of a rising scale, ending on the price's dot, so every coin plays a quick run and a full mat climbs to the top note.
- **Tap a coin on the mat** to take it back; the coins after it slide left. **Undo** takes back the last thing put down. **Restart** clears the mat for the same price.
- **Pay** is dim until every dot is covered, then it turns orange and bounces. Tapping it early shakes the mat and says how many dots are still empty; nothing is counted.
- **Too much.** A coin that would go past the last dot lands anyway and hangs over the end, dashed coral with a marching ring and a wobbling "!". The card says why ("4 and 3 make 7, but the price is 6. The elephant has no change.") and offers **Take it back**; Undo, Escape and tapping that coin do the same. While it shows, the purse coins only wobble.
- **Even fewer?** Paying with more coins than the fewest gets a lavender card with the elephant thinking: your coins and their count, an arrow, and as many "?" coins as the fewest. **Try again** clears the mat for the same price; **Keep it** takes the payment for two stars. Undo just closes the card. On jar levels there is no Keep it, because a jar must only ever hold the fewest coins.
- **The jars** (levels 4 and 5). Tapping a jar pours its coins onto the mat as one group, marked with a small jar tag. Only jars no bigger than the dots left can be poured; the one that fits exactly what is left glows and bobs, and the ones too big fade. The jar for the current price is the dashed "?" jar. After a fewest payment the elephant writes the label, the coins pour from the mat into the jar, and the lid pops on.
- **Hint** first asks a question ("Think: could just 2 coins fill all 6 dots?", or on jar levels "Which jar holds the rest?"), and asked again gives the move, with a bouncing pointer and a pulsing ring: put in a coin, pour a jar, take something back ("Take the 1 back and try a 4."), or "Filled the best way. Press Pay!". The move comes from the table, from wherever the child is. A third ask hides it.
- **Winning**: the coins hop and play their runs again, the elephant cheers and jumps, the item hops over to the child and confetti falls. The card shows the stars, the coins paid as (3) + (3) with the count, and **Play again**, **See the map** and **Next level**. Any win opens the next level. Progress (the best stars per level and the furthest level) is kept in the browser under `coin-change.progress`, and the game opens at the furthest level reached.

Everything works with the keyboard as well: Tab moves through the top bar, the purse coins, the coins on the mat, the jars that can be poured, and the dock; Enter or Space activates the focused one; the digit keys put down a coin of that value; Backspace is Undo; Enter pays when Pay is ready; Escape takes back an overpay and closes a card or the map. Labels say what each thing is ("Coin worth 3", "Jar 7: 2 coins", "The mat: 6 dots, 5 covered"), and changes are read out in a polite live region.

## The levels

| Level | Coins | Price (item) | Fewest | Biggest first | New here |
|---|---|---|---|---|---|
| 1 | 1, 2, 5 (everyday coins) | 8 (a toy boat) | 3: 5 + 2 + 1 | the same | the control; biggest first works with everyday coins |
| 2 | 1, 3, 4 | 6 (an ice cream) | 2: 3 + 3 | 3: 4 + 1 + 1 | Even fewer?: biggest first can lose |
| 3 | 1, 4, 5 | 8 (a teddy) | 2: 4 + 4 | 4: 5 + 1 + 1 + 1 | it happens with other coins too |
| 4 | 1, 3, 4, jars 1 to 9 filled | 10 (a balloon) | 3: 4 + 3 + 3 | 4: 4 + 4 + 1 + 1 | the jars: one coin plus a smaller jar |
| 5 | 1, 4, 5, jars 1 to 3 filled | 4, 5, 6, 7, 8 (a lollipop, a duck, a present, sweets, a beach ball) | 1, 1, 2, 3, 2 | at 8: 4 coins instead of 2 | filling the jars, from small to big |

On level 5 the items come one after another; after each fewest payment the elephant fills that jar ("Jar 6 is full! Next: 7.") and the next item arrives with a fresh mat. The last item is the test: 8 is "a 5 plus jar 3" (4 coins) or "a 4 plus jar 4" (2 coins), and the jars on the shelf show both. The mat is a fixed width, so the dots get narrower as the price grows.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    table.ts    the fewest-coins table (dynamic programming), each jar's coins, biggest first, every fewest payment, "still on track?"
    levels.ts   the five levels, as data
    rules.ts    the mat: putting a coin or a jar down (or over the price), taking a group back, paying
    shop.ts     the visit: the item on the counter, the jars and how each looks, filling a jar, level 5's run of items
    hint.ts     the first ask and the second ask's move
    map.ts      the map's data: jars 0 to 12, their arcs, both rows, the child's hops
    progress.ts the best stars per level, the furthest level, saving
  art/        hand-drawn inline SVG: the coins, the elephant, the shop and purse, the jars, the goods, icons
  ui/         the scene and its motion, the cards, the map view, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles. It does not use the shared breadth-first search: this game needs a table filled from small amounts to big ones, not a search, so that lives in its own `logic/table.ts`.

Three things worth knowing before changing anything:

- **The rules are data.** A `Level` is its coins, its prices and items, and its kind of jars (`none`, `ready` or `fill`). The mat is a list of groups, each one coin from the purse or everything poured from one jar. The tests check the table against the brief (fewest and biggest first for 0 to 12, where biggest first loses up to 50), and walk every mat reachable in six moves on levels 1 to 4 to check that following the hints always ends in a fewest payment.
- **The table is the source of truth.** The jars the elephant fills, the "Even fewer?" count, every hint and everything on the map come from `fewestTable`. A mat can still become a fewest payment exactly when its coins plus the fewest for what is left make the fewest for the price, so the hints need no search. A jar only ever gets a fewest payment.
- **One scene, three layouts.** The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges; each layout has its own position table in `ui/scene.ts`. On tablets and laptops the card floats top centre over the awning (on a jar level's win it sits low, over the empty mat, so the jar just filled stays in view). On upright phones the shop is re-arranged (the jars on a high shelf, the elephant in the middle, purse coins 1.28 times bigger) and the card sits on the bunting; on phones held sideways the HUD floats over the awning, the card moves to a side column and the elephant is drawn smaller.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are in `ui/audio.ts`. The price's dot is always C6 and each dot below it is one step down the C major scale, so 3 + 3 sounds like two runs and 4 + 1 + 1 like a run and two single steps, and a full mat always ends on home. With "reduce motion" switched on in the operating system, coins appear on the mat and leave it, and jars fill, at once and without travel; the idle animation, the bouncing and the falling confetti are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
