<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the sliding picture puzzle (Say Cheese! · 拍全家福) from the approved UI mock

## What we're making and why

Build the next game in this repo: the sliding tile puzzle, told as animal friends lining up for a group photo. The friends stand in a wooden picture frame, one to a square, with one square empty. A friend next to the empty square can slide into it. When everyone is in their own spot, Owl the photographer jumps into the empty corner, the camera flashes, and the photo is taken. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #4, "Sliding picture puzzle", with a longer note under "C". [algorithms.md](../../../docs/algorithms.md) explains it under #4.)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the picture but what it teaches: **a good guess at how far you are from done tells you where to look, but not always which way to go.** Each friend wears a paw badge with the number of steps from their spot: their footprints. Each slide moves one friend one square, so it changes the total footprints by exactly one. The total therefore never overcounts: at the start, the photo is at least that many slides away. Sometimes, though, every slide adds a footprint, and someone has to make way before everyone can get closer. For the adult, this is A* search with the Manhattan distance as its heuristic (h₂). The heuristic is admissible, so A* still finds a quickest way, while looking at far fewer positions than blind search. A child should come away having felt that, not having been told it.

Four things in the game carry the lesson:

- **Footprints.** The HUD shows every footprint as a pip in its friend's colour, plus the total. Each slide floats a green −1 or a purple +1 over the friend who moved, so "warmer" and "colder" are visible all the time. The total at the start is the fewest slides possible. Every slide that adds a footprint costs two slides in the end: one away, and one to come back.
- **Level 3, "Make way · 让一让".** Both first slides add a footprint. The quickest way is 6 slides: the 4 starting footprints, plus one step aside and back. A child who only ever takes footprints away is stuck at once. Whenever every slide adds a footprint, the caption says so and asks "Who could make way?".
- **"Even better?"** When everyone is in place but the photo took more slides than needed, Owl takes the photo anyway ("What a lovely photo!"). Then Owl says how many slides went away from the spots, and that it knows a way with fewer. It shows the child's slides beside the quickest number of "?" slides. It never says how.
- **The map.** After a level, the ways the friends can stand are drawn as dots (small pictures on the 2×2 level), in columns by how many slides they are from the photo. The child's route (orange) and the quickest route (green) run across them. Purple dots are the ways Owl looked at to find the quickest. A small panel compares how many ways Owl had to look at when counting footprints, counting friends not in place, and not counting at all: 8, 10 and 33 on level 3; 20, 132 and 3,697 on the 3×3 bonus level, out of 181,440.

The child makes every choice. Earlier candidates were held back because they turned into demos, where the child pressed a button and watched (see "Held for review" in next-game-options.md). So there is no auto-play and no "watch the solution" button, and the hint shows one slide at a time.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has six built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`), Shy Dragons (`n-queens`), Treasure Cave (`wumpus-world`) and Little Train Yard (`train-yard`). Several others have briefs or mocks only; check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then read these relatives' READMEs and source:

- **Little Train Yard** is the most recent game built from a mock in this style. It has the same HUD, message slot, cards, map view, saved progress and cue scores, so it is the closest in code shape.
- **Turtle Tower** has the two-stage hints and the map built on a search.
- **River Crossing** has the full-screen button; copy it from there.
- **Lantern Bridge** (`bridge-and-torch`) has a brief and mock in the same style. Its "Even faster?" card is the model for this game's "Even better?". If it has been built by the time you start, it is the nearest in lesson shape, and its uniform-cost search is A* without the guess.

Don't import from any of them; copy what you need.

`games/sliding-puzzle/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and one message slot for captions and cards. The mock nav at the top is not part of the game. Keys 1 to 7 switch screens. The hash takes a screen and a language (`#win-zh`), plus `-h1` or `-h2` for a hint stage (`#start-zh-h2`) and `-lv1` to `-lv5` for the level (`#start-en-lv5`, or `#map-en-lv5` for the 3×3 map).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 2, "Picnic photo" (2×3), at its start: 6 footprints, 0 slides, and the first caption. Owl stands by the camera on the left, and the photo to take sits on an easel on the right. **Playable** with the real rules, to every ending. |
| 2 | Make way | Level 3 at its start, where both slides add a footprint. The caption is the dark "Every slide from here adds a footprint… Who could make way?", and Owl thinks. Playable. |
| 3 | Oops | Level 2, with a friend far from the empty spot tapped: the "Can't jump!" card with OK, and the friend's worried face. Playable once the card is closed. |
| 4 | Even better? | Level 3 finished in 8 slides: Duck slid down and straight back up first. The photo is taken, Owl is in the corner, and Owl's card shows + − + − − − − − = 8 beside six "?" = 6, with Keep this photo and Try again. Playable: Hint steps back and hints. |
| 5 | Cheese! | Level 3 finished the quickest way, in 6 slides: three stars, the photo, + − − − − −, "That's the quickest way!", and Play again, See the map and Next level. Confetti falls. |
| 6 | Map | Level 3 after the 8-slide route: 58 of its 360 ways to stand, both routes, Owl's looks in purple, and the comparison 8 / 10 / 33. |
| 7 | Album | "Photo album": the five levels, each with its photo, its size, its starting footprints and its stars. Each card opens that level on screen 1. |

