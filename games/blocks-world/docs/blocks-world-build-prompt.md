<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the blocks world game (Little Crane · 小吊车) from the approved UI mock

## What we're making and why

Build the next game in this repo: the blocks world from introductory AI, told as a toy crane on a building site. Coloured blocks stand on the ground. A picture board shows the tower to build. The child works the crane: tap a block to lift it, then tap where it goes. The crane can only lift a block with nothing on top of it. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #12, "Block stacking with a crane".)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the stacking but what it teaches: **finishing one part of the goal first can get in the way of another part, so sometimes you have to take apart something that looks done.** This is the Sussman anomaly, the classic puzzle about planning with goals that interfere. A child should come away having felt it, not having been told it.

Three things in the game carry the lesson:

- **The ✓ marks on the picture.** Beside each block in the picture is a circle. It fills with a green ✓ while that block sits on the same thing as in the picture: the same block, or the ground. The ticks feel like progress, and that is the trap. On the Sussman level, putting red on green gets 2 of 3 ticks, yet it is *further* from done (3 moves) than having everything on the ground (1 tick, 2 moves). Counting finished goals is a greedy rule, and here it misleads.
- **"So close?"** When the block just placed earns its ✓ but sits on a block that is still wrong, the beaver points it out: "The red block is on the green block, just like the picture. But the green block still has to move, and the red block is in the way!" The card doesn't say what to do. Working out that red has to come off again is the child's discovery.
- **The map.** After a win, every arrangement of the blocks is drawn as a flower: everything on the ground in the middle, two blocks stacked in the inner ring, towers of three outside. The child's moves are a path across it. A detour into "red on green" and back shows as a loop, and each picture carries its ✓ count, so the map shows that more ✓ doesn't always mean closer.

