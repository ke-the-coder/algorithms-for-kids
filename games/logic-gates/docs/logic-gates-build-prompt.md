<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the logic gates game (Light the Lamp · 点亮台灯) from the UI mock

## What we're making and why

Build the next game in this repo: logic gates, told as one evening in the home of Mimi, a little mouse. In every room something should light up at the right moments: the porch lamp when Grandpa Hedgehog comes in the dark, the light inside the toy cupboard, baby Peanut's night light, Mimi's desk lamp at bedtime. Under the floor of each room is a wiring board. The switches' wires come in at the bottom and climb through a few empty **spots** to the lamp at the top. The child fills the spots with three pieces from a toolbox: **AND** (on only when both wires coming in are on), **OR** (on when either is) and **NOT** (flips its one wire). Then the child flips the switches to see what the lamp does. **Mimi's wish card** lists every way the switches can be set and says, for each, whether she wants the lamp on. The child wins when the lamp is right every way. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #33, "Light the lamp". [algorithms.md](../../../docs/algorithms.md) explains it under "#33 Light the lamp".)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the wiring but what it teaches: **a few simple pieces, combined, can make a lamp do anything you can describe, and you only know a circuit is right when you have tried every way.** For the adult, that is Boolean logic and the truth table. The last level adds abstraction: a circuit the child built becomes a single new piece, and two pieces can count, which is how computers add. A child should come away having felt both, not having been told them.

Four things carry the lesson:

- **Right one way is not right.** The obvious circuit for the two-way switch (OR everywhere) works three ways out of four: the lamp won't go off from bed. On every level the tempting circuits are right most of the time. The wish card shows a ✓ or ✗ for each way as it is tried, and **Try every way** flips the switches through all of them, one at a time, then goes back to the first wrong one. So checking every way becomes a habit, not a rule.
- **What the lamp does is the only thing that matters.** On the bedtime level, sixteen circuits fill the four spots, but the lamp can only do six different things. Four different circuits all behave like one OR. The map lays this out after a level: every circuit, grouped by what the lamp does, with the child's tries numbered.
- **NOT changes everything.** "Not both" is the idea the bedtime circuit needs, and NOT is the only piece that can say it. Level 3 introduces NOT on a level where it has to go on the right wire, and level 4 needs it in the middle of the circuit.
- **A circuit becomes a piece.** After bedtime, the child's circuit shrinks into a new gold piece, XOR ("just one on"). On the last level, XOR and one AND light two lamps, "2" and "1", that count the cheese on Mimi's plates: 0, 1, 1, 2. The map's "It can add!" view shows it step by step.

The child makes every choice. There is no auto-play and no "show me the circuit" button. The hint gives one question, then one piece for one spot.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has eleven built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`), Shy Dragons (`n-queens`), Treasure Cave (`wumpus-world`), Little Train Yard (`train-yard`), Elephant Shop (`coin-change`), Lantern Bridge (`bridge-and-torch`), Little Crane (`blocks-world`), Icy Pond (`grid-world`) and Say Cheese! (`sliding-puzzle`). A few other folders hold only design docs (a brief, a mock). Check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then read these relatives' READMEs and source:

- **Icy Pond** (`grid-world`) is the closest in code shape. It was built from a mock with the same layout: a HUD, the scene, a dock, and a side column holding the message slot over a panel, placed from the scene's position on screen. Its result card, with your score in a bar beside the best, is the model for this one.
- **Turtle Tower** (`tower-of-hanoi`) has the two-stage hints and a map built on the solver. Its **Frog's trick**, where something the child did by hand becomes one move, is the nearest relative of the XOR piece.
- **Little Crane** (`blocks-world`) has "tap a thing, then tap where it goes", with the places it could go outlined.
- **River Crossing** has the full-screen button; copy it from there.

Don't import from any of them; copy what you need.

`games/logic-gates/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

### The mock

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html), with Icy Pond's side column. The mock nav at the top is not part of the game. It is drawn on **level 4 only** (Bedtime). Keys 1 to 6 switch screens. The hash takes a screen and a language (`#oops-en`), plus `-h1` or `-h2` for a hint stage (`#hint-zh-h2`). On the map, `-b` opens the "It can add!" view and `-s3` opens step 3 (`#map-en-b-s3`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 4 at night. Mimi's bedroom: the door with its switch on the left, the bed, and the desk lamp on the bedside table, with the switch by the bed on the right. The room is dark. Under the floor, the wiring board: the door wire and the bed wire come in at the bottom, the bed wire hopping over the door wire, and climb through four spots (three square ones marked "?", and a round one with a dashed ring) to the lamp's wire at the top. Mimi stands at the door. The caption: "Mimi wants to switch the lamp on and off from the door, and from bed too. Take pieces from the toolbox and put them in the spots marked “?”." The side panel holds Mimi's wish card (four ways, each with two mini switches, the wish bulb, and "?" for yours) and the toolbox (AND, OR and NOT, each with its meaning). **Playable** with the real rules: pick and place, take out, both switches, wish-card rows, Try every way, Undo, both hint stages and the finish. |
| 2 | Pick a piece | OR is in the bottom-left spot and AND is picked: its toolbox button is pressed and the square spots glow. The caption explains AND. Playable. |
| 3 | Oops | The tempting circuit, OR in all three square spots, after Try every way. It was right three ways and wrong one way: both switches on. The switches have gone back to that way. The lamp is on, Mimi is in bed with an "oops" face and a "too bright" bubble, and the caption says "Oops! Mimi switched off from bed, but the lamp is still on. Too bright to sleep!". The wish card shows ✓ ✓ ✗ ✓. Playable. |
| 4 | Hint | Tab 3 plus the first hint: the wrong row on the wish card glows, and the hint card asks what the lamp does that way. `-h2` gives the second hint, "Put AND in the bottom-right spot: it’s on only when both switches are on.", with the spot glowing and the toolbox's AND marked ready. Playable. |
| 5 | It works | OR everywhere first, then the three changes the hints lead to: 6 changes in all. Every way is ✓. The run ended with lights out: Mimi asleep in bed with drifting Zs, and confetti with little bulbs in it. The card: two lit bulbs out of three, "Mimi can sleep!", "The lamp is right all four ways.", the bars "Your pieces 6 · Fewest 4", "4 pieces are enough. Try again?", and Try again, See the map, Next level. |
| 6 | Map | "Every way to fill the spots" (16 circuits) for the same game. Six bands, one per thing the lamp can do. Each band shows its four bulbs (wrong ones ringed in coral dashes), its name ("Mimi’s wish", "On if either is on (like OR)", "On only if both are on (like AND)", "Never on", "Always on", "Back to front") with "n ways", and its circuits as small chips. The four circuits the child tried carry numbered badges. Below: steps from Start to try 4, Play, and the step's note. `-b` switches to "It can add!": the bedtime circuit as a box lighting a "1" lamp, a new AND lighting a "2" lamp, both switches with a piece of cheese when on, and a sum, "1 + 1 = 2", stepped through 0, 1, 1, 2. The legend is in the dock. |

The mock was rendered in Chrome at 1280×800 in both languages, and at 844×390 and 600×1000, and checked by eye. A script played it with the real handlers: OR into the bottom-left spot, AND into the bottom-right, NOT refused at the top spot, NOT into the round spot, AND into the top spot, then Try every way, which reached the finish with 4 pieces and 3 bulbs. Every other handler was run as well, with no errors. Narrow phones (390 px wide) and tablets held upright were not checked. The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. Known problems to fix rather than copy:

