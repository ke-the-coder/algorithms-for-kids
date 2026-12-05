# Choosing the next game

Status: **proposal, for discussion.** Written 2026-11-27. Updated 2026-12-01: the pandas (#30) are won't do, and twelve candidates are held for review (see "Held for review").

River Crossing (农夫过河) is the first game in this repo. This document lists the games that could come next, grouped by the area of computer science each idea comes from (artificial intelligence first, then the rest of a typical CS curriculum), and recommends one.

## Where the ideas come from

River Crossing is a classic state-space search puzzle, the kind introductory AI courses use to teach problem formulation; missionaries and cannibals is its usual companion. Introductory AI covers eight areas, and River Crossing only uses the first idea of one of them:

| Area | Concrete classic examples |
|---|---|
| Agents | the vacuum world; percepts, actions and goals; reflex and goal-based agents |
| Search | the 8-puzzle, missionaries and cannibals, route finding on a road map |
| Games | minimax and alpha-beta trees, Gomoku players |
| Logic | truth tables, the wumpus world, birds and penguins (default reasoning) |
| Planning | the STRIPS blocks world, the Sussman anomaly, a shopping plan |
| Uncertainty | the burglar-alarm network, the umbrella decision, the 4×3 slippery grid world |
| Learning | classification trees, perceptrons and XOR, genetic algorithms |
| Artificial life | Prisoner's Dilemma strategies |

The rest of the CS curriculum is a second source. The areas with the most game material are discrete maths (recursion, numbers), algorithms and data structures (sorting, graphs, dynamic programming, coding), theory of computation (automata), logic and constraint programming (constraints and backtracking), operating and distributed systems (scheduling, deadlock), and clustering (k-means). "Topics checked" near the end lists the areas that gave nothing.

## What River Crossing established

Any next game should keep these, because they are what made River Crossing work:

1. **One idea, found by the child.** The game is built so a 6-to-10-year-old works the lesson out by trying things, not by being told.
2. **Mistakes are cheap.** No game-over screen. A wrong move is shown gently, explained in one sentence, and undone in one tap.
3. **The rules are data, and a solver is the source of truth.** Hints and the post-game map come from a search over the rules, computed from wherever the child is. This is also how the logic is tested.
4. **The state space is small enough to draw.** The "See the map" view (the puzzle as a maze, with the child's route and the shortest one) is the algorithm made visible. A game whose state space can't be drawn needs another way to show its idea.
5. **Production constraints:** tablet first, 2D inline SVG, a single offline HTML file, English and 简体中文, keyboard playable, reduced-motion aware.

## The candidates

Effort is relative to River Crossing (M). "Map?" asks whether the whole state space is small enough to draw for the child. "Best in" says whether the game suits 2D or 3D better; "2D and 3D" below explains the calls.

### Search

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 1 | **Missionaries and cannibals, re-skinned** (e.g. 3 cats and 3 mice) as a River Crossing level<br>传教士与野人（换装版，例如 3 只猫和 3 只老鼠），作为农夫过河的新关卡 | Counting, not just pairs, can make a bank unsafe<br>不只是谁和谁在一起，数量多少也会让河岸变得不安全 | problem formulation, uninformed search | 16 safe, 11 crossings | yes | S, but `Level` can't express "outnumbered" yet | 2D |
| 2 | **Bridge at night** (4 friends, 1 torch, times 1, 2, 5, 10)<br>夜过独木桥（4 个朋友、1 支手电筒，过桥分别要 1、2、5、10 分钟） | The fewest trips is not the quickest; the two slowest should cross together<br>趟数最少不等于最快；最慢的两个人应该一起过 | uniform-cost search (a well-known brain teaser) | small, best 17 min | yes | M | 2D |
| 3 | **Water jugs** (make 4 L with a 3 L and a 5 L jug)<br>倒水问题（用 3 升和 5 升的壶量出 4 升） | Pouring back and forth is a state you can plan through<br>倒来倒去的每一步都是一个状态，可以提前规划 | breadth-first search (a textbook search classic) | 14 reachable, 6 pours | yes | S | 2D |
| 4 | **Sliding picture puzzle** (2×2, then 2×3, then 3×3)<br>滑块拼图（先 2×2，再 2×3，最后 3×3） | "How far is each tile from home?" is a good guess at how far you are from done (a heuristic)<br>“每块离家有多远？”能很好地估计离完成还有多远（启发式） | heuristic search: tiles out of place (h₁) and Manhattan distance (h₂) | 12 / 360 / 181,440 | 2×2 and 2×3 only | M | 2D |
| 5 | **Shortest delivery route** on a map of towns and roads<br>最短送货路线（城镇和道路地图） | Heading straight for the goal (greedy) can cost more than A*'s "distance so far + guess to go"<br>直奔目标（贪心）可能更费路；A* 的“已走的路 + 估计剩下的路”更可靠 | greedy best-first search and A* on a road map | about 20 towns | yes | M | 3D, as mountain routes |
| 6 | **Program the robot vacuum** with if-then rules<br>给扫地机器人编程（用“如果……就……”规则） | An agent is percept → rule → action; a robot that remembers does better<br>智能体就是“感知 → 规则 → 行动”；有记忆的机器人做得更好 | agent types, the vacuum world | 8 | yes | S–M | 2D |

### Games

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 7 | **Take-away against a robot**: take 1 or 2 from a pile, whoever takes the last one wins<br>和机器人玩取石子：每次从一堆里拿 1 个或 2 个，拿到最后一个的人赢 | Think about what the other player will do next; some piles are "magic" to leave behind<br>想想对方下一步会怎么走；有些数量是留给对方的“魔法数” | minimax with a cut-off depth | pile size + 1 | yes, as a number line | S–M | 2D |
| 8 | **Noughts and crosses against a robot that thinks ahead**<br>和会往前看的机器人下井字棋 | Look ahead, block, and build a fork; a perfect player never loses<br>往前看、去堵、做出双杀；完美的玩家永远不会输 | minimax and alpha-beta; tic-tac-toe is the textbook example | 5,478 positions | only the robot's current look-ahead | M | 2D |
| 9 | **Five in a row** on a small board<br>小棋盘五子棋 | Some spots are worth more than others; a heat map of the robot's evaluation shows why<br>有些位置比别的更有价值；机器人估值的热力图能说明原因 | evaluation functions for a Gomoku player | huge | no | M–L | 2D |

### Logic

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 10 | **Treasure cave**: a grid where a breeze means a hole next door and a smell means a sleeping monster next door<br>寻宝山洞：有微风说明旁边有洞，有气味说明旁边睡着怪兽 | What am I *sure* of? Keep only the caves that fit every clue<br>我能确定什么？只保留符合所有线索的山洞 | propositional logic, the wumpus world | a few hundred possible caves | as a gallery of "caves that still fit" | M | 2D |
| 11 | **Birds fly, except…**: sorting cards by rules with exceptions<br>鸟会飞，除了……：按带例外的规则给卡片分类<br>*Held for review* | A general rule can be overruled by a more specific one<br>更具体的规则可以推翻一般的规则 | default reasoning, frames and inheritance | tiny | n/a | S, thin as a game | 2D |

### Planning

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 12 | **Block stacking with a crane**: match the picture<br>用吊车搭积木：照着图搭 | Finishing one goal first can block another; the Sussman level needs you to undo progress<br>先完成一个目标可能会挡住另一个；Sussman 那一关需要拆掉已经搭好的 | STRIPS planning, the Sussman anomaly | 13 (3 blocks), 73 (4 blocks) | yes | M | 2D (3D optional) |
| 13 | **Errand planner**: go to shops and buy a list in as few trips as possible<br>跑腿计划：去几家商店买齐清单，趟数越少越好 | Order matters; some steps must come before others<br>顺序很重要；有些步骤必须先做 | partial-order planning (the shopping example) | small | yes | M | 2D |

### Uncertainty and learning

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 14 | **Icy pond**: steer a penguin that sometimes slides sideways, past a hole, to the fish<br>冰湖：小企鹅有时会往旁边滑，要绕过冰洞找到鱼<br>*Built as Icy Pond (`games/grid-world`), with signposts* | With chancy moves, the safe route can beat the short one<br>每一步都有运气成分时，安全的路线可能比最短的更好 | Markov decision processes, value iteration on the 4×3 world | 11 squares | yes, as "how good is each square" | M | 2D |
| 15 | **Guess the animal in few questions** (a 20-questions game, not a copy of any boxed game)<br>用最少的问题猜动物（“二十个问题”式的游戏，不照搬任何桌游）<br>*Mocked and briefed 2026-12-05 (`games/twenty-questions/`), as Magic Hat · 魔术帽: tricky Magician Fox always keeps the bigger pile, so luck never helps and only an even split is safe* | Good questions split the group in half<br>好问题能把剩下的分成两半 | classification trees and information gain | small | as the question tree | M | 2D |
| 16 | **Teach the robot to sort fruit**<br>教机器人给水果分类<br>*Held for review* | A robot learns from examples by nudging a line; some sortings no straight line can do (XOR)<br>机器人从例子里学习，一点点挪动一条线；有些分法任何直线都做不到（异或） | perceptrons, XOR | continuous | as the moving line | M | 2D; 3D for the XOR level |
| 17 | **Share or keep?** against characters with fixed strategies<br>分享还是独占？对手是策略固定的角色<br>*Held for review* | Copying what the other did last time does well over many rounds<br>玩很多轮时，照着对方上一次的做法去做，效果很好 | the iterated Prisoner's Dilemma | small | as a score table | M; the theme needs care for young children, and it must not copy the existing web explainers on this | 2D |

### From the wider CS curriculum

**Discrete maths**

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 18 | **Tower of Hanoi** (a stack of rings, three poles, never a big ring on a small one)<br>汉诺塔（一叠圆环、三根柱子，大环不能压在小环上） | To move a big tower, first move the smaller tower on top of it out of the way: the same puzzle, one size down (recursion)<br>要搬动大塔，先把上面的小塔挪开：同一个谜题，小了一号（递归） | recurrence relations; also a common logic-programming exercise | 27 (3 rings, 7 moves), 81 (4 rings, 15 moves) | yes, and it is a Sierpiński triangle | S–M | 2D (3D optional) |
| 19 | **Biggest square tiles**: cover a rectangle with the largest squares possible<br>最大的正方形瓷砖：用尽量大的正方形铺满长方形<br>*Held for review* | Cutting off squares again and again finds the size that fits both sides (Euclid's algorithm, the greatest common divisor)<br>一次次切掉正方形，就能找到两条边都能整除的尺寸（辗转相除法，最大公约数） | the Euclidean algorithm | a few steps | as the cut-up rectangle | S, thin | 2D |
| 20 | **Light-up number cards** (cards worth 1, 2, 4, 8, 16, face up or down)<br>会亮的数字卡片（卡片代表 1、2、4、8、16，正面朝上或朝下）<br>*Held for review* | Every number can be made exactly one way (binary)<br>每个数都正好只有一种拼法（二进制） | number bases | 32 | n/a | S, thin | 2D |

**Algorithms and data structures**

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 21 | **Weigh and sort**: put five parcels in order using only a two-pan balance<br>称重排序：只用天平给五个包裹排好顺序<br>*Mocked and briefed 2026-12-05 (`games/weigh-and-sort/`), as Balloon Post · 气球邮局: tricky Magpie always tips the scale the way that leaves more orders, so luck never helps and only an even split is safe; against her the famous sorts take 8 to 10 weighings, and merge insertion takes 7. The brief adds levels of three and four parcels before the five* | Each weighing is precious; a clever order of weighings needs fewer (at least 7 for five parcels)<br>每称一次都很宝贵；聪明的称法用的次数更少（五个包裹至少称 7 次） | comparison sorting (bubble, insertion, mergesort) | 120 orders | as "orders still possible" | M | 2D |
| 22 | **Train yard**: reorder carriages using one dead-end siding<br>火车调度场：用一条尽头岔道给车厢重新排序 | A siding is a stack (last in, first out), so some orders are impossible (5 of 6 orders for 3 carriages, 14 of 24 for 4)<br>岔道就是栈（后进先出），所以有些顺序排不出来（3 节车厢的 6 种顺序能排出 5 种，4 节的 24 种能排出 14 种） | stacks; bracket matching | small | yes | M | 2D |
| 23 | **Bridges between islands**: connect every island as cheaply as possible<br>岛屿之间的桥：用最少的钱把所有岛连起来<br>*Built as Island Hop (`games/minimum-spanning-tree`), with the ropes brought one at a time* | Always build the cheapest bridge that doesn't close a loop; here greedy is provably best<br>总是先建不会围成圈的最便宜的桥；这里贪心一定是最好的 | minimum spanning trees and union-find; Prim's algorithm | a dozen bridges | as the chosen bridges | M | 2D |
| 24 | **Water to the village**: pipes of different widths from the lake<br>把水引到村子：从湖边接来粗细不同的水管 | How much gets through is set by the narrowest cut (max flow, min cut)<br>能流过多少水，由最窄的那一刀决定（最大流、最小割） | maximum flow and minimum cut | small | as the pipe network | M–L, for ages 9–10 | 2D |
| 25 | **Coin purse**: pay an exact price with the fewest coins<br>零钱包：用最少的硬币正好付清 | Grabbing the biggest coin works for real money but not for odd coins (with 1, 3 and 4, paying 6 greedily takes 3 coins; 3 + 3 takes 2), so you need to remember the best answer for smaller prices (dynamic programming)<br>先拿最大的硬币，对真钱管用，对奇怪的硬币不管用（面值 1、3、4 付 6，贪心要 3 枚，3 + 3 只要 2 枚），所以要记住更小金额的最佳答案（动态规划） | dynamic programming versus greedy | a table | as the filled-in table | S–M | 2D |
| 26 | **Postman's round**: visit every house and come home by the shortest loop<br>邮递员的路线：走遍每户人家再回家，路线越短越好 | Trying every order explodes quickly; good guesses and small improvements help<br>每种顺序都试一遍，数量会飞快变大；好的猜测加上一点点改进会有帮助 | the travelling salesman: dynamic programming, local search | 4!–6! orders | for small towns | M | 2D |
| 27 | **Beep code**: give letters codes of short and long beeps<br>嘀嗒密码：用长短嘀声给字母编码<br>*Held for review* | Common letters should get short codes, and the trick is to keep joining the two rarest (Huffman)<br>常用的字母应该用短码；诀窍是不断把最少用的两个合在一起（哈夫曼编码） | Huffman coding | n/a | as the code tree | M | 2D |

**Theory and logic programming**

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 28 | **Four dragons**: place 4 dragons on a 4×4 board so no two share a row, column or diagonal<br>四条龙：在 4×4 棋盘上放 4 条龙，任意两条不在同一行、同一列或同一斜线上 | Cross out what a choice rules out, and when you're stuck go back to your last choice (constraint propagation and backtracking)<br>划掉一个选择排除掉的格子；走投无路时回到上一个选择（约束传播与回溯） | N-queens in constraint logic programming; exhaustive search | 2 solutions on 4×4, 10 on 5×5 | as the backtracking tree | M | 2D |
| 29 | **Magic gate**: a gate that opens only for the right pattern of coloured tiles, drawn as rooms and arrows<br>魔法门：只有正确的彩色地砖顺序才能打开，画成房间和箭头 | A machine with a few rooms can remember just enough (finite automata); kids build one to match examples<br>只要几个房间，机器就能记住刚好够用的东西（有限自动机）；孩子照着例子自己搭一台 | finite automata, Moore and Mealy machines | a few rooms | the machine is the map | M | 2D |

**Systems**

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 30 | **Five pandas, five chopsticks** (dining philosophers)<br>五只熊猫、五根筷子（哲学家就餐问题） | If every panda grabs the left chopstick first, everyone can get stuck; a simple numbering rule makes that impossible<br>如果每只熊猫都先拿左边的筷子，大家可能一起卡住；一条简单的编号规则让这种事不可能发生 | dining philosophers, deadlock, the resource-hierarchy solution | 82 with one deadlock; 70 with the numbering rule and none | yes | M | 2D |
| 31 | **The lift**: pick people up and drop them off on a tall building<br>电梯：在高楼里接人送人<br>*Held for review* | Sweeping up then down beats always going to the nearest call (SCAN, the elevator algorithm)<br>先一路往上再一路往下，比总去最近的呼叫更好（SCAN，电梯算法） | disk scheduling | small | as the lift's path over time | M | 2D |
| 32 | **Lunch queue**: in what order should the cook serve orders?<br>午餐排队：厨师应该按什么顺序做菜？<br>*Held for review* | Quick orders first makes the average wait shortest (shortest job first)<br>先做快的，平均等待时间最短（短作业优先） | scheduling policies | n! orders | as a waiting-time chart | S | 2D |
| 33 | **Light the lamp**: wire switches through AND, OR and NOT gates<br>点亮台灯：用与、或、非门连接开关<br>*Built as Light the Lamp (`games/logic-gates`), in five rooms of Mimi the mouse's house* | Simple gates combine into anything, even adding numbers<br>简单的门组合起来什么都能做，连加法都行 | logic gates and combinational circuits | small | the circuit is the map | M | 2D |
| 34 | **Parity card trick**: flip one card in a grid and the computer finds which<br>奇偶卡片魔术：翻动方阵里的一张卡片，电脑能找出是哪一张<br>*Held for review* | An extra "make it even" card in each row and column catches a single change<br>每行每列多放一张“凑成偶数”的卡片，就能发现一处改动 | error detection (parity) | n/a | n/a | S, thin | 2D |

**Clustering, project planning and programming paradigms**

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 35 | **Campfires**: place 3 campfires in a field of campers; everyone walks to the nearest fire, then each fire moves to the middle of its group, and again<br>篝火：在露营的人群里放 3 堆篝火；每人走向最近的篝火，然后每堆篝火移到自己那群人的中间，再重复<br>*Held for review* | Repeating "join the nearest, move to the middle" settles into groups, but where you start changes where you end up<br>反复“去最近的、移到中间”，人群自己就分好了组；但从哪里开始，会影响最后分成什么样 | k-means clustering and the effect of its starting points | continuous | as rounds of the fires moving | M | 2D |
| 36 | **Picnic prep**: jobs with times (wash fruit, make sandwiches, pack the bag), some must wait for others, with one or two helpers<br>野餐准备：每件事要花时间（洗水果、做三明治、装包），有些要等别的做完，有一两个帮手 | The longest chain of waiting jobs decides how soon you can leave (critical path)<br>最长的那条等待链决定了最早什么时候能出发（关键路径） | project networks and the critical path; topological order; `make` | small | as the job network | M | 2D |
| 37 | **Pack the suitcases**: fit toys of different sizes into as few cases as possible<br>装行李箱：把大小不同的玩具装进尽量少的箱子 | Putting the biggest things in first usually works well (first-fit decreasing), but not always perfectly<br>先放最大的东西通常效果不错（首次适应递减），但不一定最好 | bin packing in logic programming | small | as the packings tried | M | 2D |
| 38 | **The snack bag**: the tastiest snacks that fit under a weight limit<br>零食袋：在重量限制内装最好吃的零食 | Taking the tastiest first can go wrong; checking "best for each smaller bag" doesn't (knapsack)<br>先拿最好吃的可能会出错；算出“每个更小的袋子最好装什么”就不会（背包问题） | the knapsack problem in constraint logic programming; dynamic programming | a table | as the filled-in table | S–M | 2D |
| 39 | **Black Hole patience**: clear the table by playing cards one higher or one lower than the top card<br>黑洞接龙：打出比顶牌大一或小一的牌，把桌面清空 | Some choices lead to dead ends many moves later; a solver can tell whether a deal can be won at all<br>有些选择要很多步以后才走进死胡同；求解器能判断一副牌到底能不能赢 | search in functional programming (a Black Hole solver) | large, but searchable | as the moves still possible | M; needs only counting by ±1, so it suits younger players | 2D |
| 40 | **Higher or lower**: find the hidden number, or the toy behind one of 100 doors<br>猜大小：找出藏起来的数，或者 100 扇门里哪扇后面有玩具 | Always asking about the middle halves what's left, so 7 questions are enough for 100<br>每次问中间那个，剩下的就少一半，所以 100 个只要问 7 次 | binary search | 100 | as the shrinking range | S, thin alone; a good mini-game for the hub | 2D |

**Added as a 3D candidate**

Not from the areas above; it is here because it is the one puzzle on the list that only exists in 3D.

| # | Game | The child's discovery | Topic | States | Map? | Effort | Best in |
|---|---|---|---|---|---|---|---|
| 41 | **Twisty cube**: a 2×2×2 colour cube (a generic one, with pictures on the faces, not a copy of the branded toy), starting 1, then 2, then 3 twists from solved<br>扭扭魔方：2×2×2 的彩色方块（用图案装饰的通用方块，不照搬品牌玩具），从差 1 步、2 步、3 步开始<br>*Mocked and briefed 2026-12-05 (`games/twisty-cube/`), as Twisty Cube · 扭扭魔方: Patch the kitten twists a picture cube three times and the child undoes the twists last-first, with a warmer/colder meter; in the secret level the twists are hidden and only the meter (a breadth-first search over all 3,674,160 positions) knows the way back* | To undo a scramble, reverse the twists in reverse order; a solver knows how far every position is from solved<br>要还原，就把转过的步骤倒过来、反着做；求解器知道每个状态离还原还有几步 | search, and "God's number" for the cube | 3,674,160; every position within 11 turns; 9 are 1 twist away, 54 two, 321 three | no; a "warmer/colder" meter instead | M–L | 3D |

### Held for review

Added 2026-12-01, after the pandas (#30) mock turned out to be more demo than game. The candidates marked *Held for review* above carry a high risk of the same problem: the child mostly watches, the lesson only shows over many runs or as an average, or a fixed procedure (or the obvious move) always wins. They are not dropped, but they come after every other candidate, and each needs more planning before a brief is written: a clear answer to "what does the child decide, and how can that go wrong?", and a mock that is fun to play.

| # | Game | Why it is held |
|---|---|---|
| 14 | Icy pond | The lesson (the safe way beats the short way) is an average, and one crossing is mostly luck: on the first level the two ways splash 1.4% and 2.7% of the time. **Redesigned 2026-12-01** (`games/grid-world/`): the child puts up signposts and ten chicks follow them at once, so one run shows the average; a seal and a seagull make both the splashes and the long way cost fish. **Built 2026-12-05** as Icy Pond · 滑滑冰湖, from that redesign, so it is no longer held. |
| 35 | Campfires | The child places the fires, then watches rounds. "Where you start changes where you end up" only shows across several runs. |
| 17 | Share or keep? | "Copying the other player does well" only holds over many rounds against many strategies; one game shows who you happened to meet. |
| 31 | The lift | "Sweeping beats nearest call" is an average over many calls; steering one run is busywork. |
| 32 | Lunch queue | One choice of order, then a chart; once "quick ones first" is seen, there is nothing left to play. |
| 16 | Teach the robot to sort fruit | The robot does the learning; the child feeds it examples and watches. |
| 23 | Bridges between islands | "Always the cheapest bridge" is provably best, so the obvious move always wins. **Redesign mocked 2026-12-05** (`games/minimum-spanning-tree/`, as Island Hop · 小岛串门): Captain Otter brings the ropes one at a time in a jumbled order and the child builds or lets go of each, so "cheapest first" is not on offer. The question becomes "can these two islands be joined by ropes already built, or by cheaper ropes still to come?", which is exactly the test for a rope in the cheapest network. On the mock's level the easy rules fail: building every rope that doesn't close a loop spends 26 shells against the best 23, and building only the cheap ones (5 or less) cuts Lighthouse Rock off. The map then shows that in price order the rule shrinks to "build unless it closes a loop" (Kruskal), with Prim as a second view. A build brief (`minimum-spanning-tree-build-prompt.md`, 2026-12-05) adds three levels: cheapest first, where "build it unless it closes a loop" is exactly right; most expensive first, where "let it go unless it's the last way" is; and a bigger jumbled bonus. The mock was played and judged fun. **Built 2026-12-05** as Island Hop · 小岛串门, from that brief, so it is no longer held. |
| 27 | Beep code | "Keep joining the two rarest" is a procedure to carry out, not a choice. |
| 19 | Biggest square tiles | A fixed procedure; already thin. |
| 34 | Parity card trick | A trick to watch, not a game. |
| 11 | Birds fly, except… | Sorting cards by rules is closer to a worksheet. |
| 20 | Light-up number cards | One fact to find; already thin. |

## The short list

Nine candidates stand out once the River Crossing checklist is applied: five from AI and four from the wider curriculum. They are compared below.

### A. Take-away against a robot (#7): a new idea, a small build

A row of acorns (or berries, or shells). The child and a small robot take turns taking 1 or 2; whoever takes the last one wins. The robot is the AI opponent, and it thinks out loud.

- **What the child discovers:** the other player moves too, so the right question is "what will I leave them?". With 1 or 2 per turn, leaving a multiple of 3 always wins. The child can find that rule and then beat the robot every time, which is a much better feeling than drawing at noughts and crosses forever.
- **The algorithm:** minimax. The robot's difficulty is its **look-ahead depth**, a cut-off on the search: "sees 1 move ahead", "sees 2 moves ahead", "sees to the end". For grown-ups, a "how the robot thinks" view can draw its actual look-ahead tree with MAX and MIN values, and grey out what alpha-beta pruning would skip.
- **The map:** the state space is just the pile size, so the map is a row of stepping stones from N to 0, each marked "safe to leave for the robot" or not, with the moves of the game drawn as hops. It is the minimax value of every position, worked backwards from the end, which is the lesson in one picture.
- **Hints:** first a question ("How many will the robot have after your turn?"), then the move ("Take 2, and leave 6").
- **The wrong move:** leaving the robot a "magic" pile. Against a robot that sees to the end, a thought bubble says something like "I can win from here!". The child can take the move back, as with Undo in River Crossing, and the post-game map shows where the game turned.
- **Levels as data:** `{ pile: 10, take: [1, 2], lastWins: true }`, then take 1–3 from 15 (magic piles are multiples of 4), then take 1, 3 or 4 (magic piles are 0 and 2 more than a multiple of 7, a pattern you need the map to see), and a "whoever takes the last one loses" variant. Who moves first is a choice too, and choosing to go second is sometimes the winning move.
- **Cost:** small art (one row of objects, two characters), a tiny solver, no scene geometry like the river. Most of the effort goes into the robot's personality and the map.
- **Risk:** it is a thin game for a 10-year-old once the trick is found. Levels with other take-sets, and the robot's thinking view, are what keep it going. Noughts and crosses (#8) can come later as a second board reusing the same minimax module.

### B. Block stacking with a crane (#12): the closest relative of River Crossing

Coloured blocks on a table and a crane that moves one top block at a time. Each level shows a target tower.

- **What the child discovers:** goals can get in each other's way. In the Sussman anomaly (start: C on A, B on its own; goal: A on B on C), doing either half of the goal first means taking it apart again later. The shortest plan is 3 moves.
- **The algorithm:** STRIPS planning, solved with the same breadth-first search as River Crossing. Three blocks have 13 arrangements and four have 73, so the map is drawable.
- **For:** a textbook planning example; the solver, hints and map ideas carry over almost unchanged, which would also justify a shared search package.
- **Against:** its lesson ("sometimes undo progress to get forward") is River Crossing's lesson again. Better as game 3 than game 2.

### C. Sliding picture puzzle (#4): heuristics

- **What the child discovers:** a quick guess at "how far am I from done" (tiles out of place, or how far each tile is from home) helps choose a move. A "warmer/colder" meter makes the guess visible.
- **For:** a familiar toy; teaches A*, which River Crossing doesn't. The 2×3 board (360 positions, at most 21 moves) is small enough to map. There is a nice adult detail too: half of all 8-puzzle starting positions can't be solved, because of tile parity.
- **Against:** 3×3 is hard for 6-year-olds even with hints, and the full 3×3 space can't be drawn, so the map lesson only works on small boards. It also competes with many existing slider apps.

### D. Treasure cave (#10): logic

- **What the child discovers:** the difference between "might be" and "must be". Each clue rules out some possible caves; a square is safe only when it is safe in every cave that still fits.
- **For:** a different kind of thinking (deduction) from everything else on the list, straight from the logic part of AI. "Caves that still fit" is a truth table of models drawn as pictures, which is entailment by model checking.
- **Against:** to a child it can look like Minesweeper with a story, and generating fair levels with a guaranteed safe route takes real design work. For ages 8 to 10 rather than 6 to 10.

### E. Guess the animal (#15): learning

- **What the child discovers:** a question that splits the cards in half finds the animal fastest; "Is it a cat?" usually wastes a turn.
- **For:** plays well with a parent; the decision tree it builds is a good map; it bridges to binary search.
- **Against:** information gain needs a lot of card art, and the "AI" angle (the robot builds the best question tree) is a step removed from what the child does.
- **Status (2026-12-05): mocked, and a brief written.** `games/twenty-questions/docs/ui-mock.html` (Magic Hat · 魔术帽) tries an answer to both points against. Eight animals are enough art: the same pictures appear on the cards, in Fox's thought bubble and on the map. Magician Fox doesn't really commit to a card: she keeps every card that fits her answers and always answers so that the bigger pile stays, though she never fibs. So a game is never luck, and the score shows how good the questions were. Of the first questions only "Stripes?" and "Four legs?" keep the game to three questions, the fewest, while "Is it the zebra?" leaves seven cards. The map then grows the question tree the way decision-tree learning (ID3) does, by the "split it evenly" rule the child has just been using, so the AI angle is the child's own rule. It needs playing to judge whether a tricky Fox feels fair to a six-year-old. A build brief (`twenty-questions-build-prompt.md`, 2026-12-05) adds a level of four animals (two questions) and one of sixteen (four), so each level adds one question and doubles the animals. Among the sixteen, only "Wings?" splits all of them evenly, and the two new questions, "Feathers?" and "Fins?", only help further down. Fox's full ties go either way at random, and the map's "Your questions" view tells her secret: she never picked a card.

### F. Tower of Hanoi (#18): recursion, with the best map of all

- **What the child discovers:** a big tower moves the same way a small one does. To move 3 rings, move the top 2 out of the way, move the big one, and move the 2 back on top. Levels go 2 rings (3 moves), 3 rings (7), 4 rings (15), and the child can predict the next number.
- **For:** the state space is tiny (27 positions for 3 rings, 81 for 4), so River Crossing's breadth-first search, hints and map carry over directly. Drawn with the usual layout, the map is a Sierpiński triangle: a picture of recursion made by the child's own moves. The rules are one line, so even 6-year-olds can start. The wrong move (a big ring on a small one) is easy to show gently.
- **Against:** very well known, and existing apps are everywhere. The charm and the map have to be what makes this one worth playing.

### G. Five pandas, five chopsticks (#30): deadlock

- **What the child discovers:** if each panda picks up the chopstick on its left first, they can all end up holding one and waiting forever. Numbering the chopsticks and always taking the smaller number first makes that impossible.
- **For:** a completely different idea from everything else here (several actors sharing things), it uses the classic resource-hierarchy solution, and it is funny (five hungry pandas glaring at each other). The state space is small: 82 states with exactly one deadlock, or 70 with the numbering rule and none, so the map can show the single dead end and then show it gone.
- **Against:** the child controls several pandas, or watches them act on their own, which is a new interaction model for the repo. It needs a mock before committing to it.
- **Status (2026-12-01): won't do.** The UI mock in `games/dining-philosophers/docs/ui-mock.html` felt more like a demo than a game: not much fun to play. The mock is kept for reference, but the game won't be built.

### H. Four dragons (#28): constraints and backtracking

- **What the child discovers:** a dragon "guards" its row, column and diagonals; marking the guarded squares shows where the next one can't go, and when nowhere is left you go back to your last choice.
- **For:** a satisfying puzzle on 4×4 (2 solutions) and 5×5 (10). The backtracking tree is small enough to be the map. Ties to constraint logic programming.
- **Against:** a single puzzle per board size, so it needs more board sizes or obstacles for replay value, and the queens puzzle is familiar to adults.

### I. Campfires (#35): k-means, as a game

- **What the child discovers:** a simple rule repeated ("everyone goes to the nearest fire, then each fire moves to the middle of its campers") sorts a crowd into groups by itself. Then the twist: start the fires in different places and you can end up with different, worse groups.
- **For:** there are several well-known ways to choose the starting points (random, median-cut tree, maximal cover, minimal spanning tree, hierarchical partitioning), and those can become "helpers" who suggest where to put the fires. It also introduces machine learning without labels, which nothing else on the list does.
- **Against:** the space is continuous, so there is no state map or exact solver in River Crossing's sense; "how good are the groups" (total walking distance) has to stand in for it. Dragging fires and watching rounds suits 8-to-10-year-olds better than 6-year-olds.
- **Status (2026-12-01): held for review.** The child mostly watches the rounds, and the lesson only shows across several runs, the same problem the pandas mock had. It needs more planning (see "Held for review") and drops below the other later options.

## Recommendation

**Build A, the take-away game against a robot, next.** Then F (Tower of Hanoi) as game 3. Hold B (block stacking) as a strong later option, and choose among C, D and H after that. (Later changes: G, the pandas, was marked won't do, and I, campfires, is held for review with the other candidates listed under "Held for review", which come last.)

Reasons:

1. **It teaches a new idea.** Search over states is done. Minimax, "the other side thinks too", is the next big idea in AI after search, and it is new to the child, where B repeats River Crossing's lesson. Of the wider-curriculum candidates, only F and G are as strong, and both are better after the repo has a second game (see point 5).
2. **Every River Crossing principle carries over.** The rules are data (pile size, allowed takes, who wins on the last one). A solver is the source of truth for hints, the robot and the map. The state space is tiny, so the map is complete and exact. Wrong moves are explained and can be undone.
3. **It is replayable.** River Crossing is solved once. A game against a robot, with levels and a choice of who goes first, gets played again, and beating the robot that "sees to the end" is a real achievement.
4. **It keeps game 2 small, and game 2 is a big step for the repo.** Per [repo-structure.md](repo-structure.md), the second game triggers the move into `games/` and the first code moved into `shared/` (DOM helpers, motion, then as much of i18n, audio and styles as it needs). A small game keeps that restructuring easy to review, and it shows which parts of the River Crossing UI are really shared.
5. **It sets up later games.** The minimax module is reused by noughts and crosses (#8), and five in a row (#9) can follow with a Gomoku evaluation function. F (Tower of Hanoi) then reuses River Crossing's breadth-first search and map, which is the moment the repo plan names for a shared search package. That is why F comes third rather than second: it is most valuable as the game that proves the search and map code can be shared.

Why F before B for game 3: both reuse the breadth-first search and the map, but F teaches a new idea (recursion) while B repeats River Crossing's "go backwards to go forwards". F also has the cheaper art and the more striking map.

## 2D and 3D

River Crossing is 2D because its state is "which bank is each thing on": a third dimension added camera, asset and performance work without teaching anything. The same test applies here: **a game earns 3D only when the third dimension is part of the puzzle or the lesson.** By that test almost every candidate is 2D, including all three of the top picks (take-away, Tower of Hanoi, the pandas). Their states are a number, rings on poles and chopsticks round a table, and their maps are flat pictures.

Where 3D does earn its place:

- **Twisty cube (#41), 3D.** The puzzle can't be drawn flat. It is hard for 6-year-olds beyond a few twists, and twisting a cube by touch on a tablet needs careful control design. *Mocked 2026-12-05 in plain SVG, not three.js: a fixed corner view with mirrors that show the three hidden faces; only the three layers in view turn (the far corner stays put), each by a pair of buttons or a swipe on the cube.*
- **Mountain routes (#5 in 3D).** Towns on hilly terrain, where climbing costs extra. The straight-line guess points over the mountain while the cheap road goes round it, which is exactly why greedy search loses to A*. The child just taps the next town, under a fixed camera. Of the 3D options, this one suits ages 7–10 best.
- **Lift the fruit (#16's XOR level).** Fruit that no straight line on the table can separate can be split by a flat sheet once some is lifted into the air. This is adding a dimension to make data separable, which only 3D can show. For ages 9–10 and the adult beside them.

Natural in 3D but optional: **block stacking (#12)** and **Tower of Hanoi (#18)**. Both are physical toys whose shapes can be built in code (cubes, cylinders), so a 3D version would still fit the single-file build. 3D is decoration for them, though: a side view shows sizes and stacks more clearly, gives bigger tap targets, and their maps are flat either way. Either one is a low-risk way to try out the 3D build setup once its 2D logic exists, because then only the drawing changes.

Recommendation: keep games 2–4 in 2D. If the series gets a 3D game, make it mountain routes for this age group, or the twisty cube for older players, after games 2 and 3. That way the 3D pipeline (three.js, a fixed camera, testing on older school tablets, as [repo-structure.md](repo-structure.md) asks) arrives on its own, not mixed in with the repo restructure.

## To settle before writing the build brief

These are the calls that shape the brief and the mock:

1. **Theme and characters.** A child and a friendly robot taking acorns, berries or shells, or two animals? The robot suits a series about algorithms and AI, but it needs to be charming rather than cold, and the wolf already covers "cheeky".
2. **Who wins on the last object.** "Whoever takes the last one wins" is easier to explain; "whoever takes the last one loses" (the classic misère form) could be a later level.
3. **How the robot's strength is chosen.** A per-level look-ahead depth set by us, or a visible "how far the robot looks" dial the child can turn up once they win?
4. **How much of the minimax tree to show,** and to whom: only on the adult map view, or as the robot's thought bubbles during play?
5. **Whether noughts and crosses goes in this game as a second board,** or becomes its own game later. My suggestion: later, so game 2 stays small.

## Next steps

1. Apply steps 2 and 3 of [repo-structure.md](repo-structure.md) (move River Crossing into `games/`, create `packages/build` and the first `kit` pieces) as their own commits, before the new game starts.
2. Settle the questions above, then write `games/<slug>/docs/<slug>-build-prompt.md` in the same shape as River Crossing's brief, including the mock it builds from.
3. Add the concept roadmap to root `docs/`: the candidate tables above, with each topic and idea mapped to the game that covers it.

## Topics checked

Every area below was searched for game ideas.

| Area | Candidates |
|---|---|
| Artificial intelligence | #1–17 |
| Discrete maths | #18–20, #24 (network flow) |
| Computer systems and logic circuits | #20, #33 |
| Programming fundamentals | #40 |
| Algorithms and data structures | #21–28, #36, #38, #40 |
| Networks and data communications | #34 |
| Theory of computation | #22, #29 |
| Operating, parallel and distributed systems | #30–32 |
| System tools | #36 (`make`); regular expressions are covered by #29 |
| Programming paradigms (functional and logic) | #28, #37–39 |
| Clustering | #35 |
| Project management | #36 |
| Statistics and forecasting | none: nothing game-shaped beyond the probability already in AI |
| Databases | none: its concurrency topic (lost updates, locking) is closer to #30 than a game of its own |
| Multimedia and the web | none: it is about how pages are built (HCI, JavaScript, animation, sound), which matters for building the games, not for what they teach |
| Software engineering, systems analysis, design and documentation | none: process, analysis, design patterns and management, with no algorithms to teach |

## Notes on the numbers

The state counts and shortest solutions in this document were checked with a breadth-first search script: missionaries and cannibals (16 safe states, 11 crossings), water jugs (6 pours), blocks world (13 and 73 arrangements, Sussman in 3 moves), sliding puzzles (12, 360 and 181,440 positions, at most 6, 21 and 31 moves), noughts and crosses (5,478 positions), the bridge (17 minutes), the take-away "magic" piles (multiples of 3 for takes of 1–2, multiples of 4 for 1–3, and 0, 2, 7, 9, 14, 16, … for takes of 1, 3 or 4), Tower of Hanoi (9, 27 and 81 positions; 3, 7 and 15 moves), queens (2, 10 and 4 solutions on 4×4, 5×5 and 6×6), the train-yard siding (5 of 6, 14 of 24 and 42 of 120 orders), the coin purse (6 from 1, 3 and 4: greedy 3 coins, best 2), and the five pandas (82 states and one deadlock when everyone takes the left chopstick first; 70 and none with the numbering rule). The pandas model treats picking up one chopstick, and eating then putting both down, as single steps. The 2×2×2 cube was checked the same way, over every position with one corner held fixed: 3,674,160 positions, none more than 11 turns from solved (counting a half turn as one), and 1, 9, 54 and 321 positions at 0, 1, 2 and 3 turns.
