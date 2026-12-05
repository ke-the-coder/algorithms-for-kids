# The puzzles and algorithms behind each game · 每个游戏背后的谜题和算法

Every game in this repo is a classic puzzle or a textbook example from computer science, retold for children. This page names them, so a parent, teacher or contributor can look them up, and explains each in a few sentences.

这个仓库里的每个游戏，都是计算机科学里的一个经典谜题或教科书例子，改编成了给孩子玩的故事。这一页写出它们的名字，方便家长、老师和参与开发的人去查找，并用几句话讲清楚每一个。

## At a glance · 一览

| Game<br>游戏 | Folder<br>文件夹 | Status<br>状态 | Puzzle or classic example<br>谜题或经典例子 | Algorithm or idea<br>算法或思想 |
|---|---|---|---|---|
| [River Crossing · 农夫过河](#river-crossing--农夫过河) | `river-crossing` | built<br>已完成 | the wolf, goat and cabbage river-crossing puzzle<br>狼、羊和白菜过河谜题 | state-space search, breadth-first search<br>状态空间搜索，广度优先搜索 |
| [Golden Acorn · 金橡子](#golden-acorn--金橡子) | `take-away` | built<br>已完成 | the take-away game (Bachet's game, a one-pile Nim)<br>取石子游戏（巴歇游戏，单堆尼姆游戏） | game trees, minimax, alpha-beta pruning<br>博弈树，极小化极大算法，α-β 剪枝 |
| [Turtle Tower · 乌龟搬家](#turtle-tower--乌龟搬家) | `tower-of-hanoi` | built<br>已完成 | the Tower of Hanoi<br>汉诺塔 | recursion, the recurrence 2ⁿ − 1<br>递归，递推式 2ⁿ − 1 |
| [Shy Dragons · 害羞的小龙](#shy-dragons--害羞的小龙) | `n-queens` | built<br>已完成 | the N-queens puzzle (the eight queens puzzle)<br>N 皇后问题（八皇后问题） | backtracking, constraint propagation<br>回溯，约束传播 |
| [Treasure Cave · 寻宝山洞](#treasure-cave--寻宝山洞) | `wumpus-world` | built<br>已完成 | the wumpus world<br>怪兽世界（wumpus 世界） | propositional logic, entailment by model checking<br>命题逻辑，用模型检验判断蕴涵 |
| [Icy Pond · 滑滑冰湖](#icy-pond--滑滑冰湖) | `grid-world` | built<br>已完成 | the 4×3 grid world<br>4×3 网格世界 | Markov decision processes, policies, value iteration<br>马尔可夫决策过程，策略，值迭代 |
| [Little Crane · 小吊车](#little-crane--小吊车) | `blocks-world` | built<br>已完成 | the blocks world, the Sussman anomaly<br>积木世界，Sussman 异常 | STRIPS planning, interacting goals<br>STRIPS 规划，互相影响的目标 |
| [Elephant Shop · 大象小卖部](#elephant-shop--大象小卖部) | `coin-change` | built<br>已完成 | the change-making (coin change) problem<br>找零钱问题（硬币找零） | greedy algorithms versus dynamic programming<br>贪心算法与动态规划 |
| [Little Train Yard · 火车排排队](#little-train-yard--火车排排队) | `train-yard` | built<br>已完成 | railway shunting, sorting with a stack<br>铁路调车，用栈排序 | stacks (last in, first out), bracket matching<br>栈（后进先出），括号匹配 |
| [Island Hop · 小岛串门](#island-hop--小岛串门) | `minimum-spanning-tree` | built<br>已完成 | the minimum spanning tree<br>最小生成树 | Kruskal's and Prim's algorithms, union-find<br>克鲁斯卡尔和普里姆算法，并查集 |
| [Light the Lamp · 点亮台灯](#light-the-lamp--点亮台灯) | `logic-gates` | built<br>已完成 | the two-way light switch, the half adder<br>双控开关，半加器 | logic gates, Boolean logic, truth tables<br>逻辑门，布尔逻辑，真值表 |
| [Five pandas, five chopsticks · 五只熊猫、五根筷子](#five-pandas-five-chopsticks--五只熊猫五根筷子) | `dining-philosophers` | mock only, won't do<br>只有界面样稿，不做 | the dining philosophers problem<br>哲学家就餐问题 | deadlock, the resource-hierarchy solution<br>死锁，资源分级解法 |
| [Magic Hat · 魔术帽](#magic-hat--魔术帽) | `twenty-questions` | brief and mock<br>有设计说明和界面样稿 | twenty questions<br>二十个问题 | decision trees, information gain (ID3)<br>决策树，信息增益（ID3） |
| [Balloon Post · 气球邮局](#balloon-post--气球邮局) | `weigh-and-sort` | brief and mock<br>有设计说明和界面样稿 | sorting with a balance<br>用天平排序 | comparison sorting, the lower bound of 7 weighings, merge insertion<br>比较排序，至少称 7 次的下界，归并插入 |

The second half of this page, [Ideas in the plan](#ideas-in-the-plan--计划中的想法), covers every other candidate in [next-game-options.md](next-game-options.md), including the ones held for review. That document also says how the games were chosen.

这一页的后半部分，[计划中的想法](#ideas-in-the-plan--计划中的想法)，介绍 [next-game-options.md](next-game-options.md) 里其余的每个候选游戏，包括暂缓待评估的那些。那份文档也写了游戏是怎么选出来的。

---

## River Crossing · 农夫过河

**Puzzle:** the wolf, goat and cabbage problem (also told as a fox, a goose and a bag of beans), one of the river-crossing puzzles collected by Alcuin of York around the year 800. In this game the goat is a sheep. A farmer must row all three across a river in a boat that holds the farmer and one passenger. Left alone, the wolf eats the sheep and the sheep eats the cabbage.

**谜题：** 狼、羊和白菜过河问题（也有狐狸、鹅和一袋豆子的版本），是约克的阿尔昆在公元 800 年前后收集的过河谜题之一。原题是山羊，这个游戏里是绵羊。农夫要用一条船把三样东西都运过河，船上除了农夫只能再坐一个。没人看着的时候，狼会吃羊，羊会吃白菜。

**Algorithm: state-space search, breadth-first search.** Describe the puzzle as *states* (who is on which bank) joined by *moves* (one crossing). The puzzle becomes a maze: find a path from the start state to the goal state. Breadth-first search explores the maze in rings (every state 1 move away, then every state 2 moves away, and so on), so the first time it reaches the goal it has found a shortest route. Here there are 10 safe states and the shortest solution takes 7 crossings. The key step is bringing the sheep back across, which is going backwards to go forwards.

**算法：状态空间搜索，广度优先搜索。** 把谜题写成一个个"状态"（谁在河的哪一边），用"走法"（过一次河）把状态连起来，谜题就变成了一座迷宫：从起始状态找一条路走到目标状态。广度优先搜索一圈一圈地探索这座迷宫（先是走 1 步能到的所有状态，再是走 2 步能到的，依此类推），所以它第一次碰到目标时，找到的就是一条最短的路。这个谜题有 10 个安全状态，最短的解法要过 7 次河。关键的一步是把羊再带回去，也就是退一步才能前进。

**In the game:** hints and the "See the map" view come from the search, and the map draws the whole puzzle as that maze.

**游戏里：** 提示和"看地图"都来自这个搜索，地图把整个谜题画成了那座迷宫。

## Golden Acorn · 金橡子

**Puzzle:** the take-away game, also called the subtraction game or Bachet's game (after Claude-Gaspard Bachet, 1612). It is the one-pile form of Nim. Two players take turns removing 1 or 2 objects from a pile, and whoever takes the last one wins. Later levels change the allowed takes (1 to 3; 1, 3 or 4), and one level plays the *misère* form, where whoever takes the last one loses.

**谜题：** 取石子游戏，也叫减法游戏或巴歇游戏（得名于 1612 年的克洛德-加斯帕尔·巴歇），是尼姆游戏只有一堆时的形式。两个人轮流从一堆东西里拿走 1 个或 2 个，拿到最后一个的人赢。后面的关卡会改变每次能拿的数量（1 到 3 个；1、3 或 4 个），还有一关是"反常"玩法：拿到最后一个的人输。

**Algorithm: game trees and minimax, with alpha-beta pruning.** A game tree lists every move, every reply and so on to the end. Minimax scores it from the end backwards: a position is winning if *some* move leads to a position that is losing for the opponent, and losing if *every* move leads to a winning one. Alpha-beta pruning skips branches that cannot change the answer. Cutting the search off at a fixed depth gives a weaker player that only "sees" a few moves ahead. Worked backwards, the losing positions form a pattern: with takes of 1 or 2, the multiples of 3. Leave your opponent one of those and you always win.

**算法：博弈树和极小化极大算法，加上 α-β 剪枝。** 博弈树列出每一种走法、每一种应对，一直到游戏结束。极小化极大算法从结尾往回打分：如果"有某一步"能把对手留在必输的局面，这个局面就是必胜的；如果"每一步"都只会留给对手必胜的局面，这个局面就是必输的。α-β 剪枝会跳过那些不可能改变结果的分支。把搜索截断在固定的深度，就得到一个只能"往前看"几步的、较弱的对手。从后往前算，必输的局面会排成一个规律：每次拿 1 或 2 个时，就是 3 的倍数。把这样的数量留给对手，你就一定能赢。

**In the game:** Beep the robot plays with minimax at a set look-ahead depth, and a grown-ups' view draws its real search tree with the pruned branches greyed out.

**游戏里：** 机器人哔哔用极小化极大算法下棋，往前看几步是设定好的；给大人看的视图会画出它真正的搜索树，被剪掉的分支显示成灰色。

## Turtle Tower · 乌龟搬家

**Puzzle:** the Tower of Hanoi, invented by Édouard Lucas in 1883. Discs of different sizes sit on one of three pegs, biggest at the bottom. Move the whole tower to another peg, one disc at a time, never putting a bigger disc on a smaller one.

**谜题：** 汉诺塔，由爱德华·卢卡斯在 1883 年发明。大小不同的圆盘套在三根柱子中的一根上，最大的在最下面。要把整座塔搬到另一根柱子上，每次只能搬一个圆盘，而且大盘子永远不能压在小盘子上。

**Algorithm: recursion.** To move a tower of *n* discs, first move the tower of *n* − 1 discs on top out of the way, then move the biggest disc, then move the *n* − 1 tower back on top of it. Each step is the same puzzle, one size down. That gives the fewest moves: 1, 3, 7, 15, 31, …, or 2ⁿ − 1 (double the last and add one). All the positions (3ⁿ of them) drawn with their moves form a Sierpiński triangle, a picture of the recursion.

**算法：递归。** 要搬动 *n* 个圆盘的塔，先把上面 *n* − 1 个圆盘组成的塔挪开，再搬最大的那个，然后把 *n* − 1 个的塔搬回到它上面。每一步都是同一个谜题，只是小了一号。这样得到最少的步数：1、3、7、15、31……也就是 2ⁿ − 1（把上一个数翻倍再加一）。把所有局面（一共 3ⁿ 个）和它们之间的走法画出来，就是一个谢尔宾斯基三角形，是递归的一幅画像。

**In the game:** once the child has moved a small tower by hand, Frog "learns" it and can move it as one step on the next level. The map is the Sierpiński triangle, and hints come from a breadth-first search.

**游戏里：** 孩子亲手搬过一座小塔之后，青蛙就"学会"了，到下一关可以把它当成一步来搬（"青蛙帮忙"）。地图就是谢尔宾斯基三角形，提示来自广度优先搜索。

## Shy Dragons · 害羞的小龙

**Puzzle:** the N-queens puzzle, which grew out of the eight queens puzzle posed by Max Bezzel in 1848. Place *N* queens on an *N*×*N* chessboard so that no two share a row, column or diagonal. A 4×4 board has 2 solutions, 5×5 has 10 and 6×6 has 4. The standard 8×8 board has 92.

**谜题：** N 皇后问题，源自马克斯·贝瑟尔在 1848 年提出的八皇后问题。在 *N*×*N* 的棋盘上放 *N* 个皇后，任意两个都不能在同一行、同一列或同一条斜线上。4×4 的棋盘有 2 种解法，5×5 有 10 种，6×6 有 4 种，标准的 8×8 棋盘有 92 种。

**Algorithm: backtracking, with constraint propagation.** Place one queen per row, top to bottom. After each placement, cross out every square it attacks in the rows below (constraint propagation, or forward checking), so a dead end shows up early. When a row has no square left, go back to the last choice and try its next option (backtracking). This is depth-first search over partial solutions, and the tree it explores is small enough to draw.

**算法：回溯，加上约束传播。** 每行放一个皇后，从上往下放。每放一个，就把它在下面各行能攻击到的格子都划掉（约束传播，也叫前向检查），这样死胡同会提前显现出来。当某一行没有格子可放时，就回到上一个选择，试它的下一个选项（回溯）。这是对部分解的深度优先搜索，它探索的那棵树小到可以画出来。

**In the game:** queens are shy baby dragons who mustn't see each other, the ✗ marks are the propagation, "Go back" is the backtrack, and the map draws the search tree with the child's path on it.

**游戏里：** 皇后变成了害羞的小龙，它们不能互相看见。✗ 记号就是约束传播，"退回去"就是回溯，地图画出搜索树和孩子走过的路。

## Treasure Cave · 寻宝山洞

**Classic example:** the wumpus world, the logic example in Russell and Norvig's *Artificial Intelligence: A Modern Approach*, based on the 1973 computer game *Hunt the Wumpus* by Gregory Yob. An explorer moves through a dark grid of rooms. A breeze means a pit in a room next door, and a stench means the wumpus is next door.

**经典例子：** 怪兽世界（wumpus 世界），是拉塞尔和诺维格的《人工智能：一种现代方法》里讲逻辑的例子，来自格雷戈里·约伯 1973 年的电脑游戏《猎杀怪兽》（*Hunt the Wumpus*）。探险者在一格格漆黑的房间里走动。有微风，说明隔壁房间有深坑；有臭味，说明怪兽就在隔壁。

**Algorithm: propositional logic and entailment by model checking.** Each clue is a fact. A *model* is one complete way the cave could be (where the pits and the wumpus are). To know that a room is safe, check every model that fits all the clues so far: the room is *surely* safe only if it is safe in every one of them. If it is safe in some and not others, it is only *maybe* safe. Listing all the models and checking each one is the simplest way to decide what follows from what you know.

**算法：命题逻辑，用模型检验判断蕴涵。** 每条线索都是一个事实。一个"模型"就是山洞完整的一种可能样子（深坑和怪兽各在哪里）。要知道某个房间安全，就检查所有符合目前线索的模型：只有在每一个模型里它都安全，它才"一定"安全；如果在有的模型里安全、有的不安全，它就只是"可能"安全。把所有模型列出来逐个检查，是判断"从已知能推出什么"最简单的方法。

**In the game:** Pip's notebook shows the caves that still fit as little pictures and crosses them out as clues arrive. The win card counts sure steps and maybe steps separately.

**游戏里：** 皮皮的笔记本把还符合线索的山洞画成小图，每来一条线索就划掉一些。胜利卡片分别统计"一定安全"的步数和"可能安全"的步数。

## Icy Pond · 滑滑冰湖

**Classic example:** the 4×3 grid world from Russell and Norvig's textbook. On a slippery grid, a move goes the intended way 8 times in 10 and slips sideways otherwise. One square holds a reward and one a penalty.

**经典例子：** 拉塞尔和诺维格教科书里的 4×3 网格世界。在打滑的网格上，每走一步，10 次里有 8 次朝想走的方向走，其余时候会往旁边滑。有一个格子有奖励，有一个格子有惩罚。

**Algorithm: Markov decision processes (MDPs), policies and value iteration.** When moves are chancy, the answer is not a single path but a *policy*: what to do from every square, because you might end up anywhere. Each square's *value* is the average reward from there when following the best policy. Value iteration works the values out in rounds: each round, every square looks at where each move could land, weighs those squares' values by their chances, takes the best move, and subtracts the cost of a step (the Bellman update). After enough rounds the numbers stop changing, and the best move on each square is the best policy. Near danger, the safe long way round can beat the short way.

**算法：马尔可夫决策过程（MDP）、策略和值迭代。** 当每一步都有运气成分时，答案就不是一条路线，而是一个"策略"：从每个格子出发该怎么走，因为你可能滑到任何地方。每个格子的"价值"，就是从那里出发、按最好的策略走，平均能得到的回报。值迭代一轮一轮地把价值算出来：每一轮，每个格子都看看每种走法可能落到哪里，按机会大小把那些格子的价值加权，选最好的走法，再减去走一步的代价（贝尔曼更新）。算到足够多轮，数字就不再变化，每个格子上最好的走法合起来就是最好的策略。在危险附近，绕远路的安全走法可能比近路更好。

**In the game:** the child's signposts *are* a policy. Ten chicks follow them at once, so one run shows roughly the average, and the score is the exact average. The map shows each square's value and its best signpost, worked out round by round.

**游戏里：** 孩子放的路标"就是"一个策略。十只小企鹅同时照着路标走，所以一次就能看出大致的平均结果，而分数用的是精确的平均值。地图显示每个格子的价值和最好的路标，一轮一轮地算出来。

## Little Crane · 小吊车

**Classic example:** the blocks world, the standard example in AI planning, and its best-known trap, the Sussman anomaly (described by Gerald Sussman in the early 1970s). A robot arm moves one clear block at a time to build a target stack. In the anomaly, the start is C on A with B alone, and the goal is A on B on C. Doing either half of the goal first gets in the way of the other.

**经典例子：** 积木世界，是人工智能规划里的标准例子，还有它最有名的陷阱：Sussman 异常（杰拉尔德·萨斯曼在 20 世纪 70 年代初提出）。机械臂每次移动一块上面没有东西的积木，要搭出目标的那一叠。在这个异常里，开始时 C 压在 A 上、B 单独放着，目标是 A 在 B 上、B 在 C 上。先完成目标的哪一半，都会妨碍另一半。

**Algorithm: STRIPS planning, and why goals interact.** STRIPS describes each action by what must be true before it and what it changes, and a plan is a sequence of actions that reaches the goal. A simple planner that finishes one subgoal at a time, counting goals done, fails on the Sussman anomaly: sometimes you must undo progress to get the whole goal. Searching over whole arrangements (13 for three blocks, 73 for four) with breadth-first search always finds the shortest plan, 3 moves here.

**算法：STRIPS 规划，以及目标为什么会互相影响。** STRIPS 用"做之前必须成立什么"和"做之后改变什么"来描述每个动作，一个计划就是能达到目标的一串动作。一个一次完成一个子目标、数着完成了几个目标的简单规划器，会在 Sussman 异常上失败：有时你必须拆掉已经完成的部分，才能达成整个目标。对所有摆法（3 块积木有 13 种，4 块有 73 种）做广度优先搜索，总能找到最短的计划，这里是 3 步。

**In the game:** ✓ marks count finished goals and are deliberately misleading on the tricky level. Later levels have the child plan every move before the crane does them.

**游戏里：** ✓ 记号数的是完成了几个目标，在那一道难关上故意会误导人。后面的关卡要孩子先把每一步都计划好，再让吊车去做。

## Elephant Shop · 大象小卖部

**Problem:** the change-making problem: pay an exact amount with the fewest coins.

**问题：** 找零钱问题：用最少的硬币正好付清一个金额。

**Algorithm: greedy algorithms versus dynamic programming.** The greedy method takes the biggest coin that still fits, again and again. It gives the fewest coins with everyday coins (1, 2, 5), but not with odd ones: with coins 1, 3 and 4, greedy pays 6 as 4 + 1 + 1 (three coins), but 3 + 3 uses two. Dynamic programming fixes this by solving every smaller amount first and remembering the answers: the fewest coins for *n* is one coin plus the fewest for what is left, tried for each coin, keeping the best. The table of remembered answers is the algorithm.

**算法：贪心算法与动态规划。** 贪心的办法是一次次拿还放得下的最大硬币。用日常的硬币（1、2、5）时，它能得到最少的硬币，但用奇怪的硬币就不行：硬币是 1、3、4 时，贪心付 6 元是 4 + 1 + 1（三枚），而 3 + 3 只要两枚。动态规划的办法是先解决每一个更小的金额，并把答案记下来：付 *n* 元最少要的硬币，就是一枚硬币加上剩下金额最少要的硬币，每种硬币都试一遍，留下最好的。那张记下答案的表，就是这个算法。

**In the game:** the elephant's coin jars are the table, one jar for each amount holding its fewest coins. On the last level the child fills the jars from small to big.

**游戏里：** 大象的硬币罐子就是那张表，每个金额一个罐子，装着它最少的硬币。最后一关，孩子要自己从小到大把罐子装满。

## Little Train Yard · 火车排排队

**Puzzle:** railway shunting with a single dead-end siding, the setting Donald Knuth used in *The Art of Computer Programming* (1968) to introduce stacks.

**谜题：** 只有一条尽头岔道的铁路调车。高德纳在《计算机程序设计艺术》（1968 年）里就是用它来介绍栈的。

**Algorithm: stacks (last in, first out), and which orders a stack can make.** A dead-end siding is a stack: the last carriage in is the first one out. Carriages enter it in their arrival order and leave in any order the stack allows. Not every order is possible: of the 6 orders of 3 carriages a siding can make 5, of 24 orders of 4 it can make 14, and of 120 orders of 5 it can make 42. These are the Catalan numbers. An order is impossible exactly when it would need a carriage buried in the siding to leave before the one in front of it. Drawn as matching "in" and "out" brackets, every possible order has brackets that nest and never cross, which is the same idea as checking balanced brackets in code.

**算法：栈（后进先出），以及栈能排出哪些顺序。** 尽头岔道就是一个栈：最后进去的车厢最先出来。车厢按到达的顺序进去，再按栈允许的顺序出来。不是每种顺序都排得出来：3 节车厢的 6 种顺序能排出 5 种，4 节的 24 种能排出 14 种，5 节的 120 种能排出 42 种。这些数就是卡特兰数。当某个顺序需要埋在岔道里的车厢比挡在它前面的车厢先出来时，这个顺序就排不出来。把每节车厢的"进"和"出"画成一对括号，所有排得出来的顺序，括号都是一层套一层、从不交叉，这和检查代码里的括号是否配对是同一个道理。

**In the game:** the child builds trains, gets stuck when the carriage they need is buried, and on some levels proves that the target train can't be made at all.

**游戏里：** 孩子去排火车，要的车厢被埋在里面时就会卡住；有几关，孩子要证明目标火车根本排不出来。

## Island Hop · 小岛串门

**Puzzle:** connect every island to every other (directly or through others) with bridges of different costs, as cheaply as possible.

**谜题：** 用造价不同的桥把所有岛连起来（直接连或者经过别的岛），花的钱越少越好。

**Algorithm: minimum spanning trees.** Kruskal's algorithm (1956) builds the cheapest bridge that doesn't close a loop, again and again; union-find keeps track of which islands are already connected. Prim's algorithm grows one connected group outwards by its cheapest bridge. Here, unusually, the greedy choice is provably always best. Behind both is the cycle property: a bridge belongs in the cheapest network exactly when its two ends can't be joined using only cheaper bridges.

**算法：最小生成树。** 克鲁斯卡尔算法（1956 年）一次次地建不会围成圈的最便宜的桥，用并查集记住哪些岛已经连通了。普里姆算法则从一群连好的岛出发，每次往外加一座最便宜的桥。在这里，和平常不同，贪心的选择可以证明总是最好的。两种做法背后都是圈性质：一座桥属于最省的连法，当且仅当只用更便宜的桥连不起它的两头。

**In the game:** Captain Otter brings the rope bridges one at a time, in an order she chooses, and the child builds each one or lets it go for good, so "cheapest first" is never on offer. The question the child learns to ask is the cycle property: can this rope's islands be joined using ropes already built or cheaper ropes still to come? If so, it isn't needed. The hint asks the same question, and the Cheaper ropes lens lights up what a way round could use. Joined islands fly the same flag colour, which is union-find. On level 1 the ropes come cheapest first, so "build it unless it closes a loop" (Kruskal) is exactly right; on level 3 they come most expensive first, so "let it go unless it's the last way" (reverse-delete) is; on the jumbled levels neither rule is enough. After each level the map replays the ropes cheapest first (Kruskal) and grown from the harbour (Prim); both give the same bridges.

**游戏里：** 水獭船长按她定的顺序一次送来一根绳桥，孩子决定建，还是不要（不要就再也不回来了），所以“先建最便宜的”根本做不到。孩子要学会问的问题，就是圈性质：用已经建好的绳桥，加上后面还会送来的更便宜的绳桥，能把这根绳桥两头的岛连起来吗？能，就用不着它。提示问的也是这个问题；按“更便宜的绳桥”，能用来绕过去的绳桥就会亮起来。连在一起的岛插着同样颜色的旗子，这就是并查集。第 1 关绳桥从便宜到贵送来，“不会围成圈就建”（克鲁斯卡尔）正好对；第 3 关从贵到便宜送来，“除非是最后一条路，都说不要”（反向删除）正好对；顺序打乱的关卡里，哪条规则都不够。每关结束后，地图把绳桥按从便宜到贵重放一遍（克鲁斯卡尔），也从港湾岛往外长一遍（普里姆），两种做法建出来的桥一样。

## Light the Lamp · 点亮台灯

**Puzzle:** wire switches through AND, OR and NOT so a lamp lights exactly when it should. The hardest level is the two-way light switch, one lamp switched from the door and from bed, and the last is the half adder.

**谜题：** 用与门、或门、非门把开关连起来，让灯正好在该亮的时候亮。最难的一关是双控开关：一盏灯，门口能开关，床上也能开关；最后一关是半加器。

**Algorithm: logic gates and Boolean logic** (George Boole, 1854). AND is on when both inputs are on, OR when either is, and NOT flips its input. A truth table lists every way the inputs can be set; a circuit is right only if its output matches every row. Combined, gates can compute anything. "At least one, but not both" is exclusive or (XOR), built from OR, AND and NOT. One XOR and one AND make a half adder: XOR gives the sum's ones digit and AND the carry, so two inputs add up to 0, 1 or 2 in binary. Every computer's arithmetic is built from circuits like these.

**算法：逻辑门和布尔逻辑**（乔治·布尔，1854 年）。与门在两个输入都开时才开，或门只要有一个开就开，非门把输入反过来。真值表列出输入的每一种情况；一个电路只有每一行的输出都对上，才算对。门组合起来什么都能算。"至少一个开，但不能两个都开"就是异或（XOR），可以用或门、与门和非门搭出来。一个异或门加一个与门就是半加器：异或给出和的个位，与门给出进位，于是两个输入加起来是二进制的 0、1 或 2。每台计算机的运算都是用这样的电路搭出来的。

**In the game:** five rooms of Mimi the mouse's house, each with a wiring board under the floor. The child fills its spots with AND, OR and NOT and flips the switches; Mimi's wish card is the truth table, with a ✓ or ✗ for each way as it is tried, and **Try every way** checks them all in turn. The tempting circuits are right most ways (OR everywhere on the bedtime level is right three ways out of four), so checking every way becomes a habit. The map after each level groups every circuit by what the lamp does: on the bedtime level, sixteen circuits make only six different lamps. Then the bedtime circuit shrinks into one gold piece, XOR, and on the last level XOR and one AND light a "1" lamp and a "2" lamp that count the cheese on two plates: 0, 1, 1, 2.

**游戏里：** 小老鼠米米家的五个房间，每个房间地板下都有一块电路板。孩子往空位里放与门、或门和非门，再扳开关；米米的心愿卡就是真值表，试过的每种情况都打 ✓ 或 ✗，按"每种都试试"就一种一种都检查一遍。看起来对的电路大多数情况都对（睡觉那关全放或门，四种情况对三种），所以每种都试试会变成习惯。每关结束后，地图把所有电路按灯的亮法分组：睡觉那关，16 种电路只有 6 种亮法。接着，睡觉那关的电路缩成一块金色零件：异或门。最后一关，异或门和一个与门点亮"1"灯和"2"灯，数两个盘子里的奶酪：0、1、1、2。

## Five pandas, five chopsticks · 五只熊猫、五根筷子

**Status:** a UI mock only, marked won't do (it felt more like a demo than a game). It is listed so every folder in `games/` is covered.

**状态：** 只有界面样稿，标记为不做（玩起来更像演示，而不像游戏）。列在这里，是为了让 `games/` 里的每个文件夹都有说明。

**Problem:** the dining philosophers problem, set by Edsger Dijkstra in 1965 and named by Tony Hoare. Five philosophers sit round a table with one fork (here, a chopstick) between each pair, and each needs both neighbouring chopsticks to eat.

**问题：** 哲学家就餐问题，由艾兹格·迪杰斯特拉在 1965 年提出，托尼·霍尔起了这个名字。五位哲学家围坐在桌边，每两人之间放一把叉子（这里是一根筷子），每个人要拿到左右两根筷子才能吃饭。

**Algorithm: deadlock, and the resource-hierarchy solution.** If everyone picks up their left chopstick first, all five can end up holding one and waiting for ever: a *deadlock*. One classic fix is to number the chopsticks and have everyone pick up the lower-numbered one first. Then a circle of waiting can't form, so deadlock is impossible. Modelled step by step, the pandas have 82 states with exactly one deadlock, or 70 with the numbering rule and none.

**算法：死锁，以及资源分级的解法。** 如果每个人都先拿左边的筷子，五个人可能都只拿着一根，永远等下去：这就是"死锁"。一种经典的解法是给筷子编号，让每个人都先拿号码小的那根，这样就围不成一个互相等待的圈，死锁也就不可能发生。一步一步建模，熊猫们一共有 82 个状态，其中正好有一个死锁；用了编号规则后有 70 个状态，没有死锁。

## Magic Hat · 魔术帽

**Status:** a brief and a UI mock (#15 in the plan), not yet played and judged.

**状态：** 有设计说明和界面样稿（计划里的 #15），还没有试玩和评估。

**Puzzle:** twenty questions: find the animal on a hidden card by asking yes-or-no questions, in as few as possible.

**谜题：** 二十个问题：只问"是不是"的问题，用尽量少的问题猜出藏起来的卡片上是什么动物。

**Algorithm: decision trees and information gain.** A good question splits the remaining cards as close to half and half as possible, so each answer rules out the most. Decision-tree learning (such as Quinlan's ID3) builds the tree of questions this way, choosing at each step the question with the most information gain. With perfect halving, *n* questions tell apart 2ⁿ animals.

**算法：决策树和信息增益。** 好问题能把剩下的卡片分得尽量接近一半对一半，所以每个回答都能排除最多。决策树学习（比如昆兰的 ID3 算法）就是这样建出问题树的：每一步都选信息增益最大的问题。如果每次都正好分成两半，*n* 个问题就能分辨 2ⁿ 种动物。

**In the game (brief and mock):** Magician Fox hides one of eight animal cards in her hat. The child asks about what the cards show (wings, stripes, spots, living in water, four legs, a long neck), or taps a card to ask "Is it this one?". Fox is tricky: she always gives the answer that leaves more cards, and she never fibs, so luck never helps. Of the first questions only "Stripes?" and "Four legs?" split the eight cards four and four, and only they keep the game to three questions, the fewest; naming the animals one at a time takes seven. "Wings?" is a poor first question (two against six) but a good one after "Four legs? No", so the child has to count again each time. The map grows the question tree the way ID3 does, always taking the most even split, and on this level that finds every animal in three questions. A second view draws the child's own questions as a chain, with the piles Fox dropped. The brief adds a level of four animals (two questions) and one of sixteen (four questions), so each level adds one question and doubles the animals. Among the sixteen, only "Wings?" splits all of them evenly.

**游戏里（设计说明和样稿）：** 狐狸魔术师把八张动物卡片中的一张藏进帽子里。孩子针对卡片上画的东西提问（有没有翅膀、条纹、斑点，住不住在水里，有没有四条腿，脖子长不长），也可以点一张卡片问"是它吗？"。狐狸很狡猾：她总是挑留下卡片多的那个回答，而且从不撒谎，所以运气帮不上忙。第一个问题里，只有"有条纹吗？"和"有四条腿吗？"能把八张卡片分成四张和四张，也只有这两个问题能保证用最少的 3 个问题找到；一只一只地猜要问 7 个。"有翅膀吗？"当第一个问题不好（两张对六张），但在"有四条腿吗？不是"之后问就很好，所以孩子每次都得重新数一数。地图像 ID3 那样长出问题树，每一步都挑分得最平均的问题；在这一关，每只动物都只要 3 个问题就能找到。另一个视图把孩子自己问过的问题画成一串，旁边是狐狸丢掉的那几堆。设计说明又加了两关：四只动物（2 个问题）和十六只动物（4 个问题），每一关多问一个问题，动物就多一倍。十六只动物里，只有"有翅膀吗？"能把它们分得一样多。

## Balloon Post · 气球邮局

**Status:** a brief and a UI mock (#21 in the plan), not yet played and judged.

**状态：** 有设计说明和界面样稿（计划里的 #21），还没有试玩和评估。

**Puzzle:** put five parcels in order of weight using only a two-pan balance, with as few weighings as possible.

**谜题：** 只用一架天平，把五个包裹按轻重排好，称的次数越少越好。

**Algorithm: comparison sorting.** Each weighing compares two parcels. Bubble sort and insertion sort compare neighbours step by step, and merge sort sorts halves and merges them. There are 120 possible orders of five parcels, and each weighing at best halves the orders still possible, so at least 7 weighings are needed (2⁷ = 128). Seven is also enough, but only with a clever order of weighings: merge insertion (Ford and Johnson's algorithm) weighs the parcels in pairs, sorts the heavier parcel of each pair, and then puts the rest in from the middle.

**算法：比较排序。** 每称一次就是比较两个包裹。冒泡排序和插入排序一步步比较相邻的两个，归并排序先把两半各自排好再合并。五个包裹一共有 120 种可能的顺序，每称一次最多把还可能的顺序减掉一半，所以至少要称 7 次（2⁷ = 128）。7 次也正好够，但得用聪明的称法：归并插入（福特和约翰逊的算法）先把包裹两两一对称，再把每对里重的那个排好，剩下的从中间插进去。

**In the game (brief and mock):** Magpie, the packer at Balloon Post, sends parcels up on balloons, and they must go lightest first. The child puts two parcels on the scale and Magpie says which is heavier. Magpie is tricky: the parcels have no weights fixed in advance, so she always tips the scale the way that leaves more orders possible. She never contradicts an earlier weighing, so luck never helps. A panel shows all 120 orders as little strips, and each weighing greys out the ones it throws out; before the child weighs, it shows how many orders stay either way. Only a weighing that splits the orders left about evenly keeps the game to 7 weighings. A lopsided one costs a weighing, and the child can take it back or keep going. On the rug, strings join parcels whose order is already known, so the child can see when weighing a pair would tell nothing new. The map has three views. The clever way halves the orders at every weighing (120, 60, 30, 15, 8, 4, 2, 1). The second view replays the child's own weighings. The third counts the weighings the famous sorts need against Magpie: 10 for bubble sort and insertion sort, 8 for binary insertion sort and merge sort, and 7 for merge insertion. The brief adds a level of three parcels (3 weighings, and every game takes the fewest) and one of four (5 weighings, with room to spare at first) before the five, where no weighing may be lopsided. Magpie's full ties go either way at random.

**游戏里（设计说明和样稿）：** 喜鹊是气球邮局的打包员，包裹要挂上气球寄出去，而且得轻的先走。孩子把两个包裹放上天平，喜鹊说哪个更重。喜鹊很调皮：包裹的重量不是事先定好的，她总是让天平往留下顺序更多的那边倒。她从不和之前称过的结果矛盾，所以运气帮不上忙。面板把 120 种顺序画成一条条小色条，每称一次，排除掉的就变灰；孩子称之前，面板会先显示两种结果各留下多少种。只有把剩下的顺序分得差不多一半对一半的称法，才能保证 7 次称完。分得不平均的一次会多花一次，孩子可以收回，也可以接着称。地毯上用绳子把已经知道谁轻谁重的包裹连起来，所以孩子能看出哪一对再称也得不到新信息。地图有三个视图。聪明的称法每次都把顺序减掉一半（120、60、30、15、8、4、2、1）。第二个视图重放孩子自己的称法。第三个视图数一数有名的排序办法遇上调皮的喜鹊要称几次：冒泡排序和插入排序要 10 次，折半插入排序和归并排序要 8 次，归并插入要 7 次。设计说明又加了两关：三个包裹（称 3 次，怎么称都是最少）和四个包裹（称 5 次，一开始还有富余），然后才是五个包裹，那里每一次都不能分得不平均。两边一样难的时候，喜鹊随便选一边。

---

## Ideas in the plan · 计划中的想法

These are the candidates in [next-game-options.md](next-game-options.md) that don't have a folder yet. The numbers are the plan's. Candidates #7, #10, #12, #14, #15, #18, #21, #22, #23, #25, #28 and #30 already have folders and are described above. #33 is built too, as Light the Lamp; its row and section below point to it. **Held for review** means the idea risks being more of a demo than a game, so it needs more planning before a brief is written.

这些是 [next-game-options.md](next-game-options.md) 里还没有文件夹的候选游戏，编号沿用那份计划。#7、#10、#12、#14、#15、#18、#21、#22、#23、#25、#28 和 #30 已经有文件夹了，见上文。#33 也已经做成了点亮台灯，下面它的那一行和那一节指向上文。**暂缓待评估**的意思是：这个想法有可能更像演示而不像游戏，写设计说明之前还需要再多想想。

| # | Idea<br>想法 | Puzzle or problem<br>谜题或问题 | Algorithm or idea<br>算法或思想 |
|---|---|---|---|
| 1 | [Cats and mice crossing](#1-cats-and-mice-crossing--猫和老鼠过河) | missionaries and cannibals<br>传教士与野人 | problem formulation, breadth-first search<br>问题建模，广度优先搜索 |
| 2 | [Bridge at night](#2-bridge-at-night--夜过独木桥) | the bridge and torch problem<br>手电筒过桥问题 | uniform-cost search<br>一致代价搜索 |
| 3 | [Water jugs](#3-water-jugs--倒水问题) | the water pouring puzzle<br>倒水问题 | breadth-first search<br>广度优先搜索 |
| 4 | [Sliding picture puzzle](#4-sliding-picture-puzzle--滑块拼图) | the 8-puzzle and 15-puzzle<br>八数码、十五数码 | heuristic search, A*<br>启发式搜索，A* |
| 5 | [Shortest delivery route](#5-shortest-delivery-route--最短送货路线) | route finding on a map<br>地图上找路 | greedy best-first search, A*<br>贪心最佳优先搜索，A* |
| 6 | [Program the robot vacuum](#6-program-the-robot-vacuum--给扫地机器人编程) | the vacuum world<br>吸尘器世界 | intelligent agents, condition-action rules<br>智能体，"如果……就……"规则 |
| 8 | [Noughts and crosses](#8-noughts-and-crosses--井字棋) | tic-tac-toe<br>井字棋 | minimax, alpha-beta pruning<br>极小化极大算法，α-β 剪枝 |
| 9 | [Five in a row](#9-five-in-a-row--五子棋) | gomoku<br>五子棋 | evaluation functions, depth-limited search<br>估值函数，限深搜索 |
| 11 | [Birds fly, except…](#11-birds-fly-except--鸟会飞除了) *held* | birds and penguins<br>鸟和企鹅 | default reasoning, inheritance with exceptions<br>默认推理，带例外的继承 |
| 13 | [Errand planner](#13-errand-planner--跑腿计划) | the shopping problem<br>购物问题 | partial-order planning<br>偏序规划 |
| 16 | [Teach the robot to sort fruit](#16-teach-the-robot-to-sort-fruit--教机器人给水果分类) *held* | linear separation, XOR<br>线性可分，异或 | the perceptron<br>感知机 |
| 17 | [Share or keep?](#17-share-or-keep--分享还是独占) *held* | the iterated prisoner's dilemma<br>重复囚徒困境 | strategies, tit for tat<br>策略，以牙还牙 |
| 19 | [Biggest square tiles](#19-biggest-square-tiles--最大的正方形瓷砖) *held* | greatest common divisor<br>最大公约数 | the Euclidean algorithm<br>辗转相除法 |
| 20 | [Light-up number cards](#20-light-up-number-cards--会亮的数字卡片) *held* | binary numbers<br>二进制数 | place value in base 2<br>二进制的位值 |
| 24 | [Water to the village](#24-water-to-the-village--把水引到村子) | maximum flow<br>最大流 | max-flow min-cut, Ford–Fulkerson<br>最大流最小割，福特-富尔克森算法 |
| 26 | [Postman's round](#26-postmans-round--邮递员的路线) | the travelling salesman problem<br>旅行商问题 | brute force, dynamic programming, local search<br>穷举，动态规划，局部搜索 |
| 27 | [Beep code](#27-beep-code--嘀嗒密码) *held* | short codes for common letters<br>常用字母用短码 | Huffman coding<br>哈夫曼编码 |
| 29 | [Magic gate](#29-magic-gate--魔法门) | pattern-matching machines<br>识别图案的机器 | finite automata<br>有限自动机 |
| 31 | [The lift](#31-the-lift--电梯) *held* | serving calls in a building<br>在大楼里接送乘客 | the elevator algorithm (SCAN)<br>电梯算法（SCAN） |
| 32 | [Lunch queue](#32-lunch-queue--午餐排队) *held* | in what order to serve<br>按什么顺序服务 | shortest job first<br>短作业优先 |
| 33 | [Light the lamp](#light-the-lamp--点亮台灯) *built as Light the Lamp* | switches and lamps<br>开关和台灯 | logic gates, Boolean logic<br>逻辑门，布尔逻辑 |
| 34 | [Parity card trick](#34-parity-card-trick--奇偶卡片魔术) *held* | the card-flip magic trick<br>翻牌魔术 | parity bits, error detection<br>奇偶校验位，检错 |
| 35 | [Campfires](#35-campfires--篝火) *held* | grouping points<br>给点分组 | k-means clustering<br>k 均值聚类 |
| 36 | [Picnic prep](#36-picnic-prep--野餐准备) | jobs that wait for other jobs<br>要等别的事做完的事 | critical path, topological order<br>关键路径，拓扑排序 |
| 37 | [Pack the suitcases](#37-pack-the-suitcases--装行李箱) | bin packing<br>装箱问题 | first-fit decreasing<br>首次适应递减 |
| 38 | [The snack bag](#38-the-snack-bag--零食袋) | the knapsack problem<br>背包问题 | dynamic programming<br>动态规划 |
| 39 | [Black Hole patience](#39-black-hole-patience--黑洞接龙) | Black Hole solitaire<br>黑洞接龙 | depth-first search with backtracking<br>带回溯的深度优先搜索 |
| 40 | [Higher or lower](#40-higher-or-lower--猜大小) | guess the number<br>猜数字 | binary search<br>二分查找 |
| 41 | [Twisty cube](#41-twisty-cube--扭扭魔方) | the 2×2×2 cube<br>二阶魔方 | breadth-first search, God's number<br>广度优先搜索，上帝之数 |

### #1 Cats and mice crossing · 猫和老鼠过河

**Puzzle:** missionaries and cannibals, told here as 3 cats and 3 mice. Everyone must cross a river in a boat that holds two, and on neither bank may the cats outnumber the mice (when there are mice there). It is a cousin of River Crossing, where the danger is a count, not a pair.

**谜题：** 传教士与野人问题，这里讲成 3 只猫和 3 只老鼠。大家要坐一条只能坐两个的船过河，任何一岸只要有老鼠，猫就不能比老鼠多。它是农夫过河的近亲，只是危险来自数量，而不是哪两个在一起。

**Algorithm: problem formulation and breadth-first search.** Write each state as how many cats and mice are on the start bank and where the boat is. There are 16 safe states, and breadth-first search finds the shortest solution: 11 crossings.

**算法：问题建模和广度优先搜索。** 把每个状态写成"起点岸上有几只猫、几只老鼠，船在哪一边"。一共有 16 个安全状态，广度优先搜索能找到最短的解法：过 11 次河。

### #2 Bridge at night · 夜过独木桥

**Puzzle:** the bridge and torch problem. Four friends must cross a narrow bridge at night with one torch. At most two cross at a time, at the slower one's speed, and someone must bring the torch back. They take 1, 2, 5 and 10 minutes. The best is 17 minutes.

**谜题：** 手电筒过桥问题。四个朋友晚上要过一座窄桥，只有一支手电筒。每次最多两个人一起过，按慢的那个人的速度走，过去以后还得有人把手电筒送回来。他们过桥分别要 1、2、5、10 分钟，最快一共 17 分钟。

**Algorithm: uniform-cost search.** When moves cost different amounts, the fewest moves is not the cheapest plan. Uniform-cost search (the idea behind Dijkstra's algorithm) always explores the cheapest plan so far first, so the first plan to reach the goal is the cheapest. The surprise it finds: the two slowest should cross together.

**算法：一致代价搜索。** 当每一步花的代价不一样时，步数最少不等于最省。一致代价搜索（迪杰斯特拉算法背后的思想）总是先探索目前花费最少的方案，所以第一个到达目标的方案就是最省的。它找到的意外结论是：最慢的两个人应该一起过。

### #3 Water jugs · 倒水问题

**Puzzle:** the water pouring puzzle. With a 3-litre jug, a 5-litre jug and a tap, measure exactly 4 litres. You can fill a jug, empty it, or pour one into the other until one is empty or full.

**谜题：** 倒水问题。用一个 3 升的壶、一个 5 升的壶和一个水龙头，量出正好 4 升水。可以把壶装满、倒空，或者把一个壶的水倒进另一个，直到一个空了或者另一个满了。

**Algorithm: breadth-first search over states.** A state is how much is in each jug. Only 14 states can be reached, and breadth-first search finds the shortest solution, 6 pours. Which amounts can be measured at all depends on the greatest common divisor of the jug sizes.

**算法：对状态做广度优先搜索。** 一个状态就是两个壶里各有多少水。一共只能到达 14 个状态，广度优先搜索能找到最短的解法：倒 6 次。到底能量出哪些水量，取决于两个壶容量的最大公约数。

### #4 Sliding picture puzzle · 滑块拼图

**Puzzle:** the sliding tile puzzle (the 8-puzzle on 3×3, the 15-puzzle on 4×4). Slide tiles into the empty space until the picture is put back together. The game would grow from 2×2 (12 positions) to 2×3 (360) to 3×3 (181,440). Exactly half of all 3×3 arrangements can never be solved.

**谜题：** 滑块拼图（3×3 的叫八数码，4×4 的叫十五数码）。把方块滑进空格，直到拼回原来的图。游戏会从 2×2（12 种局面）到 2×3（360 种）再到 3×3（181,440 种）。所有 3×3 的摆法里，正好有一半永远拼不回去。

**Algorithm: heuristic search and A\*.** A heuristic is a quick guess at how far you are from done: the number of tiles out of place, or the total distance of each tile from its home (the Manhattan distance). A\* always explores the position with the smallest "moves so far + guess to go", and with these guesses it still finds a shortest solution, while exploring far fewer positions than blind search.

**算法：启发式搜索和 A\*。** 启发函数是对"离完成还有多远"的快速估计：放错位置的方块有几块，或者每块离自己家的距离加起来（曼哈顿距离）。A\* 总是先探索"已经走的步数 + 估计还要走的步数"最小的局面；用这样的估计，它仍然能找到最短的解法，而要探索的局面比盲目搜索少得多。

### #5 Shortest delivery route · 最短送货路线

**Puzzle:** route finding on a map of about 20 towns joined by roads of different lengths, like the Romania road map in Russell and Norvig's textbook.

**谜题：** 在一张大约 20 个城镇、道路长短不一的地图上找路，就像拉塞尔和诺维格教科书里的罗马尼亚地图。

**Algorithm: greedy best-first search versus A\*.** Greedy best-first search always heads for the town that looks closest to the goal as the crow flies, which can lead up a long detour. A\* adds the distance already driven to that straight-line guess, and is guaranteed to find the shortest route. In 3D, a mountain between towns makes the difference easy to see.

**算法：贪心最佳优先搜索与 A\*。** 贪心最佳优先搜索总是朝直线距离看起来离目标最近的城镇走，可能会绕一大段远路。A\* 把已经走过的路程加上这个直线估计，保证能找到最短的路线。如果做成 3D，两座城镇之间隔着一座山，这个区别就很容易看出来。

### #6 Program the robot vacuum · 给扫地机器人编程

**Puzzle:** the vacuum world from Russell and Norvig's chapter on agents: a robot vacuum, two rooms and some dirt, 8 states in all. The child writes the robot's if-then rules.

**谜题：** 拉塞尔和诺维格书中讲智能体那一章的吸尘器世界：一台扫地机器人、两个房间和一些灰尘，一共 8 个状态。孩子来写机器人的"如果……就……"规则。

**Algorithm: intelligent agents.** An agent senses (a percept), decides and acts. A simple reflex agent follows condition-action rules ("if this room is dirty, suck") and can loop for ever. A model-based agent remembers what it has seen ("the other room is already clean") and does better.

**算法：智能体。** 智能体会感知、做决定、再行动。简单反射型智能体按"条件—动作"规则做事（"如果这个房间脏，就吸"），可能会永远绕圈。基于模型的智能体会记住看到过的东西（"另一个房间已经干净了"），做得更好。

### #8 Noughts and crosses · 井字棋

**Puzzle:** tic-tac-toe, played against a robot that thinks ahead. There are 5,478 legal positions, and with perfect play by both sides the game is always a draw.

**谜题：** 井字棋，对手是一个会往前看的机器人。一共有 5,478 个合法局面；双方都下得完美的话，结果总是平局。

**Algorithm: minimax and alpha-beta pruning,** as in Golden Acorn, on a bigger board. Looking ahead, blocking and building a fork (two threats at once) all fall out of the search.

**算法：极小化极大算法和 α-β 剪枝，** 和金橡子一样，只是棋盘更大。往前看、去堵、做出双杀（同时有两个威胁），都是搜索自然得出来的。

### #9 Five in a row · 五子棋

**Puzzle:** gomoku on a small board: the first to get five in a row wins.

**谜题：** 小棋盘上的五子棋：先连成五个的一方赢。

**Algorithm: evaluation functions and depth-limited search.** The game is far too big to search to the end, so the robot searches a few moves ahead and scores the positions it reaches with an evaluation function: open rows of three and four are worth a lot, blocked ones less. A heat map of those scores shows which points matter.

**算法：估值函数和限深搜索。** 这个游戏太大了，没法一直搜到结束，所以机器人只往前搜几步，再用估值函数给搜到的局面打分：两头都空着的三连、四连很值钱，被堵住的就不值多少。把这些分数画成热力图，就能看出哪些点重要。

### #11 Birds fly, except… · 鸟会飞，除了……

*Held for review · 暂缓待评估*

**Puzzle:** "birds fly, penguins are birds, but penguins don't fly", the standard example of reasoning with exceptions. The child sorts picture cards by general rules and their exceptions.

**谜题：** "鸟会飞，企鹅是鸟，可是企鹅不会飞"，这是讲"带例外的推理"的标准例子。孩子按一般规则和它们的例外给图片卡分类。

**Algorithm: default reasoning, frames and inheritance with exceptions.** A rule holds by default unless a more specific rule overrides it. Knowledge is arranged in a hierarchy (animal, bird, penguin), each level inherits from the one above, and the most specific fact wins.

**算法：默认推理，框架和带例外的继承。** 一条规则默认成立，除非有更具体的规则推翻它。知识排成层级（动物、鸟、企鹅），每一层继承上一层的特点，最具体的事实说了算。

### #13 Errand planner · 跑腿计划

**Puzzle:** the shopping problem from AI planning: buy everything on a list from several shops, in as few trips as possible.

**谜题：** 人工智能规划里的购物问题：去几家商店买齐清单上的东西，趟数越少越好。

**Algorithm: partial-order planning.** Instead of fixing the whole order at once, a partial-order planner only records which steps must come before which ("get the money before buying") and leaves the rest open until it has to choose.

**算法：偏序规划。** 偏序规划器不是一开始就定死整个顺序，而是只记下哪些步骤必须在哪些步骤前面（"先拿钱，再买东西"），其余的先不定，等到非选不可的时候再决定。

### #16 Teach the robot to sort fruit · 教机器人给水果分类

*Held for review · 暂缓待评估*

**Puzzle:** sorting examples into two groups with one straight line, and the XOR case, where no straight line can do it.

**谜题：** 用一条直线把例子分成两组；还有异或的情况，任何一条直线都分不开。

**Algorithm: the perceptron** (Frank Rosenblatt, 1958). The robot keeps a line. Each time it sorts an example wrongly, it nudges the line towards getting that example right, and if a separating line exists it eventually finds one. Minsky and Papert showed in 1969 that a single perceptron can't learn XOR; adding a dimension (or a second layer) can.

**算法：感知机**（弗兰克·罗森布拉特，1958 年）。机器人心里有一条线。每次分错一个例子，就把线朝着能分对它的方向挪一点；只要存在一条能分开的线，它最终一定能找到。明斯基和佩珀特在 1969 年指出，单个感知机学不会异或；多加一个维度（或者再加一层）就可以。

### #17 Share or keep? · 分享还是独占？

*Held for review · 暂缓待评估*

**Puzzle:** the iterated prisoner's dilemma. Each round both players choose to share or keep. Both sharing is good for both, but keeping while the other shares is better for you, and both keeping is bad for both. The game is played for many rounds against characters with fixed strategies.

**谜题：** 重复囚徒困境。每一轮，双方都选择分享或者独占。都分享对两人都好；可是对方分享时你独占，你得到的更多；两个人都独占，对两人都不好。和策略固定的角色一起玩很多轮。

**Algorithm: strategies in repeated games.** In Robert Axelrod's tournaments around 1980, the winner was tit for tat (submitted by Anatol Rapoport): share first, then copy whatever the other player did last time. It is nice, hits back and forgives, and over many rounds that does well.

**算法：重复博弈中的策略。** 在罗伯特·阿克塞尔罗德 1980 年前后组织的比赛里，获胜的是"以牙还牙"（由阿纳托尔·拉波波特提交）：第一轮先分享，以后照着对方上一轮的做法做。它友善、会还击、也会原谅，玩很多轮时效果很好。

### #19 Biggest square tiles · 最大的正方形瓷砖

*Held for review · 暂缓待评估*

**Puzzle:** cover a rectangle exactly with equal square tiles, as big as possible. The answer is the greatest common divisor of the two sides.

**谜题：** 用一样大的正方形瓷砖正好铺满一个长方形，瓷砖要尽量大。答案就是两条边长的最大公约数。

**Algorithm: the Euclidean algorithm,** from Euclid's *Elements*, about 300 BC. Cut the biggest square you can off the rectangle, again and again, on whatever rectangle is left. When a square fits exactly, its side is the greatest common divisor. In numbers: replace the bigger number by its remainder when divided by the smaller, until the remainder is 0.

**算法：辗转相除法**（欧几里得算法），出自约公元前 300 年欧几里得的《几何原本》。从长方形上切下能切的最大正方形，再对剩下的长方形重复这样做。直到某个正方形正好放下，它的边长就是最大公约数。用数字来说：用大数除以小数，把大数换成余数，一直做到余数为 0。

### #20 Light-up number cards · 会亮的数字卡片

*Held for review · 暂缓待评估*

**Puzzle:** five cards worth 1, 2, 4, 8 and 16 dots, each face up or face down. Which cards make 13? (8 + 4 + 1.)

**谜题：** 五张卡片，分别是 1、2、4、8、16 个点，每张可以正面朝上或朝下。哪几张加起来是 13？（8 + 4 + 1。）

**Algorithm: binary numbers.** Each card is a place in base 2, and face up or face down is a 1 or a 0. Every number from 0 to 31 can be made in exactly one way, which is why computers can store numbers as rows of on-off switches.

**算法：二进制数。** 每张卡片是二进制里的一位，正面朝上就是 1，朝下就是 0。从 0 到 31 的每个数都正好只有一种拼法，所以计算机能用一排开关来存数。

### #24 Water to the village · 把水引到村子

**Puzzle:** pipes of different widths carry water from a lake to a village. How much can flow at most?

**谜题：** 粗细不同的水管把水从湖边引到村子。最多能流过多少水？

**Algorithm: maximum flow and minimum cut** (Ford and Fulkerson, 1956). Keep finding a path from the lake to the village with room to spare and push more water along it. When no such path is left, the flow is the most possible. It always equals the narrowest "cut": the set of pipes with the least total width that, if blocked, would separate the lake from the village.

**算法：最大流和最小割**（福特和富尔克森，1956 年）。不断找一条从湖边到村子、还有余量的路，沿着它多送一些水；找不到这样的路时，流量就是最大的了。它总是等于最窄的那一"刀"：堵住以后能把湖和村子隔开的、总容量最小的那组水管。

### #26 Postman's round · 邮递员的路线

**Puzzle:** the travelling salesman problem: visit every house once and come home by the shortest loop.

**谜题：** 旅行商问题：每户人家去一次，再回到家，走的环路越短越好。

**Algorithm: brute force, dynamic programming and local search.** Trying every order works for a few houses, but the number of loops explodes (5 houses have 12 different loops, 10 houses 181,440). Dynamic programming (Held and Karp, 1962) is faster but still slow for big towns. In practice, a good first guess (always go to the nearest house) and small improvements (uncross two crossing roads, called 2-opt) get close to the best.

**算法：穷举、动态规划和局部搜索。** 房子少时，把每种顺序都试一遍就行，可是环路的数量增长得飞快（5 户有 12 种不同的环路，10 户有 181,440 种）。动态规划（赫尔德和卡普，1962 年）快一些，但城镇大了还是很慢。实际中，先有一个不错的猜测（总去最近的那户），再一点点改进（把两条交叉的路解开，叫 2-opt），就能接近最好的路线。

### #27 Beep code · 嘀嗒密码

*Held for review · 暂缓待评估*

**Puzzle:** give each letter a code of short and long beeps, so messages are as short as possible. Morse code already gives E, the commonest letter in English, a single dot.

**谜题：** 给每个字母一个由长短嘀声组成的密码，让消息尽量短。莫尔斯电码就给英语里最常用的字母 E 只编了一个点。

**Algorithm: Huffman coding** (David Huffman, 1952). Count how often each letter appears. Join the two rarest into a pair, treat the pair as one, and repeat until one tree is left. Reading each letter's path down the tree gives its code: common letters get short codes, and no code is the start of another, so a message can be read without gaps.

**算法：哈夫曼编码**（大卫·哈夫曼，1952 年）。数一数每个字母出现几次，把最少的两个合成一对，把这一对当成一个，再重复，直到只剩一棵树。从树顶走到每个字母的路线就是它的编码：常用的字母编码短，而且没有哪个编码是另一个编码的开头，所以消息中间不用停顿也能读出来。

### #29 Magic gate · 魔法门

**Puzzle:** a gate opens only for the right pattern of coloured tiles. The child builds the machine behind it, as rooms joined by arrows, to match examples of patterns that open it and patterns that don't.

**谜题：** 魔法门只有遇到正确的彩色地砖图案才会打开。孩子照着"能开门"和"不能开门"的例子，用房间和箭头搭出门后面的机器。

**Algorithm: finite automata** (finite-state machines). The machine is always in one room (state). Each tile moves it along one arrow, and the gate opens if it ends in a "yes" room. A machine with a few rooms remembers just enough, such as "have I seen two reds in a row?". Regular expressions are built on these machines, and Moore and Mealy machines also give an output at each step.

**算法：有限自动机**（有限状态机）。机器总是在某一个房间（状态）里。每踩一块地砖，就沿一个箭头走到下一个房间；最后停在"是"的房间，门就打开。只有几个房间的机器能记住刚好够用的东西，比如"是不是连着见过两块红的"。正则表达式就是建立在这种机器上的；摩尔机和米利机还会在每一步给出输出。

### #31 The lift · 电梯

*Held for review · 暂缓待评估*

**Puzzle:** run a lift in a tall building, picking people up and dropping them off, so nobody waits too long.

**谜题：** 在高楼里开电梯，接人送人，不让任何人等太久。

**Algorithm: the elevator algorithm (SCAN),** from disk scheduling. Keep going in one direction, serving every call on the way, then turn round. Always going to the nearest call (shortest seek first) can leave someone at the far end waiting for ever.

**算法：电梯算法（SCAN），** 来自磁盘调度。朝一个方向一直走，顺路接送所有呼叫，到头了再掉头。总是去最近的呼叫（最短寻道优先）可能让远处的人永远等下去。

### #32 Lunch queue · 午餐排队

*Held for review · 暂缓待评估*

**Puzzle:** a cook has several orders that take different times. In what order should they be cooked?

**谜题：** 厨师有几份做起来时间不同的菜。应该按什么顺序做？

**Algorithm: shortest job first.** Doing the quickest jobs first gives the shortest average wait, because every job's time is added to the wait of everyone after it. First come, first served is fairer but slower on average.

**算法：短作业优先。** 先做最快的，平均等待时间最短，因为每份菜花的时间，都会加到排在它后面的每个人的等待时间上。先来先做更公平，但平均要等得更久。

### #33 Light the lamp · 点亮台灯

Built as [Light the Lamp · 点亮台灯](#light-the-lamp--点亮台灯) (`games/logic-gates`): see its section above.

已经做成了[点亮台灯 · Light the Lamp](#light-the-lamp--点亮台灯)（`games/logic-gates`），见上文。

### #34 Parity card trick · 奇偶卡片魔术

*Held for review · 暂缓待评估*

**Puzzle:** a magic trick. Lay out a grid of cards, add one more card to each row and column, then let someone flip one card while you look away. You can say which card it was.

**谜题：** 一个魔术。摆好一方阵卡片，在每行每列各多放一张，然后你转过身去，让别人翻一张。你能说出翻的是哪一张。

**Algorithm: parity bits and error detection.** The extra cards make every row and column have an even number of face-up cards. A flipped card makes exactly one row and one column odd, and they cross at the flipped card. The same idea checks data sent over networks and stored on disks, and Richard Hamming's codes (1950) build on it.

**算法：奇偶校验位和检错。** 多放的那些卡片，让每一行、每一列朝上的卡片都是偶数张。翻动一张，就正好有一行和一列变成奇数，它们交叉的地方就是被翻的那张。网络传输和磁盘存储也用同样的办法检查数据，理查德·汉明 1950 年的纠错码就建立在这个想法上。

### #35 Campfires · 篝火

*Held for review · 暂缓待评估*

**Puzzle:** place 3 campfires in a field of campers. Everyone walks to the nearest fire, then each fire moves to the middle of its group, and again, until nothing changes.

**谜题：** 在露营的人群里放 3 堆篝火。每个人走向最近的篝火，然后每堆篝火移到自己那群人的中间，再重复，直到不再变化。

**Algorithm: k-means clustering** (Lloyd's algorithm). Repeating "join the nearest centre, move each centre to the middle of its group" always settles. But it can settle into poor groups, depending on where the centres started, so methods for choosing good starting points (such as k-means++) matter. It is machine learning without labels.

**算法：k 均值聚类**（劳埃德算法）。反复做"去最近的中心，再把每个中心移到自己那群的中间"，最后一定会稳定下来。可是它可能停在不好的分组上，这取决于中心一开始放在哪里，所以怎么选好的起点（比如 k-means++）很重要。这是不需要标签的机器学习。

### #36 Picnic prep · 野餐准备

**Puzzle:** jobs with times (wash fruit, make sandwiches, pack the bag), where some must wait for others to finish, done with one or two helpers. How soon can you leave?

**谜题：** 每件事要花时间（洗水果、做三明治、装包），有些要等别的事做完才能做，有一两个帮手。最早什么时候能出发？

**Algorithm: the critical path method and topological order.** Draw the jobs as a network, with an arrow from each job to the jobs waiting on it. A topological order lists the jobs so nothing comes before what it waits for (what the build tool `make` does). The longest chain of waiting jobs, the critical path, decides the earliest finish: speeding up any other job doesn't help.

**算法：关键路径法和拓扑排序。** 把这些事画成一张网，从每件事画箭头指向等着它的事。拓扑排序把事情排成一列，让每件事都排在它要等的事后面（构建工具 `make` 做的就是这个）。最长的那条等待链叫关键路径，它决定了最早什么时候能完成：加快别的事都没有用。

### #37 Pack the suitcases · 装行李箱

**Puzzle:** bin packing: fit toys of different sizes into as few suitcases as possible.

**谜题：** 装箱问题：把大小不同的玩具装进尽量少的箱子。

**Algorithm: first-fit decreasing.** Sort the toys from biggest to smallest, then put each into the first suitcase it fits in. It is quick and usually very good, but not always the best. Finding the best packing in general is hard (NP-hard), which is why good rules of thumb matter.

**算法：首次适应递减。** 把玩具从大到小排好，再把每一个放进第一个装得下的箱子。这个办法很快，通常也很好，但不一定是最好的。一般来说，找到最好的装法很难（NP 困难），所以好用的经验法则才很重要。

### #38 The snack bag · 零食袋

**Puzzle:** the knapsack problem: choose the tastiest snacks that fit under a weight limit.

**谜题：** 背包问题：在重量限制内，选出最好吃的零食组合。

**Algorithm: dynamic programming.** Taking the tastiest snack first (or the tastiest per gram) can go wrong. Instead, work out the best snacks for every smaller weight limit, adding one kind of snack at a time, and build the answer from those. As with the coin jars in Elephant Shop, the table of smaller answers is the algorithm.

**算法：动态规划。** 先拿最好吃的（或者每克最好吃的），可能会出错。正确的办法是：一次加入一种零食，算出每一个更小的重量限制下最好的组合，再用它们拼出答案。和大象小卖部的硬币罐子一样，那张记下小问题答案的表就是这个算法。

### #39 Black Hole patience · 黑洞接龙

**Puzzle:** Black Hole, a patience (solitaire) game invented by David Parlett. The cards are dealt in small fans around one card in the middle, the "black hole". Clear the table by moving a top card onto the hole whenever it is one higher or one lower than the card there, whatever the suit.

**谜题：** 黑洞接龙，是大卫·帕莱特发明的一种单人纸牌游戏。牌发成一小叠一小叠，围着中间的一张牌，那就是"黑洞"。只要某叠最上面的牌比黑洞里的牌大一或小一（不管花色），就可以把它放进黑洞，目标是把桌面清空。

**Algorithm: depth-first search with backtracking.** A choice can lead to a dead end many moves later. A solver tries moves depth first, backs up from dead ends, and remembers positions it has already seen, so it can say whether a deal can be won at all, and how.

**算法：带回溯的深度优先搜索。** 一个选择可能要很多步以后才走进死胡同。求解器按深度优先去试各种走法，碰到死胡同就退回来，并记住已经见过的局面，所以它能判断一副牌到底能不能赢，以及怎么赢。

### #40 Higher or lower · 猜大小

**Puzzle:** guess a hidden number from 1 to 100 (or find the toy behind one of 100 doors), told only "higher" or "lower" after each guess.

**谜题：** 猜一个 1 到 100 之间藏起来的数（或者找出 100 扇门里哪一扇后面有玩具），每猜一次只告诉你"大了"还是"小了"。

**Algorithm: binary search.** Always guess the middle of what is left, so each answer halves it: 100, 50, 25, 13, 7, 4, 2, 1. That is at most 7 guesses, because 2⁷ = 128 is more than 100. The same idea finds a word in a dictionary or a name in a sorted list.

**算法：二分查找。** 每次都猜剩下范围的正中间，这样每个回答都让范围减半：100、50、25、13、7、4、2、1。最多猜 7 次，因为 2⁷ = 128 比 100 大。在字典里查词、在排好序的名单里找名字，用的都是这个办法。

### #41 Twisty cube · 扭扭魔方

**Puzzle:** the 2×2×2 colour cube (the pocket cube), with pictures on its faces. Levels start 1, then 2, then 3 twists from solved.

**谜题：** 2×2×2 的彩色魔方（二阶魔方），面上画着图案。关卡从差 1 步开始，然后差 2 步、差 3 步。

**Algorithm: breadth-first search, and God's number.** Holding one corner still, the cube has 3,674,160 positions. A breadth-first search outwards from the solved cube gives every position's distance from solved, and none is more than 11 turns away (counting a half turn as one): 11 is the 2×2×2 cube's "God's number". To undo a scramble, do its twists in reverse order, each one turned the other way.

**算法：广度优先搜索和上帝之数。** 固定住一个角，二阶魔方一共有 3,674,160 种局面。从拼好的魔方出发往外做广度优先搜索，就能知道每个局面离拼好还有几步，而没有哪个局面超过 11 步（转半圈算一步）：11 就是二阶魔方的"上帝之数"。要还原一次打乱，就把转过的步骤按相反的顺序、每一步反着转回去。
