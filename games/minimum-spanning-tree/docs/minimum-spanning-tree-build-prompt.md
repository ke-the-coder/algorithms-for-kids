<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the minimum spanning tree game (Island Hop · 小岛串门) from the UI mock

## What we're making and why

Build the next game in this repo: the minimum spanning tree, told as bunnies on little islands in a lagoon. Hoppy lives on Harbour Island and wants every bunny to be able to visit every other. Captain Otter rows up on her raft selling rope bridges. She brings them **one at a time**, each between two islands and each with a price in shells. For each rope the child says **Build!** (and pays) or **No thanks** (and the rope is gone for good). The aim is to join every island, directly or through others, for as few shells as possible. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #23, "Bridges between islands". [algorithms.md](../../../docs/algorithms.md) explains it under "Island Hop".)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the bridges but what they teach: **a rope is worth buying only if there's no cheaper way round, using ropes you've built or cheaper ropes still to come.** For the adult, that is the test for an edge of the minimum spanning tree (the cycle property). Played in price order, it shrinks to Kruskal's algorithm ("build it unless it closes a loop"). Played most-expensive-first, it shrinks to reverse-delete ("let it go unless it's the last way"). A child should come away having felt that question, not having been told a rule.

This idea was held for review because, in its plain form, "always build the cheapest bridge" is provably best, so the obvious move always wins. This design avoids that because Captain Otter decides the order, so "cheapest first" is not on offer. The child has to look for a way round. Four things carry the lesson:

- **Rules of thumb that work once, then fail.** On level 1 the ropes come cheapest first, and "build it unless it closes a loop" is exactly right. On level 2 the ropes are jumbled. The same rule spends 26 shells against the best 23, and "only cheap ropes" cuts Lighthouse Rock off. Level 3 brings the most expensive ropes first, where the opposite rule ("no thanks unless it's the last way") is exactly right. On level 4 neither rule works. Every level is checked so that only the real question always wins.
- **Two mistakes the game catches at once, gently.** Building a rope between islands that are already joined makes a **loop**: the shells were for nothing. Saying no thanks to the **last rope** that could reach an island cuts that island off. Each stops the game with one sentence and a **Take it back** button. The other mistakes (a rope bought when a cheaper way round was still coming, or a rope let go that was needed) are not caught at the time. They show on the result card and the map. So a child learns that "not a loop" isn't the same as "needed".
- **Flags that show which islands are joined.** Each island flies its own colour. When a bridge joins two groups, the smaller group's flags flip to the bigger group's colour, so same colour means joined. This is union-find, made visible. The **Cheaper ropes** lens lights up the built bridges and the cheaper ropes still on the raft, so "is there a way round?" becomes something to look at.
- **The map.** After a level, the same ropes are laid out in price order. Step through them cheapest first and the rule becomes plain: build every rope that doesn't close a loop, and you get exactly the cheapest bridges (Kruskal). A second view grows the bridges outwards from Harbour (Prim) and ends with the same ropes. Each rope also shows what the child chose, in green where it matched and coral where it didn't.

The child makes every choice. There is no auto-play and no "watch the solution" button. The hint answers the question for one rope at a time.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has eleven built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`), Shy Dragons (`n-queens`), Treasure Cave (`wumpus-world`), Little Train Yard (`train-yard`), Elephant Shop (`coin-change`), Lantern Bridge (`bridge-and-torch`), Little Crane (`blocks-world`), Icy Pond (`grid-world`) and Say Cheese! (`sliding-puzzle`). The pandas (`dining-philosophers`) have a mock only. Check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

**Check the plan first.** [next-game-options.md](../../../docs/next-game-options.md) holds #23 for review "until the mock has been played and judged fun". If it still says that when you start, stop and ask before building.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then read these relatives' READMEs and source:

- **Icy Pond** (`grid-world`) is the closest in code shape. It was built from a mock with the same layout: a HUD, the scene, a dock, and a side column holding the message slot over a panel, placed from the scene's position on screen.
- **Lantern Bridge** (`bridge-and-torch`) and **Elephant Shop** (`coin-change`) are the nearest in lesson shape: the obvious plan costs a little more than the best, and the card says so without saying how. Their Keep it / Try again cards are the model for the loop's Keep it.
- **Turtle Tower** has the two-stage hints and a map built on the solver.
- **River Crossing** has the full-screen button; copy it from there.

Don't import from any of them; copy what you need.

`games/minimum-spanning-tree/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

### The mock

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html), with Icy Pond's side column. The mock nav at the top is not part of the game. It is drawn on **level 2 only** (Lighthouse Rock). Keys 1 to 6 switch screens. The hash takes a screen and a language (`#loop-en`), plus `-h1` or `-h2` for a hint stage (`#think-zh-h2`). On the map, `-p` opens the grow-from-Harbour view and `-s3` opens step 3 (`#map-en-p-s3`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Offer | The start of level 2. Six islands, each with its bunny and its own flag colour, and nine dotted ropes with paper price tags. Captain Otter's raft sits beside Flower–Mushroom, whose tag is big and yellow, with a pulsing glow along the rope. The caption: "Captain Otter is selling rope bridges! Help Hoppy join every island, for as few shells as you can. First up: Flower to Mushroom." The raft panel shows the offer, its price, the Cheaper ropes button and "Still on the raft:". **Playable** with the real rules: Build!, No thanks, Undo, both hint stages, the lens, both mistakes and the finish. |
| 2 | Way round? | After seven offers, with Carrot–Flower, Harbour–Pine, Flower–Mushroom and Flower–Lighthouse built (19 shells). Pine–Flower (7) is on offer, and it would join two groups of different colours. The lens is on: the built bridges have a cyan halo, and Harbour–Carrot (4), the only rope left after it, glows cyan as a cheaper rope still to come. The caption asks "Is there a way round from Pine to Flower?". `-h2` draws the way round in yellow (Pine → Harbour → Carrot → Flower) and makes No thanks pulse. Playable. |
| 3 | Loop | Carrot–Mushroom (8) has just been built, although Carrot, Flower and Mushroom were already joined. The loop (Carrot–Flower, Flower–Mushroom and the new rope) glows coral with marching dashes, and the new bridge has coral planks. The bunnies on Carrot and Mushroom say "oops". The caption: "Oops! Carrot and Mushroom were already joined. This rope makes a loop: 8 shells for nothing." The dock: **Take it back** (pulsing) and **Keep it**. |
| 4 | Last rope | Mushroom–Lighthouse (10) and then Flower–Lighthouse (9) were both let go. Flower–Lighthouse shows as a coral dotted ghost with a red ✕. Lighthouse Rock's bunny droops inside a marching coral ring. The caption: "Oh no! That was the last rope to Lighthouse Rock. Take it back and think again." The dock has only **Take it back**. |
| 5 | All joined | The cheapest way, 23 shells: every bunny hops and cheers, confetti with shells in it falls, and Captain Otter waves from her spot at the front of the lagoon. The card: three shell badges, "Everyone can visit!", "You spent 23 shells.", the bars "Your bridges 23 · Cheapest way 23", "That's the cheapest way to join every island!", and Try again, See the map, Next level. |
| 6 | Map | "Ropes in price order" after a 26-shell game (Pine–Flower bought while Harbour–Carrot was still to come). On the left, the nine ropes cheapest first, each with its price, its islands, a status (green ✓ in the cheapest way, grey loop arrow if it would close a loop) and the child's choice ("You built", "You passed", "Never came"), green where it matched and coral where it didn't. On the right is a small lagoon with the flags. Above them are the **Cheapest first** / **Grow from Harbour** switch and its line. Below: the step controls at "Step 9 · done", Play, the step's note. The legend is in the dock. |