- **The map is sized for level 4:** six bands of up to four chips, with `miniCircuit` drawing level 4's board. Level 3 has eight bands, level 2's ways are eight bulbs wide, and level 5's map is a grid (see "The map").
- **Mimi, her bubble and the room are level 4's.** `MIMI`, `ROW_AT` and the bubble's offsets only know the door and the bed. Each room needs its own places and reactions (see "Mimi's house").
- **Phone landscape.** At 844×390 the wish card and the toolbox don't both fit, and the panel scrolls. Make the panel compact there (see "Layouts"). Level 2's eight ways make this worse.
- **The first hint says "Tap the glowing row"** even when the switches already show that way, as on tab 4 after Try every way. Then it should say "Look at the glowing row".
- **The finish has two restart buttons.** At the end the dock's main button becomes Play again, which does the same as the card's Try again. Drop the dock's: at the end the middle of the dock is empty.
- **The keys D and B** are level 4's switches. Use number keys for the switches instead (see "Controls and accessibility").
- **There is no full-screen button.** Add River Crossing's.

When your own screenshots show something else that looks wrong, fix it.

How the mock is put together:

- **The drawings** are functions that return SVG strings:
  - `gatePath` and `pieceSvg(piece, on, label)` (the pieces, pointing up: wires in at the bottom, out at the top, with a glow when their output is on);
  - `cable(path, on)` (a wire: grey when off, yellow with marching sparks when on), `plug` (a branch dot);
  - `switchSvg(on, icon)` with its badge (`doorIcon`, `bedIcon`, `badge`), and the panel's `miniSw` and `miniBulb` (`bulbArt`);
  - `mimiSvg(face, pose)`, with faces `''`, `'happy'`, `'oops'` and `'sleep'` and poses `'stand'` and `'cheer'`; `bubbleSvg('bright' | 'dark')`;
  - `lampSvg(on)`, `cheese`, `confetti`;
  - `buildDefs` (the pieces, Mimi, the badges and the logo as symbols), `buildRoom` (the wall, the window with the night sky, the door, the bedside table, the floor, and under it the beams and the wiring board) and `buildGlow` (the lamp's light).

  Copy these into `src/art/` as your starting point. Regroup the parts so they can be animated: Mimi's ears, eyes, tail and arms; the switch's knob; each wire's spark layer; the lamp's shade and glow.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the additions under "Captions" and "Words and language".
- **The rules, hints and map** are a small sketch:
  - `gate`, `evalC`, `complete`, `ckey`/`fromKey`, `pattern`, `rightCount`, `rowOf`, `fits`;
  - `ALL`, `GROUPS` and `SOLS` (every circuit, grouped by what the lamp does, and the one right circuit);
  - `nextFix` (the second hint), `liveCheck` (checking the way the switches show), `won`, `mode` (`'build'`, `'test'` or `'done'`) and `stars`;
  - `hintInfo`, `renderMapA`, `renderMapB`.

  `WIRE`, `SPOT`, `SW`, `LAMP` and `ROWS` hold level 4's data. Write the real logic module, with tests, as described below.

## The rules

- A level has **inputs** (switches, or things that act like them: the dark, a doormat, cupboard doors, plates), **spots**, and one lamp (two on level 5). Each spot takes wires from inputs or from spots below it. The last spot's wire goes to the lamp.
- **Square spots** have two wires coming in. They take AND or OR (and XOR, on level 5). An empty square spot passes nothing on, so a lamp above it stays dark and nothing can be checked.
- **Round spots** sit on a single wire. They take NOT, or stay empty: an empty round spot passes its wire straight through.
- **The pieces:** AND is on when both wires coming in are on; OR when either is; NOT when its wire is off; XOR when exactly one is.
- **A circuit is complete** when every square spot has a piece.
- **A way** is one setting of all the inputs. A level with two inputs has 4 ways, and one with three has 8. **Mimi's wish card** lists every way, in an order where each way differs from the next by one input (Gray order), so stepping through them flips one switch at a time. For each way the card says whether Mimi wants the lamp on.
- **Checking:** whenever the circuit is complete, the way the switches show right now is checked, and the card shows the lamp's answer with ✓ or ✗. Any change to the board clears every check. The ways can be checked by flipping switches, by tapping rows on the wish card, or with Try every way.
- **It works** when every way has been checked on the current circuit and every one matched. The level ends there.
- **The counter** counts changes to the board: placing a piece, swapping one for another, and taking one out each count one. **Undo** takes back the last change, any number of times, and the counter goes down with it. Flipping switches never counts.
- **Each level has exactly one right circuit.** Its pieces are **the fewest**: 1, 2, 2, 4 and 2 on levels 1 to 5.
- **Stars** (bulbs): 3 for using no more changes than the fewest, 2 for up to twice the fewest, otherwise 1.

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

The game lives in `games/logic-gates/` and builds to `play/logic-gates/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **Mimi (米米)** is a lilac-grey mouse with pink ears, in blue pyjamas with white dots and a blue nightcap with a yellow pompom, as in the mock. She is cheerful and a little impatient for things to work. Faces: idle (blinking), happy (cheering when the lamp does what she wanted), "oops" (round eyes, little "o" mouth, with a bubble saying what went wrong) and asleep. She is the one whose wishes the child is wiring.
- **Grandpa Hedgehog (刺猬爷爷)**, on level 1: an old hedgehog with brown spines, a cream face, round glasses and a walking stick. He comes up the path at dusk and stands on the doormat.
- **Peanut (花生)**, on level 3: Mimi's baby brother, a smaller mouse in a pale-yellow sleepsuit. When he isn't in his cot, Mimi is holding him.
- All three must read as generic cartoon animals and resemble no known character.
- The child has no character of their own: they wire the house for Mimi.

### Mimi's house

Each level is a room in Mimi's house, through one evening and the next morning. Everything is drawn in a 1200×590 space, as in the mock: the room above the floor line (y = 254) and the wiring board below it (x 22 to 792, y 262 to 584). The side column covers the rest, from x = 808.

- **The room** shows what the inputs mean and what the lamp is for. Flipping an input changes the room: night falls, a door swings open, Peanut goes into his cot, cheese appears on a plate.
- **Inputs** all look like the mock's switches: a cream switch plate with a knob that slides up (on, yellow with a glow) or down (off, grey), with a round badge above it showing what it is. One control to learn, on every level. The same badge appears on the board where the input's wire comes in.
- **The lamp** glows when on, and the room's light follows it where that makes sense (the bedroom is dark until the lamp is on, as in the mock).
- **The board** is the mock's: cream with a dot pattern, edged in tan, with screws at the corners, under brown floor beams. Wires are drawn as in the mock and routed by hand, square corners only, at most one hop per level where two wires must cross. A wire glows yellow with marching sparks when it carries power. An empty round spot shows its wire passing through.
- **Spots**: square ones are a dashed rounded rectangle with a big "?"; round ones are a dashed circle. Pieces sit in them pointing up.
- **Mimi's place and reactions** are per level. She stands where the action is and walks there when an input changes. When the circuit is complete she reacts to the way shown: happy if the lamp is right, "oops" with a bubble if not (a lit bulb when the lamp is on and shouldn't be, a dark "?" when it's off and shouldn't be). With the circuit incomplete, she just waits.

The rooms:

1. **Porch lamp · 门廊灯.** The front porch, with the front door, a doormat, and the porch lamp beside the door. Inputs: **the dark** (moon badge; on means night: the sky goes from blue with a sun to deep blue with a moon and stars) and **the doormat** (mat badge; on means Grandpa Hedgehog is standing on it). Mimi looks out of the window by the door. Grandpa walks up the path and onto the mat, or back off it. When the level is won, the lamp lights, Grandpa waves, and Mimi opens the door.
2. **Toy cupboard · 玩具柜.** Mimi's playroom, with a tall toy cupboard with three doors and a light inside. Inputs: **the left door**, **the middle door** and **the right door** (badges of a little cupboard door with an arrow, left, middle and right; on means open). Each door swings open or shut. Inside, toys on the shelves are dim or lit. Mimi stands in front of the cupboard. When won, she pulls out a teddy and hugs it.
3. **Night light · 小夜灯.** The nursery: Peanut's cot, the big ceiling light, and a small moon-shaped night light by the cot. Inputs: **the big light** (ceiling-lamp badge; on means the big light is on, and the room is bright) and **the cot** (cot badge; on means Peanut is in it). With the cot off, Mimi holds Peanut; with it on, she lays him in the cot. When won, Peanut yawns and falls asleep under the night light.
4. **Bedtime · 睡觉啦.** Mimi's bedroom, the mock's level: the door switch and the bed switch. Mimi walks to the switch that was flipped. Try every way puts her where each way happens in her evening: she comes in, switches on at the door, gets into bed, switches off from bed, switches on from bed (the mock's `ROW_AT`). When won, the run ends with lights out and Mimi asleep.
5. **Counting cheese · 数奶酪.** The kitchen the next morning, sunny. Breakfast table with two plates. On the wall, a little sign with two lamps labelled **"2"** (left) and **"1"** (right). Inputs: **the left plate** and **the right plate** (plate badges; on means a piece of cheese is on the plate). Mimi sits at the table. When won, she eats the cheese and the lamps go out.

### The pieces

- **AND · 与** (blue, the D shape), **OR · 或** (teal, the curved shield), **NOT · 非** (purple, a triangle with a circle at its tip, in a round frame), as drawn in the mock. Each shows its label, and in the toolbox its meaning: "both on", "either on", "flips it" / "两个都开", "有一个开", "反过来".
- **XOR · 异或** (gold): the OR shape with a second curved line behind it, the real symbol. Meaning: "just one on" / "只开一个". It appears on level 5 only, after the reveal (see "Endings"). Its label is in ink, not white, because white is too faint on gold.
- **The toolbox** per level: AND and OR on levels 1 and 2; AND, OR and NOT on levels 3 and 4; AND, OR and XOR on level 5 (no round spots there, so no NOT). A piece new on this level (NOT on level 3, XOR on level 5) carries a small "New!" tag until it's first placed.

### How it plays

- **Pick, then tap.** Tap a piece in the toolbox to pick it: its button is pressed and every spot it fits glows (the square spots for AND, OR and XOR, the round ones for NOT). Tap a glowing spot to put it there; the piece pops in. Putting a piece in a spot that already has one swaps it. Tapping the picked piece again, or Escape, puts it back.
- **A spot it doesn't fit** gets a friendly shake and a caption: "NOT has only one wire coming in, so it doesn’t fit here. Try the round spot." or "AND and OR have two wires coming in, so they don’t fit the round spot." Nothing is counted.
- **Tap a filled spot** with nothing picked to take its piece out (it hops back to the toolbox). Tap an empty spot with nothing picked: "Take a piece from the toolbox first, then tap the spot."
- **Flip a switch** by tapping it. Power flows up the board at once: wires carrying power glow, and the pieces whose output is on glow. When the circuit is complete, the lamp answers and that way is checked.
- **The wish card** is in the side panel: its title, "Mimi’s wish" with her portrait; a header with each input's badge, then "Wish" and "Yours"; then one row per way, each with a mini switch per input, an arrow, the wish bulb, your bulb ("?" until checked) and a ✓ or ✗. The row for the switches' current way is pressed. Tapping a row sets every switch to that way. On level 5, a little cheese sits beside each mini switch that's on, and the wish and yours each show the two bulbs, "2" and "1", with the number they make in small type.
- **Try every way** (the big orange button in the dock) sets the switches to each way in card order, about 0.9 s per way (0.6 s on level 2, which has eight), checking each. When the circuit is incomplete it doesn't run; the caption says "Some spots still say “?”. Each one needs a piece." Afterwards the switches go back to the **first wrong way**, with its caption. If every way was right, the level is won, and the switches end on the level's happiest way: Grandpa on the mat in the dark (level 1), all three doors open (level 2), the big light off with Peanut in his cot (level 3), lights out from bed (level 4), and cheese on both plates (level 5).
- **Dock.** Undo on the left. **Try every way** in the middle, big and primary; while it runs it reads "Trying…" and the board can't be changed. Hint on the right. At the end the middle is empty, because the card holds the buttons. Undo is dim with nothing to undo, Hint is dim while a run is going or the level is won. On phones the side buttons are icon-only.
- **Top bar.** The game's logo and name on the left, then the level's name (hidden on narrow screens). In the middle, "Pieces" and the counter. On the right, the 简体中文/English toggle, the sound button and River Crossing's full-screen button, hidden where the browser can't do it.

### Hints

Hints come from the level's one right circuit, so they are right for wherever the child is. The Hint button cycles: first ask, second ask, then hidden. Any change (a piece, a switch, a row) clears them.

- **First ask (the question):**
  - circuit incomplete: "First put a piece in every spot marked “?”, then flip the switches and see.";
  - circuit complete and wrong: the first wrong way in card order glows on the wish card, and the hint asks "Tap the glowing row on the wish card: door on, bed on. Mimi wants the lamp off. What does yours do?" (with "Look at the glowing row…" when the switches already show that way). The way is described with each input's words (see "Words and language");
  - circuit right: "It might work already! Press Try every way to check." and Try every way pulses. Asked again, it hides.
- **Second ask (one piece):** it compares the board with the right circuit and names the first spot that differs, in the level's hint order. "Put AND in the bottom-right spot: it’s on only when both switches are on." The spot glows yellow and the piece is marked ready in the toolbox. If the spot should be empty (a round spot with a NOT it shouldn't have), it says to take the piece out, and only the spot glows. Each level's second-ask lines explain why, as the mock's `hS1` to `hS4` do (see "Levels").
- **Following the second ask** from any board reaches the right circuit, one change per hint. From the empty board, that takes exactly the fewest changes, so it earns 3 stars.

### Endings

- **It works.** The room's ending plays (see "Mimi's house"), confetti with little bulbs in it falls, and the result card pops in after a short beat.
- **The result card**, in the message slot:
  - stars as three bulbs (they light one after another);
  - the level's title line ("Mimi can sleep!") and "The lamp is right all four ways." ("all eight ways" on level 2; "The lamps are right…" on level 5);
  - **the bars:** "Your pieces" (orange, or green at 3 stars) and "Fewest" (green), each with its number;
  - **the note:** at 3 stars, the level's explanation (see "Levels"); otherwise "4 pieces are enough. Try again?" with the level's fewest ("1 piece is enough." on level 1);
  - the buttons: **Try again**, **See the map**, and **Next level** from 2 stars. The primary button is Try again below 2 stars and Next level from 2. On level 5 there is no Next level.
- **Stars:** see "The rules". 2 stars unlock the next level.
- **The XOR reveal.** When level 5 starts fresh, before its opening card, the bedtime circuit (OR, AND, NOT, AND) appears on an empty board, its four pieces slide together into a box, and the box shrinks into the gold XOR piece, which drops into the toolbox. Mimi's card then says "Look! Your bedtime circuit is one piece now."
- **Progress** (best stars per level and the furthest level reached) is saved in `localStorage` under `logic-gates.progress`. The game opens at the furthest level reached, from its start.

### Captions

- **Each level opens** with a card from Mimi (her portrait, one line, and **Let's go!** / **出发！**). It shows when the level starts fresh (opening the game, or Next level), not after Try again:
  1. "Grandpa Hedgehog is visiting tonight! I want the porch lamp on when it’s dark and he’s on the doormat." / "今晚|刺猬爷爷|要来串门！|天黑了，|他又站在|门垫上，|我就想让|门廊灯|亮起来。"
  2. "My toy cupboard is so dark! I want the light inside on whenever any door is open." / "我的玩具柜|黑乎乎的！|只要有一扇门|开着，|我就想让|里面的灯|亮起来。"
  3. "Shh, Peanut’s bedtime. When the big light is off and he’s in his cot, his night light should be on." / "嘘，|花生|该睡觉了。|大灯关了，|他又在|小床里，|小夜灯|就要亮。"
  4. "Bedtime! I want to switch my lamp on and off from the door, and from bed too." / "该睡觉啦！|我想在门口|开关台灯，|在床上|也能开关。"
  5. "Look! Your bedtime circuit is one piece now. Can two lamps count my cheese?" / "看！|你的睡觉电路|变成了|一块零件。|两盏灯|能数出|我有几块奶酪吗？"
- **Then** the level's start caption, the mock's `capStart` on level 4. The others:
  1. "Mimi wants the porch lamp on when it’s dark and Grandpa Hedgehog is on the doormat. Take a piece from the toolbox and put it in the spot marked “?”." / "米米想要：|天黑了，|刺猬爷爷|又站在门垫上，|门廊灯|就亮。|从工具箱里|拿一块零件，|放进|带“?”的空位。"
  2. "Mimi wants the cupboard light on when any door is open. Fill the spots marked “?”." / "米米想要：|只要有一扇门|开着，|柜子里的灯|就亮。|给带“?”的空位|放上零件。"
  3. "The night light should be on only when the big light is off and Peanut is in his cot. NOT is new: it flips its wire. It fits the round spots." / "小夜灯|只在|大灯关着、|花生|又在小床里的时候|亮。|新零件|非门：|把电|反过来。|它放得进|圆圆的空位。"
  5. "Each plate with cheese is one. Make the “2” lamp and the “1” lamp show how many pieces there are." / "盘子里|有一块奶酪|就算一。|让“2”灯|和“1”灯|一起|说出|一共有几块。"
- **While playing:** the mock's `capPickAND`, `capPickOR`, `capPickNOT` (and for XOR: "XOR: on when just one wire coming in is on, not both. Tap a glowing spot." / "异或门：|进来的两根电线|只有一根有电，|它才有电；|两根都有电|就不行。|点一个|发光的空位。"), `capNoFitNOT`, `capNoFit2`, `capPickFirst`, `capFill`, `capRight` and `capTesting` ("Trying every way: way {k} of {n}.").
- **A wrong way** shows that way's line in the "?" style, from the level's table (see "Levels"). The mock's `w0` to `w3` are level 4's.

### Levels

Levels are data. Positions are in the scene's 1200×590 space. Level 4 is the mock's, exactly. For the others, treat spot and input positions as a starting layout: move them if the room's picture needs it, but keep every wire clear of the spots it doesn't feed, and at most one hop (tests check this). The inputs, spots, wiring, wishes and toolboxes are settled.

Ways are written as the inputs' states in the order listed, 1 for on; wishes as 1 for "lamp on". On level 5 the wish is the pair ("2" lamp, "1" lamp).

**Level 1 · Porch lamp · 门廊灯** (2 inputs, 1 spot; AND, OR)

```
Inputs  dark  x 165   on = night             Spots  s1  square  dark, mat   505,430
        mat   x 745   on = Grandpa on mat    Lamp   porch lamp ← s1         x 505
Ways    00  10  11  01                       Hint order  s1
Wish     0   0   1   0                       Happy way   11
```

**Level 2 · Toy cupboard · 玩具柜** (3 inputs, 2 spots; AND, OR)

```
Inputs  left    x 165   on = open            Spots  s1  square  left, middle   310,470
        middle  x 455                               s2  square  s1, right      505,330
        right   x 745                        Lamp   cupboard light ← s2        x 505
Ways    000 100 110 010 011 111 101 001      Hint order  s1, s2
Wish      0   1   1   1   1   1   1   1      Happy way   111
```

**Level 3 · Night light · 小夜灯** (2 inputs, 2 round spots and 1 square; AND, OR, NOT)

```
Inputs  big  x 165   on = big light on       Spots  r1  round   big       300,480
        cot  x 745   on = Peanut in cot             r2  round   cot       710,480
                                                    s1  square  r1, r2    505,340
Ways    00  10  11  01                       Lamp   night light ← s1      x 505
Wish     0   0   0   1                       Hint order  r1, r2, s1;  happy way 01
```

**Level 4 · Bedtime · 睡觉啦** (2 inputs, 3 square spots and 1 round; AND, OR, NOT): the mock's level, unchanged.

```
Inputs  door  165,118 (switch)   bed  745,100     Spots  s1  square  door, bed   395,486
Lamp    desk lamp ← s4   695,168                         s2  square  door, bed   615,486
Ways    00  10  11  01                                   s3  round   s2          615,408
Wish     0   1   0   1                                   s4  square  s1, s3      505,318
Hint order  s1, s2, s3, s4;  happy way 11 (lights out from bed);  wires: the mock's WIRE, one hop
```

**Level 5 · Counting cheese · 数奶酪** (2 inputs, 2 square spots, 2 lamps; AND, OR, XOR)

```
Inputs  left plate   x 165   on = cheese     Spots  s1  square  left, right   395,486
        right plate  x 745                          s2  square  left, right   615,486
Lamps   "2" lamp ← s1   x 395                Wires  level 4's two bottom spots, with its hop
        "1" lamp ← s2   x 615
Ways    00  10  11  01                       Hint order  s1, s2
Wish    00  01  10  01                       Happy way   11
```

The numbers, worked out by enumerating every board ("boards" include empty spots; "circuits" are the complete ones):

| Level | Ways | Boards | Circuits | Different lamps | The right circuit | Fewest |
|---|---|---|---|---|---|---|
| 1 | 4 | 3 | 2 | 2 | s1 AND | 1 |
| 2 | 8 | 9 | 4 | 4 | s1 OR, s2 OR | 2 |
| 3 | 4 | 12 | 8 | 8 | r1 NOT, r2 empty, s1 AND | 2 |
| 4 | 4 | 54 | 16 | 6 | s1 OR, s2 AND, s3 NOT, s4 AND | 4 |
| 5 | 4 | 16 | 9 | 9 | s1 AND, s2 XOR | 2 |

How right every circuit is (ways right out of all; circuits written in spot order, "–" for an empty round spot):

- **Level 1:** AND 4/4; OR 2/4.
- **Level 2:** OR OR 8/8; AND OR 6/8; OR AND 4/8; AND AND 2/8.
- **Level 3:** NOT – AND 4/4; – – AND, – – OR, – NOT AND, NOT – OR, NOT NOT AND and NOT NOT OR 2/4 each; – NOT OR 0/4 (back to front).
- **Level 4:** the wish ×1 (OR AND NOT AND) 4/4; like OR ×4 (AND OR – OR, OR AND – OR, OR OR – AND, OR OR – OR) 3/4; never on ×3 (AND AND NOT AND, AND OR NOT AND, OR OR NOT AND) 2/4; always on ×3 (AND AND NOT OR, OR AND NOT OR, OR OR NOT OR) 2/4; like AND ×4 (AND AND – AND, AND AND – OR, AND OR – AND, OR AND – AND) 1/4; back to front ×1 (AND OR NOT OR) 0/4.
- **Level 5:** AND XOR 4/4; AND OR 3/4 (with two pieces of cheese the lamps say 3); OR XOR 2/4; the other six 1/4 (only "no cheese" is right).

What each level is for:

1. **Porch lamp** teaches the game: pick, place, flip, the wish card and Try every way. One spot, two pieces. OR is the guess that looks right ("dark, Grandpa: lamp on") and is wrong two ways out of four. A child who swaps OR for AND gets 2 stars; one who thinks first gets 3.
2. **Toy cupboard** has eight ways, so Try every way earns its keep, and spots feed spots. Every wrong circuit leaves the cupboard dark when a door is open: AND at the bottom misses 2 ways, AND on top 4, and two ANDs 6.
3. **Night light** brings NOT, and it matters which wire it goes on. Without NOT, AND lights the night light only when the big light is on too (– – AND, right 2/4). With NOT on the cot wire and OR on top, it is wrong every single way: back to front.
4. **Bedtime** is the lesson. OR everywhere is right three ways out of four and only "both switches on" catches it. The way out is "at least one, but not both", and NOT is the only piece that can say "not both". Sixteen circuits make only six lamps.
5. **Counting cheese** turns the bedtime circuit into a piece and puts it to work. AND with OR almost works, until two pieces of cheese make "3". The second lamp is worth 2: two lamps can count to 3, the way computers write numbers.

**Wrong-way lines** (one per way; write each even where no circuit on the level can get that way wrong today, so levels can change):

- **Level 1:**
  - 00: "Oops! It’s daytime and nobody’s at the door, but the porch lamp is on." / "哎呀！|白天，|门口|也没有人，|门廊灯|却亮了。"
  - 10: "Oops! Nobody’s at the door, but the porch lamp is on all night." / "哎呀！|门口|没有人，|门廊灯|却亮了一整夜。"
  - 11: "Oops! Grandpa Hedgehog is at the door in the dark, and the porch lamp is off. He can’t see the doorbell!" / "哎呀！|天黑了，|刺猬爷爷|站在门口，|门廊灯|却没亮。|他看不见门铃啦！"
  - 01: "Oops! It’s daytime, but the porch lamp came on. The sun is bright enough!" / "哎呀！|白天|太阳正亮，|门廊灯|却也亮了。"
- **Level 2:** with doors open and the light off: "Oops! The left door is open, but it’s dark inside. Mimi can’t find her toys!" / "哎呀！|左门|开着，|柜子里|却黑乎乎的。|米米|找不到玩具啦！". The doors are listed: "the left door is", "the left and middle doors are", "all three doors are" / "左门", "左门和中门", "三扇门都". With every door shut and the light on: "Oops! Every door is shut, but the light inside is on." / "哎呀！|门全关着，|柜子里的灯|却亮着。"
- **Level 3:**
  - 00: "Oops! The cot is empty, but the night light is on." / "哎呀！|小床|是空的，|小夜灯|却亮着。"
  - 10: "Oops! The big light is on and the cot is empty. Nobody needs the night light!" / "哎呀！|大灯开着，|小床也空着，|小夜灯|根本用不着！"
  - 11: "Oops! The big light is already on. The night light doesn’t need to be on too." / "哎呀！|大灯|已经开着了，|小夜灯|不用再亮。"
  - 01: "Oops! Peanut is in his cot and it’s dark, but the night light is off. He’s scared without it!" / "哎呀！|天黑了，|花生|在小床里，|小夜灯|却没亮。|他会害怕的！"
- **Level 4:** the mock's `w0` to `w3`.
- **Level 5:** "Oops! There’s 1 piece of cheese, but the lamps say 3!" / "哎呀！|只有 1 块奶酪，|灯却说|是 3！"; "Oops! There are 2 pieces of cheese, but the lamps say 3!" / "哎呀！|有 2 块奶酪，|灯却说|是 3！"; "Oops! The plates are empty, but the lamps say 1!" / "哎呀！|盘子是空的，|灯却说|是 1！", with the right numbers filled in.

**Second-ask lines** (one per spot; level 4's are the mock's `hS1` to `hS4`):

- **Level 1**, s1: "Put AND in the spot: the lamp comes on only when it’s dark and Grandpa is on the mat. Both!" / "在空位里|放与门：|天黑了，|爷爷|又站在门垫上，|两个都对，|灯才亮。"
- **Level 2**, s1: "Put OR in the bottom spot: it’s on when the left door or the middle door is open." / "在下面的空位|放或门：|左门|或者中门|开着，|它就有电。"; s2: "Put OR in the top spot: it’s on when the bottom spot is on or the right door is open. Any door lights the cupboard." / "在上面的空位|放或门：|下面的空位有电，|或者右门开着，|它就有电。|开哪扇门，|柜子都会亮。"
- **Level 3**, r1: "Put NOT in the round spot on the big light’s wire: “big light on” turns into “big light off”." / "在大灯电线上的|圆圆的空位|放非门：|“大灯开着”|就变成了|“大灯关着”。"; r2 (take out): "Take the NOT out of the round spot on the cot’s wire: “Peanut is in his cot” should come up just as it is." / "把小床电线上|圆圆空位里的|非门|拿出来：|“花生在小床里”|要原样|传上去。"; s1: "Put AND in the top spot: the night light comes on when the big light is off and Peanut is in his cot. Both!" / "在最上面的空位|放与门：|大灯关着，|花生|又在小床里，|两个都对，|小夜灯才亮。"
- **Level 5**, s1: "Put AND under the “2” lamp: it lights only when both plates have cheese." / "在“2”灯下面|放与门：|两个盘子|都有奶酪，|它才亮。"; s2: "Put XOR under the “1” lamp: it lights when just one plate has cheese. That’s your bedtime circuit!" / "在“1”灯下面|放异或门：|只有一个盘子|有奶酪，|它才亮。|这就是|你的睡觉电路！"

**The result card's title and 3-star note:**

1. "Grandpa Hedgehog is in!" / "刺猬爷爷进门啦！"; "AND says “both”: dark, and someone at the door." / "与门说|“两个都开”：|天黑了，|又有人|在门口。"
2. "Mimi found her toys!" / "米米找到玩具啦！"; "OR says “at least one”. Two ORs: any door lights the cupboard." / "或门说|“至少一个”。|两个或门：|开哪扇门，|柜子都会亮。"
3. "Peanut is fast asleep!" / "花生睡得好香！"; "NOT turns “big light on” into “big light off”. Then AND says “both”." / "非门把|“大灯开着”|变成|“大灯关着”，|再用与门|说“两个都对”。"
4. The mock's `resTitle` and `noteBest`.
5. "The lamps can count!" / "灯会数数啦！"; "XOR lights the “1” for one piece, AND lights the “2” for two. That’s how computers add!" / "一块奶酪，|异或门|点亮“1”；|两块奶酪，|与门|点亮“2”。|电脑|就是这样|做加法的！"

**Every level must keep these properties** (tests check them):

- exactly one complete circuit gives the wish, and its pieces are the level's fewest;
- following the second ask from every board, empty spots included, reaches that circuit, one change per hint;
- every way on the wish card differs from the next by one input;
- the wires are routed with square corners, no wire passes under a spot it doesn't feed, no spots overlap, and at most one hop.

### The map

The map comes after See the map, from a result card. It is aimed at older children and the adult next to them. Keep the mock's design:

- **Every way to fill the spots** (on every level). The title, and a line under it. On level 4 it is the mock's `mapSubA`. On levels where every circuit lights the lamp differently: "The spots can be filled 8 ways, and each one makes the lamp do something different. Only one of them is Mimi’s wish." / "空位|一共有|8 种放法，|每一种|台灯都亮得不一样。|只有一种|是米米的心愿。" (On level 1: "The spot takes AND or OR, and they make the lamp do different things. Only one is Mimi’s wish." / "空位里|可以放与门|或者或门，|台灯|亮得不一样。|只有一种|是米米的心愿。")
- **The bands**, one per thing the lamp can do, the wish first, then by ways right, most first (the mock puts "like AND", right 1 way, above "Never on" and "Always on", right 2; order by ways right instead, so the map reads from close to far):
  - the header shows each way as one dot per input (on or off) above its column of bulbs; on level 2, eight columns;
  - each band shows the lamp's answer for each way as a bulb, with wrong ones ringed in coral dashes;
  - its name, from this list where one fits: "Mimi’s wish", "On if either is on (like OR)", "On only if both are on (like AND)" (on level 2: "if any" and "if all"), "Never on", "Always on", "Back to front" (the wish turned round). A band with none of these has no name: its bulbs say it;
  - "n ways", and its circuits as small chips, each a little drawing of that level's board with its pieces;
  - the circuits the child tried carry numbered badges in the order tried. A try is every complete circuit the board passed through, once each, Undo or not.
- **Steps** run from Start to the last try. The map opens at the last step. The current try's chip is highlighted, and the note says what it was: "Your try 2: On if either is on (like OR). Right 3 ways out of 4." or, for a band with no name, "Your try 2. Right 6 ways out of 8.", and "Your try 4: Mimi’s wish! Right all 4 ways." at the end.
- **Level 5's version is a grid**, because its circuits are two separate spots: the piece under the "2" lamp down the side (AND, OR, XOR), the piece under the "1" lamp across the top. Each cell shows four small numbers, what the lamps say for each way (the header shows the ways as plates with and without cheese), with wrong numbers ringed in coral. The wish cell (AND, XOR: 0 1 2 1) is gold. Tries carry badges as above. The line: "The two spots can be filled 9 ways. Each box shows what the lamps say for each way. Only one counts right every time." / "两个空位|一共有|9 种放法。|每个格子|写着|每种情况下|灯说的数。|只有一种|每次都数对。"
- **It can add!** (levels 4 and 5 only; the switch between the views is hidden on levels 1 to 3). Level 4's is the mock's `renderMapB`: the bedtime circuit as a box lighting the "1" lamp, a new AND lighting the "2" lamp, and steps 0, 1, 1, 2 with the sum. Level 5's is the same, with the gold XOR piece in place of the box, and its first note "Each plate with cheese is one. The “1” lamp is XOR, your bedtime circuit as one piece; the “2” lamp is AND." / "盘子里|有一块奶酪|就算一。|“1”灯|是异或门，|就是|你的睡觉电路；|“2”灯|是与门。"
- **Play** starts from Start and runs at about 1.3 seconds per step; back and forward step; the step label reads "Start", "Try 2" or "Step 2".
- **The legend** sits in the dock, as in the mock: you tried, Mimi's wish, and the level's pieces (or, in It can add!, on and off wires). Its other button is Back, to the result card.
- **Everything on the map comes from the logic module:** the circuits, their bands and names, the ways right, the tries, level 5's grid, and the counting steps. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is scaled to fit and anchored to the bottom, and its wall and floor bleed past the edges, so no window shape shows bars. The room and board sit on the left. The side column (the message slot at the top, the wish card and toolbox below) starts just past the board: x = 808 in scene units, worked out from the scene's position on screen.
- **Phone portrait:** the message slot on top, the scene cropped to the room and board in the middle, the wish card and toolbox under it, then the dock.
- **Phone landscape:** the HUD floats over the wall, the scene is cropped, and the side column keeps the right edge, where the result card may scroll. Make the panel compact so it never scrolls: the wish card's rows shrink to small chips (on level 2, two columns of four), and the toolbox becomes one row of pieces without their meanings.
- **Each level's crop** for portrait and phone landscape comes from its room, board and spots, not typed in. The mock's `VBS` values are level 4's.

Keep the side column painted above the scene. Spots and switches are tap targets, so check them at phone size: the mock's hit areas (116×88 for a square spot, a 36-unit circle for a round one, 96×124 for a switch) are a floor.

### Look

This game follows the mock's palette, which comes from the newer UI sample:

- ink `#2B2850` (soft `#5E5A82`);
- paper `#FFF8E6` with edge `#E3CF9F`;
- primary orange `#FF8F3F` (shadow `#D9651C`);
- hint yellow `#FFD24A` (shadow `#D9A514`);
- warning coral `#EC5A43`;
- green `#3DB37A`.

New for this game, from the mock:

- the pieces: AND `#5B7BE0` / `#3F5BB8`, OR `#2BB3A8` / `#1E8A81`, NOT `#B06BD6` / `#8546AD` on a `#F4EAFB` disc; and new, XOR `#F2B417` / `#B8860B`, labelled in ink;
- wires off `#9C97BC` on `#4A4668`; on `#FFD24A` on `#C98A0E` with sparks `#FFF9DC`; branch dots the same;
- switches: plate `#FFF8E6` / `#C9B48E`, slot `#4A4668`, knob on `#FFD24A`, off `#E8E4F0`;
- the room: wall `#F6E1BE` with a little pattern, skirting `#E3CF9F`, floor `#B98256` with `#8E5E38` joins, wood `#C98A4E` / `#8A5A2E`, the night sky `#2B3A78` → `#4C5FA8`, the dark overlay for an unlit room;
- the board `#F5EEDD` with `#E0D2B4` dots, edged `#C9A57A`, beams `#6E4A30` / `#5E3E27`;
- Mimi: fur `#C2BCD3` / `#8E87A3`, ears `#F7A8B8`, pyjamas `#9FC8F0` / `#5E93C8`, nightcap `#5B7BE0` with a `#FFD24A` pompom;
- cheese `#FFD24A` / `#D9A514` with `#E8B21C` holes;
- the wish card: rows white with a paper-edge shadow, the current row pressed, the hint's row glowing yellow; ✓ green, ✗ coral;
- the map: bands white with a `#E3CF9F` edge, the wish band `#FFF5CF` / `#D9A514`, chips `#F5EEDD`, tried chips `#F4F0FF`, the current chip `#FFF3C4`; wrong bulbs ringed `#EC5A43` on `#FFE0DA`.

New props (Grandpa Hedgehog, Peanut, the cupboard, the cot and the lights, the kitchen) are drawn in the same flat, outlined style, from the same warm colours. Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Light the Lamp · 点亮台灯**; the folder and slug stay `logic-gates`. The mouse is **Mimi · 米米**, the hedgehog **Grandpa Hedgehog · 刺猬爷爷**, the baby **Peanut · 花生**. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

- **The pieces** are AND, OR, NOT and XOR in English (never "gate"), and 与门, 或门, 非门, 异或门 in Chinese, labelled 与, 或, 非, 异或 on the pieces.
- **The same few words everywhere:** spot (空位), piece (零件), toolbox (工具箱), wire (电线), on and off (开 / 关; for a lamp, 亮 / 不亮), a way (一种情况, as in "way 2 of 4" / "第 2 种，一共 4 种"), Mimi's wish (米米的心愿), Try every way (每种都试试). Never say "truth table", "Boolean", "binary", "bit", "input", "output", "adder" or "logic" on screen. The README can name George Boole, truth tables and the half adder.
- **Each input has a name and its two states**, used in the wish card's labels, the first hint and announcements:
  - the dark: "dark" / "daytime" (天黑 / 白天);
  - the doormat: "Grandpa on the mat" / "nobody on the mat" (爷爷在门垫上 / 门垫上没人);
  - the cupboard doors: "left door open" / "left door shut" (左门开着 / 左门关着), and the same for the middle and right doors (中门, 右门);
  - the big light: "big light on" / "big light off" (大灯开着 / 大灯关着);
  - the cot: "Peanut in his cot" / "cot empty" (花生在小床里 / 小床空着);
  - the door and bed switches: as in the mock ("door on", "bed off" / "门口开", "床头关");
  - the plates: "cheese on the left plate" / "left plate empty" (左边盘子有奶酪 / 左边盘子空着), and the same for the right.
- **Spots have names** for labels and hints: level 1 "the spot" (空位); level 2 "the bottom spot", "the top spot" (下面的空位, 上面的空位); level 3 "the round spot on the big light’s wire", "the round spot on the cot’s wire", "the top spot" (大灯电线上的圆圆空位, 小床电线上的圆圆空位, 最上面的空位); level 4 the mock's `sp1` to `sp4`; level 5 "the spot under the “2” lamp", "the spot under the “1” lamp" (“2”灯下面的空位, “1”灯下面的空位).
- **Counts** need both forms: "1 piece" / "2 pieces", "1 way" / "8 ways", "1 piece of cheese" / "2 pieces of cheese".

## Motion and sound

The mock has the idle loops, the sparks along live wires, the piece popping in, Mimi's hop, the bubbles, the Zs and the confetti, so the rest is up to you.

- **Idle:** Mimi breathes and blinks, and her tail sways. Stars twinkle in night skies. Live wires' sparks march upwards. Grandpa Hedgehog leans on his stick, Peanut wriggles, toys peek out of the cupboard.
- **Pick:** the piece lifts in the toolbox and the spots it fits pulse yellow.
- **Place:** the piece flies from the toolbox to the spot and pops in. Taking one out hops it back. A spot it doesn't fit shakes.
- **A switch:** the knob slides. Power spreads up the board quickly, wire by wire from the bottom, rather than all at once, so the child can see it travel. The lamp fades on or off, and the room's light with it.
- **The room:** night falls or the sun comes up (level 1), Grandpa walks on or off the mat, doors swing, Mimi lays Peanut in the cot or picks him up, cheese slides onto a plate. Mimi walks to wherever the change happened.
- **Try every way:** each step flips one switch, with a small tick, and its row on the wish card fills in with ✓ or ✗.
- **Reactions:** a happy hop for a right way, an "oops" jump with the bubble for a wrong one.
- **The finish:** the room's ending, then confetti with little bulbs, and the bulbs on the card light one after another.
- **The XOR reveal** (before level 5): the four bedtime pieces slide together, the box shrinks with a sparkle, and the gold piece drops into the toolbox.
- **The map:** in Play, each try's chip lights up and its badge pops. In It can add!, cheese appears, wires light, the lamps glow and the sum ticks over.

Respect `prefers-reduced-motion`. Keep the state changes (pieces appear, wires and lamps light, Mimi is where she should be, just instantly) and drop the decoration: no marching sparks, no walking, no confetti, no reveal animation (show the XOR piece arriving as a still picture with the card).

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- a soft click when a piece is picked, and a snap when it lands in a spot; a pop when one is taken out; a dull bonk for a spot it doesn't fit;
- a switch's two-tone click (up for on, down for off);
- a rising hum as power climbs the board, and a warm "ting" when a lamp lights;
- for Try every way, a light tick per way, a soft chime for each ✓ and a gentle "uh-oh", two notes down, for an ✗;
- a chime for each hint;
- a door creak, a cupboard door, a baby's coo, a cheese "plop", one per room's change;
- a fanfare with one chime per star on the result card; a little yawn on level 4's lights out;
- a sparkle for the XOR reveal;
- on the map, a soft tap per step.

The mute button and its saved setting (`logic-gates.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the top bar, the switches and the spots (focusable buttons in the scene, as the mock's `renderHits` makes them), the wish card's rows, the toolbox's pieces, the dock and the card's buttons. Enter or Space taps;
- **1**, **2** and **3** flip the inputs, counting from the left; **↑** and **↓** move the switches to the previous or next way on the wish card;
- **A**, **O**, **N** and **X** pick AND, OR, NOT and XOR (when the level has them), then Tab to a spot and press Enter;
- **T** is Try every way, **U** or Backspace undoes, **H** asks for a hint;
- Escape puts back a picked piece and closes a hint, and leaves the map;
- on the map, ← and → step, Home and End jump to the start and the end.

Announce in a polite live region:

- a piece picked, with where it fits: "AND: on only when both wires coming in are on. It fits the square spots.";
- each change: "AND in the bottom-right spot.", "Took OR out of the top spot.";
- each switch and what the lamp did, once the circuit is complete: "Bed switch off. The lamp is on, but Mimi wanted it off.";
- each way during Try every way, and the run's result: "Right 3 ways out of 4. Wrong: door on, bed on.";
- the hint's text;
- the result: "Mimi can sleep! You used 6 pieces. The fewest is 4.".

The scene's description says what the room shows and what the inputs and spots are, as the mock's `sceneAlt` does, built from the level's data. Each switch's label says its input and state, each spot's says its name and piece (or "empty"), and each wish-card row's says the way, the wish and yours, as the mock's `rowLbl` does.

Don't rely on colour alone:

- each piece has its own shape and label, as well as its colour;
- a wire carrying power is brighter, thicker and has moving sparks (a dashed pattern when motion is reduced);
- switch knobs are up or down, not only yellow or grey;
- ✓ and ✗ are icons, and the map's wrong bulbs are ringed;
- the spots a picked piece fits pulse, and the others don't.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/logic-gates/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, the rooms and the board, picking and placing, switches and checking, Try every way, hints, cards, the map, sound.

Evaluating circuits, the wish card and the hints are particular to this game; keep them in the game. Nothing new should go into `shared/` unless another game already needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type Piece = 'AND' | 'OR' | 'NOT' | 'XOR';
type InputId = string;                          // 'dark', 'mat', 'left', 'door', 'leftPlate', …
type SpotId = string;                           // 's1', 's2', 'r1', …
type Room = 'porch' | 'cupboard' | 'nursery' | 'bedroom' | 'kitchen';
type Input = { id: InputId; badge: string; x: number; y: number };
type Spot = { id: SpotId; shape: 'square' | 'round'; from: readonly (InputId | SpotId)[]; x: number; y: number };
type Lamp = { id: string; from: SpotId; worth?: 1 | 2; x: number; y: number };   // worth: level 5's "1" and "2"
type Wire = { from: InputId | SpotId; to: SpotId | string; path: string; hop?: boolean };
type Level = {
  id: number; room: Room;
  inputs: readonly Input[]; spots: readonly Spot[]; lamps: readonly Lamp[]; wires: readonly Wire[];
  pieces: readonly Piece[];                     // the toolbox, in order
  wish: readonly (readonly boolean[])[];        // per way, in card order: one per lamp
  hintOrder: readonly SpotId[];
  happyWay: number;                             // where Try every way ends when everything is right
};
type Board = Readonly<Record<SpotId, Piece | null>>;
type Way = readonly boolean[];                  // one per input
type Signal = boolean | null;                   // null: no power can be known (an empty square spot, or above one)
type Change = { spot: SpotId; from: Piece | null; to: Piece | null };
type Hint =
  | { kind: 'fill'; fix: Fix }
  | { kind: 'way'; way: number; fix: Fix }
  | { kind: 'ok' };
type Fix = { spot: SpotId; piece: Piece | null };   // piece null: take it out
```

It needs, at least:

- **the ways** in card order (Gray order, the first input flipping first);
- **evaluating a board** for a way: every spot's signal and each lamp's;
- **whether a piece fits a spot**, and whether a board is complete;
- **every board and every circuit** of a level, each circuit's lamp pattern and ways right, the bands (patterns, with their names), **the right circuit** and **the fewest**;
- **the game:** the board as the list of changes replayed from empty (which makes Undo trivial), the switches, the checked ways for the current circuit, the tries, and whether it works;
- **Try every way** as the list of ways to visit and where it stops (the first wrong way, or the happy way);
- **the hints:** the first ask (fill, the first wrong way, or "it might work") and the second ask (the first spot in hint order that differs from the right circuit, and what goes there);
- **the stars** and the result card's numbers;
- **the map's data:** the bands with their circuits and the child's tries, level 5's grid of counts, and the It can add! steps;
- **progress** (stars per level, the furthest level), with saving.

Test the logic with Vitest. At minimum:

- **the level data:** every spot's wires come from inputs or lower spots; square spots have two, round spots one; the lamps hang from spots; the toolbox fits the spots (no NOT without a round spot); spots don't overlap; no wire passes under a spot it doesn't feed; at most one hop per level;
- **the ways:** 4, 8, 4, 4 and 4 of them, each differing from the next by one input; level 2's are 000, 100, 110, 010, 011, 111, 101, 001;
- **the wishes** match the stories: level 1 is "dark and Grandpa", level 2 "any door", level 3 "big light off and Peanut in", level 4 "just one switch", and level 5's lamps count the cheese (their worths add up to the number of plates with cheese);
- **the numbers** in the table above: boards 3, 9, 12, 54, 16; circuits 2, 4, 8, 16, 9; different lamps 2, 4, 8, 6, 9; exactly one right circuit each, as listed; fewest 1, 2, 2, 4, 2;
- **how right every circuit is**, exactly as listed under "Levels", including level 4's six bands with their names and sizes (1, 4, 3, 3, 4, 1) and level 3's back-to-front circuit;
- **the band names:** on level 1 AND is the wish and OR is "like OR"; on level 2 AND AND is "like AND" ("if all"), and the other two wrong bands have no name; on level 3 – – AND is "like AND", – – OR "like OR", and – NOT OR "back to front";
- **checking:** a way counts only when the circuit is complete as the switches show it; changing the board clears every check; it works only with every way checked and right; Undo, switches and rows behave as the mock's handlers do;
- **Try every way:** level 4's OR OR – OR stops on way 3 (door on, bed on) with only that way wrong; level 1's OR stops on way 2 (dark, nobody on the mat), wrong ways 2 and 4; level 5's AND OR stops on way 3 (two pieces of cheese, lamps say 3); a right circuit ends on the level's happy way;
- **the first ask:** "fill" for an incomplete board, the first wrong way for a wrong circuit, "ok" for the right one;
- **the second ask:** from every board on every level (3, 9, 12, 54 and 16 boards), following it reaches the right circuit, each hint changing one spot to what the right circuit has, in exactly as many hints as the spots that differ. From the empty board that is the fewest, so 3 stars. Level 3's r2 with a NOT gets "take it out". Level 4's OR OR – OR gets "AND in the bottom-right spot" first;
- **the mock's tabs on level 4:** tab 2 (OR in s1, AND picked) has AND fitting s1, s2 and s4 and not s3; tab 3 is as above; tab 5's changes (OR in s1, s2 and s4, then AND in s2, NOT in s3, AND in s4) work, count 6 and earn 2 stars, with the tries OR OR – OR, OR AND – OR, OR AND NOT OR, OR AND NOT AND;
- **stars** at the boundaries on every level: the fewest gives 3, one more 2, twice the fewest 2, one more than that 1 (level 1: 1, 2, 2, 3 changes give 3, 2, 2, 1);
- **the map:** for tab 5's game, the bands, their circuits, and the tries' badges; level 5's grid of counts (AND XOR 0 1 2 1, AND OR 0 1 3 1, OR XOR 0 3 2 3, and so on); the It can add! steps 0, 1, 1, 2;
- **progress** survives a save and load, keeps the best stars, and 2 stars unlock the next level.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Light the Lamp · 点亮台灯` and the description as English then Chinese, so the hub picks them up. Settings are saved under `logic-gates.<name>`, except the shared language. Games never import from each other.

## Out of scope

- Accounts, saving progress to a server, leaderboards, or a level-select screen.
- **A full adder level** ("Three plates": two of level 5's counters and an OR count three plates, 0 to 3). A good later bonus level, with level 5's circuit as the next piece.
- **Free wiring:** drawing wires, adding spots, or choosing where pieces go on a blank board. The fixed spots are what keep each level to a few dozen circuits that can all be shown on the map.
- More than three inputs, NAND-only puzzles, random wishes, or the child writing their own wish card.
- A truth table, a formula or a Karnaugh map on screen, and memory circuits (anything with a loop back or a clock).
- Auto-play, a "show me the circuit" button, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level right first time, checking the room's ending, the confetti, the card and the stars;
- every level with its tempting circuit first (OR on level 1, AND OR on level 2, – – AND on level 3, OR everywhere on level 4, AND OR on level 5): the wrong-way line, Mimi's bubble, and Try every way stopping on the right way;
- every level following only the second ask, from the empty board and from a wrong circuit, ending at 3 stars from empty; level 3's "take it out";
- level 2's eight ways, by hand and with Try every way;
- a piece that doesn't fit, swapping a piece, taking one out, Undo several times in a row;
- both hint stages, including "it might work already";
- the XOR reveal and level 5's toolbox;
- the map after a right-first-time game and after a long one, on level 1 (two circuits), level 3 (eight bands), level 4 and level 5 (the grid), stepping and playing; It can add! on levels 4 and 5;
- a level unlocking at 2 stars, progress surviving a reload, the opening cards, the language toggle both ways, mute and full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on. Check level 2 on a phone in particular: three switches, two spots and an eight-row wish card.

Take screenshots of every state the mock covers and compare them with what the mock intends. Headless Chrome catches the pop-in animations part-way: give it `--virtual-time-budget=6000` or more, or `--force-prefers-reduced-motion`. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/logic-gates/README.md` in the same shape as the other games' (how to play, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date: its status line (including that circuit evaluation and the hints live in this game's `logic/`), the tree, and the list of design-only folders, which loses `logic-gates`;
- in `docs/algorithms.md`, add Light the Lamp to the games table with its own section in both languages, as the built games have, and point #33's row and section at it; mark #33 as built in `docs/next-game-options.md`;
- run `npm run release`, so `play/logic-gates/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, and anything you could not verify or chose to leave out.
