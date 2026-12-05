<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the weigh-and-sort game (Balloon Post · 气球邮局) from the UI mock

## What we're making and why

Build the next game in this repo: sorting with a balance, told at a little post office on a sunny hill. Magpie sends parcels off by balloon, and the lightest parcel must get the smallest balloon, so the parcels have to be lined up from lightest to heaviest. The only tool is a two-pan balance. The child puts two parcels on the pans, weighs them, and sees which is heavier. The aim is to line them all up in as few weighings as possible. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #21, "Weigh and sort". [algorithms.md](../../../docs/algorithms.md) explains it under "Balloon Post".)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the parcels but what they teach: **a weighing can at best halve the ways the parcels could still be lined up, so a good weighing is one where both answers leave about the same number.** For the adult, that is comparison sorting and its lower bound. Five parcels can be lined up in 5! = 120 orders, and each comparison at best halves the orders still possible, so sorting them takes at least ⌈log₂ 120⌉ = 7 comparisons. Bubble sort and insertion sort take more in the worst case. Merge insertion (Ford and Johnson's algorithm) takes exactly the fewest at these sizes. A child should come away having felt that, not having been told a rule.

Sorting has three problems as a game:

- It is usually taught as a procedure, and any procedure the child follows gets the parcels sorted. So what is there to get better at?
- With real weights, luck decides: a lucky order of weighings finishes early, and the child can't tell a good weighing from a lucky one.
- 120 orders is a lot to show a seven-year-old.

This design answers all three:

- **Tricky Magpie takes the luck out.** She hasn't really decided the weights. She keeps every order that fits the weighings so far, and tips the scale so that the **bigger pile** of orders stays. She never contradicts an earlier weighing: the order she ends on fits every one. So every game is the worst case for the weighings chosen, and the score measures the weighings, not luck. For the adult, Magpie is the adversary in the lower-bound argument. She is the same idea as Magician Fox in Magic Hat (`twenty-questions`).
- **Counting is the move.** A panel shows every order still possible as a little strip of five bars, short to tall. Put two parcels on the pans and the panel tints the strips by which parcel they make heavier and counts them: "If red: 40 orders stay. If green: 20 stay." The child can count before weighing.
- **What is known lies on the rug.** Weighed parcels are joined by strings, lighter on the left, so chains read left to right. The strings also show what follows. If yellow is lighter than red and red is lighter than blue, then yellow is lighter than blue, and weighing that pair is refused: "You already know!" A parcel whose place is certain gets a numbered badge.
- **One mistake the game catches at once, gently.** A weighing that will cost an extra weighing stops the game with one sentence and a **Take it back** button.
- **Levels that grow.** There are 3 parcels (6 orders, 3 weighings), then 4 (24 orders, 5 weighings), then 5 (120 orders, 7 weighings). The first level teaches the game, and every game on it takes 3. The second has room to spare at first. The third has none: every weighing has to keep half or fewer.
- **The map shows the halving.** All the orders sit on one screen. Each weighing moves the orders it threw out to the front as a numbered band, so the clever way's bands halve: 60, 30, 15, 7, 4, 2, 1. A second view replays the child's own weighings. A third, "Ways to sort", plays famous sorting methods against Magpie: on five parcels they take 10, 10, 8, 8 and 7 weighings.
- **Little art.** The game needs five parcels, a balance, Magpie, a hut and some balloons.

The child makes every choice. There is no auto-play and no "show me the answer" button. The hint gives one weighing at a time.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has eleven built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`), Shy Dragons (`n-queens`), Treasure Cave (`wumpus-world`), Little Train Yard (`train-yard`), Elephant Shop (`coin-change`), Lantern Bridge (`bridge-and-torch`), Little Crane (`blocks-world`), Icy Pond (`grid-world`) and Say Cheese! (`sliding-puzzle`). Island Hop (`minimum-spanning-tree`), Light the Lamp (`logic-gates`) and Magic Hat (`twenty-questions`) each have a brief and a mock. A few folders hold only a mock (the pandas in `dining-philosophers`, for one). Check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

**Check the plan first.** [next-game-options.md](../../../docs/next-game-options.md) lists #21 as mocked and briefed. It leaves two questions to playing: whether a tricky Magpie feels fair to a six-year-old, and whether three stars only at exactly 7 weighings is too strict on level 3. If the plan says the mock was judged not fun, or holds #21 for review, stop and ask before building.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then read these relatives' READMEs and source:

- **Icy Pond** (`grid-world`) is the closest in code shape. It was built from a mock with the same layout: a HUD, the scene, a dock, and a side column holding the message slot over a panel, placed from the scene's position on screen. Its result card has the bars to copy.
- **Treasure Cave** (`wumpus-world`) has "the caves that still fit the clues", drawn as pictures: the same idea as the orders still possible.
- **Golden Acorn** (`take-away`) has an opponent who plays your worst case (minimax), and a map built on it.
- **Turtle Tower** (`tower-of-hanoi`) has the two-stage hints, and a map with steps and Play.
- **Lantern Bridge** (`bridge-and-torch`) and **Elephant Shop** (`coin-change`) are the nearest in lesson shape: the obvious plan costs a little more than the best, and the result card says so without saying how to fix it.
- **Little Train Yard** (`train-yard`) is the other sorting game, with a stack.
- **Magic Hat** (`twenty-questions`) has the same tricky opponent, the same Oops pause and the same stars. At the time of writing it has only a brief and a mock. If it has been built since, its logic module is the nearest in shape.
- **River Crossing** has the full-screen button; copy it from there.

Don't import from any of them; copy what you need.

`games/weigh-and-sort/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

### The mock

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html), with Icy Pond's side column. The mock nav at the top is not part of the game.

