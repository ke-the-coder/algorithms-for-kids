# algorithms-for-kids

Small browser games that teach children (about 6 to 10) computer-science ideas by letting them work the idea out for themselves. Each game runs offline as one HTML file, on tablets, in English and 简体中文.

| | |
|---|---|
| [![River Crossing: the farmer, wolf, sheep and cabbage by the river](docs/screenshots/river-crossing.png)](games/river-crossing/README.md) | [![Shy Dragons: a cliff of caves where no two dragons may see each other](docs/screenshots/n-queens.png)](games/n-queens/README.md) |
| [![Elephant Shop: filling 8 dots with as few coins as possible](docs/screenshots/coin-change.png)](games/coin-change/README.md) | [![Lantern Bridge: friends crossing a rope bridge at night with one lantern](docs/screenshots/bridge-and-torch.png)](games/bridge-and-torch/README.md) |

## Games

| Game | Idea | Play |
|---|---|---|
| [River Crossing · 农夫过河](games/river-crossing/README.md) | state-space search (breadth-first search) | [play/river-crossing/index.html](play/river-crossing/index.html) |
| [Golden Acorn · 金橡子](games/take-away/README.md) | game trees and minimax: "what will I leave them?" | [play/take-away/index.html](play/take-away/index.html) |
| [Turtle Tower · 乌龟搬家](games/tower-of-hanoi/README.md) | recursion: to move a big tower, first move the smaller tower on top | [play/tower-of-hanoi/index.html](play/tower-of-hanoi/index.html) |
| [Shy Dragons · 害羞的小龙](games/n-queens/README.md) | backtracking: cross out what a choice rules out, and when you're stuck, go back to your last choice | [play/n-queens/index.html](play/n-queens/index.html) |
| [Treasure Cave · 寻宝山洞](games/wumpus-world/README.md) | logic: a room is sure to be safe only when it is safe in every cave that still fits the clues | [play/wumpus-world/index.html](play/wumpus-world/index.html) |
| [Little Train Yard · 火车排排队](games/train-yard/README.md) | stacks: a dead-end siding is last in, first out, so some trains can't be made at all | [play/train-yard/index.html](play/train-yard/index.html) |
| [Elephant Shop · 大象小卖部](games/coin-change/README.md) | greedy versus dynamic programming: the biggest coin first isn't always fewest, so remember the best way to pay each smaller amount | [play/coin-change/index.html](play/coin-change/index.html) |
| [Lantern Bridge · 夜过独木桥](games/bridge-and-torch/README.md) | uniform-cost search: when steps cost different amounts, the obvious plan isn’t the cheapest, so always grow the cheapest plan so far | [play/bridge-and-torch/index.html](play/bridge-and-torch/index.html) |
| [Little Crane · 小吊车](games/blocks-world/README.md) | planning, and goals that get in each other's way: more ✓ isn't always closer, so sometimes you take a finished part apart | [play/blocks-world/index.html](play/blocks-world/index.html) |
| [Icy Pond · 滑滑冰湖](games/grid-world/README.md) | Markov decision processes and value iteration: when moves are chancy, the safe way can beat the short way, and a plan says what to do from every square | [play/grid-world/index.html](play/grid-world/index.html) |
| [Say Cheese! · 拍全家福](games/sliding-puzzle/README.md) | heuristic search and A\*: a good guess of how far is left says where to look first, but sometimes a friend has to step away to get closer | [play/sliding-puzzle/index.html](play/sliding-puzzle/index.html) |
| [Island Hop · 小岛串门](games/minimum-spanning-tree/README.md) | minimum spanning trees (Kruskal and Prim, union-find): a bridge is worth buying only if there's no cheaper way round | [play/minimum-spanning-tree/index.html](play/minimum-spanning-tree/index.html) |
| [Light the Lamp · 点亮台灯](games/logic-gates/README.md) | logic gates and Boolean logic: a few simple pieces can make a lamp do anything you describe, but a circuit is only right if it's right every way | [play/logic-gates/index.html](play/logic-gates/index.html) |

The classic puzzle and the algorithm behind every game, including the ones still being designed, are explained in [docs/algorithms.md](docs/algorithms.md).

To play without installing anything, open [play/index.html](play/index.html) and pick a game (double-click works). To put the games on a website, upload the `play/` folder itself (for example drag it into Cloudflare Pages): `index.html` is the home page and `404.html` the not-found page.

## Run it

You need Node 20 or newer.

```
npm install
npm run dev -- games/river-crossing   # play one game at http://localhost:5173 (or games/take-away, games/tower-of-hanoi, games/n-queens, games/wumpus-world, games/train-yard, games/coin-change, games/bridge-and-torch, games/blocks-world, games/grid-world, games/sliding-puzzle, games/minimum-spanning-tree, games/logic-gates)
npm test                              # every game's tests
npm run build                         # type-check, build every game to games/<slug>/dist/
npm run release                       # same, but into play/<slug>/index.html, plus play/index.html and play/404.html (committed)
```

## Layout

```
games/<slug>/   one folder per game: index.html, src/ (logic/ has the rules), tests/, docs/
shared/         code that two or more games use
scripts/        build.mjs builds every game
play/           committed builds and the hub page, ready to double-click or upload
docs/           repo-wide docs: repo-structure.md, next-game-options.md, algorithms.md
```

[docs/repo-structure.md](docs/repo-structure.md) has the rules and how to add a game.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)

Released under the [MIT License](LICENSE): use, change and share the games freely, as long as you keep the copyright notice.
