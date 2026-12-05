# Light the Lamp · 点亮台灯

A small browser game for children aged about 6 to 10: logic gates, told as one evening in the home of Mimi, a little mouse. In every room something should light up at the right moments: the porch lamp when Grandpa Hedgehog comes in the dark, the light inside the toy cupboard, baby Peanut's night light, Mimi's desk lamp at bedtime, and, the next morning, two lamps that count the cheese on her plates.

The point is what it teaches, which is **a few simple pieces, combined, can make a lamp do anything you can describe, and you only know a circuit is right when you have tried every way.** Under the floor of each room is a wiring board. The switches' wires come in at the bottom and climb through a few empty spots to the lamp at the top. The child fills the spots with AND (on only when both wires coming in are on), OR (on when either is) and NOT (flips its one wire), then flips the switches. Mimi's wish card lists every way the switches can be set and whether she wants the lamp on. The tempting circuits are right most ways, so the habit the game builds is checking all of them. After bedtime, the child's own circuit shrinks into a new gold piece, XOR, and on the last level XOR and one AND count the cheese: 0, 1, 1, 2. That is how computers add.

Nothing is ever "game over". A wrong way gets an "oops" from Mimi and a ✗ on her card, every piece can be taken out or swapped, Undo goes back as far as you like, and the only cost of trying things is fewer bulbs on the result card. There is no auto-play and no "show me the circuit" button.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** wire switches through AND, OR and NOT so a lamp lights exactly when it should. The bedtime level is the classic two-way light switch: one lamp, switched from the door and from bed.

**谜题：** 用与门、或门、非门把开关连起来，让灯正好在该亮的时候亮。睡觉那一关就是经典的双控开关：一盏台灯，门口能开关，床上也能开关。

**Algorithm: logic gates and Boolean logic** (George Boole, 1854). AND is on when both inputs are on, OR when either is, and NOT flips its input. A truth table lists every way the inputs can be set and what the output should be; a circuit is right only if it matches every row. Combined, gates can compute anything: the bedtime circuit, "at least one, but not both", is exclusive or (XOR), and one XOR with one AND is a half adder, which adds two bits. Every computer's arithmetic is built from circuits like these.

