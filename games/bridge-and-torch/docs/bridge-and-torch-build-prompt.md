<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the bridge and torch game (Lantern Bridge · 夜过独木桥) from the approved UI mock

## What we're making and why

Build the next game in this repo: the bridge and torch puzzle, told as animal friends walking home at night over a narrow log bridge with one lantern. At most two friends cross at a time. A pair walks at the slower friend's pace, and someone has to carry the lantern back for the others. Each friend wears a big number on a badge: the minutes they take to cross. The lantern's candle lasts a fixed number of minutes. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #2, "Bridge at night", and [algorithms.md](../../../docs/algorithms.md) explains it under #2.)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the crossing but what it teaches: **when steps cost different amounts, the obvious plan is not the cheapest.** With friends who take 1, 2, 5 and 10 minutes, the obvious plan is for the quickest friend to walk everyone over and come back each time. That takes 19 minutes. The best plan takes 17: send the two slowest over together, so their slowness is paid only once. Both plans take 5 crossings, so the lesson is about minutes, not about the number of trips. For the adult, this is uniform-cost search: always grow the cheapest plan so far, and the first plan to reach home is the cheapest. A child should come away having felt that, not having been told it.

Four things in the game carry the lesson:

- **The light.** On every level the lantern lasts exactly the quickest time, shown in the HUD as one pip per minute. Picking friends previews the pips their crossing will use, and walking burns them one at a time. The obvious plan runs out of light during its last crossing.
- **"Even faster?"** When everyone gets home but the light ran out on the way, the Moon accepts it warmly ("Everyone made it home!"). It says the last minutes were walked in the dark, and that it knows a way that saves them. Then it shows the child's crossings beside the same number of "?" crossings with the quicker total. It never says how.
- **The map.** After a level, every position of the puzzle is drawn as a small picture, joined by crossings. Each picture shows the fewest minutes it takes to reach it, which are the numbers uniform-cost search works out. The child's route (orange) and the quickest route (green) carry their minutes on each crossing, so two routes with the same number of crossings visibly cost different amounts.
- **Level 4 (1, 4, 5, 6)**, where the trick doesn't help. There, the quickest friend walking everyone over takes 17 minutes and the two slowest together take 19. So the lesson becomes "add up the minutes", not "always send the slowest two together".

