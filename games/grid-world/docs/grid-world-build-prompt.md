<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the grid world game (Icy Pond · 滑滑冰湖) from the approved UI mock

> **Status (2026-12-01): held for review. Do not build yet.** The first design (the child steers one penguin, step by step) had the same problem as the pandas mock: one crossing is mostly luck, so the lesson only showed on the map. This brief is the redesign: the child puts up **signposts** and **ten chicks** follow them at once, so a single run shows the average. It stays on hold, as [docs/next-game-options.md](../../../docs/next-game-options.md) says under "Held for review", until someone has played `ui-mock.html` and agreed that planning and running is fun. When that happens, remove this note.

## What we're making and why

Build the next game in this repo: the slippery grid world from introductory AI, told as a family of penguin chicks crossing a frozen pond. Bobo and his nine brothers and sisters are hungry, and a bucket of fish waits on the far side. In the way are rocks and water: a hole in the ice, or open water along the pond's edge. The ice is slippery. When a chick waddles one way, 8 times in 10 it gets there, but 1 time in 10 it slides off to one side and 1 time in 10 to the other.

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the crossing but what it teaches: **when moves are chancy, the safe way can beat the short way, and a good plan says what to do from every square, not just the ones on your route.** For the adult, this is a Markov decision process: the signposts are a policy, the run is that policy played out, and the map is value iteration. A child should come away having felt the trade-off, not having been told it.

The game has two parts.

1. **Learn the ice (level 1).** The child steers Bobo alone across the textbook 4×3 pond, one step at a time, with the ice spinner deciding each step. It is a short tutorial: how the ice behaves, what a slide and a bump look like, and what the water does. It has no mock of its own; it is described under "Level 1: learn the ice".
2. **Signposts (levels 2 to 4).** The child puts a signpost on the ice squares, then presses Go, and all ten chicks set off together, each following the signpost on its square, each with its own luck. Its mock is `ui-mock.html`.

Four things in the signpost levels carry the lesson:

- **Ten chicks at once.** One run shows what usually happens: "6 got the fish, 4 splashed" along the water's edge, or "10 got the fish" the long way round. The child sees the average in one go instead of hoping for a lucky crossing.
- **Dinner, with two costs you can see.** Every chick that reaches the bucket brings a fish home. Every splash costs one: a friendly seal pushes the wet chick back to the bank and takes a fish as thanks. Every 25 steps, all chicks counted together, the seagull on its post snatches a fish. Dinner is fish caught − the seal's − the seagull's. So the long way costs fish too, and on some squares the edge is worth the risk. It is a weighing, not a rule.
- **The plan is what is scored, not the luck.** Stars come from what these signposts bring home **on average**, worked out exactly: "With 100 chicks, your signposts: 9. The best signposts: 56." A lucky run never earns stars it didn't deserve, and an unlucky one never loses them.
- **Lost chicks and the map.** A chick that slides onto a square with no signpost stops the run and asks "Which way from here?". That is how a child finds out that a plan needs an answer for every square a chick can reach. After a run, the map shows how good every square is, the best signpost on each, and the child's own signposts in circles, coral where they aren't the best.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps an eight-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has four built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`) and Shy Dragons (`n-queens`). Treasure Cave (`wumpus-world`), Little Crane (`blocks-world`), Elephant Shop (`coin-change`) and Little Train Yard (`train-yard`) have briefs and mocks, and the pandas (`dining-philosophers`) have a mock; check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then look at Turtle Tower and Shy Dragons as the nearest examples of how a game is put together here.

`games/grid-world/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

### The mock

The mock follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and a side column holding the message slot and a panel. The mock nav at the top is not part of the game. Treat it as reference material and leave it as it is.

