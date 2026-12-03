# Treasure Cave · 寻宝山洞

A small browser game for children aged about 6 to 10 (it suits 8 to 10 best): the wumpus world, told as a treasure hunt inside a hill. Pip, a mouse explorer with a helmet lamp, climbs down into a grid of dark rooms to reach the treasure chest in the far corner. Somewhere in the dark are holes in the floor and, from level 2, Rumbles, a big sleepy monster who must not be woken. Pip can't see into a room until he walks in, but every room he enters gives a clue: **a breeze means a hole in a room next door; snoring means Rumbles is next door.**

The point is what it teaches, which is **the difference between "might be" and "must be": a room is sure to be safe only when it is safe in every cave that still fits the clues.** Two things carry it. **Pip's notebook**, beside the cave, shows every way the cave could still be as little pictures; each clue rules some out (on level 1 the child crosses them out by hand), and when the child looks at a dark room, every picture rings it and the notebook says what that adds up to: "Safe in all 5 caves: sure safe!" or "A hole in 1 of 2 caves: maybe!". And **the win card counts sure steps and maybe steps separately**: only a hunt made entirely of sure steps earns all three gems. After a win, a clue map shows the notebook's whole story as a table of pictures.

A wrong step is never "game over". Falling into a hole or waking Rumbles is a bump: one card, one sentence about why the room was only a maybe, and **Climb back** or **Tiptoe back**.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the wumpus world, the logic example in Russell and Norvig's *Artificial Intelligence: A Modern Approach*, based on the 1973 computer game *Hunt the Wumpus* by Gregory Yob. An explorer moves through a dark grid of rooms. A breeze means a pit in a room next door, and a stench means the wumpus is next door.

**谜题：** 怪兽世界（wumpus 世界），是拉塞尔和诺维格的《人工智能：一种现代方法》里讲逻辑的例子，来自格雷戈里·约伯 1973 年的电脑游戏《猎杀怪兽》（*Hunt the Wumpus*）。探险者在一格格漆黑的房间里走动。有微风，说明隔壁房间有深坑；有臭味，说明怪兽就在隔壁。

**Algorithm: propositional logic and entailment by model checking.** Each clue is a fact. A *model* is one complete way the cave could be (where the holes and Rumbles are). A room is *surely* safe only if it is safe in every model that fits all the clues so far; if it is safe in some and not others, it is only *maybe* safe. Listing all the models and checking each one is the simplest way to decide what follows from what you know. Here breezes depend only on the holes and snoring only on Rumbles, so the notebook keeps one list for each, and a room is sure safe when neither list puts anything there.