**算法：逻辑门和布尔逻辑**（乔治·布尔，1854 年）。与门在两个输入都开时才开，或门只要有一个开就开，非门把输入反过来。真值表列出输入的每一种情况和输出应该是什么；一个电路只有每一行都对上，才算对。门组合起来什么都能算：睡觉那关的电路，"至少一个开，但不能两个都开"，就是异或（XOR）；一个异或门加一个与门就是半加器，能把两位相加。每台计算机的运算都是用这样的电路搭出来的。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/logic-gates   # play at http://localhost:5173
npm test                           # the logic tests (every game's)
npm run release                    # type-check, then build to play/logic-gates/index.html
```

The build is a single file, `play/logic-gates/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Each level opens** with a card from Mimi saying what she wants (**Let's go!** closes it). It shows when a level starts fresh, not after Try again.
- **Pick, then tap.** Tap a piece in the toolbox (it lifts, and the spots it fits glow), then tap a spot. Square spots take AND, OR and, on the last level, XOR; round spots take NOT, or stay empty and let their wire pass straight through. A piece that doesn't fit gives a little shake and says why ("NOT has only one wire coming in, so it doesn't fit here. Try a round spot."). Tapping a filled spot with a piece picked swaps it; tapping a filled spot with nothing picked takes the piece out. Tapping an empty spot with nothing picked says to take a piece first.
- **Flip the switches.** Each switch has a badge saying what it is: the dark, the doormat, a cupboard door, the big light, the cot, the door, the bed, a plate. Flipping one changes the room (night falls, Grandpa walks onto the mat, a door swings, Peanut goes into his cot, cheese appears) and power spreads up the board wire by wire. Tapping a row on the wish card sets the switches to that way.
- **Mimi's wish card** shows every way with what she wants the lamp to do. Whenever every spot is filled, the way the switches show is checked: ✓ if the lamp does what she wants, ✗ if not, and Mimi looks happy or says "oops" with a bubble. Any change to the board clears the checks, because a new circuit has to be checked again.
- **Try every way** flips the switches through every way in turn (a little under a second each), checking each. It stops at the first wrong way, so the child sees what went wrong, or ends at the room's happy way. The board is locked while it runs.
- **It works** when every way has been checked on the circuit now on the board, and every one was right. The room's ending plays: the porch door opens for Grandpa, Mimi hugs a teddy from the cupboard, Peanut yawns and falls asleep, Mimi goes to sleep with the lights out, Mimi eats her cheese. Then confetti with little bulbs, and the result card.
- **The counter** in the top bar counts changes: every piece put in, swapped or taken out. Undo takes one back (the counter goes down) and goes back as far as you like.
- **The result card** lights one to three bulbs, says what the lamp did, and shows the child's pieces in a bar beside the fewest that do the job: three bulbs for no more than the fewest, two for up to twice the fewest, one otherwise. Its buttons are **Try again**, **See the map** and, from two bulbs, **Next level**. Two bulbs open the next level. Progress (best bulbs and the furthest level reached) is kept in the browser, and the game opens at the furthest level.
- **Hint** first asks a question: fill the spots first, or "Tap the glowing row on the wish card: …", with the first way the circuit gets wrong glowing ("Look at…" when the switches already show it), or "It might work already! Press Try every way to check." with the button pulsing. Asked again, it names one piece for one spot ("Put AND in the bottom-right spot: it's on only when both switches are on.") with the spot glowing and the piece ready in the toolbox, or says which piece to take out. Asked a third time it switches off. Following the second ask from any board reaches the right circuit.
- **The XOR piece.** Before level 5 starts fresh, the bedtime circuit appears on the empty board, its four pieces slide together into a box, and the box shrinks into the gold XOR piece, which drops into the toolbox. Mimi's card then says "Look! Your bedtime circuit is one piece now."

### The map

**See the map** shows every way to fill the spots, grouped into bands by what the lamp does: Mimi's wish first, then by how many ways are right. Each band shows the lamp's answer for each way as a bulb (wrong ones ringed in coral dashes), its name where one fits ("On if either is on (like OR)", "Never on", "Back to front"…), how many circuits are in it, and the circuits themselves as small boards. The circuits the child tried carry numbered badges. Steps run from Start to the last try (the map opens at the last); back, forward and Play step through, with a note for each try ("Your try 2: Never on. Right 2 ways out of 4."). On level 4, sixteen circuits make only six different lamps.

Level 5's map is a grid instead: the "2" lamp's piece down the side, the "1" lamp's across the top, and in each box what the two lamps count for each way. On levels 4 and 5 a second view, **It can add!**, steps through the cheese: the bedtime circuit (or XOR) lights the "1" lamp, a new AND lights the "2" lamp, and the sum goes 0 + 0 = 0, 1 + 0 = 1, 0 + 1 = 1, 1 + 1 = 2.

### Keyboard and screen readers

Everything works with the keyboard. Tab moves through the top bar, the switches, the spots, the wish card's rows, the toolbox, the dock and the cards. Number keys 1, 2 and 3 flip the switches; ↑ and ↓ move through the ways; A, O, N and X pick AND, OR, NOT and XOR; T is Try every way; U or Backspace is Undo; H is Hint; Escape puts a picked piece back, closes a hint or the map. On the map, ← and → step, Home and End go to the first and last step. Before anything has focus, Enter presses the card's main button, such as Let's go!. Switches, spots and rows have labels ("The round spot on the cot's wire: NOT"; "Big light off, cot empty: Mimi wants the night light off. Yours is on."), the scene has a description built from the level's data, and what happens is read out in a polite live region.

## The levels

| Level | Room | Switches | Spots | Pieces | The right circuit | Fewest | The tempting circuit |
|---|---|---|---|---|---|---|---|
| 1 · Porch lamp | the porch at night | the dark, the doormat | 1 square | AND, OR | AND | 1 | OR, right 2 ways of 4 |
| 2 · Toy cupboard | the playroom | three cupboard doors | 2 square, one feeding the other | AND, OR | OR, OR | 2 | AND anywhere, right 6, 4 or 2 ways of 8 |
| 3 · Night light | Peanut's nursery | the big light, the cot | 2 round, 1 square | AND, OR, NOT | NOT on the big light's wire, AND | 2 | AND alone, right 2 ways of 4; NOT on the cot's wire with OR is back to front |
| 4 · Bedtime | Mimi's bedroom | the door, the bed | 3 square, 1 round | AND, OR, NOT | OR, AND, NOT, AND | 4 | OR everywhere, right 3 ways of 4 |
| 5 · Counting cheese | the kitchen next morning | the left plate, the right plate | 2 square, two lamps ("2" and "1") | AND, OR, XOR | AND for "2", XOR for "1" | 2 | AND and OR, right 3 ways of 4 (two pieces of cheese make 3) |

On level 4, sixteen circuits fill the four spots, but the lamp can do only six different things; four circuits behave like one OR. "Not both" is the idea it needs, and NOT is the only piece that can say it.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    types.ts      inputs, spots, wires, lamps, pieces
    rules.ts      what each piece does, which spot it fits, the ways in wish-card order, the power at every spot and lamp
    levels.ts     the five rooms, as data
    geometry.ts   where wires plug in, and reading a wire's path into runs and its hop
    circuits.ts   every board and circuit, what each makes the lamp do, the bands, the right circuit, the fewest
    play.ts       the game so far: the changes (replayed for Undo), the switches, the checks, Try every way
    hints.ts      the first ask (fill, a glowing way, "it might work") and the second (one piece for one spot)
    result.ts     the result card's numbers and the bulbs
    map.ts        the map's bands and tries, level 5's grid, the It can add! steps
    progress.ts   best bulbs and the furthest level, saving
  art/        hand-drawn inline SVG: the five rooms, Mimi, Peanut and Grandpa Hedgehog, the pieces, switches and bulbs, icons
  ui/         the scene, the wish card and toolbox, the cards, the map view, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the language setting, the sound engine, DOM and motion helpers, full screen, and the shared base styles. It doesn't search: every level is small enough to list every circuit, so the bands, the fewest, the hints and the map all come from enumerating them in `logic/circuits.ts`.

Three things worth knowing before changing anything:

- **Checking is the whole game.** A way is checked only when the circuit is complete, any change to the board clears every check, and the level is won only when every way has been checked on the circuit now on the board. Manual flips and Try every way check the same way. The tests check every level's numbers from the brief: boards, circuits, different lamps, the right circuit, the fewest, every circuit's ways right, the band names, and that following the second hint from the empty board and from wrong circuits always reaches the right circuit.
- **The wiring is data, and the tests check it.** Every wire is a path in `levels.ts`, square corners only. The tests check that each wire starts where its input or spot plugs out and ends where it plugs in, that no wire runs through a spot it doesn't feed, and that each level has at most one hop.
- **One scene, three layouts.** The room and board are drawn in a 1200 × 590 space. On tablets and laptops the side column (the message, Mimi's wish card and the toolbox) sits right of the board; on upright phones it moves above and below a tighter view; on phones held sideways the top bar floats and the wish card goes compact (the toolbox in one row on top, the ways as small chips in two columns). The game also turns the compact card on for a level when the column is too short for Mimi's message and the full card, as on a laptop with a short window. The crop of each level's room is computed from its data.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are at the top of `ui/audio.ts`: a soft click to pick a piece and a snap when it lands, a pop to take one out and a bonk where it doesn't fit, a switch's two-tone click, a rising hum as power climbs the board and a "ting" when a lamp lights, Try every way's ticks and a gentle "uh-oh", each room's own sound (a door creak, the cupboard door, a baby's coo, a cheese plop, Grandpa's footsteps), the XOR reveal's sparkle, a yawn, and a fanfare with one chime per bulb. With "reduce motion" switched on in the operating system, the state changes still happen (pieces appear, wires and lamps light, Mimi is where she should be), but instantly: no marching sparks (powered wires keep a still dashed pattern), no walking, no confetti, and no XOR reveal; the XOR piece is shown as a still picture on Mimi's card instead.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
