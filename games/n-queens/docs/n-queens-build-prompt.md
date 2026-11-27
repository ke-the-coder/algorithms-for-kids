<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the N-queens game (Shy Dragons · 害羞的小龙) from the approved UI mock

## What we're making and why

Build the next game in this repo: the N-queens puzzle, told as baby dragons moving into caves on a cliff. The cliff has 4 ledges with 4 caves on each. Each dragon owns one ledge and needs a cave on it. Dragons are shy: no dragon may see another along its ledge, straight up or down, or slantwise. The child moves the dragons in one at a time, top ledge first, by tapping a cave. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #28, "Four dragons".)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the puzzle itself but what it teaches: **cross out what a choice rules out, and when you're stuck, go back to your last choice and try the next one** (constraint propagation and backtracking). A child should come away having felt that, not having been told it.

Three things in the game carry the lesson:

- **The ✗ marks.** When a dragon moves in, it looks around: its sight lines flash out in eight directions, and every cave it can see on the ledges still to fill gets a ✗ in its colour. The next dragon can only use a cave without a ✗. When a whole ledge is crossed out, the child can see the dead end before getting there.
- **Go back.** The big button in the middle of the dock. When the child is stuck, it glows. The last dragon flies out, and the cave it left gets footprints: that choice is used up. If every cave on that ledge now has a ✗ or footprints, go back again. That is backtracking, done by hand.
- **The map.** After a win, the whole search is drawn as a tree: each board is one choice, each row is the next dragon, ✗ marks the dead ends where the child went back, and gold marks the ways that work.

There is more than one way to fill each cliff (2 ways for 4 dragons, 10 for 5, 4 for 6), and the win card collects them ("Ways found 1 / 2"). Finding them all is the replay.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

The repo has River Crossing, Golden Acorn (take-away) and Turtle Tower (tower-of-hanoi) in `games/`. `shared/` holds their common code: `dom`, `motion`, `fullscreen`, `i18n`, `audio`, `styles.css` and the breadth-first `search`. Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting: it sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Turtle Tower is the closest relative of this game in layout and build, so read its README and source for how the newer UI sample turned into real code. Don't import from it; copy what you need.

`games/n-queens/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and one message slot for captions and cards. The mock nav at the top is not part of the game. Keys 1 to 7 switch screens, and the hash takes a screen and language (`#stuck-en`, `#start-zh-h2` for the second hint stage).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | The empty 4×4 cliff, the red dragon flying beside the glowing top ledge, the other three in the nest, the first caption. **Playable**, with the real rules. |
| 2 | Moving in | Red and green have moved in. Green's sight lines are held still for the picture (in the game they flash once), every cave they can see is marked ✗, and blue flies beside its ledge. Playable. |
| 3 | Oops | Green tried a cave red can see. Both cover their eyes, a coral line with a "!" joins them, and the card says "I can see you!". Playable once the card is dismissed. |
| 4 | Stuck | Blue's whole ledge is ✗. The ledge has a dashed coral ring and a "!", green's cave (the last choice) has a pulsing yellow ring, Go back glows, and the card says "Stuck!". Playable: go back and keep going. |
| 5 | Look ahead | 6×6. Purple still has a cave, but yellow's ledge two rows down is already all ✗, so the card says "Dead end ahead!". Blue's ledge shows footprints from an earlier try. Playable. |
| 6 | Win | Happy dragons, a rainbow, confetti; the card with the "Ways found" shelf, how many times the child went back, and Find another way, See the map, Next level. |
| 7 | Map | The search tree for 4 dragons (17 boards), the child's numbered path, two dead ends, the way found, and dashed "?" boards for what was never tried. |

Next level on the win card opens a fresh 5×5 cliff (and from there a 6×6 one), which shows how the caves scale.

The mock is generated by the script at the bottom of the file:

- **The drawings** are functions that return SVG strings. `dragon(i, face, pose)` draws dragon *i* with its head centre at the origin; faces are `''`, `'happy'`, `'worried'` and `'shy'` (paws over its eyes), and poses are `'sit'`, `'fly'`, `'cheer'`, `'peek'` (head and chest, for caves) and `'head'` (for the small pictures). Also `footprint`/`prints`, `xMark`, `archPath` (a cave mouth), `miniBoard` (the map's and the shelf's little boards), `miniLedge` (the stuck card's strip) and the nest in `renderNest`. The cliff, sky, mountains, waterfall and pond are inline markup in the scene `<svg>`. Copy them into `src/art/` as your starting point, and regroup the parts so they can be animated (eyes, wings, paws, mouth).
- **The strings** are in `STR.zh` and `STR.en`. `|` marks a preferred line break. They are your starting copy.
- **The rules, hints and map** come from a small solver in the mock (`sees`, `seers`, `stuckInfo`, `completion`, `treeOf`, `renderMap`), so they are right for what is shown. Treat that code as a sketch: write the real logic module, with tests, as described below.

Unlike River Crossing's mock, this one was rendered and checked in Chrome at 1280×800, 1024×768, 768×1024, 390×844 and 844×390 in both languages. Its playable screens were driven by a script through a wrong move, getting stuck, a chain of go-backs, both hint stages and a win. Positions and sizes are a reasonable starting point. It is still the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. When your own screenshots show something that looks wrong, fix it.

## The rules

- The cliff has *n* ledges with *n* caves on each (*n* is 4, 5 or 6). Dragon *i* owns ledge *i*, counting from the top.
- Dragons move in one at a time, top ledge first. Each picks one cave on its own ledge.
- Two dragons see each other when their caves are on the same ledge, in the same column, or on the same slant (a diagonal either way). Because each dragon has its own ledge, in play this comes down to columns and slants.
- No dragon may move into a cave another dragon can see.
- You win when every dragon has a cave.
- There are 2 ways to fill a 4×4 cliff, 10 for 5×5 and 4 for 6×6 (the N-queens counts).

## Decisions already made

These are settled; build to them rather than revisiting them.

### Technology

Everything in River Crossing's brief under "Technology" applies unchanged: 2D, web, static, no backend; Vite + TypeScript, vanilla; SVG rendering animated with CSS and the Web Animations API; all art hand-drawn SVG, starting from the mock's; no network requests at runtime; the system rounded-font stack. The game lives in `games/n-queens/` and builds to `play/n-queens/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **Six baby dragons**, one per ledge, each with its own colour, top ledge first: red, green, blue, purple, yellow and pink. Colour is how everything names them ("the blue dragon", 蓝龙), so keep the six clearly apart from each other and from the UI's orange and coral. They are drawn from the front: a round head with two cream horns and ear frills, a snout, small bat wings, a striped belly and a curled tail. They are chubby and friendly, never fierce, and they don't breathe fire.
- **Faces:** idle (blinking), happy (on a win), worried (the dragon with nowhere to go) and shy (paws over its eyes, big blush, when it is seen).
- **Where they are:** in the nest at the bottom left while they wait; flying beside their ledge when it is their turn, wings flapping; peeking out of their cave with their paws on the ledge once moved in.
- There is no helper character, and the child has no character of their own. Their hand is the tap.

### How it plays

- **Whose turn.** The next dragon flies beside its ledge, and that ledge glows yellow. Each ledge flies a small pennant in its dragon's colour at its right end, so "the yellow dragon's ledge" means something on screen.
- **Moving in.** Tap a cave on the glowing ledge (the whole cell is the target). The dragon flies across, ducks into the cave and pops up with a little bounce. Then it looks around: its sight lines flash out in all eight directions and fade, and ✗ marks pop in along them, one after another moving outward, on every cave it can see on the ledges still to fill. Then the next dragon hops out of the nest and flies to its ledge.
- **The ✗ marks** go only on ledges still to fill (the glowing one and those below it). A ✗ takes the colour of the topmost dragon that sees that cave. They are worked out by the game, not drawn by the child: the child's discovery is what the ✗ marks let them see, which is a dead end coming.
- **Looking again.** Tapping a dragon that has moved in flashes its sight lines again, with a small wiggle. It never moves the dragon.
- **Taps that can't do anything.** A tap on an empty cave on another ledge waves that ledge's pennant. A tap on a cave with footprints wiggles the footprints. That small movement is the only feedback.
- **Top bar.** The game's logo and name on the left. In the middle, one small head per dragon: in colour once moved in, in colour and lifted with a glow for the one flying now, grey while waiting. On the right, the 简体中文/English toggle, the sound button and River Crossing's full-screen button. The mock leaves out the full-screen button; add it as in River Crossing, hidden where the browser can't do it.
- **Dock.** Restart on the left, **Go back** in the middle, Hint on the right. There is no separate Undo: Go back is the undo, and it gets the middle because going back is part of the method here, not a way of fixing a mistake. On phones the side buttons are icon-only and Go back keeps its icon and badge, as in the mock.
- **Captions.** On level 1 the message slot teaches the control. With no dragon in yet: "Pick a cave on the glowing ledge. Shy dragons must never see each other in a straight line!" Once one has moved in: "✗ marks every cave a dragon can see. Find a cave with no ✗!" When the glowing ledge has footprints: "Footprints mark the caves you've tried. Try another one!" From level 2 the slot stays empty unless there is a hint or a card.

### Go back

- **The button** shows the head of the dragon that would fly out. It is dim when no dragon has moved in. When the child is stuck (below), it turns orange and pulses.
- **Pressing it:** the last dragon to move in climbs out and flies up beside its ledge again, which becomes the glowing ledge. The dragon that was flying goes back to the nest. Its ✗ marks fade away.
- **Footprints.** If the child was stuck when they pressed Go back, the cave the dragon left gets footprints in its colour, because that choice is used up. If they weren't stuck, they were just changing their mind, so no footprints. Footprints belong to the choices above them: when a dragon moves into a cave, the ledge below it starts fresh (its footprints are cleared), and going back clears the footprints on the ledge the dragon came from. So footprints only ever sit on the glowing ledge and the ledges above it. Footprints on a ledge above stay as a record of what was tried there.
- With the wrong-move card showing, Go back just puts the dragon back, like the card's button.
- **Restart** empties the cliff and starts the level again. The ways found are kept.

### The wrong move

The ✗ marks make this rare, and it is where the rule is explained, so make it gentle and a little funny. Tapping a ✗ cave on the glowing ledge:

1. The dragon flies into the cave anyway. It and every dragon that can see it cover their eyes with their paws, blush and shiver. A coral line with a "!" badge joins each pair, and a dashed coral ring marks the cave, so the warning doesn't rely on colour.
2. The card shows the two shy heads with a "!" between them, "I can see you!", one sentence, "Shy dragons can't share a line: across, up and down, or slantwise.", and one button, **Put it back**. It returns the dragon to flying beside its ledge, as if nothing happened. A tap anywhere else does the same. Nothing is counted.

Never a "game over" screen, and never a full restart forced on them.

### Stuck

Work it out after every change. There are three cases, and each has its own words:

| Case | When | Card |
|---|---|---|
| Nowhere to go | Every cave on the glowing ledge has a ✗ | "Stuck!" "The blue dragon has nowhere to go. Go back to your last choice and try another cave." |
| All tried | Every cave on the glowing ledge has a ✗ or footprints, and at least one has footprints | "Stuck!" "The blue dragon has tried every cave it can use. Go back one more step!" |
| Dead end ahead | The glowing ledge still has a free cave, but a ledge further down is all ✗ | "Dead end ahead!" "Look down: the yellow dragon will have nowhere to go. Go back now: no need to go any further." |

The third case is what crossing out is for: the dead end shows before the child gets there. It never happens on 4×4 or 5×5, but on 6×6 it happens at 20 of the 44 dead ends in the search, so the 6×6 level is where the child meets it.

When stuck: the ledge with no cave gets the dashed coral ring and a "!"; the flying dragon looks worried (in the dead-end-ahead case, the stuck dragon in the nest does); the last choice's cave gets a pulsing yellow ring; Go back turns orange. The card's picture is the stuck dragon's worried head beside a strip of that ledge's caves with their ✗ marks and footprints, and its one button is **Go back**. In the dead-end-ahead case the child may still move the flying dragon in. Nothing stops them, and the card stays.

### Hints

Hints come from the solver, so they are right from wherever the child is. The Hint button cycles: first ask, second ask, then hidden again. A hint card takes the place of a stuck card while it shows.

| | First ask (a question) | Second ask (the move) |
|---|---|---|
| Not stuck, and a way can still be finished from here | "Look ahead: once this dragon moves in, will every ledge below still have a cave with no ✗?" | "Put the red dragon in the second cave from the left." A bouncing pointer above the cave and a pulsing yellow ring on it. |
| Not stuck, but no way can be finished from here | the same question | "Nothing works from here. Go back and move the green dragon to another cave." Go back glows. |
| Stuck | "Think: which choice did you make last?" | "Tap Go back to send the green dragon out, then try another cave." Go back glows. |

The move hint prefers a way the child hasn't found yet on this level, when one can still be reached from here. In Chinese, count caves as 左数第 2 个山洞; in English use ordinal words (first to sixth).

### Endings

- **Winning:** the dragons pop up cheering one after another with happy faces, sparkles twinkle round them, a rainbow fades in behind the cliff, and confetti falls. The card shows a row of the dragons' happy heads, "You did it!", "Nobody can see anybody. Every dragon has a home!", then the shelf.
- **The shelf:** "Ways found", a little board for each way found on this level, a faded "?" board while some are left, and the count ("1 / 2"). With 5 dragons there are 10 ways, so show the last three found, then the "?" and the count. Under it: "There's 1 more way. Can you find it?", or "That's the same way as before. There's 1 more to find!", or "You've found every way!". Then a plain fact, not a score: "You went back 4 times on the way." (or "once", or "You never had to go back!").
- **No stars.** There is no "fewest" here, and going back is the method, not a mistake. Don't add a score that punishes it.
- **Buttons:** **Next level** (primary, when there is one), **Find another way** (the same level from an empty cliff, keeping the shelf), **See the map**.
- **Progress** (the ways found per level and the furthest level reached) is saved in `localStorage` under `n-queens.progress`. Finding one way unlocks the next level. The game opens at the furthest level reached.

### Levels

Levels are data. The three below are the whole game for now:

| Level | Dragons and cliff | Ways | Search tree (map) | New here |
|---|---|---|---|---|
| 1 | 4, 4×4 | 2 (mirror images of each other) | 17 boards: 4 dead ends, 2 ways | the captions; going back |
| 2 | 5, 5×5 | 10 | 54 boards: 4 dead ends, 10 ways | lucky first tries happen; many ways to collect |
| 3 | 6, 6×6 | 4 | 131 boards: 44 dead ends, 4 ways | dead ends ahead |

The cliff face is a fixed square in the scene, and the caves get smaller as the levels grow (the mock divides a 440-unit square by *n*). The dragons scale with their caves.

### The puzzle map

Behind See the map after a win. It is aimed at older children and the adult next to them, and it is the algorithm made visible: the search tree of moving dragons in top to bottom with ✗ marks.

- **The tree.** The root is the empty cliff, labelled Start. A board's children are the caves without a ✗ on the next ledge, left to right. A board is a dead end when a ledge still to fill is all ✗ (exactly when the game would say stuck, not counting footprints), and dead ends and ways are the leaves. Lay it out tidily: leaves left to right in that order, each parent centred over its first and last child, one row per dragon, with that dragon's head at the left of its row.
- **Boards** are small pictures of the cliff: a coloured dot for each dragon, cells a dragon can see shaded, and on a dead end the empty ledge outlined in coral. Use boards for 4 and 5 dragons (at 5 the panel scrolls on phones), and dots for 6, where the shape is what matters.
- **The child's path.** Boards the child reached are drawn in full and numbered in the order they first got there, with the lines they walked in thick orange. Dead ends they reached get a coral ✗ badge. The way they found gets a gold frame and a star. Ways found in earlier rounds on this level are drawn in full with their star too, but not as part of the path.
- **What they didn't try** is drawn as dashed "?" boards on dashed lines, so the map shows the size of the search without giving away ways still to find. A way never reached keeps a faint dashed star.
- **The legend** sits in the dock, as in the mock: one choice, your path, dead end: go back, a way that works, not tried yet. Its other button is Back.
- Everything on the map (the tree, positions, the path and its numbers) comes from the logic module. Nothing is typed in.

### Layouts

Follow the mock, which follows the sample with two changes forced by a board that fills the middle of the scene.

- **Tablet and laptop (the main target):** HUD row, then the scene, then the dock. The scene is drawn in a 1200×590 space, scaled to fit and anchored to the bottom, with the scenery bleeding past the edges so no window shape shows bars. The cliff sits left of centre with the nest to its left. **The message slot sits to the right of the cliff, not top centre**, because a card there would cover the top ledges. The mock measures the cliff's right edge on screen and starts the slot just past it.
- **Phone portrait:** a fixed band for the card on top, then the scene. The band keeps its height when it is empty, so the cliff doesn't jump when captions come and go. Only the win card is taller and pushes the scene down. The scene is cropped to the cliff so the caves stay big.
- **Phone landscape:** the HUD floats over the sky and the card moves to a side column, as in the sample. The scene is cropped to the cliff and nest. This is the tightest layout: the mock's 6×6 caves come out at about 31 px there. Check it on a real phone size, and if caves are too small to hit, crop tighter (the nest can go) before shrinking anything else.

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A`, sky `#A6DCF2`, grass `#86CB7E`. New for this game: the cliff stone `#BDB5D8` with outline `#8F86B6` and highlight `#E2DCF3`; ledges `#9A90C0`; cave mouths a gradient from `#2A2346` to `#4C4172`; the nest `#B17A4B` / `#7A4E30`; horns `#FFF3D6` / `#D9B77A`. The dragons (body, outline, belly, wings):

| Dragon | Body | Outline | Belly | Wings |
|---|---|---|---|---|
| red | `#F2654F` | `#B9402F` | `#FFD9BF` | `#FFA08A` |
| green | `#4DBA6A` | `#2B8547` | `#E0F6C8` | `#93DB98` |
| blue | `#4A8CEB` | `#2A5FB8` | `#D6E8FF` | `#93BEF6` |
| purple | `#A47BE3` | `#6F4DB3` | `#EFE4FF` | `#CBB1F3` |
| yellow | `#F5B731` | `#BF850A` | `#FFF2C4` | `#FFD77A` |
| pink | `#F07AAE` | `#BC4C82` | `#FFE3EF` | `#F8AECF` |

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour from `shared/` as usual; for styles, use what fits and override the rest in this game's own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Shy Dragons · 害羞的小龙**; the folder and slug stay `n-queens`. The dragons are named by colour: the red dragon 红龙, the green dragon 绿龙, the blue dragon 蓝龙, the purple dragon 紫龙, the yellow dragon 黄龙, the pink dragon 粉龙. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. The mock's strings are your starting copy; write any that are missing in the same voice, in both languages. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

## Motion and sound

The mock is mostly static (the playable screens fly a dragon with a plain transition and pop the ✗ marks in), so most of this is not in it.

- **Idle:** dragons in caves bob gently and blink; the flying dragon flaps and bobs; dragons in the nest fidget; pennants wave; the waterfall runs; clouds drift.
- **Moving in:** the flight to the cave, the duck-in and pop-up, then the look-around: sight lines flash out and fade over about two and a half seconds, and the new ✗ marks pop in outward along them. Then the next dragon hops out of the nest.
- **Going back:** the dragon climbs out and flies up beside its ledge, its ✗ marks fade, footprints pop in when they should, and the dragon that was flying returns to the nest.
- **Reactions:** the pennant wave and footprint wiggle for taps that can't do anything; the wrong move's eye-covering and shiver; the stuck ring marching, the "!" wobbling and Go back pulsing.
- **Win:** the dragons pop up cheering one after another, sparkles twinkle, the rainbow fades in, confetti falls, the shelf's new board pops in.

Respect `prefers-reduced-motion`: keep the state changes (dragons move, ✗ marks and footprints appear, at once and without travel), show sight lines briefly without movement, and drop the decoration.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores. **Give each cave a note, low on the left and high on the right**, so a dragon moving in plays its cave's note, and **a finished way plays as a tune**: each dragon's cave from the top ledge down, one note each. Every way sounds different, and a way and its mirror sound like each other turned upside down. Also: soft ticks as ✗ marks pop in; a falling slide for Go back and a soft "pff" for footprints; a shy two-note "eep" for the wrong move; River Crossing's sung "uh-oh" when stuck; a brighter version of the tune and a fanfare for a win. The mute button and its saved setting (`n-queens.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers; the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the top bar, the caves of the glowing ledge, and the dock. Enter or Space on a cave moves the dragon in. The keys 1 to 6 pick a cave on the glowing ledge, counting from the left. Backspace is Go back. Escape puts a dragon back after a wrong move, and closes a card or the map.
- Each cave's label says whose ledge it is and what is in it ("The blue dragon's ledge, cave 3: a dragon can see it", "… tried already", "… empty", "… the red dragon lives here").
- Announce changes in a polite live region: "The red dragon moved into cave 2. The green dragon can use caves 3 and 4.", "Stuck: the blue dragon has nowhere to go.", "The green dragon went back. Footprints on cave 3."
- Don't rely on colour alone: ✗ marks and footprints are shapes, stuck and wrong moves have rings and a "!", hint targets get a pointer as well as a ring, and the dragons are named in words everywhere it matters.

## How it should be built

### Order of work

1. **The logic and its tests** in `games/n-queens/src/logic/`, before any drawing.
2. **The game:** art, scene, cards, map, sound.

**Shared code.** `shared/search.ts` is a breadth-first search toward a goal, and this game needs a depth-first search that crosses things out, so don't bend one into the other. Keep this game's search in its own `logic/`. Use `shared/` for the DOM, motion, full-screen, language, sound and style helpers as the other games do. If you find something else generic that another game already has in its own folder, follow the repo rule: it moves into `shared/` only when a second game needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type Level = {
  id: number;
  size: 4 | 5 | 6;     // dragons, ledges and caves per ledge
  ways: number;        // how many ways there are (2, 10, 4), checked by a test
};
// a cliff in progress: the cave (column, 0 = left) of each dragon that has moved in, top ledge first
type Placement = readonly number[];
// the footprints on each ledge
type Tried = readonly (readonly number[])[];
```

It needs, at least: whether two caves see each other; which dragons see a cave; the ✗ marks for the ledges still to fill, with each mark's colour (the topmost dragon that sees it); moving in, accepted or rejected with a reason (not this dragon's ledge, already tried, or seen, with who sees it); going back, with the footprint rules above; the stuck state (none, nowhere to go, all tried, or dead end ahead, with the ledge it is about); whether the cliff is won; every way for a size; a way that can still be finished from here, preferring ways not yet found; the hint (which first-ask question, and the second ask's move or "go back"); the search tree for the map (nodes, children, dead ends and the ledge that ran out, ways, layout positions) and, from a game's history, the child's path (the order boards were first reached, the lines walked); and progress (ways found per level, the furthest level), with saving.

Test the logic with Vitest. At minimum:

- two caves see each other exactly when they share a ledge, a column or a slant;
- there are 2, 10 and 4 ways for 4, 5 and 6 dragons, each one valid, and the two 4×4 ways are mirror images;
- the search tree has 17 nodes with 4 dead ends for 4 dragons, 54 with 4 for 5, and 131 with 44 for 6, 20 of which are dead ends ahead; a node's children are exactly the caves without a ✗ on the next ledge, and a node is a dead end exactly when the stuck check says so;
- the stuck cases: on 4×4, red in cave 1 and green in cave 3 gives "nowhere to go" for blue; on 6×6, red in 1, green in 6 and blue in 2 gives "dead end ahead" for yellow, and after going back (with blue's earlier footprints on cave 4) gives "all tried" for blue;
- footprints: going back adds them only when stuck; moving in clears the next ledge's; replaying the mock's sample route on 4×4 (8 moves in, 4 go-backs) gives the expected footprints and stuck state at every step;
- from every state reachable on 4 and 5 dragons, the hint's move leaves a way that can still be finished, the hint says "go back" exactly when none can be, and it prefers a way not yet found when one is reachable;
- the map layout puts leaves in order and parents over their children, with no two boards overlapping on a row, and the child's path numbers boards in the order they were first reached;
- progress survives a save and load, and unlocking follows finding a way.

### Other repo rules

The credit line goes in `index.html` inside `#app` as plain text with no links (see repo-structure). Settings are saved under `n-queens.<name>` except the shared language. Games never import from each other.

**Don't commit.** Leave all changes uncommitted. When you are done, suggest how to split the work into commits (for example: the logic and its tests; the game; the README and repo docs; the release build) with a message for each, and leave committing to the user.

## Out of scope

Accounts, saving progress to a server, leaderboards, a level-select screen, cliffs bigger than 6×6 (8×8 is the classic queens puzzle and a good later bonus level, but it needs eight dragon colours), rocks that block a dragon's view (a good later idea for more levels), letting the child mark ✗ by hand, letting dragons move in any order, a helper that runs the search by itself, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level, finding at least one way, and on level 1 both ways, checking the shelf's three endings ("1 more", "same as before", "every way");
- the wrong move and Put it back, the pennant and footprint wiggles, tapping a dragon to see its sight lines again;
- all three stuck cases, a chain of go-backs that climbs two or more ledges, and going back when not stuck (no footprints);
- both hint stages when not stuck, when no way can be finished from here, and when stuck, and that the move hint leads to a way not yet found;
- the map after a win with no go-backs and after a long one, at 4, 5 and 6 dragons;
- Restart, a level unlocking, progress surviving a reload, the language toggle both ways, mute, full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side: write `games/n-queens/README.md` in the same shape as Turtle Tower's (how to play, the levels, how it is put together), add the game to the root README's table, bring `docs/repo-structure.md` up to date (its status line and the tree), and run `npm run release` so `play/n-queens/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, anything you could not verify or chose to leave out, and the commit split you suggest.
