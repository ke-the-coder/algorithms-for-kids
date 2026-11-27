<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the wumpus world game (Treasure Cave · 寻宝山洞) from the approved UI mock

## What we're making and why

Build the fifth game in this repo: the wumpus world, told as a treasure hunt inside a hill. Pip, a mouse explorer with a helmet lamp, climbs down into a grid of dark rooms to reach the treasure chest in the far corner. Somewhere in the dark are holes in the floor, and from level 2, Rumbles, a big sleepy monster who must not be woken. Pip can't see into a room until he walks in, but every room he enters gives a clue: **a breeze means a hole in a room next door; snoring means Rumbles is next door.**

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. This one suits the older end (8 to 10) best. The point is not the hunt but what it teaches, which is **logic: the difference between "might be" and "must be". A room is sure to be safe only when it is safe in every cave that still fits the clues.** A child should come away having felt that, not having been told it.

Two things in the game carry the lesson:

- **Pip's notebook.** Beside the cave, a panel shows every way the cave could still be, as little pictures: one picture per place the hole could be. Each new clue rules some pictures out. On level 1 the child crosses them out by hand; from level 2 the notebook does it by itself. When the child taps a dark room to look at it, the notebook marks that room in every picture and says what that adds up to: "Safe in all 5 caves: sure safe!" or "A hole in 1 of 2 caves: maybe!". This is entailment by model checking, drawn for a child.
- **Sure steps and maybe steps.** Walking into a "maybe" room is allowed, and often works out, but the win card counts sure steps and maybe steps separately, and only a hunt made entirely of sure steps earns all three gems.

After a win, a clue map shows the notebook's whole story as a table of pictures: one column per way the cave could have been, one row per clue, a ✗ where a clue ruled a cave out, and the real cave left standing at the bottom.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps an eight-year-old learn by experimenting without feeling punished.

## Where things stand

The repo has four games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`) and Shy Dragons (`n-queens`). `shared/` holds their common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css` and the breadth-first search in `search.ts`. Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting: it sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then look at Turtle Tower and Shy Dragons as the nearest examples of how a game is put together here.

`games/wumpus-world/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and a side column holding the message slot and Pip's notebook. The mock nav at the top is not part of the game. Keys 1 to 7 switch screens, and the hash takes a screen and language (`#check-en`, `#clue-zh-h2` for the second hint stage). The hash `#two-en` opens level 2 from its start.

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 1 (3×3, one hole). Pip in the first room, the chest sparkling in the far corner, all 7 pictures in the notebook and the prompt to cross out the 2 that don't fit the calm first room. **Playable**, with the real rules. |
| 2 | New clue | Pip has stepped right and feels a breeze: swirls, a leaning candle flame, the breeze badge. The notebook asks for the 3 pictures that don't fit. Playable. |
| 3 | Sure or maybe | Sorting done, 2 pictures left. The child has tapped the room below Pip: it glows yellow, Pip's lamp shines on it, each picture rings that room (green ✓ or red), and the verdict says "A hole in 1 of 2 caves: maybe!". Go is ready. Playable. |
| 4 | Oops | Pip walked into that room and fell in the hole: dashed ring and "!", the "Whoops, a hole!" card with "This room was only a maybe", and Climb back. Playable. |
| 5 | Snoring | Level 2 (4×4, one hole and Rumbles). Pip hears snoring; the notebook has a list for the hole and one for Rumbles and crosses out by itself; the room picked is a maybe because of Rumbles. Playable. |
| 6 | Win | Every room revealed, Pip cheering by the open chest, coins and confetti. The card: gems, "Treasure!", sure steps 5 and maybe steps 0, "Every step was a sure one!", and Play again, See the map, Next level. |
| 7 | Map | Level 1's clue map: 7 pictures across the top, 6 rows of clues, the ✗ marks, the gold line of the one that fits everything, and the real cave at the bottom. The legend is in the dock. |

The mock is generated by the script at the bottom of the file:

- **The drawings** are functions that return SVG strings: `pip(face, pose)` with faces `''`, `'happy'`, `'oops'` and `'worried'` and poses `'stand'`, `'cheer'`, `'fall'` and `'head'`; `rumbles(mode)` with `'sleep'`, `'awake'` and `'head'`; `chest(open)`, `candle(breeze)`, `pit(width, front)`, `zzz`, `gem`, `ladder`, `roomPath`, and `miniCave(level, options)`, the little cave pictures used by the notebook, the map and the legend. The scene background (sky, hilltop, soil cross-section, pebbles, crystals, the sign by the way in) is inline markup in the scene `<svg>`. Copy them into the game's `src/art/` as your starting point, and regroup the parts so they can be animated (Pip's eyes, ears and tail; Rumbles' breathing and one opening eye; the candle flame; the chest lid).
- **The strings** are in `STR.zh` and `STR.en`. `|` marks a preferred line break. They are your starting copy.
- **The rules, notebook, hints and map** come from a small sketch in the mock (`buildModels`, `breaks`, `verdictOf`, `crossAll`, `frontier`, `hintInfo`, `renderMap`). Treat that code as a sketch: write the real logic module, with tests, as described below.

The mock was rendered and checked in Chrome at 1280×800, 1024×768, 768×1024, 390×844 and 844×390, in both languages. Its playable screens were driven by a script through crossing out by hand (including tapping a picture that fits), both hint stages, a fall and Climb back, a full level-1 win with only sure steps, and level 2 played through to a win and, separately, into Rumbles' room. Positions and sizes are a reasonable starting point. It is still the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. When your own screenshots show something that looks wrong, fix it.

## The rules

- The cave is a square grid of rooms: 3×3, 4×4 or 5×5. Two rooms are next to each other when they share a side (up, down, left or right), never corner to corner.
- Pip starts in the top-left room, the way in. The treasure is in the bottom-right room. Neither of those rooms ever has a hole or Rumbles.
- Hidden in the other rooms are a known number of holes and, from level 2, Rumbles. A hole and Rumbles never share a room. The HUD always says how many are hidden; the logic needs it.
- Pip can walk into any dark room next to a room he has already been in, or back into any room he has been in.
- Every room Pip has been in shows its clues for good: a **breeze** if a hole is in a room next to it, **snoring** if Rumbles is in a room next to it, and nothing (a still candle flame) if neither.
- Walking into a hole or into Rumbles' room is a mistake, never the end (see "The wrong step").
- You win when Pip reaches the treasure.

## Decisions already made

These are settled; build to them rather than revisiting them.

### Technology

