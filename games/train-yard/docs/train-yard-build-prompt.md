<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the train yard game (Little Train Yard · 火车排排队) from the approved UI mock

## What we're making and why

Build the next game in this repo: the classic railway shunting puzzle, told as a toy train yard. Carriages wait on a track. A dead-end siding runs off to one side. An engine waits by the platform, and a dotted picture behind it shows the order the carriages must join it in. Each tap moves one carriage: the front waiting carriage rolls into the siding, or the siding's carriage nearest the way out rolls out and couples onto the train. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #22, "Train yard".)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the shunting but what it teaches: **a dead-end siding is a stack. The last carriage in is the first one out, so some orders can't be made at all.** Three carriages can leave in 6 orders, and the yard can make only 5 of them. Four carriages can make 14 of the 24 orders. A child should come away having found an impossible train and being able to say why, not having been told that stacks exist.

Four things in the game carry the lesson:

- **Stuck.** When the carriage the train needs next is in the siding with another carriage in front of it, the yard is stuck, and the card says exactly that: "The train needs the yellow carriage, but the blue one is in front of it." This is where "last in, first out" is felt.
- **"Can't be done?"** From level 4, a big button in the dock lets the child claim that the picture can't be made. On a level where it can be made, the hedgehog says so kindly and nothing else happens. On a level where it can't, the child is right, and the game shows why. Proving something impossible is the win on those levels. The button is introduced on a level whose train *can* be made, so pressing it is never the answer by itself.
- **The bridges.** Every carriage goes into the siding and comes out again. Drawn as a row of moves, with a bridge joining each carriage's "in" to its "out", the bridges of a made train sit inside each other and never cross, like brackets. The win card shows them. On an impossible train, the "You're right!" card shows that the bridges would have to cross. This is the bracket-matching side of stacks.
- **The map.** After a win, every way to shunt the carriages is drawn as a tree: from the start on the left, each move branches out to the right, and every branch ends in a finished train. Three carriages make 22 moments and 5 trains. The 6th order sits apart, and no line leads to it.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has four built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`) and Shy Dragons (`n-queens`). Several others have briefs or mocks only (`wumpus-world`, `grid-world`, `blocks-world`, `dining-philosophers`, `coin-change`); check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. This game has two close relatives, so read their READMEs and source first:

- **Turtle Tower** uses the shared breadth-first search behind its hints and map, and has the cards, captions and hint stages this game copies.
- **Shy Dragons** has no stars, because there is no "fewest" in its puzzle, and draws its map as a tree. This game is the same on both counts.

Don't import from either; copy what you need.

`games/train-yard/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and one message slot for captions and cards. The mock nav at the top is not part of the game. Keys 1 to 7 switch screens, and the hash takes a screen and language (`#stuck-en`), plus `-h1` or `-h2` for a hint stage (`#start-zh-h2`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 4, 3 carriages. Red, yellow and blue wait on the bottom-right track, red at the front. The siding is empty. The dotted picture behind the engine reads yellow, red, blue from the engine back. The hedgehog stands by the points lever, and the first caption is up. **Playable**, with the real rules. |
| 2 | Shunting | Move 3: red in the siding, yellow on the train, blue waiting. All three tracks are in use. Playable. |
| 3 | Oops | Move 1. The child tapped red in the siding, but the picture wants yellow first. Red rolled partway up the curve and stopped with a "!", and yellow's dotted slot glows. The card says "Not yet!" and has Roll it back. Playable once the card is dismissed. |
| 4 | Stuck | Move 3: all three carriages in the siding, yellow behind blue. A dashed coral ring marks them, yellow's passenger looks worried, and the card says "Stuck!" with Undo. Playable. |
| 5 | Can't be done | Level 5, whose picture (blue, red, yellow) can't be made. Blue is on the train, and red and yellow are in the siding. The button is on (yellow), the hedgehog cheers, and the card says "You're right!" with the bridges crossing and the reason. Static. |
| 6 | Win | Level 4 done: the full train, confetti, the hedgehog waving a flag. The card sits on the left over the empty siding: 6 moves, the bridges, See the map and Next level. |
| 7 | Map | The tree for 3 carriages: 22 moments, the 6-move path to yellow, red, blue, and the 6th train apart, with a dotted dead-end line and "Red is stuck behind yellow". |

The mock is generated by the script at the bottom of the file:

- **The drawings** are functions that return SVG strings:
  - `carriage(id, u, mood)` draws a carriage with its origin at rail level, centre; `passenger(id, r, mood)` draws the animal in its window, with the moods `''`, `'happy'`, `'worried'` and `'oof'` (from `eyesMouth`);
  - `ghostCar` draws a slot of the dotted picture, and `engine(u)` the engine;
  - `hedgehog(mood, bust)` takes the moods `''`, `'happy'`, `'worried'` and `'think'`, and draws head and shoulders only for cards when `bust` is set;
  - `buildTracks` draws the ballast, sleepers and rails along the five track pieces; `archesSVG` draws the bridges; `yardTile` and `trainTile` draw the map's pictures; then `confetti`.

  The background (sky, hills, station, platform, lamp, buffer stop, points lever, the tunnel hill, flowers) is inline markup in the scene `<svg>`. Copy all of it into `src/art/` as your starting point, and regroup the parts so they can be animated: the hedgehog's eyes, arms and flag, the wheels, the points lever, the smoke.
- **Motion along the track** is in `bez`, `line`, `route`, `pushRoute`, `popRoute` and `animate`. A carriage follows the rails, curves included, tilting with them. Keep that idea; how you implement it is up to you.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the changes under "Words and language".
- **The rules, solver, hints and map** come from a small sketch in the mock: `nexts`, `solve`, `levelImpossible`, `stuckInfo`, `witness`, `wouldMoves`, `hintInfo` and `renderMap`. Treat that code as a sketch. Write the real logic module, with tests, as described below.

The mock was rendered and checked in Chrome at 1280×800, 1024×768, 768×1024, 390×844 and 844×390, in both languages. A script drove its playable screens through:

- a blocked tap and its OK;
- "Not yet!", rolled back with Escape;
- getting stuck, and Undo from the card;
- "It can be done!" on a level whose train can be made;
- a full 6-move win, then the map and back;
- following the second-stage hint to a win;
- keyboard-only play in Chinese;
- reduced motion with a chain of undos.

A copy with 4 carriages on level 4 was also rendered at 1280×800, to check that 4 carriages fit every track. The mock itself never shows 4.

Positions and sizes are a reasonable starting point. The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. When your own screenshots show something that looks wrong, fix it.

## The rules

- The yard has three tracks:
  - the **waiting track** (bottom right), where the carriages arrive, front first;
  - the **siding** (left), a dead end with a buffer stop and one way in and out;
  - the **train** (top right), built behind the engine, from the engine back.
- There are two moves:
  - **in:** the front waiting carriage rolls into the siding, in front of any carriages already there;
  - **out:** the siding carriage nearest the way out rolls out and couples onto the back of the train.
- There are no other moves. There is no straight-through track from the waiting track to the train, carriages never go back to the waiting track, and nothing comes off the train. Undo is not a move.
- **Out is refused unless the carriage is the next one in the picture** ("Not yet!"). A refused out isn't counted.
- You win when the train matches the picture. Every carriage goes in once and out once, so a made train always takes exactly 2 moves per carriage, and each picture can be made in only one way. There is no "fewest", so there are **no stars**.
- **Stuck:** the next carriage in the picture is in the siding, but not nearest the way out. Because of the "Not yet!" rule, on a level whose picture can be made, this is exactly when the level can no longer be finished from where the child is. A test must prove it.
- **Which pictures can be made.** A picture can't be made exactly when it has three carriages *a*, *b* and *c* such that:
  - the picture wants *a*, then *b*, then *c*;
  - but they arrived in the order *b*, *c*, *a*.

  For *a* to go out first, *b* and *c* must both be waiting in the siding, with *c* in front of *b*, so *b* can never leave before *c*. These three carriages are **the reason**, and the "You're right!" card puts it into words. 2 carriages can make 2 of 2 orders, 3 can make 5 of 6, 4 can make 14 of 24, and 5 can make 42 of 120.
- **Every way to shunt**, ignoring the picture, forms a tree, because each moment can be reached in only one way. It has 8 moments for 2 carriages, 22 for 3 and 64 for 4.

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

The game lives in `games/train-yard/` and builds to `play/train-yard/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **The carriages** are seen from the side: a rounded body in the carriage's colour, a darker roof, a light stripe, two small side windows, and one big window with a passenger looking out. **Each carriage is named by its colour, and its passenger tells it apart without colour vision:** red has a fox, yellow a chick, blue a bunny, green a bear. The passengers are where the feelings are:
  - worried when their carriage is buried;
  - "oof" when it's refused or blocking;
  - happy once it's on the train.

  The passengers are never named on screen.
- **The engine** is an indigo steam engine facing right, with a brass dome and bands, a red buffer beam and a lamp. Smoke puffs from its chimney. **It has no face**, on purpose: that keeps clear of a well-known TV engine, and the passengers and the hedgehog do the feeling.
- **The hedgehog (小刺猬)** runs the yard. It wears a navy cap with a brass badge and a whistle on a red cord, and stands at the bottom left by the points lever. It is the child's companion, not a teacher. Its moods are:
  - idle: breathing and blinking;
  - happy: jumping and waving a green flag, on a win or a correct claim;
  - worried: paws at its cheeks and a sweat drop, on "Not yet!" and "Stuck!";
  - think: a paw at its chin and dots rising, on "It can be done!".

  Like Frog in Turtle Tower, it has no name beyond "the hedgehog".
- The child has no character of their own.

### How it plays

- **One tap, one move.** Tap the front waiting carriage, and it rolls in. Tap the siding carriage nearest the way out, and it rolls out. Each carriage has only one place it can go, so unlike Turtle Tower there is no lift-then-drop step.
- **Moving.** The carriage rolls along the rails and round the curve, tilting with it. When the front carriage goes in, the rest of the waiting line rolls up by one.
- **Taps that can't do anything:**
  - A waiting carriage behind the front, or a siding carriage behind the one nearest the way out, shakes. The "It's blocked!" card names the carriage that can move from there: "The red carriage is in front of it. Only the one nearest the way out can go." in the siding, or "…Only the front one can go." on the waiting track. **OK** closes it. Nothing is counted.
  - A carriage already on the train gives a small happy bounce, and nothing else.
  - Taps while something is moving are ignored.
- **The dotted picture** stands on the train's track behind the engine: one dashed outline per carriage, filled faintly with its colour, with its passenger faint in the window. The next slot to fill has marching dashes. A coupled carriage covers its slot.
- **Top bar.** The game's logo (the engine) and name on the left. The move counter in the middle, with a carriage icon. The 简体中文/English toggle, the sound button and River Crossing's full-screen button on the right. The mock leaves out the full-screen button; add it as in River Crossing, hidden where the browser can't do it.
- **Dock.** Undo and Restart on the left, Hint on the right. The centre holds **Can't be done?** from level 4 on, and is empty before that. On phones the buttons are icon-only, as in the mock.
- **The counter** counts moves so far. Undo takes back the last move, and the counter goes down with it. Restart starts the level again.
- **Captions.** On level 1, the message slot teaches the control: "Tap a carriage to move it. Make the train look like the dotted picture!". From level 2, the slot stays empty unless there is a hint or a card. (The mock shows the caption on level 4 only to show it.)

### Not yet

The refused out is the most common mistake, and the gentlest:

1. The carriage rolls out of the siding and partway up the curve, then stops and shakes. Its passenger goes "oof", a "!" badge appears over it, and the next dotted slot turns yellow with marching dashes. The hedgehog looks worried.
2. The card is coral and dashed. It pictures the carriage ≠ the dotted slot, says "Not yet!", and adds "The dotted picture says the yellow carriage goes next." Its button is **Roll it back**, which rolls the carriage back into the siding. Escape, or a tap anywhere in the yard, does the same; that tap does nothing else. Nothing is counted.

### Stuck

- **When it shows:** after a move, if the yard is stuck (see "The rules"). Call the carriage the train needs *n*, and the siding carriage nearest the way out *f*.
- **The scene:** a dashed coral ring marks the siding from *n* to the way out, with a "!" badge. *n*'s passenger looks worried, *f*'s goes "oof", and the hedgehog looks worried.
- **The card** pictures *n* (worried), "!", *f*, then says "Stuck!" and "The train needs the yellow carriage, but the blue one is in front of it." Its one button is **Undo**, which takes back the last move.
- While stuck, tapping a carriage moves nothing and makes the card's Undo glow. The dock's Undo and Restart work as usual.
- **On a level whose picture can't be made**, from the second time the child gets stuck, the card adds a plum line, "Can this train be made at all?", and the centre button pulses. The mock's code does this, but no screen shows it.

### Can't be done?

This is the lesson's moment, so get it right.

- **The button** is plum, with a no-entry sign and a small "?" badge, and sits in the dock's centre from level 4 on.
- **The first time level 4 opens**, a one-time hedgehog card introduces it: "Some trains can't be made at all. If you think one can't, tap Can't be done?" with **OK**. Remember that it was shown, in the progress record.
- **Pressed when the picture can be made:** the hedgehog's thinking card says "It can be done!" and "Keep trying, or tap Hint." with **OK**. Nothing else changes, and nothing is counted. If the yard was stuck, the stuck card comes back after OK. This must never feel like a penalty.
- **Pressed when it can't**, at any time, even before the first move:
  - The button turns yellow and stays on, the hedgehog cheers, and the yard stays as it is. If it is stuck, keep the coral ring, because it shows the reason.
  - **The card** shows:
    - the hedgehog's happy head, "You're right!" and "There's no way to make this train.";
    - the bridges the picture would need if carriages could leave the siding in any order, with a coral ✗ where two bridges cross, and "To make this train, the bridges would have to cross!";
    - the reason, built from *a*, *b* and *c*: "The blue carriage has to go out before red and yellow, so they wait in the siding. Yellow went in last, so it's always in front of red.";
    - **See the map**, and **Next level** (primary, when there is one).
  - This completes the level, exactly as a win does.

### Hints

Hints come from the solver, so they are right from wherever the child is. The Hint button cycles through two stages and then off, and stays on its stage across moves, as in Turtle Tower.

- **First ask:** a yellow card with a question: "Think: which carriage does the train need next? Can it get out right now?". Its picture is the next dotted slot, an arrow, the engine and a "?".
- **Second ask:** the next move of the one way to make the train. A bouncing pointer marks the carriage to tap, and its ring pulses yellow. The card says "Bring the red carriage into the siding." or "Send the yellow carriage out to the train.".
  - **When stuck** on a level whose picture can be made, the stuck card stays up and its Undo button glows.
  - **On a level whose picture can't be made**, the second ask leads toward the longest start of the picture that *can* be made (blue alone on level 5), so following hints walks the child into the stuck. Once stuck, it says "Hmm… can this train be made at all?" and the centre button glows.

### Endings

- **Winning:**
  - The last carriage couples with a bump, the passengers cheer, the engine toots with a big puff of smoke, confetti falls, and the hedgehog jumps waving its flag.
  - The train doesn't leave the screen: the card needs it in view.
- **The win card** sits on the left, over the empty siding, so the finished train stays in view beside the dotted picture (see "Layouts"). It shows:
  - the hedgehog's happy head, "All aboard!" and "Just like the dotted picture. Toot toot!";
  - the move count;
  - the child's moves as bridges, drawn in one by one, with "Every carriage went in and came out again. The bridges never cross!";
  - **See the map**, and **Next level** (primary, when there is one).

  There is no Play again: Restart in the dock does that, and each picture has only one solution anyway.
- **Progress** is saved in `localStorage` under `train-yard.progress`:
  - the levels completed (made, or proved impossible);
  - the furthest level reached;
  - whether the level 4 card has been shown.

  Completing a level unlocks the next. The game opens at the furthest level reached.

### Levels

Levels are data. Carriages are listed in arrival order, front first, and pictures from the engine back. "States" counts the yard positions reachable under the rules, and "Stuck" counts how many of those positions are stuck.

| Level | Carriages | Picture | Made? | Moves | States | Stuck | New here |
|---|---|---|---|---|---|---|---|
| 1 · In and out | red, yellow | red, yellow | yes | 4 | 6 | 1 | the control; stuck if both go in |
| 2 · Swap | red, yellow | yellow, red | yes | 4 | 5 | 0 | the siding swaps them; "Not yet!" if red goes straight back out |
| 3 · Turn it round | red, yellow, blue | blue, yellow, red | yes | 6 | 7 | 0 | the siding turns a whole train round |
| 4 · Mix | red, yellow, blue | yellow, red, blue | yes | 6 | 9 | 2 | out at the right moment; Can't be done? appears, and this train *can* be made |
| 5 · Can it be done? | red, yellow, blue | blue, red, yellow | no | none | 5 | 1 | the impossible train |
| 6 · Four | red, yellow, blue, green | yellow, blue, red, green | yes | 8 | 13 | 3 | longer bridges, more chances to bury the one you need |
| 7 · Four, or not? | red, yellow, blue, green | yellow, green, red, blue | no | none | 9 | 2 | the impossible part hides inside a longer train |

What each level is for, and the numbers your tests should hold:

1. **In and out.** The only way: in red, out red, in yellow, out yellow. Sending both in first buries red, so the stuck card comes early, on a 2-carriage yard where it is easy to see.
2. **Swap.** The only way: in red, in yellow, out yellow, out red. Nothing here can get stuck, but tapping red straight after it goes in gives "Not yet!".
3. **Turn it round.** The only way: all three in, then all three out. Nothing here can get stuck either: the level is a reward, and the bridges sit three deep.
4. **Mix** (the mock's level). The only way: in red, in yellow, out yellow, out red, in blue, out blue. The trap: sending blue in before yellow comes out buries yellow. This is the first level with Can't be done?, and its train can be made.
5. **Can it be done?** It can't. *a* is blue, *b* red and *c* yellow. The furthest the picture gets is blue on the train after 4 moves (in red, in yellow, in blue, out blue), with yellow in front of red.
6. **Four.** The only way: in red, in yellow, out yellow, in blue, out blue, out red, in green, out green.
7. **Four, or not?** It can't. *a* is green, *b* red and *c* blue. The furthest is yellow and green on the train after 6 moves (in red, in yellow, out yellow, in blue, in green, out green), with blue in front of red. Yellow can be sent out properly first, so the picture looks possible for a while.

Levels 5 and 7 must each be told apart by the solver, not by a flag: `canBeMade` in the level data is only checked against it by a test.

### The yard map

The map comes after See the map, following a win or a correct claim. It is aimed at older children and the adult next to them.

- **The tree (2 and 3 carriages)**, as in the mock:
  - Moments are laid out in columns by moves made, from the start on the left. Each moment is a small picture of the yard: the siding on the left, the waiting track at the bottom right, the train at the top right, with coloured blocks for the carriages. The finished trains in the last column are small trains with their engine.
  - The finished trains are placed in rows in the order a search finds them, trying "in" before "out". Each moment sits level with the middle of the ones that come after it.
  - Lines join each moment to the next.
- **The trains that can't be made.** With 3 carriages, the 6th train is drawn faded, in a dashed coral frame, under the pill "Can't be made". A dotted coral line runs to it from the moment it would have to come from, with a ✗ and a note:
  - That moment has the longest start of that train already on the train, and the next carriage it needs buried in the siding.
  - The note names the carriage that is buried and the one in front of it: "Red is stuck behind yellow".

  With 2 carriages, both trains can be made, so there is no ghost.
- **The tree (4 carriages):** 64 moments and 14 trains. Moments are dots, except for the start, the moments on the child's path and the moment the dead-end line starts from. Finished trains are small pictures down the right-hand side. The 10 trains that can't be made sit faded in a block with the pill "These 10 can't be made". On level 7, that level's own picture is highlighted among them, with its dead-end line. Keep the layout deterministic, with no two pictures overlapping.
- **The child's path** is a thick orange line with numbered steps. After a win, it runs from the start to the finished train, which gets the Finish pill and a star. After a claim, it is the child's moves up to the claim, ending in a dashed orange ring; it may have no steps at all.
- **A line under the title** says how to read the map, from data: "Each little picture is one moment in the yard; each line is one move. However you shunt them, 3 carriages make only 5 different trains. The 6th can't be made: no line leads to it.". With 2 carriages the second half reads "2 carriages can make both trains."; with 4, "4 carriages make only 14 of the 24 different trains."
- **The legend** sits in the dock, as in the mock: one moment in the yard, your way (with its count), other ways, can't be made. Its other button is Back.
- **Everything on the map comes from the logic module:** moments, lines, positions, the path, the ghosts, the dead-end line and its note. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is drawn in a 1200×590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges so no window shape shows bars.
  - **The yard's geometry** in the mock:
    - rails at y = 382 (the train), 482 (the siding) and 582 (the waiting track);
    - the siding's way out at x = 486, and the curves meeting the straights at x = 626;
    - the buffer stop's face at x = 48;
    - the engine's rear coupler at x = 1050, with the engine 130 units long.
  - **Carriage size** is 118 units for up to 3 carriages and 96 for 4, with carriage centres 1.08 × size + 2 apart. These numbers fit 4 carriages on every track.
  - The message slot floats top centre, over the sky. **The win card moves to the left** (`min(50%, 34rem)` wide), over the empty siding, so the finished train stays in view.
- **Phone landscape:** the HUD floats over the sky and the card moves to a side column, as in the sample.
- **Phone portrait is the weak spot.** The yard is wide, so on a 390 px phone a carriage is about 38 px wide with 3 carriages and 31 px with 4, which is too small for a 6-year-old's finger.
  - Crop the sky: the action runs from about y = 170 to 650.
  - Make each carriage's tap area its whole slot along the track and the full band between the tracks, not just its body.
  - Check it on a real phone. If 4-carriage levels are still too small to tap, show a small chip, which the child can dismiss, in the empty band above the scene: "Turn your phone sideways for bigger trains".
  - Don't shrink the yard further, and don't drop the dotted picture.

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A`, sky `#A6DCF2`. New for this game:

- **the carriages** (body, roof and outline, stripe), each with cream `#FFF8E6` windows:

  | Carriage | Body | Roof and outline | Stripe | Passenger |
  |---|---|---|---|---|
  | red | `#EC5A43` | `#B83E2B` | `#FFC2B5` | fox `#F08A3C` |
  | yellow | `#FFC93C` | `#CF970E` | `#FFF0B8` | chick `#FFE15C` |
  | blue | `#4C86E0` | `#2F62B8` | `#BCD4F7` | bunny `#F6F3FB` |
  | green | `#3DB37A` | `#25855A` | `#C3EDD5` | bear `#B07A4F` |

  The underframe and couplers are `#4A4566`, and the wheels `#3B3758` with `#C9C5E6` hubs.
- **the engine:** `#3F4FA0` (dark `#28336E`, light `#8C9BE0`); brass `#E3B341` / `#B8892A`; buffer beam and driving wheels `#D9483B`; lamp `#FFE27A`;
- **the track:** ballast `#D8CBB0`, sleepers `#8A6A4A`, rails `#7C7896` with a `#E2DFF0` highlight. The buffer stop is coral with white stripes;
- **the scenery:** grass `#ACDB91` → `#86C66C`; platform `#D6CBB3` (top `#EFE6CF`, edge `#B4A888`); station wall `#FFF1CC`, roof `#E0674C` / `#B84E37`; tunnel stone `#B9B2A0` around `#3A3557`;
- **the hedgehog:** spines `#8C5B3B` / `#6A4129`, face and belly `#F7DFBC` / `#DDB98C`, cap `#34407E` / `#232C5C`, badge and whistle `#E3B341`, cord `#C9302C`, flag `#3DB37A`;
- **claiming and thinking, plum:** `#7E6BC4` (dark `#5B4A9E`, light `#DDD5F7`), card `#F4F0FD`;
- **the bridges** take their carriage's colour, outlined in its darker shade; a crossing gets a coral ✗ in a white circle.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Little Train Yard · 火车排排队**; the folder and slug stay `train-yard`. The hedgehog is **the hedgehog · 小刺猬**. Carriages are named by colour: the red carriage 红车厢, the yellow carriage 黄车厢, the blue carriage 蓝车厢, the green carriage 绿车厢. The siding is 岔道, its way out 出口, the train 火车, and the dotted picture 虚线图.

Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

The mock's strings are your starting copy. Changes and new copy, in the same voice:

- **the reason** (replacing the mock's "has to go first", which is wrong on level 7, where yellow goes first): "The {a} carriage has to go out before {b} and {c}, so they wait in the siding. {C} went in last, so it's always in front of {b}." / "{a}车厢要比{b}和{c}先出去，|它们只好在岔道里等。|{c}后进去，|就一直挡在{b}前面。";
- **"It's blocked!" on the waiting track** (the mock only has the siding's wording): "The {d} carriage is in front of it. Only the front one can go." / "{d}车厢在它前面。|只有排在最前面的那节|才能开。";
- **level 4's card:** "Some trains can't be made at all. If you think one can't, tap Can't be done?" / "有些火车|怎么都排不出来。|觉得排不出来，|就点“排不出来？”。";
- **the map's lines** for 2 and 4 carriages, as above. In Chinese: "2 节车厢，|两种火车都排得出来。" and "4 节车厢，|24 种火车只排得出 14 种。"; the pill "These 10 can't be made" / "这 10 种排不出来";
- **the phone chip:** "Turn your phone sideways for bigger trains" / "把手机横过来，|火车会更大";
- **the announcements** under "Controls and accessibility".

Never use the words "stack", "push", "pop", "order" or "permutation" on screen; it's "the siding", "in", "out", "the dotted picture" and "train". The arches are "bridges" (小桥).

## Motion and sound

The mock has the rolling along the track (about 0.5 to 1.1 s a move, eased, longer for longer trips) and the idle loops, so some of this is in it.

- **Idle:** the hedgehog breathes and blinks; the passengers blink; smoke puffs drift from the chimney; clouds drift.
- **Moving:**
  - the carriage rolls along the rails and round the curve, tilting with it, with its wheels turning;
  - the waiting line rolls up as the front carriage leaves;
  - a carriage going in eases to a stop against the one ahead of it, or the buffer stop;
  - coupling is a small bump that jolts the train;
  - **the points lever flips** toward where the carriage is going (down to the waiting track, or up to the train), so the yard looks worked, not magic.
- **Reactions:**
  - "Not yet!": the roll, the stop, the shake and the roll back;
  - "It's blocked!": the shake;
  - "Stuck!": the marching ring and the worried faces;
  - "It can be done!": the thinking dots.
- **A correct claim:** the button flips to yellow with a pop, and the bridges draw in one by one, the crossing ✗ popping last.
- **Win:** the bump of the last carriage, the cheering passengers, the engine's toot with a big puff, the hedgehog's jump and flag, confetti, and the bridges drawing in on the card.

Respect `prefers-reduced-motion`. Keep the state changes (carriages still end where they should, instantly) and drop the decoration: the rolling, the shakes, the bounces, the puffs and the marching rings.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- **each carriage has its own note** (red lowest, then yellow, blue, green), played softly when it starts to move. When it couples, the note plays again, a little brighter, so a whole win plays as a tune;
- a soft clickety-clack while a carriage rolls, and a soft thud as it stops in the siding;
- a gentle two-note "uh-uh" for "Not yet!", and River Crossing's sung "uh-oh" for "Stuck!";
- a dull tap for "It's blocked!";
- a curious "hmm?" for "It can be done!";
- for a correct claim, a bright rising chime and a short whistle;
- for a win, the engine's two-tone whistle, then a small fanfare.

The mute button and its saved setting (`train-yard.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through every carriage not yet on the train, then the buttons. Enter or Space taps the focused carriage, which can give "Not yet!" and "It's blocked!" as a tap does.
- **←** brings the front waiting carriage in; **→** sends the siding's carriage nearest the way out out (with "Not yet!" when it isn't next). **C** presses Can't be done? on levels that have it. Escape closes a card (rolling back a "Not yet!") or the map.
- When the focused carriage joins the train, it leaves the tab order. Move focus to the siding's carriage nearest the way out if there is one, or else the front waiting carriage, as the mock does.

Each carriage's label says where it is: "Red carriage, at the front of the line", "Yellow carriage, waiting", "Blue carriage, in the siding, nearest the way out", "Red carriage, in the siding", "Yellow carriage, on the train". The scene's label includes the picture and what comes next: "The dotted picture: yellow, red, blue, from the engine back. Next: yellow.".

Announce changes in a polite live region:

- after a move: "Red carriage into the siding. 1 move." or "Yellow carriage onto the train. 3 moves. Next: red.";
- "Not yet: the dotted picture says yellow goes next.";
- "Stuck: the train needs the yellow carriage, but the blue one is in front of it.";
- and the claim results.

Don't rely on colour alone: every carriage has its passenger, every warning a "!" badge or a dashed ring, the bridges' crossing an ✗, and hint targets a pointer as well as a ring.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/train-yard/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, scene, motion along the track, cards, bridges, map, sound.

**Shared code.** Use `shared/search.ts` for every question about where the yard can go, as Turtle Tower's `solver.ts` does:

- **Playing with the picture.** Build a `Problem` over yard states, whose steps are "in" and an "out" allowed only for the picture's next carriage. Cache `distancesToGoal` per level, from the level's start. It comes back empty for a picture that can't be made: that is how the game knows. The second-ask hint picks the step whose next state is one move closer.
- **The furthest start.** On a level whose picture can't be made, use `reachable` to find the reachable state with the longest train, then a second `Problem` whose goal is that train length, for the route there.
- **The map's tree** ignores the picture and is a tree, not a graph, so enumerate it directly in this game. A test proves each moment has one parent.

Keep the train-yard rules, the reason, the bridges and the map in this game. Nothing new should go into `shared/` unless another game already needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type Car = 'R' | 'Y' | 'B' | 'G';
type Yard = {
  readonly waiting: readonly Car[];          // front first
  readonly siding: readonly Car[];           // buffer stop first; the last one is nearest the way out
  readonly train: readonly Car[];            // from the engine back
};
type Level = {
  id: number;
  cars: readonly Car[];                      // arrival order, front first
  picture: readonly Car[];                   // from the engine back
  canBeMade: boolean;                        // checked against the solver by a test
  claimButton: boolean;                      // Can't be done? is in the dock
  introCard?: boolean;                       // the one-time card about it (level 4)
};
type Move = { kind: 'in' | 'out'; car: Car };
type TapResult =
  | { kind: 'move'; move: Move; yard: Yard }
  | { kind: 'notYet'; car: Car; next: Car }
  | { kind: 'blocked'; car: Car; inFront: Car }
  | { kind: 'onTrain'; car: Car };
```

It needs, at least:

- **a tap on a carriage**, with each result above, and **the moves "in" and "out"** for the arrow keys;
- **stuck:** none, or the needed carriage *n* and the carriage in front *f*;
- **whether a picture can be made, and its reason** (*a*, *b*, *c*);
- **the moves a picture would need** if carriages could leave the siding in any order;
- **the bridges** from a list of moves (each carriage's in and out), and which bridges cross;
- through the shared search: whether the level can still be finished, how many moves are left, the next move, and the furthest start on an impossible level;
- **the hints** for both stages: the next carriage; the move, the undo, or the question;
- **a claim**: right, or "it can be done";
- **progress**, with saving;
- **the map:** the tree for 2, 3 and 4 carriages; positions; the ghosts, the dead-end moment and its note; and, from a game's history, the path.

Test the logic with Vitest. At minimum:

- **counting:**
  - 2 of 2, 5 of 6 and 14 of 24 trains can be made, and the 10 that can't for 4 carriages are exactly: red-green-yellow-blue, yellow-green-red-blue, blue-red-yellow-green, blue-red-green-yellow, blue-green-red-yellow, green-red-yellow-blue, green-red-blue-yellow, green-yellow-red-blue, green-yellow-blue-red, green-blue-red-yellow (carriages arriving red, yellow, blue, green; trains from the engine back);
  - the tree has 8, 22 and 64 moments, with 1, 1, 2, 2, 2 / 1, 1, 2, 3, 5, 5, 5 / 1, 1, 2, 3, 6, 9, 14, 14, 14 per column, and every moment but the start has exactly one parent;
- **the reason agrees with the search** on every picture of 2, 3 and 4 carriages (and 5, 42 of 120, if it runs fast);
- **every level's numbers** as in "Levels": whether its train can be made, its one way, and its states and stuck counts (6/1, 5/0, 7/0, 9/2, 5/1, 13/3, 9/2). Also that `canBeMade` matches the solver;
- **the rules:**
  - out refused for a carriage that isn't next, naming the next one, and not counted;
  - a blocked tap names the carriage that can move from there;
  - a tap on the train does nothing;
  - nothing can move from the train or back to the waiting track;
- **stuck:** on every reachable state of every level whose picture can be made, the yard is stuck exactly when the level can't be finished from there;
- **hints:**
  - from every reachable state that isn't stuck, on every level whose picture can be made, the second ask's move leaves one move fewer;
  - stuck gives "undo";
  - on levels 5 and 7, following the second ask from the start ends stuck, with blue on the train (level 5) or yellow and green (level 7);
- **reasons:** level 5 gives *a* blue, *b* red, *c* yellow; level 7 gives *a* green, *b* red, *c* blue;
- **bridges:**
  - the moves of every train that can be made give bridges that never cross;
  - for every picture that can't be made, the moves it would need give at least one crossing;
  - on level 5, the red and yellow bridges cross;
- **the map:**
  - level 4's path is the mock's 6 steps;
  - the 3-carriage ghost is blue, red, yellow, and its dead-end moment has blue on the train and red and yellow in the siding, with the note "Red is stuck behind yellow";
  - level 7's dead-end moment has yellow and green on the train and red and blue in the siding;
  - the 4-carriage layout is deterministic and keeps pictures from overlapping;
- **progress:** a win and a correct claim both complete a level and unlock the next; progress, including the level 4 card, survives a save and load.

### Changes from the mock

- The mock shows the caption on level 4. Show it on level 1 only.
- The mock's second-ask hint on an impossible level asks the question straight away. Lead toward the furthest start first, as under "Hints".
- The mock's reason says "has to go first". Use "has to go out before", as under "Words and language".
- The mock's "It's blocked!" card uses the siding's wording on the waiting track too. Use the waiting track's own line there.
- The mock's map is fixed to level 4: its path, and the ghost for the 3-carriage orders. Work out the path from the game's history and the rest from the level. The 2- and 4-carriage maps, and the map after a claim, are not in the mock.
- The mock never shows 4 carriages.
- Not in the mock at all: the level 4 card; the stuck nudge on impossible levels (its code is there, but no screen shows it); progress; the full-screen button; the arrow and C keys; the live region; the points lever moving; the phone chip.
- The mock's win card sends Next level to screen 5. Make it go to the next level.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Little Train Yard · 火车排排队` and the description as English then Chinese, so the hub picks them up. Settings are saved under `train-yard.<name>`, except the shared language. Games never import from each other.

**Don't commit.** Leave all changes uncommitted. When you are done, suggest how to split the work into commits (for example: the logic and its tests; the game; the README and repo docs; the release build) with a message for each, and leave committing to the user.

## Out of scope

- A straight-through track from the waiting track to the train. It changes nothing about which trains can be made, and it makes the lesson muddier.
- Moving carriages back to the waiting track, or off the train.
- Two sidings, which can make more orders, or a loop that works first in, first out (a queue). Both are good later levels for contrast.
- A free "make every train you can" level that collects the 5 trains in an album. It is a good later idea.
- More than 4 carriages: 5 make 42 of 120 trains, too many to draw for a child.
- Accounts, saving progress to a server, leaderboards, or a level-select screen.
- Stars, a timer, faces on the engine, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level to its end: wins on levels 1–4 and 6, correct claims on 5 and 7;
- the cards:
  - "Not yet!" with Roll it back, with Escape, and with a tap in the yard;
  - "It's blocked!" on the waiting track and in the siding;
  - "Stuck!" and its Undo, and tapping while stuck;
  - the stuck nudge on levels 5 and 7 from the second time;
  - "It can be done!" on levels 4 and 6, including while stuck;
  - the level 4 card, once only;
- both hint stages from the start and from a stuck yard, and following the second ask on levels 5 and 7 into the stuck;
- the map after wins at 2, 3 and 4 carriages, and after claims on levels 5 and 7, with and without moves made;
- undo, restart, a level unlocking, progress surviving a reload, the language toggle both ways, mute and full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, checking the 4-carriage tap targets on a phone held upright. Do it once with the keyboard only, and once with reduced motion on.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/train-yard/README.md` in the same shape as the other games' (how to play, the levels, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date (its status line, the tree, and `shared/search.ts`'s list of users);
- run `npm run release`, so `play/train-yard/index.html` exists and the hub lists the game.

Finish with a short report:

- how to run it;
- what you verified by playing;
- where you departed from the mock, and why;
- anything you could not verify or chose to leave out;
- the commit split you suggest.
