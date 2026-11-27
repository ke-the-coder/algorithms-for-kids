<!-- Run in Claude Code from this folder (the one that contains ui-mock/). Recommended: Fable 5.2 at high effort (Opus 5.5 at high as the cheaper option). -->

# Build the river-crossing game for kids (农夫过河) from the approved UI mock

> **Note, 2026-11-27:** the `ui-mock/` folder this brief describes has since been replaced by one file, `ui-mock.html`, next to this brief. Open it in a browser: it shows the same nine screens (with an English / 中文 switch and the Win screen's crossings setting) and the fifteen drawings, with the same names. The brief below is kept as it was when the game was built.

## What we're making and why

Build a small browser game around the classic river-crossing puzzle: a farmer has to get a wolf, a sheep and a cabbage across a river (农夫要把狼、羊、白菜带过河).

The players are children aged about 6 to 10, playing mostly on a tablet, sometimes with a parent or teacher beside them. The point is not the puzzle itself but what it teaches: thinking ahead, noticing that a situation is a *state* you can reason about, and discovering that sometimes you have to go backwards (bring something back) to go forwards. A child should come away having worked that out themselves, not having been told.

That goal should drive your judgment calls. When a choice comes up that this prompt and the mock don't cover, pick whatever helps a seven-year-old learn by experimenting without feeling punished.

## Where things stand

The UI has been mocked up and approved. Nothing of the game itself exists yet: no project scaffold, no logic, no tests. Your job is the whole build.

The mock lives in `ui-mock/`. Treat that folder as reference material and leave it as it is; copy what you need into the game's own source and change it there.

**`ui-mock/art/`** holds the drawings, one SVG each:

- `bg-land.svg` (1024×768 landscape scene) and `bg-port.svg` (390×844 portrait scene)
- `boat.svg` (the front of the hull only; whoever is aboard is drawn behind it so they look seated)
- `farmer.svg`, `farmer-cheer.svg`
- `wolf.svg`, `wolf-cheeky.svg` (napkin, knife and fork, eyeing the sheep), `wolf-happy.svg`
- `sheep.svg`, `sheep-worried.svg`, `sheep-hungry.svg` (eyeing the cabbage), `sheep-happy.svg`
- `cabbage.svg`, `cabbage-worried.svg`, `cabbage-happy.svg`

Characters are drawn in a 200×200 box with their feet near the bottom edge. The files are flat and static because the mock showed them as images. Bring them into the game as inline SVG and regroup the parts as you need (eyes, tail, arms) so they can be animated and so one character can change expression without swapping the whole drawing.

**`ui-mock/screens/`** holds the source of the nine mock screens. They were written for a design-canvas tool (`<x-dc>` markup, with `{{holes}}` filled in by the small script at the bottom of each file), so they will not run in a browser. Everything in them is inline and readable though: pixel positions, sizes, colours, button styles, and every on-screen string in English and 简体中文.

| File | Screen |
|---|---|
| `Main.dc.html` | Start, tablet (1024×768) |
| `Boarding.dc.html` | Sheep in the boat, Go button highlighted |
| `UhOh.dc.html` | Wrong move: wolf and sheep left alone |
| `Hint1.dc.html` | Hint, first ask: a question |
| `Hint2.dc.html` | Hint, second ask: the next move highlighted |
| `Win.dc.html` | Win (has a `crossings` setting; 7 gives the best-result version) |
| `Map.dc.html` | The puzzle map |
| `PhoneLandscape.dc.html` | Phone landscape (844×390): wrong move, sheep and cabbage, in 中文 |
| `PhonePortrait.dc.html` | Phone portrait (390×844), in 中文 |

The rendered mock is at https://claude.ai/artifact/3xuc1q6AYYoC5xp9xSHuoE. It is private to its owner, so you may not be able to open it. If you can't, the files above are enough.

**One caveat that matters.** The mock was written without ever being looked at in a browser: positions were worked out on paper and the art was drawn blind. So the mock is the source of truth for *decisions* (what is on each screen, roughly where it goes, what it says, which colours) and not for pixel-level correctness. When your own screenshots show something that looks wrong, such as an overlap, a misshapen ear, a cramped card or weak contrast, fix it. Don't reproduce it faithfully.

## The puzzle rules

- Everyone starts on the left bank. The goal is to get all four to the right bank.
- The boat only moves with the farmer in it, and carries the farmer plus at most one passenger.
- If the wolf and the sheep are on a bank without the farmer, the wolf eats the sheep.
- If the sheep and the cabbage are on a bank without the farmer, the sheep eats the cabbage.
- The shortest solution is 7 crossings.

## Decisions already made

These are settled; build to them rather than revisiting them.

### Technology

- **2D, not 3D.** The puzzle is really just "which bank is each thing on", so a third dimension adds camera, asset and performance work without teaching anything. Get charm from 2D instead: layered scenery, moving water, characters with squash-and-stretch and a bit of personality.
- **Web, static, no backend.** Vite + TypeScript, vanilla (no UI framework; it is one screen). The output is a static build that can be dropped on any static host or opened from a school's shared drive.
- **SVG for rendering**, animated with CSS and the Web Animations API. No game engine.
- **All art is hand-drawn SVG**, starting from `ui-mock/art/`. No downloaded assets, no image generation, no emoji as artwork. Keep the style consistent, friendly and flat. The wolf should look cheeky, not frightening.
- **No network requests at runtime.** No external fonts, CDNs, analytics, ads or outbound links. This is for children and should work offline once loaded. The mock uses a system rounded-font stack for this reason; keep it.

### How it plays, as settled in the mock

- **The farmer stays in the boat.** He is the rower, so only the wolf, sheep and cabbage are tappable. A crossing is: optionally tap one passenger aboard, then Go. This keeps taps few and shows "the boat needs the farmer" instead of making it a rule to trip over. The logic module still treats the farmer as one of the four items and still rejects a boat without him; the UI simply never offers that move.
- **Passengers hop out on arrival.** Bringing something back is then always a deliberate tap, which is the lesson. Tapping a passenger on the boat's bank puts it aboard; tapping it again takes it out. If a child taps a second passenger while one is aboard, do the friendliest thing (swapping them is fine) rather than showing an error.
- **Go** is a round yellow button beside the boat, on the side the boat is about to travel toward, with an arrow pointing that way. It changes sides with the boat. Tapping the boat does the same thing.
- **Everyone has a fixed spot on each bank**, marked by a soft patch in the background, so the state can be read at a glance and an empty spot means "on the other side or in the boat".
- **Start.** A caption teaches the one control ("Tap someone to put them in the boat. Get everyone across!"), faint silhouettes on the far bank show where everyone needs to end up, and a flag marks the goal. The caption and silhouettes go away after the first crossing; the flag stays.
- **Top bar.** Undo, Restart and Hint on the left, the crossings counter in the middle, the 中文/EN toggle and the sound button on the right. On phones the buttons are icon-only, and in portrait Undo, Restart and Hint move to the bottom edge.
- **The counter is the length of the path so far**, so Undo takes one off, and a crossing that gets rewound after a wrong move doesn't count.

### The wrong move

This is the most important moment in the game, because it is where the learning happens.

1. Let the boat go.
2. On the bank left behind, show what happens in a short, gentle, slightly funny animation: the wolf produces his napkin, knife and fork and eyes the sheep while the sheep sweats; or the sheep eyes a worried cabbage. Nothing is ever shown being eaten. A dashed ring and a "!" badge mark the pair, so the warning doesn't rely on colour.
3. Show a card that says why in one sentence that names the cause ("Without the farmer, the wolf can't be left with the sheep."), with the pair pictured next to a crossed-out farmer labelled "away".
4. The card's one button is "Go back a step". It puts everything back exactly as it was just before the boat left, so the child can try something else.

Never a "game over" screen, and never a full restart forced on them.

### Hints

Hints are progressive and come from the solver, so they are correct from whatever state the child has reached.

- **First ask:** a bubble from the Hint button with a question that points at the problem ("Who can't be left alone together?"), pictures of the three passengers, and a "Show me" button.
- **Second ask (or "Show me"):** highlight the actual next move. Ring the piece to tap, bounce an arrow above it, draw a dotted path to its seat in the boat, and add a short caption ("Try taking the sheep back."). Once it is aboard, the highlight moves to Go. If the next move is to cross with an empty boat, highlight Go straight away and say so.

The mock has copy for one hint situation only. Write the rest in the same voice, in both languages.

### Winning

Celebrate properly: happy faces all round, the farmer cheering with his arms up, confetti. The card shows stars, "You did it!", the number of crossings, and then either "That's the fewest possible!" (7) or "Can you do it in 7?" (more), with "Play again" and "See the map". Stars: three for 7 crossings, two for 9 or 11, one for anything more.

### The puzzle map

Behind "See the map" after a win. It is aimed at older children and the adult next to them. This is the algorithm lesson made visible: the puzzle is a small maze, and solving it is finding a route through it.

- Each state is a small picture: left bank, river, right bank, with every character in a **fixed seat** (farmer top-left, wolf top-right, cabbage bottom-left, sheep bottom-right) so a missing one is easy to spot and both unsafe pairs sit next to each other.
- The ten safe states are laid out left to right from Start to Home. The middle forms a loop, because there are two equally short routes.
- Unsafe states are drawn as **dead ends next to the move that causes them**, grey with a dashed border, a "!" badge, and the offending pair circled. The same unsafe picture can therefore appear more than once. Moves back from Home are left out.
- The child's path is a solid orange line with **numbered steps**; a leg walked twice is drawn twice. The shortest path runs alongside it as a dashed dark line. Of the two shortest routes, show the one that shares more with the child's path.
- The node positions can be hand-tuned for this level, as in the mock. The nodes, edges, safe/unsafe marking and both paths must come from the logic module and the solver, not be typed in.

The mock only covers the map at tablet size. On a phone, let it scroll or scale, whichever reads better.

### Layouts

- **Tablet and laptop (the main target):** the scene is designed on a 1024×768 space and scales to fit.
- **Phone landscape:** the same scene, cropped from the top, with the compact top bar and smaller cards.
- **Phone portrait:** the layout turns. The river runs across the middle, the start bank is at the bottom, the far bank at the top, and the boat moves up and down. This keeps the characters big enough to tap; shrinking the wide scene to fit would not.

On windows wider or taller than the scene, extend the sky, grass and water rather than showing bars, if that comes cheaply.

### Look

The palette and component styles are in the screen files. The main ones: ink `#22324A`, sky `#C9ECF8`, grass `#8FD46A`, water `#58B7E8`, primary yellow `#FFC83D`, warning orange `#D9480F`. Buttons are chunky white shapes with a solid offset shadow and no outline, so the interface reads as separate from the outline-free world behind it.

### Words and language

Keep on-screen text minimal and lead with pictures, since some players are only just reading. Everything written must be available in both 简体中文 and English, with the toggle on screen and the choice remembered. Default to the browser's language on first run. Keep all strings in one module; the mock's strings are your starting copy. For Chinese, keep phrases whole when a line wraps (for example by marking preferred break points in the string).

## Motion and sound

The mock is static, so none of this is in it. It is what will make the game feel alive.

- **Idle:** blinking, a slight breathing squash, the wolf's tail wagging, the boat bobbing, the water moving.
- **Responses:** a hop when a passenger gets in or out, a wake behind the moving boat, and a small friendly shake when a tap can't do anything (for example a passenger on the bank the boat isn't at).
- **Wrong move:** the wolf licking his lips, the sheep shivering with a sweat drop.
- **Win:** everyone bouncing, confetti falling.