Everything in River Crossing's brief under "Technology" applies unchanged: 2D, web, static, no backend; Vite + TypeScript, vanilla; SVG rendering animated with CSS and the Web Animations API; all art hand-drawn SVG, starting from the mock's; no network requests at runtime; the system rounded-font stack. The game lives in `games/wumpus-world/` and builds to `play/wumpus-world/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **Pip (皮皮)** is a little tan mouse with big pink-lined ears, a pink tail, a yellow miner's helmet with a lamp, and a red scarf. He is brave and curious, never scared. Faces: idle (blinking), happy (on a win), "oops" (round eyes, little "o" mouth, for the hole) and worried (next to a woken Rumbles). He leaves a candle in every room he has been in, which is why those rooms stay lit.
- **Rumbles (呼噜怪)** is a big, round, shaggy periwinkle monster with two small horns, a floppy yellow nightcap with orange stripes, and a pillow. He is always asleep, so he is a sleepy nuisance, not a threat: woken, he opens one grumpy eye and says "Shh!". He must never look frightening.
- **The holes** are dark pits in a room's floor with a breeze curling up out of them. Falling in is a bump, not a disaster.
- The child has no character of their own: they are Pip's guide.

### The cave

The scene is a hill seen in cross-section: sky, grass and trees on top, warm soil cut away below, and the rooms dug into it in a grid, joined by tunnels left to right and by ladders up and down. A ladder from the surface leads down into the first room, by a little signpost with a chest on it.

- **Dark rooms** are deep plum with a faint "?". The ones Pip can walk into next (next to a lit room) have a brighter "?".
- **Lit rooms** are warm and lamp-lit, with a sandy floor and Pip's candle. A breeze shows as blue swirls and a drifting leaf, a leaning candle flame, and a blue breeze badge in the corner; snoring shows as "Z" letters floating up and a purple badge. Use the badges as well as the effects, so a clue never depends on watching an animation.
- **The treasure room** is dark like the others, but the chest glints through the dark with a soft glow and twinkles from the start: the child always knows where they are heading.
- **Rooms found the hard way** (a fall, a wake-up) stay lit afterwards and show what is in them.
- **On a win** every room lights up, showing where the holes and Rumbles really were.

### How it plays

- **Look, then go.** Tap a dark room next to a lit one to look at it: it gets a yellow ring and a bigger yellow "?", Pip shines his lamp at it, and the notebook checks it in every picture (below). Tap the big **Go** button in the middle of the dock, or the same room again, to walk in. Tap another dark room to look at that one instead. This pause before every step is the lesson, so keep it: tapping a dark room must never walk straight in.
- **Walking** follows the tunnels and ladders through lit rooms only, by a shortest route (the shared breadth-first search fits, or a few lines on the grid if it doesn't; don't bend it). Pip hops along tunnels and climbs ladders. The mock just slides him in a straight line; don't copy that.
- **Walking back.** Tapping a lit room walks Pip back there. It costs nothing and doesn't count as a step.
- **Taps that can't do anything.** A dark room that isn't next to a lit one gives a small friendly shake, and the shake is the only feedback.
- **Top bar.** The game's logo and name on the left; in the middle, what is hidden in this cave ("Hidden here: [hole] × 1 [Rumbles] × 1"); the 简体中文/English toggle, the sound button and the full-screen button on the right, as in the other games. The mock leaves out the full-screen button.
- **Dock.** Undo and Restart on the left, Go in the middle (dim until a room is picked, orange and gently bouncing when one is), Hint on the right. On phones the buttons are icon-only, as in the mock.
- **Undo** takes back the last step into a new room, including a fall or a wake-up, and puts the notebook back as it was. Restart starts this cave again.

### Pip's notebook

This is the new idea in this game, so get it right.

- **What it shows.** One list per kind of thing hidden: "Where could the hole be?" and, from level 2, "Where could Rumbles be?". Each picture is the whole cave in miniature (rooms Pip has been in yellow, with their clue icons; the chest in its corner), with the hole, holes or Rumbles drawn where that picture puts them. A hole picture shows only breeze icons and a Rumbles picture only snoring icons, because those are the clues each one has to fit. With two holes, each picture has both.
- **Why two lists.** Breezes depend only on the holes and snoring only on Rumbles, so the two can be checked separately, and showing them separately keeps every picture simple. A room is sure safe when no hole picture has a hole there and no Rumbles picture has Rumbles there. "A hole and Rumbles never share a room" only matters once one of them has been found the hard way. Your tests must show that this never calls a dangerous room safe (see "The logic module").
- **A picture fits** when every room Pip has been in agrees with it: a breeze exactly where the picture has a hole next door, snoring exactly where it has Rumbles next door. A picture never puts anything in a room Pip has been in, and it must agree with anything found the hard way.
- **Crossing out by hand (level 1).** After each new clue, the notebook asks the child to cross out the pictures that no longer fit, telling them how many: "A breeze! A hole must be next door. Tap the 3 caves that don't fit!", then "1 more to cross out.". A crossed-out picture fades, gets a small ✗ badge, and a dashed coral ring on the clue it breaks, so the child can still see why. Tapping a picture that fits gives it a little shake and "This cave fits the clues. Keep it!", and nothing else happens. Pip can't look at or enter a new room until the sorting is done: those taps shake the room and the prompt. On level 1 the crossed-out pictures stay in the list, so the child sees the list shrink from 7.
- **Crossing out by itself (level 2 on).** The child has learned how, so the notebook now does it: right after each clue, the pictures that don't fit get their ✗ one after another and drop out of the list. Say so once, at the first clue of level 2: "From now on, the notebook crosses out caves by itself." From level 2 the lists show only the pictures still standing.
- **Long lists.** Level 3 starts with 91 hole pictures and the bonus level with 253. Show the first pictures that fit on two rows (the mock's 7 on a tablet, fewer on a phone), then a dashed "+ 38 more" tile. Each list's heading shows its own count. The mock adds the lists into one total in the panel header; don't, because "Safe in all 24 caves" reads oddly when 12 of the pictures are about Rumbles.
- **The check.** While a dark room is picked (and the sorting is done), every picture rings that room, green with a ✓ if it is empty there, red if it has something there, and the verdict strip under the lists says what that means:
  - safe in every picture: green, ✓, "Safe in all 5 caves: sure safe!" (on levels with Rumbles, "Safe in every cave that's left: sure safe!");
  - a hole or Rumbles in some pictures but not all: yellow, "?", "A hole in 1 of 2 caves: maybe!" or "Rumbles in 1 of 2 caves: maybe!";
  - in every picture: coral, "!", "A hole in every cave: sure hole!" or "Rumbles in every cave: sure monster!".
  When a room is a maybe for both, name the hole. Count the pictures in the list that decides it, including those behind "+ N more".
- **Words.** Always "sure" and "maybe" (一定, 可能), never "probably" or a percentage. This game is about what is certain, not about chances.

### The wrong step

Walking into a room that wasn't sure safe is allowed. If it turns out to be empty, nothing happens except that it counts as a maybe step. If it holds danger:

1. **A hole:** Pip drops into the pit up to his chest, arms out on the rim, dizzy stars circling, with a dashed coral ring and a "!" badge on the room. The card shows Pip in the hole, "Whoops, a hole!", and one sentence: "This room was only a maybe: a hole in 1 of 2 caves." One button: **Climb back**.
2. **Rumbles:** Pip stops at the edge of the room, worried and trembling; Rumbles opens one grumpy eye with a "Shh!" bubble. The card shows Rumbles' grumpy face, "Shh! Rumbles is sleeping!", "This room was only a maybe: Rumbles in 1 of 2 caves." and **Tiptoe back**.
3. If the room was already a sure hole or sure monster, the sentence says so instead: "This room was a sure hole: there was a hole here in every cave."
4. The button takes Pip back to the room he came from. The room stays lit, showing what is in it; the notebook crosses out every picture that disagrees (by itself, even on level 1, with "Now you know where the hole is!"). It counts as a maybe step.

Never a "game over" screen, and never a forced restart. Rumbles goes back to sleep.

### Hints

Hints come from the logic, so they are right from wherever the child is. Two stages, as in the other games:

- **While pictures are waiting to be crossed out:** first a question, "Check each cave: is there a hole next to the breezy room?" (or, for a calm room, "…is its hole next to a room with no breeze?"); then a picture that doesn't fit glows, with the reason: "This cave doesn't fit: there's no hole next to the breeze. Tap it!". Use the clue that picture actually breaks for the wording; the mock has the three cases.
- **Otherwise:** first "Which dark room is safe in every cave that's left?"; then the sure-safe room Pip can walk into that is nearest the treasure gets a pulsing ring and a bouncing pointer: "This room is safe in every cave. Tap it, then Go!". Every level is built so that such a room always exists until Pip reaches the treasure (see "Levels").
- If the child has picked a maybe room, the second stage still points at the sure-safe room. It never points at a maybe.

### Endings

- **Winning:** Pip cheers by the chest, the lid flies open, coins pop out, confetti falls, and every room lights up. The card shows gems, "Treasure!", "Pip made it to the chest!", two chips (✓ sure steps, ? maybe steps), then "Every step was a sure one!" or "2 steps were only maybes. Next time, try sure steps only!".
- **Steps** are entries into rooms Pip hadn't been in, the treasure room included. A maybe step is any step into a room that wasn't sure safe at that moment, whether or not it went wrong. Walking back doesn't count. Undo takes a step back off the count.
- **Gems:** three for no maybe steps, two for one, one for more. Winning once unlocks the next level. Buttons: **Next level** (primary, when there is one), Play again, See the map.
- **Play again** plays the level's next cave (see "Levels"); Restart replays the same one.
- **Progress** (best gems per level, the furthest level reached, which cave is next on each level) is saved in `localStorage` under `wumpus-world.progress`. The game opens at the furthest level reached.

### Captions

On level 1 the message slot teaches the game: "Help Pip find the treasure! A breeze means a hole is next door." at the start, then after each sorting "2 caves left. Find a room that's safe in every one!" (or "Only 1 cave left! Now you know where the hole is."). Level 2 starts with Rumbles: say that he is asleep somewhere in this cave and that snoring means he is next door, then show the "crosses out by itself" line at the first clue. From level 3 the slot stays empty unless there is a hint, a card or one of the notebook's short notes. The mock's level-2 caption runs these two ideas together; split them as described.

### Levels

Levels are data. Each level has a few hand-made caves, used in turn; each cave's mirror image (swap rows and columns, which keeps the way in and the treasure where they are) is a free extra cave. Rooms are (row, column) from the top left, so the way in is (0,0).

| Level | Cave | Hidden | Crossing out | Pictures at the start | Caves (each also mirrored) |
|---|---|---|---|---|---|
| 1 | 3×3 | 1 hole | by hand | 7 | hole at (1,1) · (0,2) · (1,2) |
| 2 | 4×4 | 1 hole, Rumbles | by itself | 14 + 14 | hole (1,2), Rumbles (2,0) · hole (0,3), Rumbles (3,2) · hole (2,2), Rumbles (0,3) |
| 3 | 4×4 | 2 holes, Rumbles | by itself | 91 + 14 | holes (1,2) (2,0), Rumbles (3,1) · holes (0,2) (3,1), Rumbles (2,0) · holes (1,3) (2,1), Rumbles (3,0) |
| 4 (bonus) | 5×5 | 2 holes, Rumbles | by itself | 253 + 23 | holes (0,2) (3,2), Rumbles (2,0) · holes (2,2) (1,4), Rumbles (4,1) · holes (1,3) (3,0), Rumbles (3,3) |

The first cave of levels 1 and 2 is the mock's. Level 1's three caves and their mirrors (the one with the hole in the middle is its own mirror) are every place the hole can go except the two rooms next to the way in, which would make the very first step a guess. On the other levels no cave is a mirror of another, so each level has six different caves.

**Every cave must be fair:** starting from the way in and only ever stepping into rooms the notebook calls sure safe, Pip must be able to reach the treasure. All the caves above, and their mirrors, were checked this way. Most possible caves are *not* fair: 672 of the 1,092 possible 4×4 caves with two holes and Rumbles, for example holes at (0,3) and (2,1) with Rumbles at (3,1), where after five sure steps every way on is a maybe. So never generate caves at random without the same check. If you add or change a cave, the tests must prove it fair.

For the cave sizes, keep the mock's approach: the cave is a fixed block in the scene and the rooms shrink as the grid grows. At 5×5 check on a phone that each room is still a comfortable tap target, and shrink the scenery around the cave before the rooms.

### The clue map

Behind See the map after a win. It is aimed at older children and the adult next to them.

- **It is a truth table drawn as pictures.** Columns are every way the cave could have been, before any clue: one picture each across the top. Rows are the rooms Pip entered, in order, each with a tiny cave picture with that room ringed, its clue ("Breeze", "No breeze", "Snoring"), and the way in marked on the first row. Rooms found the hard way get rows too. Walking back adds nothing.
- **Cells:** a green ✓ while a column still fits, a coral ✗ in the row whose clue ruled it out, and nothing after that. Each column's line runs down to its ✗ in lilac; a column that fits every clue runs to the bottom as a thick gold line. The right-hand edge says how many are left after each row ("5 left").
- **At the bottom,** the real cave, with all its clues, in a gold frame with a star: "The real cave". If the hunt ended with more than one picture standing (Pip didn't need to know everything to get there safely), show all the survivors, the real one starred, and say so: "Pip didn't need to know which one!". That is a lesson in itself: you only need to be sure of a safe way.
- **Level 1** is exactly the mock: 7 columns in their natural order.
- **From level 2,** draw one table for the holes and one for Rumbles, each labelled. Sort each table's columns by the row that ruled them out, earliest first and the survivors last, so the table reads as a staircase going down to the right: you can see which clues did the most work. When a table has more than 12 columns, draw each column as a thin bar with a small ✗ dot instead of a picture, and draw pictures only for the survivors. On phones the panel scrolls.
- **The legend** sits in the dock, as in the mock: a cave that could be, fits the clues, crossed out by this clue, the real cave. Its other button is Back.
- Everything on the map (columns, rows, which row ruled out each column, the order) comes from the logic module. Nothing is typed in.

### Layouts

Follow the mock. **Tablet and laptop (the main target):** HUD row, then the scene, then the dock. The scene is drawn in a 1200×590 space, scaled to fit, anchored to the bottom, with the scenery bleeding past the edges so no window shape shows bars. The cave sits on the left; the side column (message slot on top, the notebook under it) starts just past the cave, which the mock works out from the scene's screen position. **Phone portrait:** the message slot on top, the scene cropped to the hill in the middle, the notebook as a panel under it, then the dock. **Phone landscape:** the HUD floats over the sky, the scene is cropped to the hill, and the side column keeps the right edge; there the notebook scrolls, which is acceptable. Keep the side column and the notebook painted above the scene, which bleeds past its box (the mock had to fix exactly this in portrait).

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A`, sky `#A6DCF2`. New for this game:

- soil `#CC9461` → `#B07646` → `#93603A`, with darker layer lines; grass `#7CC66A`;
- lit rooms `#FFF1CF` → `#F6CF8C` with floor `#DDA86C` and outline `#7A4E2E`; dark rooms `#2A1F33` → `#3C2C40`; tunnels and ladders in wood `#8A5A3A`;
- breeze blue `#3E8DBA` (badge on `#E2F3FB`, swirls `#7DC2E6`); snoring purple `#7B5FD0` (badge on `#EEE8FF`, letters `#8D74E0`);
- Pip: fur `#CDB79D` / `#8C7458`, belly `#F5E9D8`, pink `#F4A7B6`, helmet `#FFD24A`, scarf `#EC5A43`;
- Rumbles: `#8E9CE6` / `#5866B8`, belly `#E3E7FB`, nightcap `#FFD24A` with `#FF8F3F` stripes;
- the chest `#C97A3D` / `#7A4219` with gold bands; gems `#5BC0EB`;
- the notebook's pictures: rooms `#E8DEEC`, visited rooms `#FFD978`, on soil `#B98150`;
- verdicts: safe on `#DDF5E7`, maybe on `#FFEDB0`, danger on `#FFE0DA`.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Treasure Cave · 寻宝山洞**; the folder and slug stay `wumpus-world`. Pip is **Pip · 皮皮** and the monster is **Rumbles · 呼噜怪**. In Chinese, a hole in the floor is 坑, never 洞, which would read as the cave itself; a room is 房间; the notebook's title is 符合线索的山洞. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. The mock's strings are your starting copy. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points). Name rooms in labels and announcements by row and position ("row 2, room 1"; 第 2 行第 1 个房间), counting from 1.

