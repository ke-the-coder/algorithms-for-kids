# Golden Acorn · 金橡子

A small browser game for children aged about 6 to 10: a take-away game against a friendly robot. A row of acorns lies on a log, with one golden acorn at the far end. The child (a squirrel) and Beep the robot (哔哔) take turns taking 1 or 2 acorns from the front. Whoever takes the golden acorn wins.

The point is what it teaches, which is the core of minimax: **the other player moves too, so the question to ask is "what will I leave them?"** Some piles are "magic" to leave behind (with 1 or 2 per turn, the multiples of 3), and a child who finds that out can beat a robot that sees to the end, every time. Later levels change the rules so the pattern has to be found again, and some piles can only be won by choosing to go second.

Beep thinks out loud. How far it looks ahead is its difficulty (a minimax cut-off), shown as lights on its antenna; on its turn a thought bubble shows each move it could make and how it scores it, with "?" for what lies past its horizon. A wrong move is never "game over": the first time Beep can see what it means, it says so, and one tap takes the move back.

## The puzzle and the algorithm · 谜题和算法

**Puzzle:** the take-away game, also called the subtraction game or Bachet's game (after Claude-Gaspard Bachet, 1612): the one-pile form of Nim. Players take turns removing 1 or 2 from a pile, and whoever takes the last one wins. Later levels change the allowed takes, and one plays the *misère* form, where taking the last one loses.

**谜题：** 取石子游戏，也叫减法游戏或巴歇游戏（得名于 1612 年的克洛德-加斯帕尔·巴歇），是尼姆游戏只有一堆时的形式。两人轮流从一堆里拿走 1 个或 2 个，拿到最后一个的人赢。后面的关卡会改变能拿的数量，还有一关是"反常"玩法：拿到最后一个的人输。

**Algorithm: game trees and minimax, with alpha-beta pruning.** A game tree lists every move and every reply to the end. Minimax scores it from the end backwards: a position is winning if *some* move leaves the opponent a losing position, and losing if *every* move leaves them a winning one. Alpha-beta pruning skips branches that cannot change the answer, and a depth cut-off makes a weaker player that only sees a few moves ahead. Worked backwards, the losing positions form a pattern (with takes of 1 or 2, the multiples of 3), so leaving your opponent one of those always wins.

**算法：博弈树和极小化极大算法，加上 α-β 剪枝。** 博弈树列出每一种走法和每一种应对，直到结束。极小化极大算法从结尾往回打分：如果"有某一步"能留给对手必输的局面，这个局面就是必胜的；如果"每一步"都只会留给对手必胜的局面，它就是必输的。α-β 剪枝跳过不可能改变结果的分支；把搜索截断在固定深度，就得到一个只能往前看几步的较弱对手。从后往前算，必输的局面会排成一个规律（每次拿 1 或 2 个时，是 3 的倍数），把这样的数量留给对手就一定能赢。

All the games' puzzles and algorithms: [docs/algorithms.md](../../docs/algorithms.md). · 所有游戏的谜题和算法，见 [docs/algorithms.md](../../docs/algorithms.md)。

## Run it

From the repo root (see the [root README](../../README.md)), with Node 20 or newer:

```
npm install
npm run dev -- games/take-away   # play at http://localhost:5173
npm test                         # the logic tests (every game's)
npm run release                  # type-check, then build to play/take-away/index.html
```

The build is a single file, `play/take-away/index.html`, with the script, styles and drawings inside it. Put it on any static host, or copy it to a shared drive and double-click it. It makes no network requests: no fonts, CDNs, analytics or links out.

## How to play

