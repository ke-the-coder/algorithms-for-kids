<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the coin change game (Elephant Shop · 大象小卖部) from the approved UI mock

## What we're making and why

Build the next game in this repo: the coin change problem, told as a shop run by an elephant. The child wants something from the counter (an ice cream, a balloon) and pays for it from their purse. The shop has its own coins: on most levels they are not everyday money but odd values such as 1, 3 and 4. The price is shown as a row of dots on a mat, and each coin covers as many dots as it is worth, so "pay exactly" means "fill every dot". The challenge is to do it with **as few coins as you can**. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #25, "Coin purse".)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the shopping but what it teaches: **grabbing the biggest coin first works for everyday money but not for odd coins, so you need to remember the best way to pay each smaller amount** (greedy versus dynamic programming). A child should come away having felt that, not having been told it.

Three things in the game carry the lesson:

- **"Even fewer?"** With coins 1, 3 and 4, paying 6 biggest-first gives 4 + 1 + 1: three coins. The elephant takes it ("Exactly 6, thank you!") but says it knows a way with just 2. The child goes looking and finds 3 + 3. Nobody says "biggest first is wrong". The child finds that out.
- **The coin jars.** On later levels, the elephant keeps a jar for every amount, each holding the fewest coins that make it. The child puts one coin down and pours the jar that holds the rest. Paying 10 becomes "a 3, plus jar 7" or "a 4, plus jar 6". On the last level the child fills the jars themselves, from small amounts to big ones. That is dynamic programming, done by hand.
- **The map.** After a win, every jar from 0 to 12 is drawn in a row, each with an arc from the smaller jar it was built from. Under the jars, the fewest coins for each amount sits next to what biggest-first would use, which turns red where it uses more (6 and 10 for coins 1, 3, 4).

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has four built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`) and Shy Dragons (`n-queens`). Several more have a mock or a brief but no build yet (`wumpus-world`, `grid-world`, `dining-philosophers`, `blocks-world`); check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then look at Shy Dragons, the most recent game built from the newer UI sample, for how a mock turns into real code. Golden Acorn is the nearest relative in idea: a lesson about numbers whose map is a row of positions. Don't import from either; copy what you need.

`games/coin-change/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and one message slot for captions and cards. The mock nav at the top is not part of the game. Keys 1 to 7 switch screens. The hash takes a screen and a language (`#jars-en`), plus `-h1` or `-h2` for a hint stage (`#start-zh-h2`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 2: coins 1, 3 and 4, an ice cream for 6. The empty mat with 6 dots, the open purse with one of each coin on top, the elephant behind the counter, the first caption. **Playable**, with the real rules. |
| 2 | Paying | A 4 and a 1 on the mat, 5 of 6 dots covered, the coin counter at 2, "1 dot to go". Playable. |
| 3 | Oops | A 4, then a 3: the 3 hangs past the last dot in a dashed coral outline, with a dashed ring and a "!". The elephant looks worried. The card says "Too much!", "4 and 3 make 7, but the price is 6. The elephant has no change.", shows a small mat, and has one button, **Take it back**. Playable. |
| 4 | Fewer? | 4 + 1 + 1 has been paid. The elephant thinks. The card says "Even fewer?", "Exactly 6, thank you! I know a way with just 2 coins. Can you find it?", shows (4)(1)(1) **3** → (?)(?) **2**, and has **Keep it** and **Try again**. Playable. |
| 5 | Jars | Level 4: coins 1, 3, 4, a balloon for 10. Jars 1 to 9 on the shelf, jar 10 dashed with a "?". A 3 is on the mat, so jar 7 glows (it fits the 7 dots left) and jars 8 and 9 fade (too big). The elephant's "My coin jars" card explains pouring. Playable: pour jar 7, then pay. |
| 6 | Win | 3 + 3 on the mat, confetti, the elephant cheering. The card: three stars, "Just right!", (3) + (3) **2** coins, "That's the fewest possible!", and Play again, See the map, Next level. |
| 7 | Map | The jar table for coins 1, 3, 4: jars 0 to 12 with their coins, an arc from each to the smaller jar it was built from with the coin on the arc, the child's 6 = 3 + 3 in orange, and the Fewest and Biggest-first rows, with biggest-first's coins shown under 6 and 10. The legend is in the dock. |

Level 1 (everyday coins), level 3 and level 5 (filling the jars) are not in the mock. They are described below.

The mock is generated by the script at the bottom of the file:

- **The drawings** are functions that return SVG strings. `coin(v, r)` draws a coin worth *v* (colours in `CC`, purse sizes in `CR`). `elephant(mood)` draws the shopkeeper behind the counter, and `elHead(mood)` draws just the head for cards; moods are `idle`, `think`, `happy` and `worried`. Also `purseBack`/`purseFront` (the open purse), `iceCream`, `balloon`, `priceTag`, `jarArt(n, coins, opts)` (a jar, or the dashed "?" jar), `decor(kind)` (the shelf goods), `miniMat` and `coinRow` (the small pictures in cards), and `renderBg` (the wall, awning, bunting, counter and the painted sign). Copy them into `src/art/` as your starting point, and regroup the parts so they can be animated (eyes, ears, trunk, feet, the purse's clasp, jar lids).
- **The strings** are in `STR.zh` and `STR.en`. `|` marks a preferred line break. They are your starting copy.
- **The rules, hints, jars and map** come from a small solver in the mock (`table`, `jarCoins`, `greedy`, `ways`, `onTrack`, `hintInfo`, `renderMap`), so they are right for what is shown. Treat that code as a sketch: write the real logic module, with tests, as described below.

The mock was rendered in headless Chrome at 1280×800, 1024×768, 768×1024, 500×1080 and 844×390 in both languages, and checked by eye. Headless Chrome won't lay out narrower than 500 px, so 390-wide phones were not checked. A script also clicked through its playable screens: paying 4 + 1 + 1 and getting "Even fewer?", both hint stages, paying 3 + 3, overpaying and taking it back, Keep it, and pouring jar 7 to pay 10. Positions and sizes are a reasonable starting point. It is still the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. Known problems to fix rather than copy:

- At 1024×768 in English, the win card's three buttons wrap onto two rows and the card covers the paid coins on the mat. The coins the child paid with should stay in view on a win.
- On narrow phones in portrait, there is a band of empty sky between the card band and the shop.
- In phone landscape, the floating coin counter overlaps the top of the balloon.

When your own screenshots show something else that looks wrong, fix it.

## The rules

- A level has a set of coin values (for example 1, 3 and 4). The purse holds as many of each as you like.
- The price is *p* dots on the mat. A coin worth *v* covers *v* dots. Coins lie on the mat from left to right in the order they are put down.
- You may not pay more than the price: a coin that would go past the last dot is the oops, and it has to come back before anything else happens.
- You can pay when every dot is covered. The number of coins is the score: fewer is better.
- On jar levels, each jar holds the fewest coins that make its number. Pouring a jar puts all its coins on the mat at once, and they all count.
- The fewest coins for every amount come from dynamic programming: fewest(0) = 0, and fewest(*n*) = 1 + the smallest fewest(*n* − *c*) over the coins *c* ≤ *n*. Biggest-first means taking the biggest coin that still fits, again and again. It always gives the fewest with everyday coins (1, 2, 5), but not with the odd ones.

## Decisions already made

These are settled; build to them rather than revisiting them.

### Technology

Everything in River Crossing's brief under "Technology" applies unchanged: 2D, web, static, no backend; Vite + TypeScript, vanilla; SVG rendering animated with CSS and the Web Animations API; all art hand-drawn SVG, starting from the mock's; no network requests at runtime; the system rounded-font stack. The game lives in `games/coin-change/` and builds to `play/coin-change/index.html`, one self-contained file that runs when double-clicked.

### The characters and the shop

- **The elephant**, the shopkeeper, stands behind the counter: lavender-grey, big pink-lined ears, a striped apron with a coin in its pocket, a pencil tucked by its ear (it writes the jar labels), and its front feet resting on the counter. It has no name; it is "the elephant", 大象. Faces: idle (blinking, trunk curled), think (eyes up, trunk to its cheek, thought dots), happy (trunk raised, mouth open, ears wiggling, a little jump) and worried (wide eyes, brows up, sweat drops).
- **The child** has no character. Their purse is in the foreground: an open pink kiss-lock purse with one of each coin sitting on top. Their hand is the tap.
- **The coins** are told apart by value, colour, size and a row of dots that matches the value, so they read before a child can read numbers and without colour vision: 1 copper, 2 mint, 3 silver, 4 gold, 5 rose. A bigger value is a bigger coin. Don't copy any real country's coin designs.
- **The shop:** a striped awning with bunting above it, a back wall with a shelf (sweets and toys on most levels, the coin jars on jar levels), a wooden counter with the green felt mat, the item for sale standing at the mat's right end with its price tag, and a teal counter front with the shop's painted sign.

### How it plays

- **Putting a coin down.** Tap a coin on the purse. One like it arcs over to the mat and lands at the next free dot. Its bar then grows across the dots it covers, with small notches at each dot it passes, so a 4 visibly covers four dots. The purse never runs out.
- **Taking a coin back.** Tap a coin on the mat. It goes back to the purse and the coins after it slide left. A poured jar comes back as one group. **Undo** takes back the last thing put down.
- **The mat** shows the dots as dashed circles with their numbers underneath, so the last number is the price. The item's price tag shows it too.
- **Pay.** The big button in the middle of the dock. It is dim until every dot is covered, then it turns orange and bounces. Tapping it while dim shakes the mat and the button and says how many dots are still empty ("Not yet: 1 dot is still empty."). Nothing is counted.
- **Top bar.** The game's logo and name on the left. In the middle, the number of coins on the mat. On the right, the 简体中文/English toggle, the sound button and River Crossing's full-screen button. The mock leaves out the full-screen button; add it as in River Crossing, hidden where the browser can't do it.
- **Dock.** Undo and Restart on the left, **Pay** in the middle, Hint on the right. On phones the side buttons are icon-only, as in the mock.
- **Captions.** Each level opens with its goal in the message slot: "Tap a coin to put it on the mat. Fill all 6 dots with as few coins as you can!" On level 1 the slot keeps talking after that ("2 dots to go. Tap a coin on the mat to take it back.", "All 8 dots are filled! Press Pay."). On jar levels it says "7 dots to go. Tap a coin, or tap a jar." From level 2, apart from the jar levels, the slot empties after the first coin unless there is a hint or a card.

### The wrong move

There is one, paying too much. Make it gentle and a little funny.

1. The coin lands anyway and hangs past the end of the mat, its overhang in a dashed coral outline over dashed coral circles, with a marching dashed ring and a wobbling "!". The elephant looks worried.
2. The card shows a small picture of the mat with the overhang, "Too much!", one sentence ("4 and 3 make 7, but the price is 6. The elephant has no change."), and one button, **Take it back**. Undo, Escape and tapping the coin do the same. While it shows, the purse coins only wobble when tapped.

Never a "game over" screen, and never a full restart forced on them.

### Even fewer?

When the child pays with more coins than the fewest:

- The elephant takes a thinking pose. The card, in lavender because nothing went wrong, shows the child's coins with their count, an arrow, and as many "?" coins as the fewest, with its count: "Exactly 6, thank you! I know a way with just 2 coins. Can you find it?"
- **Try again** (primary) clears the mat for the same price. **Keep it** accepts the payment and goes to the win card with two stars. Undo just closes the card, leaving the coins on the mat.
- **On jar levels there is no Keep it**, because a jar must only ever hold the fewest coins. The card says "Exactly 10, thank you! But my jars only keep the fewest coins. I know a way with 3. Can you find it?" (正好 10 元，谢谢！可是我的罐子只装最少的硬币。我知道只用 3 枚的办法，你能找到吗？)

### The jars

- **Jar *n*** holds the fewest coins that make *n*, behind glass, with *n* on a paper label and an orange lid. When the elephant fills a jar itself, it uses the solver's choice, putting the biggest coin that still gives the fewest in last (so jar 10 is 4 + 3 + 3, jar 9 is 4 + 4 + 1). When the child fills a jar, it holds the child's coins.
- **Tapping a jar** pours its coins onto the mat as one group, marked with a small lavender jar tag and bracket. Only jars no bigger than the dots left can be poured. The jar that fits exactly what is left glows and bobs. Jars too big for what is left fade. The jar for the current price is the dashed "?" jar, and it can't be poured.
- **After a fewest payment on a jar level**, the elephant writes the label and the coins pour from the mat into the "?" jar, which gets its lid. This is the moment the lesson lands, so give it a beat.
- The first time the jars appear (level 4), the elephant's card explains them: "My coin jars", "Each jar holds the fewest coins that make its number. Tap a jar to pour it onto the mat." It goes away on the first tap.

### Hints

Hints come from the solver, so they are right from wherever the child is. The Hint button cycles: first ask, second ask, then hidden again. A hint closes the oops card (taking the coin back) and the Even fewer? card (leaving the coins on the mat).

- **First ask (a question):** on levels without jars, "Think: could just 2 coins fill all 6 dots?" (the fewest count and the price), with a small empty mat and "?" coins. On jar levels, "Think: the last coin is a 1, 3 or 4. Which jar holds the rest?" with the level's coins.
- **Second ask (the move)**, with a bouncing pointer and a pulsing yellow ring on its target (Pay just glows):
  - If what is on the mat can still be part of a fewest payment, say what comes next. On a jar level, if a jar holds exactly the rest in the fewest coins, that is "Pour jar 7: it holds the other 7." Otherwise it is "Put in a 3.", picking the biggest coin that still leads to the fewest.
  - If it can't, say what to take back: the latest group whose removal gets back on track ("Take the 1 back and try a 4."). If no single removal does that, take back the biggest coin that no fewest payment uses ("Take the 4 back.").
  - When the mat already holds a fewest payment: "Filled the best way. Press Pay!"

### Endings

- **Winning:** the coins slide off the mat into the elephant's trunk (or, on a jar level, into the jar), the elephant cheers and jumps, the item hops across the counter towards the child, and confetti falls. The card shows the stars, "Just right!", the coins paid as (3) + (3) with the count, and "That's the fewest possible!", or with two stars "It can be done with 2. Try again?".
- **Stars:** three for the fewest coins, two for Keep it with more. There is no one-star or zero-star ending: every exact payment is a success.
- **Buttons:** **Next level** (primary, when there is one), **Play again**, **See the map**. Keep them on one row where the width allows, and never let the card hide the paid coins (see the known problems above).
- **Level 5's items** come one after another. After each fewest payment except the last, the elephant fills that jar, the item goes to the child, and the next item arrives with a fresh mat. The caption says "Jar 6 is full! Next: 7." (6 号罐子装满了！下一个：7 元。) The win card comes after the last item and adds "You filled 5 jars!".
- **Progress** (the best stars per level and the furthest level reached) is saved in `localStorage` under `coin-change.progress`. Any win unlocks the next level. The game opens at the furthest level reached.

### Levels

Levels are data. The five below are the whole game for now:

| Level | Coins | Price (item) | Fewest | Biggest first | New here |
|---|---|---|---|---|---|
| 1 | 1, 2, 5 (everyday coins) | 8 (a toy boat) | 3: 5 + 2 + 1 | the same | the control; biggest-first works with everyday coins |
| 2 | 1, 3, 4 | 6 (an ice cream) | 2: 3 + 3 | 3: 4 + 1 + 1 | Even fewer?: biggest-first can lose |
| 3 | 1, 4, 5 | 8 (a teddy) | 2: 4 + 4 | 4: 5 + 1 + 1 + 1 | it happens with other coins too |
| 4 | 1, 3, 4, jars 1 to 9 filled | 10 (a balloon) | 3: 4 + 3 + 3 | 4: 4 + 4 + 1 + 1 | the jars: one coin plus a smaller jar |
| 5 | 1, 4, 5, jars 1 to 3 filled | 4, 5, 6, 7, 8, one after another | 1, 1, 2, 3, 2 | at 8: 4 coins instead of 2 | filling the jars, from small to big |

Level 1 has only one fewest payment, and it is the biggest-first one, so the child learns that "take the biggest coin" is a good habit before level 2 shows its limit. Level 5's last item is the test: 8 is "a 5 plus jar 3" (4 coins) or "a 4 plus jar 4" (2 coins), and the jars on the shelf show both.

The mat is a fixed width in the scene, and the dots get narrower as the price grows (the mock divides 660 units by the price, at most 80 per dot). The items in the table are suggestions; only the ice cream and the balloon are drawn in the mock. For the others, reuse the shelf goods (lollipops, the sweets jar, the gift box, the duck) or draw quick new ones. Any small toy or sweet works.

### The puzzle map

Behind See the map after a win. It is aimed at older children and the adult next to them, and it is the algorithm made visible: the table that dynamic programming fills in.

- **The jars.** One jar for every amount from 0 to 12 (or to the price, if that is bigger) for the level's coins, in a row, each showing its coins. Jar 0 is empty.
- **The arcs.** An arc from each jar *n* back to the jar it is built from, *n* − *c* where *c* is the coin put in last, with that coin drawn on the arc and an arrowhead at jar *n*. Draw the arcs first and the coins on top, so no coin hides under a line.
- **The child's payment** in thick orange: hops from 0 by each of their coins, in the order they were put down (a poured jar's coins in its order), and an orange frame round the jar of the price. If they kept a payment with more coins, its hops are orange even where they aren't the jar's best arcs. That contrast is the point.
- **The two rows** under the jars: Fewest (green pills) and Biggest first (grey pills, coral where it uses more, with its coins underneath in a dashed coral bubble). For everyday coins no pill turns coral, and the subtitle says so: "With these coins, biggest first is always the fewest." (用这些硬币，先拿最大的总是最少。)
- **The legend** sits in the dock, as in the mock: fewest coins, one coin + a smaller jar, your payment ("Your 6: 3 + 3"), and biggest first: more coins. Its other button is Back.
- Everything on the map (the jars' coins, the arcs, the rows, the child's hops) comes from the logic module. Nothing is typed in.

### Layouts

Follow the mock, which follows the sample. The scene is drawn in a 1200×590 space, anchored to the bottom, with the scenery bleeding past the edges so no window shape shows bars. The counter's back edge is at y = 296, and the mat lies on it.

- **Tablet and laptop (the main target):** HUD row, then the scene, then the dock. The card floats top centre over the awning and the shelf goods. On the jar level it sits just above the jars at 1280×800; on wider, shorter windows it may reach them, so check, and keep their labels and coins visible.
- **Phone portrait:** a fixed band for the card on top, then the scene, which is re-arranged rather than just cropped: the jars go up on a high shelf above the elephant, the elephant stands in the middle, and the purse coins are drawn 1.28 times bigger. The mock does this with a position table per layout (`POS` in its script); do the same. Close the sky gap noted above.
- **Phone landscape:** the HUD floats over the awning and the card moves to a side column, as in the sample. The scene is cropped, and the elephant is drawn at 0.8 so the coin counter doesn't sit on its face. This is the tightest layout. The purse coins must stay easy to hit; if they come out too small on a real phone size, shrink the shelf and the elephant before the coins.

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A`, thinking lavender `#7C67D0` (dark `#5B47AE`, light `#F1ECFF`, edge `#D6CCF5`).

New for this game:

- **The shop:** wall `#FFE6C4` with stripes `#FFDDB4`; awning stripes orange and paper, with a `#B9472A` rail; counter top `#F6D49A` to `#E7B573` with edge `#C98B4E` / `#A86F3A`; counter front `#5FB9B4` with planks `#4FA6A1`; the mat `#3DB37A` with stitching `#A6E4C1`.
- **The purse:** `#F27D98`, inside `#C94F6C`, frame `#F4BF3A`.
- **The elephant:** body `#A9B4D9`, shade `#8C97C2`, dark `#6F7AA8`, light `#D3DAF0`, inner ears `#F6BACB`.
- **The jars:** glass `#E3F3F8` with an edge of `#9CC6D4`.
- **The coins** (face, rim, highlight, numeral, the bar on the mat):

| Coin | Face | Rim | Highlight | Numeral | Bar |
|---|---|---|---|---|---|
| 1 | `#E99B5F` | `#B5652C` | `#FBD2AC` | `#6E3510` | `#F7C9A0` |
| 2 | `#8FD3C3` | `#3F8F7C` | `#D5F3EC` | `#1F5246` | `#BFE8DE` |
| 3 | `#D6DEEA` | `#8491AC` | `#FFFFFF` | `#3A4562` | `#E9EEF5` |
| 4 | `#F8CB4A` | `#C79215` | `#FFEBA6` | `#6B4B00` | `#FCE29A` |
| 5 | `#F2A3B8` | `#B85A76` | `#FFE0E8` | `#6A2238` | `#F9CCD8` |

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour from `shared/` as usual; for styles, use what fits and override the rest in this game's own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Elephant Shop · 大象小卖部**; the folder and slug stay `coin-change`. Prices in Chinese sentences use 元 ("正好 6 元", "3 元的硬币"). English uses bare numbers ("Exactly 6", "a 3"), with "dot" and "dots" counted correctly ("1 dot to go"). Keep on-screen text minimal and lead with pictures: the dots and coins carry the arithmetic, so no child needs to add up in their head. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. The mock's strings are your starting copy; write any that are missing in the same voice, in both languages. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

## Motion and sound

The mock is mostly static (its playable screens fly coins with a plain transition), so most of this is not in it.

- **Idle:** the elephant breathes, blinks, flaps an ear now and then and sways its trunk; it glances at the mat when a coin lands. The bunting flutters, clouds drift, the balloon sways.
- **Coins:** a coin lifts from the purse with a squash, flies in an arc, lands with a bounce, and its bar grows across its dots. Taking one back reverses it. The coins after it slide left.
- **Jars:** the jar tips and its coins tumble out together, then spread to their places. On a jar-level win, the elephant writes the label, the coins pour from the mat into the jar, and the lid drops on with a pop.
- **Reactions:** the mat and Pay shake when Pay is tapped too early; the overhang's ring marches and the "!" wobbles; the elephant's worried, thinking and happy faces.
- **Win:** the coins slide to the elephant (or the jar), it cheers and jumps, the item hops to the child, confetti falls, the stars pop in one by one.

Respect `prefers-reduced-motion`: keep the state changes (coins appear on the mat and leave it, jars fill, at once and without travel) and drop the decoration.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores. **Give each dot on the mat a note of a rising scale, ending on the price's dot**, so a coin plays a quick run over the dots it covers, and filling the mat climbs to the top note. A 3 + 3 payment sounds like two runs, and 4 + 1 + 1 like a run and two single steps. Also: a soft clink as a coin lands; a sour bump on the overhanging dot plus River Crossing's sung "uh-oh" for paying too much; a curious two-note "hmm?" for Even fewer?; a glassy tumble when a jar pours and a pop when a lid goes on; a cash-register "ka-ching" and a fanfare for a win. The mute button and its saved setting (`coin-change.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers; the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the top bar, the purse coins, the coins on the mat, the jars that can be poured, and the dock. Enter or Space activates the focused one.
- The digit keys put down a coin of that value, when the level has one. Backspace is Undo. Enter pays when Pay is ready. Escape takes back the coin after an overpay, and closes a card or the map.
- Labels say what each thing is: "Coin worth 3", "The 3 on the mat. Tap to take it back.", "Jar 7: 2 coins", "Jar 10: still empty", and for the mat as a whole "6 dots, 5 covered".
- Announce changes in a polite live region: "Put in a 4. 2 dots to go.", "Poured jar 7. All 10 dots are filled.", "Too much: 4 and 3 make 7, but the price is 6.", "Paid 6 with 3 coins. The elephant knows a way with 2."
- Don't rely on colour alone: coins carry their number and their dots, the overhang has a dashed outline, a ring and a "!", hint targets get a pointer as well as a ring, and the jar that fits exactly bobs as well as glowing.

## How it should be built

### Order of work

1. **The logic and its tests** in `games/coin-change/src/logic/`, before any drawing.
2. **The game:** art, scene, cards, map, sound.

**Shared code.** This game needs a fewest-coins table, not a search, so `shared/search.ts` doesn't fit. Keep the table in this game's own `logic/`. Use `shared/` for the DOM, motion, full-screen, language, sound and style helpers as the other games do. If you find something else generic that another game already has in its own folder, follow the repo rule: it moves into `shared/` only when a second game needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type Coin = number;
type Level = {
  id: number;
  coins: readonly Coin[];          // what the purse holds, as many of each as you like
  prices: readonly number[];       // one item per price, paid in order (most levels have one)
  items: readonly string[];        // which item stands on the counter for each price
  jars: 'none' | 'ready' | 'fill'; // no jars; jars below the price already filled; the child fills one per item
  filledUpTo?: number;             // for 'fill': jars the elephant has filled before the level starts
};
// what is on the mat, left to right: one coin from the purse, or everything poured from one jar
type Group = { coins: readonly Coin[]; jar?: number };
type Mat = readonly Group[];
```

It needs, at least: the fewest-coins table for a coin set up to a limit, with the coin to put in last; a jar's contents; biggest-first for an amount; every fewest payment for an amount (as multisets); whether a mat can still become a fewest payment, and what is missing if so; putting a group down, accepted or over the price (with the amount before, the group's value and the total); taking a group back; paying (not full with the dots left, fewest, or more with the fewest count); which jars can be poured, which fits exactly, which is the current one; the hint (the first-ask kind and the second ask's move: put in, pour, take back with an optional "try a", or pay); the map data (jars 0 to the limit with their coins, the arc for each, both rows and where biggest-first uses more, the child's hops); level 5's sequence of items and the jars the child has filled; and progress (stars per level, the furthest level), with saving.

Test the logic with Vitest. At minimum:

- for coins 1, 3, 4 the fewest counts for 0 to 12 are 0 1 2 1 1 2 2 2 2 3 3 3 3, biggest-first's are 0 1 2 1 1 2 3 2 2 3 4 3 3, and up to 50 biggest-first uses more exactly at 6, 10, 14, … 50 (every amount from 6 on that is 2 more than a multiple of 4);
- for coins 1, 4, 5 biggest-first uses more at 8 and 12 within 0 to 12 (8: 5 + 1 + 1 + 1 against 4 + 4);
- for coins 1, 2, 5 biggest-first is the fewest for every amount up to 50;
- every jar's coins add up to its number and there are as few of them as the table says, and jar *n* is its last coin plus jar *n* − that coin;
- the fewest payments are exactly 3 + 3 for 6 and 4 + 3 + 3 for 10 with coins 1, 3, 4, 4 + 4 for 8 with coins 1, 4, 5, and 5 + 2 + 1 for 8 with coins 1, 2, 5;
- a coin or a jar that would go past the last dot is reported as over, with the right numbers, and a jar bigger than the dots left can't be poured;
- from every mat reachable on levels 1 to 4 within six moves (put a coin down, pour a jar, take a group back), following the second-ask hint reaches a fewest payment, and the hint never says to put down a coin that goes over;
- on jar levels, Even fewer? offers no Keep it, and a jar only ever gets a fewest payment;
- level 5 runs through its five items in order, each fewest payment fills its jar, and the jars the child filled can be poured on later items;
- the map data matches the mock for coins 1, 3, 4 (each arc, and coral at 6 and 10), and the child's hops follow their coins in the order put down, including a poured jar's;
- progress survives a save and load, keeps the best stars, and any win unlocks the next level.

### Other repo rules

The credit line goes in `index.html` inside `#app` as plain text with no links (see repo-structure). Settings are saved under `coin-change.<name>` except the shared language. Games never import from each other.

**Don't commit.** Leave all changes uncommitted. When you are done, suggest how to split the work into commits (for example: the logic and its tests; the game; the README and repo docs; the release build) with a message for each, and leave committing to the user.

## Out of scope

Accounts, saving progress to a server, leaderboards, a level-select screen, banknotes, real-currency look-alikes, the elephant giving change (the reverse problem, a good later idea), prices that can't be paid at all (for example coins 3 and 5 can't make 7, and biggest-first gets stuck on 9 where 3 + 3 + 3 works; a good later level), counting how many different ways there are to pay (another dynamic-programming classic, for later), a limited number of each coin, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level, once with the fewest coins and once biggest-first, checking Even fewer?, Try again, Keep it (and its absence on jar levels), and the two- and three-star cards;
- paying too much with a coin and with a jar, Take it back, Undo, tapping coins on the mat (in the middle, too), and tapping Pay too early;
- both hint stages from an empty mat, from a mat on track, from one off track (4 then 1 on level 2, and a 1 first on level 4), and with the mat full;
- the jars: pouring, the glowing and faded jars, filling a jar after a fewest payment, and all five items of level 5;
- the map after a fewest payment and after Keep it, for each coin set, including the everyday coins' subtitle;
- Restart, a level unlocking, progress surviving a reload, the language toggle both ways, mute, full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on.

Take screenshots of every state the mock covers and compare them with what the mock intends, including the three known problems above. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side: write `games/coin-change/README.md` in the same shape as Shy Dragons' (how to play, the levels, how it is put together), add the game to the root README's table, bring `docs/repo-structure.md` up to date (its status line and the tree), and run `npm run release` so `play/coin-change/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, anything you could not verify or chose to leave out, and the commit split you suggest.