The mock is generated by the script at the bottom of the file:

- **The drawings** are functions that return SVG strings:
  - `bunny`, `fox`, `bear`, `frog`, `duck`, `cat`, `pig`, `penguin` and `owl` draw head-and-shoulders portraits in a 120×120 box centred on (0, 0). Each takes a mood, `'idle'`, `'home'`, `'cheese'` or `'worried'` (Owl also has `'think'`), and a direction for the eyes to look: toward the friend's own spot. They are built from `bigEye`, `arcEye`, `eyes`, `mouth`, `cheeks` and `shoulders`. `ART` maps each id to its drawing, and `CH` holds each friend's colour.
  - `owlBody(m)` draws Owl standing by the camera, with the moods `'idle'`, `'think'`, `'worried'` and `'happy'`. `cameraArt(flash)` draws the camera on its tripod.
  - `backdrop(lv)` draws each level's photo in picture units, 120 per square: sky, sun, rainbow, clouds, grass and flowers, from `THEMES`. **Each friend's square shows its own piece of the photo**, so the rainbow is broken while the friends are scattered and joins up as they get home. `photo` and `photoSVG` draw the finished photo for the easel, the cards and the album, and `miniBoard` draws the map's little pictures.
  - `renderBg` draws the meadow, `renderFrame` the wooden frame on its easel feet, and `renderPol` the photo to take on its easel. `fpArt` draws the footprint badge, `chevArt` the nudging arrow on a friend who can slide, and `renderGap` the dashed empty spot and the hint's arrow. Then come `floatFx` (the ±1 pill and the sparkles), `flashFx` and `confetti`.

  Copy all the art into `src/art/` as your starting point, and regroup the parts so they can be animated: eyes, mouths, Owl's wing and the camera's flash.
- **The geometry** is in `POS`: the wide, portrait and short-landscape scenes. Each has its view box; the frame's area (centre, bottom, room, and the largest square); the ground line; and the places of Owl, the camera, the easel (with its scale and tilt) and the sun. `geom` sizes the squares so 2×2, 2×3 and 3×3 all fill the frame's area, and `cellXY` places a square.
- **The motion** is CSS on persistent groups. Each friend is one group, moved with a transform transition (200 ms, with a slight overshoot), so slides animate. The photo's timing is in `slide`: Owl jumps in at 500 ms, the flash comes at 1,500 ms, and the card at 2,700 ms. Keep the timing as the starting point.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. In a card or caption, `{a}` becomes the friend's head in a ring of their colour; in plain text, it becomes their name. `fillT` keeps a friend's head and the punctuation after it on one line. The strings are your starting copy, with the changes under "Words and language".
- **The rules, search, hints and map** come from a small sketch in the mock: `moves`, `tdist`, `H2`, `H1`, `stuck`, `astar`, `blind`, `allDist`, `distOf`, `bestStep`, `bestRoute`, `sampleRoute`, `starsFor`, `onTrack`, `rewind`, `hintInfo`, `hint1Card`, `captionFor` and `renderMap`. Treat that code as a sketch. Write the real logic module, with tests, as described below.

The mock was rendered and checked in Chrome at 1024×768, 768×1024, 390×844 and 844×390, in both languages. A script drove its playable screens with real clicks and taps, through:

- a stuck friend tapped twice: the "Can't jump!" card, then only the warning caption;
- both hint stages;
- level 2's quickest way to the win, the map and back, and Next level;
- level 3's 8-slide route to "Even better?", then Hint (which steps back), Try again, and Keep this photo;
- Undo, Restart, the arrow keys and a language switch;
- a window resize during the photo;
- reduced motion;
- the album opening the 3×3 level and its hint, and the 3×3 map;
- a phone, with touch, through level 3's quickest way.

One thing to know when you automate taps: a friend's group holds the whole photo, clipped to their square, so the browser's bounding box of the group is the whole photo. Aim automated taps at the friend's tap area (`.hit` in the mock), not at the group.

Positions and sizes are a reasonable starting point. The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. When your own screenshots show something that looks wrong, fix it.

## The rules

- **A level** is a board of R rows and C columns (2×2, 2×3 or 3×3), its friends, and their starting places. The friends are numbered 1 to R × C − 1. Friend *k*'s spot is square *k*, counting row by row from the top left. The last square, bottom right, is Owl's: it is the one that is empty in the photo.
- **A position** is which friend stands in each square. Exactly one square is empty.
- **A slide** moves a friend from a square next to the empty one (above, below, left or right, never diagonal) into it. It moves one friend one square.
- **The photo:** every friend is in their own spot, and the empty square is bottom right.
- **Footprints.** A friend's footprints are their steps from their spot: rows apart plus columns apart. The total footprints are all the friends' footprints added up. Owl and the empty square don't count.
- **Every slide changes the total by exactly 1**, because it moves one friend one square along a row or a column. So:
  - the slides left are never fewer than the footprints;
  - slides left minus footprints is always even;
  - a finished game took the starting footprints plus 2 for every slide that added a footprint.

  The "Even better?" card and the map lean on this.