The child makes every choice. Earlier candidates were held back because they turned into demos, where the child pressed a button and watched (see "Held for review" in next-game-options.md). So there is no auto-play and no "watch the solution" button, and the hint shows one crossing at a time.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has six built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`), Shy Dragons (`n-queens`), Treasure Cave (`wumpus-world`) and Little Train Yard (`train-yard`). Several others have briefs or mocks only; check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then read these relatives' READMEs and source:

- **River Crossing** is the nearest in idea: two banks, and something has to come back across. Copy its full-screen button from there.
- **Little Train Yard** is the most recent game built from a mock in this style. It has the same HUD, message slot, cards, map view, saved progress and cue scores, so it is the closest in code shape.
- **Turtle Tower** has the two-stage hints and the map built on a search.

Don't import from any of them; copy what you need.

`games/bridge-and-torch/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html): a HUD row, the scene, a dock of buttons, and one message slot for captions and cards. The mock nav at the top is not part of the game. Keys 1 to 7 switch screens. The hash takes a screen and a language (`#win-zh`), plus `-h1` or `-h2` for a hint stage (`#start-zh-h2`) and `-lv1` to `-lv5` for the level on screen 1 (`#start-en-lv4`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | Level 2, the classic (1, 2, 5, 10). Four friends are on the near bank and the lantern sits on its stone at the bridge head. There are 17 pips and the first caption, and the Moon peeks out from behind a cloud. **Playable** with the real rules, to every ending. |
| 2 | Crossing | 6 minutes into a 10-minute crossing. Snail walks in front and Bunny follows with the lantern, fidgeting. The "10 min" tag floats over them, the caption says Bunny has to wait for Snail, and 11 minutes of light are left. Static. |
| 3 | Oops | Bunny and Fox are picked, and Bear was tapped as a third: "Only two at a time!" with OK. Playable once the card is closed. |
| 4 | Even faster? | Everyone is home in 19 minutes, but the light went out at 17. The Moon's card has Keep it and Try again. Playable. |
| 5 | Win | Everyone is home in 17 minutes: three stars, "Just in time!", the crossings 2 1 10 2 2, "That's the quickest way!", and Play again, See the map and Next level. The Moon is out of its cloud, and confetti falls. |
| 6 | Map | The 30 positions of the classic level, with the child's 17-minute route, which is also the quickest. |
| 7 | Levels | "Who's crossing tonight?": the five levels, each with its friends, its light and its stars. Each card opens that level on screen 1. |

The mock is generated by the script at the bottom of the file:

- **The drawings** are functions that return SVG strings:
  - `bunny(m)`, `fox(m)`, `bear(m, basket)`, `snail(m)` and `sloth(m)` draw the friends, with their origin at their feet. Each takes the moods `'idle'`, `'happy'`, `'worried'` and `'sleepy'`. `badge` draws the minute badge.
  - `moonArt(m)` draws the Moon in its nightcap, with the moods `'idle'`, `'think'`, `'worried'` and `'happy'`. `nightCloud()` draws the cloud it hides behind.
  - `lanternArt(frac, out)` draws the lantern, with a candle `frac` of its full height, or grey with a wisp of smoke when `out` is set.
  - `renderBg` draws the scene: the sky with its stars, the hills with village lights, the gorge and stream, the banks, the pines, the house, the bridge's posts, ropes and log, the stones and the grass tufts. It uses `stars`, `pine`, `house`, `stone` and `tuft`. Then come `confetti` and the map's `mapNode`.

  `CH` holds each character's colour, height, badge position, the point its lantern hangs from, its tap box and the view box of its head, which the cards' friend chips use. Copy all the art into `src/art/` as your starting point, and regroup the parts so they can be animated: eyes, legs, the snail's eye stalks, the sloth's arms, the Moon's cloud, the candle flame.
- **The geometry** is in `POS`: the wide, portrait and short-landscape scenes, each with its view box, the bridge's ends and height, the house, the Moon, and the friends' places for 3, 4 and 5 friends (staggered so no badge is hidden). `slotPos`, `waitPos`, `arrivePos`, `holdPos` and `stonePos` place the friends and the lantern.
- **The walking** is in `go`, `tick` and `arrive`. The quicker friend picks up the lantern (220 ms), then the pair walks across in a straight line at 380 ms per minute, and a pip goes out each minute. Keep the timing as the starting point.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. `fillT` keeps a friend chip and the punctuation after it on one line. They are your starting copy, with the changes under "Words and language".
- **The rules, search, hints and map** come from a small sketch in the mock: `solver` (uniform-cost search from the start and from home), `bestRoute`, `endState`, `onTrack`, `rewind`, `hintInfo`, `hint1Card`, `captionFor` and `renderMap`. Treat that code as a sketch. Write the real logic module, with tests, as described below.

The mock was rendered and checked in Chrome at 1024×768, 768×1024, 390×844 and 844×390, in both languages. A script drove its playable screens with real taps, through:

- the 19-minute route, ending on "Even faster?", then Keep it, the win, the map and back;
- the 17-minute route, ending on the win;
- Snail over and back, which runs out of light with everyone still waiting, then Undo from the card;
- both oops cards, and tapping the bridge instead of Go;
- both hint stages at the start, mid-game and off track;
- level 4 both ways, and level 5's quickest route and its map;
- Restart, Undo, a language switch, a tab switch, a double Go and a window resize while friends were walking;
- reduced motion.

Positions and sizes are a reasonable starting point. The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. When your own screenshots show something that looks wrong, fix it.

## The rules

- **A level** is a list of friends, quick to slow, each with their minutes, and how long the light lasts.
- **A position** is which friends are across, plus which side the lantern is on. At the start, everyone and the lantern are on the near bank. Home means everyone and the lantern are on the far bank.
- **A crossing** takes one or two friends from the lantern's side to the other side, and the lantern goes with them. It takes the slower friend's minutes. Nobody crosses without the lantern, so a crossing always starts on the lantern's side.
- **The light.** The minutes of every crossing add up. On every level, the light lasts exactly the quickest time home; a test checks this against the search. A crossing that has started always finishes, even if the light runs out on the way. The friends finish in the dark, slowly and carefully.
- **Endings**, checked after each crossing:
  - everyone is home within the light: **a win**;
  - everyone is home, but over the light: **"Even faster?"**;
  - the light is used up (minutes used ≥ the light) and someone is not home: **out of light**. The friends still waiting snuggle up till morning.
- **Stars:** 3 when the minutes are within the light, which means the quickest time. 2 when they are over by 1 or 2 minutes, and 1 when they are over by more. Running out of light gives no stars.
- Undo takes back the last crossing, and Restart starts the level again. Neither costs anything.
- **Positions.** With *n* friends there are 2 × 2ⁿ − 2 positions: 14, 30 and 62 for 3, 4 and 5 friends. Every crossing can be walked back for the same minutes, so the fewest minutes from a position to home can come from a search started at home.
- **On a quickest route:** minutes used so far, plus the fewest minutes from here to home, equals the quickest time. Hints, rewinding and the map all use this test.
- **Four friends.** For minutes *a* < *b* < *c* < *d*, the quickest time is the smaller of two plans:
  - the quickest friend walks everyone over: 2*a* + *b* + *c* + *d*;
  - the two slowest go together: *a* + 3*b* + *d* (*a* and *b* over, *a* back, *c* and *d* over, *b* back, *a* and *b* over).

  The trick wins exactly when 2*b* < *a* + *c*. A search over all 495 sets of four different minutes from 1 to 12 confirmed this, and found the trick winning in 200 of them.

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

The game lives in `games/bridge-and-torch/` and builds to `play/bridge-and-torch/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **The friends**, quick to slow: Bunny (a red scarf), Fox, Bear, Snail (a purple shell) and, on the bonus level, Sloth. Their looks give the order. **The number on the badge gives the minutes, and it belongs to the level, not the animal:** Fox is 2 on most levels and 4 on level 4. Bear is 7 on level 3, where he carries a picnic basket, which is why he is slower that night. Snail is 6 on level 4. The badge colours are Bunny `#D9547A`, Fox `#D2621B`, Bear `#8A5A36`, Snail `#6E52BE` and Sloth `#557369`, with white numbers. The friends' moods are:
  - idle: breathing and blinking;
  - happy: when picked, and at home after a win;
  - walking: stepping across. In a pair, the quicker friend fidgets with a "…" bubble, looking back at the slower one;
  - worried: after an oops;
  - sleepy: snuggled up with "z"s when the light runs out.
- **The Moon (月亮)** is the host. It wears a nightcap and hides behind a cloud while the child plays: its light is too thin for the bridge, but it sees every way across from up there. It thinks (the "Even faster?" card, and while a hint is up), looks worried (an oops, out of light), and comes out of its cloud, happy, on a win. It is a companion, not a teacher, and has no name beyond "the Moon".
- **The lantern** rests on a stone at the lantern's end of the bridge, and the quicker friend of each crossing carries it. Its candle gets shorter each minute, and its warm glow lights the ground around it. When the light runs out it turns grey and gives off a wisp of smoke, and a dark veil falls over the scene.
- The child has no character of their own.

### How it plays

- **Pick, then Go.** Tap one or two friends on the lantern's side. A picked friend steps onto the bridge head with a yellow ring, and tapping it again puts it back. Then press **Go!**, or tap the bridge itself.
- **While picking:**
  - a tag over the bridge shows the crossing's minutes ("2 min");
  - the pips it will use pulse in the HUD;
  - the caption says what will happen: "Together they walk at the slower one's pace: 2 minutes. Press Go!", "Bunny goes alone: 1 minute. Tap one more, or press Go." or "Bunny brings the light back: 1 minute. Press Go!".
- **When the light won't last:** if the picked crossing takes longer than the light left, the caption turns coral: "Only 8 minutes of light left, but this crossing takes 10 minutes." Go still works. This is a warning, not a block.
- **Walking.** The slower friend walks in front, and the quicker one follows with the lantern and fidgets. The caption says "Bunny has to wait for Snail: they share one light." Each minute, one pip goes out and the candle gets shorter. If the light runs out on the way, the dark veil fades in and the caption says "The light went out! Slow, careful steps…", and they finish the crossing.
- **Taps that can't do anything:**
  - a third friend: the friend shakes, and the "Only two at a time!" card opens;
  - a friend on the side without the lantern: the friend shakes, and the "Too dark over there!" card opens;
  - Go with nobody picked: Go shakes, and the caption says "Tap one or two friends first.";
  - taps while friends are walking are ignored, and so are taps on friends after an ending.
- **Top bar.** On the left, the game's logo (the moon over a lantern on the bridge) and its name. In the middle, the light: a lantern icon, one pip per minute (in groups of five, spent ones on the left) and the minutes left. On the right, the 简体中文/English toggle, the **Levels** button (the mock's grid icon), the sound button and River Crossing's full-screen button. The mock leaves out the Levels and full-screen buttons. Add full screen as in River Crossing, hidden where the browser can't do it. On phones the pips hide and only the number shows, and the title hides before anything else does, as in the mock.
- **Dock.** Undo and Restart on the left, Go! in the centre, Hint on the right. On phones the buttons are icon-only, as in the mock.
- **The caption** is always up when no card or hint is. It leads with the minutes, because they are the point.