- **Pick, then Take.** Tap the front acorn to pick 1, or the second one to pick 2 (the ones before it come along). Tap a picked acorn again to put it back. An acorn that is too far back gives a little shake. Then tap the round yellow **Take** button.
- **The counter** above the row says how many acorns there are; while acorns are picked it turns yellow and says how many will be left for Beep. The numbers carved in the log count down to 1 at the golden acorn, so the front acorn's number is how many are left.
- **Who goes first.** From level 2 a card asks who goes first. The two buttons look exactly alike on purpose: working out which is better is the puzzle.
- **Beep's turn.** Beep's bubble shows each move it could make, what that leaves, and a face for how it looks to Beep: happy (it wins), worried (it loses) or "?" (too far ahead to see).
- **Uh-oh.** After a wrong move, the first time Beep can see a way to win it says so. **Take my move back** goes back to just before it; **Play on** lets Beep take its move. A wrong who-goes-first choice gets no card: Beep just plays on, and after the game, Go back to where it turned reopens the choice.
- **Hint** first asks "After your turn, how many will Beep have?", and asked again shows the move. From a position that is already lost, it says so and offers to go back to where it turned.
- **Undo** takes back your last move and Beep's reply; **Restart** starts this pile again from the who-goes-first choice; **Levels** shows the six levels.
- **Stars.** Each level has three pile sizes; each win with a new one earns a star. Winning once opens the next level. Progress is kept in the browser.
- After a game, **See the map** shows every pile as a stepping stone, which ones are magic, and how the game went. Its second tab, for grown-ups, draws Beep's real search tree.

Everything works with the keyboard as well: Tab moves through the top bar, the acorns that can be picked and Take; the number keys pick that many acorns; Enter or Space presses; Escape closes a hint, a card or the map.

## The levels

| Level | Piles | Take | Last one | Beep looks | Magic piles |
|---|---|---|---|---|---|
| 1 | 7, 5, 8 | 1 or 2 | golden acorn wins | 1 move ahead | 0, 3, 6 |
| 2 | 8, 9, 10 | 1 or 2 | golden acorn wins | 2 moves ahead | 0, 3, 6, 9 |
| 3 | 10, 12, 11 | 1 or 2 | golden acorn wins | to the end | 0, 3, 6, 9, 12 |
| 4 | 12, 10, 13 | 1, 2 or 3 | golden acorn wins | to the end | 0, 4, 8, 12 |
| 5 | 10, 9, 11 | 1 or 2 | prickly chestnut loses | to the end | 1, 4, 7, 10 |
| 6 | 13, 11, 14 | 1, 3 or 4 | golden acorn wins | to the end | 0, 2, 7, 9, 14 |

On level 1 the child always goes first; from level 2 the child chooses.

## How it is put together

```
src/
  logic/      the rules, with no drawing and no DOM
    rules.ts    legal takes, applying a take, who won, magic piles (worked backwards), the winning take
    levels.ts   the six levels, as data
    search.ts   Beep: minimax with alpha-beta, cut off at its look-ahead, with an optional recorder
    record.ts   one game as a list of decisions: wrong decisions, where it turned, undo
    map.ts      what the map and the tree view show
    progress.ts stars, unlocked levels, which pile comes next, saving
  art/        hand-drawn inline SVG: the squirrel, Beep, acorns, basket, log, backdrops, icons
  ui/         the scene, the buttons and cards, Beep's bubble, the map and tree, the levels screen, sound, layout
  i18n.ts     every string, in English and 简体中文
tests/        Vitest tests for the logic
docs/         reference only: the build brief, and ui-mock.html, the approved mock this was built from
```

It also uses `shared/` at the repo root: the language setting and line wrapping, the sound engine, the shared look (palette, buttons, cards), DOM and motion helpers, and full screen.

Three things worth knowing before changing anything:

- **The rules are data.** A `Level` says which pile sizes, which counts may be taken, whether the last one wins or loses, how far Beep looks and who goes first. Magic piles, Beep's play, the hints, the wrong-move card, the map and the tree all follow from that.
- **Beep plays with the same search the tree view draws.** `alphaBeta` in `logic/search.ts` plays Beep's moves; the grown-ups' view runs it again with a recorder attached and draws what it visited, scored and pruned. Smaller takes are tried first and the window starts at −1 to +1. Ties are broken at random, so a short-sighted Beep varies its play.
- **There are two scene designs.** `land` (1024×768) is used for tablets, laptops and phones held sideways (cropped from the top, with a compact top bar); `port` (390×844) is for phones held upright, with the acorns in rows of five. `ui/layouts.ts` holds the coordinates for both and picks whichever draws the characters larger in the window.

Sound is synthesised in the browser with the engine in `shared/audio.ts`; this game's cue scores are at the top of `ui/audio.ts`. With "reduce motion" switched on in the operating system, acorns still move to the basket, but quickly and in a straight line; the idle animation and confetti fall are left out, and Beep's bubble shows its rows all at once.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

The game itself shows only the name, as a small line at the bottom of the picture. The links stay out of it on purpose: children play this, and the brief rules out links that lead away from the game.
