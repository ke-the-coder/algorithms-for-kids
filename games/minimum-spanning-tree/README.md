# Island Hop · 小岛串门

A small browser game for children aged about 6 to 10: the minimum spanning tree, told as bunnies on little islands in a lagoon. Hoppy lives on Harbour Island and wants every bunny to be able to visit every other. Captain Otter rows up on her raft selling rope bridges, **one at a time**, each between two islands and each with a price in shells. For each rope the child says **Build!** (and pays) or **No thanks** (and the rope is gone for good). The aim is to join every island, directly or through others, for as few shells as possible.

The point is what it teaches: **a rope is worth buying only if there's no cheaper way round, using ropes you've built or cheaper ropes still to come.** Captain Otter decides the order, so "always build the cheapest" is never on offer, and each rule of thumb works once and then fails. On level 1 the ropes come cheapest first and "build it unless it closes a loop" is exactly right. On level 2 they are jumbled and the same rule spends 26 shells against the best 23. Level 3 brings the most expensive first, where the opposite rule is exactly right. On the bonus level neither works. Only the real question always wins.

Nothing is ever "game over". Building a loop or letting go of the last rope to an island stops the game with one gentle sentence and a **Take it back** button. Other mistakes just cost stars, and the result card and the map show why.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** connect every island to every other (directly or through others) with bridges of different costs, as cheaply as possible.

**谜题：** 用造价不同的桥把所有岛连起来（直接连或者经过别的岛），花的钱越少越好。

**Algorithm: minimum spanning trees, Kruskal's and Prim's algorithms, union-find.** A bridge belongs in the cheapest network exactly when its two islands can't be joined using only cheaper bridges (the cycle property). Kruskal's algorithm (1956) looks at the bridges cheapest first and builds each one that doesn't close a loop; union-find keeps track of which islands are already joined. Prim's algorithm grows one joined group outwards from a starting island, always by the cheapest bridge that reaches a new island. Both end with the same bridges.

**算法：最小生成树，克鲁斯卡尔和普里姆算法，并查集。** 一座桥属于最省的连法，当且仅当只用更便宜的桥连不起它两头的岛（圈性质）。克鲁斯卡尔算法（1956 年）从便宜到贵一座座地看，不会围成圈的就建，用并查集记住哪些岛已经连通了。普里姆算法从一座岛出发，每次加一座能到达新岛的最便宜的桥，让连好的一群岛往外长。两种做法建出来的桥一样。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/minimum-spanning-tree   # play at http://localhost:5173
npm test                                     # the logic tests (every game's)
npm run release                              # type-check, then build to play/minimum-spanning-tree/index.html
```

The build is a single file, `play/minimum-spanning-tree/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Each level opens** with a card from Captain Otter, one line about today's ropes, and **Let's go!**. Then she rows to the first rope's spot: its price tag grows and turns yellow, its two islands get labels, and the caption names it.
- **The raft panel** shows the offer (both islands, with their flag colour and emblem, and the price), the **Cheaper ropes** button (from level 2), and "Still on the raft:", the prices still to come, cheapest first.
- **Build!** The bridge unrolls, the shells hop to Captain Otter and the counter goes up. The bunnies at both ends cheer, and the flags that change colour flip one after another along the bridges. **Same colour means joined.**
- **No thanks.** The dotted rope fades, its tag floats away, and Captain Otter rows on. That rope won't come back.
- **Cheaper ropes** (from level 2) is a lens that stays on until it is turned off. It gives the built bridges a cyan halo, lights the ropes still to come that are cheaper than the offer, and dims the rest, so "is there a way round?" becomes something to look at.
- **A loop.** Building a rope between islands that are already joined: the bridges round the loop glow coral with marching dashes, and the caption says so ("Oops! Carrot and Mushroom were already joined. This rope makes a loop: 8 shells for nothing."). **Take it back** rolls the bridge up and gives the shells back; **Keep it** carries on with the shells spent (and ends the level at 1 star).
- **The last rope.** Saying no thanks when an island could then never be reached: the rope shows as a coral ghost with a ✕, each cut-off island is ringed and its bunny droops. The only way on is **Take it back**.
- **Undo** takes back the last decision, any number of times, even from the result card.
- **Hint** first asks the question (on level 1, "Do the flags match?"; from level 2 it turns on the lens and asks "Can you get from Pine to Flower on the glowing ropes?"). Asked again, it gives the answer: "already joined", a way round shown as a glowing path along the cheapest finish from here, or "No way round! Build it!", and the right button pulses. A third press turns it off. Following the second ask from wherever the child is always finishes at the cheapest cost from there.
- **All joined.** As soon as every island is joined the level ends, even with ropes left on the raft. Captain Otter rows to her spot and waves, and Hoppy hops out along the bridges to visit every island, each bunny cheering as Hoppy arrives. The result card has the stars as shell badges, "Your bridges" and "Cheapest way" as bars, and a note that names the priciest rope bought that wasn't needed. **Try again**, **See the map**, and **Next level** from 2 stars.
- **Stars:** 3 for the cheapest way, 2 when at most 3 shells over, otherwise 1. Two stars open the next level. Progress (best stars and the furthest level) is kept in the browser, and the game opens at the furthest level reached.

### The map