- **Stuck:** a position, not the photo, where every slide adds a footprint.
- **Not every arrangement can become the photo:** exactly half can't. Every level's start can; a test checks this. Never mention it on screen.
- **Ways to stand** that can be reached: 12 on 2×2, 360 on 2×3 and 181,440 on 3×3. The furthest is 6, 21 and 31 slides from the photo.
- **On a quickest way:** slides so far, plus the fewest slides from here to the photo, equals the level's quickest. Hints, rewinding and the map all use this test.
- **The ending.** There is only one: everyone gets home and the photo is taken. In the quickest number of slides, it is **a win**. In more, it is **"Even better?"**. There is no way to fail.
- **Stars:** 3 for the quickest. 2 for up to 4 slides more, which is one or two slides away beyond what was needed. 1 for more than that.
- Undo takes back the last slide, and Restart starts the level again. Neither costs anything.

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

The game lives in `games/sliding-puzzle/` and builds to `play/sliding-puzzle/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **The friends** are Bunny (a purple collar), Fox, Bear, Frog, Duck (a blue bow), Cat (grey with stripes), Pig and Penguin. Each has a clear shape and colour, so a child can find them at a glance: long ears, pointed ears, round ears, eyes on top, a beak, stripes, a snout, a white face. Which friend is number 1, 2, 3… belongs to the level, not the animal. Their colours, used for their footprint pips and the ring of their head in sentences, are Bunny `#8E6BD1`, Fox `#E8772E`, Bear `#8A5A36`, Frog `#3FA45B`, Duck `#D9A400`, Cat `#7A8794`, Pig `#E86F92` and Penguin `#2F6FA8`. Their moods are:
  - idle: breathing and blinking, eyes turned toward their own spot;
  - home: in their spot, eyes closed in a smile;
  - cheese: the photo, a big open smile and a little bounce;
  - worried: after a tap that can't slide.
- **Owl (猫头鹰)** is the host and the photographer. Owl wears a red beret and stands by the camera on its tripod. Owl thinks while a hint is up or when the friends are stuck, looks worried after an oops, and is happy at the photo, when Owl hops into the empty corner. Owl is a companion, not a teacher, and has no name beyond "Owl".
- **The photo to take** stands on an easel on the right, with its name on the polaroid's border.
- The child has no character of their own.

### How it plays

- **Tap a friend next to the empty spot**, and they slide in. A soft white arrow on the edge of each friend who can slide points at the empty spot and nudges gently. The empty spot has a dashed outline.
- **After each slide:**
  - a pill floats up from the friend: green **−1** with a paw when they got closer to their spot, purple **+1** when they went further away;
  - the friend's badge changes, and in the HUD a pip pops in or out;
  - the caption says what happened: "Frog is one step closer to their spot: one footprint fewer!", "Frog stepped away from their spot: one more footprint." or "Frog is in their spot!". When a friend gets home, their badge becomes a green tick, sparkles go off, and they smile.
- **Stuck.** Whenever every slide adds a footprint, the caption is the dark "Every slide from here adds a footprint… Who could make way?", and Owl thinks. This comes before the caption about the last slide.
- **Taps that can't do anything:**
  - a friend not next to the empty spot: the friend shakes and looks worried. The first time on a level, the "Can't jump!" card opens. After that, only the coral caption "Only a friend next to the empty spot can slide into it." shows;
  - the empty spot: nothing;
  - taps during the photo and on a finished level: a small shake, nothing else.