## Motion and sound

The mock has the idle loops and a plain slide for walking, so most of this is not in it.

- **Idle:** Pip breathes and blinks and his tail sways; candle flames flicker; breeze swirls drift and the leaf rocks; "Z"s float up; Rumbles' tummy rises and falls when he is shown; the chest twinkles in the dark; clouds drift.
- **Looking:** the lamp beam fades in towards the picked room. **Walking:** Pip hops along tunnels and climbs ladders, and a room lights up from the doorway as he enters; the clue effects start a beat later, so the child notices them.
- **The notebook:** on level 1, a crossed-out picture puffs and its ✗ pops; from level 2, the ✗s go down the list one after another and the list closes up. The verdict strip slides in.
- **Reactions:** the dark-room shake; the drop into the hole with a small bounce and stars; Rumbles' eye snapping open and the "Shh!" bubble.
- **Win:** the lid flies open, coins pop, the rooms light up one after another from the way in, confetti falls, the gems pop in.

Respect `prefers-reduced-motion`: keep the state changes (Pip still moves room to room, instantly; pictures still get crossed out), and drop the decoration. The mock's reduced-motion rules show the floating letters and coins at rest.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores: a soft footstep per room walked, a rising airy whoosh when Pip feels a breeze, a low two-note snore for snoring, a soft paper "puff" per crossed-out picture, a bright chord for "sure safe" and a questioning two notes for "maybe" when the verdict appears, a "boing" for the dark-room shake, a slide-and-bump for the hole, a sleepy grumble for Rumbles, and a fanfare with one chime per gem for a win. The mute button and its saved setting (`wumpus-world.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers; the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring: Tab moves through the rooms Pip can go to, then the notebook's pictures while they can be crossed out, then the buttons; the arrow keys move between rooms in the cave; Enter or Space on a dark room looks at it, and again walks in; G is Go; Escape clears the picked room and closes a card or the map. Each room's label says where it is and what is known ("Row 1, room 2: visited, a breeze"; "Row 2, room 2: dark, next to a lit room"), and each picture's label says where it puts the hole and whether it is crossed out. Announce what happens in a polite live region ("A breeze! 2 caves left.", "Sure safe: safe in all 5 caves."). Don't rely on colour alone: clues have badges as well as effects, verdicts have ✓, ? and ! icons, crossed-out pictures have a ✗ badge, and hint targets get a pointer as well as a coloured ring.