### The oops cards

Both are coral and dashed, with **OK**, as in the mock. Nothing is counted.

- **"Only two at a time!"** pictures the two picked friends and the third one crossed out, and says "The bridge is narrow: two friends at most, sharing one light."
- **"Too dark over there!"** pictures the friend in the dark, an arrow and the lantern, and says "The light is on the other side. Someone has to bring it back first."

### "Even faster?"

This is the lesson's moment, so get it right.

- **When:** everyone is home, but over the light.
- **The scene:** the friends at home are happy, because they did get home. The veil stays half dark, and the Moon thinks.
- **The card** is the Moon's thinking card (plum). It shows:
  - the Moon's head, "Even faster?", and "Everyone made it home! But the last 2 minutes were in the dark. I know a way that saves 2 minutes. Can you find it?" The minutes come from the game: over the light, and saved by the quickest, which are the same number because the light is the quickest time;
  - "Your way": the child's crossings, each a box with its minutes and an arrow for its direction, then = and the total;
  - "My way": the same number of crossings as the quickest route, as dashed "?" boxes with arrows, then = and the quickest time in green.
  - **Keep it** completes the level with its stars (2 or 1) and opens the win card. **Try again** (primary) restarts the level.
- It must never feel like a penalty. The words are warm, and Keep it is always there.

