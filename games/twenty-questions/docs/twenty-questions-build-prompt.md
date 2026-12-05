<!-- Run in Claude Code from the repo root. Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the twenty questions game (Magic Hat · 魔术帽) from the UI mock

## What we're making and why

Build the next game in this repo: twenty questions, told as a magic show. Magician Fox has hidden an animal in her top hat, and the animal cards lie on the table in front of her. The child finds the animal by asking yes-or-no questions about what the cards show ("Wings?", "Stripes?", "Lives in water?"), or by tapping a card to ask "Is it the zebra?". The aim is to find it in as few questions as possible. ([next-game-options.md](../../../docs/next-game-options.md) lists this idea as #15, "Guess the animal in few questions". [algorithms.md](../../../docs/algorithms.md) explains it under "Magic Hat".)

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the animals but what they teach: **a question is only as good as the bigger pile it can leave, so the best question splits the cards in half.** For the adult, that is information gain with every card equally likely, the rule decision-tree learning (Quinlan's ID3) uses to choose each question. Perfect halving means *n* questions tell apart 2ⁿ animals. A child should come away having felt that, not having been told a rule.

The plan has two worries about this idea: information gain needs a lot of card art, and the AI angle (a computer builds the best question tree) is a step removed from what the child does. There is a third, deeper one. In ordinary twenty questions a bad question can win by luck ("Is it the zebra?" "Yes!"), so a child can't tell a good question from a lucky one. This design answers all three:

- **Tricky Fox takes the luck out.** She never commits to a card. She keeps every card that fits her answers so far, and answers so that the **bigger pile** stays. She never fibs: the card she pulls out of the hat at the end fits every answer she gave. So every game is the worst case for the questions asked, and the score measures the questions, not luck. Only a question that splits the cards evenly is sure to help. For the adult, Fox is the adversary in the lower-bound argument.
- **Counting is the move.** Pick a question and the cards that say yes lift up with a ✓, and the caption says "2 cards say yes, 6 say no". The child can count before asking. A question that is poor now can be right later: "Wings?" splits the first eight cards 2 and 6, but after "Four legs? No" it splits the four left 2 and 2. So the child has to count again every time.
- **One mistake the game catches at once, gently.** A question that costs a turn stops the game with one sentence and a **Take it back** button. A question costs a turn when Fox can now keep a pile that needs more questions than a better question would have left. A question that rules nothing out also stops the game.
- **Levels that double.** There are 4 animals in 2 questions, then 8 in 3, then 16 in 4. Each level adds one question and doubles the animals, and the result card and the map say so.
- **The map is the child's own rule.** After a level, the question tree grows one pile at a time, always taking the most even split. That is how a computer learns which questions to ask (ID3), and it is exactly the rule the child has been using. A second view draws the child's own questions as a chain, with the piles Fox dropped hanging off it.
- **Little art.** Each animal is drawn once and appears on the cards, in Fox's thought bubble, on the result card and on the map. The game needs sixteen animals at most.

The child makes every choice. There is no auto-play and no "show me the answer" button. The hint answers for one question at a time.

That goal should drive your judgment calls. When something comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

At the time of writing, the repo has eleven built games in `games/`: River Crossing, Golden Acorn (`take-away`), Turtle Tower (`tower-of-hanoi`), Shy Dragons (`n-queens`), Treasure Cave (`wumpus-world`), Little Train Yard (`train-yard`), Elephant Shop (`coin-change`), Lantern Bridge (`bridge-and-torch`), Little Crane (`blocks-world`), Icy Pond (`grid-world`) and Say Cheese! (`sliding-puzzle`). Island Hop (`minimum-spanning-tree`) has a brief and a mock, and several folders hold only a mock (the pandas in `dining-philosophers`, for one). Check `games/` for anything built since. `shared/` holds the common code: `dom.ts`, `motion.ts`, `fullscreen.ts`, `i18n.ts`, `audio.ts`, `styles.css`, and the breadth-first search in `search.ts`.

**Check the plan first.** [next-game-options.md](../../../docs/next-game-options.md) lists #15 as mocked and briefed, with one open question: whether a tricky Fox feels fair to a six-year-old. If it says the mock was judged not fun, or holds #15 for review, stop and ask before building.

Read [docs/repo-structure.md](../../../docs/repo-structure.md) before starting. It sets the folder layout, the one-package build, how code moves into `shared/`, saved-settings names and the credit line. Then read these relatives' READMEs and source:

- **Icy Pond** (`grid-world`) is the closest in code shape. It was built from a mock with the same layout: a HUD, the scene, a dock, and a side column holding the message slot over a panel, placed from the scene's position on screen. Its result card has the bars to copy.
- **Treasure Cave** (`wumpus-world`) has "the caves that still fit the clues", the same idea as Fox's cards that still fit her answers.
- **Golden Acorn** (`take-away`) has an opponent who plays your worst case (minimax), and a map built on it.
- **Turtle Tower** (`tower-of-hanoi`) has the two-stage hints, and a map with steps and Play.
- **Lantern Bridge** (`bridge-and-torch`) and **Elephant Shop** (`coin-change`) are the nearest in lesson shape: the obvious plan costs a little more than the best, and the result card says so without saying how to fix it.
- **River Crossing** has the full-screen button; copy it from there.

Don't import from any of them; copy what you need.

`games/twenty-questions/` holds only this brief and the mock. `scripts/build.mjs` skips a game folder until it has an `index.html`, so the build stays green until you add one.

### The mock

**The mock is `ui-mock.html`, next to this brief.** Open it in a browser. Treat it as reference material and leave it as it is. It follows the repo's newer UI sample, [docs/ui-mock-sample.html](../../../docs/ui-mock-sample.html), with Icy Pond's side column. The mock nav at the top is not part of the game.

The mock draws **level 2 only** (eight animals). Keys 1 to 6 switch screens. The hash takes a screen and a language (`#oops-en`), plus `-h1` or `-h2` for a hint stage (`#think-zh-h2`). On the map, `-you` opens the "Your questions" view and `-s3` opens step 3 (`#map-en-you-s3`).

| Tab | Screen | What it shows |
|---|---|---|
| 1 | Start | The start of level 2. Magician Fox stands behind the table, pointing her wand at her upside-down top hat, which glows with a "?". Her bubble says "Which animal is in my hat?". Eight cards lie in two rows: zebra, bee, octopus, giraffe, then frog, tiger, ladybird, clownfish. Each card shows its habitat (savanna, garden, sea or pond), the animal and its name. The caption: "Magician Fox has hidden an animal in her hat. Find it with as few yes-or-no questions as you can! Careful: tricky Fox always gives the answer that leaves more cards." The panel, "Ask Magician Fox", shows "8 cards left", six question chips with icons, and "Or tap a card to ask “Is it this one?”". **Playable** with the real rules: questions, card taps, Undo, both hint stages, the Oops pause, the finish and the map. |
| 2 | Count | "Wings?" is picked. The bee and the ladybird lift with green ✓ badges, and the others get coral ✗ badges. The chip shows ✓2 ✗6. The caption: "“Wings?” 2 cards say yes, 6 say no. Ask it?". `-h1` shows every chip's split and the hint "Tricky Fox always keeps the bigger pile. Find a question that makes the two piles the same size!". `-h2` picks "Stripes?" ("“Stripes?” splits them 4 and 4. Ask it!") and makes Ask! pulse. |
| 3 | Fox answers | After "Stripes?". Fox's thought bubble fans out the two piles she weighed, zebra, bee, tiger and clownfish against octopus, giraffe, frog and ladybird, with ✓4 and ✗4 pills. The kept pile is boxed in yellow with "keep", and the other is greyed. Her speech bubble says "No!" and her face says "wow" (half went). The four striped cards are grey with dashed outlines. The caption has a green ✓: "Fox says “No!” 4 cards went; 4 are left. Half of them went in one go! Count again: what will you ask next?". |
| 4 | Oops | After "Is it the zebra?", asked by tapping the card. Fox keeps 7 and looks smug. The caption, in the yellow "?" style: "Fox says “No!” She kept 7 cards; only 1 went. A question that cuts them in half would leave just 4." The dock: **Take it back** (pulsing) and **Keep going**. |
| 5 | Found it | After "Stripes?", "Lives in water?" and "Wings?", all answered No. The giraffe card rises out of the hat, Fox strikes her "ta-da" pose and confetti falls. The card: three stars, "Ta-da! It's the giraffe!", "You used 3 questions.", the bars "Your questions 3 · Fewest possible 3", "Every question cut the cards in half: 8 → 4 → 2 → 1", and Try again, See the map, Next level. |
| 6 | Map | "The question tree" after a 4-question game (2 stars) that ended on the tiger: "Wings?", then "Four legs?", "Spots?" and "Is it the zebra?". Above the tree are the **Best questions** / **Your questions** switch and its line. Best questions shows the tree at "Step 7 · done":<br>• "Stripes?" at the top, with "Four legs?" and "Lives in water?" under it;<br>• then "Is it the zebra?", "Wings?", "Spots?" and "Wings?";<br>• the eight animals in the bottom row, the tiger ringed as the child's.<br>Each branch carries ✓ or ✗ and its count, and the rows are labelled Q1, Q2, Q3 and Found. Below: the step controls, Play, and the step's note, which lists every question's split for that pile with the chosen one ringed. Your questions draws the child's four questions as a chain, with the dropped piles hanging off to the right and a dashed line, "The best questions finish here", under Q3. The legend is in the dock. |

The mock was rendered in Chrome at 1280×800 in both languages, and at 820×1180, 390×844 and 844×390. It was checked by eye: every tab, both hint stages, both map views and the map's steps. A script also played it:

- the hints, and asking by tapping cards;
- a costly question taken back and kept, and a question that rules out nothing;
- Undo, the keyboard and the language switch;
- a game that ends on the zebra-and-tiger name hint, in 5 questions with 1 star.

The mock is the source of truth for *decisions* (what is on each screen, what it says, which colours), not for pixels. Known problems to fix rather than copy:

- **Fox always says "No" on a full tie**, where both piles are the same size and equally hard. So the same questions always find the same animal: following the hints always ends on the giraffe. Pick at random instead (see "The rules").
- **Phone landscape.** At 844×390 the side column scrolls, because the caption and six chips don't fit, and level 3 has eight chips. Make the panel compact there: three columns, icons with short words, and no "Or tap a card" line until a card is picked.
- **The map scrolls sideways on a phone.** In portrait the tree is wider than the screen, and the mock scrolls it to keep the current question in view. Fit it instead (see "The map").
- **Only level 2 is drawn.** The card layout, the panel, Fox's thought bubble and the map must also fit 4 and 16 animals.
- **"Cut in half" when it can't be.** After a costly question the pile can be odd (7 cards). The first hint and the Oops caption then need other words; "Hints" and "Mistakes" give them.
- **Counts of one** read "1 cards say yes" and "1 cards went". Use the singular.
- **The finish has two restart buttons.** The dock's Play again does the same as the card's Try again. Drop the dock's.
- **There is no full-screen button.** Add River Crossing's.

When your own screenshots show something else that looks wrong, fix it.

How the mock is put together:

- **The drawings** are functions that return SVG strings:
  - the stage: `buildBg` draws the back wall with its twinkling stars, the spotlight, the curtains (`curtain`), the valance and the table's velvet cloth; helpers are `sparkle` and `starPath`;
  - Magician Fox: `foxSvg(face, pose)`, with faces `'idle'`, `'smug'`, `'wow'` and `'tada'` and poses `'wand'` and `'tada'`, built from `foxHead`, `arm` and `wandSvg`;
  - `hatSvg(done)`, the upside-down top hat, which glows with a "?" until the end;
  - the animals `zebraArt`, `beeArt`, `octopusArt`, `giraffeArt`, `frogArt`, `tigerArt`, `ladybirdArt` and `clownfishArt` (collected in `ART`), and `habitat(kind)` for the savanna, garden, sea and pond;
  - `cardFace(id, w, h, named)`, a card at any size: it is used on the table, in Fox's thought bubble (`fan`), and rising from the hat; the map's `faceDot` and `leafSvg` show the same animals in circles;
  - `bubbleSvg` (Fox's speech and thought bubbles), `ynPill`, `badge` and `confetti`;
  - `buildDefs`, which turns the animals, the habitats, the star, Fox's portrait and the logo into symbols. The question icons (`q-wings` to `q-neck`) and the UI icons are symbols in the page.

  Copy these into `src/art/` as your starting point. Regroup the parts so they can be animated: Fox's ears, eyes, tail and wand arm; the hat's glow; each card, so it can lift, flip and fade.
- **The strings** are in `STR.zh` and `STR.en`, and `|` marks a preferred line break. They are your starting copy, with the additions under "Captions", "Mistakes", "Endings", "The map" and "Words and language".
- **The rules, hints and map** are a small sketch:
  - the rules: `HAS`, `QM`, `fox`, `best`, `game`, `mode` and `splitOf`;
  - the hints and the result: `hintQ` and `resultInfo`;
  - the map: `treeQ`, `buildTree`, `BFS`, `renderBest`, `renderYou` and `candHtml`.

  The game state is just the list of the child's questions, replayed from the start, which makes Undo trivial. Keep that idea, storing Fox's answer with each question (see "The rules"). Write the real logic module, with tests, as described below.

## The rules

- A level has animal cards and picture questions. What each animal has is data (the table under "Levels"), and every answer must be plain to see on its card.
- **Asking.** The child picks one of the level's picture questions ("Wings?"), or taps a card still in the game to ask "Is it the zebra?". Then they ask it.
- **The cards still in the game** are those that fit every answer so far. A question splits them into a yes pile (the cards it says yes to) and a no pile (the rest).
- **Fox keeps the bigger pile** and answers to match; the other pile's cards go.
  - If the piles are the same size, she keeps the one that needs more questions to finish.
  - If they also need the same number (a **full tie**), she picks either, at random.
  - She never fibs: whatever card she ends on fits every answer she gave.
- **Each answer is stored with its question.** The game is a list of (question, answer) pairs, replayed from the start, so Undo and the map's replay never re-roll a full tie. Draw the full-tie choices from a random source passed into the logic, so tests can fix it.
- **Found:** when one card is left, the game ends and Fox pulls that card out of her hat.
- **The fewest** from any set of cards is the number of questions sure to finish, however Fox answers. From the start it is 2, 3 and 4 on the three levels: 4, 8 and 16 cards, so log₂ of the number of cards.
- **A costly question** is one after which finishing takes more than it would have: 1 + (the fewest for the pile Fox keeps) > (the fewest before the question). A question that every card left answers the same way rules nothing out, and is always costly. The game stops on a costly question (see "Mistakes").
- **Undo** takes back the last question and its answer, any number of times, including from the result card. Asking the same question again on a full tie may land the other way, which changes nothing about the count. **Take it back** is Undo.
- **The score** is the number of questions asked.
- **The question that always works** is the one whose worst case needs fewest questions; the hint finds it. From the start of each level, and as long as no costly question has been asked, it is a question that splits the cards exactly in half, and every exact half is safe. On level 3 only, after costly questions, an exact half can still cost a turn: that happens when the half Fox keeps won't split evenly again.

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

The game lives in `games/twenty-questions/` and builds to `play/twenty-questions/index.html`, one self-contained file that runs when double-clicked.

### The characters

- **Magician Fox (狐狸魔术师)** is an orange fox with a cream face and chest. She wears a purple cape with a gold collar and a red bow tie, and holds a black wand with a white tip. She is a showman, playful and a little smug but never mean:
  - she grins when she gets to keep the bigger pile;
  - she gasps ("wow") when half the cards go;
  - she takes a bow with a "Ta-da!" at the end.

  She stands behind the table, so only her top half shows. She must read as a generic cartoon fox and resemble no known character.
- **The animals** are the cards: simple, friendly drawings, each on its habitat. They have a little idle life (a blink, a flutter, a tail flick) but no lines.
- The child has no character of their own: they are the one called up from the audience to guess.

### The stage

The scene is a little magic theatre:

- a deep purple back wall with twinkling stars and a warm spotlight;
- red curtains at both sides, with a gold-trimmed valance across the top;
- a velvet-covered table with a gold edge across the front.

Everything is drawn in a 1200×590 space. The stage (Fox, the hat and the cards) sits between x = 20 and 800, and the side column covers the rest.

- **Magician Fox** stands behind the table on the left (her waist at 430, 206). The **hat** sits upside down on the table to her right (660, 206), glowing with a "?" until the end.
- **Fox's bubbles** sit above the cards, at the top left.
  - Her speech bubble says "Which animal is in my hat?" at the start and "Ta-da!" at the end.
  - After each question, a thought bubble shows the two piles she weighed: little fanned cards for yes and for no, with ✓ and ✗ counts. The kept pile is boxed in yellow with "keep", and the dropped pile is greyed.
  - Her answer pops in beside it: "Yes!" in green or "No!" in coral.
- **The cards** lie on the table in rows. Each card shows its habitat, the animal and its name.
  - Cards that are out turn grey, fade and get a dashed outline.
  - When a question is picked, the cards that say yes lift with a green ✓ badge, and the rest get a coral ✗ badge.
  - A card picked for "Is it the …?" gets a pulsing yellow ring. Cards that are out can't be picked; a tap gives them a small shake.
- **The found card** rises out of the hat at the end.
- **The habitats** are the savanna, the garden, the sea, the pond, and new for level 3, the **forest** (green treetops and a branch). The tiger moves to the forest too: tigers live in forests, and the mock's savanna was a shortcut.
  - Animals that live in water have blue water on their cards (sea or pond), and no other card does.
  - A habitat must never contradict an answer. For example, the dragonfly is in the garden, not at the pond, because it doesn't live in water.

**New art for level 3:** the owl, parrot, duck, swan, butterfly, dragonfly, whale and elephant; the forest; and two question icons, feathers and fins. Each animal shows exactly its answers, and nothing that could be mistaken for another:

- the butterfly has big spotted wings and no stripes;
- the dragonfly has clear wings and a plain body, with no stripes or spots;
- the owl and the parrot have plain feathers, so the owl's chest must not look spotted;
- the duck has a short neck and the swan a long curved one, both on water;
- the whale is plain blue, with flippers and a tail, and no stripes (leave out the throat grooves);
- the elephant is plain grey with four legs.

Check the old animals against the new questions: the clownfish's fins must show clearly, and the octopus has none.

### How it plays

- **Picking a question.** Tap a chip in the panel, or tap a card for "Is it the …?".
  - The cards that say yes lift with ✓, and the rest get ✗.
  - The chip shows its split (✓2 ✗6), and the caption says "“Wings?” 2 cards say yes, 6 say no. Ask it?".
  - Tapping the chip or card again unpicks it.
  - If every card left would give the same answer, the caption warns: "“Stripes?” Every card left says no. Asking it rules out nothing." Asking is still allowed.
- **Ask!** Fox thinks for a moment: her eyes go up and a drumroll plays. Then:
  - the thought bubble shows the piles and she answers;
  - the dropped cards puff away and the counter goes up;
  - the caption says "Fox says “No!” 2 cards went; 6 are left.", plus "Half of them went in one go!" when exactly half went, then "Count again: what will you ask next?".
- **The panel** sits under the message slot. It has:
  - the title, "Ask Magician Fox", with her portrait, and "{k} cards left";
  - the level's picture questions as chips in two columns, each with its icon;
  - the line "Or tap a card to ask “Is it this one?”", which becomes the picked card's question with its split.

  Questions already asked stay tappable but are shaded, with "asked" as their tooltip. Asking one again rules out nothing.
- **Dock.** Undo is on the left. **Ask!** is in the middle, big and orange, and dim until a question is picked. Hint is on the right.
  - When the game stops on a costly question, the middle becomes **Take it back** (pulsing) and **Keep going**.
  - At the end the middle is empty, because the card holds the buttons.
  - Undo is dim with nothing to undo, and Hint is dim except while choosing a question.
  - On phones the side buttons are icon-only.
- **Top bar.** On the left: the logo, the game's name, then the level's name (hidden on narrow screens). In the middle: a speech-bubble icon with "Questions" and the count. On the right: the 简体中文/English toggle, the sound button, and River Crossing's full-screen button, hidden where the browser can't do it.

### Mistakes: a costly question

A costly question is shown gently, explained in one sentence, and undone in one tap. Fox looks smug, and hints are off while the game is stopped.

- **Fox kept the bigger pile:** "Fox says “No!” She kept 6 cards; only 2 went." Then one sentence about the hint's question (the one the second ask would pick), from the mock's strings plus one new one:
  - when the hint's question splits the cards exactly in half: "A question that cuts them in half would leave just 4.";
  - when it would leave fewer cards than Fox kept, but not exactly half: "A better question would leave 4 at most.";
  - otherwise: "A better question would leave cards that are easier to split." / "换一个问题，|剩下的卡片|会更容易分开。" This happens when the hint's question leaves as many cards as Fox kept, or more, but cards that split better. It is rare, and only ever follows earlier costly questions.
- **Nothing went:** "Every card left says “no”: not one went!"
- **An exact half that still costs a turn.** This happens on level 3 only, and only after at least three costly questions. The caption is "Fox says “{a}!” Half the cards went, but the {k} left don't split evenly." / "狐狸说：“{a}！”|走了一半，|可是剩下的 {k} 张|分不匀。", then "A better question would leave cards that are easier to split.".

The child chooses:

- **Take it back** (primary, pulsing): the question and its answer are undone, the cards come back, and nothing is picked.
- **Keep going:** the game carries on from where it is.

### Hints

Hints come from the solver, so they are right for wherever the child is, including after costly questions. The Hint button cycles: first ask, second ask, then hidden. Hints work only while choosing a question, and asking clears them.

- **First ask (the idea)** says "Tricky Fox always keeps the bigger pile. Find a question that makes the two piles the same size!", and every chip shows its split, so counting is easier. With an odd number of cards it says instead "Tricky Fox always keeps the bigger pile. Find a question that splits the cards as evenly as you can!" / "狡猾的狐狸|总是留下|多的那一堆。|找一个问题，|把卡片|分得尽量一样多！".
- **Second ask (the question)** picks the hint's question, ready to ask: its chip pulses, the cards lift, and Ask! pulses.
  - The caption: "“Stripes?” splits them 4 and 4. Ask it!".
  - When only two cards are left and no picture question tells them apart: "Only the zebra and the tiger are left, and no other question tells them apart. Tap the zebra and ask: “Is it the zebra?”" The zebra's card is picked and ringed.
- **The hint's question** is chosen in this order:
  1. the question whose worst case needs fewest questions;
  2. then the most even split;
  3. then a picture question before a name;
  4. then the panel order (for names, the card order).

  It is never a name while a picture question still splits the cards. Following the second ask from any position finishes in the fewest questions from there.

### Endings

- **The reveal.** When one card is left, Fox raises her wand and says "Ta-da!", the hat's glow flares, and the card rises out of the hat. The result card pops in after a short beat.
- **The result card**, in the message slot, has:
  - stars as three badges (they pop in, as on the other games' cards);
  - "Ta-da! It's the giraffe!" and "You used 3 questions.";
  - **the bars**, "Your questions" (orange, or green at 3 stars) and "Fewest possible" (green), drawn as one segment per question, each with its number;
  - **the note.** At 3 stars it is "Every question cut the cards in half: 8 → 4 → 2 → 1", with the pile sizes. Otherwise it names the **first costly question**: "“Wings?” only ruled out 2. A question that cuts the cards in half saves a turn." It has two new variants:
    - for a question that ruled out nothing: "“{q}” didn't rule out a single card." / "“{q}”|一张也没有排除。";
    - for an exact half that cost a turn: "“{q}” cut the cards in half, but the {k} left didn't split evenly." / "“{q}”|分成了两半，|可是剩下的 {k} 张|分不匀。";
  - the buttons: **Try again**, **See the map**, and **Next level** from 2 stars. The primary button is Try again below 2 stars and Next level from 2. Level 3 has no Next level.
- **Stars:** 3 for the fewest, 2 for one more, otherwise 1. 2 stars unlock the next level.
- **Confetti** with little stars in it falls at 3 stars.
- **Progress** (best stars per level and the furthest level reached) is saved in `localStorage` under `twenty-questions.progress`. The game opens at the furthest level reached, from its start.

### Captions

- **Each level opens** with a card from Magician Fox: her portrait, one line, and **Let's go!** / **出发！**. It shows when the level starts fresh (opening the game, or Next level), not after Try again:
  1. "Welcome to my magic show! One of these animals is in my hat. Ask me questions, and I'll answer yes or no." / "欢迎来看|我的魔术表演！|帽子里|藏着一只动物。|你来问，|我只回答|“是”或“不是”。"
  2. "Eight animals now! Count the cards before you ask." / "这次有|八只动物！|问之前，|先数一数卡片。"
  3. "My biggest show: sixteen animals! And two new questions: Feathers? and Fins?" / "我最大的表演：|十六只动物！|还有两个新问题：|“有羽毛吗？”|和“有鳍吗？”"
- **Then** the mock's `capStart`: "Magician Fox has hidden an animal in her hat. Find it with as few yes-or-no questions as you can! Careful: tricky Fox always gives the answer that leaves more cards."
- The picking, answer, Oops and hint captions are as above, from the mock's `STR` plus the new strings given here. After Keep going, the next caption is the usual "Fox says …" and "Count again".

### Levels

Levels are data. The cards, the questions and the panel order are settled.

**Level 1 · Four animals · 第 1 关 · 四只动物** (fewest: 2)

```
Cards:      zebra, bee, octopus, giraffe
Questions:  Wings?, Stripes?, Four legs?, Long neck?
```

**Level 2 · Eight animals · 第 2 关 · 八只动物** (fewest: 3): the mock's level, unchanged.

```
Cards:      zebra, bee, octopus, giraffe, frog, tiger, ladybird, clownfish
Questions:  Wings?, Stripes?, Spots?, Lives in water?, Four legs?, Long neck?
```

**Level 3 · Sixteen animals · 第 3 关 · 十六只动物** (fewest: 4)

```
Cards:      zebra, bee, octopus, giraffe, frog, tiger, ladybird, clownfish,
            owl, parrot, duck, swan, butterfly, dragonfly, whale, elephant
Questions:  Feathers?, Wings?, Stripes?, Spots?, Lives in water?, Fins?, Four legs?, Long neck?
```

On level 3, "Feathers?" comes first on purpose. On every level, the top chip is a poor first question, so going down the list costs a turn.

What each animal has. The same on every level; a level asks only its own questions.

| Animal | Wings | Feathers | Stripes | Spots | Water | Fins | Four legs | Long neck | Habitat |
|---|---|---|---|---|---|---|---|---|---|
| zebra | | | ✓ | | | | ✓ | | savanna |
| bee | ✓ | | ✓ | | | | | | garden |
| octopus | | | | | ✓ | | | | sea |
| giraffe | | | | ✓ | | | ✓ | ✓ | savanna |
| frog | | | | ✓ | ✓ | | ✓ | | pond |
| tiger | | | ✓ | | | | ✓ | | forest |
| ladybird | ✓ | | | ✓ | | | | | garden |
| clownfish | | | ✓ | | ✓ | ✓ | | | sea |
| owl | ✓ | ✓ | | | | | | | forest |
| parrot | ✓ | ✓ | | | | | | | forest |
| duck | ✓ | ✓ | | | ✓ | | | | pond |
| swan | ✓ | ✓ | | | ✓ | | | ✓ | pond |
| butterfly | ✓ | | | ✓ | | | | | garden |
| dragonfly | ✓ | | | | | | | | garden |
| whale | | | | | ✓ | ✓ | | | sea |
| elephant | | | | | | | ✓ | | savanna |

The first questions, with each split as yes|no. Those in the first column keep the game to the fewest. Every other first question, names included, costs a turn: the fewest becomes 3, 4 or 5.

| Level | Keep the fewest | Cost a turn |
|---|---|---|
| 1 (fewest 2) | Stripes? 2\|2, Four legs? 2\|2 | Wings? 1\|3, Long neck? 1\|3, any name 1\|3 |
| 2 (fewest 3) | Stripes? 4\|4, Four legs? 4\|4 | Wings? 2\|6, Spots? 3\|5, Lives in water? 3\|5, Long neck? 1\|7, any name 1\|7 |
| 3 (fewest 4) | Wings? 8\|8 | Feathers? 4\|12, Stripes? 4\|12, Spots? 4\|12, Lives in water? 6\|10, Fins? 2\|14, Four legs? 5\|11, Long neck? 2\|14, any name 1\|15 |

The map's tree (the most even split at every pile, breadth first, with yes before no):

| Level | Questions, pile by pile |
|---|---|
| 1 | **Stripes?** (zebra, bee \| octopus, giraffe); **Wings?** (bee \| zebra); **Four legs?** (giraffe \| octopus) |
| 2 | **Stripes?** (zebra, bee, tiger, clownfish \| octopus, giraffe, frog, ladybird); **Four legs?** (zebra, tiger \| bee, clownfish); **Lives in water?** (octopus, frog \| giraffe, ladybird); **Is it the zebra?** (zebra \| tiger); **Wings?** (bee \| clownfish); **Spots?** (frog \| octopus); **Wings?** (ladybird \| giraffe) |
| 3 | **Wings?** (bee, ladybird, owl, parrot, duck, swan, butterfly, dragonfly \| zebra, octopus, giraffe, frog, tiger, clownfish, whale, elephant); **Feathers?** (owl, parrot, duck, swan \| bee, ladybird, butterfly, dragonfly); **Lives in water?** (octopus, frog, clownfish, whale \| zebra, giraffe, tiger, elephant); **Lives in water?** (duck, swan \| owl, parrot); **Spots?** (ladybird, butterfly \| bee, dragonfly); **Fins?** (clownfish, whale \| octopus, frog); **Stripes?** (zebra, tiger \| giraffe, elephant); **Long neck?** (swan \| duck); **Is it the owl?** (owl \| parrot); **Is it the ladybird?** (ladybird \| butterfly); **Stripes?** (bee \| dragonfly); **Stripes?** (clownfish \| whale); **Spots?** (frog \| octopus); **Is it the zebra?** (zebra \| tiger); **Spots?** (giraffe \| elephant) |

Ties go to the panel order, picture questions before names. On these levels the tree finds every animal in exactly the fewest questions.

The rules of thumb, played out in the worst case over Fox's full ties (stars in brackets):

| Level | Name them one by one | Go down the list | Most cards say yes | Fewest cards say yes | Most even split |
|---|---|---|---|---|---|
| 1 | 3 (2) | 3 (2) | 2 (3) | 3 (2) | 2 (3) |
| 2 | 7 (1) | 4 (2) | 4 (2) | 5 (1) | 3 (3) |
| 3 | 15 (1) | 6 (1) | 5 (2) | 8 (1) | 4 (3) |

How each rule picks its question:

- "Name them one by one" taps the cards still in the game, in card order.
- "Go down the list" asks the first chip in panel order that splits the cards still in the game.
- "Most cards say yes" and "fewest cards say yes" count the yes cards among those still in the game, with ties going to the panel order. They ask a name only when no picture question splits the cards.
- "Most even split" is the map's rule.

What each level is for:

1. **Four animals** teaches the game: picking, counting, Fox keeping the bigger pile, and the Oops. "Is it the zebra?" leaves 3 cards, while "Stripes?" or "Four legs?" leaves 2. With four cards every game takes 2 or 3 questions, so it earns at least 2 stars unless a question that rules out nothing is kept.
2. **Eight animals** is the lesson, the mock's level. Only "Stripes?" and "Four legs?" split all eight evenly. "Wings?" is a poor first question (2 and 6) but the right one after "Four legs? No" (2 and 2), so the child has to count again. The zebra and the tiger look alike to every picture question, so only "Is it the zebra?" can tell them apart: names have their place too. Naming the animals one by one takes 7.
3. **Sixteen animals** completes the pattern: one more question, twice the animals. Only one first question, "Wings?", splits all sixteen evenly. The two new questions are poor first questions but right later: "Feathers?" splits the eight winged animals 4 and 4, and "Fins?" splits the four water animals without wings 2 and 2. Three pairs need a name: the owl and the parrot, the ladybird and the butterfly, and the zebra and the tiger.

**Every level must keep these properties** (tests check them):

- the number of cards is a power of two, any two cards can be told apart (by name if nothing else), and the fewest from the start is log₂ of the number of cards;
- **Fox's rule is the true worst case.** At every set of two or more cards, the fewest under her rule equals the fewest against an opponent who may answer either way (full minimax). There are 11, 247 and 65,519 such sets, which is every set of two or more cards, since "Is it the …?" can take away any one card. This holds for the fewest at every set, not for every single question. On level 3, four questions split the cards so that the smaller pile is the harder one, and Fox still keeps the bigger. For example, at bee, octopus, frog, ladybird, clownfish, owl, duck, swan, dragonfly, whale and elephant, "Lives in water?" splits 6 cards (which need 3) against 5 (which need 4). The game is defined by her rule, so measure "costly" by it: those four questions are not costly.
- the map's tree finds every animal in exactly the fewest questions;
- following the second ask from every set of two or more cards finishes in the fewest from there, and the hint is never a name while a picture question still splits the cards;
- the first questions and the rules of thumb give exactly the tables above;
- without a costly question, every exact half is safe. On level 3 the 15 sets a child can reach without one are the 15 piles of the tree. An exact half costs a turn only on level 3, and only after at least three costly questions.

### The map

The map comes after See the map, from a result card. It is aimed at older children and the adult next to them. Keep the mock's design:

- **The title** is "The question tree". Under it are the switch, **Best questions** and **Your questions**, and one line.
  - In Best questions the line is the mock's, with the level's numbers: "This is how a computer learns which questions to ask: at every step, pick the question that splits the cards most evenly. Then 3 questions find any of the 8 animals."
  - In Your questions it is "These are the questions you asked this game. Each time, Fox kept the bigger pile.", and then, smaller, Fox's secret: "Fox's secret: she never picked a card. She kept every card that fit her answers, so luck couldn't help you, only good questions." / "狐狸的秘密：|她根本|没有先选卡片。|她留下了|所有符合回答的卡片，|所以运气帮不上忙，|只有好问题才行。"
- **Best questions** grows the tree one pile per step, breadth first.
  - A pile not yet asked about is a dashed pill of little animal faces.
  - A question is a white pill with its icon, its words, and a dark circle with the pile's count.
  - Its yes branch (green, ✓ and the count) goes left, and its no branch (coral, ✗ and the count) goes right.
  - The bottom row holds the animals in circles on their habitat colours, with names. The child's animal is ringed in gold, with a star.
  - Row labels run down the left: Q1 to Q2, Q3 or Q4, then Found.
- **Your questions** draws the child's questions as a chain down the middle, with each dropped pile hanging off to the right, greyed. When the child used more than the fewest, a dashed green line, "The best questions finish here", runs under the row of the fewest.
- **Steps** run from Start to the last pile: 3, 7 or 15 steps in Best questions, and one per question in Your questions. The map opens at the last step of Best questions ("Step 7 · done"). The controls are back, forward and Play. Play starts from Start and runs at 1.3 seconds per step. The note says what the step did:
  - in Best questions: "This pile has 4 cards. “Lives in water?” splits them 2 and 2: the most even.", followed by every question that splits that pile, with its split, most even first and the chosen one ringed;
  - for a name pair: "Two cards, and no other question tells them apart, so ask: “Is it the zebra?”";
  - at the end: "Done! Every animal takes just 3 questions. 3 questions can tell apart up to 2 × 2 × 2 = 8 animals." On level 1 that is 2 × 2 = 4, and on level 3, 2 × 2 × 2 × 2 = 16;
  - in Your questions: "Question 2: “Four legs?” 4 say yes, 2 say no. Fox kept 4.", and at the end "You found the tiger in 4 questions. The best questions find any animal in 3.".
- **The legend** sits in the dock: Yes, No, Cards still in a pile, and Your animal. Its other button is Back, to the result card.
- **Fit every level, without sideways scrolling, on a phone too.** Level 1 has 4 animals and 3 questions, level 2 has 8 and 7, and level 3 has 16 and 15. Level 3's bottom row holds sixteen animals and its third row eight questions. One way to fit it is to shrink the animals to faces without names, with names on focus and in the labels, and give the question pills icons with short words. Another is to lay the tree on its side, with the animals in a column. Pick what reads best at phone size.
- **Everything on the map comes from the logic module:** the tree, its steps and their order, each step's candidates and splits, and the child's chain with its kept and dropped piles. Nothing is typed in.

### Layouts

Follow the mock.

- **Tablet and laptop (the main target):** the HUD row, then the scene, then the dock. The scene is scaled to fit and anchored to the bottom. Its back wall and table bleed past the edges, so no window shape shows bars. The stage sits on the left. The side column starts just past it, at x = 812 in scene units, worked out from the scene's position on screen. It holds the message slot at the top and the panel at the bottom.
- **Phone portrait:** the message slot on top, then the scene cropped to the stage, the panel under it, and then the dock.
- **Phone landscape:** the HUD floats over the top right, the scene is cropped to the stage, and the side column keeps the right edge, with the compact panel (see "The mock").
- **The cards** are laid out from the level's count:
  - 4 in one row, at the mock's size;
  - 8 in two rows of 4, as in the mock;
  - 16 in two rows of 8, or four rows of 4 with Fox and her bubbles made smaller, whichever reads better.

  On a 390-pixel-wide phone each card must stay at least 44 pixels across. On level 3 the names may drop from the cards on phones: the picture carries it, and each card's label keeps its name.
- **Fox's thought bubble** fans up to 15 little cards per pile.
- **The panel** holds 4, 6 or 8 chips.
- **Each level's crop** for portrait and phone landscape comes from its card layout, not typed in. The mock's `VBS` values are level 2's.

Keep the side column painted above the scene. Check that sixteen cards, eight chips and the caption stay readable and tappable on a phone.

### Look

This game follows the mock's palette, which comes from the newer UI sample:

- ink `#2B2850` (soft `#5E5A82`);
- paper `#FFF8E6` with edge `#E3CF9F`;
- primary orange `#FF8F3F` (shadow `#D9651C`);
- hint yellow `#FFD24A` (shadow `#D9A514`);
- warning coral `#EC5A43`;
- green `#3DB37A`.

New for this game:

- the stage:
  - the back wall `#3B2358` → `#5A3780`, its stars `#FFE27A`, and the spotlight `#FFE9A8`;
  - the curtains `#8E2622` / `#C8433A`, and the valance `#B8382F` trimmed with `#FFD24A`;
  - the table's velvet `#7E4BA8` → `#6A3D8F` → `#4E2B6E`, with a `#FFD24A` / `#C99A2E` edge;
- Magician Fox: fur `#F07F2E` edged `#B4521A`, cream `#FFF4E4`, inner ears `#FFD3B8`, nose and paws `#3A2E4A`; her cape `#4A3AA6` / `#2E2370`, collar `#FFD24A` and bow tie `#EC5A43`;
- the hat: `#3B2D66` and `#2E2350` edged `#1A1430`, with a `#EC5A43` band, a `#FFF3B0` glow and a `#FFD24A` "?";
- the habitats:
  - savanna: sky `#D6F0FA`, grass `#CFE5A2`, ground `#EFD892`;
  - garden: `#E3F6D8`, grass `#B5E29B` and `#9CD486`;
  - sea: `#7FCDEB` with a `#BDEBF8` surface and `#F2E0A6` sand;
  - pond: `#8CD3EC` with a `#B8E7F6` surface;
  - forest: pick greens that sit with these;
- the cards:
  - paper with a white edge;
  - out: greyscale at 30% with a dashed `#C9B6E4` outline;
  - the badges: ✓ `#3DB37A`, ✗ `#EC5A43`;
  - the picked ring `#FFD24A`;
- the splits: yes `#DDF3E6` / `#22774D` and no `#FFE0DA` / `#B83A26`, the same on the chips, in Fox's bubble and on the map;
- the map:
  - branches `#3DB37A` / `#EC5A43`;
  - question pills white, edged `#E3CF9F`; the current one gets an ink edge and a `#FFE27A` halo;
  - piles dashed `#C9BFA4`; row labels `#EFE6CF`;
  - the animals on savanna `#D6F0FA`, garden `#E3F6D8`, sea `#9FDAF0` or pond `#A8DDF0` (and a light forest green);
  - the child's animal ringed `#E0A800`;
  - the "best questions finish here" line `#3DB37A`, with its words `#2A8A5B`.

Buttons are paper "toy" buttons with a solid offset shadow, as in the mock. Take behaviour and the shared look from `shared/`, and keep everything specific to this game in its own `styles.css`. Do not restyle the other games.

### Words and language

The game is called **Magic Hat · 魔术帽**; the folder and slug stay `twenty-questions`. The fox is **Magician Fox · 狐狸魔术师**. Keep on-screen text minimal and lead with pictures. Everything written must exist in 简体中文 and English, with the toggle on screen and the choice remembered under the shared `algorithms-for-kids.lang`. Default to the browser's language on first run. For Chinese, keep phrases whole when a line wraps, using the shared line-wrapping helper (the mock's `|` marks are the break points).

- **The animals:** zebra 斑马, bee 蜜蜂, octopus 章鱼, giraffe 长颈鹿, frog 青蛙, tiger 老虎, ladybird 瓢虫, clownfish 小丑鱼, owl 猫头鹰, parrot 鹦鹉, duck 鸭子, swan 天鹅, butterfly 蝴蝶, dragonfly 蜻蜓, whale 鲸鱼, elephant 大象.
- **The questions:**
  - Wings? 有翅膀吗？, Feathers? 有羽毛吗？;
  - Stripes? 有条纹吗？, Spots? 有斑点吗？;
  - Lives in water? 住在水里吗？, Fins? 有鳍吗？;
  - Four legs? 有四条腿吗？, Long neck? 脖子很长吗？;
  - Is it the zebra? 是斑马吗？ On the map's pills a name question is just "Zebra?" / "是斑马吗？".
- **The same few words everywhere:** card (卡片, counted with 张), pile (堆), keep (留下), cut in half (分成两半), split evenly (分匀), the fewest questions (最少的问题), count (数一数). "The question tree" (问题树) is the map's name. Never say "algorithm", "information", "entropy", "worst case" or "decision tree" on screen. The README can name ID3, information gain and the adversary argument.
- **Counts read naturally:** "1 card says yes, 3 say no", "1 card went". Chinese needs no plural.
- **Lists** read naturally: "the zebra and the tiger", "A, B and C"; "斑马和老虎", "A、B和C".
- **Pile sizes** read "8 → 4 → 2 → 1".

## Motion and sound

The mock has the idle loops, the cards lifting, the puffs, the bubbles popping in and the card rising from the hat, so the rest is up to you.

- **Idle:** Fox breathes and blinks, her tail sways, and the tip of her wand twinkles. The hat's glow pulses and its "?" bobs. The stars on the back wall twinkle, and now and then an animal on a card blinks or flutters.
- **Picking:** the yes cards lift one after another (quickly, so they can be counted), and the badges pop in.
- **Asking:** Fox's eyes go up and a short drumroll plays (about half a second). Then the thought bubble pops in, the "keep" box lands on the kept pile, and her answer pops in. The dropped cards puff away one after another, and the counter ticks up. Her face follows: "wow" for an exact half, smug for a costly question, idle otherwise.
- **A costly question:** Fox grins and twirls her wand, and the caption gives one small shake. Take it back plays the step backwards: the dropped cards puff back in.
- **The reveal:** a drumroll, Fox's "ta-da" pose, the hat's glow flaring, and the card rising out of the hat with sparkles. At 3 stars confetti falls, and the badges pop in one after another.
- **Hints:** the chip and Ask! pulse.
- **The map:** in Play, each step's question pill appears, and its two branches draw down as the pile splits into its two new piles.

Respect `prefers-reduced-motion`. Keep the state changes (cards lift, cards go, the card comes out of the hat, just instantly) and drop the decoration: no drumroll wait, no puffs, no confetti.

Sound is synthesised with Web Audio, using the shared engine, with this game's own cue scores:

- a soft tick for each card that lifts when a question is picked, so the count can be heard;
- a short drumroll while Fox thinks;
- a bright two-note "yes" or a lower two-note "no" for her answer;
- a soft poof for the cards that go;
- a happy chime when exactly half went;
- a sly sliding "hmm" for a costly question, and a flat thunk for one that rules out nothing;
- a reverse poof for Take it back and Undo;
- a chime for each hint;
- for the reveal, a drumroll, a "ta-da" fanfare, then one chime per star on the result card;
- on the map, a soft pluck per step, higher for yes and lower for no.

The mute button and its saved setting (`twenty-questions.muted`) work as in the other games.

## Controls and accessibility

Tapping must be enough for everything. Touch targets need to be big enough for small, imprecise fingers, and the mock's sizes are a floor, not a ceiling. The game must be fully playable with a keyboard, with a visible focus ring:

- Tab moves through the question chips, the cards still in the game, the dock's buttons, the card's buttons and the top bar;
- **1** to **8** pick the chips in panel order, and Enter or Space on a focused card picks "Is it the …?";
- **A** asks, **U** or Backspace undoes, and **H** asks for a hint;
- when the game stops on a costly question, **A** or Enter takes it back, and **K** keeps going;
- Escape unpicks the question and closes a hint, and leaves the map;
- on the map, ← and → step, Home and End jump to the start and the end, and **P** plays.

Announce in a polite live region:

- the picked question and its split, with the yes cards named while there are few: "“Wings?” 2 cards say yes: the bee and the ladybird. 6 say no.";
- Fox's answer and the cards left: "Fox says no. 2 cards went. 6 are left: zebra, octopus, giraffe, frog, tiger and clownfish.";
- a costly question, with its sentence;
- the hint;
- the result: "Ta-da! It's the giraffe. You used 3 questions. The fewest possible is 3.".

Each card's label gives its name, what it has and whether it is still in the game ("Zebra: stripes, four legs. Still in the game."), so a child using a screen reader can count too. The scene's description lists the level's animals and says what the water and the grey cards mean, as the mock's `sceneAlt` does, built from the level's data. Each map pill's label says its row, its question, its pile and its split.

Don't rely on colour alone:

- the badges and split pills carry ✓ and ✗;
- cards that are out are also faded and outlined with dashes;
- the kept pile carries the word "keep";
- the map's branches carry ✓ or ✗ and their counts.

## How it should be built

### Order of work

1. **The logic and its tests** go in `games/twenty-questions/src/logic/`, before any drawing. Prove the levels' numbers first.
2. **Then the game:** art, the stage, asking and Fox's answers, mistakes, hints, cards, the map, sound.

Fox, the solver and the tree are particular to this game; keep them in the game. The shared breadth-first search doesn't fit: this is a game against Fox, not a route. Nothing new should go into `shared/` unless another game already needs it.

### The logic module

Pure TypeScript, no DOM. Rules are data:

```ts
type AnimalId = 'zebra' | 'bee' | 'octopus' | 'giraffe' | 'frog' | 'tiger' | 'ladybird' | 'clownfish'
              | 'owl' | 'parrot' | 'duck' | 'swan' | 'butterfly' | 'dragonfly' | 'whale' | 'elephant';
type Feature = 'wings' | 'feathers' | 'stripes' | 'spots' | 'water' | 'fins' | 'legs4' | 'neck';
type Habitat = 'savanna' | 'garden' | 'sea' | 'pond' | 'forest';
type Animal = { id: AnimalId; has: readonly Feature[]; habitat: Habitat };
type Level = { id: number; cards: readonly AnimalId[]; questions: readonly Feature[] };   // questions in panel order
type Question = { kind: 'feature'; feature: Feature } | { kind: 'name'; animal: AnimalId };
type Cards = number;                                    // a bit mask over the level's cards, in card order
type Answer = 'yes' | 'no';
type TieBreak = (cards: Cards, q: Question) => Answer;  // Fox's pick on a full tie
type Asked = { q: Question; answer: Answer };           // the game is a list of these
type Costly =
  | { kind: 'nothing'; answer: Answer }                 // every card left gave the same answer
  | { kind: 'bigger'; kept: number; went: number; hint: number; advice: 'half' | 'fewer' | 'easier' }
  | { kind: 'half'; kept: number };                     // an exact half, but the kept pile won't split evenly
type Step = { q: Question; before: Cards; yes: Cards; no: Cards; answer: Answer;
              kept: Cards; dropped: Cards; costly: Costly | null };
```

It needs, at least:

- **a question's split** of any set of cards;
- **Fox's answer** to a question at a set of cards, with the full-tie pick passed in;
- **the fewest** from any set of cards, memoised over the masks (65,536 of them on level 3; a typed array will do);
- **asking:** Fox's answer to the next question, appended to the list;
- **replaying a list of asked questions:** the cards left, every step as above, whether the game is done, and the result;
- **whether a question is costly, and why**, with what the caption needs;
- **the hint's question** for any set, and which first-ask sentence applies (same size or as evenly as you can);
- **the stars**, the pile sizes for the 3-star note, and the question the result card names;
- **the map's data:**
  - the tree by the most even split, its breadth-first steps, and each step's candidates with their splits, most even first;
  - the child's chain, with kept and dropped piles;
- **the rules of thumb** (for tests, and for your own checks);
- **progress** (stars per level, the furthest level), with saving.

Test the logic with Vitest. Unless a test says otherwise, fix Fox's full ties to "no" (the mock's choice). At minimum, test:

- **the level data:** the cards, questions and panel order above, and the table of what each animal has;
- **the first questions:** every split and fewest in the table above;
- **Fox's answers and the mock's tabs**, on level 2:
  - tab 3: "Stripes?" splits 4|4, a full tie (both piles need 2), so No, keeping octopus, giraffe, frog and ladybird;
  - tab 4: "Is it the zebra?" gets No and keeps 7; it is costly (bigger: kept 7, went 1, hint 4, advice half);
  - tab 5: "Stripes?", "Lives in water?" and "Wings?" all get No: the giraffe in 3 questions, 3 stars, with the note's sizes 8 → 4 → 2 → 1;
  - tab 6:
    - "Wings?" 2|6 gets No and keeps 6 (costly);
    - "Four legs?" 4|2 gets Yes;
    - "Spots?" 2|2 is a full tie and gets No;
    - "Is it the zebra?" 1|1 gets No.

    That is the tiger in 4 questions, 2 stars, and the note names "Wings?", which ruled out 2;
- **more games:**
  - level 2: "Long neck?" (No, keeps 7) and "Is it the zebra?" (No, keeps 6), both costly; then "Stripes?" 3|3 (No), "Four legs?" 1|2 (No) and "Wings?" (No). That is the octopus in 5 questions, 1 star, and the note names "Long neck?";
  - level 2: "Is it the zebra?", then "Long neck?" keeps 6 (bigger: kept 6, went 1, hint 4, advice fewer);
  - level 2: "Is it the octopus?" and "Is it the ladybird?" (both costly). Then "Lives in water?" splits frog and clownfish against zebra, bee, giraffe and tiger, keeps those 4 and is costly with advice easier. The hint's "Stripes?" would also leave 4 (zebra, bee, tiger and clownfish), and those 4 split evenly by "Four legs?";
  - level 2: "Stripes?" twice: the second rules out nothing (answer no);
  - level 1: "Is it the zebra?" gets No, keeps 3 and is costly (advice half, hint 2). "Stripes?" then "Four legs?" finds the octopus in 2 questions, 3 stars;
  - level 3: "Wings?", "Lives in water?", "Stripes?" and "Spots?", all No, find the elephant in 4 questions, 3 stars, with the sizes 16 → 8 → 4 → 2 → 1. "Lives in water?" first keeps 10 and is costly (advice half, hint 8). "Feathers?" first keeps 12;
- **the size tie:** on level 3, at zebra, bee, giraffe, tiger, ladybird, clownfish, owl and parrot, "Wings?" splits bee, ladybird, owl and parrot (which need 2) against zebra, giraffe, tiger and clownfish (which need 3). Fox keeps the no pile, whatever the full-tie pick, and the question is costly (the fewest there is 3);
- **the exact half that costs:** on level 3, ask "Stripes?" (keeps 12), "Long neck?" (keeps 10) and "Is it the ladybird?" (keeps 9), all costly, then "Is it the owl?" (keeps 8, not costly). Now "Lives in water?" splits octopus, frog, duck and whale against parrot, butterfly, dragonfly and elephant, 4|4. Both piles need 3, as do the 8, so it is costly (half, kept 4). The hint there is "Wings?": parrot, duck, butterfly and dragonfly against octopus, frog, whale and elephant;
- **Fox's rule is the worst case:** at all 11, 247 and 65,519 sets of two or more cards, the fewest under her rule equals full minimax. Don't compare her choices with minimax question by question: level 3 has the four exceptions described under "Levels";
- **the fewest by size:**
  - on level 2, 65 of the 70 four-card sets need 2 and 5 need 3;
  - on level 3, 1,659 four-card sets need 2 and 161 need 3; 6,390 eight-card sets need 3 and 6,480 need 4;
- **the map's tree:** every level's breadth-first list exactly as in the table above, with every animal at the depth of the fewest;
- **hints:**
  - at the start: "Stripes?" on levels 1 and 2, "Wings?" on level 3;
  - on level 2:
    - after "Stripes? No": "Lives in water?" (2|2);
    - after "Stripes? Yes": "Four legs?";
    - after "Stripes? Yes, Four legs? Yes": the name hint for the zebra and the tiger;
    - after "Four legs? No": "Wings?" (2|2);
    - after "Is it the zebra? No": "Stripes?" (3|4, keeping 4 that split evenly), with the "as evenly as you can" first ask;
  - on level 3: after "Wings? Yes", "Feathers?"; after "Wings? No", "Lives in water?";
  - from every set of two or more cards, following the hint finishes in the fewest, whatever Fox does on full ties;
- **the rules of thumb:** every cell of the table above;
- **every way to finish:** count the games that use only questions that split the cards, with Fox's full ties counted both ways.
  - Level 1 has 344: 32 earn 3 stars, 312 earn 2 and none earn 1.
  - Level 2 has 1,691,752: 118, 2,770 and 1,688,864.
  - Level 3 has 2,793,055,832,701,140, of which 46 earn 3 stars and 3,224 earn 2.

  Count per set of cards, memoised, with `BigInt`;
- **the exact half that costs** appears only on level 3: 718 pairs of a set and a question, all in piles of 8, 10 or 12 cards, and never with fewer than three costly questions before it;
- **results:** the stars at the boundaries (the fewest, one more, two more) and the named question;
- **the map's chain** for the tab-6 game:
  - "Wings?" keeps 6 and drops the bee and the ladybird;
  - "Four legs?" keeps 4 and drops the octopus and the clownfish;
  - "Spots?" keeps 2 and drops the giraffe and the frog;
  - "Is it the zebra?" keeps the tiger and drops the zebra;
  - the "best questions" line comes under Q3;
- **progress** survives a save and load, keeps the best stars, and 2 stars unlock the next level.

### Other repo rules

The credit line goes in `index.html` inside `#app`, as plain text with no links (see repo-structure). Write the `<title>` as `Magic Hat · 魔术帽` and the description as English then Chinese, so the hub picks them up. Settings are saved under `twenty-questions.<name>`, except the shared language. Games never import from each other.

## Out of scope

- Accounts, saving progress to a server, leaderboards, or a level-select screen.
- **Fox's turn**, where the child hides a card and Fox asks: the same tree from the other side. A good later addition.
- **An honest Fox** who commits to a random card at the start, which brings back the luck this design removes; or a Fox who sometimes fibs.
- **"Is it one of these?"**, picking several cards at once. It makes every even split free and skips the lesson that the pictures limit which splits exist.
- Animals that are likelier than others (real information gain with unequal odds), questions the child makes up, questions about two things at once, and levels generated at random. Random levels are a good later idea, using the level properties above as the filter.
- Auto-play, a "show me the answer" button, two players, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it:

- every level in the fewest questions, checking the reveal, the confetti, the card and the stars; play each twice to see Fox's full ties go both ways;
- every level naming the animals one by one, and going down the list, checking the 2-star and 1-star cards and the named question;
- a costly question on every level, both taken back and kept; a question that rules out nothing; and, on level 3, the exact half that costs ("Stripes?", "Long neck?", "Is it the ladybird?", "Is it the owl?", then "Lives in water?");
- Undo several times in a row, and from the result card;
- both hint stages, including the name hint (the zebra and the tiger) and the "as evenly as you can" wording, following the hints to 3 stars;
- the map after a 3-star game and after a longer one, in both views, stepping and playing, at level 3's size;
- a level unlocking at 2 stars, progress surviving a reload, the opening cards, the language toggle both ways, mute and full screen.

Do this at tablet, phone-landscape and phone-portrait sizes, once with the keyboard only, and once with reduced motion on. Check level 3 on a phone in particular: sixteen cards, eight chips, and the sixteen-animal map.

Take screenshots of every state the mock covers and compare them with what the mock intends. Expect to find art and spacing to fix; the art and the feel matter as much as the logic here.

Then finish the repo side:

- write `games/twenty-questions/README.md` in the same shape as the other games' (how to play, how it is put together);
- add the game to the root README's table and to the list of folders in its `npm run dev` line;
- bring `docs/repo-structure.md` up to date: its status line (that Fox, the solver and the tree live in this game's `logic/`, using no search from `shared/`) and the tree;
- update Magic Hat's status in `docs/algorithms.md` (its row and its section, in both languages) and #15's in `docs/next-game-options.md` (its row and section E);
- run `npm run release`, so `play/twenty-questions/index.html` exists and the hub lists the game.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, and anything you could not verify or chose to leave out.