The mock draws **level 3 only** (five parcels). Keys 1 to 7 switch screens. The hash takes a screen and a language (`#oops-en`), plus `-h1` or `-h2` for a hint stage (`#pick-zh-h2`). On the map, `-you` opens the "Your way" view, `-rec` opens "Ways to sort", and `-s2` opens step 2 (`#map-en-you-s2`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | The start of level 3. Magpie stands on her wooden post box on the left. Her bubble says "Lightest to heaviest! Can you do it in 7?". The brass balance stands empty and level on a table in the middle. Balloon Post, a little hut with a letter on its sign, is on the right, with five pink balloons tied to its roof, small to big. Five parcels lie on the rug, unconnected: a red hatbox, a big yellow box, a tall green box, a small blue box with a star, and a flat purple box. Along the rug's bottom edge a ruler runs from "lighter" to "heavier". The caption: "Magpie’s five parcels go by balloon: the lightest gets the smallest balloon. Line them up from lightest to heaviest, with as few weighings as you can! Careful: tricky Magpie always tips the scale the way that leaves more orders." The panel, "Orders still possible", shows 120, a key ("each strip: lightest to heaviest"), the gallery of 120 strips, and "Tap two parcels to put them on the scale." **Playable** with the real rules: tapping parcels onto the pans, weighing, Undo, both hint stages, known pairs, the Oops pause, the finish and the map. |
| 2 | Pick two | After red against yellow (red heavier) and green against blue (blue heavier). The rug shows two strings, yellow to red and green to blue. Red and blue are on the pans, and their places on the rug are dashed outlines. The caption: "Which is heavier? If red: 15 orders stay. If blue: 15 stay. Weigh them?". The panel tints the 30 strips still possible, light blue where red is heavier and peach where blue is, with the chips "red heavier 15" and "15 blue heavier", both ringed green because they are even. `-h1` shows the first hint: "Each weighing can throw out half the orders at most: 30 → 15 → 8 → 4 → 2 → 1. Find two parcels where both answers keep about the same number!", and every pair's two counts under the panel. `-h2` puts the hint's pair on the pans ("Weigh red against blue: 15 or 15 orders stay. That’s the most even!") and makes Weigh! pulse. |
| 3 | Weigh | After red against blue. The beam has tipped toward blue, Magpie points at the scale, and her bubble says "Blue is heavier!" in dark blue. Her face says "wow", because exactly half went. The rug now reads yellow, red, blue in a chain, with green tied to blue. The caption has a green ✓: "Blue is heavier! 15 orders went; 15 are left. Half of them went in one go! Which two next?". The panel shows 15 and "Magpie kept 15; 15 went." |
| 4 | Known | The same three weighings, with yellow and blue on the pans. The strings from yellow to red to blue glow, and Magpie says "You know that one!". The caption, in the yellow "?" style: "You already know! Yellow is lighter than red, and red is lighter than blue, so yellow is lighter than blue. Weighing them tells you nothing new." Weigh! is dim, and the panel says "You already know this pair." |
| 5 | Oops | After red against yellow, then red against green. Magpie looks smug. The caption, in the yellow "?" style: "Magpie made red heavier: 40 orders are left, and only 20 went. A more even pair would leave 30 at most. Now it takes one more weighing." The dock shows **Take it back** (pulsing) and **Keep going**. |
| 6 | Sorted | After the seven weighings of the clever way. The parcels stand in one chain, yellow, purple, green, red and blue, with badges 1 to 5. The five balloons have come down to them, the smallest on yellow. Magpie cheers "Ta-da! All in order!" and confetti falls. The card: three stars, "All in order!", "You used 7 weighings.", the bars "Your weighings 7 · Fewest possible 7", "Every weighing threw out about half: 120 → 60 → 30 → 15 → 8 → 4 → 2 → 1", and Try again, See the map, Next level. |
| 7 | Map | "All 120 orders", after an 8-weighing game (2 stars) whose second weighing was red against green. Above the map are the switch, **Clever way** / **Your way** / **Ways to sort**, and its line. Clever way opens at "Weighing 7 · done":<br>• across the top, the pile sizes 120, 60, 30, 15, 8, 4, 2 and 1, with a little balance between each pair of numbers, holding the two parcels' colours and tipped toward the heavier;<br>• below, the 120 orders as strips in a 12-column grid, reordered so that each weighing's throw-outs form a numbered band (60, 30, 15, 7, 4, 2, 1), with the answer last, marked with a star.<br>Below the map are the step controls, Play, and the step's note, which lists the most even pairs with their splits and rings the chosen one. Your way draws the child's 8 weighings the same way; at step 2 its note says "Weighing 2: red against green split the 60 orders 40 and 20. Magpie kept 40. A more even pair would have kept 30." Ways to sort draws five bars of weighings: Swap neighbours (bubble sort) 10, Add each from the end (insertion sort) 10, Add each at the middle (binary insertion sort) 8, Sort halves, then merge (merge sort) 8, and Pairs first, then the middle (merge insertion, Ford–Johnson) 7, with a dashed green "fewest 7" line. The legend is in the dock. |

The mock was rendered in headless Chrome at 1280×800 and 1024×700 in both languages, and at 820×1180, 900×420 and 390×844. It was checked by eye: every tab, both hint stages, the three map views and the map's steps. A script also played it through the page:

- the 7-weighing game to three stars;
- a lopsided second weighing, both taken back and kept, which ends in 8 weighings and 2 stars with the card naming weighing 2;
- a known pair, both weighed directly and through a chain;
- both hints, and putting a pair on the scale from the first hint's grid;
- Undo, the keyboard and the language switch;
- the map's three views and their numbers;
- swapping neighbours by hand: 10 weighings and 1 star.

The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. Known problems to fix rather than copy:

- **Magpie's full ties always go the same way.** When both piles are the same size and equally hard, the mock makes the parcel that *looks* smaller the heavier one. So the same weighings always give the same order: following the hints always ends yellow, purple, green, red, blue. Pick at random instead (see "The rules").
- **Only level 3 is drawn.** The rug, the balloons, the gallery, the first hint's grid of pairs and the map must also fit 3 and 4 parcels (6 and 24 orders, 3 and 6 pairs).
- **One costly caption can be wrong.** On level 3, rarely, a weighing that splits the orders exactly in half still costs a weighing. The mock's sentence would then say "A more even pair would leave 8 at most" when 8 were kept. "Mistakes" gives the words for it.
- **Phone landscape.** At 900×420 the side column scrolls while the first hint's ten pairs are open. Make the panel compact there: a shorter gallery, the pairs as two rows of five small chips, and no key line.
- **Colour alone tells the parcels apart in small places:** the dots in the chips and the hint's grid, and the little balances on the map. Use tiny parcel silhouettes instead (see "Controls and accessibility").
- **Counts of one** are patched with a regular expression in the mock ("1 order stays", "1 is left"). Use count-aware strings.
- **Next level** only shows a note, and there is no full-screen button. Wire up the first, and add River Crossing's button.

When your own screenshots show something else that looks wrong, fix it.

How the mock is put together:

- **The drawings** are functions that return SVG strings:
  - the scene: `buildBg` draws the sky, the sun, the clouds (`cloud`), the hills and grass, Balloon Post, the table and Magpie's post box;
  - the balloons: `balloon`, and `hutBalloons` for the ones on the roof;
  - Magpie: `magpieSvg(face, pose)`, with faces `'idle'`, `'wow'`, `'smug'` and `'happy'`, and poses `'idle'`, `'point'` and `'cheer'`;
  - the parcels: `parcelArt(id)`, with its origin at the middle of the bottom edge and the sizes in `PSIZE`;
  - the balance: `balanceSvg`, with `panAt` and `onPan`. The beam turns 9° about the pivot, and the pans follow its ends;
  - the rug: `matSvg` and `layoutMat`, which draw the ruler, the parcels, the strings, the place badges, and the balloons at the finish;
  - `bubbleSvg` (Magpie's speech bubble) and `confetti`;
  - the gallery: `stripSvg` and `galSvg`;
  - `buildDefs`, which makes the star and the logo into symbols. The UI icons (`i-scale`, `i-tiltL`, `i-tiltR`, `i-feather`, `i-weight`, `i-orders` and the rest) are symbols in the page.

  Copy these into `src/art/` as your starting point. Regroup the parts so they can be animated: Magpie's head, eyes, wing and tail; the beam and each pan; each parcel; each balloon.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the additions under "Captions", "Mistakes", "The map" and "Words and language".
- **The rules, hints and map** are a small sketch:
  - the rules: `relOf`, `keyOf`, `splitOf`, `best`, `magpie`, `usefulPairs`, `game` and `mode`;
  - what is known: `ranks`, `covers` and `chainOf`;
  - the hints: `hintPair` and `halvings`;
  - the ways to sort: `walk`, `recBubble`, `recIns`, `recMerge` and `RECIPES`;
  - the map: `renderOrders`, `renderRec`, `pairGlyph` and `candHtml`.

  The game state is just the list of the child's weighings, replayed from the start, which makes Undo trivial. Keep that idea, storing Magpie's answer with each weighing (see "The rules"). Write the real logic module, with tests, as described below.

## The rules

- A level has 3, 4 or 5 parcels in a fixed order. That order is the rug's starting order, and pairs are listed in it.
- **An order** is one way to line up the level's parcels from lightest to heaviest. There are 6, 24 or 120, and at the start every one is possible.
- **Weighing.** The child puts two parcels on the pans and weighs them. A weighing splits the orders still possible into two piles: those in which the left parcel is heavier, and those in which the right one is.
- **Magpie keeps the bigger pile** and tips the scale to match; the other pile's orders go.
  - If the piles are the same size, she keeps the one that needs more weighings to finish.
  - If they also need the same number (a **full tie**), she picks either, at random.
  - She never fibs: whatever order she ends on fits every weighing.

  On these three levels the bigger pile is never the easier one, and two piles of the same size always need the same number of weighings. So in practice she keeps the bigger pile and picks at random on a tie. Keep the full rule anyway; the tests check both facts.
- **Each answer is stored with its weighing.** The game is a list of (left, right, heavier), replayed from the start, so Undo and the map's replay never re-roll a full tie. Draw the full-tie choices from a random source passed into the logic, so tests can fix it.
- **What is known.** A parcel is surely lighter than another when every order still possible says so: because the two were weighed, or because a chain of weighings leads from one to the other. The orders still possible are exactly the orders that agree with what is known, so the known "lighter than" relation, closed under chains, is the whole state of a game.
- **A known pair can't be weighed.** Weigh! stays dim and the caption explains why. So every weighing allowed throws out at least one order.
- **Sorted:** when one order is left, the game ends and the balloons come down.
- **The fewest** from any state is the number of weighings sure to finish, however Magpie answers. From the start it is 3, 5 and 7 on the three levels: log₂ of the number of orders, rounded up.
- **A costly weighing** is one after which finishing takes more than it would have: 1 + (the fewest for the pile Magpie keeps) > (the fewest before the weighing). On these levels a costly weighing always costs exactly one more. The game stops on a costly weighing (see "Mistakes").
- **Undo** takes back the last weighing, any number of times, including from the result card. If two parcels are on the pans but not yet weighed, Undo first takes them off. Weighing the same pair again after a full tie may land the other way. **Take it back** is Undo.
- **The score** is the number of weighings.
- **The weighing that always works** is the pair whose worst case needs fewest weighings; the hint finds it. On these levels it is always also a pair with the most even split.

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

The game lives in `games/weigh-and-sort/` and builds to `play/weigh-and-sort/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **Magpie (喜鹊)** is a black-and-white magpie with a long teal tail, the packer at Balloon Post. She is playful and a little smug, but never mean:
  - she points at the scale with a wing when it tips;
  - she gasps ("wow") when half the orders go;
  - she grins when she gets to keep a big pile;
  - she cheers, a wing flung up behind her, when the parcels are in order.

  She stands on a wooden post box on the left. She must read as a generic cartoon magpie and resemble no known character.
- **The parcels** are a red hatbox, a big yellow box tied with string and carrying a label, a tall green box with a ribbon, a small blue box with a star sticker, and a flat purple box. Their looks say nothing about their weights, on purpose: big doesn't mean heavy. They have no faces.
- The child has no character of their own: they are the one helping Magpie pack.

### The scene

The scene is Balloon Post on a sunny hill:

- a blue sky with the sun and drifting clouds, green hills and grass;
- Balloon Post: a little cream hut with an orange roof, a round sign with a letter on it, a blue door and two windows. The level's balloons are tied to its roof, small to big: three, four or five of them;
- a wooden table holding the brass balance, with a dial on top whose needle moves with the beam;
- Magpie's wooden post box on the left;
- the rug across the front, with a ruler along its bottom edge: a feather and "lighter" on the left, a weight and "heavier" on the right.

Everything is drawn in a 1200×590 space. The stage (Magpie, the balance and the rug) sits between x = 20 and 800, and the side column covers the rest.

- **Magpie** stands on her post box at (150, 288). **Her bubble** sits at the top left. It says "Lightest to heaviest! Can you do it in 7?" at the start, the heavier parcel after a weighing ("Blue is heavier!", in that parcel's dark colour), "You know that one!" for a known pair, and "Ta-da! All in order!" at the end.
- **The balance** stands on the table with its foot at (465, 316): the pivot is 136 above the foot, each arm is 135 long, and the pans hang 96 below the arms' ends. It tips 9° toward the heavier parcel. **The beam stays level while parcels go on and come off: the scale tells nothing until Weigh!**
- **Balloon Post** stands at x = 718, behind the table on the right.
- **The rug** runs from (24, 392) to (796, 586).
  - Lighter parcels sit to the left. A string with an arrow joins two parcels when the left one is surely lighter and nothing known sits between them.
  - Parcels joined by strings form a group. Groups sit side by side, the biggest first, and parcels not yet weighed stand on their own.
  - Within a group, a parcel's column is the length of the longest chain of strings below it. Parcels in the same column stack, in the order that keeps the strings short. On level 3 a column can hold four parcels (red lighter than all four others, say); the rug then draws its parcels smaller.
  - When a parcel's place is certain, it gets a yellow badge with its place, 1 for the lightest.
  - After each weighing the parcels slide to their new places.
- **The pans.** A parcel tapped on the rug hops onto the left pan, and the next onto the right. On the rug its place shows a dashed outline. Tapping a parcel on a pan, or its outline, takes it off. With both pans full, tapping a third parcel swaps it for the one on the right pan. After a weighing the parcels stay on the tipped pans until the child taps a parcel; that tap clears the pans and starts the next pair.
- **The finish.** The balloons float down from the roof, one to each parcel, the smallest to the lightest, and tie on.

### How it plays

- **Picking a pair.** Tap two parcels.
  - With one on the scale, the caption says "Red is on the scale. Tap another parcel to weigh against it."
  - With two, it says "Which is heavier? If red: 40 orders stay. If green: 20 stay. Weigh them?". The panel tints the strips by which parcel they make heavier and shows the two counts as chips. When the counts are equal, both chips are ringed green.
  - With a known pair, see "A known pair" below.
- **Weigh!** Magpie flaps, the beam tips toward the heavier parcel and settles, and she points at it. Then:
  - the thrown-out strips fade, and the counter goes up;
  - the new string appears on the rug, and the parcels slide to their new places;
  - the caption says "Blue is heavier! 15 orders went; 15 are left.", plus "Half of them went in one go!" when exactly half went or "Almost half went!" when the two piles differ by one. That part carries a green ✓.
  - The caption adds "Red is surely the lightest!" for each parcel whose place just became certain, up to two, and then "Which two next?".
- **A known pair.** With a pair whose order is known on the pans:
  - the strings that show it glow on the rug, and Magpie says "You know that one!";
  - the caption, in the yellow "?" style, says "You already know! Yellow is lighter than red, and red is lighter than blue, so yellow is lighter than blue. Weighing them tells you nothing new."; for a pair weighed directly, it says "You already know! You weighed them: yellow is lighter than red.";
  - the panel says "You already know this pair.";
  - Weigh! is dim, and tapping it gives a small shake.
- **The panel** sits under the message slot. It has:
  - the title, "Orders still possible", and the count;
  - the key, "each strip: lightest to heaviest", with a feather, a sample strip and a weight;
  - the gallery (below);
  - a footer: "Tap two parcels to put them on the scale.", "Now tap one more.", the two counts, "You already know this pair." or, after a weighing, "Magpie kept 15; 15 went.".
- **The gallery.** Each order is a strip of bars in the parcels' colours, lightest (shortest, on the left) to heaviest (tallest, on the right).
  - The strips keep a fixed place: sorted by the lightest parcel, then the next, in the level's parcel order.
  - Level 3 has 12 strips to a row, two rows for each lightest parcel, as in the mock. Level 2 has one row of 6 for each lightest parcel, and level 1 one row of 2.
  - Orders thrown out stay as faint ghosts, so the gallery also shows what's gone.
  - With two parcels on the pans, the strips still possible are tinted: light blue where the left parcel is heavier, light peach where the right one is, matching the chips.
- **Dock.** Undo is on the left. **Weigh!** is in the middle, big and orange, and dim until two parcels whose order isn't known are on the pans. Hint is on the right.
  - When the game stops on a costly weighing, the middle becomes **Take it back** (pulsing) and **Keep going**.
  - At the end the middle is empty, because the card holds the buttons.
  - Undo is dim with nothing to undo, and Hint is dim except while choosing a pair.
  - On phones the side buttons are icon-only.
- **Top bar.** On the left: the logo, the game's name, then the level's name (hidden on narrow screens). In the middle: a scale icon with "Weighings" and the count. On the right: the 简体中文/English toggle, the sound button, and River Crossing's full-screen button, hidden where the browser can't do it.

### Mistakes: a costly weighing

A costly weighing is shown gently, explained in one sentence, and undone in one tap. Magpie grins, and hints are off while the game is stopped. The caption is in the yellow "?" style.

- **Magpie kept the bigger pile:** "Magpie made red heavier: 40 orders are left, and only 20 went. A more even pair would leave 30 at most. Now it takes one more weighing." The number is the smallest pile that any pair still allowed would have left. Except in the case below, it is always smaller than the pile Magpie kept.
- **An exact half that still costs a weighing.** This happens on level 3 only, rarely, and only after at least one costly weighing. Sixteen orders can need 4 more weighings. Two pairs may each split them 8 and 8. One leaves 8 orders that need 3 more. The other leaves 8 that need 4, because no pair splits those 8 better than 5 and 3. The caption is "Blue is heavier! Half the orders went, but the 8 left won't split evenly. A better pair would leave orders that are easier to split. Now it takes one more weighing." / "蓝色更重！|走了一半，|可是剩下的 8 种|分不匀。|换一对包裹称，|剩下的顺序|会更容易分开。|这下|要多称一次了。"

There is no weighing that rules out nothing: a known pair can't be weighed.

The child chooses:

- **Take it back** (primary, pulsing): the weighing and its answer are undone, the strips come back, and the pans are empty.
- **Keep going:** the game carries on from where it is.

### Hints

Hints come from the solver, so they are right for wherever the child is, including after costly weighings. The Hint button cycles: first ask, second ask, then hidden. Hints work only while choosing a pair, and weighing clears them.

- **First ask (the idea).** The hint says "Each weighing can throw out half the orders at most: 120 → 60 → 30 → 15 → 8 → 4 → 2 → 1. Find two parcels where both answers keep about the same number!". The sizes start from the orders still possible, halving and rounding up. Under the panel, every pair appears with its two counts:
  - pairs already known are shaded, with ✓;
  - the most even pairs are ringed green;
  - tapping a pair puts it on the scale.
- **Second ask (the pair).** The hint's pair goes on the pans, ready to weigh, and Weigh! pulses. The caption: "Weigh red against blue: 15 or 15 orders stay. That’s the most even!".
- **The hint's pair** is chosen in this order:
  1. the pair whose worst case needs fewest weighings;
  2. then the most even split;
  3. then the level's pair order.

  On these levels the first two never disagree. Following the second ask from any position finishes in the fewest weighings from there.

### Endings

- **The finish.** When one order is left, Magpie cheers "Ta-da! All in order!", and the balloons float down to the parcels, the smallest to the lightest. The result card pops in after a short beat.
- **The result card**, in the message slot, has:
  - stars as three badges (they pop in, as on the other games' cards);
  - "All in order!" and "You used 7 weighings.";
  - **the bars**, "Your weighings" (orange, or green at 3 stars) and "Fewest possible" (green), drawn as one segment per weighing, each with its number;
  - **the note.** At 3 stars it is "Every weighing threw out about half: 120 → 60 → 30 → 15 → 8 → 4 → 2 → 1", with the child's own pile sizes. Otherwise it names the **first costly weighing**: "Weighing 2, red against green, only threw out 20 of 60. A more even pair saves a weighing." The exact half can't be the first costly weighing, so this sentence always fits;
  - the buttons: **Try again**, **See the map**, and **Next level** from 2 stars. The primary button is Try again below 2 stars and Next level from 2. Level 3 has no Next level.
- **Stars:** 3 for the fewest, 2 for one more, otherwise 1. 2 stars unlock the next level. Every game on level 1 earns 3 stars, and every game on level 2 at least 2, because it has only 6 pairs to weigh.
- **Confetti** with little stars in it falls at 3 stars.
- **Progress** (best stars per level and the furthest level reached) is saved in `localStorage` under `weigh-and-sort.progress`. The game opens at the furthest level reached, from its start.

### Captions

- **Each level opens** with a card from Magpie: her portrait, one line, and **Let's go!** / **出发！**. It shows when the level starts fresh (opening the game, or Next level), not after Try again:
  1. "Welcome to Balloon Post! The lightest parcel gets the smallest balloon. Put two parcels on the scale to see which is heavier." / "欢迎来到|气球邮局！|最轻的包裹|系最小的气球。|把两个包裹|放上天平，|看看哪个重。"
  2. "Four parcels now, and 24 ways to line them up. Watch how many each weighing keeps!" / "这次有|四个包裹，|一共有 24 种排法。|看看每称一次|留下多少种！"
  3. "Five parcels: 120 ways to line them up, and only 7 weighings. Every weighing has to throw out half!" / "五个包裹：|有 120 种排法，|只能称 7 次。|每一次|都得扔掉一半！"
- **Then** the mock's `capStart`, with the level's number of parcels in words: "Magpie’s three parcels go by balloon …" / "喜鹊要用气球|寄三个包裹，…".
- **Magpie's bubble** at the start uses the level's fewest: "Lightest to heaviest! Can you do it in 3?" / "从轻到重！|3 次|能排好吗？".
- The picking, weighing, known-pair, Oops and hint captions are as above, from the mock's `STR` plus the new strings given here. After Keep going, the next caption is the usual "Which two next?".

### Levels

Levels are data. The parcels and their order are settled.

| Level | Parcels, in order | Orders | Fewest | Pairs |
|---|---|---|---|---|
| **1 · Three parcels · 第 1 关 · 三个包裹** | red, yellow, blue | 6 | 3 | 3 |
| **2 · Four parcels · 第 2 关 · 四个包裹** | red, yellow, blue, purple | 24 | 5 | 6 |
| **3 · Five parcels · 第 3 关 · 五个包裹** | red, yellow, green, blue, purple | 120 | 7 | 10 |

Pairs are listed in the parcels' order: on level 2, red–yellow, red–blue, red–purple, yellow–blue, yellow–purple, blue–purple. Green joins last, so the red and green parcels first meet on level 3.

Splits below are written as left heavier | right heavier.

**The first weighing** always splits the orders exactly in half (3|3, 12|12, 60|60), whichever pair is weighed, so it is always safe.

**The second weighing**, after yellow is found lighter than red:

| Level | Two parcels not yet weighed | A parcel already weighed, and a new one |
|---|---|---|
| 1 | (none left) | 2 and 1: keeps 2, safe (every second weighing is like this) |
| 2 | blue–purple, 6 and 6: keeps 6, safe | 8 and 4: keeps 8, safe, because 8 orders can still be sorted in 3 |
| 3 | green–blue, green–purple or blue–purple, 30 and 30: keeps 30, safe | 40 and 20: keeps 40, **costly** |

Where a costly weighing first becomes possible: never on level 1; on level 2 from the third weighing (a 5|1 split of 6 orders, a 5|3 or 6|2 split of 8, and later a 3|1 split of 4); on level 3 from the second weighing.

**The clever way**, the hint's pair every time, with Magpie's full ties fixed as in the tests:

| Level | Weighings, as left–right split → heavier | Pile sizes | Ends on |
|---|---|---|---|
| 1 | red–yellow 3\|3 → red; red–blue 2\|1 → red; yellow–blue 1\|1 → blue | 6 → 3 → 2 → 1 | yellow, blue, red |
| 2 | red–yellow 12\|12 → red; blue–purple 6\|6 → blue; red–blue 3\|3 → blue; red–purple 2\|1 → red; yellow–purple 1\|1 → purple | 24 → 12 → 6 → 3 → 2 → 1 | yellow, purple, red, blue |
| 3 | red–yellow 60\|60 → red; green–blue 30\|30 → blue; red–blue 15\|15 → blue; red–purple 8\|7 → red; yellow–purple 4\|4 → purple; green–purple 2\|2 → green; red–green 1\|1 → red | 120 → 60 → 30 → 15 → 8 → 4 → 2 → 1 | yellow, purple, green, red, blue |

On level 3 this is merge insertion: two pairs, then the two heavier parcels against each other, then the rest in at the middle.

**The ways to sort**, played against Magpie. A comparison already known from earlier weighings is skipped, as in the game. Each count is the same whatever Magpie does on full ties, and equals that way's true worst case.

| Way | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Swap neighbours (bubble sort) | 3 | 6 | 10 |
| Add each from the end (insertion sort) | 3 | 6 | 10 |
| Add each at the middle (binary insertion sort) | 3 | 5 | 8 |
| Sort halves, then merge (merge sort) | 3 | 5 | 8 |
| Pairs first, then the middle (merge insertion, Ford–Johnson) | 3 | 5 | 7 |

How each way picks its next pair:

- **Swap neighbours** lines the parcels up in the level's order. It goes along the line, weighing each parcel against the next and swapping them when the left one is heavier. Each pass stops one place earlier than the last, and there are one fewer passes than parcels. A known pair is not weighed, but the swap still happens when it should.
- **Add each from the end** starts a line with the first parcel and adds the others in the level's order. Each new parcel is weighed against the heaviest in the line, then the next one down, until it is heavier or the line runs out.
- **Add each at the middle** does the same, but weighs each new parcel against the middle of the places still open, halving them each time. With an even number, it takes the heavier of the two middles.
- **Sort halves, then merge** splits the level's order into a first half (the smaller, when the number is odd) and a second half. It sorts each half the same way, then joins them by weighing the lightest parcel left in each half against each other.
- **Pairs first, then the middle** is the clever way: the hint's pair every time.

**Every way to finish.** These are the games that weigh only pairs not yet known, counting Magpie's full ties both ways:

| Level | Ways to finish | 3 stars | 2 stars | 1 star |
|---|---|---|---|---|
| 1 | 24 | 24 | 0 | 0 |
| 2 | 4,992 | 768 | 4,224 | 0 |
| 3 | 26,352,000 | 3,840 | 585,600 | 25,762,560 |

The longest games weigh every pair: 3, 6 and 10 weighings. On level 3, 6,731,520 games take 9 weighings and 19,031,040 take 10.

What each level is for:

1. **Three parcels** teaches the game: the pans, Magpie's trick, the strings, the orders panel and the balloons. Every second weighing keeps 2 of the 3 orders left, so every game takes exactly 3 weighings and earns 3 stars. The child can't do badly here, and shouldn't be able to.
2. **Four parcels** makes counting matter, with room to spare. The first two weighings are always safe: weighing a parcel a second time keeps 8 orders, and 8 can still be sorted in 3. From the third weighing on, a lopsided pair costs one. Swapping neighbours and adding from the end take 6; the other ways take 5. 768 of the 4,992 ways to finish earn 3 stars.
3. **Five parcels** is the lesson, and it has no slack. Every weighing must keep at most half, so the orders go 120 → 60 → 30 → 15 → 8 → 4 → 2 → 1. Weighing an already weighed parcel second costs a weighing (40 and 20); only two new parcels split evenly. The famous ways take 10, 10, 8 and 8; only "pairs first, then the middle" takes 7. Only 3,840 of the 26,352,000 ways to finish earn 3 stars, so luck won't find them.

**Every level must keep these properties** (tests check them):

- the fewest from the start is log₂ of the number of orders, rounded up: 3, 5 and 7;
- **Magpie's rule is the true worst case.** At every state with two or more orders, the fewest under her rule equals the fewest against an opponent who may answer either way (full minimax). There are 13, 195 and 4,111 such states, and with the sorted ones 19, 219 and 4,231: every partial order of 3, 4 and 5 parcels. All of them can come up in a game against Magpie. At every state the bigger pile is never the easier one, and every tie in size is a full tie;
- every weighing allowed throws out at least one order, and a costly weighing costs exactly one more;
- following the second ask from every state finishes in the fewest from there, whatever Magpie does on full ties, and the hint's pair is always one of the most even;
- the exact half that costs appears only on level 3: 120 pairings of a state and a pair, all at 16 orders that need 4, where both halves of 8 need 4, and only after at least one costly weighing. Every other costly weighing kept more than the smallest pile some other pair would have left;
- the first and second weighings, the clever way, the ways to sort and the ways to finish give exactly the tables above.

### The map

The map comes after See the map, from a result card. It is aimed at older children and the adult next to them. Keep the mock's design:

- **The title** is "All 120 orders" (24 and 6 on the other levels). Under it are the switch, **Clever way**, **Your way** and **Ways to sort**, and one line.
  - In Clever way the line is the mock's `mapSubBest`, with the level's numbers: "Each strip is one way the parcels could line up. The clever way throws out about half of what’s left with every weighing, so 7 weighings are enough."
  - In Your way it is "These are your weighings. Each time, Magpie kept the bigger pile.", and then, smaller, Magpie's secret: "Magpie's secret: the parcels had no weights until the end. She kept every order that fit your weighings, so luck couldn't help you, only good weighings." / "喜鹊的秘密：|包裹的重量|一直没有定下来。|她留下了|所有符合你称法的顺序，|所以运气帮不上忙，|只有好的称法才行。"
  - In Ways to sort it is the mock's `mapSubRec`.
- **Clever way and Your way** replay a game one weighing per step.
  - Across the top run the pile sizes, with a little balance between each pair of numbers. The balance holds the two parcels as tiny silhouettes and is tipped toward the heavier. The current number is dark, and later ones are faint.
  - Below, every order is a strip in a grid, in the gallery's order at the start. Each step moves the orders it threw out to the front, after the earlier bands, so each band shows how many went. Each band has a numbered badge, and earlier bands keep alternating faint tints. The current band is coral, the orders still possible are white, and at the end the answer is gold with a star.
  - The grid has the gallery's rows: 12 columns by 10 rows on level 3, 6 by 4 on level 2 and 2 by 3 on level 1, with bigger strips when there are fewer.
  - Clever way settles Magpie's full ties the way the tests do (the parcel that looks smaller is heavier), so it is the same every time. Your way uses the child's stored answers.
- **Ways to sort** has one row per way: its plain name, the algorithm's name in small type, a bar with one segment per weighing (orange, or green at the fewest), and the count. A dashed green line marks the fewest, labelled "fewest 7".
- **Steps.** Clever way has one step per weighing of the clever way (3, 5 or 7), and Your way one per weighing of the child's. Ways to sort starts at "All ways" and has one step per way. The map opens at the last step of Clever way ("Weighing 7 · done"). The controls are back, forward and Play. Play starts from Start and runs at 1.3 seconds per step. The note says what the step did:
  - in Clever way, at Start, the mock's `b0`. Then "Weighing 3: red against blue. 15 orders had red heavier and 15 had blue heavier: the most even. Magpie kept 15.", followed by up to six pairs not yet known, with their splits, most even first and the chosen one ringed;
  - at the end of Clever way: "One order left: that’s the answer! Nobody can do it in fewer than 7: 6 weighings can tell apart at most 2 × 2 × 2 × 2 × 2 × 2 = 64 orders, and there are 120." On level 1 that is "fewer than 3: 2 weighings … 2 × 2 = 4 orders, and there are 6", and on level 2 "fewer than 5: 4 weighings … 2 × 2 × 2 × 2 = 16 orders, and there are 24";
  - in Your way: "Weighing 2: red against green split the 60 orders 40 and 20. Magpie kept 40.", plus "A more even pair would have kept 30." for a costly weighing. For the exact half, it adds "A better pair would have kept orders that are easier to split." / "换一对包裹称，|留下的顺序|会更容易分开。" instead. At the end: "You sorted them in 8 weighings. The clever way needs 7.";
  - in Ways to sort, at All ways, the mock's `rec0`. Then each way: "Swap neighbours (bubble sort): 10 weighings.", its description, and "For five parcels, that’s the fewest possible." when it is. On level 1 every way takes 3, so All ways adds "With three parcels, every way takes 3. The differences show up with more parcels." / "三个包裹的时候，|每种办法|都要称 3 次。|包裹多了，|才看得出差别。".
- **The legend** sits in the dock. For Clever way and Your way it shows Still possible, Thrown out by this weighing, Thrown out earlier and The answer. For Ways to sort it shows One weighing and Fewest possible. Its other button is Back, to the result card.
- **Fit every level, without scrolling sideways, on a phone too.** In portrait the grid grows taller, as in the mock.
- **Everything on the map comes from the logic module:** the steps, the bands, each step's candidates and splits, and the ways' counts. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is scaled to fit and anchored to the bottom. Its sky and grass bleed past the edges, so no window shape shows bars. The stage sits on the left. The side column starts just past it, at x = 812 in scene units, worked out from the scene's position on screen. It holds the message slot at the top and the panel at the bottom. When the first hint makes the column too tall, the gallery gives up height first, as in the mock.
- **Phone portrait:** the message slot on top, then the scene cropped to the stage, the panel under it, and then the dock.
- **Phone landscape:** the HUD floats over the top right, the scene is cropped to the stage, and the side column keeps the right edge, with the compact panel (see "The mock").
- **The rug** lays itself out from what is known, on every level. On a 390-pixel-wide phone each parcel's touch target must stay at least 44 pixels across, even with four parcels in a column on level 3.
- **The gallery** holds 6, 24 or 120 strips, and the first hint's grid holds 3, 6 or 10 pairs.
- **Each level's crop** for portrait and phone landscape comes from its layout, not typed in. The mock's `VBS` values are level 3's.

Keep the side column painted above the scene. Check that 120 strips, ten pairs and the caption stay readable and tappable on a phone.

### Look

This game follows the mock's palette, which comes from the newer UI sample:

- ink `#2B2850` (soft `#5E5A82`);
- paper `#FFF8E6` with edge `#E3CF9F`;
- primary orange `#FF8F3F` (shadow `#D9651C`);
- hint yellow `#FFD24A` (shadow `#D9A514`);
- warning coral `#EC5A43`;
- green `#3DB37A`.

New for this game:

- the scene:
  - the sky `#5DBBEB` → `#A9DEF6` → `#D8F2FB`, the sun `#FFE27A` with a `#FFF6C2` glow, and white clouds;
  - the hills `#B7E39B`, and the grass `#93D372` → `#6DBB5C` with a `#7FC566` edge;
- Balloon Post: walls `#FFF1D6` edged `#D9B88A`, the roof `#E07A52` / `#B9583A`, the door `#8EC6E6` / `#5B98BD`, the windows `#BDE6F6`, and a white sign with a `#E07A52` letter;
- wood (the table and the post box) `#C98B4F` edged `#8A5A2B`, with legs `#A86E3C`;
- the balance: brass `#FFD978` → `#D99A2B` edged `#A8741F`, and a `#FFF8E6` dial with `#C9A877` ticks and a `#3DB37A` mark at the middle;
- the balloons `#F7A8C4` edged `#D9729A`, on `#8A6D8F` strings;
- Magpie: black `#25273D`, white, and a teal tail `#2C7F8F` with a `#62C0C8` sheen;
- the parcels, as fill, dark and light:
  - red `#EC5A43`, `#B83A26`, `#FFE0DA`;
  - yellow `#FFC233`, `#C98F12`, `#FFF1C7`, tied with `#8A5A2B` string;
  - green `#3DB37A`, `#23835A`, `#D8F3E5`;
  - blue `#3E8DD6`, `#2462A0`, `#DCEBFA`;
  - purple `#9B6BD6`, `#6B44A8`, `#EEE3FB`;
- the rug `#F7E9CB` with a dashed `#E3CF9F` border, the ruler `#CDB98E` with `#8A7A5C` words, the strings `#9B7652`, their glow `#FFD24A`, and the place badges `#FFD24A` with ink numbers;
- the splits: left heavier `#CFE6F8` / `#1D5F8F` and right heavier `#FFDDBF` / `#A4501A`, the same on the chips and in the gallery's tints. An even split is ringed `#3DB37A`;
- the captions: good with a green ✓; the "?" style `#FFF3C4` with a dashed `#D9A514` border;
- the map:
  - orders still possible white, edged `#E3CF9F`;
  - this weighing's band `#FFE0DA` edged `#EC5A43`;
  - earlier bands `#EFE6CF` and `#DDEBF2`, alternating, faint;
  - the answer `#FFF3C4` edged `#E0A800`, with a `#FFD24A` star;
  - the ways' bars `#FF8F3F`, or `#3DB37A` at the fewest, and the fewest line `#3DB37A` with its words `#2A8A5B`.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Balloon Post · 气球邮局**; the folder and slug stay `weigh-and-sort`. The bird is **Magpie · 喜鹊**. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

- **The parcels:** red 红色, yellow 黄色, green 绿色, blue 蓝色, purple 紫色; "the red parcel" is 红色包裹.
- **The places** depend on the level:
  - three parcels: the lightest 最轻, in the middle 在正中间, the heaviest 最重;
  - four: the lightest, second lightest 第二轻, second heaviest 第二重, the heaviest;
  - five: all five, as in the mock.
- **The same few words everywhere:** order (顺序, counted with 种), weigh (称), heavier (重), lighter (轻), keep (留下), throw out (扔掉), half (一半), even (平均), string (绳子), "you already know" (你已经知道了). Never say "algorithm", "permutation", "comparison", "worst case" or "lower bound" on screen. The sorting methods' real names appear only on the map, in small type under their plain names. The README can name the lower bound, merge insertion and the adversary argument.
- **Counts read naturally:** "1 order stays", "1 is left", "1 went". Chinese needs no plural.
- **Chains** read "Yellow is lighter than red, and red is lighter than blue" / "黄色比红色轻，红色比蓝色轻". Longer ones list every link, with "and" before the last.
- **Pile sizes** read "120 → 60 → 30".

## Motion and sound

The mock has the idle loops, the beam tipping, the strips fading, the bubbles popping in, the balloons and the confetti, so the rest is up to you.

- **Idle:** Magpie breathes and blinks, and her tail sways. The balloons on the roof bob, the clouds drift, and the sun glows.
- **Picking:** the parcel hops in a little arc onto its pan, and back to the rug when taken off. The beam does not move.
- **Weighing:** Magpie flaps once. The beam tips toward the heavier parcel with a small overshoot and settles, and the pans swing to follow. The thrown-out strips fade and the counter ticks up. The new string draws itself, the parcels slide to their new places, and new place badges pop in. Magpie's face follows: "wow" for an exact half, smug for a costly weighing, idle otherwise.
- **A known pair:** the chain of strings glows, and a tap on the dim Weigh! gives a small shake.
- **A costly weighing:** Magpie grins and flicks her tail, and the caption gives one small shake. Take it back plays the weighing backwards: the strips come back, the beam levels and the string undraws.
- **The finish:** the balloons float down from the roof one by one, the smallest first, and tie on. The parcels lift a little and bob, and Magpie cheers. At 3 stars confetti falls, and the badges pop in one after another.
- **Hints:** the pair's chip and Weigh! pulse.
- **The map:** in Play, each step's band slides to the front, and its number appears at the top.

Respect `prefers-reduced-motion`. Keep the state changes (the beam tips, strips go, parcels move, the balloons arrive, just instantly) and drop the decoration: no flapping, no fades, no confetti.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- a soft thud as a parcel lands on a pan, the same for every parcel, so the sound gives no weight away;
- a creak and a clunk when the beam tips;
- a soft swish as strips fade;
- a happy chime when exactly half went;
- a little twang when a string is tied, and a pop when a place becomes certain;
- a gentle bonk for a known pair;
- a sly sliding "hmm" for a costly weighing;
- a reverse swish for Take it back and Undo;
- a chime for each hint;
- for the finish, a rising whistle as the balloons come down, a fanfare, then one chime per star on the result card;
- on the map, a soft pluck per step.

The mute button and its saved setting (`weigh-and-sort.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the parcels, the first hint's pairs, the dock's buttons, the card's buttons and the top bar;
- Enter or Space on a parcel puts it on the scale, or takes it off;
- **W** weighs, **U** or Backspace undoes, and **H** asks for a hint;
- when the game stops on a costly weighing, **W** or Enter takes it back, and **K** keeps going;
- Escape takes the parcels off the pans and closes a hint, and leaves the map;
- on the map, ← and → step, Home and End jump to the start and the end, and **P** plays.

Announce in a polite live region:

- the pair and its split: "Red and green on the scale. If red is heavier, 40 orders stay; if green, 20.";
- Magpie's answer: "Red is heavier. 20 orders went; 40 are left.", with any place that just became certain;
- a known pair, with its chain;
- a costly weighing, with its sentence;
- the hint;
- the result: "All in order: yellow, purple, green, red, blue. You used 7 weighings. The fewest possible is 7.".

Each parcel's label says what is known about it: "Red parcel: lighter than blue, heavier than yellow. Surely second heaviest." or "Purple parcel: not weighed yet." The gallery's label gives the count of orders still possible. The scene's description names the level's parcels and says what the strings and the ruler mean, as the mock's `sceneAlt` does, built from the level's data. On the map, each top number's label says its weighing, the pair and the orders left: "After weighing 2, red against green: 40 orders".

Don't rely on colour alone:

- each parcel has its own shape, and wherever a parcel appears small (the chips, the first hint's pairs, the map's little balances), draw a tiny silhouette of its shape in its colour, not a plain dot;
- the strips are colour only. That is acceptable because the gallery is for counting, with the count beside it, but make the two preview tints differ in lightness as well as hue, and keep the tilt icons on the chips;
- Magpie says the heavier parcel in words, and its pan hangs lower;
- the map's bands carry numbers, and the answer carries a star.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/weigh-and-sort/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, the scene, the pans and the balance, Magpie's answers, the rug's layout, the panel and gallery, mistakes, hints, the finish, the map, sound.

Magpie, the solver and the rug's layout are particular to this game; keep them in the game. The shared breadth-first search doesn't fit: this is a game against Magpie, not a route. Nothing new should go into `shared/` unless another game already needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type ParcelId = 'red' | 'yellow' | 'green' | 'blue' | 'purple';
type Level = { id: number; parcels: readonly ParcelId[] };      // the rug's starting order; pairs follow it
type Parcel = number;                                           // an index into the level's parcels
type Known = number;           // bit a × n + b is set when a is surely lighter than b; always closed under chains
type Order = number;           // an index into the level's orders, in the gallery's order
type Weighing = { left: Parcel; right: Parcel; heavier: Parcel };   // the game is a list of these
type TieBreak = (known: Known, left: Parcel, right: Parcel) => Parcel; // Magpie's pick on a full tie
type Costly =
  | { kind: 'bigger'; kept: number; went: number; least: number }   // least: the smallest pile any pair would have left
  | { kind: 'half'; kept: number };                                 // an exact half, but the kept orders won't split evenly
type Step = { weighing: Weighing; before: readonly Order[]; leftHeavier: readonly Order[]; rightHeavier: readonly Order[];
              kept: readonly Order[]; dropped: readonly Order[]; costly: Costly | null;
              sure: readonly { parcel: Parcel; place: number }[] };  // places that just became certain
```

The orders still possible are always exactly the orders that agree with `Known`, so `Known` is the whole state. Memoise the fewest on it: there are at most 4,231 values, on level 3.

It needs, at least:

- **the level's orders** in the gallery's order;
- **what is known**, from the orders and back; whether a pair is known, and the shortest chain of strings that shows it;
- **a pair's split** of the orders still possible;
- **Magpie's answer** to a pair, with the full-tie pick passed in;
- **the fewest** from any state, memoised;
- **weighing:** Magpie's answer to the next pair, appended to the list. It refuses a known pair;
- **replaying a list of weighings:** the orders left, every step as above, whether the game is done, and the result;
- **whether a weighing is costly, and why**, with what the caption needs;
- **the hint's pair** for any state, and the halving sizes for the first ask;
- **the places that are certain**, and **the rug's data**: the strings (each pair with nothing known between), the groups, each parcel's column, and the order within each column;
- **the stars**, the pile sizes for the 3-star note, and the weighing the result card names;
- **the map's data:**
  - the clever way's steps, with Magpie's full ties settled by a fixed rule, and each step's candidates with their splits, most even first;
  - the child's steps;
  - the band each order went out in, for either replay;
  - the ways to sort, with their counts;
- **progress** (stars per level, the furthest level), with saving.

Test the logic with Vitest. Unless a test says otherwise, fix Magpie's full ties to the mock's rule: the parcel that looks smaller is heavier. From smallest-looking to biggest-looking, the parcels are blue, red, green, purple, yellow. At minimum, test:

- **the level data:** the parcels and pairs above; 6, 24 and 120 orders; the gallery's first and last orders (on level 3, red, yellow, green, blue, purple first, and purple, blue, green, yellow, red last);
- **the first and second weighings:** every split in the tables above;
- **Magpie's answers and the mock's tabs**, on level 3:
  - tab 2: after red–yellow (a full tie: red heavier) and green–blue (a full tie: blue heavier), red–blue splits 15|15;
  - tab 3: red–blue is a full tie, so blue is heavier; 15 went and 15 are left;
  - tab 4: yellow–blue is now known through yellow, red, blue, and can't be weighed; red–yellow is known directly;
  - tab 5: red–yellow, then red–green splits 40|20; red is heavier, 40 are kept, and it is costly (bigger: kept 40, went 20, least 30);
  - tab 6: the clever way's seven weighings, with red–purple 8|7 the only one that isn't a full tie: the sizes 120 → 60 → 30 → 15 → 8 → 4 → 2 → 1, 3 stars, ending yellow, purple, green, red, blue;
  - tab 7: red–yellow, red–green, yellow–green, green–blue, red–blue, red–purple, yellow–purple and green–purple. That is 8 weighings, the sizes 120 → 60 → 40 → 20 → 10 → 5 → 3 → 2 → 1, and 2 stars. The note names weighing 2, red against green, which threw out 20 of 60. It ends yellow, purple, green, red, blue;
- **more games:**
  - level 1: red–yellow, red–blue (2|1, red heavier, keeps 2) and yellow–blue end yellow, blue, red, in 3 weighings with 3 stars. Red–yellow, yellow–blue (1|2, blue heavier, keeps 2) and red–blue end yellow, red, blue;
  - level 2: red–yellow, red–blue (8|4, keeps 8, safe), then red–purple (6|2, keeps 6): costly (bigger: kept 6, went 2, least 4);
  - level 2: red–yellow, yellow–blue (4|8, blue heavier, keeps 8, safe), then blue–purple (5|3, keeps 5): costly (bigger: kept 5, went 3, least 4);
  - level 2: red–yellow, red–blue, then yellow–blue 4|4: safe;
  - level 2: the clever way in 5 weighings, ending yellow, purple, red, blue;
  - **the exact half that costs**, on level 3: red–yellow, red–green (costly), yellow–blue (15|25, blue heavier, keeps 25), green–purple (9|16, purple heavier, keeps 16), then blue–purple. It splits 8|8 as a full tie (blue heavier) and is costly (half, kept 8): the 8 kept need 4 and split 5|3 at best. The hint there is yellow–green, also 8|8, keeping 8 that need 3;
- **Magpie's rule is the worst case:** at all 13, 195 and 4,111 states with two or more orders, the fewest under her rule equals full minimax. The bigger pile is never the easier one, and every tie in size is a full tie;
- **the fewest by size**, at the states a child can meet:
  - on level 2, 24 eight-order states need 3, 20 six-order states need 3, and 30 four-order states need 2;
  - on level 3, of the eight-order states 240 need 3 and 120 need 4, and all 120 sixteen-order states need 4;
- **costly weighings:** none on level 1; on level 2 none before the third weighing; on level 3 the first possible at the second; never more than one weighing's cost; the exact half exactly as under "Levels";
- **hints:**
  - at the start: red–yellow on every level;
  - on level 2: after red–yellow, blue–purple (6|6); after red–yellow and red–blue, yellow–blue (4|4);
  - on level 3: after red–yellow, green–blue (30|30); after red–yellow and red–green, yellow–green (20|20);
  - from every state, following the hint finishes in the fewest, whatever Magpie does on full ties, and the hint's pair is one of the most even;
- **the clever way** and **the ways to sort:** every cell of the tables above, the same with Magpie's full ties going either way, and equal to each way's worst case against any answers;
- **every way to finish:** the table above, counted per state, memoised, with `BigInt`;
- **results:** the stars at the boundaries (the fewest, one more, two more), and the named weighing;
- **the map's bands** for the tab-7 game: 60, 20, 20, 10, 5, 2, 1 and 1;
- **progress** survives a save and load, keeps the best stars, and 2 stars unlock the next level.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Balloon Post · 气球邮局` and the description as English then Chinese, so the hub picks them up. Settings are saved under `weigh-and-sort.<name>`, except the shared language. Games never import from each other.

## Out of scope

- Accounts, saving progress to a server, leaderboards, or a level-select screen.
- **An honest Magpie** who fixes the weights at random at the start, which brings back the luck this design removes, or a Magpie who sometimes fibs.
- **Real weights:** grams, a kitchen scale, or several parcels on a pan at once. Weighing groups breaks the one-comparison-at-a-time model.
- **Six parcels** (720 orders, 10 weighings). A good later bonus level, but the gallery and the map would need a new design.
- **Magpie's turn**, where the child plays the tricky one and Magpie sorts.
- **Dragging the parcels into an order to check it.** The game is about weighings, not guesses.
- Auto-play, a "show me the answer" button, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level in the fewest weighings, following the hints, checking the finish, the balloons, the confetti, the card and the stars; play each twice to see Magpie's full ties go both ways;
- swapping neighbours by hand on levels 2 and 3 (6 and 10 weighings), checking the 2-star and 1-star cards and the named weighing;
- a costly weighing on levels 2 and 3, both taken back and kept; a known pair, weighed directly and through a chain; and, on level 3, the exact half that costs (red–yellow, red–green, yellow–blue, green–purple, then blue–purple);
- Undo several times in a row, and from the result card;
- both hint stages, following the hints to 3 stars, and putting a pair on the scale from the first hint's grid;
- the map after a 3-star game and after a longer one, in all three views, stepping and playing, on every level;
- a level unlocking at 2 stars, progress surviving a reload, the opening cards, the language toggle both ways, mute and full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on. Check level 3 on a phone in particular: four parcels in a rug column, the 120 strips, and the ten pairs of the first hint.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/weigh-and-sort/README.md` in the same shape as the other games' (how to play, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date: its status line (that Magpie, the solver and the rug's layout live in this game's `logic/`, using no search from `shared/`) and the tree;
- update Balloon Post's status in `docs/algorithms.md` (its row and its section, in both languages) and #21's row in `docs/next-game-options.md`;
- run `npm run release`, so `play/weigh-and-sort/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, and anything you could not verify or chose to leave out.