## How it should be built

### Order of work

1. **The logic and its tests** in `games/wumpus-world/src/logic/`, before any drawing. Prove every cave fair first.
2. **The game:** art, scene, the notebook, cards, map, sound.

The reasoning here (picture lists, fitting, "safe in every picture") is particular to this game; keep it in the game. Use the shared breadth-first search for Pip's walking route if it fits cleanly; otherwise a few lines in the game are fine. Nothing new should go into `shared/` unless another game already needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type Room = readonly [row: number, col: number];
type Cave = {
  holes: readonly Room[];
  rumbles: Room | null;
};
type Level = {
  id: number;
  size: 3 | 4 | 5;
  holes: 1 | 2;
  rumbles: boolean;
  crossOutByHand: boolean;   // level 1 only
  caves: readonly Cave[];    // used in turn, each also mirrored
};
type Clue = { breeze: boolean; snore: boolean };
// one picture in the notebook: where it puts the hole(s), or Rumbles
type Picture = { kind: 'hole' | 'rumbles'; at: readonly Room[] };
```

It needs, at least: the rooms next to a room; the clue in a room for a given cave; every picture for a level, before any clue (all ways to put that many holes in the rooms other than the way in and the treasure, and every room for Rumbles); **the first clue a picture breaks**, given the rooms visited in order and the rooms found the hard way (or that it fits them all), which feeds the dashed ring, the hint wording and the map; the pictures still standing; **the verdict for a room** (for each list, how many pictures put something there out of how many, and sure safe, maybe, sure hole or sure monster); the rooms Pip can walk into; a step into a room (new clue, fell in, woke Rumbles, or treasure) and its effect on the notebook; **whether a cave is fair** (from the way in, keep entering rooms that are sure safe until none are left, and see whether the treasure was reached; entering a sure-safe room only ever adds clues, so this is the same as asking whether any all-sure route exists); the walking route between two lit rooms; the hints for both phases; gems from a game's steps; mirroring a cave; and **the map's table**: its columns, rows, which row ruled out each column, the column order, and the survivors.

Test the logic with Vitest. At minimum:

- clues: a breeze exactly when a hole is next door and snoring exactly when Rumbles is, with corners never counting;
- picture counts before any clue: 7 for level 1; 14 and 14 for level 2; 91 and 14 for level 3; 253 and 23 for the bonus level;
- the mock's level 1: 7 pictures, 5 after the calm way in, 2 after the breeze at (0,1), and 1 after the breeze at (1,0); at the 2-picture point, (1,1) is "a hole in 1 of 2" and (1,0) is sure safe;
- **soundness, over every cave in every level and its mirror:** after any order of entering rooms (try many random orders, including steps into maybe rooms that happen to be empty), the real cave is always among the pictures still standing; a room called sure safe never holds a hole or Rumbles; a room called sure hole always holds a hole and one called sure monster always holds Rumbles;
- **fairness:** every cave in the table, and its mirror, is fair; the 3×3 cave with the hole at (0,1), and the 4×4 cave with holes at (0,3) and (2,1) and Rumbles at (3,1), are not; no two caves in a level are the same or mirrors of each other;
- following the second-stage hint from the way in reaches the treasure on every cave using only sure steps, and the hint never points at a maybe;
- crossing out by hand only crosses out pictures that don't fit, and level 1 won't let Pip look or move while one is left;
- a fall or a wake-up leaves Pip in the room he came from, marks the room as found, and crosses out every picture that disagrees with it;
- steps and gems: walking back doesn't count; falls, wake-ups and lucky maybe steps all count as maybe steps; 3, 2 and 1 gems for 0, 1 and more;
- the map for the mock's level-1 win: the start row rules out the pictures with the hole at (0,1) and (1,0), the second row those at (1,2), (2,0) and (2,1), the third the one at (0,2), and (1,1) survives; from level 2 the columns come out sorted into a staircase.

### Other repo rules

The credit line goes in `index.html` inside `#app` as plain text with no links (see repo-structure). Write the `<title>` as `Treasure Cave · 寻宝山洞` and the description as English then Chinese, so the hub picks them up. Settings are saved under `wumpus-world.<name>` except the shared language. Games never import from each other.