**`ui-mock.html`: the signpost levels**, drawn on level 2 (Open water). Keys 1 to 6 switch screens. The hash takes a screen and a language (`#signs-en`), plus `-h1` or `-h2` for a hint stage (`#signs-zh-h2`), `-go` to send the chicks at once (`#best-en-go`), or `-r3` for a round of the map (`#map-en-r3`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Signposts | An empty plan. The ten chicks wait on the start square by the igloo, the bucket twinkles, and the seagull watches from its post. The caption: "Bobo's family is hungry! Put signposts on the ice…". The ice panel explains "8 in 10 / 1 in 10 each". **Playable**: tap a square and an arrow, or drag a path; Go sends the chicks with real chance. |
| 2 | Look | The short way along the water's edge is signposted (four arrows pointing right). The square in the middle is picked: four arrow buttons sit around it, and the fan shows 8/10 right, 1/10 into the rock (a bump) and 1/10 into the water, with a red ring. The ice panel lists the same three outcomes. Playable. |
| 3 | Lost chick | A run on the short way, paused. One chick has slid up onto a square with no signpost. That square has a marching yellow ring and two arrow buttons (up and down), and the caption asks "Which way from here?". One wet chick shivers on the bank, and the tally shows the seal's −1. Pick an arrow and the run carries on. |
| 4 | Short way | The short way's result, a typical run: six chicks cheer by the bucket and four shiver on the bank. The card shows 1 star, "Dinner: 1 fish", the sum 6 − 4 − 1 = 1, and the bars "Your signposts 9 · Best signposts 56", with Change signposts and See the map. |
| 5 | Long way | The best signposts' result: all ten chicks by the bucket, confetti, 3 stars, "Dinner: 6 fish", 10 − 0 − 4 = 6, both bars at 56, "Your signposts are as good as signposts get!", and Next level. |
| 6 | Map | "How good is each square?" for the short way's signposts: values and best arrows, the long-way arrows in orange, the child's signposts in circles (coral on the three that aren't best), the "How is 34 worked out?" panel, the round controls (round 18, done) and the legend. |

**The first design's mock** (one penguin, steered step by step on the 4×3 pond) has been removed from the folder. It is in git history: `git show c3d47e4:games/grid-world/docs/ui-mock.html`. Use it only as an art and motion reference for level 1: the hole in the ice (`holeArt`), Bobo's belly-slide pose, the trail of footprints and skid marks, the spinner's spin, and the splash. Everything else about level 1 is in this brief.

The mock was rendered and checked in Chrome at 1280×800, 844×390 and 600×1000, in both languages, including a full live run and the second hint stage. Its run engine, scoring, hint and map code are a sketch. The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. When your own screenshots show something that looks wrong, fix it.

How the mock is put together:

- **The drawings** are functions that return SVG strings. `bobo(face, pose)` takes faces `''`, `'happy'`, `'oops'` and `'dizzy'` and poses `'stand'`, `'cheer'`, `'swim'` and `'head'` (the old mock adds `'slide'`). `chickArt(i, face, pose)` recolours the bobble hat for chick *i*. The rest are `fishShape`, `bucket`, `rock`, `jag` (a ragged edge; the old mock's `holeArt` uses it for the hole in the ice), `seal`, `gull`, `signpost`, `burst`, `starPath` and `glyph` (the chunky arrows). `buildPond` draws the snowy bank, the ice, the tiles and the water. The scene background (sky, snowy mountains, pines, the igloo) is inline markup in the scene `<svg>`. Copy them into the game's `src/art/` as your starting point, and regroup the parts so they can be animated: flippers, eyes, the pompom, the water's ripples, the seagull's wings.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the changes listed under "Words and language".
- **The rules, solver, run, hints and map** are a small sketch in the mock: `outcomes`, `ROUNDS`, `LAST`, `bestDir`, `evalPlan`, `tick`, `hintInfo`, `renderMap` and `calcBox`. Write the real logic module, with tests, as described below.

## The rules

- The pond is a grid of squares; each is ice, rock, water or the fish. Two squares are next to each other when they share a side, never corner to corner. Squares in this brief are (column, row), counting from 0 at the top left, as in the mock.
- **The ice decides.** A chick going one way reaches the square that way, or slides to the square beside it on one side or the other, at right angles. Chances are in tenths. Normal ice is 8 / 1 / 1 and thin ice is 6 / 2 / 2.
- A slide into a rock or the snowy bank is a **bump**: the chick stays where it was. It still counts as a step.
- Into the water is a **splash**; onto the fish is **home**.
- For the solver and the map, the fish are worth +1, the water −1, and every step costs 0.04, with no discount. Children see these values ×100: 100, −100 and 4.

**Level 1 (learn the ice):** each turn the child picks a square next to Bobo that isn't rock (water and the fish can be picked), then presses Go. A splash puts Bobo back on the start square. Reaching the fish wins.

**Signpost levels:**

- **A signpost** can go on any ice square, pointing up, right, down or left, but never into a rock or the bank (pointing into the water is allowed, and the fan shows what that means). At most one per square.
- **Go** needs a signpost on the start square. It sends all ten chicks from the start square together.
- **A tick** moves every chick still on the ice once, at the same time, each following the signpost on its own square with its own chance. Every move is a step, bumps included.
- **Home:** a chick that reaches the fish brings one fish home (+1). **Splash:** a chick that falls in costs a fish (−1); the seal pushes it out onto the bank, where it stays for the rest of the run, shivering. **The seagull** takes one fish for every 25 steps, counting all the chicks' steps together; at the end of the run, if its meter is at least half full, it takes one more. (Rounding to the nearest fish keeps a run's dinner, on average, equal to the exact score; rounding down would flatter every run by about half a fish.) **Dinner** = fish caught − the seal's fish − the seagull's fish, and it can be below zero.
- **A lost chick:** before a tick, if any chick on the ice stands on a square with no signpost, the run pauses on that square and asks for one. As soon as the child picks an arrow, the run carries on. Nothing is counted for the pause.
- **Tired:** a chick still on the ice after 40 steps of its own is carried home by its mother, with no fish (a quiet fade). This only happens when signposts send chicks round in circles, and it keeps every run finite.
- The run ends when no chick is left on the ice.
- **The average** of a set of signposts is the exact expected dinner per chick from the start square, under the same rules: the 40-step cap, and a chick on a square with no signpost waiting there with no fish (0). Children see it ×100, as "fish for dinner from 100 chicks".
- Per chick, home is +1, a splash −1 and each step −1/25 = −0.04: the same numbers as the solver's. So the average is exactly the start square's value under these signposts, and with the best signposts it is the map's number on the start square (apart from the cap, which changes it by less than 1 on every level).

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

  He is plucky and cheerful. Slides are fun for him ("Whee!"), and the water is a cold surprise, never a danger. Faces: idle (blinking), happy (cheering at the fish), "oops" (round eyes, little "o" beak, in the water and wet on the bank) and dizzy (spiral eyes, after a bump). He must read as a generic penguin chick and resemble no known cartoon penguin, so no goggles and no flying helmet.
- **His nine brothers and sisters** are drawn the same way, told apart by the colour of their bobble hats: blue, green, purple, yellow, pink, teal, orange, lime and slate (the mock's `HATS`). Bobo is always chick 0, in red. They have no names.
- **The seal (海豹)** is grey, round-faced and kind, with whiskers. It pops up where a chick splashes, holding the fish it takes as thanks, and sinks again. It is never scary or cross.
- **The seagull (海鸥)** stands on a wooden post on the bank above the fish, white with grey wings and a yellow beak. It is cheeky, not mean. When it takes a fish, it flaps up and comes back with the fish in its beak.
- **The fish** wait in a red bucket with fish tails sticking out. It twinkles from the start, so the child always knows where the chicks are heading.
- The child has no character of their own: they are the family's guide, putting up the signposts.

### The pond

The scene is a snowy day: a pale sky, snowy mountains, pines heavy with snow, and the family igloo on the bank beside the start square. The pond is a slab of ice inside a soft snowy bank, cut into square tiles with highlights and a few cracks.

- **Rocks** are grey boulders with a snow cap. Nothing can stand on them.
- **Water.** On levels 1 and 3 the water is a hole in the ice: a ragged white edge, dark blue water, slow ripples and a floating chip of ice. On levels 2 and 4 the whole bottom row is open water, drawn as one stretch with a ragged ice edge above it, not as separate holes.
- **Thin ice** (levels 3 and 4) is bluer and more cracked, and the ice panel's title changes from "Slippery ice" to "Thin ice".
- **The bank below the water** is where wet chicks stand and shiver until the run ends, in a row from the left.
- **Sizes.** Ponds are 4×3 or 5×4. The pond keeps the same footprint in the scene while the tiles shrink, and everything on it scales with the tiles. Up to ten chicks share a square (two rows of five), so on 5×4 ponds a chick is about a third of Bobo's size on level 1.

### Level 1: learn the ice

Build it with the signpost mock's look (HUD, scene, side column, dock), on the 4×3 pond: the rock at (1,1), the hole in the ice at (3,1), the fish at (3,0), and Bobo alone on the start square (0,2) by the igloo. The side column holds the message slot and the ice panel, whose wheel spins here.

- **Captions:** "Help Bobo get the fish! Tap a square next to him." at the start, "Where next?" between moves, "Whee! The ice slid Bobo sideways. That happens 1 time in 10." after a slide, and "Bonk! Bobo slid into the rock and stayed put." (or "the bank") after a bump.
- **Taps:** the squares Bobo can aim at (next to him, not a rock) get a dashed ring and a small arrow. The rock gives a small shake, and a square that isn't next to Bobo a little wiggle.
- **Look, then go.** Tapping a square next to Bobo picks it: a yellow ring, the preview fan, a verdict in the message slot ("Up: 8 times in 10 Bobo gets there. But 1 time in 10 he slides into the water!"), and the spinner recoloured for the move. Go, or a second tap on the same square, spins the spinner, and the slice it stops on is what happens. Decide the outcome first, then stop on a random point inside a slice that belongs to it: the spinner never lies. It spins forwards, at least two whole turns, in about 1.2 seconds. The slice is outlined and a badge says "Made it!", "Slide!", "Bonk!", "Splash!" or "Fish!". Bobo waddles on a straight move, belly-slides on a slide, and nudges towards the rock or bank with dizzy stars on a bump. Footprints and skid marks trail behind him and clear after a splash.
- **The verdicts belong to level 1 only.** They teach how to read the fan. The signpost levels show the fan and the outcomes, but never call a move safe or risky.
- **There is no best-move count and no fish-badge score.** The tutorial is not graded. Drop the win card's Best moves chip, its note and its badges, and drop See the map.
- **The splash:** Bobo's head pops up in the water, with a dashed coral ring and a "!". The card says "Splash! Brr!" and one sentence ("Bobo slid sideways into the water. Next to the water, that happens 1 time in 10." or "Bobo walked straight into the water! Next time, go around it."), with one button, **Back to the start**. He climbs out by the igloo and waddles back. Steps keep counting.
- **The win card:** Bobo cheers with his fish. It says "Yum, fish!" and "Bobo knows the ice now. But his brothers and sisters are hungry too!", shows the step count, and has one primary button, **Next level**, plus Play again. Level 2's first card introduces the signposts.
- **Hints** have two stages: a question ("Which way keeps Bobo far from the water, even if he slides?", or on a long-way square "The short way goes right past the water. Is there a safer way round?"), then the best move, with a pulsing ring and a pointer on its square and the reason ("Try left: the long way round! The short way hugs the water, and one slide tips Bobo in.").
- **The top bar's counter** shows steps (penguin footprints), and the dock has Restart, Go and Hint.
- **No Undo.** On slippery ice, what happens, happens.

### Signposts: how it plays

- **Putting up a signpost.** Tap an ice square to pick it. It gets a yellow ring, and up to four round arrow buttons appear at its edges, one for each way a signpost can point. Tap an arrow and the signpost goes up, pointing that way; tap the same arrow again to take it down. Tapping another square picks that one instead. Tapping a rock, the water or the fish gives a small shake and nothing else.
- **Dragging a path.** Press on a square and drag to the next one: the first square's signpost points at the second, and so on until the finger lifts or leaves the ice. Dragging from Bobo to the fish signposts a whole route in one stroke. The mock does this.
- **The signpost** is a small wooden post with a round sign and an orange arrow, at the top left of its square, with a faint orange chevron across the square so a route reads at a glance. Signposts are drawn above the chicks, and fade to half strength during a run.
- **The fan.** When the picked square has a signpost, the fan shows where a chick on it could end up, exactly as on level 1: an orange "8/10" arrow, a "1/10" arrow to each side, a grey dotted swoop and bump star for a bump, red with a water-drop badge for the water, gold for the fish. The chips show the level's chances.
- **The ice panel** (in the side column while planning) shows the 10-slice wheel and lists the picked signpost's three outcomes in words ("1 in 10: bumps the rock, stays put", "1 in 10: into the water!"). With nothing picked, it shows the plain "8 in 10 / 1 in 10 each" and "Pick a signpost to see where a chick could slide.". The wheel doesn't spin in the signpost levels; each chick's luck is shown by where it goes.
- **Go** sends the chicks. It is dim until the start square has a signpost; tapped then, it picks the start square and says "Bobo's square needs a signpost first.".
- **Running.** Each tick, every chick on the ice moves at once, about 0.6 seconds per tick (0.26 with Faster). Chicks waddle to the square they were aiming for, belly-slide when the ice slides them, and wobble with dizzy stars on a bump. A splash: rings in the water, the chick's head pops up, the seal pops up beside it with its fish, and on the next tick the chick is on the bank. A chick reaching the bucket cheers there with a fish. The message slot says "Off they go! Watch the ice.".
- **During a run** the Go button becomes **Faster** / **Slower**. Clear and Hint are dimmed, and taps on the ice do nothing except on a lost chick's square.
- **The lost chick.** The run pauses: the chick's square gets a marching yellow ring and its arrow buttons, and the slot says "Oh! A chick slid onto a square with no signpost. Which way from here?" (in yellow, with a "?" icon). The child picks an arrow, the signpost goes up, and the run carries on after a short beat. That signpost stays for later runs.
- **The tally** replaces the ice panel during a run:
  - "Dinner tonight", then three rows, each with its picture, a one-line explanation and its number: Fish caught (+), For the seal (−), For the seagull (−);
  - under the seagull row, a meter of 25 pips filling one pip per step;
  - the running total, Dinner, in coral when below zero;
  - when the seagull takes a fish, its row flashes.
- **After the run**, the tally steps aside and the result card takes the slot (see "Endings"). Go becomes **Go again**, which sends ten fresh chicks with the same signposts.
- **Change signposts** (on the card) goes back to planning with every signpost kept and the chicks back on the start square.
- **Dock.** Clear on the left (takes every signpost down, with no confirmation; Go is dim again), Go in the middle, Hint on the right. On phones the side buttons are icon-only.
- **Top bar.** The game's logo and name on the left, then the level's name (hidden on narrow screens). In the middle, a chick's head with the number of chicks on the ice (10 while planning) or, after a run, the number home. On the right, the 简体中文/English toggle, the sound button and River Crossing's full-screen button (the mock leaves it out; add it, hidden where the browser can't do it).

### Hints

Hints come from the solver, so they are right for whatever signposts are up. The Hint button cycles: first ask, second ask, then hidden. Hints work only while planning.

- **First ask (a question):** "Look at the squares next to the water. If a chick slides from there, where does it end up?"
- **Second ask (a square):** it picks a square, rings it with a pulsing yellow ring, makes the suggested arrow button pulse, and says why. In this order:
  1. **The start square has no signpost:** "Chicks can slide onto this square. Give it a signpost!" (the same words as the next case).
  2. **A square chicks can reach has no signpost:** the one chicks reach most often, with the same words.
  3. **The costliest signpost:** for each signposted square chicks can reach, how much the average would gain by switching it to the best signpost, weighted by how often chicks visit it (expected visits from the start, under the current signposts). The biggest gain wins, if it is worth at least 0.2 fish per 100 chicks. If the best signpost there goes the long way (see the map), the card says "Try pointing this one up: the long way round keeps the chicks away from the water."; otherwise "Try pointing this one left.".
  4. **Nothing to improve:** "These signposts are as good as they get. Send the chicks!"
- Following the second ask again and again must reach the best signposts' average on every level.

### Endings

- **The result card**, after every run:
  - stars as three fish badges (they pop in, as on the other games' cards);
  - "Dinner: 6 fish" ("Dinner: 1 fish" for one, and "No dinner tonight!" for zero or less);
  - one line, "6 chicks got fish, and 4 splashed.";
  - the sum in pictures: fish 6 − seal 4 − seagull 1 = 1;
  - **the bars:** "Your signposts" (orange) and "Best signposts" (green), each with its average for 100 chicks as a number, and the caption "Fish for dinner from 100 chicks, on average". A negative average shows an empty bar and a coral number;
  - a note: "Your signposts are as good as signposts get!" at 3 stars, otherwise "Can you change the signposts to bring home more?";
  - **the luck line:** when this run's dinner × 10 differs from the average by more than 15, add "The ice was kind this time, but the stars go by the average." (or "unkind");
  - the buttons: **Change signposts**, **See the map**, and **Next level** (from 2 stars). The primary button is Change signposts below 2 stars and Next level from 2.
- **Stars** come from the average, never from the run: 3 within 2 of the best (per 100 chicks), 2 within 15, otherwise 1. 2 stars unlock the next level.
- **Confetti** falls at 3 stars. At fewer, the chicks by the bucket still cheer.
- **Progress** (best stars per level, the furthest level reached, and each level's last signposts) is saved in `localStorage` under `grid-world.progress`. The game opens at the furthest level reached, with that level's last signposts up.

### Captions

- **Level 2 opens** with a card from Bobo, before the plan caption: "My brothers and sisters are coming too! Put up signposts, and they'll all follow them." Then: "Bobo's family is hungry! Put signposts on the ice to show the chicks the way to the fish. Drag a path from Bobo, or tap a square."
- While planning: "Which way from here? Tap an arrow." on a picked square without a signpost, and otherwise "Tap another square for its signpost, or press Go when you're ready!".
- The first time the seal and the seagull appear (level 2's first run), the tally's explanation lines are enough; don't add cards.
- **Levels 3 and 4** open with one line naming their new idea: "Thin ice today! Look at the wheel: 2 slides on each side now." and "Open water and thin ice. Choose carefully!".

### Levels

Levels are data. `S` is the start, `F` the fish, `R` rock, `W` water, `.` ice.

```
Level 1 · The pond      Level 2 · Open water    Level 3 · The crack     Level 4 (bonus)
4×3, normal ice         5×4, normal ice         5×4, thin ice           level 2's pond,
learn the ice           signposts               signposts               thin ice, signposts
. . . F                 . . . . .               . . . . .
. R . W                 . R R R .               . R . R .
S . . .                 S . . . F               S . W . F
                        W W W W W               . . . . .
```

Each level has these settled values (×100) and best arrows, and settles at the round given:

```
Level 1, round 19        Level 2, round 18             Level 3, round 38             Level 4, round 63
81→  87→  92→  fish      69→  74→  79→  84→  89↓       53→  62→  69→  78→  84↓       56→  64→  71→  78→  84↓
76↑  rock 66↑  water     64↑  rock rock rock 95↓       47↑  rock 62↑  rock 93↓       49↑  rock rock rock 93↓
71↑  66←  61←  39←       56↑  34←  50→  73→  fish      39↑  36←  water 92→ fish      37↑  23←  29→  54→  fish
                         (water along the bottom)      39→  46→  56→  87→  92↑       (water along the bottom)
```

The signpost levels compare two plans. **The best signposts** are the best arrow on every ice square. **The short way** is the signposts a child is likely to try first: on levels 2 and 4, right along the bottom ice row, and down from (0,1), so that a chick that slides up is sent straight back. On level 3, down from the start, right along the bottom row, up from (4,3) to the fish, down from (1,2) and right from (3,2). All figures are exact, from the start, with the 40-step cap; "per 10" is one run's average.

| Level | Plan | Average per 100 chicks | Reach the fish | Splash | Steps per chick | Per 10 chicks: fish / seal / seagull / dinner | Stars |
|---|---|---|---|---|---|---|---|
| 2 | best | 56 | 98.6% | 1.4% | 10.3 | 9.9 / 0.1 / 4.1 / 5.6 | 3 |
| 2 | short way | 9 | 62.4% | 37.6% | 3.9 | 6.2 / 3.8 / 1.6 / 0.9 | 1 |
| 3 | best | 39 | 99.9% | 0.0% | 15.3 | 10.0 / 0.0 / 6.1 / 3.9 | 3 |
| 3 | short way | −3 | 65.4% | 34.6% | 8.4 | 6.5 / 3.5 / 3.4 / −0.3 | 1 |
| 4 | best | 37 | 98.9% | 0.0% | 15.5 | 9.9 / 0.0 / 6.2 / 3.7 | 3 |
| 4 | short way | −52 | 31.6% | 68.4% | 3.8 | 3.2 / 6.8 / 1.5 / −5.2 | 1 |

On level 4 the best plan's missing 1.1% are chicks carried home tired after 40 steps on the long, slippery way round.

What each level is for:

1. **The pond** teaches the ice: the spinner, slides, bumps and the water. It is the textbook 4×3 world.
2. **Open water** is the lesson, made big. Along the water's edge about 4 chicks in 10 splash, and dinner is about 1 fish. Over the rocks nearly every chick gets home, the seagull takes about 4, and dinner is about 6. Two squares from the fish the best signposts do run along the edge, because there the short walk is worth the risk: a weighing, not a rule. Long-way squares: (0,1), (0,2) and (1,2).
3. **The crack** brings in thin ice (6 / 2 / 2), and a hole in the middle of the pond instead of an edge. Long-way squares: (0,2) and (1,2).
4. **The bonus** combines open water with thin ice: the short way loses more fish than it catches. Long-way squares as on level 2.

**Every level must keep these properties** (tests check them):

- every square has one clear best move, beating the next by at least 0.01, so the map's arrows and the stars agree (the smallest margins are 0.019, 0.051, 0.030 and 0.052);
- no square's settled value is negative;
- the values settle at the rounds given;
- on the signpost levels, the short way earns 1 star and the best signposts 3, as in the table.

### The map

The map comes after See the map, from a result card. It is aimed at older children and the adult next to them. Keep the mock's design:

- **The title and line:** "How good is each square?" and "Each number is the fish for dinner that 100 chicks starting there would bring home, on average, with the best signposts. The arrows are the best signposts; the circles are yours." The value of a square reads directly as dinner per 100 chicks.
- **Squares.** Each square shows its value at the current round, coloured from cold blue (low) through cream to warm orange (high), with the best arrow by that round's values drawn by the edge it points to. Water squares show −100, the fish 100, rocks a rock, and the start square a "Start" tag in its bottom-right corner. At round 0 only the fish and the water are known and there are no arrows. Early values can be negative; show them in grey.
- **Long-way squares.** Once the numbers have settled, the arrows on squares where the best signpost goes the long way turn orange and bigger.
- **The child's signposts**, in a circle at each square's bottom left: orange when the signpost is a best one (within 0.01), coral when it isn't. A grey "?" marks a square chicks can reach that has no signpost. Squares chicks can't reach under the child's signposts show no circle.
- **"How is 34 worked out?"** For the selected square, this panel shows its value at round *k* built from round *k − 1*: the best signpost by round *k − 1*'s values, its three outcomes as rows (chance, direction, that square's value a round earlier, and "fish", "water" or "stays" where it applies), "each step −4", and the result. The default square is the long-way square with the lowest settled value: (1,2) on levels 2 to 4 (34 on level 2), where the best signpost points back towards the start. At round 0 the panel says to press ▶. On the water it says "The water: −100. No fish, and one for the seal."
- **Rounds** run from 0 to the level's settling round, and the map opens at the settled round, labelled "Round 18 · done". The controls are back, forward and Play. Play runs the whole thing in about 8 seconds. The note says what a round is ("Each round, every square looks at where a chick could slide next and works itself out again."), and at the end "Done! From the start, the best signposts go the long way round." (or the level's own sentence).
- **The legend** sits in the dock: warmer = better, best signpost, your signpost, not the best. Its other button is Back, to the result card.
- **Everything on the map comes from the logic module:** values per round, arrows, long-way squares, the sum, which squares chicks can reach, and which signposts are best. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is drawn in a 1200×590 space, scaled to fit and anchored to the bottom. Its scenery bleeds past the edges, so no window shape shows bars. The pond sits on the left. The side column (the message slot at the top, the ice panel or the tally at the bottom) starts just past the pond's bank, which the mock works out from the scene's position on screen.
- **Phone portrait:** the message slot on top, the scene cropped to the pond and the bank below the water in the middle, the panel under it, then the dock.
- **Phone landscape:** the HUD floats over the sky, the scene is cropped to the pond, and the side column keeps the right edge, where the result card may scroll.

Keep the side column painted above the scene. Check the 5×4 ponds on a phone: every square, and every arrow button around a picked square, must stay a comfortable tap target. Shrink the scenery around the pond before you shrink the squares. If the arrow buttons crowd a small square, put them just outside it.

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A`. New for this game:

- sky `#9FD3F0` → `#CFEAF8` → `#F3F9FF`, with snowy mountains in `#C9DDF0`; snow `#F6FAFF` → `#DCEAF6`; the bank in white with a `#D3E3F1` edge;
- the ice slab `#A8D9EF` → `#8CC8E6` with front face `#79B7D8`; tiles `#E9F8FE` → `#C4E7F6` with edge `#9FD0E8`; thin ice bluer and more cracked;
- water `#2F6E9E` → `#173F66`, ripples `#7FC3E6`;
- rocks `#9AA6B8` / `#6F7C91`, with a white snow cap;
- the chicks: body `#34446E` / `#1F2A48`, face `#FFFDF7`, beak and feet `#FF9F2E` / `#D9741C`, scarf `#FFD24A` / `#D9A514` with `#FF8F3F` stripes; Bobo's hat `#EC5A43` / `#B8402D`, the others' hats as in the mock's `HATS`;
- the seal `#8C96A8` / `#5D677A` with a `#C9D0DB` muzzle; the seagull white with `#B9C3D1` wings and a `#FFB020` beak; signposts `#B07A4F` / `#7E5434` with a paper sign;
- the bucket `#EC5A43` / `#B8402D`; fish `#8FD0EA` / `#3E8DBA` and `#F7B267` / `#C97A3D`;
- outcomes, used the same way in the fan, the wheel and the legend: where you aim `#FF8F3F`, a slide `#3E9BD6`, a bump `#8FA3BA`, the water `#EC5A43`, the fish `#F2B417`;
- level 1's verdicts: safe on `#DDF5E7`, risky on `#FFE7B3`, water on `#FFE0DA`, fish on `#FFF3C4`;
- the map's warmth: `#D6E9F7` → `#FFF1C8` → `#FFBE5C`.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Icy Pond · 滑滑冰湖**; the folder and slug stay `grid-world`, the puzzle's name in the textbooks. The penguin is **Bobo · 波波**. A signpost is 路标. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

- **Say "the water" (水里) in every sentence about falling in**, so the same words fit a hole in the ice and open water. Name the thing itself only in labels: "the hole in the ice" (冰洞), or "open water" (没结冰的湖水).
- **Every chance comes from the level**: "{a} times in 10", "{s} time in 10" / "{s} times in 10" (English needs both forms), chips "{a}/10", and the wheel. Never hard-code 8 or 1.
- **Chances are always "times in 10"** (10 次里有 8 次), never a percentage or the word "probability". Averages are always "from 100 chicks" (100 只小企鹅), never a percentage.
- Name squares in labels and announcements by row and position, counting from 1: "Row 2, square 3" (第 2 行第 3 格).

## Motion and sound

The new mock has the idle loops, a plain glide for each tick, the seal popping up and the seagull's flap, so the rest is up to you.

- **Idle:** the chicks breathe and blink, at slightly different times so the crowd feels alive, and their pompoms bob. Water ripples, the bucket twinkles, clouds drift and a little snow falls.
- **Planning:** a signpost pops up with a small wobble when placed and ducks down when removed. While dragging, each new signpost pops as the finger reaches the next square. The fan's arrows draw out, and the chips pop in.
- **Running:** a waddle with a side-to-side tilt for a straight move, a belly-slide with speed lines for a slide, the nudge and stars for a bump. Give each chick a tiny random delay within a tick so they don't move like a marching band. Splash: water jumps, rings spread, the head pops up, the seal rises with its fish and sinks. Home: a hop and a cheer at the bucket. The seagull: a flap up and back with a fish.
- **Win at 3 stars:** confetti with little fish in it, and the badges pop in one after another.
- **The map:** in Play, the numbers change with a soft tick per round, and the arrows turn as they change.

Respect `prefers-reduced-motion`. Keep the state changes (chicks still change square each tick, just instantly, and the run still runs), and drop the decoration.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- a soft tap when a signpost goes up, and a lower one when it comes down;
- a soft two-tap waddle per tick (one sound for the whole crowd, not ten);
- a rising "whee" whistle for a slide and a bonk for a bump, at most one of each per tick;
- a splash with bubbles and a brr-chatter, and the seal's friendly bark;
- a gulp for each chick home;
- the seagull's cheeky "kee-ow";
- a fanfare with one chime per star on the result card;
- on level 1, the spinner's ticks slowing to a stop;
- a soft plink per round when the map plays.

The mute button and its saved setting (`grid-world.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything; dragging a path is a shortcut, never required. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the ice squares, then the arrow buttons of the picked square, then the buttons;
- Enter or Space on a square picks it, and on an arrow button sets or removes that signpost;
- with a square picked, the arrow keys point its signpost that way, and Backspace or Delete takes it down;
- Enter with nothing focused, or G, presses Go;
- Escape clears the pick, closes a hint or a card, and leaves the map;
- on level 1, the arrow keys pick the square next to Bobo in that direction (a rock or the bank gives the shake), and Enter, Space or G goes;
- on the map, Tab moves through the squares, and Enter shows a square's sum.

Each square's label says where it is, what it is and its signpost ("Row 3, square 2: ice, signpost points right"). Announce in a polite live region: a signpost going up or down, the run starting, a lost chick, and the result ("Dinner: 1 fish. 6 chicks got fish, and 4 splashed. Your signposts: 9 from 100 chicks. Best: 56."). Don't announce every chick's every move. Don't rely on colour alone: the water outcome has a drop badge, bumps have a star, chips state the chance in numbers, the child's map circles carry the arrow itself, and hint targets get a pulse as well as a colour.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/grid-world/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, scene, planning, the run, cards, map, sound.

Value iteration, the chancy outcomes and the signpost evaluation are particular to this game; keep them in the game. Use `distancesToGoal` from `shared/search.ts` for walking distances (the long-way test). Nothing new should go into `shared/` unless another game already needs it.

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
type Level = { id: number; kind: 'steer' | 'signposts'; pond: Pond; ice: Ice; water: 'hole' | 'open' };
type Outcome = { dir: Dir; to: Square; tenths: number; aimed: boolean; kind: 'move' | 'bump' | 'water' | 'fish' };
type Signs = ReadonlyMap<string, Dir>;          // keyed "col,row"
type Chick = { id: number; at: Square; state: 'ice' | 'splash' | 'wet' | 'home' | 'tired'; steps: number };
type Run = { chicks: readonly Chick[]; steps: number; fish: number; seal: number; gull: number; lost: Square | null; over: boolean };
```

It needs, at least:

- the squares next to a square, and the ways a signpost (or Bobo) can point from it;
- **the three outcomes** of going a way (where each lands, its chance, and whether it is a bump, the water or the fish);
- **choosing an outcome from a random number** in [0, 1): the first `aim / 10` is the square aimed at, the next `side / 10` the first side, the rest the second side. Return the spinner slice too, for level 1. Take the number as an argument, so tests and your own browser checks can force outcomes;
- **value iteration:** the values after each round, from round 0 (only the fish and the water known) to the settling round (the first round from which every value ×100, rounded, stops changing; iterate until no value moves by more than 0.00001 to find it);
- the value of each way from a square, the best way, and **whether a signpost counts as best** (within 0.01 of the best, by the settled values);
- walking distances to the fish (through `distancesToGoal`), and the long-way squares;
- **evaluating signposts exactly** from the start, with the 40-step cap and waiting chicks on unsigned squares: the average dinner per chick, the chance of reaching the fish, of a splash and of tiring, the average steps, the expected visits to each square, and the reachable squares without a signpost (most visited first);
- the stars from an average, and the best signposts' average for each level;
- **one tick of a run**, given a random number per chick: lost-chick detection before anyone moves, the moves, the counts, the seagull's share, the cap, and the end;
- the hints for both stages (level 1's from the best move, the signpost levels' as described under "Hints");
- the result card's numbers, including the luck line;
- **the map's data:** the values and arrows for any round, the long-way squares once settled, the sum for a square at a round, the default square, and the child's signposts marked best, not best, or missing-but-reachable.

Test the logic with Vitest. At minimum:

- **the textbook numbers:** level 1's settled values are 0.812, 0.868, 0.918 / 0.762, 0.660 / 0.705, 0.655, 0.611, 0.388, with the arrows above;
- **early rounds:** after round 1 the square left of the fish on level 1 is 0.76 and the other ice squares −0.04. At round 3 it is 89 (×100), built from round 2's 83 (bump, stays) and 46 (slide down): 8/10 × 100 + 1/10 × 83 + 1/10 × 46 − 4;
- every level's settled values (×100), arrows and settling round (19, 18, 38, 63), exactly as above;
- **outcomes:** on level 1, aiming up from (2,1) gives 8/10 to (2,0), 1/10 into the rock (a bump: stays at (2,1)) and 1/10 into the water. The chances always add up to 10 tenths, and nothing ever lands on a rock or off the pond;
- **choosing outcomes:** the cut points are 0.8 and 0.9 on normal ice and 0.6 and 0.8 on thin ice. Over 100,000 draws from a seeded generator, each outcome comes up within one percentage point of its chance;
- **best moves:** every square's best way beats the next by at least 0.01 on every level, and no settled value is negative;
- long-way squares: level 1 (1,2), (2,2); level 2 (0,1), (0,2), (1,2); level 3 (0,2), (1,2); level 4 (0,1), (0,2), (1,2);
- **the plan table:** every row of the table under "Levels" (average ×100 rounded, the chances to one decimal place, and the steps), and the stars;
- **evaluation matches simulation:** for the best and short-way signposts on each signpost level, over 20,000 seeded runs of ten chicks, the exact score (fish − seal − steps/25) averages within 1 (×100) of the exact average, and the dinner shown (with the seagull's rounding) within 2;
- **the average equals the value:** with the best signposts, the exact average differs from the start square's settled value by less than 0.01 on every level (only the cap separates them);
- **lost chicks:** with only the short way's row-2 signposts on level 2, a chick that slides up to (0,1) pauses the run there, and no chick moves in that tick; after a signpost is added, the run carries on;
- **the cap:** two signposts pointing at each other (with the slides blocked) tire every chick after 40 steps, and the run ends;
- **hints:** from no signposts at all, following the second-stage hint repeatedly reaches the best signposts' average on every level, and never points a signpost straight into the water; with the best signposts up, the second stage says there is nothing to improve;
- **the map:** on level 2 the default sum square is (1,2), and its settled sum is 8/10 × 56 + 1/10 × 34 (bump, stays) + 1/10 × −100 − 4 = 34. The short way's circles mark (0,1), (0,2) and (1,2) as not best, and (2,2) and (3,2) as best.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Icy Pond · 滑滑冰湖` and the description as English then Chinese, so the hub picks them up. Settings are saved under `grid-world.<name>`, except the shared language. Games never import from each other.

## Out of scope

- Accounts, saving progress to a server, leaderboards, or a level-select screen.
- Ponds generated at random. That is a good later idea, using the level checks above as the filter.
- **A "100 chicks" fast-forward**, showing a hundred dots running at once. A good later addition; the result card's bars already give the number.
- **Snow walls or other pond-changing tools.** They were tried on paper: walls on level 2 only lift the best average from 56 to about 59, and several placements tie, so they don't make a clear puzzle.
- Showing the numbers during planning: they belong to the map.
- Changing the step cost, the seagull's 25, or the chances on screen.
- Learning by trial (Q-learning): a later game.
- Undo (on level 1, what happens, happens; on the signpost levels, Change signposts covers it), two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- level 1 to a win, with a slide, a bump against the bank and the rock, and a splash;
- every signpost level, at least once with the short way and once with the best signposts, checking the stars, the bars, the sum and the luck line;
- signposts by tapping and by dragging, removing one by tapping its arrow again, Clear, and pointing into the water;
- a lost chick on each signpost level, and the run carrying on;
- Faster and Slower during a run, and Go again and Change signposts after one;
- both hint stages, including on a square that is missing a signpost and on a long-way square, following the hints to 3 stars;
- the map after the short way and after the best signposts, stepping and playing rounds, and tapping squares for their sums;
- a level unlocking at 2 stars, progress and signposts surviving a reload, the language toggle both ways, mute and full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on. Check the 5×4 ponds on a phone in particular: the arrow buttons around a picked square, and ten chicks on one square.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/grid-world/README.md` in the same shape as the other games' (how to play, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date (its status line and the tree);
- run `npm run release`, so `play/grid-world/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, and anything you could not verify or chose to leave out.