- **Top bar.** On the left, the game's logo (three smiling squares in the friends' colours in a 2×2 frame, the fourth square empty and dashed) and its name. In the middle, the counter: a paw, the label "Footprints", one pip per footprint (grouped by friend, in their colours, or a single green dot when none are left) and the total; then a divider, the slide icon, "Slides" and the count. On the right, the 简体中文/English toggle, the **Album** button (the mock's grid icon), the sound button and River Crossing's full-screen button. The mock leaves out the Album and full-screen buttons. Add full screen as in River Crossing, hidden where the browser can't do it. On phones the pips and labels hide and only the numbers show, and the title hides before anything else does, as in the mock.
- **Dock.** Undo and Restart on the left, Hint on the right. On phones the buttons are icon-only, as in the mock.
- **The caption** is always up when no card or hint is. It leads with the footprints, because they are the point.

### The oops card

"Can't jump!" is coral and dashed, with **OK**, as in the mock. It pictures the friend, a jump arrow crossed out, and the empty spot, and says "Only a friend next to the empty spot can slide into it." It opens once per level; later taps get the shake and the caption only. Nothing is counted.

### "Even better?"

This is the lesson's moment, so get it right.

- **When:** everyone is in place, in more slides than the quickest.
- **The scene:** the photo is still taken. Owl hops in, the camera flashes and everyone smiles, because they did make it. Owl then thinks.
- **The card** is Owl's thinking card (plum). It shows:
  - Owl's head, "Even better?", and "What a lovely photo! But 2 slides went away from the spots. I know a way with 2 fewer. Can you find it?" Both numbers come from the game: the slides that added a footprint, (slides − starting footprints) ÷ 2, and the slides more than the quickest;
  - "Your way": the child's slides, each a green "−" or a purple "+", then = and the total;
  - "My way": as many dashed "?" as the quickest, then = and the quickest in green;
  - **Keep this photo** completes the level with its stars (2 or 1) and opens the win card. **Try again** (primary) restarts the level.
- It must never feel like a penalty. The words are warm, and Keep this photo is always there.

### Hints

Hints come from the search, so they are right from wherever the child is. The Hint button cycles through two stages and then off, and **the hint turns off after each slide**, as in the mock, so the child decides every slide and asking again is one tap.

- **First ask:** a yellow card with a question that fits the moment, picturing the friends who can slide, each with the −1 or +1 their slide would make:
  - **stuck:** "Think: every slide here adds a footprint. Who could step aside now and come back later?";
  - **a trap**, where the quickest slide adds a footprint although another slide takes one away: "Think: the slide that takes a footprint away isn't always the best one. Is someone in the others' way?";
  - **otherwise:** "Think: which slide takes a footprint away?".

  While a hint is up, Owl thinks.
- **Second ask:** the next slide of a quickest way from here. When several are quickest, it picks the one that leaves the fewest footprints, and then the first in this order: the friend above the empty spot, to its right, below it, to its left. A yellow arrow in the empty spot shows the slide, and the friend's ring pulses yellow. The card says "Slide Frog right." or, when the slide adds a footprint, "Let Frog make way for now: slide right.".
- **After "Even better?"**, Hint steps back to the last position that was still on a quickest way and shows the first ask there. The friends slide back to their places, as Undo does.

### The photo, and winning

- **The photo:**
  - the last slide lands, and the caption says "Everyone's in place! Owl sets the timer…";
  - after about 0.5 s, Owl hops off the grass and pops into the empty corner. The badges and arrows go, and everyone wears their cheese face;
  - after about 1.5 s, the camera flashes, and the caption says "One, two, three… cheese!";
  - after about 2.7 s, the win card opens, or "Even better?".
- **The win card** sits top centre over the sky, with confetti falling. It shows:
  - the stars, the photo as a polaroid, "Say cheese!" and "Everyone is in place for the photo.";
  - the slides, with the slide icon, and the child's slides as "−" and "+";
  - "That's the quickest way!" in green, or "The quickest way takes 6 slides. Try again?" in orange after Keep this photo;
  - **Play again**, **See the map**, and **Next level** (primary, when there is a next level).
- **Progress** is saved in `localStorage` under `sliding-puzzle.progress`:
  - each level's best stars;
  - the furthest level reached.

  A win and Keep this photo both complete a level and unlock the next. The game opens at the furthest level reached.

### Levels

Levels are data. "Footprints" is the total at the start, and "Quickest" the fewest slides, from the search. "Away" is how many slides of the quickest way add a footprint: (Quickest − Footprints) ÷ 2. "On the quickest way" counts the positions where the slides from the start plus the slides to the photo equal the quickest, and "Plans" counts the different quickest ways. "Owl looks" gives the positions A* looks at from the start, counting footprints / counting friends not in place / not counting at all (breadth-first), with the tie-breaking under "The search".

| Level | Board | Friends 1, 2, 3… | Start | Footprints | Quickest | Away | Ways to stand | On the quickest way | Plans | Owl looks |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 · Three friends | 2×2 | Bunny, Fox, Bear | `2310` | 4 | 4 | 0 | 12 | 5 | 1 | 5 / 5 / 8 |
| 2 · Picnic photo | 2×3 | Bunny, Fox, Bear, Frog, Duck | `412530` | 6 | 6 | 0 | 360 | 7 | 1 | 7 / 8 / 32 |
| 3 · Make way | 2×3 | Cat, Pig, Duck, Penguin, Frog | `413250` | 4 | 6 | 1 | 360 | 7 | 1 | 8 / 10 / 33 |
| 4 · By the pond | 2×3 | Frog, Duck, Penguin, Fox, Bear | `241530` | 8 | 12 | 2 | 360 | 13 | 1 | 24 / 56 / 146 |
| 5 · Big group photo (bonus) | 3×3 | Bunny, Fox, Bear, Frog, Duck, Cat, Pig, Penguin | `812536470` | 10 | 14 | 2 | 181,440 | 22 | 2 | 20 / 132 / 3,697 |

"Start" lists the squares row by row: the friend's number, and 0 for the empty spot. Each level has its own sky for the photo (the mock's `THEMES` 0, 1, 2, 3 and 1).

What each level is for, and the routes your tests should hold. Following the second ask from the start gives:

1. **Three friends.** Bear down, Fox right, Bunny up, Bear left: 4. On 2×2 the footprints are exact everywhere: in all 12 ways to stand, the footprints equal the slides left. So the level teaches the control and the counter, and the countdown to 0 works perfectly.
2. **Picnic photo** (the mock's screen 1). Bear right, Duck right, Frog down, Bunny left, Fox left, Bear up: 6. Every slide of the quickest way takes a footprint away; the only other first slide, Fox down, adds one.
3. **Make way** (the mock's lesson level). Frog right (making way), Pig right, Penguin down, Cat left, Pig up, Frog left: 6. Both first slides add a footprint, so the first ask is "stuck". The mock's 8-slide route (Duck down, Duck up, then the quickest from there) ends on "Even better?" with 2 slides away, 2 fewer and 2 stars.
4. **By the pond.** Penguin right, Bear right, Duck down (making way), Fox left, Frog left, Penguin up, Bear right (making way), Duck right, Fox down, Frog left, Duck up, Bear left: 12. The friends have to make way twice, at slides 3 and 7, and both are stuck positions. Always taking a footprint away when possible wanders here.
5. **Big group photo** (bonus). Cat down (making way), Bear right, Duck right, Penguin down, Bunny left, Fox left, Bear up, Duck right (making way), Penguin right, Frog up, Pig left, Penguin down, Duck left, Cat up: 14. Slide 1 is a stuck position, and slide 8 is the trap: Duck right adds a footprint while another slide would take one away. With 181,440 ways to stand, the map can't draw them all. It draws the 20 that Owl looked at, which is the A* moment.

The first ask along those routes is "stuck" at level 3's slide 1, level 4's slides 3 and 7 and level 5's slide 1, "trap" at level 5's slide 8, and "look" everywhere else.

### The album

The mock's tab 7, "Photo album · 相册", opened by the Album button in the HUD. Each level is a card with its number and name, its finished photo, its size ("2×3"), a paw with its starting footprints, and its best stars, as in the mock. The bonus level has a "Bonus" pill. Levels not yet reached are faded with a padlock and can't be opened. Tapping one gives a small shake and nothing else. **Back to the game** closes it.

### The map

The map comes after See the map on the win card. It is aimed at older children and the adult next to them.

- **Columns by slides to the photo.** Each way to stand sits in the column of its fewest slides to the photo, with the photo on the right. Every slide changes that number by exactly one, so every slide joins neighbouring columns. The quickest way walks straight to the right, and every step left costs two slides. Within a column, positions are ordered by where their neighbours one column nearer the photo sit, so the lines cross less, as in the mock.
- **Which ways are drawn:**
  - **2×2:** all 12, as small pictures of the frame with the friends' heads (a light green square for a friend in their spot);
  - **2×3:** as dots, every way up to one column past the furthest that the routes and Owl's looks reach. If that is more than 90 dots, it stops at the furthest column that keeps 90 or fewer. Beyond that, only the routes and Owl's looks are drawn. On level 3 after the mock's 8-slide route, that is 58 ways;
  - **3×3:** only Owl's looks and the two routes.
- **Every slide between drawn ways is a faint line.** The child's route is orange and the quickest is green. The green follows the child's route for as long as that stays quickest. Where they share a slide, they run side by side. Ways Owl looked at are purple. On 2×3 and 3×3, Start is a small picture above its column with a dashed leader to its dot, and the photo is a small picture to the right of the photo's dot, each with a dark tag. On 2×2 the tags sit on the pictures themselves, below when another picture is above.
- **A line under the title** says how to read the map and compares the routes, from data:
  - "Each little picture is one way the friends can stand: 12 in all. Further right is closer to the photo." (2×2);
  - "Each dot is one way the friends can stand. Here are 58 of the 360. Further right is closer to the photo." (2×3);
  - "On this level the friends can stand 181,440 ways: too many to draw. These are the ones Owl looked at." (3×3);
  - then "At the start there were 4 footprints, so it takes at least 4 slides. Your way is the quickest: 6 slides." or "…You took 8; the quickest takes 6.".
- **The comparison panel**, "To find the quickest way, how many ways did Owl look at?", has three rows, each with a bar and a number: counting footprints (highlighted, with a purple dot, because those are the map's purple dots), counting friends not in place, and no counting at all. This is the heuristic lesson for the adult: a better guess means fewer looks.
- **The legend** sits in the dock, as in the mock. It shows your way (its "−" and "+" = total) and the quickest (the same), or a single "Your way is the quickest" when they are the same route. Its other button is Back, to the win card.
- **Fit.** The map must fit a 1024×768 screen without scrolling. On a phone it may scroll; open it scrolled so the photo's row, where the routes run, is in view.
- **Everything on the map comes from the logic module:** the ways drawn, their columns and rows, the lines, both routes, Owl's looks, the three counts and the sentence. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is drawn in a 1200×590 space, scaled to fit and anchored to the bottom, with the sky and meadow bleeding past the edges so no window shape shows bars. In the mock:
  - the frame stands centred at x = 604, its bottom at y = 548, in an area 552 wide and 430 tall, with squares up to 160;
  - Owl stands at (92, 566), the camera at (238, 570), and the easel at (1012, 330), tilted 3°.

  The message slot floats top centre, over the sky.
- **Portrait tablet:** a band for the card on top, the scene below. The mock narrows the scene (view box `220 -20 760 880`, squares up to 210) and makes Owl and the camera smaller, so the friends stay big.
- **Phone portrait** works well: a friend's square is about 108 px on 2×3 and 92 px on 3×3 at 390 px wide.
- **Phone landscape is the tight one.** The HUD floats over the sky and the card moves to a side column (view box `130 30 940 560`), as in the sample. Squares there are about 66 px on 2×3 and 54 px on 3×3 at 844×390. Make each friend's tap area their whole square, and check the 3×3 level on a real phone.

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A` (dark `#2A8F5E`). New for this game:

- **the meadow:** sky `#6EC2EA` → `#A8DDF4` → `#DDF2FA`, a slowly turning sun, drifting clouds, hills `#A8D98C`, round trees, and grass `#8CCB6E` → `#6FB45A` with flowers;
- **the frame:** wood `#E0A86C` → `#B97A45` on easel feet `#8A5A36`, a dark board `#5B4033` with squares `#4A3329`, and the empty spot's dashed outline `#9C7A63`;
- **the photos:** each level's sky from `THEMES`, with the rainbow `#F26B6B`, `#F7A54A`, `#F7DC5A`, `#7CCB6B`, `#5DADE2`, `#9C7BD8`;
- **footprints:** a cream badge `#FFF8E6` ringed in the friend's colour, and a green tick `#3DB37A` at home. A step closer is green (`#3DB37A`) and a step away is plum (`#7C67D0`), in the pills, the "−" and "+" chips and the hint's previews;
- **Owl's cards, plum:** `#7C67D0` (dark `#5B47AE`, light `#F1ECFF`, edge `#D6CCF5`);
- **the map:** ways as dots `#B9B0DA` on paper, Owl's looks `#7C67D0`, the child's route `#FF8F3F` and the quickest `#3DB37A`, and faint lines `#C9C2E3`.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Say Cheese! · 拍全家福**; the folder and slug stay `sliding-puzzle`. The friends are **Bunny 小兔, Fox 小狐狸, Bear 小熊, Frog 青蛙, Duck 小鸭, Cat 小猫, Pig 小猪, Penguin 企鹅**, and the host is **Owl 猫头鹰**. A friend's spot is 位置, a footprint 脚印, a slide 一步 (滑了 6 步), a way the friends can stand 站法, and the quickest way 最快的走法 (Owl's card says 我的办法).

Keep on-screen text minimal and lead with pictures and numbers. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points), and keep a friend's head together with the punctuation after it.

The mock's strings are your starting copy. Changes and new copy, in the same voice:

- **a locked level:** "Finish level {n} first." / "先过了第 {n} 关吧。";
- **the Album button:** "Album" / "相册";
- **a friend's label** gains their square and gets its plural right (the mock says "1 steps"): "Frog, row 1, column 2: 1 step from their spot, can slide right" / "青蛙，第 1 行第 2 列：离自己的位置 1 步，可以往右滑", or "…in their spot" / "…站在自己的位置上";
- **the empty spot's label:** "Empty spot, row 2, column 3" / "空格，第 2 行第 3 列";
- **the announcements** under "Controls and accessibility".

Drop the mock-only strings (`mock…`, `nav…`, `docTitle`'s "UI mock").

Never use the words "search", "algorithm", "heuristic", "Manhattan", "A*", "optimal", "state", "tile" or "move" on screen; nor 搜索, 算法, 启发, 曼哈顿, 方块 or 状态. It's "friends", "spots", "footprints", "slides", "the quickest way" and "the map".

## Motion and sound

The mock has most of the motion, including the slides, the ±1 pills, the sparkles, the nudging arrows, the shakes, the hint's arrow and ring, Owl's hop, the flash and the confetti.

- **Idle:** the friends breathe and blink with their eyes on their spot, the arrows on friends who can slide nudge toward the empty spot, the clouds drift, the sun turns slowly, and Owl bobs.
- **Sliding:** the friend glides into the empty spot in about 200 ms with a slight overshoot. Tune this on a real tablet: quick enough for a fast child, slow enough to see who moved. The ±1 pill floats up, and in the HUD a pip pops in or shrinks away. Sparkles go off when a friend gets home.
- **Reactions:**
  - a tap that can't slide: the shake and the worried face;
  - hints: the pulsing yellow ring and the arrow in the empty spot.
- **The photo:** Owl hops into the corner, everyone bounces with their cheese face, and the camera flashes. On a win, confetti falls.

Respect `prefers-reduced-motion`. Keep the state changes (friends still end up where they should, instantly, the counter still changes, and the photo sequence still runs in order, without the waits) and drop the decoration: the glide, the pills, the sparkles, the shakes, the nudging, the flash and the confetti.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- **a slide:** a soft wooden "tok". A step closer lifts a little at the end, and a step away dips;
- **each friend has their own note**, rising with their number, played as a little chime when they get home. Finishing a 2×3 level has then played its friends' notes, in the order they got home;
- **stuck:** a soft, questioning two-note "hmm?", only on arriving at a stuck position, not on every slide there;
- a dull tap for a tap that can't slide;
- **the photo:** a "boing" as Owl hops in, then the shutter: a click and a soft whirr;
- a curious "hmm?" for Owl's "Even better?";
- for a win, a little rising tune of the level's friends' notes in order, ending on a bright chord.

There is no background loop. The mute button and its saved setting (`sliding-puzzle.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through every friend, in reading order, then the buttons. Enter or Space taps the focused friend, which can give an oops as a tap does.
- **Arrow keys** slide the friend on that side of the empty spot toward it, as in the mock: ← slides the friend to the right of the empty spot leftwards. An arrow with no friend on that side does nothing.
- **Escape** closes the oops card, the map or the album.
- After a slide, focus stays on the friend who slid. After an ending, move it to the card's primary button.

Each friend's label says who they are, where they are, their footprints, and whether they can slide, as under "Words and language". The scene's label says what the puzzle is, as the mock's `sceneAlt` does. The counter's label is "5 footprints left, 3 slides so far".

Announce changes in a polite live region:

- after a slide: "Frog slid right: one footprint fewer. 5 footprints left." or "…one more footprint. 7 footprints left.";
- "Frog is in their spot!";
- arriving at a stuck position: the caption's sentence;
- the endings: "Everyone is in place! Say cheese! 6 slides: that's the quickest way!" and "Everyone is in place in 8 slides. Owl knows a way with 2 fewer.";
- the oops card and hints, as their text.

Don't rely on colour alone: footprints are numbers, steps closer and away are "−" and "+" as well as green and plum, the routes on the map differ in more than colour (the child's is drawn on top and the legend names both), and hint targets get an arrow as well as a ring.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/sliding-puzzle/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, scene, slides, the counter, cards, hints, the photo, map, album, sound.

### The search

- **Slides to the photo, 2×2 and 2×3:** use `distancesToGoal` from `shared/search.ts`. 360 ways is nothing for it.
- **Slides to the photo, 3×3:** don't run the shared search over 181,440 ways: its maps of string keys and reversed moves are too heavy there. Build a table instead. Number each arrangement by its permutation rank (0 to 9! − 1), then search breadth-first from the photo into a `Uint8Array` of 362,880 entries, with 255 for "can't be reached". Build it once, when the bonus level first needs it, and time it on a real tablet; it should take well under half a second. If it doesn't, build it in idle time while level 4 is played. Hints, rewinding and the map then read the table.
- **A\*** goes in this game's `src/logic/astar.ts`, in the shape of the shared search: a `Problem` with a key, the steps out of a state and whether a state is the goal, plus a guess, `h(state)`. Use a binary heap. Break ties as the mock does, because the "Owl looks" numbers depend on it: the smallest slides-so-far + guess first, then the smallest guess, then the first added. List slides in the mock's order: the friend above the empty spot, to its right, below it, to its left. A way to stand counts as looked at when it is first taken off the heap, the photo included. The "no counting" number is breadth-first from the start, with the same slide order, counting the ways taken off the queue up to and including the photo.
- **Keep A\* in this game.** Code moves into `shared/` only when a second game needs it, so don't move it, and don't change `shared/search.ts`. If Lantern Bridge's uniform-cost search exists by then, A* with a guess of 0 is the same thing. Say so in your report as a candidate for `shared/`; don't do the move.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type FriendId = 'bunny' | 'fox' | 'bear' | 'frog' | 'duck' | 'cat' | 'pig' | 'penguin';
type Level = {
  id: 'three' | 'picnic' | 'makeway' | 'pond' | 'class';
  rows: 2 | 3;
  cols: 2 | 3;
  friends: readonly FriendId[];          // friends[k - 1] is friend k, whose spot is square k - 1 (row by row)
  start: string;                         // the squares row by row: friend numbers, 0 for the empty spot
  sky: 0 | 1 | 2 | 3;                    // the photo's backdrop
  bonus?: boolean;                       // level 5
};
type Board = readonly number[];          // board[i]: the friend in square i, 0 for the empty spot
type Dir = 'up' | 'down' | 'left' | 'right';
type Slide = { readonly friend: number; readonly from: number; readonly to: number; readonly dir: Dir; readonly change: 1 | -1 };
type TapResult =
  | { kind: 'slid'; slide: Slide; home: boolean; done: boolean }   // home: the friend reached their spot; done: everyone is in place
  | { kind: 'cantJump'; friend: number; firstTime: boolean }       // not next to the empty spot; the first time on this level opens the card
  | { kind: 'ignored' };                                           // during the photo, or after it
type Ending = 'win' | 'evenBetter' | null;
type FirstAsk = 'stuck' | 'trap' | 'look';
```

It needs, at least:

- **the slides** from a board, and applying one;
- **footprints:** each friend's, the total, and friends not in place; **stuck**; **done**;
- **a tap on a friend**, with each result above, and the arrow keys' slide;
- **the ending**, the **stars**, and the slides that went away;
- **through the search:**
  - the fewest slides from any way to stand to the photo;
  - the quickest for each level;
  - whether a position is on a quickest way, given the slides so far;
  - the next quickest slide, with the hint's preference;
  - a quickest route from the start that follows a given route for as long as that stays quickest;
  - A*'s looks with each guess, and the breadth-first count;
- **the hints** for both stages: the first ask's question and the friends it pictures with their ±1; the second ask's friend, direction, and whether it makes way;
- **the rewind** for Hint after "Even better?";
- **progress**, with saving;
- **the map:** the ways drawn, their columns and rows, the lines, both routes, Owl's looks, the three counts, and the sentence's numbers.

Test the logic with Vitest. At minimum:

- **the boards:**
  - 12, 360 and 181,440 ways to stand can be reached, the furthest 6, 21 and 31 slides from the photo, and every level's start is among them;
  - the 3×3 table agrees with A* on every level's start and on a few hundred random reachable positions;
- **footprints:**
  - every slide changes the total by exactly 1, on every way to stand of every board;
  - the footprints are never more than the slides left, and the difference is even, everywhere;
  - stuck positions: 0 on 2×2, 89 on 2×3 and 44,291 on 3×3. Footprints exactly equal to the slides left: all 12 on 2×2, 63 on 2×3 and 2,351 on 3×3;
- **every level's numbers** as in "Levels": the footprints, the quickest, the ways on the quickest way, the plans, and the three "Owl looks" counts;
- **A\***: with either guess, it finds the quickest on every level, and with a guess of 0 it agrees with the shared breadth-first distances on 2×3;
- **the rules:** only a friend next to the empty spot can slide; "Can't jump!" is the first time only, per level; the arrow keys slide the right friend; taps during and after the photo are ignored;
- **the endings and stars, on level 3:**
  - the hint's route wins in 6 with 3 stars;
  - Duck down, Duck up, then the quickest takes 8: "Even better?", 2 slides away, 2 fewer, and 2 stars on Keep this photo;
  - Hint after that steps back to the start;
  - 2 stars up to 4 slides over, 1 star from 6 over, on any level;
- **hints:**
  - from every way to stand on 2×2 and 2×3, and on a sample of 3×3, the second ask's slide is one slide nearer the photo;
  - following it from each start gives the routes under "Levels", with "make way" where they say;
  - the first ask is "stuck", "trap" or "look" exactly as under "Levels" along those routes;
- **the map:**
  - every slide drawn joins neighbouring columns;
  - the layout is deterministic and no two ways overlap;
  - 2×2 draws all 12; level 3 after Duck down, Duck up and the quickest draws 58, with the green route being the hint's route from the start;
  - on level 5, after the hint's route or after Pig right and then the quickest from there, the map draws exactly 20 ways: Owl's looks already include both routes;
- **progress:** a win and Keep this photo both complete a level and unlock the next; best stars are kept; progress survives a save and load.

### Changes from the mock

- Take out the mock nav, the dashed mock notes, the hash links and the sample route the mock's map shows before a win. In the game, the map only opens from a win card.
- Add the **Album button** to the HUD, and saved progress. The mock's album is only a mock tab, every level in it is open, and its stars are made up. Lock levels not yet reached.
- The mock's Next level wraps from level 5 to level 1. Leave it off the last level's win card.
- The mock works out slides to the photo on 3×3 with A* from each position it asks about. Use the table under "The search".
- Fix the friend's label: its plural, and add the row and column.
- Not in the mock at all:
  - sound;
  - the full-screen button;
  - the Escape key, and focus after a slide and after an ending;
  - the live region;
  - the empty spot's label;
  - the locked-level shake.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Say Cheese! · 拍全家福` and the description as English then Chinese, so the hub picks them up. Settings are saved under `sliding-puzzle.<name>`, except the shared language. Games never import from each other.

**Don't commit.** Leave all changes uncommitted. When you are done, suggest how to split the work into commits (for example: the logic and its tests; the game; the README and repo docs; the release build) with a message for each, and leave committing to the user.

## Out of scope

- 4×4 (the 15-puzzle) or bigger boards.
- The child's own photo or a camera, uploads, or any picture from outside the game.
- A timer, racing, or counting seconds. The slides are the puzzle's measure, not the clock.
- Auto-play, "watch the solution", or an animation of the search exploring. Those are demos.
- Arrangements that can't become the photo, and the parity reason why. That is an adult detail for the README.
- A shuffle mode with random starts. It is a good later idea, but the levels are hand-picked and their numbers tested.
- Accounts, saving progress to a server, leaderboards, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level to a win, and on levels 2, 3 and 4 also a longer way that ends "Even better?", with both Keep this photo and Try again;
- "Can't jump!" the first time, then the coral caption, and tapping the empty spot;
- the stuck caption on level 3 and at level 4's slides 3 and 7, and Owl thinking;
- both hint stages at the start, mid-level, off a quickest way, in a stuck position, at level 5's trap, and after "Even better?";
- the map after a quickest win and after Keep this photo, on levels 1, 3 and 5;
- the album: locked levels, opening a level, stars after a replay;
- undo, restart, the arrow keys, a level unlocking, progress surviving a reload, the language toggle both ways (also during the photo), a window resize during the photo, mute and full screen.

Do this at tablet landscape and portrait, phone-landscape and phone-portrait sizes, checking the 3×3 level on a phone held sideways. Do it once with the keyboard only, and once with reduced motion on. Time the 3×3 table on a real tablet.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/sliding-puzzle/README.md` in the same shape as the other games' (how to play, the levels, how it is put together). Its adult section explains footprints as the Manhattan distance, why A* with it finds a quickest way, the "Owl looks" comparison, and why half the arrangements can't be solved;
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date: its status line (including that A* and the 3×3 table live in this game's `logic/` until a second game needs them) and the tree;
- run `npm run release`, so `play/sliding-puzzle/index.html` exists and the hub lists the game.

Finish with a short report:

- how to run it;
- what you verified by playing;
- where you departed from the mock, and why;
- anything you could not verify or chose to leave out;
- the commit split you suggest.