Respect `prefers-reduced-motion`: keep the state changes, drop the decoration.

Sound is a few soft effects (splash, a happy sound on a win, a gentle "uh-oh"), synthesised with Web Audio rather than loaded from files, with the mute button from the mock. Skip sound if it turns out not to be cheap.

## Controls and accessibility

Tapping must be enough for everything. Dragging a passenger to the boat should also work if it comes cheaply. Touch targets need to be big enough for small, imprecise fingers; the mock's sizes are a floor, not a ceiling. The game must also be fully playable with a keyboard, with a visible focus ring. Don't rely on colour alone to show that something is unsafe.

## How it should be built

Keep the game logic completely separate from the drawing: a pure module that holds the state, lists legal moves, applies a move, says whether a state is unsafe and why, and says whether it is won. It should know nothing about the DOM.

Describe the rules as data (boat capacity, who can't be left with whom) rather than hard-coding wolf, sheep and cabbage into the logic. A later level, such as a re-skin or a harder variant, should then be a new config rather than new code. Only build this one level now.

Include a breadth-first-search solver over that module. It powers the hints and the puzzle map, and it is also how you prove the logic is right.

Test the logic with Vitest. At minimum: the solver finds a 7-crossing solution from the start; every safe state reachable from the start can still be solved; both unsafe pairings are detected on either bank; illegal moves (boat without farmer, two passengers, passenger from the wrong bank) are rejected.

## Out of scope

Accounts, saving progress to a server, leaderboards, multiple levels, a level editor, 3D, and anything that needs a network connection.

## Before you say it's done

Run the tests and the production build. Then open the game in a browser and actually play it: one full win in 7, one longer win, each of the two wrong moves, undo, both hint stages, the language toggle in both directions, the mute button, and the puzzle map. Do this at tablet, phone-landscape and phone-portrait sizes, and once with the keyboard only.

Take screenshots of every state the mock covers and look at them next to the mock's intent. Because the mock was never rendered, expect to find things to fix in the art and spacing; the art and the feel matter as much as the logic here.

Finish with a short report: how to run it, what you verified by playing, where you departed from the mock and why, and anything you could not verify or chose to leave out.
