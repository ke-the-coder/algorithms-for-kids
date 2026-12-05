<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the twisty cube game (Twisty Cube · 扭扭魔方) from the UI mock

## What we're making and why

Build the next game in this repo: a 2×2×2 picture cube. Patch the kitten twists the cube a few times while the child watches, and the child twists it back until all six pictures are whole again: a sun, a fish, a flower, a leaf, a moon and a strawberry. The cube sits in a little wooden box lined with mirrors, so the three sides you can't see show in the glass. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #41, "Twisty cube". [algorithms.md](../../../docs/algorithms.md) explains it under #41.)

The players are children aged about 7 to 10, playing mostly on a tablet, often with a parent or teacher beside them. The cube is hard for six-year-olds beyond a few twists, so the levels stop at three. The point is not the cube but what it teaches, in two parts:

- **Last twisted, first undone.** To undo a run of twists, undo the last one first, then the one before it, each turned the other way. For the adult, the inverse of a sequence is the reversed sequence of inverses.
- **The computer knows how far every way the cube can be is from whole.** A breadth-first search outwards from the whole cube reaches all 3,674,160 ways it can be, and none is more than 11 twists away. 11 is the 2×2×2 cube's "God's number".

A child should come away having felt both, not having been told them. Six things in the game carry the lesson:

- **Patch's cards.** Each of Patch's twists appears as a numbered card, in order, as it happens. When the child undoes one, its card gets a green tick. The ticks arrive from the right: 3, then 2, then 1.
- **The meter.** After every twist, "Twists to whole" says how far the cube is from whole, with **Warmer**, **Colder** or **Same**. It reads the computer's table, so it is never wrong.
- **The oops.** Undoing Patch's twists out of order goes colder. The game stops with one sentence ("You undid Patch's twist 1 too soon: twist 3 was made after it.") and a **Take it back** button.
- **The secret level.** Patch twists the cube while the child isn't looking: no cards, only the meter. Following "warmer" still finds the way, because the computer knows the way for every position.
- **The result card.** It draws Patch's twists 1, 2, 3 over the child's, with lines that cross: last twisted, first undone.
- **The map.** It draws the search itself: the whole cube in the middle, then rings of the ways one, two and three twists can leave it (9, 54, 321), with Patch's way out and the child's way back across them. Beside the rings, bars count every ring out to 11.

Only the three layers you can see turn: the top, the front and the right. The corner you can't see (bottom, back, left) stays put. So the cube never turns as a whole, "whole" means one thing, the controls are just three pairs of arrows, and the numbers above stay true.

The child makes every twist. There is no auto-play and no "show me the answer" button. The hint shows one twist at a time.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has eleven built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`), Shy Dragons (`n-queens`), Treasure Cave (`wumpus-world`), Little Train Yard (`train-yard`), Elephant Shop (`coin-change`), Lantern Bridge (`bridge-and-torch`), Little Crane (`blocks-world`), Icy Pond (`grid-world`) and Say Cheese! (`sliding-puzzle`). Magic Hat (`twenty-questions`) and Island Hop (`minimum-spanning-tree`) have briefs and mocks, and several folders hold only a mock. Check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

**Check the plan first.** [next-game-options.md](../../../docs/next-game-options.md) lists #41 as mocked on 2026-12-05. If it says the mock was judged not fun, or holds #41 for review, stop and ask before building.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then read these relatives' READMEs and source:

- **Say Cheese!** (`sliding-puzzle`) is the nearest in lesson shape. Its footprints are a warmer/colder count, and its map puts every way to stand in columns by distance from done. Its `src/logic/table.ts` fills a `Uint8Array` with every position's distance by a breadth-first search over numbered positions. This game needs the same thing for 3,674,160 positions (see "The search").
- **Icy Pond** (`grid-world`) is the closest in code shape. It was built from a mock with the same layout as this one: a HUD, the scene, a dock, and a side column holding the message slot over a panel, placed from the scene's position on screen.
- **Turtle Tower** (`tower-of-hanoi`) has the two-stage hints, and a map with steps and Play.
- **River Crossing** has the full-screen button; copy it from there.
- **Magic Hat** (`twenty-questions`), if it has been built by the time you start, is the newest game from a mock in this style: its result card, saved progress and Next level are the models here.

Don't import from any of them; copy what you need, except as "The search" says.

`games/twisty-cube/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

### The mock

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html), with Icy Pond's side column. The mock nav at the top is not part of the game.