### Out of light

- **When:** the light is used up and someone is not home.
- **The scene:** the friends still waiting sit down with "z"s, and the veil is dark. Nobody is hurt or scared.
- **The card** is the Moon's worried card. It says "The light ran out" and "Bunny, Fox and Bear will snuggle up and wait for morning. Shall we try again?", or "Everyone will snuggle up…" when nobody has crossed. It has **Undo** (taking back the last crossing) and **Start again** (primary).

### Hints

Hints come from the search, so they are right from wherever the child is. The Hint button cycles through two stages and then off. **Unlike Turtle Tower, the hint turns off after each crossing**, as in the mock, so the child decides every crossing and asking again is one tap.

- **First ask:** a yellow card with a question that fits the moment:
  - **off a quickest route:** "Hmm… those trips used a lot of minutes. Is there a quicker way?", picturing the crossings so far and their total;
  - **the lantern is across:** "Think: who is quickest at bringing the light back?", picturing the friends on that side and the lantern;
  - **otherwise, the level's own question:** "Think: who is slowing everyone down? What if they didn't have to walk separately?" (levels 2, 3 and 5, picturing the two slowest), "Think: who is quickest at bringing the light back?" (level 1) or "Think: last time, the two slowest went together. Does that still save time here? Add up the minutes." (level 4, picturing five "?" crossings = 17).

  While a hint is up, the Moon thinks.
- **Second ask:** the next crossing on a quickest route. When several are quickest, it picks the one with the fewest minutes, and then a pair over a friend alone. A bouncing pointer marks the friend to tap, and its ring pulses yellow. The card says "Send Bunny and Fox over together.", "Send Bunny over alone.", "Bring the light back with Bunny." or "Bring the light back with Bunny and Fox.". It follows the child's picking:
  - if a wrong friend is picked: "Fox can wait. Tap Fox to step back.", pointing at Fox;
  - once the right friends are picked: "That's it! Press Go.", with Go glowing;
  - off a quickest route: "That crossing used more minutes than it needed. Undo it and try another way.", with Undo glowing.
- **After an ending** ("Even faster?" or out of light), Hint steps back to the last position that was still on a quickest route, and shows the first ask there. The friends slide back to their places, as Undo does.

### Endings

- **Winning:**
  - The last pair steps off the bridge, the friends jump, the Moon's cloud slides away and the Moon smiles. Confetti falls, and the dark veil lifts.
  - After a short pause (about 1 s), the win card opens.
- **The win card** sits top centre over the sky. It shows:
  - the stars, the title and "Everyone is home safe." The title is "Just in time!" when the minutes equal the light, and "Home!" after Keep it;
  - the minutes, with the lantern icon;
  - the child's crossings, each with its direction and minutes;
  - "That's the quickest way!" in green, or "The quickest way takes 17 minutes. Try again?" in orange;
  - **Play again**, **See the map**, and **Next level** (primary, when there is a next level).
- **Progress** is saved in `localStorage` under `bridge-and-torch.progress`:
  - each level's best stars;
  - the furthest level reached.

  Getting everyone home completes a level and unlocks the next, whether by a win or by Keep it. Running out of light doesn't. The game opens at the furthest level reached.

### Levels

Levels are data. "Fastest walks all" is the plan where the quickest friend walks everyone over and comes back each time, and "Slowest together" is the plan under "The rules". "On a quickest route" counts the positions where the minutes from the start plus the minutes to home equal the quickest time. "Quickest plans" counts the different lists of crossings that take the quickest time.

| Level | Friends and minutes | Light (= quickest) | Fastest walks all | Slowest together | Positions | On a quickest route | Quickest plans | Crossings |
|---|---|---|---|---|---|---|---|---|
| 1 · Three friends | Bunny 1, Fox 2, Bear 5 | 8 | 8 | – | 14 | 6 | 2 | 3 |
| 2 · Four friends | Bunny 1, Fox 2, Bear 5, Snail 10 | 17 | 19 | 17 | 30 | 8 | 2 | 5 |
| 3 · Bear carries the picnic | Bunny 1, Fox 2, Bear 7 (with the basket), Snail 10 | 17 | 21 | 17 | 30 | 8 | 2 | 5 |
| 4 · Count carefully | Bunny 1, Fox 4, Bear 5, Snail 6 | 17 | 17 | 19 | 30 | 14 | 6 | 5 |
| 5 · Five friends (bonus) | Bunny 1, Fox 2, Bear 5, Snail 10, Sloth 12 | 25 | 32 | – | 62 | 18 | 8 | 7 |