The mock was rendered in Chrome at 1280×800, 1024×700, 820×1180 and 900×420, in both languages, and checked by eye: every raft position, both hint stages, both map views. A script also played it with the keyboard: the cheapest game, the 26-shell games, a kept loop, a cut-off island, Undo, and the hints. Narrow phones (390 px wide) were not checked. The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. Known problems to fix rather than copy:

- **The way round can point the wrong way.** The mock's `wayRound` finds the shortest path over built ropes plus cheaper future ropes. On levels 3 and 4 that path can run along a rope the child will be told to let go later (on level 4, Apple–Windmill's way round goes through Pine–Carrot). Show the path along the cheapest finish instead, as described under "Hints". On level 2 the two agree.
- **The finish has two restart buttons.** The dock's Play again does the same as the card's Try again. Drop the dock's.
- **Phone landscape.** At 900×420 the raft panel's lower part (the lens button and the price chips) scrolls out of view. Make the panel compact there: the price tag beside the island pills, the lens button smaller, the chips dropped.
- **Lists of islands** are joined with commas. Use "Palm and Gull Rock" / "椰子岛和海鸥礁".
- **The flags rely on colour alone.** Add the emblems described under "The lagoon".
- **There is no full-screen button.** Add River Crossing's.
- **The map is sized for nine ropes.** Level 4 has eleven.

When your own screenshots show something else that looks wrong, fix it.

How the mock is put together:

- **The drawings** are functions that return SVG strings:
  - `bunny(fur, face, pose, scarf)`, with faces `''`, `'happy'`, `'oops'` and `'sad'` and poses `'stand'`, `'cheer'` and `'sad'`;
  - `raftSvg(wave)` (Captain Otter on her raft, paddling or waving);
  - `shellShape`;
  - the landmarks `landmark(kind)`, using `pineTree`, `flowerSvg` and `mushroomSvg`;
  - `islandBase` and `rockBlob`, `flagSvg` and `islandTop`;
  - `bridgeSvg` (planks on two rope rails, with posts), `dotted` (a rope not built), `tagSvg` (price tags: `fut`, `offer`, `dim`, `lo`, `built`), `xMark`, `pill` (name labels) and `confetti`;
  - `buildDefs` (the logo, the shell and the otter as symbols) and `buildBg` (sky, sun, clouds, the far shore, the sea, the lagoon's shallows, ripples and twinkles).

  Each rope runs from island edge to island edge with a slight sag (`edgePt`, `GEO`, `offD`). Copy these into `src/art/` as your starting point. Regroup the parts so they can be animated: ears, eyes and arms; the flag's cloth; the paddle; the planks, so a bridge can unroll.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the additions under "Captions" and "Words and language".
- **The rules, hints and map** are a small sketch: `UF`, `SORTED`, `KSTEPS`, `MST`, `BEST`, `PSTEPS`, `pathVia`, `reach`, `game`, `mode`, `wayRound`, `cutOff`, `decideCore`, `resultInfo`, `mapInfo` and `renderMap`. The game state is just the list of the child's decisions, replayed from the start, which makes Undo trivial. Keep that idea. Write the real logic module, with tests, as described below.

## The rules

- A level has islands, one of them **Harbour** (Hoppy's home), and ropes. A rope joins two islands and has a price in shells. Within a level all prices are different, so there is exactly one cheapest way to join everything.
- **Captain Otter brings every rope once**, in the level's order: cheapest first, most expensive first, or a given list. For the rope on offer, the child chooses:
  - **Build!** The rope becomes a bridge and its price is spent.
  - **No thanks.** The rope is gone and won't come back.
- Two islands are **joined** when bridges connect them, directly or through other islands. Each group of joined islands flies one flag colour.
- **A loop:** building a rope whose two islands are already joined. The game stops on it (see "Mistakes"). The child can take it back, or keep it and carry on with the shells spent.
- **The last rope:** saying no thanks when, afterwards, some island can no longer reach Harbour using the bridges plus the ropes still to come. The game stops on it, and the only way on is to take it back. So the ropes left can always still join everyone.
- **All joined:** as soon as every island is joined, the level ends, even if ropes are left on the raft. Those ropes "never came".
- **Undo** takes back the last decision, any number of times, including from the result card: a bridge rolls back up and its shells return, or Captain Otter rows back with the rope that was let go. **Take it back** is Undo.
- **The score** is the shells spent. **The cheapest way** is the minimum spanning tree's cost.
- **The question** for the rope on offer: can its two islands be joined using **ropes already built** (at any price, since they're paid for) or **cheaper ropes still to come**? If yes, it isn't needed. If no, build it. Answering this for every rope always gives the cheapest finish from wherever the child is, whatever they did before. With nothing built yet, it gives exactly the cheapest way.

## Decisions already made

These are settled; build to them rather than revisiting them.

### Technology

Everything in River Crossing's brief under "Technology" applies unchanged:

- 2D, web, static, no backend;
- Vite + TypeScript, vanilla;
- SVG rendering, animated with CSS and the Web Animations API;
- all art hand-drawn SVG, starting from the mock's;
- no network requests at runtime;
- the system rounded-font stack.

The game lives in `games/minimum-spanning-tree/` and builds to `play/minimum-spanning-tree/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **Hoppy (跳跳)** is a white bunny with an orange scarf, who lives on Harbour Island. Hoppy is cheerful and sociable: the whole game is about making visits possible. Hoppy is the bunny on Harbour in every level.
- **The other bunnies**, one per island, are drawn the same way in different fur colours (the mock's `fur` pairs: white, tan, grey, peach, brown). They have no names. Faces: idle (blinking), happy (hopping and cheering when their island is joined), "oops" (round eyes, little "o" mouth, at either end of a loop), and sad (ears drooping, a tear, on a cut-off island). They must read as generic cartoon bunnies and resemble no known character.
- **Captain Otter (水獭船长)** is a brown otter with a cream face and belly and a navy captain's cap with a gold badge. She paddles a log raft carrying a coil of rope. She is a friendly trader, never pushy: she rows up beside each rope she's offering, and rows on when the child says no thanks. At the end she rows to her spot at the front of the lagoon and waves.
- **Shells (贝壳)**, peach scallops, are the money. The HUD counts the shells spent.
- The child has no character of their own: they help Hoppy decide.

### The lagoon

The scene is a sunny lagoon: a pale sky with a sun and drifting clouds, a low green shore far off, and a sea that deepens towards the bottom, with paler shallows behind the islands, ripples and twinkles. Everything is drawn in a 1200×590 space. The islands sit between x = 30 and 790, and the side column covers the rest.

- **Islands** are sandy ovals with a grass top, each with its landmark, its flag on the left and its bunny on the right:
  - Harbour: a cottage with a red roof, and a jetty;
  - Pine: three pines;
  - Carrot: a patch of carrots;
  - Flower: flowers;
  - Mushroom: red toadstools;
  - Lighthouse Rock: a grey rock with a red-and-white lighthouse whose lamp glows.

  New for levels 3 and 4:
  - Apple: an apple tree with red apples;
  - Windmill: a little white windmill whose sails turn slowly;
  - Strawberry: a strawberry patch;
  - Palm: a leaning palm with coconuts;
  - Gull Rock: a grey rock with two seagulls.

  Rocks are smaller than islands, with the bunny on the left and the flag on the right.
- **Flags.** Each island starts with its own colour. When a bridge joins two groups, the smaller group's flags flip to the bigger group's colour. In a tie, the colour of Harbour's group wins if it is one of them, otherwise the colour of the rope's first island. (This is union by size, and it is what the map shows too.) **Each colour has a white emblem** on the flag, so colour is never the only cue: orange ●, green ▲, purple ◆, pink ♥, blue ■, teal ★ and gold ✚.
- **Ropes not built** are white dotted lines, each with a paper price tag (a shell and the number) at its middle.
- **The rope on offer** has a bigger yellow tag, drawn above the raft, and a soft yellow glow pulsing along it.
- **Built bridges** are wooden planks on two pale rope rails, with posts at both ends. Their tags shrink and turn tan. A kept loop's bridge has coral planks.
- **Name labels** (dark pills with the group's flag colour) appear only for the islands that matter at the moment: the two ends of the offer, the islands on the hint's way round, the ends of a loop, and the cut-off islands. Tapping an island shows its label for two seconds. Otherwise the lagoon stays uncluttered.
- **Captain Otter's raft** waits at a hand-picked spot for each rope, in open water beside the rope or one of its islands. It must not cover an island, a price tag or a label. The mock's `RAFT_AT` is level 2's set; pick the other levels' the same way. `RAFT_HOME` is where she waits at the end.

### How it plays

- **The offer.** Captain Otter rows to the rope's spot. The rope's tag grows and turns yellow and the glow pulses. The two islands' labels appear. The caption names the rope.
- **The raft panel** sits under the message slot. It has:
  - the title, "Captain Otter's raft", with her portrait;
  - the offer: both islands as pills with their flag colour and emblem, a little rope between them, and the price tag;
  - the **Cheaper ropes** button (from level 2);
  - "Still on the raft:", the prices of the ropes after this one, sorted from cheapest. With the lens on, those cheaper than the offer are ringed in cyan. When nothing is left: "This is the last rope.".
- **Build!** The bridge unrolls from one island to the other. The shells hop from the tag to Captain Otter and the counter goes up. The bunnies at both ends hop and cheer, and the flags that change colour flip one after another, outwards along the bridges. Then she rows to the next rope.
- **No thanks.** The dotted rope fades and its tag floats away, and Captain Otter rows on to the next rope.
- **The lens.** Cheaper ropes (or C) is a toggle. While it is on:
  - the built bridges get a cyan halo;
  - ropes still to come that are cheaper than the offer glow cyan, with cyan tags;
  - the other future ropes dim to a third;
  - the caption becomes "Glowing: the ropes already built, and cheaper ropes still on the raft. Is there a way round from Pine to Flower?".

  It stays on from rope to rope until it is turned off. Level 1 has no lens: there, no cheaper rope is ever still to come.
- **Dock.** Undo on the left. **No thanks** and **Build!** in the middle, big: Build! is the orange primary. Hint on the right. When the game stops on a mistake, the middle becomes **Take it back** (pulsing), plus **Keep it** for a loop only. At the end the middle is empty, because the card holds the buttons. Undo is dim with nothing to undo, and Hint is dim except while a rope is on offer. On phones the side buttons are icon-only.
- **Top bar.** The game's logo and name on the left, then the level's name (hidden on narrow screens). In the middle, a shell with "Shells spent" and the number. On the right, the 简体中文/English toggle, the sound button and River Crossing's full-screen button, hidden where the browser can't do it.

### Mistakes: a loop and the last rope

Both are shown gently, explained in one sentence, and undone in one tap. Hints are off while the game is stopped on one.

- **A loop.** The new bridge is built (coral planks). The bridges that already joined its two islands, plus the new one, glow coral with marching dashes. The two end bunnies say "oops". The caption, in the yellow "?" style: "Oops! Carrot and Mushroom were already joined. This rope makes a loop: 8 shells for nothing." The child chooses:
  - **Take it back** (primary, pulsing): the bridge rolls up, the shells come back and the same rope is on offer again;
  - **Keep it**: the bridge stays, coral, the shells stay spent, and the game carries on to the next rope.
- **The last rope.** The rope that was let go shows as a coral dotted ghost with a red ✕ at its middle. Each cut-off island's bunny droops, inside a marching coral ring. The caption: "Oh no! That was the last rope to Lighthouse Rock. Take it back and think again." (several islands: "to Palm and Gull Rock"). The only button is **Take it back**: Captain Otter rows back with the rope.
- **Not caught at the time:** buying a rope when a cheaper way round was still coming, or letting go a rope that was needed when a dearer one could still do the job. Nothing interrupts. They show on the result card (the priciest rope that wasn't needed is named) and on the map (coral choices).

### Hints

Hints come from the solver, so they are right for wherever the child is, including after earlier mistakes. The Hint button cycles: first ask, second ask, then hidden. Hints work only while a rope is on offer, and any decision clears them.

- **First ask (the question).** On levels 2 to 4 it turns on the lens and asks "Look at the glowing ropes: the built ones, and the cheaper ones still to come. Can you get from {a} to {b} on them?". On level 1: "Look at the flags on {a} and {b}. Do they match?".
- **Second ask (the answer).** It works out the way round for the offer:
  - **Already joined** (a path on built ropes; take the one with fewest ropes): "Harbour and Carrot are already joined: Harbour → Pine → Carrot. Say no thanks!"
  - **A way round** using cheaper ropes still to come: "Yes: Pine → Harbour → Carrot → Flower. You don't need this rope. Say no thanks!" **The path shown runs along the cheapest finish from here**: the bridges plus the future ropes that following the hints would build. Every rope on it is built or cheaper than the offer, and none is a rope the child will later be told to let go.
  - **No way round:** "No way round! Cheaper ropes can't join {a} and {b}. Build it!" On level 1: "The flags don't match: {a} and {b} aren't joined yet. Build it!"

  The path glows yellow in the lagoon, its islands get labels, and the right button pulses.
- **Following the second ask** from any position reaches the cheapest finish from that position. From the start, that is the cheapest way.

### Endings

- **The visit.** When every island is joined, Captain Otter rows to her spot and waves. Hoppy hops out from Harbour along the bridges, visiting every island once, and each bunny cheers as Hoppy arrives. The result card pops in after a short beat, without waiting for the visit to end.
- **The result card**, in the message slot:
  - stars as three shell badges (they pop in, as on the other games' cards);
  - "Everyone can visit!" and "You spent 23 shells.";
  - **the bars:** "Your bridges" (orange, or green at 3 stars) and "Cheapest way" (green), each with its number;
  - **the note:** "That's the cheapest way to join every island!" at 3 stars. Otherwise "Mushroom–Lighthouse Rock (10) wasn't needed: there was a cheaper way round.", naming the priciest rope bought that isn't in the cheapest way;
  - the buttons: **Try again**, **See the map**, and **Next level** from 2 stars. The primary button is Try again below 2 stars and Next level from 2. On level 4 there is no Next level.
- **Stars:** 3 for the cheapest way, 2 when at most 3 shells over, otherwise 1. 2 stars unlock the next level. On every level, keeping a loop always means 1 star: the cheapest finish with a loop kept is over by more than 3.
- **Confetti** with shells in it falls at 3 stars. At fewer, the bunnies still cheer.
- **Progress** (best stars per level and the furthest level reached) is saved in `localStorage` under `minimum-spanning-tree.progress`. The game opens at the furthest level reached, from its start.

### Captions

- **Each level opens** with a card from Captain Otter (her portrait, one line, and **Let's go!** / **出发！**). It shows when the level starts fresh (opening the game, or Next level), not after Try again:
  1. "Ahoy! I sell rope bridges, one at a time, cheapest first. Build the ones you need, and say no thanks to the rest!" / "你好呀！|我卖绳桥，|一次一根，|便宜的先送。|需要的就建，|不需要的|就说“不要”！"
  2. "Oh dear, my ropes got all mixed up! A cheaper one might still be coming. Tap Cheaper ropes to see them." / "哎呀，|我的绳桥|弄乱了！|更便宜的|可能还在后面。|按“更便宜的绳桥”|就能看到。"
  3. "Today I'll bring the most expensive ropes first!" / "今天|我先送|最贵的绳桥！"
  4. "The whole bay! Seven islands, and the ropes are all mixed up." / "整个海湾！|七座小岛，|绳桥全都|弄乱了。"
- **Then** the mock's `capStart`: "Captain Otter is selling rope bridges! Help Hoppy join every island, for as few shells as you can. First up: Flower to Mushroom."
- **After each decision:** "Built!", "Captain Otter rows on." or "Taken back." (after Keep it, nothing), then "Next: {a} to {b}. Build it, or no thanks?".
- The lens, hint, loop and last-rope captions are as above, all from the mock's `STR`.

### Levels

Levels are data. Positions are in the scene's 1200×590 space, as island centre and radii. Treat positions as a starting layout: move islands if labels or the raft crowd, but keep every rope uncrossed and clear of other islands (tests check this). The ropes, prices and orders are settled.

**Level 1 · Harbour Bay · 小海湾** (4 islands, 5 ropes, cheapest first)

```
Harbour   170,455  76×40  orange      Ropes: Harbour–Pine 2, Pine–Carrot 3, Harbour–Carrot 4,
Pine      250,245  72×38  green              Carrot–Flower 5, Pine–Flower 6
Carrot    520,455  72×38  purple      Order: cheapest first
Flower    610,250  72×38  pink
```

**Level 2 · Lighthouse Rock · 灯塔礁** (6 islands, 9 ropes): the mock's level, unchanged.

```
Harbour          140,460  76×40  orange     Ropes: Harbour–Pine 3, Harbour–Carrot 4, Pine–Carrot 6,
Pine             190,270  72×38  green             Pine–Flower 7, Carrot–Flower 2, Carrot–Mushroom 8,
Carrot           360,440  72×38  purple            Flower–Mushroom 5, Flower–Lighthouse 9, Mushroom–Lighthouse 10
Flower           445,285  72×38  pink       Order: Flower–Mushroom 5, Pine–Carrot 6, Carrot–Flower 2,
Mushroom         620,440  72×38  blue              Mushroom–Lighthouse 10, Harbour–Pine 3, Carrot–Mushroom 8,
Lighthouse Rock  700,150  52×28  teal              Flower–Lighthouse 9, Pine–Flower 7, Harbour–Carrot 4
```

**Level 3 · Windmill Isle · 风车岛** (6 islands, 9 ropes, most expensive first)

```
Harbour     150,470  76×40  orange     Ropes: Harbour–Apple 6, Harbour–Strawberry 2, Apple–Windmill 4,
Apple       180,270  72×38  gold              Apple–Strawberry 3, Windmill–Strawberry 8, Strawberry–Palm 10,
Windmill    400,185  72×38  purple            Windmill–Palm 5, Windmill–Gull 11, Palm–Gull 9
Strawberry  400,440  72×38  pink       Order: most expensive first
Palm        620,330  72×38  green
Gull Rock   720,140  52×28  teal
```

**Bonus · The whole bay · 整个海湾** (7 islands, 11 ropes)

```
Harbour          130,480  72×38  orange     Ropes: Harbour–Pine 3, Harbour–Carrot 4, Pine–Apple 6, Pine–Carrot 5,
Pine             150,270  68×36  green             Apple–Windmill 8, Carrot–Windmill 2, Carrot–Mushroom 7,
Apple            330,150  68×36  gold              Windmill–Mushroom 9, Apple–Lighthouse 12, Windmill–Lighthouse 10,
Carrot           340,400  68×36  purple            Mushroom–Lighthouse 11
Windmill         530,270  68×36  pink       Order: Carrot–Windmill 2, Apple–Windmill 8, Harbour–Pine 3,
Mushroom         560,480  68×36  blue              Mushroom–Lighthouse 11, Pine–Carrot 5, Windmill–Mushroom 9,
Lighthouse Rock  730,140  52×28  teal              Windmill–Lighthouse 10, Apple–Lighthouse 12, Harbour–Carrot 4,
                                                   Carrot–Mushroom 7, Pine–Apple 6
```

The cheapest ways and the right calls:

| Level | Cheapest way | Shells | The right calls, in offer order |
|---|---|---|---|
| 1 | Harbour–Pine 2, Pine–Carrot 3, Carrot–Flower 5 | 10 | build, build, no thanks, build (Pine–Flower never comes) |
| 2 | Carrot–Flower 2, Harbour–Pine 3, Harbour–Carrot 4, Flower–Mushroom 5, Flower–Lighthouse 9 | 23 | build, no, build, no, build, no, build, no, build |
| 3 | Harbour–Strawberry 2, Apple–Strawberry 3, Apple–Windmill 4, Windmill–Palm 5, Palm–Gull 9 | 23 | no, no, build, no, no, build, build, build, build |
| 4 | Carrot–Windmill 2, Harbour–Pine 3, Harbour–Carrot 4, Pine–Apple 6, Carrot–Mushroom 7, Windmill–Lighthouse 10 | 32 | build, no, build, no, no, no, build, no, build, build, build |

The rules of thumb, played out exactly (stars in brackets):

| Level | Build unless it closes a loop | No thanks unless it's the last way | Only ropes up to some price |
|---|---|---|---|
| 1 | 10 (3) | 15 (1) | up to 4 cuts off Carrot or Flower; 5 or more gives 10 (3) |
| 2 | 26 (2) | 31 (1) | up to 8 cuts off Mushroom or Lighthouse Rock; 9 gives 25 (2), 10 gives 26 (2) |
| 3 | 40 (1) | 23 (3) | up to 8 cuts off Gull Rock; 9 or more gives 32 to 40 (1) |
| 4 | 38 (1) | 48 (1) | up to 9 cuts off islands; 10 or more gives 37 or 38 (1) |

"Build unless it closes a loop" builds every rope whose islands aren't joined yet. "No thanks unless it's the last way" builds only when letting go would cut an island off. "Only ropes up to a price" builds a rope that costs that much or less and doesn't close a loop, says no thanks to the rest, and stops at the first island cut off.

What each level is for:

1. **Harbour Bay** teaches the game: building, the flags, and the loop. In price order, "build it unless it closes a loop" is exactly right, and every wrong build is a loop the game catches. Harbour–Carrot (4) is the first loop on offer: Harbour and Carrot are already joined through Pine. The second ask's "already joined" answer appears here.
2. **Lighthouse Rock** is the lesson. The order is jumbled, so the loop rule is no longer enough: Pine–Carrot (6) and Mushroom–Lighthouse (10) both join two groups but aren't needed, and the rule spends 26. Holding out for cheap ropes cuts off Mushroom or Lighthouse Rock. The lens appears here.
3. **Windmill Isle** turns the order round. With the most expensive rope first, every rope still to come is cheaper, so the question becomes "if I let this go, can its islands still be joined?". "No thanks unless it's the last way" is exactly right, and every wrong pass is a last rope the game catches. Building everything that isn't a loop spends 40.
4. **The whole bay** (bonus) is jumbled and bigger, with long ways round. Apple–Windmill's goes Apple → Pine → Harbour → Carrot → Windmill. Windmill–Lighthouse (10) must be built, though Pine–Carrot (5), Apple–Windmill (8) and Windmill–Mushroom (9) are cheaper and not needed. No rule of thumb earns more than 1 star.

Levels 1 and 3 mirror each other, and that is worth keeping. Played cheapest first, a wrong build is always a loop. Played most expensive first, a wrong pass always cuts an island off. On the jumbled levels, both kinds of mistake can slip by unnoticed, so only the question works.

**Every level must keep these properties** (tests check them):

- prices are all different, the ropes join every island, and no two ropes cross or pass over another island;
- following the second ask from any position the child can reach finishes at the cheapest cost from that position;
- the rules of thumb give exactly the table above: only "build unless it closes a loop" reaches the cheapest way on level 1, only "no thanks unless it's the last way" on level 3, none on levels 2 and 4, and no price limit on levels 2 to 4;
- keeping a loop always ends at 1 star.

### The map

The map comes after See the map, from a result card. It is aimed at older children and the adult next to them. Keep the mock's design:

- **The title** "Ropes in price order", and the switch: **Cheapest first** (Kruskal) and **Grow from Harbour** (Prim). Under the switch is one line. In Cheapest first: "If Captain Otter brought the cheapest rope first, the rule would be easy: build every rope that doesn't close a loop. Those are exactly the cheapest bridges." In Grow from Harbour: "Or start from Harbour and keep adding the cheapest rope that reaches a new island. You get the same ropes." On level 1, Cheapest first says instead "Today Captain Otter did bring the cheapest rope first, so the rule was easy: build every rope that doesn't close a loop. Those are exactly the cheapest bridges." / "今天水獭船长|先送的就是|最便宜的，|规则很简单：|不会围成圈的|就建。|建出来的，|正好是|最省的连法。" On level 3 it adds "Today Captain Otter brought the most expensive first, so the rule turned round: say no thanks unless it's the last way to an island." / "今天水獭船长|先送最贵的，|规则就反过来了：|除非是|去某座岛的|最后一条路，|都说“不要”。"
- **The list**, on the left: every rope cheapest first, as a row with:
  - its price tag;
  - its islands, by short name (Lighthouse, Gull);
  - a status icon once the steps reach it: a green ✓ for "in the cheapest way" (in Grow from Harbour, the step number in the green circle), or a grey loop arrow for "would close a loop";
  - the child's choice as a pill, green when it matched the cheapest way and coral when it didn't: "You built" or "You passed". A grey "Never came" is for ropes the game ended before.

  The current step's row is highlighted, and rows not yet reached are faded.
- **The small lagoon**, on the right: the islands as flag-coloured circles with a letter or character, and their short names under them. Ropes are drawn the same way as in the lagoon: dotted, planks, or grey dashes for a loop. Each rope has a price circle. In Cheapest first the circles take the union-find colours step by step, and the current rope glows yellow. In Grow from Harbour, islands are grey until reached and then Harbour's orange, and the ropes that reach a new island glow cyan.
- **Steps** run from Start to the last rope (Cheapest first) or the last island added (Grow from Harbour). The map opens at the last step of Cheapest first, labelled "Step 9 · done". The controls are back, forward and Play. Play starts from Start and runs at 1.1 seconds per step. The note says what the step did ("2 shells, Carrot–Flower: different colours, so it joins two groups. Build!", "… the same colour already, so it would close a loop. Skip."), and at the end "Done! 5 ropes, 23 shells: the cheapest way to join every island.".
- **The legend** sits in the dock: in the cheapest way, would close a loop, your choice matched, your choice didn't. Its other button is Back, to the result card.
- **Fit every level.** Level 4 has eleven rows and seven islands: shrink the rows or grow the map, but keep rows readable and the price tags tappable-size. The small lagoon's layout comes from the level's island positions, fitted to its box.
- **Everything on the map comes from the logic module:** both orders of steps, each step's statuses and colours, the frontier, the child's choices and whether they matched. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is scaled to fit and anchored to the bottom, and its sea and sky bleed past the edges, so no window shape shows bars. The lagoon sits on the left. The side column (the message slot at the top, the raft panel at the bottom) starts just past the lagoon: x = 812 in scene units, worked out from the scene's position on screen.
- **Phone portrait:** the message slot on top, the scene cropped to the lagoon in the middle, the raft panel under it, then the dock.
- **Phone landscape:** the HUD floats over the sky, the scene is cropped to the lagoon, and the side column keeps the right edge, where the result card may scroll. Make the raft panel compact (see "The mock").
- **Each level's crop** for portrait and phone landscape comes from its islands, labels and raft spots, not typed in. The mock's `VBS` values are level 2's.

Keep the side column painted above the scene. Nothing in the lagoon needs a precise tap (the decisions are the dock's big buttons), but check that seven islands with labels and the raft stay readable on a phone.

### Look

This game follows the mock's palette, which comes from the newer UI sample:

- ink `#2B2850` (soft `#5E5A82`);
- paper `#FFF8E6` with edge `#E3CF9F`;
- primary orange `#FF8F3F` (shadow `#D9651C`);
- hint yellow `#FFD24A` (shadow `#D9A514`);
- warning coral `#EC5A43`;
- green `#3DB37A`.

New for this game:

- sky `#9FD8F0` → `#CDEDF9` → `#EEF9FF`, the sun `#FFE27A`, the far shore `#8CCFC0`; sea `#A6E6F3` → `#7ED0E9` → `#4FAFD6`, the lagoon's shallows `#B5ECF5`, ripples `#E6FAFF`;
- islands: sand `#F7E0A8` with edge `#E2C07A`, grass `#93D46F` with edge `#6FB24C`; rocks `#B4BECB` / `#7F8A9C`;
- bridges: planks `#D9A06A` on `#7E5434`, rails `#F6E7C1`; a kept loop's planks `#F2A491`; ropes not built are white dots;
- price tags in paper; the offer's tag `#FFE58A` / `#D9A514` with a `#FFE27A` glow; built tags `#F3E6CC` / `#C9AD7E`;
- the lens: cyan `#3EA6D6`, glow `#8FE6FF`, its tags `#E1F8FF`; the hint's way round `#FFD24A`; a loop's glow `#FF9C8A` with `#EC5A43` dashes;
- shells `#FFC6AA` / `#E07F5F` with ribs `#EC9272`;
- Captain Otter `#9A6A45` / `#6E4A2E` with cream `#F2DDBB`, cap `#2E4A7A` / `#1F3358` with a `#FFD24A` badge; the raft's logs `#C99060` / `#B67D4E` edged `#7E5434`;
- flags: orange `#FF8F3F`, green `#3DB37A`, purple `#9B6BD6`, pink `#F27BA8`, blue `#3E9BD6`, teal `#2BB3A8`, gold `#F2B417`;
- the map: rows white with a `#E3CF9F` edge, the current row `#FFF3C4`; ✓ `#3DB37A`, loop `#B3B0C9`; choices matched `#DDF3E6` / `#2A8A5B`, not matched `#FFE0DA` / `#C2452E`, never came `#EEEAF6` / `#8D87A8`; the small lagoon `#D3F0F8`; islands not yet reached `#CFCBDF`.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Island Hop · 小岛串门**; the folder and slug stay `minimum-spanning-tree`. The bunny is **Hoppy · 跳跳**, the otter **Captain Otter · 水獭船长**. A rope bridge is 绳桥, a shell 贝壳. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

- **Island names:**
  - Harbour 港湾岛, Pine 松树岛, Carrot 萝卜岛, Flower 花花岛, Mushroom 蘑菇岛;
  - Lighthouse Rock 灯塔礁 (short: Lighthouse);
  - Apple 苹果岛, Windmill 风车岛, Strawberry 草莓岛, Palm 椰子岛;
  - Gull Rock 海鸥礁 (short: Gull).

  The map's circles use the first letter in English, unique within each level, and in Chinese 港, 松, 萝, 花, 蘑, 灯, 苹, 风, 莓, 椰 and 鸥.
- **The same few words everywhere:** join / joined (连起来 / 连上), a loop (围成圈), a way round (绕过去), the cheapest way (最省的连法), still on the raft (木筏上还有). Never say "tree", "graph", "edge", "node" or "algorithm" on screen. The README can name Kruskal and Prim.
- **Prices are always shells:** "{n} shells", with "1 shell" for one (no level has a 1-shell rope today, but the strings need both). Rope names are "Carrot–Flower (2)" / "萝卜岛–花花岛（2）".
- **Lists** read naturally: "Palm and Gull Rock", "A, B and C"; "椰子岛和海鸥礁", "A、B和C".
- **Paths** read "Pine → Harbour → Carrot", breaking after an arrow in Chinese.

## Motion and sound

The mock has the idle loops, the raft's glide, a bridge unrolling, the flag flip and the hops, so the rest is up to you.

- **Idle:** the bunnies breathe and blink, at slightly different times. Flags wave, Captain Otter bobs on her raft, ripples drift and twinkles sparkle. The lighthouse lamp glows, the windmill's sails turn and the gulls shuffle.
- **An offer:** the raft glides to its spot (about a second), the tag grows and turns yellow, and the glow starts pulsing.
- **Build:** the shells hop from the tag to the raft and the counter ticks up. The bridge unrolls plank by plank from the island nearer the raft. Both end bunnies hop. The changing flags flip one after another, outwards along the bridges from the new one.
- **No thanks:** the dotted rope fades and its tag floats up and away. Captain Otter gives a little nod and rows on.
- **Mistakes:** a loop's coral glow marches around the loop and the end bunnies jump back in surprise. A cut-off island's ring marches, and its bunny's ears droop. Take it back plays the step backwards.
- **The lens:** the glows fade in and the other ropes dim, quickly.
- **The finish:** Captain Otter rows to her spot and waves. Then the visit: Hoppy hops along the bridges from Harbour, visiting every island once (depth first along the bridges), about half a second per bridge, and each bunny cheers as Hoppy arrives. At 3 stars, confetti with shells in it falls, and the badges pop in one after another.
- **The map:** in Play, each step's rope draws as planks or turns to grey dashes, and the circles' colours flip.

Respect `prefers-reduced-motion`. Keep the state changes (bridges appear, flags change, the raft moves, just instantly) and drop the decoration: no glide, no visit, no confetti.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- a soft paddle splash when the raft moves;
- for a build, a clink of shells, then a quick wooden rattle as the bridge unrolls;
- a flutter when flags flip;
- a happy two-note "boing" from the bunnies;
- a soft "no thanks" whoosh as the rope floats away;
- a gentle "uh-oh" two notes down for a loop, and a soft sad slide for a cut-off island;
- a reverse rattle for Take it back;
- a shimmer for the lens and a chime for each hint;
- a little hop per bridge during the visit;
- a fanfare with one chime per star on the result card;
- on the map, a soft knot sound for "build" and a muffled tap for "skip".

The mute button and its saved setting (`minimum-spanning-tree.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the dock's buttons, the raft panel's Cheaper ropes button, the card's buttons and the top bar;
- **B** builds, **N** says no thanks, **U** or Backspace undoes, **H** asks for a hint, **C** toggles the lens;
- on a mistake, **B** or Enter takes it back, and **N** keeps a loop;
- Escape closes a hint or the lens, and leaves the map;
- on the map, ← and → step, Home and End jump to the start and the end, and Tab moves through the rope rows.

Announce in a polite live region:

- each offer, with what the flags show: "Next rope: Pine to Flower, 7 shells. Pine and Flower are not joined yet.";
- each decision and its result: "Built. Pine is now joined to Harbour.";
- a mistake, with its sentence;
- the hint's answer;
- the result: "Everyone can visit! You spent 26 shells. The cheapest way is 23.".

The scene's description lists the level's islands and says what the flags and dotted ropes mean, as the mock's `sceneAlt` does, built from the level's data. Each map row's label says its rope, price, status and the child's choice.

Don't rely on colour alone:

- the flags carry emblems;
- the offer is bigger and has its own tag;
- a loop is marked by marching dashes and a cut-off rope by a ✕;
- the lens dims what it doesn't light;
- the map's statuses are icons, and the choice pills carry words.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/minimum-spanning-tree/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, the lagoon, offers and decisions, mistakes, hints, cards, the map, sound.

Union-find, the cheapest way, the offers and the hints are particular to this game; keep them in the game. Use `reachable` and `shortestRoute` from `shared/search.ts` for "which islands can reach Harbour" and for paths, with islands as states and the allowed ropes as moves. Nothing new should go into `shared/` unless another game already needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type IslandId = string;                         // 'harbour', 'pine', 'carrot', …
type Kind = 'harbour' | 'pine' | 'carrot' | 'flower' | 'mushroom' | 'lighthouse'
          | 'apple' | 'windmill' | 'strawberry' | 'palm' | 'gull';
type Flag = 'orange' | 'green' | 'purple' | 'pink' | 'blue' | 'teal' | 'gold';
type Island = { id: IslandId; kind: Kind; x: number; y: number; rx: number; ry: number; flag: Flag; fur: readonly [string, string] };
type Rope = { a: IslandId; b: IslandId; price: number };
type Order = 'cheapest-first' | 'most-expensive-first' | readonly number[];   // indexes into ropes
type Level = {
  id: number; bonus: boolean; home: IslandId;
  islands: readonly Island[]; ropes: readonly Rope[]; order: Order;
  raft: readonly (readonly [number, number])[];  // one spot per rope
  raftHome: readonly [number, number];
};
type Choice = 'build' | 'pass';
type Path = { islands: readonly IslandId[]; ropes: readonly number[] };
type Way = { kind: 'built'; path: Path } | { kind: 'way'; path: Path } | { kind: 'none' };
type Mistake = { kind: 'loop'; rope: number; path: Path } | { kind: 'strand'; rope: number; islands: readonly IslandId[] };
```

It needs, at least:

- **the offer order** for a level;
- **union-find** with union by size and the tie rule, giving each island's group and flag;
- **replaying a list of choices:** the bridges, the ropes let go, the shells spent, the kept loops, the offer, the ropes still to come (from the offer on) and later (after it), and whether everyone is joined;
- **a choice's outcome**, including a loop (with the path that already joined its islands) or a last rope (with the islands cut off);
- **the cheapest way** and its cost, and whether a rope is in it;
- **the way round** for the offer: the shortest path on built ropes, or the path along the cheapest finish, or none;
- **the cheapest finish from any position:** its cost and the ropes it builds, by following the second ask to the end;
- **the stars**, and the rope the result card names;
- **the map's data:** Kruskal's steps (each rope taken or skipped, the colours after each step), Prim's steps from Harbour (the rope added, the islands reached, the frontier), and each rope's choice (built, passed, never came; matched or not);
- **the rules of thumb** (for tests, and for your own checks): build unless it closes a loop, no thanks unless it's the last way, and only ropes up to a price;
- **progress** (stars per level, the furthest level), with saving.

Test the logic with Vitest. At minimum:

- **the level data:** prices all different, the full set of ropes joins every island, every order uses each rope once, no two ropes cross (as straight lines between centres), no rope passes within an island's radii plus a margin of another island's centre, and no raft spot overlaps an island or a price tag;
- **the cheapest ways:** the ropes and costs in the table above (10, 23, 23, 32);
- **Kruskal's steps** (✓ taken, ○ skipped; islands by first letter, except on level 3, where they're written out):
  - level 1: H–P 2 ✓, P–C 3 ✓, H–C 4 ○, C–F 5 ✓, P–F 6 ○;
  - level 2: C–F 2 ✓, H–P 3 ✓, H–C 4 ✓, F–M 5 ✓, P–C 6 ○, P–F 7 ○, C–M 8 ○, F–L 9 ✓, M–L 10 ○;
  - level 3: Harbour–Strawberry 2 ✓, Apple–Strawberry 3 ✓, Apple–Windmill 4 ✓, Windmill–Palm 5 ✓, Harbour–Apple 6 ○, Windmill–Strawberry 8 ○, Palm–Gull 9 ✓, Strawberry–Palm 10 ○, Windmill–Gull 11 ○;
  - level 4: C–W 2 ✓, H–P 3 ✓, H–C 4 ✓, P–C 5 ○, P–A 6 ✓, C–M 7 ✓, A–W 8 ○, W–M 9 ○, W–L 10 ✓, M–L 11 ○, A–L 12 ○;
- **Prim's steps from Harbour:**
  - level 1: Harbour–Pine 2, Pine–Carrot 3, Carrot–Flower 5;
  - level 2: Harbour–Pine 3, Harbour–Carrot 4, Carrot–Flower 2, Flower–Mushroom 5, Flower–Lighthouse 9;
  - level 3: Harbour–Strawberry 2, Apple–Strawberry 3, Apple–Windmill 4, Windmill–Palm 5, Palm–Gull 9;
  - level 4: Harbour–Pine 3, Harbour–Carrot 4, Carrot–Windmill 2, Pine–Apple 6, Carrot–Mushroom 7, Windmill–Lighthouse 10;
- **the flags:** in level 2's cheapest game every flag ends pink. Flower–Mushroom makes a pink pair, Carrot joins it, Harbour–Pine is orange (a tie, won by Harbour), Lighthouse joins the pink group, and Harbour–Carrot joins Harbour's pair to the bigger pink group;
- **the right calls** for every level, as in the table, and the second ask's answers along the way:
  - level 1: Harbour–Carrot is "already joined" by Harbour → Pine → Carrot;
  - level 2: Pine–Carrot via Pine → Harbour → Carrot; Mushroom–Lighthouse via Mushroom → Flower → Lighthouse Rock; Carrot–Mushroom "already joined" by Carrot → Flower → Mushroom; Pine–Flower via Pine → Harbour → Carrot → Flower;
  - level 3: Windmill–Gull via Windmill → Palm → Gull Rock; Strawberry–Palm via Strawberry → Apple → Windmill → Palm; Windmill–Strawberry via Windmill → Apple → Strawberry; Harbour–Apple via Harbour → Strawberry → Apple;
  - level 4: Apple–Windmill via Apple → Pine → Harbour → Carrot → Windmill (not through Pine–Carrot); Mushroom–Lighthouse via Mushroom → Carrot → Windmill → Lighthouse Rock (not through Windmill–Mushroom); Pine–Carrot via Pine → Harbour → Carrot; Windmill–Mushroom via Windmill → Carrot → Mushroom; Apple–Lighthouse via Apple → Pine → Harbour → Carrot → Windmill → Lighthouse Rock;
  - every other offer: no way round, build;
- **the rules of thumb:** every cell of the table above, including which island is cut off and at which rope (level 2 up to 4: Mushroom at Carrot–Mushroom 8; 5 to 8: Lighthouse Rock at Flower–Lighthouse 9; level 3 up to 8: Gull Rock at Palm–Gull 9);
- **mistakes:**
  - the mock's tab 3 (on level 2: build, no, build, no, build, build) stops on a loop at Carrot–Mushroom, with the path Carrot → Flower → Mushroom;
  - tab 4 (build, no, build, no, build, no, no) cuts off Lighthouse Rock at Flower–Lighthouse;
  - on level 3, no, no, build, no, no, no cuts off Palm and Gull Rock together at Windmill–Palm;
  - Take it back restores the exact position before, and Keep it carries on with the shells spent;
- **every way to finish:** count the sequences of build and no thanks that join every island without ever cutting one off, with any loop kept. There are 10, 97, 102 and 365. They earn 3 / 2 / 1 stars: 1 / 6 / 3 on level 1, 1 / 6 / 90 on level 2, 1 / 2 / 99 on level 3 and 1 / 13 / 351 on level 4. The cheapest finish with a loop kept costs 14, 31, 31 and 37, so always 1 star;
- **hints:** from every position the child can reach before finishing (19, 237, 211 and 878 of them), following the second ask reaches the cheapest finish from that position. Every rope on a "way round" path is built or cheaper than the offer, and is built by that cheapest finish;
- **results:** the stars at the boundaries (the cheapest, 3 over, 4 over), and the named rope. Level 2's "build unless it closes a loop" game names Mushroom–Lighthouse Rock (10). The mock's map game (build, no, build, no, build, no, build, build) spends 26 and names Pine–Flower (7);
- **the map:** for that game, the choice pills (Harbour–Carrot "Never came", Pine–Flower "You built" not matched, the rest matched), and both views' steps, statuses and colours at every step;
- **progress** survives a save and load, keeps the best stars, and 2 stars unlock the next level.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Island Hop · 小岛串门` and the description as English then Chinese, so the hub picks them up. Settings are saved under `minimum-spanning-tree.<name>`, except the shared language. Games never import from each other.

## Out of scope

- Accounts, saving progress to a server, leaderboards, or a level-select screen.
- Lagoons generated at random. That is a good later idea, using the level properties above as the filter.
- **A third map view, "Most expensive first"** (reverse-delete), mirroring level 3. A good later addition; level 3's map line names the rule for now.
- **Choosing the order, seeing the order the ropes will come in, or going back for a rope that was let go.** Each would bring back "cheapest first" and the obvious move.
- Equal prices, adding new islands or crossing points (Steiner trees), or one-way bridges.
- Auto-play, a "show me the answer" button, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level the cheapest way, checking the visit, the confetti, the card and the stars;
- every level with "build unless it closes a loop", checking the 2-star and 1-star cards and the named rope;
- a loop, both taken back and kept, and a cut-off island on levels 1, 2 and 3 (on level 3, one island and two at once);
- Undo several times in a row, and from the result card;
- both hint stages on each kind of answer (already joined, a way round, no way round), following the hints to 3 stars; the lens on and off, from level 2;
- the map after the cheapest game and after a 26-shell game, in both views, stepping and playing, at level 4's size;
- a level unlocking at 2 stars, progress surviving a reload, the opening cards, the language toggle both ways, mute and full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on. Check level 4 on a phone in particular: seven islands, their labels, the raft and the eleven-row map.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/minimum-spanning-tree/README.md` in the same shape as the other games' (how to play, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date: its status line (including that union-find and the cheapest-way solver live in this game's `logic/`) and the tree;
- update Island Hop's status in `docs/algorithms.md` (its row and its section, in both languages) and move #23 out of "Held for review" in `docs/next-game-options.md`;
- run `npm run release`, so `play/minimum-spanning-tree/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, and anything you could not verify or chose to leave out.