The mock draws **levels 3 and 5 only**. Keys 1 to 6 switch screens. The hash takes a screen and a language (`#oops-en`), plus `-h1` or `-h2` for a hint stage (`#mid-zh-h2`), and on the map `-s3` for a step (`#map-en-s3`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 3, "Three twists". Patch twists the cube from whole three times while the child watches: the right side up, the top to the left, the front anticlockwise. Each card pops into "Patch's twists" as Patch makes it, and Patch winks with a paw up. Then the caption: "Patch twisted the cube 3 times. Twist it back so all six pictures are whole! Tap the arrows below, or swipe the cube." The meter reads 3. **Playable** with the real rules: the pad, swipes, Undo, Restart, both hint stages, the oops card, the win and the map. |
| 2 | Undoing | After "front, clockwise". Patch's card 3 has a green tick, "Yours" shows that twist ringed in green, and the meter reads 2 with "Warmer". The caption: "Warmer! Patch's twist 3 is undone. 2 to go." `-h1` rings card 2 and gives the first ask; `-h2` draws the hint's arrow on the cube and says "Press this one: top, to the right." |
| 3 | Oops | After "right side, down" as the first twist, which undoes card 1 first. The meter reads 4 with "Colder", the chip in "Yours" is ringed in blue, and Patch looks startled. The card is blue and dashed: "Colder! You undid Patch's twist 1 first, but the later twists were made on top of it. Start from the last one." with **Take it back**. |
| 4 | Whole! | After "front, clockwise", "top, to the right", "right side, down". The cube glows, confetti falls and Patch cheers. The card: three stars, "Whole again!", "All six pictures are back together!", 3 twists, "3 is the fewest possible!", then Patch's cards 1, 2, 3 over the child's three twists, joined by lines that cross, and "Last twisted, first undone.". The buttons are Play again and See the map. |
| 5 | Secret twists | Level 5. The cube is already twisted when the child looks, and Patch looks away, whistling. Patch's cards are purple "?" cards. The caption: "Patch twisted it 3 times in secret! The computer's meter shows how far it is from whole." The meter reads 3. Playable. |
| 6 | Map | Level 3 after a game with one wrong twist ("right side, down", taken back) and then the right three. "How many ways can the cube be?", and a line that names breadth-first search. On the left are the rings: the whole cube in the middle, nine little cubes one twist out, then 54 and 321 dots, and a hazy band for everything further. Patch's way out (orange dots) runs through rings 1 to 3, and the child's way back (green) with the extra twist out to the band (blue, dotted). On the right are bars for 0 to 11 twists with selected counts, "3,674,160 in all", and a "God's number: 11" note. The step controls are at "Done", and the legend is in the dock. |

The mock was rendered in Chrome at 1280×800, 1024×700, 820×1180, 390×844, 844×390 and 667×375, in both languages, and checked by eye on every tab, both hint stages and the map's steps. A script also drove it: the pad, swipes in several directions on several faces, Undo, the hints, and the map's steps and bar tooltip.

The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. Known problems to fix rather than copy:

- **Only levels 3 and 5 exist.** Add levels 1, 2 and 4, saved progress, Next level, and the level names (see "Levels").
- **The first hint always says "undo twist 3 first"**, even after twist 3 is undone, and even when the child has wandered off Patch's track. Name the next card instead, and use the meter wording off the track (see "Hints").
- **After Undo the caption says "Warmer!"**, because it compares with the position before the undo. Say "Taken back" instead, with no Warmer/Colder tag (see "Captions").
- **"Same" says "Try the other way"**, which is wrong: the other way only goes back to where you were. See "Captions" for the new wording, and for the half turn's "Halfway!".
- **The oops sentence only knows "undid twist 1 first".** Generalise it to any of Patch's twists undone too soon (see "Mistakes").
- **The result card always draws the perfect reversal**, even when the child took another way. Draw the child's own twists when they were Patch's undone, and otherwise label the row as the quickest way back (see "Endings").
- **The secret level never reveals Patch's twists**: the panel hides at the win. Reveal them on the result card.
- **The map's outer band** is drawn as 240 decorative dots while the legend says "1 dot = 1 way". Label the band with its count, and limit the legend line to rings 1 to 3 (see "The map").
- **Drawing.** The mock rebuilds the cube and its three reflections with `innerHTML` on every animation frame. Build the nodes once and update them (see "How it should be built").
- **There is no sound and no full-screen button**, and taps during Patch's twists only raise a mock note. Add both, and give those taps a small shake.

When your own screenshots show something else that looks wrong, fix it.

How the mock is put together:

- **The cube** is a small 3D model. Eight corner pieces each have a home in {−1, 1}³, a place and a 3×3 rotation (`SLOTS`, `solved`, `applyTw`, `modelOf`). Only the top (U), right (R) and front (F) layers turn (`LAX`), and the piece at (−1, −1, −1) never moves. `FACES` gives each side its picture and the picture's right and up directions. A twist is a layer and a number of quarter turns, clockwise as seen from outside that face: 1, 2 (half) or 3 (anticlockwise). `inv` turns a twist the other way, and `merged` folds the child's taps into twists.
- **Every position as one number** (`indexOf`). It is the rank of which piece sits in each of the seven moving slots (7! = 5,040), times 729, plus the rank of how six of them are turned (3⁶ = 729; the seventh follows). That gives 5,040 × 729 = 3,674,160, with whole as 0. Move tables built from the same 3D twists (`PM`, `OM`, `stepIdx`) step a number by a twist without the model. `startBfs` fills `D`, one byte per position, a ring at a time. `RINGS` counts each ring, and `FIRST` lists rings 1 to 3 in the order the search found them.
- **The drawings** are functions that return SVG strings:
  - `proj` is the fixed isometric camera. `cubeSVG(model, anim, o)` draws the pieces, sorted by depth, with each sticker as a quarter of its side's picture, placed by an affine matrix. With `refl` it draws a mirror's reflection, and with `hit` it marks the stickers for swipes;
  - `picDefs` draws the six pictures as 100×100 symbols (`pic-sun`, `pic-fish`, `pic-flower`, `pic-leaf`, `pic-moon`, `pic-berry`);
  - `kitten(pose)` draws Patch with the poses `'sit'`, `'twist'`, `'oops'`, `'cheer'` and `'sly'`;
  - `buildBg` draws the room (striped wall, window, shelf, floorboards, rug) and the box with its three mirrors, using `planeM`;
  - `twistIconSVG` draws the twist icon: a little cube with the turning layer in orange and its arrow, plus a "×2" badge for a half turn. The icons become symbols `tw-U1` to `tw-F3`;
  - `bandArrow` draws the big arrow over the cube for a preview or a hint;
  - `meterSvg`, `revSvg` (the result card's crossing lines), `confetti`, and `buildDefs` (the logo and the counter icon).

  Copy these into `src/art/` as your starting point, and regroup the parts so they can be animated: Patch's head, eyes, paw and tail; each piece of the cube and its stickers; the mirrors' shine.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the changes under "Captions", "Mistakes", "Hints", "Endings", "The map" and "Words and language".
- **The game** is a small sketch: `LEVELS`, `game`, `mode`, `hintTw`, `renderSlot`, `renderPanel`, `buildPad`, `animate`, `tap`, `undo`, `startLevel`, and the swipe in `dragStart` and `dragMove`. The state is Patch's twists plus the list of the child's taps, replayed, which makes Undo trivial. Keep that idea. The map is `renderMap`, with its geometry for each layout in `MAPS` and `mapGeo`.

  Write the real logic module, with tests, as described below.

## The rules

- **The cube** has eight corner pieces. Each side shows one picture, split into quarters across its four stickers: the top a sun, the front a fish, the right a flower, the left a leaf, the back a moon, the bottom a strawberry.
- **A twist** turns the top, the front or the right layer: a quarter turn either way, or a half turn. The corner you can't see (bottom, back, left) never moves, so the cube never turns as a whole.
- **Whole:** every piece is home and the right way round, so all six pictures are complete and upright. There is exactly one whole position.
- **Taps and twists.** Each press of a pad button, or each swipe, makes a quarter turn: a *tap*. Taps on the same layer one after another add up to one twist: two taps the same way make a half turn, and turning back the other way cancels. So a half turn counts as one twist, and so does any run of taps on one layer.
- **The counter** shows the child's twists, the taps folded as above.
- **Distance from whole** is the fewest twists that make the cube whole, counting a half turn as one. It comes from the table (see "The search"). It is 0 to 11.
- **Warmer, Same, Colder** compare the distance after a tap with the distance before it. Every quarter turn changes the distance by at most one. Over all 3,674,160 positions and the nine twists, 8,382,708 pairs are warmer, 16,302,024 same and 8,382,708 colder.
- **On Patch's track:** the child's twists so far are Patch's twists undone last-first, each turned the other way. On every level this is the only quickest way back (see "Levels"). When the next card to undo is a half turn, one quarter turn on its layer, either way, keeps the child on the track, halfway: the card is ticked once the second quarter turn makes the half turn.
- **Undo** takes back the last tap, any number of times, including from the result card. **Restart** starts the level again; Patch twists the cube again in front of the child, except on the secret level. Neither costs anything.
- **Win:** the cube is whole after at least one tap.
- **Stars:** 3 for the fewest twists (the level's distance at the start), 2 for up to two more, otherwise 1. 2 stars unlock the next level.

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

**No three.js and no WebGL.** The cube is 3D geometry that the game projects to SVG itself, with a fixed isometric camera, as in the mock. next-game-options.md expected three.js for this game. The mock settles that it isn't needed: the fixed view, the mirrors and the turning layer all work in plain SVG, and the game stays in the same pipeline as the others.

The game lives in `games/twisty-cube/` and builds to `play/twisty-cube/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **Patch (小花)** is a calico kitten: cream fur with a ginger patch over one ear and dark brown over the other, a ginger tail with a brown tip, pink inner ears and a white muzzle. Patch is a cheeky little trickster but never mean, and has five poses, as in the mock:
  - sitting (idle), breathing and blinking with the tail swaying;
  - twisting: a wink and a paw raised, while twisting the cube;
  - startled, paws on cheeks, after a colder twist;
  - sly: eyes half closed, whistling with a music note, on the secret level before the first twist;
  - cheering, with a hop and both paws up, at the win.

  Patch must read as a generic cartoon kitten and resemble no known character.
- The child has no character of their own: they are the one putting the cube right.

### The scene

The scene is a sunny playroom: a cream wall with soft white stripes, a window with a cloud and a hill, a little shelf with books and a ball, warm floorboards, and a mint rug. On the rug stands a **wooden box with three mirrors**: the left wall, the back wall and the floor. The cube floats inside, and Patch sits beside the box.

Everything is drawn in a 1200×590 space. The stage (the box and Patch) sits between x = 0 and 790, and the side column covers the rest.

- **The camera** is fixed and isometric. A point (x, y, z) in cube units lands at X = 300 + (x − z)·cos 30°·68, Y = 300 + (x + z)·0.5·68 − y·68. We see the top, the front (+z) and the right (+x).
- **The box:** its walls are at −1.8 cube units, its open sides reach 2.15, and each mirror is a little larger than a side of the cube. Each mirror shows the cube reflected (x → −3.6 − x for the left mirror, and the same for z and y), clipped to the glass. So the left, back and bottom pictures are always visible. The mirrors are view-only: swipes work on the cube itself.
- **Patch** sits at (640, 548), scaled 0.92. The window is at (600, 40) and the rug centred at (300, 500).
- **The pieces** are wood, and each sticker shows its quarter of its side's picture with a soft white edge. Sides facing away from the light are shaded a little.

### How it plays

- **Patch twists first.** At the start of a level (and after Restart), the cube starts whole. Patch twists it one card at a time: each card pops into the panel, then the layer turns (about half a second each). The caption says "Watch: Patch is twisting the cube!". While Patch twists, the pad and the cube ignore taps with a small shake, and Undo and Hint are dim. On the secret level the cube is already twisted when the level opens.
- **The pad** sits in the dock: three pairs of buttons, **Front**, **Top** and **Right**, in the order those sides sit on screen. Each button shows the twist icon for its quarter turn:
  - Front: anticlockwise, then clockwise;
  - Top: to the left, then to the right;
  - Right: up, then down.

  Hovering or focusing a button draws its arrow over the cube, so the child can see what it will do. On touch screens there is no preview; the twist itself is quick and Undo is free.
- **Swiping the cube.** Press on any sticker you can see and drag. When the drag passes about 22 scene units, the game makes the twist, among those that move that sticker, whose motion on screen best matches the drag. It must match fairly well (the directions within about 60°), or nothing happens. A press without a drag does nothing. The scene has `touch-action: none` and captures the pointer.
- **Each tap** turns its layer in about a quarter of a second. Taps made during a turn queue up, two at most.
- **After each tap**, the meter updates and the caption says what happened (see "Captions"). The counter shows the folded twists. In "Yours", each twist shows as a small icon: ringed green while on Patch's track, blue when off it, and plain on the secret level. Show the last seven.
- **The panel** sits under the message slot. It has:
  - the heading "Patch's twists" (on the secret level, "Patch's secret twists") with a paw;
  - Patch's cards in order, numbered, joined by small arrows. An undone card fades and gets a green tick. On the secret level the cards are purple with a "?" until the win;
  - "Yours", as above, or "none yet";
  - the meter (see below).
- **The meter** is a strip from a star (whole) to 11 ("furthest"), warm orange at the whole end and cool blue at the far end. A dark dot with the number marks where the cube is now. Above the strip: "Twists to whole", the Warmer/Colder/Same tag for the last tap, and "2 to go" or "Whole!".
- **Dock.** Undo and Restart are on the left, the pad in the middle, Hint on the right. Undo is dim with nothing to undo, and Hint is dim while Patch twists and at the win. On phones the side buttons are icon-only.
- **Top bar.** On the left are the logo, the game's name, then the level's name (hidden on narrow screens). In the middle, a little cube icon with "Twists" and the count. On the right are the 简体中文/English toggle, the sound button, and River Crossing's full-screen button, hidden where the browser can't do it.

### Captions

The caption lives in the message slot, over the panel. Its icon and colour follow the meter: a flame in orange for warmer, a snowflake in blue for colder, and two bars in grey for same.

- **Before the first tap:** the mock's `capStart` ("Patch twisted the cube {n} times. Twist it back so all six pictures are whole! Tap the arrows below, or swipe the cube."), with two variants:
  - level 1: "Patch twisted the cube once. Twist it back so all six pictures are whole! Tap an arrow below, or swipe the cube." / "小花把魔方|扭了一下。|把它扭回去，|让六幅图|都拼完整！|按下面的箭头，|或者用手指|拨一拨魔方。"
  - level 4: "Patch twisted the cube 3 times, and twist 2 was a half turn (×2). A half turn counts as one twist: undo it by pressing the same arrow twice." / "小花把魔方|扭了 3 下，|第 2 下|转了半圈（×2）。|转半圈|也只算一下：|同一个箭头|按两下，|就能扭回去。"

  On the secret level it is the mock's `capSecret`.
- **Warmer, on Patch's track:** "Warmer! Patch's twist 3 is undone. 2 to go." Off the track it is just "Warmer! 2 to go.".
- **Same:** "Same: still 3 to go. Undo it and try another twist." / "没变，|还差 {d} 下。|退一步，|换一下试试。". The exception is when one more tap the same way would be warmer: then "Halfway! Turn the same way once more." / "转了一半！|同一个方向|再转一下。". This is the half turn on level 4.
- **Colder:** on levels 1 to 4 the oops card (see "Mistakes"). On the secret level only the caption, the mock's `capCold`: "Colder: 4 to go. Undo it and try another."
- **After Undo** (and Take it back): "Taken back: 3 to go." / "退回来了，|还差 {d} 下。", with no Warmer/Colder tag on the meter. Before any tap is left, it is the start caption again.

### Mistakes: a colder twist

On levels 1 to 4, a tap that makes the cube colder is shown gently, explained in one sentence, and undone in one tap. Patch looks startled. The card is blue and dashed, with a snowflake, as in the mock. It says **Colder!**, then one of:

- **A card undone too soon.** The child was on Patch's track, and this tap undoes one of Patch's twists that isn't the next one to undo: the tap is that card turned the other way or, for a half-turn card, a quarter turn on its layer. "You undid Patch's twist {i} too soon: twist {k} was made after it. Undo twist {k} first." / "小花的第 {i} 下|扭回得太早了：|第 {k} 下|是在它后面扭的。|先扭回第 {k} 下。". Here {k} is the next card to undo. This replaces the mock's `oopsFirst`.
- **Otherwise** the mock's `oopsGen`: "That twist took the cube further from whole."

**Take it back** (primary, pulsing) is Undo. The card doesn't block: twisting again carries on from where the cube is, and the card goes. Hints are off while the card is up.

### Hints

Hints come from the cards and the table, so they are right for wherever the child is. The Hint button cycles: first ask, second ask, then hidden. **The hint turns off after each tap**, as in the mock, so the child decides every twist and asking again is one tap.

- **First ask (the idea):**
  - on Patch's track with nothing undone, the mock's `hint1`: "Start from Patch's last twist and work back: undo twist 3 first, then the one before it, and so on." On level 1 it is "Turn Patch's twist back the other way." / "把小花扭的那一下|反着扭回去。";
  - on the track with some cards undone: "Keep working back: undo Patch's twist {k} next." / "继续往回扭：|下一个|扭回小花的第 {k} 下。";
  - off the track, and always on the secret level, the mock's `hint1s`: "Try a twist and watch the meter. Warmer? Keep it. Colder? Undo it and try another."

  On the track, the next card to undo pulses yellow.
- **Second ask (the twist):** a pulsing arrow over the cube shows the twist, its pad button glows, and the card says "Press this one: top, to the right." with the twist's icon. For a half turn it says "Top, to the left: press the same arrow twice." with "×2" on the arrow.
- **The hint's twist:**
  - on Patch's track on levels 1 to 4, it is the next card turned the other way, or halfway through a half turn, one more quarter turn the same way;
  - otherwise, and always on the secret level, it is a twist that makes the cube warmer. Prefer a quarter turn to a half turn, then the twist that undoes the child's last one, then the order U, U2, U′, R, R2, R′, F, F2, F′.

  Following it from anywhere reaches whole in the fewest twists.

### Endings

- **Whole.** The last layer lands, the glow behind the cube swells, and Patch hops and cheers. Confetti falls at 3 stars. The result card pops in after a short beat.
- **The result card**, in the message slot, has:
  - three stars as badges, popping in one after another;
  - "Whole again!" and "All six pictures are back together!";
  - the twists, with the counter's cube icon, and "3 is the fewest possible!" at 3 stars, otherwise "The fewest is 3.";
  - **the picture**, from level 2 on. Patch's cards 1, 2, 3 are on top. Below them is one card per twist of the way back, joined by lines that cross: last twisted, first undone. If the child's twists were exactly Patch's undone, the lower row is labelled "You" and shows them. Otherwise it is labelled "Quickest" / "最快" and shows the quickest way back, and the child's count stays above. On the secret level this is where Patch's twists are revealed, with "Patch's secret twists were these!" / "小花偷偷扭的|就是这几下！". Under the picture: "Last twisted, first undone.";
  - the buttons: **Play again**, **See the map**, and **Next level** from 2 stars. The primary is Play again below 2 stars and Next level from 2. Level 5 has no Next level.
- **Progress** (best stars per level and the furthest level reached) is saved in `localStorage` under `twisty-cube.progress`. The game opens at the furthest level reached, from its start.

### Levels

Levels are data. The twists are settled, and every number below was checked against the real search. Notation for this brief and the code only, never on screen: U, R, F are the top, the right and the front turned clockwise as seen from outside that face; ′ is anticlockwise, and 2 a half turn.

| Level | Name | Patch's twists | Distance at the start | The only quickest way back |
|---|---|---|---|---|
| 1 | One twist · 扭了一下 | R (right side, up) | 1 | R′ |
| 2 | Two twists · 扭了两下 | U (top, to the left), F (front, clockwise) | 2 | F′, U′ |
| 3 | Three twists · 扭了三下 | R, U, F′ (the mock's) | 3 | F, U′, R′ |
| 4 | Half a turn · 转半圈 | F′, U2 (top, half a turn), R | 3 | R′, U2, F |
| 5 | Secret twists · 偷偷扭 | F, R′, U (hidden; the mock's) | 3 | U′, R, F′ |

At every start, exactly one of the six pad buttons is warmer, one is the same and four are colder:

| Level | Warmer | Same | Colder |
|---|---|---|---|
| 1 | R′ | R | U, U′, F, F′ |
| 2 | F′ | F | U, U′, R, R′ |
| 3 | F | F′ | U, U′, R, R′ |
| 4 | R′ | R | U, U′, F, F′ |
| 5 | U′ | U | R, R′, F, F′ |

What each level is for:

1. **One twist** teaches the controls (the pad and the swipe), the meter, Warmer/Colder/Same, and Undo. Only one of the six buttons helps.
2. **Two twists** brings in the order. Undoing Patch's twist 1 first (U′) goes colder, to 3, and the card says twist 2 was made after it.
3. **Three twists** is the whole lesson, the mock's level.
4. **Half a turn:** a half turn is one twist, undone by the same half turn. After R′, the first press on the top says "Same" (2 to go) and the caption says "Halfway!". The second press, either way, is warmer.
5. **Secret twists:** no cards, only the meter. "Warmer" leads home, because the computer knows the way from every position. The hint's route from the start is U′, R, F′.

### The map

The map comes after See the map, from a result card. It is aimed at older children and the adult next to them, and keeps the mock's design:

- **The title** is "How many ways can the cube be?", with the mock's line about counting outwards, ring by ring, which names breadth-first search.
- **The rings,** on the left:
  - the whole cube in the middle, on a yellow disc;
  - ring 1: the nine positions one twist away, each drawn as a little cube, in the order the search finds them (U, U2, U′, R, R2, R′, F, F2, F′). The one Patch's first twist made is circled in orange;
  - rings 2 and 3: one dot for each of the 54 and 321 positions, in the order the search finds them;
  - a hazy band for everything 4 to 11 twists away, labelled "4 to 11 twists: 3,673,775 more" / "差 4 到 11 下：|还有 3,673,775 种". Its dots are only texture;
  - numbered badges for rings 1 to 4 on a line to the upper left.
- **The routes:**
  - Patch's way out runs in orange dots from the whole cube through rings 1, 2 and 3;
  - the child's way back runs in green through every position after every tap and undo. Any part further than 3 twists runs out to the band, blue and dotted, with a ring marker: "An extra twist".
- **The bars,** on the right: "How far from whole?", one bar for each distance from 0 to 11 with its count, and "twists from whole" under the axis.
  - The count is written above the bars for 0 to 4, for 9 (the tallest), for 11, and for the current step. Every bar shows its count on hover or focus, as in the mock.
  - Bar 11 is gold, with a dotted line up to the note "God's number: 11 · Nothing is more than 11 twists from whole". "3,674,160 in all" sits at the top right.
- **Steps** run from Start through Ring 1 to Ring 11, then Done: 13 in all. The map opens at Done. The controls are back, forward and Play. Play starts from Start and runs at about 1.1 seconds per step. Each step draws its ring and grows its bar, and the routes appear once ring 3 is drawn. The note says what the step did: the mock's `sNote0`, `sNote` ("Ring 3: one more twist from every cube in ring 2 finds 321 new ways.") and `sNoteEnd`.
- **The legend** sits in the dock: Patch's way out, Your way back, An extra twist, and "1 dot = 1 way the cube can be (rings 1 to 3)" / "一个点 = 一种样子（第 1 到 3 圈）". Its other button is Back, to the result card.
- **Layouts:** follow the mock. Wide screens put the rings left of the bars. Portrait stacks the bars under the rings and widens them to fill the box. On a phone on its side, the rings and bars shrink and the step controls move to a column on the right.
- **Everything on the map comes from the logic module:** the counts, the order of rings 1 to 3, where each route point sits, which points are off the rings, and each step's numbers. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is scaled to fit and anchored to the bottom. Its wall and floor bleed past the edges, so no window shape shows bars. The side column starts just past Patch, at x = 790 in scene units, worked out from the scene's position on screen. It holds the message slot at the top and the panel at the bottom. On the result card the panel hides.
- **Portrait:** the message slot on top, then the scene cropped to the box and Patch (view box `40 10 740 580`), the panel under it, then the dock.
- **Phone landscape:** two columns. The scene is on the left with the dock under it, and the side column runs the full height on the right, under the HUD, which floats at the top right. The panel's heading hides. Behind the oops card the panel hides, because both don't fit.
- **Narrower phones on their side** (below about 840 px wide) don't fit the dock under the scene. There the dock spans the full width and the "Yours" row hides: the caption and the ticks on Patch's cards say the same.
- **The pad** stays one row of three pairs from phone landscape upwards. Below 900 px wide it moves above Undo, Restart and Hint.

Check that the pad's buttons stay at least 44 px on every layout, and that swipes are comfortable on the phone sizes, where the stickers are small. The pad is the main control; the swipe is a bonus.

### Look

This game follows the mock's palette, which comes from the newer UI sample:

- ink `#2B2850` (soft `#5E5A82`);
- paper `#FFF8E6` with edge `#E3CF9F`;
- primary orange `#FF8F3F` (shadow `#D9651C`);
- hint yellow `#FFD24A` (shadow `#D9A514`);
- coral `#EC5A43`;
- green `#3DB37A`;
- cold blue `#4D8FD6`.

New for this game:

- **the room:**
  - the wall `#FFF1DC` → `#F8DDB8` with white stripes at 28%, and the skirting `#F3D2A4`;
  - the floor `#E9B97F` → `#D99E5E` with boards `#C98A4C`;
  - the rug `#8FCFC2` with a white dashed ring;
  - the window: sky `#9FD8F1` → `#DDF3F7`, sun `#FFD45E`, hill `#8FD07A`, rail `#E07B5A`, curtains `#F4A3A3`;
- **the box:** the back panel `#E4AE6B`, the left panel `#EDBC7C`, the floor panel `#D99B55`, and the rim `#B77B3C` / `#F3CC8F`. The mirrors are glass `#E7F6FB` → `#BFE2EF`, with a `#CDEBF6` tint at 28%, a `#FFF8E6` frame and a white shine;
- **the pieces:** wood `#F2D9A9` edged `#B98A4E`, with ink shading up to 20%;
- **the pictures:**
  - sun: `#FFE07A` with rays `#FFB23F` and the face `#FF9426`;
  - fish: water `#86D3EF`, fish `#FF8A5B` / `#FF6F43` with `#FFE07A` stripes;
  - flower: `#F8B5CE`, petals white edged `#F28AB2`, centre `#FFD24A`, leaves `#4FAE5E`;
  - leaf: `#A9DC86`, leaf `#3FA45A` / `#5CBF6E`, and a ladybird `#EC5A43`;
  - moon: `#7B73D3`, moon `#FFE07A`, stars `#FFF3B0`;
  - strawberry: `#FFF0DA`, berry `#EC5A43`, seeds `#FFE07A`, leaves `#4FAE5E`;
- **Patch:** cream `#FFF6EA`, ginger `#F4A456`, dark brown `#5B4636`, pink `#F7A8B8`, nose `#F58AA0`, whiskers `#CDB8A0`;
- **the twist icons:** the cube's sides `#FFFDF7` / `#F4E9CF` / `#E9D8B1`, the turning layer `#FFB067`, grid lines `#C9A86E`, and an ink outline and arrow with a white halo. The big arrow on the cube is orange with a white halo;
- **Patch's cards:** white; undone `#E2F4E9` with a green tick; waiting dashed `#E3D6B4`; secret, purple stripes `#7E78D2` / `#8C86DB` with shadow `#5F58B3`;
- **the meter:** `#FF8F3F` → `#F2C15A` → `#7FB2E8` at 55%. The tags are warm `#FFE4CC` / `#B4500F`, cold `#DCEAFB` / `#2F66A8` and same `#ECE6D6`;
- **the map:**
  - the routes: Patch's `#FF8F3F` dots, yours `#3DB37A`, an extra twist `#4D8FD6`, dotted;
  - the dots and bars `#7FA7D9`, and the band `#7FA7D9` at 18%;
  - the whole cube on `#FFF3B0` ringed `#FFD24A`;
  - bar 11 `#F2A93B` with its number `#B4700F`, and the note `#FFF3C4` / `#F2A93B` with words `#8A5208`.

The pictures and the wood keep the cube away from any branded colour cube: no plain-colour stickers, no logo. Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Twisty Cube · 扭扭魔方**; the folder and slug are `twisty-cube`. The kitten is **Patch · 小花**. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

- **The twists**, as on the mock's buttons and in sentences:
  - top, to the left 顶层向左转; top, to the right 顶层向右转; top, half a turn 顶层转半圈;
  - right side, up 右边向上转; right side, down 右边向下转; right side, half a turn 右边转半圈;
  - front, clockwise 前面顺时针转; front, anticlockwise 前面逆时针转; front, half a turn 前面转半圈.
- **The pictures:** sun 太阳, fish 小鱼, flower 花, leaf 叶子, moon 月亮, strawberry 草莓.
- **The level names:** as in the table under "Levels", shown as "Level 3 · Three twists" / "第 3 关 · 扭了三下".
- **The same few words everywhere:** twist (扭, counted with 下), whole (拼好), Patch's twists (小花扭的), yours (你扭的), the meter (表), warmer / colder / same (更近了 / 更远了 / 没变), a way the cube can be (样子), ring (圈), the computer (电脑).
- **Never on screen:** "algorithm", "state", "position", "permutation", "orientation", "scramble", "solve", "solver", "metric", the letters U, R, F, or the name of any branded cube; nor 算法, 状态, 局面, 打乱 or 还原. The map is the one place that names "breadth-first search" (广度优先搜索) and "God's number" (上帝之数), as the mock does. The README can say the rest.
- **Counts read naturally:** "1 to go", "1 twist", "Patch twisted the cube once". Bar 0's tooltip is "Whole: 1" / "拼好：1 种", and bar 1's is "1 twist from whole: 9". Chinese needs no plural.

Drop the mock-only strings (`mock…`, `nav…`, and `docTitle`'s "UI mock").

## Motion and sound

The mock has most of the motion: Patch's twists, the turning layer, the arrow over the cube, the cards popping in, the ticks, the meter's tag, the glow, Patch's hop and the confetti.

- **Idle:** Patch breathes and blinks, and the tail sways, faster while twisting or cheering. A shine sweeps the mirrors now and then, and the cloud drifts in the window.
- **Turning:** the layer turns in about 260 ms with an ease in and out, in the cube and in all three mirrors at once. Undo turns back in about 220 ms. Patch's twists take about 560 ms each, with a pause between. Tune these on a real tablet: quick enough for a fast child, slow enough to see which layer moved.
- **After a tap:** the meter's dot slides to its new place, and the tag pops in.
- **Level 1:** until the first tap, the pad's buttons glow gently, so the child knows where to start.
- **Hints:** the arrow over the cube, its pad button and the next card pulse yellow.
- **The win:** the glow behind the cube swells, Patch hops, and at 3 stars confetti falls. The stars pop in one after another.
- **The map:** in Play, each ring's dots appear and its bar grows.

Respect `prefers-reduced-motion`. Keep the state changes (layers end up turned, instantly, the meter still moves, and Patch's twists still happen in order, without the waits) and drop the decoration: no turning animation, no shine, no confetti, no hop.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- a soft wooden clack-and-whirr for each quarter turn, the child's and Patch's;
- a small "mew" as Patch starts twisting, and a sly little whistle on the secret level;
- a rising two-note for warmer, a falling two-note for colder, and a single level note for same;
- a hopeful upward note for "Halfway!";
- a soft "uh-oh" for the oops card;
- a reverse whirr for Undo and Take it back;
- a chime for each hint;
- for the win, a bright chord and a happy "mew", then one chime per star;
- on the map, a soft pluck per ring, a little higher each ring.

There is no background loop. The mute button and its saved setting (`twisty-cube.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the pad's six buttons, the dock's buttons, the card's buttons and the top bar. Focusing a pad button draws its arrow over the cube;
- **Q** and **E** turn the front anticlockwise and clockwise, **A** and **D** the top to the left and to the right, and **W** and **S** the right side up and down, as in the mock;
- **U** or Backspace undoes, **H** asks for a hint, and **R** restarts;
- Escape closes a hint, and leaves the map;
- on the map, ← and → step, Home and End jump to Start and Done, and **P** plays.

Each pad button's label is its twist ("Front, clockwise"). Each of Patch's cards is labelled "Twist 2: top, to the left", plus "undone" once it is; on the secret level it is just "Twist 2". The cube's label says how far it is from whole, as the mock's `cubeAlt` does. The scene's description is the mock's `sceneAlt`.

Announce in a polite live region:

- each tap and what it did: "Front, clockwise. Warmer: Patch's twist 3 is undone. 2 to go." or "Right side, down. Colder: 4 to go.";
- Patch's twists as they happen: "Patch twists: right side, up.";
- the oops card, the hints and Undo, as their text;
- the result: "Whole again! 3 twists. 3 is the fewest possible.".

Don't rely on colour alone:

- the meter shows a number, and its tags have icons and words;
- the chips in "Yours" are green or blue rings, and the caption says "on track" in words ("Patch's twist 3 is undone");
- undone cards carry a tick;
- the map's routes differ in pattern (dots, solid, dotted with a ring), and the legend names them.

## How it should be built

### Order of work

1. **The shared table** (see "The search"), with Say Cheese! switched to it and its tests still green.
2. **The logic and its tests** go in `games/twisty-cube/src/logic/`, before any drawing. Prove the numbers first.
3. **Then the game:** the art, the cube and its mirrors, twisting and swiping, the panel and the meter, captions, mistakes, hints, the result card, the map, sound.

### The search

- **Number every position** as the mock does: the rank of the pieces in the seven moving slots (0 to 5,039), times 729, plus the rank of how six of them are turned (0 to 728), with whole as 0.
- **Build move tables** from the same 3D twists the drawing uses: 5,040 × 9 and 729 × 9 entries (`Uint16Array`). Then a twist steps a number without the model. A test checks the tables against the model (see "Tests").
- **The table** is every position's distance from whole, one byte each: a `Uint8Array` of 3,674,160 entries, filled by a breadth-first search outwards from whole along the nine twists. Every twist can be undone, so distances from whole and to whole are the same. In Node it takes about a sixth of a second, tables included. Build it as the game starts, in slices or in a worker inlined into the single file, so the page never stalls for more than about 50 ms at a time. Time it on a real tablet. It must be ready before Patch's first twists end; until then the meter says "Counting…". Don't use a 3,674,160-entry queue (15 MB): the mock scans the table ring by ring, which needs no queue.
- **This game is the second to need a table like this.** Say Cheese! keeps one in its own `src/logic/table.ts`: a breadth-first search over positions numbered by rank, into a byte array, with 255 for "can't be reached". repo-structure.md says code moves into `shared/` when a second game needs it. So move the general part into `shared/`: states numbered 0 to N − 1, one or more goal states, a function that lists a state's neighbours by number, and a `Uint8Array` result that can be built in slices. Keep each game's numbering in its own game. Switch Say Cheese! to the shared code; its tests must pass unchanged. Add tests for the shared code in `shared/tests/`. Time Say Cheese!'s 3×3 table before and after. If the shared version makes it noticeably slower, or the two don't fit one function cleanly, keep both in their games and say why in your report.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type Layer = 'U' | 'R' | 'F';                       // top, right, front: the layers that turn
type Turns = 1 | 2 | 3;                             // quarter turns clockwise, seen from outside that face
type Twist = { layer: Layer; turns: Turns };
type Slot = number;                                 // 0–7; slot 7 is (−1, −1, −1), held still
type Piece = { home: Slot; at: Slot; turn: readonly number[] };   // turn: a 3×3 rotation, row by row
type Model = readonly Piece[];                      // for the drawing and the swipe
type Position = number;                             // 0 … 3,674,159; 0 is whole
type Level = { id: 1 | 2 | 3 | 4 | 5; kit: readonly Twist[]; secret: boolean };
type Tap = Twist & { turns: 1 | 3 };                // what one button press or swipe makes
type Delta = 'warmer' | 'same' | 'colder';
type Caption =
  | { kind: 'watch' } | { kind: 'start'; level: Level['id'] } | { kind: 'secret' }
  | { kind: 'warmer'; undone: number | null; left: number }       // undone: Patch's twist just undone, on the track
  | { kind: 'same'; halfway: boolean; left: number }
  | { kind: 'colder'; left: number }                               // the secret level's caption
  | { kind: 'oops'; tooSoon: { i: number; k: number } | null }     // the card on levels 1–4
  | { kind: 'undo'; left: number };
type FirstAsk = { kind: 'start'; n: number } | { kind: 'next'; k: number } | { kind: 'meter' };
```

It needs, at least:

- **the model:** whole, a twist applied to it, its number, and the model of any short list of twists (for ring 1's little cubes);
- **the numbers:** the move tables, a twist applied to a number, and the table, built in slices, with the ring counts and the order rings 1 to 3 are found in;
- **taps into twists:** folding, the counter, Undo (the last tap), and replaying the list of taps;
- **Patch's track:** whether the child is on it (halfway through a half turn included), how many of Patch's twists are undone in order, and the next one to undo;
- **after each tap:** the distance, the delta, and the caption, with the "too soon" check and the "halfway" check;
- **the hints:** the first ask's kind and number, and the second ask's twist, by the order under "Hints";
- **the swipe:** given the model, the sticker pressed (its piece and its side) and the drag on screen, the twist it makes, or none;
- **the stars**, the result card's two rows, and **progress**, with saving;
- **the map's data:** the counts, ring 1 to 3 order, where each route point sits (ring and slot, or off the rings), and each step's numbers.

### Tests

Test the logic with Vitest. At minimum:

- **the tables against the model:** after 2,000 random runs of 15 twists, the number from the model and the number stepped through the tables agree every time;
- **the search:**
  - whole is 0, and the counts by distance are 1, 9, 54, 321, 1,847, 9,992, 50,136, 227,536, 870,072, 1,887,748, 623,800 and 2,644: 3,674,160 in all, none further than 11;
  - over every position and the nine twists: 8,382,708 warmer, 16,302,024 same and 8,382,708 colder;
  - ring 1, in the order found, is U, U2, U′, R, R2, R′, F, F2, F′, all different;
- **the levels:**
  - each level's twists and names as in the table;
  - each of Patch's twists takes the cube one further from whole (1, 2, 3);
  - the distance at the start, and that Patch's twists undone last-first is the **only** quickest way back;
  - the one warmer, one same and four colder pad buttons at each start, as in the second table;
- **folding:** U then U is one twist (a half turn); U then U′ is none; three Us are one twist (U′); U, R, U is three; Undo takes back one tap, so after U, U and Undo the cube shows U;
- **the mock's tabs, on level 3:**
  - tab 2: F is warmer (3 → 2), and the caption is warmer, with Patch's twist 3 undone and 2 left;
  - tab 3: R′ first is colder (3 → 4), and the oops is "too soon" with i = 1, k = 3;
  - tab 4: F, U′, R′ reaches whole in 3 twists, with 3 stars and "You" on the result card;
  - tab 6: R′, Undo, F, U′, R′ passes distances 3, 4, 3, 2, 1, 0, with one point off the rings. It ends with 3 twists and 3 stars;
- **more oops:**
  - level 3, U′ first: too soon, i = 2, k = 3 (to 4);
  - level 3, F then R′: too soon, i = 1, k = 2 (2 → 3);
  - level 3, U first: colder (to 4), and not "too soon", because U undoes none of Patch's twists;
  - level 2, U′ first: too soon, i = 1, k = 2 (to 3);
  - level 4, U or U′ first: too soon, i = 2, k = 3 (to 4), because a quarter turn on a half-turn card's layer starts to undo it;
- **same and halfway:**
  - level 3, F′ first: same (3), not halfway; F′ again: same again;
  - level 4, R′ then U: same (2) and halfway, still on the track with card 2 not yet ticked; U again: warmer (1), with Patch's twist 2 undone. The same with U′ and U′. Then F reaches whole in 3 twists, with 3 stars and "You";
  - level 5, U first: same (3), not halfway;
- **hints:**
  - on the track the second ask is the next card turned the other way: on level 4 after R′ it is U2, with the "press the same arrow twice" wording;
  - halfway on level 4, after R′ and U it is U, and after R′ and U′ it is U′, with the plain "Press this one" wording;
  - off the track, level 3 after R′ it is R, and after U it is U′;
  - on level 5 from the start, following it gives U′, R, F′;
  - from a few thousand random positions, following it reaches whole in exactly the distance;
  - the first ask: "start" at each start of levels 2 to 4, "next" with k = 2 on level 3 after F and on level 4 after R′ and U, and "meter" off the track and on level 5;
- **the swipe:** for every sticker the camera sees, on whole and on a few twisted cubes, and every quarter turn that moves it, a drag along that sticker's motion for that turn picks that turn. A drag under the threshold picks nothing, and so does a drag across every motion;
- **stars** at the boundaries (the fewest, two more, three more), and the result card's rows: "You" for Patch's twists undone, "Quickest" otherwise;
- **progress** survives a save and load, keeps the best stars, and 2 stars unlock the next level;
- **the shared table** on a small graph, and Say Cheese!'s tests, unchanged.

### Drawing

The mock rebuilds every piece and every reflection as markup on every frame. That is four cubes of up to 24 stickers, 60 times a second. Build the nodes once instead, for the cube and each mirror, and on each frame update their transforms and points. Re-sort the pieces only when the order changes. During a turn, draw the moving layer before or after the still pieces depending on which side of the cut faces the camera, as the mock does. Check the frame rate while twisting on a real tablet, or with 4× CPU throttling in the browser's tools: it must stay smooth.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Twisty Cube · 扭扭魔方` and the description as English then Chinese, so the hub picks them up. Settings are saved under `twisty-cube.<name>`, except the shared language. Games never import from each other.

**Don't commit.** Leave all changes uncommitted. When you are done, suggest how to split the work into commits (for example: the shared table and Say Cheese!'s switch to it; the logic and its tests; the game; the README and repo docs; the release build), with a message for each, and leave committing to the user.

## Out of scope

- A 3×3×3 or bigger cube, plain-colour stickers, or anything that copies a branded cube.
- Turning the whole cube, or the hidden layers (left, back, bottom).
- More than three twists from whole. A later "big muddle" level, starting anywhere with only the meter, is a good idea: every position is within 11.
- The child twisting the cube for Patch to undo.
- Twist notation on screen, timers, or speed.
- Auto-play, "watch the answer", or an animation of the search exploring.
- three.js, WebGL, accounts, saving progress to a server, leaderboards, a level-select screen, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level to 3 stars, by the pad and by swiping, checking Patch's twists, the ticks, the meter, the glow, the confetti and the card;
- every level the long way (a colder twist kept, then another way back), checking the 2-star and 1-star cards and the "Quickest" row;
- the oops card on levels 1 to 4, both kinds, with Take it back and with twisting on; the secret level's colder caption;
- "Same" and "Halfway!" on level 4, and the half turn's hint;
- both hint stages on the track, off it, on the secret level, and after Undo;
- Undo many times in a row and from the result card, Restart during Patch's twists, and taps during Patch's twists;
- the map after a 3-star game and after a longer one, stepping, playing and the bar tooltips;
- a level unlocking at 2 stars, progress surviving a reload, the language toggle both ways, mute and full screen.

Do this at tablet landscape and portrait, phone-portrait, and phone-landscape sizes (844 and 667 px wide), once with the keyboard only, and once with reduced motion on. Swipe every face you can see in every direction on a real touch screen. Time the table on a real tablet, and watch the frame rate while twisting.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/twisty-cube/README.md` in the same shape as the other games' (how to play, the levels, how it is put together). Its adult section explains the numbering, the move tables, the breadth-first search and God's number, and why one corner is held still;
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date: its status line (the table in `shared/`, or why not) and the tree;
- update #41's status in `docs/algorithms.md` (its row and its section, in both languages) and in `docs/next-game-options.md` (its row, and the 3D note, which can now say the game is SVG);
- run `npm run release`, so `play/twisty-cube/index.html` exists and the hub lists the game.

Finish with a short report:

- how to run it;
- what you verified by playing;
- where you departed from the mock, and why;
- anything you could not verify or chose to leave out;
- the commit split you suggest.