**算法：命题逻辑，用模型检验判断蕴涵。** 每条线索都是一个事实。一个"模型"就是山洞完整的一种可能样子（坑和呼噜怪各在哪里）。只有在每一个符合目前线索的模型里都安全，一个房间才"一定"安全；如果在有的模型里安全、有的不安全，它就只是"可能"安全。把所有模型列出来逐个检查，是判断"从已知能推出什么"最简单的方法。这里微风只和坑有关，呼噜声只和呼噜怪有关，所以小本子给它们各列一张单子；两张单子都没有把东西放在某个房间，这个房间就一定安全。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/wumpus-world   # play at http://localhost:5173
npm test                            # the logic tests (every game's)
npm run release                     # type-check, then build to play/wumpus-world/index.html
```

The build is a single file, `play/wumpus-world/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Look, then go.** Tap a dark room next to a lit one to look at it: it gets a yellow ring, Pip shines his lamp on it, and the notebook checks it in every picture. Tap **Go**, the big button in the middle (or the same room again), to walk in. Tapping a dark room never walks straight in: that pause is the lesson.
- **Walking.** Pip follows the tunnels and ladders through rooms he has been in, by a shortest route: he hops along tunnels and climbs ladders, and a new room lights up from the doorway as he comes in, its clue showing a beat later. Tapping a lit room walks him back there; that costs nothing and isn't a step.
- **Clues.** A breeze shows as blue swirls, a drifting leaf, a leaning candle flame and a blue badge; snoring as floating "Z"s and a purple badge. The badges are always there, so a clue never depends on watching an animation.
- **The notebook.** One list for the hole (or holes) and, from level 2, one for Rumbles; each picture is the whole cave in miniature. On level 1, after each clue, the child crosses out the pictures that no longer fit ("Tap the 3 caves that don't fit!"); a crossed-out picture fades, gets a ✗ and a dashed ring on the clue it breaks, and stays in the list. Tapping a picture that fits gives it a shake ("This cave fits the clues. Keep it!"), and Pip can't look or move until the sorting is done. From level 2 the notebook crosses pictures out by itself, one after another, and the list closes up. Long lists show two rows and a "+ 38 more" tile; each list's heading shows its own count.
- **The verdict.** While a dark room is picked, every picture rings it (green ✓ if empty there, red if not) and the strip under the lists says sure safe (✓), maybe (?) or sure hole / sure monster (!). Always "sure" and "maybe", never chances.
- **The wrong step.** Walking into a maybe room is allowed. If it holds a hole, Pip drops in up to his chest with dizzy stars; if it holds Rumbles, he stops worried at the edge and Rumbles opens one grumpy eye: "Shh!". The card says the room was only a maybe (or a sure hole), and **Climb back** or **Tiptoe back** returns Pip to the room he came from. The room stays lit showing what is in it, and the notebook crosses out everything that disagrees, even on level 1.
- **Undo** takes back the last step into a new room, a fall or a wake-up included, and puts the notebook back as it was. **Restart** starts this cave again. **Hint** first asks a question ("Which dark room is safe in every cave that's left?", or while sorting, "Check each cave: is there a hole next to the breezy room?"), and asked again points: at a picture that doesn't fit, with the reason, or at the sure-safe room nearest the treasure, with a pulsing ring and a bouncing pointer. It never points at a maybe.
- **Winning.** Pip cheers, the lid flies off the chest, coins pop out and every room lights up from the way in. The card shows gems (three for no maybe steps, two for one, one for more), sure steps and maybe steps. **Next level**, **Play again** (the level's next cave) and **See the map**. Winning once opens the next level; the game opens at the furthest level reached.
- **The clue map** is a truth table drawn as pictures: columns are every way the cave could have been, rows are the rooms Pip entered (rooms found the hard way too), a ✗ marks the clue that ruled each column out, and the columns that fit every clue run to the bottom in gold, where the real cave has a star. From level 2 there is one table for the holes and one for Rumbles, sorted into a staircase; a table with more than 12 columns draws thin bars. If more than one picture was left standing, the map says so: "Pip didn't need to know which one!"

Everything works with the keyboard as well: Tab moves through the top bar, the rooms Pip can go to, the pictures while they can be crossed out, and the dock; the arrow keys move between rooms; Enter or Space on a dark room looks at it, and again walks in; G is Go; Escape clears the picked room, closes a hint or the wrong-step card, and closes the map. Each room's label says where it is and what is known ("Row 1, room 2: visited, a breeze"), each picture's label says where it puts the hole, and what happens is read out in a polite live region.

## The levels

| Level | Cave | Hidden | Crossing out | Pictures at the start | Caves (each also mirrored) |
|---|---|---|---|---|---|
| 1 | 3×3 | 1 hole | by hand | 7 | hole at (1,1) · (0,2) · (1,2) |
| 2 | 4×4 | 1 hole, Rumbles | by itself | 14 + 14 | hole (1,2), Rumbles (2,0) · hole (0,3), Rumbles (3,2) · hole (2,2), Rumbles (0,3) |
| 3 | 4×4 | 2 holes, Rumbles | by itself | 91 + 14 | holes (1,2) (2,0), Rumbles (3,1) · holes (0,2) (3,1), Rumbles (2,0) · holes (1,3) (2,1), Rumbles (3,0) |
| 4 (bonus) | 5×5 | 2 holes, Rumbles | by itself | 253 + 23 | holes (0,2) (3,2), Rumbles (2,0) · holes (2,2) (1,4), Rumbles (4,1) · holes (1,3) (3,0), Rumbles (3,3) |

Rooms are (row, column) from the top left. Each level plays its caves in turn, then their mirror images (rows and columns swapped, which keeps the way in and the treasure where they are): 5 different caves on level 1 (the hole in the middle is its own mirror) and 6 on each other level. **Every cave is fair:** from the way in, stepping only into rooms the notebook calls sure safe, Pip can reach the treasure. Most possible caves are not (672 of the 1,092 possible 4×4 caves with two holes and Rumbles), so a cave must never be added without that check; the tests prove it for every cave here and its mirror.

The cave is a fixed block in the hill, so the rooms get smaller as the levels grow.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    grid.ts       rooms, neighbours, mirror images
    levels.ts     the four levels and their caves, as data; each level's caves in turn, mirrors included
    notebook.ts   clues, every picture for a level, the first clue a picture breaks, the verdict for a room
    hunt.ts       one hunt: stepping in (clue, fall, wake-up, treasure), crossing out, walking routes, hints, fairness, gems
    map.ts        the clue map's tables: columns, rows, which row ruled out each column, the order, the survivors
    progress.ts   best gems per level, the furthest level, the next cave on each level, saving
  art/        hand-drawn inline SVG from the mock: Pip and Rumbles, the chest, candle, holes, the hill, the little cave pictures, icons
  ui/         the scene and its motion, Pip's notebook, the cards, the clue map, sound, the game itself
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic (and that the sound cues use real notes)
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the language setting and line wrapping, the sound engine, DOM and motion helpers, full screen, the shared base styles, and the breadth-first search, which finds Pip's walking route through the rooms he has been in.

Three things worth knowing before changing anything:

- **The notebook's reasoning is the source of truth.** A picture fits when every room Pip has been in agrees with it (a breeze exactly where it has a hole next door, snoring exactly where it has Rumbles next door, nothing in a room Pip has been in) and it agrees with anything found the hard way. The two lists are checked separately; that can call a room "maybe" that a cleverer reader would know is safe, but never calls a dangerous room safe. The tests check that over every cave and its mirror and hundreds of random orders of play, including lucky maybe steps, falls and wake-ups.
- **The hint, fairness and the map all come from the same logic.** The hint points at the sure-safe room nearest the treasure; following it from the way in reaches the treasure on every cave with only sure steps, and the tests check that too. The map's columns, rows, ✗ rows and staircase order come from `logic/map.ts`; nothing on it is typed in.
- **One scene, three layouts.** The scene is drawn in a 1200 × 590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges. On tablets and laptops the side column (the message slot over the notebook) starts just past the cave, which the game measures. On upright phones the slot sits above the scene, which is cropped to the hill, and the notebook below it; on phones held sideways the HUD floats over the sky, the scene is cropped to the hill, and the side column keeps the right edge and scrolls. The notebook works out how many pictures fit on a row and shows two rows. The CSS in `styles.css` and `layout()` in `ui/game.ts` do all three.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are at the top of `ui/audio.ts`: a soft footstep per room walked, a rising whoosh for a breeze, a low two-note snore, a paper puff per crossed-out picture, a bright chord for sure safe and two questioning notes for maybe, a slide and a bump for the hole, a sleepy grumble from Rumbles, and a fanfare with one chime per gem. Mute is remembered under `wumpus-world.muted`, progress under `wumpus-world.progress`, and the language under the shared `algorithms-for-kids.lang`. With "reduce motion" switched on in the operating system, every change still happens (Pip moves room to room at once, pictures are still crossed out), and the idle animation, the hops, the lighting up and the confetti fall are left out.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
