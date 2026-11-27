# algorithms-for-kids

Small browser games that teach children (about 6 to 10) computer-science ideas by letting them work the idea out for themselves. Each game runs offline as one HTML file, on tablets, in English and 简体中文.

## Games

| Game | Idea | Play |
|---|---|---|
| [River Crossing · 农夫过河](games/river-crossing/README.md) | state-space search (breadth-first search) | [play/river-crossing/index.html](play/river-crossing/index.html) |

To play without installing anything, open a game's file in `play/` (double-click works).

## Run it

You need Node 20 or newer.

```
npm install
npm run dev -- games/river-crossing   # play one game at http://localhost:5173
npm test                              # every game's tests
npm run build                         # type-check, build every game to games/<slug>/dist/
npm run release                       # same, but into play/<slug>/index.html (committed)
```

## Layout

```
games/<slug>/   one folder per game: index.html, src/ (logic/ has the rules), tests/, docs/
shared/         code that two or more games use
scripts/        build.mjs builds every game
play/           committed builds, ready to double-click
docs/           repo-wide docs: repo-structure.md, next-game-options.md
```

[docs/repo-structure.md](docs/repo-structure.md) has the rules and how to add a game.

## Credit

© 2026 Ke Yang 杨珂 · [主页 Home](https://ke-the-coder.github.io/yangke.me/) · [LinkedIn](https://www.linkedin.com/in/yangke)