Later levels add a fourth: **plan first.** The child lines up every move in a strip (planning in their head, with the blocks shown as imagined), then presses Go and the crane does them all. That is what a planner does, and it is what lifts this game above a second River Crossing.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has four built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`) and Shy Dragons (`n-queens`). Treasure Cave (`wumpus-world`) and Icy Pond (`grid-world`) have briefs and mocks, and the pandas (`dining-philosophers`) have a mock; check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. **Turtle Tower is this game's closest relative**, so read its README and source first. It has the same tap-to-lift, tap-to-drop control, the same shared breadth-first search behind hints and the map, stars for the fewest moves, and a later-level helper mechanic (Frog's trick) that its mock showed as one static screen, as this mock shows Plan first. Don't import from it; copy what you need.

`games/blocks-world/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and one message slot for captions and cards. The mock nav at the top is not part of the game. Keys 1 to 7 switch screens, and the hash takes a screen and language (`#almost-en`), plus `-h1` or `-h2` for a hint stage (`#start-zh-h2`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 4, the Sussman puzzle: blue on red, green on its own, the third spot empty. The board shows the picture (blue, green, red from the bottom) with an empty circle beside each block. The crane waits by its mast, the beaver holds the remote, and the first caption is up. **Playable**, with the real rules. |
| 2 | Lifting | Blue has gone to the ground (move 1, and its ✓ is on the board). The crane holds green, and dashed outlines show where it would land on the other two spots. "Now tap where it goes." Playable. |
| 3 | Oops | The child tapped red, which is under blue. The grabber stopped on top of blue, the stack wobbles inside a dashed coral ring with a "!", the beaver looks worried, and the card says "It's stuck!". Playable once the card is dismissed. |
| 4 | So close? | Red has gone onto green (move 2). The board shows 2 ✓ of 3, the beaver thinks with dots rising, and the lavender card says red is in green's way. Playable. |
| 5 | Plan first | Level 5, 4 blocks, a plan level. The scene is imagined: faded blocks with dashed outlines inside a lavender frame, the crane parked. The plan strip in the dock shows Now, two planned steps, the next "?" slot and Go. Static. |
| 6 | Win | The finished tower beside the board's ✓✓✓, confetti, the beaver cheering. The card sits to the right with 2 stars, 5 moves, "It can be done in 3. Try again?", and Play again, See the map and Next level. |
| 7 | Map | The 13-arrangement flower for 3 blocks, the 5-move path with its loop out to "red on green" and back, a ✓ count on each picture, a note on the loop, and the legend in the dock. |

The mock is generated by the script at the bottom of the file:

- **The drawings** are functions that return SVG strings:
  - `block(id, h)` draws a block with its origin at the bottom centre, and `sym` draws its shape;
  - `beaver(mood)` and `beaverHead(mood)` take the moods `'idle'`, `'happy'`, `'worried'` and `'think'`;
  - `clawArt(h)` draws the grabber around the top of a block of height `h`;
  - `tileArt` draws the small arrangement pictures (the map and the plan strip), and `miniStack` the card pictures;
  - `buildCrane` draws the mast, jib, counter-jib, apex and cab, and `renderBoard` the picture board and its ticks;
  - then `confetti`.

  The background (sky, hills, fence, sand, cones) is inline markup in the scene `<svg>`. Copy all of it into `src/art/` as your starting point, and regroup the parts so they can be animated: the beaver's eyes, arms and tail, the grabber's fingers, the trolley's wheels.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the changes under "Words and language".
- **The rules, solver, hints and map** come from a small sketch in the mock: `canon`, `nexts`, `solve`, `supports`, `ticks`, `almostCheck`, `hintInfo`, `planSteps` and `renderMap`. Treat that code as a sketch. Write the real logic module, with tests, as described below.

The mock was rendered and checked in Chrome at 1280×800, 1024×768, 768×1024, 390×844 and 844×390, in both languages. A script drove its playable screens through:

- the oops and its OK;
- the "So close?" detour and a full 5-move win, then the map;
- following the second-stage hint to a 3-move win, in both languages;
- Undo, Escape with a block held, keyboard-only play (Tab and Enter), and reduced motion.

Positions and sizes are a reasonable starting point. The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. When your own screenshots show something that looks wrong, fix it.

## The rules

- The ground has one **spot** per block. Each spot holds a stack of blocks, possibly empty.
- On your turn the crane moves one block: **a block with nothing on top of it**, onto another spot. It lands on top of that spot's stack, or on the ground if the spot is empty.
- **The picture only cares what sits on what**, not which spot a stack stands on. You win when every block sits on the same thing as in the picture.
- Moving a block that is alone on the ground to another empty spot changes nothing in the picture's terms. It is allowed (children tidy up), but it isn't a move: it isn't counted and isn't a step on the map.
- An arrangement is the set of stacks, ignoring spots. There are 3 arrangements of 2 blocks, 13 of 3 and 73 of 4, joined by 2, 15 and 120 moves. Every move can be undone, so every arrangement can reach every other.
- On the Sussman level (blue on red, green alone, to blue, green and red from the bottom) the fewest moves is 3: blue to the ground, green onto blue, red onto green. Doing either half of the picture first costs more: red onto green first leaves a 3-move finish from move 2, and green onto blue first (on top of red) leaves 4.

## Decisions already made

These are settled; build to them rather than revisiting them.

### Technology

Everything in River Crossing's brief under "Technology" applies unchanged:

- 2D, web, static, no backend;
- Vite + TypeScript, vanilla;
- SVG rendering animated with CSS and the Web Animations API;
- all art hand-drawn SVG, starting from the mock's;
- no network requests at runtime;
- the system rounded-font stack.

The game lives in `games/blocks-world/` and builds to `play/blocks-world/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **The blocks** are chunky toy blocks drawn from the front: a rounded square with a light bevel along the top and a cream shape in the middle. **Each block is named by its colour and also has its own shape**, so the game reads without colour vision: red with a star, green with a triangle, blue with a circle, purple with a heart. There are no faces: the blocks are toys, and the beaver does the feeling. There are no yellow blocks, because yellow is the crane.
- **The crane** is a yellow tower crane: a lattice mast on a concrete base at the right, the cab and turntable at its top, a jib reaching left over the spots, and a counter-jib with a concrete weight. A trolley runs along the underside of the jib, and two cables drop to the grabber: a hook block, a bar and two fingers that close on the sides of a block's top.
- **The beaver (小河狸)** stands on the sand by the mast in an orange hard hat, holding the crane's remote on a strap. It is the child's companion, not a teacher. Its moods are:
  - idle: blinking, holding the remote;
  - happy: arms up and jumping, on a win;
  - worried: paws on its cheeks, sweat drops, on the oops;
  - think: eyes up, a paw on its chin, dots rising, on "So close?" and on plan levels.

  Like Frog in Turtle Tower, it has no name beyond "the beaver".
- The child has no character of their own. Their hand on the remote is the tap.

### How it plays

- **Lifting.** Tap a block. If nothing is on it, the trolley glides over, the cable lowers, the fingers close, and the block lifts to carry height, swaying slightly. Dashed outlines appear on every other spot, where the block would land. The outlines never hint at which spot is right: finding out is the point.
- **Putting down.** Tap a spot (anywhere in its column, so the target is big). The crane carries the block across at carry height, lowers it onto the stack and lets go, then the grabber rises. Tapping the block's own spot puts it back, which costs nothing.
- **Carry height** clears the tallest stack the block could pass over. The mock's sizes do this: blocks 94 units for up to 3 blocks and 70 for 4, carried with their top at y = 200, with the ground at y = 500.
- **Taps that can't do anything.** An empty spot tapped with nothing held gives its dashed outline a small wiggle, and that is the only feedback. Taps while the crane is moving are ignored.
- **The board** shows the picture and its ✓ circles at all times. A circle fills with a pop when its block earns the ✓ and empties to a dashed circle when it loses it. The ticks follow the arrangement after every move, and on plan levels the imagined arrangement.
- **Top bar.** The game's logo and name on the left. The move counter in the middle, with a crane-hook icon. The 简体中文/English toggle, the sound button and River Crossing's full-screen button on the right. The mock leaves out the full-screen button; add it as in River Crossing, hidden where the browser can't do it.
- **Dock.** Undo and Restart on the left, Hint on the right. The centre holds the plan strip on plan levels and is empty otherwise. On phones the buttons are icon-only, as in the mock.
- **The counter is the length of the path so far.** Undo takes back the last move, and the counter goes down with it. With a block held, Undo puts it back. Restart starts the level again.
- **Captions.** On level 1 the message slot teaches the control: "Tap a block, then tap where it goes. Build the tower in the picture!", then "Now tap where it goes." while a block is held. From level 2 the slot stays empty unless there is a hint or a card. (The mock shows the captions on level 4 only to show them.)

### The wrong move

There is one illegal move, lifting a covered block, and it is where the crane's rule is learned. Make it gentle and a little funny:

1. The crane goes over and lowers the grabber onto the top of the stack, where it can't reach the block. The tapped block shivers, the blocks on it wobble, and a dashed coral ring with a "!" badge marks the stack, so the warning doesn't rely on colour. The beaver looks worried.
2. The card: the two blocks pictured, the tapped one with a "!", then "It's stuck!" and one sentence, "The blue block is sitting on the red block. The crane can only lift a block with nothing on top." It names the block directly on top. Its one button is **OK**, which raises the grabber. Tapping any block also dismisses it and acts on the tap. Nothing is counted.

Never a "game over" screen, and never a full restart forced on them. A long route isn't wrong either: it just costs stars, and the map shows it.

### So close?

This is the lesson's moment, so get it right.

- **When it shows.** After a move, if the block just moved now has its ✓ but some block *anywhere below it* in its stack does not. Call the moved block *x*, the block directly under it *y*, and the highest unticked block below it *w* (often *w* is *y*). It is a general check, not a special case for the Sussman level, and it fires on planned steps too.
- **The card** is lavender, not coral, because nothing went wrong. It shows the beaver's thinking head, "So close?", and "The red block is on the green block, just like the picture. But the green block still has to move, and the red block is in the way!". Its picture is the stack from *w* up to *x*, with a ✓ on *x*, a dashed "?" ring on *w*, an arrow, and the block *w* belongs on (or nothing, when *w* belongs on the ground).
- It has **no button**: it is an observation. It stays until the next tap, and a hint replaces it while the hint shows.
- It never says what to do. The second-stage hint will, if asked.

On level 2 the child can meet it by building from the top. On level 4 it is the anomaly. It doesn't fire after blue goes to the ground at the start of level 4, because nothing under blue is wrong.

### Plan levels

Levels 5 and 6 are plan levels. This is the new idea for older children, and the mock shows it on one static screen, so most of it is specified here.

- **Imagining.** On a plan level the scene starts in "imagine" mode. The blocks are drawn faded with white dashed outlines inside a lavender frame, the crane is parked by its mast, and the beaver thinks. On level 5 the plan card ("Plan it, then go!") shows until the first step is planned.
- **Planning a step.** Tap a block, then a spot, exactly as in play. The crane doesn't move: the imagined block glides there, and a new tile joins the plan strip. The tile is a small picture of the spots after that step, with the moved block outlined. The board's ticks follow the imagined arrangement, the oops works the same way (planning catches a covered block), and "So close?" fires on a step that earns it.
- **The strip.** It shows Now (the real start), then the steps numbered from 1, then a dashed "?" slot, then **Go**. When it no longer fits, the earliest steps collapse into a "+3" chip, so the latest steps and Go stay in view. A plan is at most 12 steps; past that, the strip gives a small shake. Undo takes back the last planned step, and Restart clears the plan. The counter shows the plan's length.
- **Go** is enabled once there is a step, and it pulses once the imagined arrangement matches the picture. Pressing it ends imagine mode: the blocks snap back to the real start, then the crane carries out the plan step by step, a little faster than in play. Each tile lights up in turn and the counter counts up.
- **If the plan builds the picture**, it is a win, scored on the plan's length.
- **If it doesn't**, the beaver shows the card "Not the picture yet!", with "Your plan built this. Change the plan and try again." and one button, **Back to planning**. The blocks return to the start, imagined, with the plan kept, so the child can undo steps from the end and add new ones. A failed run costs nothing.
- **Hints** work from the imagined arrangement (below).

### Hints

Hints come from the solver, so they are right from wherever the child is. The Hint button cycles through two stages and then off, and stays on its stage across moves, as in Turtle Tower.

- **First ask:** a yellow card with a question: "Think: which block is at the bottom of the picture? Is anything sitting on it?". Its picture is the picture's stack with the bottom block in a dashed yellow ring and a "?". It points at building from the bottom up and at the crane's rule, without naming a move.
- **Second ask:** the next move of a shortest plan. A bouncing pointer marks the block to lift, and its ring pulses yellow. The card says:
  - "Lift the blue block off the red block and put it on the ground." when the move clears a block onto the ground;
  - otherwise "Put the green block on the blue block.".

  With a block held:
  - if it is the right block, the target spot's landing outline pulses with the pointer above it, and the card says "Put it on the blue block." or "Put it on the ground.";
  - if not, it says "Put the red block back and try another block." and rings its own spot.

  "The ground" means the first empty spot that isn't the block's own.

On plan levels both stages work from the imagined arrangement, so the second ask is the next step to plan.

### Endings

- **Winning:** the ✓ circles pop one after another, the beaver jumps with its arms up, and confetti falls.
- **The card** sits to the right of the blocks, over the crane, so the finished tower stays in view beside the picture (see "Layouts"). It shows:
  - the stars;
  - "It matches!" and "Your tower looks just like the picture!";
  - the move count;
  - "That's the fewest possible!" or "It can be done in 3. Try again?";
  - on a plan level whose first run matched, "Your plan worked first time!".
- **Stars:** three for the fewest moves, two for up to twice the fewest, one for more. Winning unlocks the next level. Buttons: **Next level** (primary, when there is one), Play again, See the map.
- **Progress** (stars per level and the furthest level reached) is saved in `localStorage` under `blocks-world.progress`. The game opens at the furthest level reached.

### Levels

Levels are data. Stacks are listed bottom to top.

| Level | Blocks | Start | Picture | Fewest | Map | New here |
|---|---|---|---|---|---|---|
| 1 · Swap | red, blue | blue on red | red on blue | 2 | 3 | the control, and the oops (red is under blue) |
| 2 · Build | red, green, blue | all on the ground | blue, green, red | 2 | 13 | build from the bottom; red on green first is "So close?" |
| 3 · Upside down | red, green, blue | tower: blue, green, red | red, green, blue | 3 | 13 | taking a tower apart to build it again |
| 4 · The tricky tower | red, green, blue | blue on red; green alone | blue, green, red | 3 | 13 | the Sussman anomaly: each half of the picture is in the other's way |
| 5 · Plan it | red, green, blue, purple | blue on red; purple on green | green, blue, red, purple | 4 | 73 | plan first, then Go |
| 6 · Big plan (bonus) | red, green, blue, purple | tower: blue, purple, green; red alone | blue, green, red, purple | 5 | 73 | a plan that has the trap in it |

What each level is for, and the numbers your tests should hold:

1. **Swap.** One shortest plan: blue to the ground, red onto blue. Tapping red first is the natural first move, so the oops comes early.
2. **Build.** One shortest plan: green onto blue, red onto green. Red onto green first gives 2 ✓ but leaves 3 moves, and fires "So close?".
3. **Upside down.** One shortest plan: red to the ground, green onto red, blue onto green.
4. **The tricky tower.** One shortest plan, as in "The rules". Its two traps, from the 0 ✓ start: red onto green after blue is down (2 ✓, 3 moves left), and green straight onto blue (1 ✓, 4 moves left). Both fire "So close?".
5. **Plan it.** One shortest plan: purple to the ground, blue onto green, red onto blue, purple onto red. Purple has to go aside and come back on top, which is easier to see when planning.
6. **Big plan.** Two shortest plans of 5 (green to the ground or onto red, then purple to the ground, green onto blue, red onto green, purple onto red). Red onto green at the start gains a ✓ and fires "So close?", because green is still on purple, and it leaves 6 moves.

Levels 2 and 4 share a picture, so the child meets the "red on green" trap twice: openly on level 2, inside the anomaly on level 4. Level 3's picture is the other way up, so the map's flower turns with it.

There is one spot per block. Spots are centred on x = 600 in the scene: 170 apart for up to 3 blocks (the mock's 430, 600, 770) and 130 apart for 4 (400, 530, 660, 790).

### The puzzle map

The map comes after See the map, following a win. It is aimed at older children and the adult next to them.

- **The flower (2 and 3 blocks).** Each arrangement is a small picture of its stacks, standing in a fixed colour order.
  - Everything on the ground is in the centre, with the pill "All on the ground".
  - Arrangements with two blocks stacked form the inner ring, and towers of three the outer ring. Each tower stands directly outside the pair it grows from.
  - The pair rule: with the picture's tower written top *T*, middle *M*, bottom *Bo*, the pairs (top on bottom) go clockwise from the right: *M* on *Bo* at 0°, *M* on *T* at 60°, *Bo* on *M* at 120°, *Bo* on *T* at 180°, *T* on *M* at 240°, *T* on *Bo* at 300°. Pairs sharing a top block sit side by side, and the finish lands at the far right. On level 4 this puts the start at 180° (far left) and "red on green" at 240°, exactly as in the mock.
  - With 2 blocks, the picture's pair is at 0° and the other at 180°. The mock's ellipses are a good start (inner 210 × 175, outer 400 × 268).
- **The rings (4 blocks).** 73 arrangements in rings by how many blocks are off the ground: 1, 12, 36 and 24. Each is a dot, except the start, the finish and every arrangement on the child's path, which are small pictures. Order each ring so that dots sit near their neighbours in the ring inside (spread evenly in the order of the mean angle of those neighbours works), then rotate so the finish is at the right. Keep the whole thing deterministic, with no two pictures overlapping.
- **✓ counts.** Every picture carries a green pill with its ✓ count when it has any (dots don't).
- **The child's path** is a thick orange line with numbered steps.
  - A leg walked there and back is drawn as a loop, two curves with a number on each. If the far end of a loop was a "So close?" arrangement, an orange note beside it reads "Red went on first, then had to come off again", built from the blocks involved. Other legs walked twice are drawn twice, offset.
  - On plan levels the path is the winning plan.
- **A line under the title** says how to read the map: "Each little picture is one way the blocks can stand; each line is one crane move. In the middle, everything is on the ground." Levels can add their own line as data. Levels 2 and 4 add "'Red on green' already has 2 ✓, but it is 3 moves from the picture."; level 6 adds "'Red on green' looks right, but green is still on purple: 6 moves from the picture."
- **Start and Finish** get dark label pills, and the finish gets a star.
- **The legend** sits in the dock, as in the mock: one way to stand, your path (with its count), on then off again, other moves, blocks in the right place. Its other button is Back.
- **Everything on the map comes from the logic module:** arrangements, edges, positions, ✓ counts, the path, loops and notes. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is drawn in a 1200×590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges so no window shape shows bars.
  - The board stands at the left, the spots in the middle, and the crane's mast with the beaver at the right.
  - The message slot floats top centre, above the jib.
  - **The win card moves to the right**, starting just past the last spot's right edge, which the mock works out from the scene's position on screen. A card top centre would hide the tower the child just built.
- **Phone portrait:** a band for the card on top, then the scene. There is no room beside the spots, so **the board is mounted on top of the jib** on two short brackets. The scene is cropped to the board, spots and mast (the mock's viewBox `330 -196 736 786`), which makes the blocks about half as big again as an uncropped scene.
- **Phone landscape:** the HUD floats over the sky and the card moves to a side column, as in the sample. The scene is cropped to the board, spots and mast (`30 30 1020 560`).
- **The plan strip** shares the dock row with the buttons when it fits (about 880 px). Below that it gets its own row above them.

Check the 4-block levels on a phone: every block and spot must stay a comfortable tap target. Crop scenery before shrinking blocks.

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A`, sky `#A6DCF2`. New for this game:

- the blocks (body, outline, bevel), each with a cream `#FFF8E6` shape:

  | Block | Body | Outline | Bevel | Shape |
  |---|---|---|---|---|
  | red | `#E5533F` | `#B23B2A` | `#F7A493` | star |
  | green | `#3DAE5C` | `#287F42` | `#A2E0B3` | triangle |
  | blue | `#3F7FE0` | `#2A5BB0` | `#A8C8F6` | circle |
  | purple | `#9A6AD8` | `#6E46AE` | `#D6C2F4` | heart |

- the crane `#FFC531` / `#D99A12`; steel `#6E7394` / `#4A4D66`; the hook block, turntable and wheels `#5D6280`; cables `#3E4160`; concrete `#B6B9CC` / `#8E92AA`; the cab glass `#BFE8F3`; a red light `#EC5A43` on the apex;
- sand `#F3DCA8` → `#E4BC74`; the soft fence `#F3E2BC` / `#E8D2A2`; spots as white dashed outlines on the sand;
- the board: wood `#C98B4E` / `#9A6A3F`, paper `#FFFDF5`, tape `#FFE7A3`, its ground strip `#EBCB8B`; a ✓ is white on `#3DB37A` with a white rim, and "not yet" is a white circle with a dashed `#CFC6AE` rim (not coral: it isn't an error);
- the beaver: fur `#B07445` / `#7E4F2C`, muzzle and belly `#F2D3A8`, tail `#6B4730` with `#563823` cross-hatching, hard hat `#FF9F2E` / `#D9741A`, the remote `#FFD24A` / `#C98F0F` with coral and blue buttons;
- thinking and planning, lavender: `#7C67D0` (dark `#5B47AE`), panel `#F1ECFF`, edge `#D6CCF5`; the imagine frame is a dotted `#7C67D0` line over `#F4F0FF` at 55%.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock, and Go is the primary orange. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Little Crane · 小吊车**; the folder and slug stay `blocks-world`, the puzzle's name in the textbooks. The beaver is **the beaver · 小河狸**. Blocks are named by colour: the red block 红积木, the green block 绿积木, the blue block 蓝积木, the purple block 紫积木. A spot is 空地 ("Spot 2" / 第 2 块空地), and the ground is 地上.

Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

The mock's strings are your starting copy. New copy, in the same voice:

- the miss card: "Not the picture yet!" / "和图还不一样！"; "Your plan built this. Change the plan and try again." / "这是你的计划搭出来的。|改一改计划，再试一次。"; the button **Back to planning** / **回去改计划**;
- "Your plan worked first time!" / "计划一次就成功了！";
- the map's loop note: "{x} went on first, then had to come off again" / "{x}先放上去，|后来又得拿下来";
- level 6's map line, as above. In Chinese: "“红在绿上”看着对了，|可是绿积木还压在紫积木上：|离图里的塔还有 6 步。".

Never use the words "goal", "condition" or "plan step" on screen; it's "the picture", "✓" and "move". "Plan" (计划) is fine: it's the button's own idea.

## Motion and sound

The mock has the crane's lift and drop as plain transitions (about 0.3 s per phase) and the idle loops, so most of this is not in it.

- **Idle:** the beaver breathes and blinks; the apex light blinks slowly; clouds drift; a held block sways a little on its cables.
- **Lifting:** the trolley glides, the cable pays out, the fingers close with a small clack, and the block lifts with a little stretch. **Putting down:** the glide across, the lowering, a soft squash on landing, the fingers opening, the grabber rising. A whole move takes about 2 seconds in play, and about 1.2 seconds on a plan run.
- **Ticks:** a ✓ pops in with a small bounce when earned, and fades back to the dashed circle when lost.
- **Reactions:** the oops shiver and wobble with the marching ring; the beaver's worry; the "So close?" thinking dots; the empty-spot wiggle; the strip's shake at 12 steps.
- **Plan levels:** blocks glide straight to their imagined places with no crane. On Go, the frame fades and the blocks snap back to the start, then each tile lights as its move plays.
- **Win:** the ✓ circles pop one after another, the beaver jumps, confetti falls, the stars pop in.

Respect `prefers-reduced-motion`. Keep the state changes (blocks still move and the crane still ends where it should, instantly, and plan runs still play step by step), and drop the decoration: the sway, the bounces, the marching rings.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- **each block has its own note** (red lowest, then green, blue, purple), played softly when it lifts and again, a little brighter, when it lands, so a plan run plays as a tune;
- a soft rising chime when a ✓ is earned, and a small falling blip when one is lost;
- a quiet motor hum while the trolley moves, and the clack of the fingers;
- a dull clunk for the oops, then River Crossing's sung "uh-oh";
- a curious two-note "hmm?" for "So close?";
- a whistle for Go;
- a fanfare with one chime per star for a win.

The mute button and its saved setting (`blocks-world.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the blocks when nothing is held and through the spots when a block is held, then the buttons. Enter or Space lifts a block or puts one down. A covered block can be focused and tried, which gives the oops.
- The keys 1 to 4 pick a spot: they lift its top block, or put the held block down there.
- G is Go on plan levels. Escape puts a held block back, and closes a card or the map.

Each block's label says what it is on: "Blue block, on the red block", "Green block, on the ground". Each spot's label lists its stack from the bottom: "Spot 1: red block, blue block", or "Spot 3: empty". Announce changes in a polite live region: "Blue block onto the ground. 1 move. Blue is in place." or "Red block onto the green block. 2 moves. So close: green still has to move.". Don't rely on colour alone: every block has a shape, ✓ circles are filled or dashed, the oops has a ring and a "!", and hint targets get a pointer as well as a ring.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/blocks-world/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, scene, crane, cards, plan strip, map, sound.

**Shared code.** Use `shared/search.ts` for every shortest-route question, as Turtle Tower's `solver.ts` does: build a `Problem` over arrangements and cache `distancesToGoal` per level (every move can be undone, so one search from the picture covers every arrangement). Keep the blocks-world rules, ticks, "So close?", plans and the map in this game. Nothing new should go into `shared/` unless another game already needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type Block = 'R' | 'G' | 'B' | 'P';
type Stack = readonly Block[];                 // bottom → top
type Spots = readonly Stack[];                 // one stack per spot, in spot order; empty stacks allowed
type Arrangement = readonly Stack[];           // non-empty stacks, spots ignored
type Level = {
  id: number;
  blocks: readonly Block[];
  start: Spots;
  picture: Arrangement;
  plan: boolean;                               // a plan level
  fewest: number;                              // checked by a test
  mapNote?: { zh: string; en: string };
};
type Move = { block: Block; from: number; to: number };          // spots, as the child makes them
type Step = { block: Block; onto: Block | 'ground' };            // what the search and the map think in
```

It needs, at least:

- the arrangement of some spots, and its key (stacks sorted, spots ignored);
- **trying a move:** accepted, refused because the block is covered (with the block directly on top), or a free tidy-up (a lone block to another empty spot: no change, not counted);
- turning a search `Step` into a `Move` on the current spots ("the ground" is the first empty spot that isn't the block's own);
- the ✓ of each block against the picture; whether the picture is matched; **the "So close?" check** for a moved block (*x*, *y* and *w* as above);
- through the shared search: how many moves are left from any arrangement, and a shortest plan;
- the hints for both stages, with and without a block held, from real or imagined spots;
- **plans:** adding and removing steps (refusing covered blocks), the imagined spots after the plan, the tiles, and running a plan (its moves and whether it matches);
- stars from moves and fewest; progress, with saving;
- **the map:** arrangements, edges, positions (the flower for 2 and 3 blocks, the rings for 4), ✓ counts, and from a game's history the path, its loops and their notes.

Test the logic with Vitest. At minimum:

- **counting:** 3, 13 and 73 arrangements for 2, 3 and 4 blocks, joined by 2, 15 and 120 moves. The 4-block rings hold 1, 12, 36 and 24;
- **every level's fewest moves and number of shortest plans**, as in "Levels", and that every arrangement can reach the picture;
- **the anomaly's numbers on level 4:**

  | Arrangement | ✓ | Moves left |
  |---|---|---|
  | the start | 0 | 3 |
  | all on the ground | 1 | 2 |
  | red on green, blue alone | 2 | 3 |
  | green on blue on red | 1 | 4 |
  | green on blue, red alone | 2 | 1 |

  Across all 13 arrangements, more ✓ does not always mean fewer moves left;
- **the rules:** lifting red at the level 4 start is refused, naming blue; putting a block back on its own spot isn't a move; a lone block moved to another empty spot isn't counted and doesn't change the key; the picture matches on any spots;
- **"So close?"** fires after red onto green from all-on-the-ground (*x* red, *y* and *w* green); after green onto blue at the level 4 start (*w* blue); and after red onto green at the level 6 start. It doesn't fire after blue goes to the ground at the level 4 start;
- **hints:** from every arrangement on every level, the second ask's move leaves one move fewer to go. With the right block held, the hint names its target. With a wrong block held, it says to put it back. "The ground" is never the held block's own spot;
- **plans:** level 5's only shortest plan is purple to the ground, blue onto green, red onto blue, purple onto red. Planning refuses a covered block. Running a plan gives the same spots as making its moves, and a plan that doesn't match reports a miss;
- **the map:** on level 4 the flower puts green on blue at 0° with the finish outside it, the start at 180° and red on green at 240°. Every tower stands outside its pair. The mock's sample route (blue to the ground, red onto green, red to the ground, green onto blue, red onto green) is 5 moves, and its path has one loop, between all-on-the-ground and red on green, with the note naming red. The 4-block layout is deterministic, puts the finish at the right, and keeps pictures from overlapping;
- **stars and progress:** 3 stars at the fewest, 2 up to twice the fewest, 1 beyond; progress survives a save and load, and a win unlocks the next level.

### Changes from the mock

- The mock counts a lone block moved to another empty spot as a move. Don't: see "The rules".
- The mock's map draws one fixed route, with an angle table written for these colours. Work out the route from the game's history, and the angles from the pair rule.
- The mock's map line and loop note are written for level 4. Take them from the level and the path.
- Plan first is static in the mock. Running a plan, the miss card, the strip's overflow and the 12-step limit are not in it.
- The mock leaves out the full-screen button.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Little Crane · 小吊车` and the description as English then Chinese, so the hub picks them up. Settings are saved under `blocks-world.<name>`, except the shared language. Games never import from each other.

**Don't commit.** Leave all changes uncommitted. When you are done, suggest how to split the work into commits (for example: the logic and its tests; the game; the README and repo docs; the release build) with a message for each, and leave committing to the user.

## Out of scope

- Accounts, saving progress to a server, leaderboards, or a level-select screen.
- More than 4 blocks (5 blocks have 501 arrangements: too many to draw for a child).
- Pictures that care which spot a stack stands on, or pictures that leave some blocks free (partial goals). Both are good later ideas.
- A robot planner that solves the level by itself while the child watches. The hint and the map already show the solver's work.
- Editing a plan in the middle (tapping a tile to change it), which is a good later idea.
- Faces on the blocks, two players, 3D (the options doc calls it optional, and it would only be decoration here), and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level to a win, at least one in the fewest moves and one in more, checking the stars and both endings of the card;
- the oops on a 2-stack and on a 3-stack, OK, and dismissing it by tapping another block; putting a block back on its own spot; a lone-block tidy-up that isn't counted;
- "So close?" on levels 2, 4 and 6 (including while planning), and that it disappears on the next tap;
- both hint stages from the start, from off the shortest route, with the right block held and with a wrong one, and on a plan level;
- plan levels: planning, the oops while planning, undoing steps, the strip collapsing when long and its 12-step shake, a plan that wins first time, and one that misses and goes back to planning;
- the map after a short win and after one with a loop, at 2, 3 and 4 blocks;
- undo, restart, a level unlocking, progress surviving a reload, the language toggle both ways, mute and full screen.

Do this at tablet, phone-landscape and phone-portrait sizes (with the board on the jib), once with the keyboard only, and once with reduced motion on.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/blocks-world/README.md` in the same shape as the other games' (how to play, the levels, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date (its status line, the tree, and `shared/search.ts`'s list of users);
- run `npm run release`, so `play/blocks-world/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, anything you could not verify or chose to leave out, and the commit split you suggest.
