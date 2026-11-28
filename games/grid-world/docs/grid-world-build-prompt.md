<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the grid world game (Icy Pond · 滑滑冰湖) from the approved UI mock

## What we're making and why

Build the next game in this repo: the slippery grid world from introductory AI, told as a penguin chick crossing a frozen pond. Bobo wants the bucket of fish on the far side. In the way are a big rock and water: a hole in the ice, or on later levels open water along the pond's edge. The ice is slippery. When Bobo waddles one way, 8 times in 10 he gets there, but 1 time in 10 he slides off to one side and 1 time in 10 to the other. A slide into the water is "Splash! Brr!" and back to the start.

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the crossing but what it teaches: **when moves are chancy, the safe way can beat the short way.** A step next to the water is a gamble even when it is a careful step, so the best plan looks at where every slide could land, not only where you aim. For the adult, this is a Markov decision process and value iteration. A child should come away having felt the trade-off, not having been told it.

Three things in the game carry the lesson:

- **The slide preview and the spinner.** Tapping a square next to Bobo shows every place he could end up, with its chance: an orange "8/10" arrow to the square, a "1/10" arrow to each side, and red where a slide ends in the water. Go spins a 10-slice spinner (8 orange slices for "where you aim", 1 blue slice for each sideways slide), and the slice it stops on is what happens. Chance becomes something a child can see and count, not a hidden dice roll.
- **Best moves, not lucky moves.** The win card counts the child's best moves: moves the solver says were best from where Bobo stood. Luck never changes that count. A child who splashes by bad luck after a best move loses nothing. A child who got lucky on the short way reads "2 moves weren't the best. The map shows why!".
- **The map: how good is each square.** After a win, the pond is drawn with a number on every square and the best arrow on each. The fish are worth 100, a splash −100, and every step costs 4. The numbers are worked out round by round with value iteration, which the child can step through or play. Some arrows point away from the fish, because from there the long way round is best.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps an eight-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has four built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`) and Shy Dragons (`n-queens`). Treasure Cave (`wumpus-world`) has a brief and a mock, and the pandas (`dining-philosophers`) have a mock; check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then look at Turtle Tower and Shy Dragons as the nearest examples of how a game is put together here. Treasure Cave's brief ([games/wumpus-world/docs/wumpus-world-build-prompt.md](../../wumpus-world/docs/wumpus-world-build-prompt.md)) has the closest interaction model: look, then go, with a side column beside the scene.

`games/grid-world/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and a side column holding the message slot and the ice spinner. The mock nav at the top is not part of the game. Keys 1 to 7 switch screens. The hash takes a screen and a language (`#look-en`), plus `-h1` or `-h2` for a hint stage (`#start-zh-h2`) and `-r3` for a round of the map (`#map-en-r3`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 1, the 4×3 pond. Bobo on the start square by his igloo, the bucket of fish twinkling in the far corner, dashed rings on the two squares he can aim at, and the idle spinner explaining "8 in 10 / 1 in 10 each". **Playable**, with the real rules and real chance. |
| 2 | Look | Bobo has come along the bottom row and stands next to the hole, aiming up. The fan shows 8/10 up, 1/10 into the rock (a bump) and 1/10 into the hole, which gets a red ring. The verdict: "Up: 8 times in 10 Bobo gets there. But 1 time in 10 he slides into the hole!". The spinner's slices are recoloured to match, and Go is ready. Playable. |
| 3 | Slide | Bobo aimed right and the spinner landed on a side slice. He belly-slid up, leaving skid marks: "Whee! The ice slid Bobo sideways. That happens 1 time in 10.". The slice is outlined and the badge says "Slide!". Playable. |
| 4 | Splash | The slide went into the hole. Bobo's head pokes out of the water, with a dashed ring and "!". The card says "Splash! Brr!" with one sentence and **Back to the start**. The spinner shows the red slice. Playable. |
| 5 | Long way | Bobo is on the bottom row, near the hole. Hint stage 2 rings the square behind him: "Try left: the long way round! The short way hugs the hole, and one slide tips Bobo in.". Playable. |
| 6 | Win | Bobo cheers by the bucket with a fish in his flipper, among confetti and little fish. The card shows 2 of 3 fish badges, Steps 5, Best moves 3 / 5, "2 moves weren't the best. The map shows why!", and Play again, See the map, Next level. |
| 7 | Map | "How good is each square?": values and best arrows, Bobo's trip with his two non-best moves in coral, the callout under the bottom row, and the "How is 92 worked out?" panel. Underneath are the round controls (round 19, done) and the legend in the dock. |

The mock is generated by the script at the bottom of the file:

- **The drawings** are functions that return SVG strings. `bobo(face, pose)` takes faces `''`, `'happy'`, `'oops'` and `'dizzy'` and poses `'stand'`, `'cheer'`, `'slide'`, `'swim'` and `'head'`, and `headSvg(face)` draws the head with its bobble hat. The rest are `fishShape`, `bucket`, `rock`, `holeArt` (with `jag` for the ragged ice edge), `burst`, `starPath` and `glyph` (the chunky arrows). `buildPond` draws the snowy bank, the ice slab, the tiles and the hole. The scene background (sky, snowy mountains, pines, the igloo) is inline markup in the scene `<svg>`. Copy them into the game's `src/art/` as your starting point. Regroup the parts so they can be animated: flippers, eyes, the pompom, the water's ripples.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the changes listed under "Words and language".
- **The rules, solver, hints and map** come from a small sketch in the mock: `outcomes`, `ROUNDS`, `LAST`, `bestDir`, `isBest`, `hintInfo`, `renderMap` and `calcBox`. Treat that code as a sketch. Write the real logic module, with tests, as described below.

The mock was rendered and checked in Chrome at 1280×800, 1024×768, 768×1024, 390×844 and 844×390, in both languages. A script drove its playable screens with chance pinned. It picked squares (safe, risky and into the hole), walked straight, slid, bumped the bank, splashed and went back to the start, used both hint stages, and played a full win into the map. On the map it stepped rounds and tapped squares. It also used the arrow keys with Enter, and switched screens mid-spin. Positions and sizes are a reasonable starting point. The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. When your own screenshots show something that looks wrong, fix it.

## The rules

- The pond is a grid of squares; each is ice, rock, water or the fish. Two squares are next to each other when they share a side, never corner to corner. Squares in this brief are (column, row), counting from 0 at the top left, as in the mock.
- Each turn the child picks a square next to Bobo that isn't rock (water and the fish can be picked), then presses Go.
- **The ice decides.** With the level's chances, Bobo goes to the square he aimed at, or slides to the square beside him on one side or the other, at right angles to his aim. Chances are in tenths. Normal ice is 8 / 1 / 1 and thin ice is 6 / 2 / 2.
- A slide into a rock or the snowy bank is a **bump**: Bobo stays where he was. It still counts as a step.
- **Into the water** is a splash. Bobo starts again from the start square, and steps and moves so far still count.
- Reaching the fish wins the level.
- For the solver and the map, the fish are worth +1, the water −1, and every step costs 0.04, with no discount. Children see these values ×100: 100, −100 and 4.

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

The game lives in `games/grid-world/` and builds to `play/grid-world/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **Bobo (波波)** is a penguin chick:
  - a navy body with a white heart-shaped face and belly;
  - orange beak and feet, and rosy cheeks;
  - a red bobble hat with a cream band and pompom;
  - a yellow scarf with orange stripes.

  He is plucky and cheerful. Slides are fun for him ("Whee!"), and the water is a cold surprise, never a danger. Faces: idle (blinking), happy (sliding, winning), "oops" (round eyes, little "o" beak, in the water) and dizzy (spiral eyes, after a bump). He must read as a generic penguin chick and resemble no known cartoon penguin, so no goggles and no flying helmet.
- **The fish** wait in a red bucket with fish tails sticking out. It twinkles from the start, so the child always knows where Bobo is heading.
- The child has no character of their own: they are Bobo's guide.

### The pond

The scene is a snowy day: a pale sky, snowy mountains, pines heavy with snow, and Bobo's igloo on the bank beside the start square. The pond is a slab of ice inside a soft snowy bank, cut into square tiles with highlights and a few cracks, and its front edge shows how thick the ice is.

- **The rock** is a grey boulder with a snow cap. Nothing can stand on it.
- **Water.** On levels 1 and 3 the water is a hole in the ice: a ragged white edge, dark blue water, slow ripples and a floating chip of ice. On levels 2 and 4 the whole bottom edge of the pond is open water. Draw neighbouring water squares as one stretch of water with an icy edge, not as separate holes.
- **Thin ice** (levels 3 and 4) is bluer and more cracked, and the spinner panel's title changes from "Slippery ice" to "Thin ice".
- **Trail.** Footprints mark the current try and skid marks show slides. Both clear after a splash.
- **Sizes.** Ponds are 4×3 or 5×4. The pond keeps the same footprint in the scene while the tiles shrink, and Bobo, the rock and the bucket scale with the tiles.

### How it plays

- **Look, then go.** Tapping a square next to Bobo picks it, and four things happen:
  - the square gets a yellow ring;
  - the preview fan appears;
  - the message slot says what the move could lead to;
  - the spinner recolours for this move.

  Go sets off, and so does tapping the same square again (the mock doesn't do this yet). Tapping another square picks that one instead. This pause is the lesson, so a first tap must never move Bobo.
- **The preview fan**, as in the mock:
  - an orange arrow to the square aimed at, with its chance in a chip ("8/10");
  - a curved arrow for each sideways slide ("1/10"), in blue;
  - for a bump, a grey dotted swoop with a little bump star;
  - red, with a water-drop badge, if the slide ends in the water;
  - gold if it ends on the fish.

  Each square that could be reached is tinted in its colour, and water that could be reached gets a dashed red ring. The chips show the level's tenths: 8/10 and 1/10, or 6/10 and 2/10 on thin ice.
- **The verdict**, in the message slot, uses the same four cases as the mock:
  - safe (green ✓): "Up: 8 times in 10 Bobo gets there. If he slides, he stays safe.";
  - risky (amber "!"): "…But 1 time in 10 he slides into the water!";
  - aimed straight into the water (coral): "Right is the water! 8 times in 10, splash.";
  - the fish (gold): "8 times in 10 Bobo gets the fish!".
- **The spinner.** Go spins it, always forwards, at least two whole turns, about 1.2 seconds, and it stops with one slice under the pointer. **That slice is what happens.** Decide the outcome first from the level's chances, then stop on a random point inside a slice that belongs to it. The spinner never lies.
  - **Slices.** The "where you aim" slices sit together at the top. The slices for a slide to the left or up are at the bottom left, and those for a slide to the right or down at the bottom right. Arrow glyphs on the slices turn with the aim.
  - **Colours.** Slices are coloured by what would happen: orange where you aim, blue a slide, grey a bump, coral the water, gold the fish.
  - **Legend.** Beside the wheel, a legend says the same in words for this move ("1 in 10: bumps the rock", "1 in 10: into the water!").
  - **Result.** After the spin, the slice is outlined and a badge says what happened: "Made it!", "Slide!", "Bonk!", "Splash!" or "Fish!".
  - **Between moves.** When the child picks the next square, the wheel turns back upright. While nothing is picked, it shows the plain "8 in 10: where you aim / 1 in 10 each: slides sideways".
  - **Win.** Hide the spinner while the win card is up.
- **Moving.** On a straight move, Bobo waddles across. On a slide he belly-slides, then gets up after a moment (or as soon as the child picks a square). On a bump he nudges towards the rock or bank and stays put, dizzy, with stars circling. On a splash he slides or waddles in, and his head pops up out of the water.
- **Taps that can't do anything.** The rock gives a small shake, and a square that isn't next to Bobo gives a little wiggle; that is the only feedback.
- **Top bar.** The game's logo and name are on the left and the step counter (penguin footprints) in the middle. On the right are the 简体中文/English toggle, the sound button and the full-screen button, as in the other games. The mock leaves out the full-screen button.
- **Dock.** Restart on the left, Go in the middle (dim until a square is picked, orange and gently bouncing when one is), Hint on the right. On phones the buttons are icon-only, as in the mock.
- **There is no Undo button.** This is a deliberate departure from the other games: on slippery ice, what happens, happens. If a slide could be taken back, the risky way would cost nothing and the lesson would disappear. Restart starts the level again, with the steps back at 0.

### The splash

1. Bobo goes into the water with a splash, droplets fly, and his head and flippers pop up as he shivers. A dashed coral ring and a "!" badge mark the spot.
2. The card shows Bobo in the water, "Splash! Brr!", and one sentence:
   - if he slid in, "Bobo slid sideways into the water. Next to the water, that happens 1 time in 10." (using the level's chance);
   - if he aimed straight at it, "Bobo walked straight into the water! Next time, go around it.".
3. One button: **Back to the start**. Bobo climbs out onto the bank by his igloo, shakes himself off and waddles back onto the start square. The try's footprints clear. Steps keep counting, and the splash shows on the win card.

Never a "game over" screen. A splash is a setback, like sliding down a snake in a board game, and that small cost is what makes the long way worth weighing.

### Hints

Hints come from the solver, so they are right from wherever Bobo is. There are two stages, as in the other games:

- **First, a question.** It is usually "Which way keeps Bobo far from the water, even if he slides?". On a long-way square (below) it is "The short way goes right past the water. Is there a safer way round?".
- **Then the move.** The square of the best move gets a pulsing ring and a bouncing pointer, and the card gives the first reason that applies:
  - the move reaches the fish: "Try right: the fish are right there!";
  - it is the long way: "Try left: the long way round! The short way hugs the water, and one slide tips Bobo in.";
  - it risks the water but beats every other move: "Try up. 1 time in 10 he could slide into the water, but every other way is worse.";
  - otherwise: "Try up: that way stays far from the water.".
- **A long-way square** is one where the best move takes Bobo further from the fish in walking distance. Walking distance goes around rocks, never through water, and ignores slides. Use `distancesToGoal` from `shared/search.ts`: it fits this exactly. The mock uses straight-line grid distance, which goes wrong once rocks are in the way.

### Endings

- **Winning.** Bobo cheers by the bucket with a fish in his flipper, the bucket's fish flop, and confetti falls with little fish and snowflakes in it.
- **The win card**, as in the mock, contains:
  - three fish badges, which pop in like stars;
  - "Yum, fish!" and "Bobo made it across the ice!";
  - two chips: Steps, and ✓ Best moves *b* / *n*;
  - a note: "Every move was a best move!" or "2 moves weren't the best. The map shows why!", followed by "Splashes: 1." if there were any;
  - the buttons **Next level** (primary, when there is one), Play again and See the map.
- **Steps.** Every Go is one step, bumps and splashes included, counted over the whole attempt at the level, across splashes. Restart sets them back to 0.
- **A best move** is a move whose value, from where Bobo stood, is less than 0.01 worse than the best move's value (by the settled values). That is less than 1 point on the map, so two moves that look the same there both count. The mock uses 0.005; use 0.01. Luck never enters into it.
- **Fish badges:** three for no non-best moves, two for one or two, one for more. Winning unlocks the next level.
- **Play again** replays the same pond; chance makes every crossing different.
- **Progress** (best fish badges per level, and the furthest level reached) is saved in `localStorage` under `grid-world.progress`. The game opens at the furthest level reached.

### Captions

On level 1 the message slot teaches the game:

- "Help Bobo get the fish! Tap a square next to him." at the start;
- "Where next?" between moves;
- "Whee! The ice slid Bobo sideways. That happens 1 time in 10." after a slide;
- "Bonk! Bobo slid into the rock and stayed put." (or "the bank") after a bump.

Each later level opens with one line that names its new idea:

- level 2: "Open water along the edge! The short way runs right beside it.";
- level 3: "Thin ice today! Look at the spinner: 2 slides on each side now.";
- level 4: "Open water and thin ice. Choose carefully!".

From level 2 the slot otherwise shows only verdicts, hints, the slide and bump notes, and the cards.

### Levels

Levels are data. `S` is the start, `F` the fish, `R` rock, `W` water, `.` ice.

```
Level 1 · The pond      Level 2 · Open water    Level 3 · The crack     Level 4 (bonus)
4×3, normal ice         5×4, normal ice         5×4, thin ice           level 2's pond,
                                                                        thin ice
. . . F                 . . . . .               . . . . .
. R . W                 . R R R .               . R . R .
S . . .                 S . . . F               S . W . F
                        W W W W W               . . . . .
```

Level 1 is the textbook 4×3 world and the mock's pond. Each level has these settled values (×100) and best arrows, and settles at the round given:

```
Level 1, round 19        Level 2, round 18             Level 3, round 38             Level 4, round 63
81→  87→  92→  fish      69→  74→  79→  84→  89↓       53→  62→  69→  78→  84↓       56→  64→  71→  78→  84↓
76↑  rock 66↑  water     64↑  rock rock rock 95↓       47↑  rock 62↑  rock 93↓       49↑  rock rock rock 93↓
71↑  66←  61←  39←       56↑  34←  50→  73→  fish      39↑  36←  water 92→ fish      37↑  23←  29→  54→  fish
                         (water along the bottom)      39→  46→  56→  87→  92↑       (water along the bottom)
```

What each level is for:

1. **The pond** teaches the spinner, slides, bumps and the water. The trade-off is mild here, as it is in the textbook. From the start, the best plan splashes about 1.4% of the time and the short way along the bottom about 2.7%, but the bottom row's arrows already point back to the left. Long-way squares: (1,2) and (2,2).
2. **Open water** is the lesson, made big. The short way along the water's edge is about 4 steps, and about 38 Bobos in 100 splash. The long way over the rocks is about 10 steps, and about 1 in 70 splash. Two squares from the fish, the short way along the edge becomes the best one, so the child sees a weighing, not a rule. Long-way squares: (0,1), (0,2) and (1,2).
3. **The crack** brings in the second idea: the ice itself can be more chancy, and the spinner shows it (6 / 2 / 2). The short way along the bottom passes the crack, and about 33 in 100 splash. The long way over the top takes about 15 steps, and about 1.6 in 100 splash. Once Bobo is on the bottom row anyway, the best way is to keep going. Long-way squares: (0,2) and (1,2).
4. **The bonus** combines open water with thin ice. The short way splashes about 68 Bobos in 100, the long way about 8. Long-way squares as on level 2.

The "short way" in these numbers means always taking a step that shortens the walking distance to the fish (the one with the highest value when there is a choice). "The best plan" means always taking the best move. All the figures come from evaluating each plan exactly from the start.

**Every level must keep three properties:**

- every square has one clear best move, beating the next by at least 0.01, so the map's arrow and the best-move count always agree (the smallest margins are 0.019, 0.051, 0.030 and 0.052);
- no square's settled value is negative;
- the values settle at the rounds given.

If you add or change a level, the tests must check all three, and the plan comparison above.

### The map

The map comes after See the map, following a win. It is aimed at older children and the adult next to them. Keep the mock's design:

- **Squares.** Each square shows its value at the current round, coloured from cold blue (low) through cream to warm orange (high). It also shows the best arrow by that round's values, drawn next to the edge it points to. The fish show 100, the water −100 and the rock a rock, and the start square has a "Start" tag. At round 0 only the fish and the water are known and there are no arrows. Values in early rounds can be negative; show them in grey, as the mock does with −4.
- **Bobo's trip** runs a little off-centre so the numbers stay readable:
  - one numbered dot per move, orange for a best move and coral for one that wasn't;
  - slides drawn with blue dashes;
  - a bump drawn as a dot by the edge it hit;
  - a water drop on the water where he splashed;
  - tries before the last splash faded and offset into a track of their own.
- **The surprise.** Once the numbers have settled, arrows on long-way squares turn orange and bigger, with one callout bubble near them: "Here, the long way round is best!". The mock's "On this row…" fits level 1 only.
- **"How is 92 worked out?"** For the selected square, this panel shows its value at round *k* built from round *k − 1*:
  - the best move by round *k − 1*'s values;
  - its three outcomes as rows (chance, direction, that square's value at round *k − 1*, and "fish", "water" or "stays" where it applies);
  - "each step −4";
  - the result.

  Tapping a square selects it. The default is the square with the highest value among those whose best move aims at the fish: on level 1, the 92. At round 0 the panel says to press ▶.
- **Rounds** run from 0 to the level's settling round, and the map opens at the settled round, labelled "Round 19 · done". The controls are a back button, a forward button and Play. Play runs the whole thing in about 8 seconds (380 ms per round on level 1, faster on the long levels). The note under them says what a round is: "Each round, every square looks at where Bobo could slide next and works itself out again.".
- **The legend** sits in the dock, as in the mock: warmer = better, best way, Bobo's trip, not the best move. Its other button is Back.
- **Everything on the map comes from the logic module:** values per round, arrows, long-way squares, the sum and the trip. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is drawn in a 1200×590 space, scaled to fit and anchored to the bottom. Its scenery bleeds past the edges, so no window shape shows bars. The pond sits on the left. The side column (the message slot at the top, the spinner at the bottom) starts just past the pond's bank, which the mock works out from the scene's position on screen.
- **Phone portrait:** the message slot on top, the scene cropped to the pond in the middle, the spinner as a panel under it, then the dock.
- **Phone landscape:** the HUD floats over the sky, and the scene is cropped to the pond with some sky kept above it for the HUD. The side column keeps the right edge, and there the win card scrolls, which is acceptable.

Keep the side column painted above the scene, which bleeds past its box. Check the 5×4 ponds on a phone: every square must stay a comfortable tap target. Shrink the scenery around the pond before you shrink the squares.

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A`. New for this game:

- sky `#9FD3F0` → `#CFEAF8` → `#F3F9FF`, with snowy mountains in `#C9DDF0`; snow `#F6FAFF` → `#DCEAF6`; the bank in white with a `#D3E3F1` edge;
- the ice slab `#A8D9EF` → `#8CC8E6` with front face `#79B7D8`; tiles `#E9F8FE` → `#C4E7F6` with edge `#9FD0E8`; thin ice bluer and more cracked;
- water `#2F6E9E` → `#173F66`, ripples `#7FC3E6`;
- the rock `#9AA6B8` / `#6F7C91`, with a white snow cap;
- Bobo: body `#34446E` / `#1F2A48`, face `#FFFDF7`, beak and feet `#FF9F2E` / `#D9741C`, hat `#EC5A43` / `#B8402D` with cream `#FFF8E6`, scarf `#FFD24A` / `#D9A514` with `#FF8F3F` stripes;
- the bucket `#EC5A43` / `#B8402D`; fish `#8FD0EA` / `#3E8DBA` and `#F7B267` / `#C97A3D`;
- outcomes, used the same way in the fan, the spinner and the legend: where you aim `#FF8F3F`, a slide `#3E9BD6`, a bump `#8FA3BA`, the water `#EC5A43`, the fish `#F2B417`;
- verdicts: safe on `#DDF5E7`, risky on `#FFE7B3`, water on `#FFE0DA`, fish on `#FFF3C4`;
- the map's warmth: `#D6E9F7` → `#FFF1C8` → `#FFBE5C`.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Icy Pond · 滑滑冰湖**; the folder and slug stay `grid-world`, the puzzle's name in the textbooks. The penguin is **Bobo · 波波**. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

Changes from the mock's copy:

- **Say "the water" (水里) in every sentence about falling in**, so the same words fit a hole in the ice and level 2's open water. Examples: "1 time in 10 he slides into the water!" (有 1 次会滑进水里！) and "Bobo slid sideways into the water." (波波滑进了水里。). The mock says "the hole" (冰洞) in these places. Name the thing itself only in labels: "the hole in the ice" (冰洞), or "open water" (没结冰的湖水).
- **Every chance comes from the level**: "{a} times in 10", "{s} time in 10" / "{s} times in 10" (English needs both forms), and chips "{a}/10". Never hard-code 8 or 1.
- **Chances are always "times in 10"** (10 次里有 8 次), never a percentage or the word "probability". Use "best move" (最好的走法), "slide" (滑), "bump" (撞), "splash" (扑通).
- The map's callout becomes "Here, the long way round is best!" (这里绕远路反而最好！).
- Name squares in labels and announcements by row and position, counting from 1: "Row 2, square 3" (第 2 行第 3 格).

## Motion and sound

The mock has the idle loops, a plain glide for moving and a working spinner, so most of this is not in it.

- **Idle:** Bobo breathes and blinks, and his pompom bobs. Water ripples, the bucket twinkles, clouds drift and a little snow falls.
- **Picking:** the fan's arrows draw out from Bobo, and the chips pop in. The spinner recolours with a quick turn back upright.
- **The spin:** the wheel slows to a stop with a small overshoot and settle, then a beat before Bobo moves, so the child connects the slice with what happens.
- **Moving:** a waddle with a side-to-side tilt for straight moves. For a slide, a belly-slide with speed lines and a puff of snow, then he gets up. For a bump, the nudge, then the stars.
- **The splash:** a jump of water, droplets and rings, his head popping up, then shivers. Back to the start: he climbs out by the igloo, shakes off droplets and waddles back.
- **Win:** Bobo hops with his fish, the bucket's fish flop, confetti falls, and the fish badges pop in one after another.
- **The map:** in Play, the numbers change with a soft tick per round, and the arrows turn as they change.

Respect `prefers-reduced-motion`. Keep the state changes: the spinner still shows its slice (it just doesn't spin), and Bobo still changes square, instantly. Drop the decoration.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- a soft two-tap waddle per step;
- the spinner's ticks, slowing to a stop;
- a rising "whee" whistle for a slide;
- a bonk and a small boing for a bump;
- a splash with bubbles and a brr-chatter;
- a happy gulp and a fanfare with one chime per fish badge for a win;
- a soft plink per round when the map plays.

The mute button and its saved setting (`grid-world.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- the arrow keys pick the square in that direction (a rock or the bank gives the shake);
- Enter, Space or G goes, and Tab moves through the squares Bobo can aim at, then the buttons;
- Escape clears the pick and closes a card or the map;
- on the map, Tab moves through the squares, and Enter shows a square's sum.

Each square's label says where it is and what it is ("Row 3, square 2: ice, Bobo can go here"). Announce what happens in a polite live region: the verdict when a square is picked, then the result ("Slide! Bobo slid up.", "Bonk! Bobo stayed put.", "Splash!", "Fish!"). Don't rely on colour alone: verdicts have ✓ and "!" icons, the water outcome has a drop badge, bumps have a star, chips state the chance in numbers, and hint targets get a pointer as well as a ring.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/grid-world/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, scene, spinner, cards, map, sound.

Value iteration, the chancy outcomes and the plan evaluation are particular to this game; keep them in the game. Use `distancesToGoal` from `shared/search.ts` for walking distances, so the long-way test and the "short way" plan agree. Nothing new should go into `shared/` unless another game already needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type Square = readonly [col: number, row: number];
type Dir = 'up' | 'right' | 'down' | 'left';
type Ice = { aim: number; side: number };       // tenths: { aim: 8, side: 1 } or { aim: 6, side: 2 }; aim + 2 × side = 10
type Pond = {
  cols: number;
  rows: number;
  start: Square;
  fish: Square;
  rocks: readonly Square[];
  water: readonly Square[];
};
type Level = { id: number; pond: Pond; ice: Ice; water: 'hole' | 'open' };   // `water` says how to draw it
type Outcome = { dir: Dir; to: Square; tenths: number; aimed: boolean; kind: 'move' | 'bump' | 'water' | 'fish' };
type Move = { from: Square; aim: Dir; went: Dir; to: Square; kind: 'straight' | 'slide' | 'bump' | 'splash' | 'fish'; best: boolean };
```

It needs, at least:

- the squares next to a square, and the directions Bobo can aim from it;
- **the three outcomes of aiming** a way (where each lands, its chance, and whether it is a bump, the water or the fish);
- **choosing the outcome from a random number** in [0, 1): the first `aim / 10` is the square aimed at, the next `side / 10` the first side, the rest the second side. Return the spinner slice too. Take the number as an argument, so tests and your own browser checks can force outcomes; the game passes `Math.random()`;
- **value iteration:** the values after each round, from round 0 (only the fish and the water known) to the settling round. That is the first round from which every value ×100, rounded, stops changing; iterate until no value moves by more than 0.00001 to find it;
- the value of each move from a square, the best move, and **whether a move counts as best** (within 0.01 of the best, by the settled values);
- walking distances to the fish (through `distancesToGoal`), and the long-way squares;
- **evaluating a fixed plan exactly** from the start: the chance of reaching the fish, the chance of a splash and the average number of steps. The plans are the best plan (the best move everywhere) and the short way;
- applying a move (straight, slide, bump, splash or fish) and the step, best-move and splash counts;
- the hints for both stages, with the reason;
- the fish badges from a game's moves;
- **the map's data:** the values and arrows for any round, the long-way squares once settled, the sum for a square at a round (best move, its outcomes and their values a round earlier), the default square for the sum, and the trip's segments, with earlier tries marked.

Test the logic with Vitest. At minimum:

- **the textbook numbers:** level 1's settled values are 0.812, 0.868, 0.918 / 0.762, 0.660 / 0.705, 0.655, 0.611, 0.388, with the arrows shown above;
- **early rounds:** after round 1 the square left of the fish is 0.76 and the other ice squares −0.04. At round 3 it is 89 (×100), built from round 2's 83 (bump, stays) and 46 (slide down): 8/10 × 100 + 1/10 × 83 + 1/10 × 46 − 4;
- every level's settled values (×100), arrows and settling round (19, 18, 38, 63), exactly as in the tables above;
- **outcomes:** on level 1, aiming up from (2,1) gives 8/10 to (2,0), 1/10 into the rock (a bump: Bobo stays at (2,1)) and 1/10 into the water. The chances always add up to 10 tenths, and nothing ever lands on a rock or off the pond;
- **choosing outcomes:** the cut points are 0.8 and 0.9 on normal ice and 0.6 and 0.8 on thin ice. Over 100,000 draws from a seeded generator, each outcome comes up within one percentage point of its chance, and every spinner slice returned belongs to its outcome's group;
- **best moves:** on level 1, up is best from the start and right isn't, and left is best from (2,2) and up isn't (1.9 points worse). On every level, every square's best move beats the next by at least 0.01, and no settled value is negative;
- long-way squares: level 1 (1,2), (2,2); level 2 (0,1), (0,2), (1,2); level 3 (0,2), (1,2); level 4 (0,1), (0,2), (1,2);
- **the lesson holds** (plan evaluation from the start, with margins):
  - level 1: the best plan splashes about 1.4% and the short way about 2.7%;
  - level 2: under 2% against over 30%;
  - level 3: under 2% against over 30%;
  - level 4: under 10% against over 60%;
- following the second-stage hint everywhere is the best plan, and the hint never aims straight into the water;
- **counting:** every Go is a step, bumps and splashes included. A splash puts Bobo back on the start square and keeps the counts. Fish badges are 3, 2 and 1 for 0, 1–2 and 3 or more non-best moves. The mock's sample win (up, which slid right; right; up; up; right) is 5 steps with 3 best moves and 2 fish badges;
- **the map:** the default sum square on level 1 is (2,0), and its settled sum is 8/10 × 100 + 1/10 × 92 + 1/10 × 66 − 4 = 92. A trip with a splash marks the moves up to the splash as an earlier try.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Icy Pond · 滑滑冰湖` and the description as English then Chinese, so the hub picks them up. Settings are saved under `grid-world.<name>`, except the shared language. Games never import from each other.

## Out of scope

- Accounts, saving progress to a server, leaderboards, or a level-select screen.
- Ponds generated at random. That is a good later idea, using the three level checks above as the filter.
- **An "arrow plan" level**, where the child puts an arrow on every square and ten chicks follow it across. This is a good later idea: it is the policy itself, and exact plan evaluation could score it.
- Showing the numbers during play: they belong to the map.
- Changing the step cost or the chances on screen.
- Learning by trial (Q-learning): a later game.
- Undo (see "How it plays"), two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level to a win, at least one with only best moves and one with a non-best move, checking the fish badges and both forms of the card's note;
- every kind of move: straight, both slides, a bump against the bank and one against the rock, a splash after a slide and one after aiming straight at the water, then Back to the start;
- picking and re-picking squares, the second tap that goes, and the fan's colours for every outcome kind;
- that the spinner always stops on a slice matching what then happens, on normal and thin ice;
- both hint stages, including on a long-way square and on a square where the best move risks the water;
- the map after a win without a splash and after one with splashes, stepping and playing rounds on level 1 and on a long level, and tapping squares for their sums;
- restart, play again, a level unlocking, progress surviving a reload, the language toggle both ways, mute and full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on. Check the 5×4 ponds on a phone in particular.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/grid-world/README.md` in the same shape as the other games' (how to play, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date (its status line and the tree);
- run `npm run release`, so `play/grid-world/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, and anything you could not verify or chose to leave out.