## Out of scope

Accounts, saving progress to a server, leaderboards, a level-select screen, caves generated at random (a good later idea, with the fairness check as the filter), caves bigger than 5×5 or with more than two holes (the notebook can't show them in a way a child can read), Rumbles moving, the classic game's arrow (a good later idea: a lullaby Pip can use once, only when he is sure where Rumbles is), chances and probabilities (a cave where you *have to* guess, like the 3×3 one with the hole by the way in, belongs to a later game about uncertainty), two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level, every cave, and at least one mirrored cave; at least one level with only sure steps and one with a maybe step, checking the gems and both endings of the card;
- crossing out by hand on level 1, including tapping a picture that fits and trying to move before the sorting is done; the notebook crossing out by itself from level 2; the "+ N more" tile on levels 3 and 4;
- every verdict: sure safe, maybe (for a hole and for Rumbles), sure hole, sure monster;
- the fall and Climb back, the wake-up and Tiptoe back, and walking into a room that was already a sure hole;
- both hint stages while sorting and while choosing a room, including with a maybe room picked;
- walking back to lit rooms along tunnels and ladders, and the dark-room shake;
- the map after a short level-1 win, after a win that left more than one picture standing, and on level 3 or 4 with the staircase and the thin bars;
- undo (including after a fall), restart, play again moving to the next cave, a level unlocking, progress surviving a reload, the language toggle both ways, mute, full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on. Check the 5×5 cave on a phone in particular.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side: write `games/wumpus-world/README.md` in the same shape as the other games' (how to play, how it is put together), add the game to the root README's table and to the list of folders in its `npm run dev` line, bring `docs/repo-structure.md` up to date (its status line and the tree), and run `npm run release` so `play/wumpus-world/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, and anything you could not verify or chose to leave out.