"Ropes in price order", after See the map. On the left, every rope cheapest first, each with its price, its islands, a status once the steps reach it (a green ✓ for "in the cheapest way", a grey loop arrow for "would close a loop"), and the child's choice as a pill: "You built" or "You passed", green where it matched the cheapest way and coral where it didn't, or a grey "Never came". On the right, a small lagoon with the islands as flag-coloured circles. Two views:

- **Cheapest first** (Kruskal): step through the ropes; each one that joins two colours is built, each one between the same colour is skipped, and the circles take the union-find colours step by step.
- **Grow from Harbour** (Prim): start at Harbour and keep adding the cheapest rope that reaches a new island; the ropes that could do it glow cyan.

Both end with the same ropes. Back and forward step, Play runs the steps at 1.1 seconds each with a soft knot or tap per step, and tapping a row jumps to its step. On short landscape screens the list goes in two columns; on narrow portrait phones the small lagoon sits above the list.

### Keyboard

Everything works with the keyboard as well, with a visible focus ring. Tab moves through the top bar, the cards, the raft panel and the dock. **B** builds, **N** says no thanks, **U** or Backspace undoes, **H** asks for a hint and **C** toggles the lens. On a mistake, **B** or Enter takes it back and **N** keeps a loop. Escape closes a hint or the lens, and leaves the map. On the map, ← and → step, Home and End jump to the start and the end, and Tab moves through the rope rows. Each offer, decision, mistake, hint answer and result is read out in a polite live region ("Next rope: Pine to Carrot, 6 shells. Pine and Carrot are not joined yet.").

## The levels

| Level | Islands, ropes | Order | Cheapest way | Build unless it closes a loop | No thanks unless it's the last way |
|---|---|---|---|---|---|
| 1 · Harbour Bay | 4, 5 | cheapest first | 10 shells | 10 (3 stars) | 15 (1 star) |
| 2 · Lighthouse Rock | 6, 9 | jumbled | 23 shells | 26 (2 stars) | 31 (1 star) |
| 3 · Windmill Isle | 6, 9 | most expensive first | 23 shells | 40 (1 star) | 23 (3 stars) |
| Bonus · The whole bay | 7, 11 | jumbled | 32 shells | 38 (1 star) | 48 (1 star) |

Levels 1 and 3 mirror each other: played cheapest first, every wrong build is a loop the game catches; played most expensive first, every wrong pass cuts an island off. On the jumbled levels both kinds of mistake can slip by, so only the question works. The lens appears from level 2 (on level 1 no cheaper rope is ever still to come).

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    levels.ts   the four lagoons, as data: islands, ropes, prices, the order, the raft's spots
    groups.ts   union-find: which islands are joined, and the colour each group flies
    paths.ts    which islands can be reached on a set of ropes, and the way with fewest ropes
    play.ts     a game is the list of choices; replaying it gives the bridges, shells, flags and mistakes
    solver.ts   the cheapest way, the question for the rope on offer, the cheapest finish, stars
    rules.ts    the rules of thumb a child might try, played out exactly (for the tests)
    map.ts      both map views' steps, statuses and colours, and the child's choices
    layout.ts   where ropes, tags, labels, bunnies and the raft sit, and the phone crops
    progress.ts stars, the furthest level, saving
  art/        hand-drawn inline SVG: the islands and their scenery, the bunnies, Captain Otter and her raft, ropes, icons
  ui/         the scene, the raft panel, the cards, the map view, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the breadth-first search (`search.ts`, for the way round), the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, and the shared base styles. Union-find and the cheapest-way solver live in this game's `logic/`, not in `shared/`.

Three things worth knowing before changing anything:

- **The hint, the result card and the map all come from one question.** For the rope on offer: can its islands be joined on ropes already built or cheaper ropes still to come? Answering it for every rope gives the cheapest finish from any position, whatever came before (the tests check this from every position a child can reach). The hint's way round is drawn along that cheapest finish, so it never uses a rope the child will later be told to let go.
- **The levels are checked, not just typed in.** The tests play every rule of thumb on every level and check the table above, that only the question always wins, that keeping a loop always ends at 1 star, that no two ropes cross or pass over an island, and that no price tag, label or raft spot covers another. Move an island and the tests say what it now crowds.
- **One scene, three layouts.** The lagoon is drawn in a 1200 × 590 space, scaled to fit and anchored to the bottom. On tablets and laptops the side column (the message slot over the raft panel) starts just past the lagoon, placed from the scene's position on screen; on upright phones the message goes on top and the raft panel under a tighter view of the lagoon; on phones held sideways the top bar floats and the raft panel is compact. The tighter views are computed from each level's islands, labels and raft spots.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are in `ui/audio.ts`: a paddle splash when the raft moves, a clink of shells and a wooden rattle for a build, a flutter for flags flipping, the bunnies' two-note "boing", a whoosh for no thanks, a gentle "uh-oh" for a loop and a sad slide for a cut-off island, the rattle backwards for Take it back, a shimmer for the lens and a chime for each hint, a little hop per bridge on Hoppy's visit, and a fanfare with one chime per star. With "reduce motion" switched on in the operating system, bridges appear, flags change and the raft moves instantly, and the glide, the visit, the idle bobbing and the confetti are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