What each level is for, and the routes your tests should hold. Following the second ask from the start gives:

1. **Three friends.** Fox and Bunny over, Bunny back, Bunny and Bear over: 8. The other quickest plan sends Bear first. Here the obvious plan is already the quickest, so the level teaches the control, the light and the pace of a pair.
2. **Four friends** (the mock's level). Bunny and Fox over, Bunny back, Bear and Snail over, Fox back, Bunny and Fox over: 17. The other quickest plan brings Fox back first and Bunny second. The obvious plan takes 19 and ends on "Even faster?".
3. **Bear carries the picnic.** The same shape with Bear's 7: 17. The obvious plan takes 21, so the trick saves more here, and the same lesson lands a second time.
4. **Count carefully.** Bunny and Fox over, Bunny back, Bunny and Bear over, Bunny back, Bunny and Snail over: 17. All 6 orders of "Bunny walks everyone over" are quickest. The trick from levels 2 and 3 takes 19 and ends on "Even faster?".
5. **Five friends.** Bunny and Fox over, Bunny back, Bunny and Bear over, Bunny back, Snail and Sloth over, Fox back, Bunny and Fox over: 25. The obvious plan takes 32.

The light on each level must equal the search's quickest time: `light` in the level data is only checked against it by a test.

### The level picker

The mock's tab 7, "Who's crossing tonight?", opened by the Levels button in the HUD. Each level is a card with its number and name, its friends as chips with their minutes, its light, and its best stars, as in the mock. The bonus level has a "Bonus" pill. Levels not yet reached are faded with a padlock and can't be opened. Tapping one gives a small shake and nothing else. **Back to the game** closes it.

### The map

The map comes after See the map on the win card. It is aimed at older children and the adult next to them.

- **Every position is a small picture:** the two banks of green with the stream between, a coloured dot with its minutes for each friend on the side they are on (a faint dashed ring where they aren't), and the lantern on its side, with a glow. Under each picture, a white pill holds **the fewest minutes to get there**. That is uniform-cost search's answer, and the legend says so in a child's words: "Fewest minutes to get here".
- **The layout is in columns**, so every crossing joins neighbouring columns. With *k* friends across, a position is in column 2*k* when the lantern is on the near side and 2*k* − 3 when it is across. Sending friends over or bringing one back then always steps one column right, and every sensible plan reads left to right, from Start to Home. Going over alone, or bringing two back, steps left. The two end columns only waste time, so they are faded. Within a column, positions are ordered by who is across, as in the mock. Column sizes, from left to right:
  - 3 friends: 3, 1, 3, 3, 1, 3;
  - 4 friends: 4, 1, 6, 4, 4, 6, 1, 4;
  - 5 friends: 5, 1, 10, 5, 10, 10, 5, 10, 1, 5.
- **Every crossing is a faint line.** Two routes are drawn over them with arrows, each crossing labelled with its minutes. The child's route is thick orange. The quickest route is green, and follows the child's route for as long as that stays quickest. Where they share a crossing, they run side by side. Their positions get an orange or green frame, or both, and Start and Home get dark tags.
- **A line under the title** says how to read the map and compares the routes, from data:
  - "Each little picture is one moment: who has crossed, and which side the light is on. Your way is the quickest: 17 minutes."
  - "…Both ways take 5 crossings, but yours takes 19 minutes and the quickest takes 17."
  - "…Yours took 7 crossings and 21 minutes; the quickest takes 5 crossings and 17 minutes."
- **The legend** sits in the dock, as in the mock. It shows your way (its crossings = total) and the quickest (the same), or a single "Your way is the quickest" when they are the same route, then "Fewest minutes to get here". Its other button is Back, to the win card.
- **Five friends (62 positions):** positions on neither route are drawn as small round dots that carry only their minutes, still in their columns. Pictures are kept for the two routes, Start and Home. The map must then fit a 1024×768 screen without scrolling. On a phone it may scroll. This is a change from the mock, which draws all 62 as pictures and scrolls both ways.
- **Everything on the map comes from the logic module:** positions, columns, rows, lines, the minutes, both routes and the sentence. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is drawn in a 1200×590 space, scaled to fit and anchored to the bottom, with the sky and banks bleeding past the edges so no window shape shows bars. In the mock:
  - the bridge runs from x = 345 to 855 at y = 430;
  - the house is at x = 1088 and the Moon at (1000, 112);
  - the far bank mirrors the near one (x → 1200 − x).

  The message slot floats top centre, over the sky.
- **Portrait tablet:** a band for the card on top, the scene below. The mock narrows the scene (view box `150 -20 900 800`, the bridge from 455 to 745 at y = 470) so the friends stay big.
- **Phone landscape:** the HUD floats over the sky and the card moves to a side column (view box `0 40 1200 560`), as in the sample.
- **Phone portrait is the weak spot.** On a 390 px phone, a friend is about 45 px wide.
  - Make each friend's tap area its whole place on the bank, not just its body.
  - Crop more of the empty sky if that makes the friends bigger.
  - Check it on a real phone.

### Look

This game follows the mock's palette, which comes from the newer UI sample: ink `#2B2850` (soft `#5E5A82`), paper `#FFF8E6` with edge `#E3CF9F`, primary orange `#FF8F3F` (shadow `#D9651C`), hint yellow `#FFD24A` (shadow `#D9A514`), warning coral `#EC5A43`, green `#3DB37A` (dark `#2A8F5E`). New for this game:

- **the night:**
  - sky `#11133A` → `#232760` → `#3C3D80`, with stars and twinkles;
  - banks `#3F7563` → `#2A5249`, and the gorge `#262A5E` → `#171A3E` over a stream with soft ripples;
  - the log bridge `#9C6440`, with posts `#7A5236` and rope rails `#D9B77E` / `#C9A46A`;
  - the house's windows lit `#FFD98A`;
  - the dark veil `#0B0D2A`, at about 0.45 while walking in the dark, 0.5 when out of light, and 0.3 on "Even faster?";
- **the light:** the lantern's glow `#FFF6CF` → `#FFD98A` → `#FFC56A`. In the HUD, lit pips go `#FFEDAA` → `#FFC24A` with a glow, spent ones are `#E3D7BA`, ones about to be used pulse orange, and minutes over the light are shown dashed or filled coral;
- **the Moon:** `#FFF1B8` with craters `#F2DC8A`, and a nightcap;
- **the Moon's cards, plum:** `#7C67D0` (dark `#5B47AE`, light `#F1ECFF`, edge `#D6CCF5`);
- **the friends:** their badge colours above. Crossings over are orange boxes with →, and crossings back are purple boxes with ←;
- **the map:** positions on paper, the child's route `#FF8F3F` and the quickest `#3DB37A`, faint lines `#BDB4DA`.

The night must still read clearly: keep good contrast, and the palette's warm, toy-like feel. Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Lantern Bridge · 夜过独木桥**; the folder and slug stay `bridge-and-torch`. The friends are **Bunny 小兔, Fox 小狐狸, Bear 小熊, Snail 蜗牛, Sloth 树懒**, and the host is **the Moon 月亮**. The light is 灯 (the lantern 灯笼 where the object itself is meant), a crossing is 一趟, and the quickest way is 最快的走法.

Keep on-screen text minimal and lead with pictures and numbers. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points), and keep a friend chip together with the punctuation after it.

The mock's strings are your starting copy. Changes and new copy, in the same voice:

- **a locked level:** "Finish level {n} first." / "先过了第 {n} 关吧。";
- **the Levels button:** "Levels" / "选关";
- **the map's crossings label** for screen readers: "{who} over: {mm}" and "{who} back: {mm}" / "{who} 过桥：{mm}" and "{who} 回来：{mm}";
- **a friend's label** gains its side: "Bunny, crosses in 1 minute, on this side with the light" / "小兔，过桥要 1 分钟，在有灯的这一边", and "…across, by the house" / "…已经到家那边了";
- **the announcements** under "Controls and accessibility".

Drop the mock-only strings (`mock…`, `nav…`, `docTitle`'s "UI mock").

Never use the words "search", "algorithm", "cost", "optimal", "state" or "torch" on screen. It's "minutes", "crossing", "the light", "the quickest way" and "the map". 手电筒 isn't used either: it's a lantern.

## Motion and sound

The mock has most of the motion, including the walk, the pips, the candle, the veil, the bubbles, the shakes, the jumps, the Moon's cloud and the confetti.

- **Idle:** the friends breathe and blink, the stars twinkle, the stream ripples, the house's chimney smokes, the Moon bobs behind its cloud, and the candle flame flickers.
- **Picking:** the friend hops onto the bridge head, and the minutes tag pops up over the bridge.
- **Walking:**
  - the quicker friend lifts the lantern from its stone, then the pair walks across at the slower one's pace, about 380 ms per minute. Tune this on a real tablet, between 300 and 450 ms: long enough to feel the minutes, short enough not to bore. A 19-minute game is about 7 s of walking;
  - the slower friend steps in front, and the quicker one fidgets behind;
  - each minute, a pip goes out and the candle gets shorter;
  - the light running out: the flame gutters, the lantern greys with a wisp of smoke, and the veil fades in.
- **Reactions:**
  - oops: the shake, and the friend's worried face;
  - Go with nothing picked: Go shakes;
  - out of light: the waiting friends sit and "z"s rise;
  - hints: the bouncing pointer and the pulsing ring.
- **Win:** the friends jump, the cloud slides off the Moon, the veil lifts, and confetti falls.

Respect `prefers-reduced-motion`. Keep the state changes (friends still end up where they should, instantly, and the pips still change) and drop the decoration: the walking, the hops, the shakes, the bubbles, the confetti and the twinkling.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- **each friend has their own note, and the pitch matches the speed:** Bunny highest, Sloth lowest. The note plays softly when the friend is picked, and lower when they are put back;
- **footsteps** while walking: quick light taps for a quick walker, slow soft plods for a slow one, so a pair sounds like the slower friend;
- a soft tick as each minute's pip goes out, and a gentle falling "fff" when the light goes out;
- a dull tap for an oops, and a short "uh-oh" for out of light, followed by three sleepy lullaby notes;
- a curious "hmm?" for the Moon's "Even faster?";
- for a win, a little rising tune of the friends' notes in order, then a soft chime as the Moon comes out. "Just in time!" gets a brighter ending than "Home!".

There is no background loop. The mute button and its saved setting (`bridge-and-torch.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through every friend, on either bank, then the buttons. Enter or Space taps the focused friend, which can give an oops as a tap does.
- **G** presses Go. **Escape** closes an oops card, the map or the level picker.
- After a crossing, move focus to the first friend on the lantern's side. After an ending, move it to the card's primary button.

Each friend's label says who they are, their minutes, where they are, and whether they are picked: "Bunny, crosses in 1 minute, on this side with the light (picked)". The scene's label says what the puzzle is: "Night. A narrow log bridge over a stream. 4 friends with one lantern stand on this side; their home is on the other side. The light lasts 17 minutes.". The light counter's label is "Light left: 15 minutes".

Announce changes in a polite live region:

- picking: the caption's sentence;
- after a crossing: "Bunny and Fox crossed: 2 minutes. 15 minutes of light left.";
- "The light went out.";
- the endings: "Everyone is home in 17 minutes. That's the quickest way!", "Everyone is home in 19 minutes, 2 minutes after the light went out." and "The light ran out. Bunny, Fox and Bear will wait for morning.";
- the oops cards and hints, as their text.

Don't rely on colour alone: every friend has a number and a look, crossings have arrows, the routes on the map differ in more than colour (the child's is thicker, and the legend names both), and hint targets get a pointer as well as a ring.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/bridge-and-torch/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, scene, walking, the light, cards, hints, map, level picker, sound.

**The search.** `shared/search.ts` is breadth-first: it counts moves, not minutes, so it can't answer this game's questions. Write uniform-cost search in this game's `src/logic/search.ts`, in the shape of the shared one: a `Problem` with a key, the steps out of a state, each with its cost, and whether a state is the goal. Then it can move to `shared/` the day a second game needs it. Positions are few (62 at most), so a plain array kept sorted is a fine queue. Don't change `shared/search.ts`. A test checks that, with every crossing costing 1, your search agrees with the shared breadth-first distances.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type FriendId = 'bunny' | 'fox' | 'bear' | 'snail' | 'sloth';
type Side = 'near' | 'far';
type Level = {
  id: 'three' | 'classic' | 'gap' | 'tricky' | 'five';
  friends: readonly FriendId[];              // quick to slow
  minutes: readonly number[];                // each friend's crossing time, same order, increasing
  light: number;                             // equals the quickest time: checked by a test
  question: 'quickBack' | 'slowTogether' | 'addUp';   // the first ask at a level's own moments
  basket?: boolean;                          // Bear carries the picnic (level 3)
  bonus?: boolean;                           // level 5
};
type Position = { readonly across: number; readonly light: Side };   // bit i set: friend i is across
type Crossing = { readonly group: readonly number[]; readonly minutes: number; readonly dir: 'over' | 'back' };
type Ending = 'win' | 'evenFaster' | 'outOfLight' | null;
type TapResult =
  | { kind: 'picked' | 'unpicked'; picked: readonly number[] }
  | { kind: 'tooMany'; friend: number }      // a third friend
  | { kind: 'noLight'; friend: number }      // a friend on the side without the lantern
  | { kind: 'ignored' };                     // after an ending
```

It needs, at least:

- **the crossings** from a position, and applying one;
- **a tap on a friend**, with each result above;
- **the ending** after a crossing, the **stars**, and the minutes over the light;
- **through the search:**
  - the fewest minutes from the start to every position, and from every position to home;
  - the quickest time;
  - whether a position is on a quickest route, given the minutes used;
  - a quickest route from the start that follows a given route for as long as that stays quickest;
- **the hints** for both stages: the question and what it pictures; the next crossing, the friend to tap, "Go", "step back" or "undo";
- **the rewind** for Hint after an ending;
- **progress**, with saving;
- **the map:** positions, columns and rows, the lines, the minutes, both routes with their minutes, the faded end columns, and the sentence's numbers.

Test the logic with Vitest. At minimum:

- **every level's numbers** as in "Levels": the quickest time, the two plans' times, positions, positions on a quickest route, quickest plans and their crossings. Also that `light` equals the quickest time;
- **the four-friend rule:** for every set of four different minutes from 1 to 12, the quickest time is the smaller of the two plans, and the trick wins exactly when 2*b* < *a* + *c*;
- **the search:**
  - with every crossing costing 1, it agrees with `shared/search.ts`;
  - the minutes to home, searched from home, plus the minutes from the start, are at least the quickest time everywhere, and equal exactly on quickest routes;
- **the rules:**
  - only friends on the lantern's side can be picked, and at most two;
  - a crossing takes the slower friend's minutes and moves the lantern;
  - a crossing that ends past the light still ends where it should;
- **the endings, on level 2:**
  - the obvious plan (Bunny and Fox, Bunny, Bunny and Bear, Bunny, Bunny and Snail) ends "Even faster?" at 19, 2 over, with 2 stars;
  - the quickest plan wins at 17 with 3 stars;
  - Snail over and back ends out of light at 20, with everyone on the near bank;
  - on level 3, the obvious plan ends "Even faster?" at 21 with 1 star;
- **hints:**
  - from every position on a quickest route, on every level, the second ask's crossing stays on a quickest route;
  - following it from the start gives the routes under "Levels";
  - off a quickest route it says undo, and after an ending, the rewind lands on the last position that was on a quickest route;
  - the first ask's question is "off track", "quick back" or the level's own, as under "Hints";
- **the map:**
  - the column sizes for 3, 4 and 5 friends;
  - every crossing joins neighbouring columns;
  - the layout is deterministic and no two positions overlap;
  - on level 2, after the obvious plan, the green route is Bunny and Fox over, Bunny back, Bear and Snail over, Fox back, Bunny and Fox over (it follows the child's first two crossings);
  - every position's minutes match the search;
- **progress:** a win and Keep it both complete a level and unlock the next; running out of light doesn't; best stars are kept; progress survives a save and load.

### Changes from the mock

- Take out the mock nav, the dashed mock notes, the hash links and the sample route the mock's map shows before a win. In the game, the map only opens from a win card.
- Add the **Levels button** to the HUD and saved progress. The mock's picker is only a mock tab, and its stars are made up. Lock levels not yet reached.
- The mock's Next level wraps from level 5 to level 1. Leave it off the last level's win card.
- The mock draws all 62 positions of the five-friend map as pictures and scrolls both ways. Use dots off the routes, as under "The map".
- Not in the mock at all:
  - sound;
  - the full-screen button;
  - the G and Escape keys, and moving focus after a crossing;
  - the live region;
  - the friends' sides in their labels;
  - the friends' bigger tap areas on a phone;
  - the locked-level shake.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Lantern Bridge · 夜过独木桥` and the description as English then Chinese, so the hub picks them up. Settings are saved under `bridge-and-torch.<name>`, except the shared language. Games never import from each other.

**Don't commit.** Leave all changes uncommitted. When you are done, suggest how to split the work into commits (for example: the logic and its tests; the game; the README and repo docs; the release build) with a message for each, and leave committing to the user.

## Out of scope

- A timer in real seconds, racing, or a clock the child plays against. The minutes are the puzzle's, not the child's.
- Auto-play, "watch the solution", or an animation of the search exploring plans. Those are demos.
- More than five friends, a bridge that holds three, two lanterns, or friends who walk at different speeds in different directions.
- A "make your own level" editor for setting the friends' minutes. It is a good later idea, especially for testing the four-friend rule.
- Accounts, saving progress to a server, leaderboards, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level to a win, and on levels 2, 3 and 4 also the plan that ends "Even faster?", with both Keep it and Try again;
- running out of light, with Undo and Start again from the card;
- both oops cards, Go with nobody picked, and tapping the bridge as Go;
- the warning caption when a crossing outlasts the light, and walking on in the dark;
- both hint stages at the start, mid-game, with a wrong friend picked, off a quickest route, and after each ending;
- the map after a quickest win and after Keep it, on levels 1, 2 and 5;
- the level picker: locked levels, opening a level, stars after a replay;
- undo, restart, a level unlocking, progress surviving a reload, the language toggle both ways, mute and full screen.

Do this at tablet landscape and portrait, phone-landscape and phone-portrait sizes, checking the five-friend level on a phone held upright. Do it once with the keyboard only, and once with reduced motion on.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/bridge-and-torch/README.md` in the same shape as the other games' (how to play, the levels, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date: its status line (including that the uniform-cost search lives in this game's `logic/` until a second game needs it) and the tree;
- run `npm run release`, so `play/bridge-and-torch/index.html` exists and the hub lists the game.

Finish with a short report:

- how to run it;
- what you verified by playing;
- where you departed from the mock, and why;
- anything you could not verify or chose to leave out;
- the commit split you suggest.
