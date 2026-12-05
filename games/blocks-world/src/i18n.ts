/**
 * Every word the game shows or says, in English and 简体中文. In Chinese a
 * `|` marks where a line may wrap so a phrase stays whole; in English it marks
 * a preferred break. It is never shown.
 *
 * On screen it is always "the picture", "✓" and "move": never "goal",
 * "condition" or "plan step".
 */
import { createStrings, getLang } from '@shared/i18n';
import type { Block, Support } from './logic/rules';

const en = {
  title: 'Little Crane',
  docTitle: 'Little Crane · 小吊车',
  langGroup: '语言 / Language',
  moves: 'Moves',
  undo: 'Undo',
  restart: 'Restart',
  hint: 'Hint',
  go: 'Go',
  soundOn: 'Sound: on',
  soundOff: 'Sound: off',
  fullscreenEnter: 'Full screen',
  fullscreenExit: 'Leave full screen',
  sceneAlt:
    'A building site with a crane and {n} blocks. The board on the left shows the tower to build, from the bottom: {list}.',
  sceneAltPlan:
    'A plan level with {n} blocks. The dashed purple frame shows the blocks as you imagine them; the crane waits until you press Go.',
  caption: 'Tap a block, then tap where it goes. Build the tower in the picture!',
  captionHold: 'Now tap where it goes.',
  hint1: 'Think: which block is at the bottom of the picture? Is anything sitting on it?',
  hintOff: 'Lift the {b} off the {u} and put it on the ground.',
  hintOnto: 'Put the {b} on the {t}.',
  hintHoldGround: 'Put it on the ground.',
  hintHoldOnto: 'Put it on the {t}.',
  hintBack: 'Put the {b} back and try another block.',
  oopsTitle: 'It’s stuck!',
  oopsWhy: 'The {t} is sitting on the {b}. The crane can only lift a block with nothing on top.',
  oopsOk: 'OK',
  almostTitle: 'So close?',
  almostWhy: 'The {x} is on the {y}, just like the picture. But the {w} still has to move, and the {x} is in the way!',
  planTitle: 'Plan it, then go!',
  planSay: 'Tap a block, then where it goes. Each move joins your plan below. Press Go and the crane does them all.',
  planStrip: 'Your plan',
  now: 'Now',
  nowLabel: 'Now: how the blocks stand before the plan',
  stepLabel: 'Move {n}: {B} onto {t}',
  moreSteps: '{n} earlier moves',
  laterSteps: '{n} later moves',
  nextSlot: 'The next move goes here',
  missTitle: 'Not the picture yet!',
  missSay: 'Your plan built this. Change the plan and try again.',
  missBack: 'Back to planning',
  winTitle: 'It matches!',
  winSub: 'Your tower looks just like the picture!',
  winUnit: 'moves',
  winUnitOne: 'move',
  winBest: 'That’s the fewest possible!',
  winMore: 'It can be done in {b}. Try again?',
  winFirst: 'Your plan worked first time!',
  starsLabel: '{s} of 3 stars',
  again: 'Play again',
  seeMap: 'See the map',
  next: 'Next level',
  mapTitle: 'Puzzle map',
  mapSub: 'Each little picture is one way the blocks can stand; each line is one crane move. In the middle, everything is on the ground.',
  mapAlt:
    'All {s} ways {n} blocks can stand, joined by crane moves: everything on the ground in the middle, taller stacks further out. Your path took {m} moves; the fewest is {f}.',
  legState: 'One way to stand',
  legPath: 'Your path · {m} moves',
  legPathOne: 'Your path · 1 move',
  legLoop: 'On, then off again',
  legOther: 'Other moves',
  legTick: 'Blocks in the right place',
  back: 'Back',
  startLbl: 'Start',
  finishLbl: 'Finish',
  groundLbl: 'All on the ground',
  loopNote: '{x} went on first,|then had to come off again',
  bR: 'red block',
  bG: 'green block',
  bB: 'blue block',
  bP: 'purple block',
  cR: 'red',
  cG: 'green',
  cB: 'blue',
  cP: 'purple',
  theGround: 'the ground',
  ontoGround: 'the ground',
  ontoBlock: 'the {b}',
  onB: '{B}, on the {u}',
  onG: '{B}, on the ground',
  spotLbl: 'Spot {n}: {list}',
  empty: 'empty',
  listJoin: ', ',
  level: 'Level {l}: {n} blocks.',
  levelPlan: 'Level {l}: {n} blocks. Plan it, then press Go.',
  sayLift: '{B} lifted. Now pick where it goes.',
  sayBack: '{B} put back.',
  sayGround: '{B} onto the ground.',
  sayOnto: '{B} onto the {t}.',
  sayMoves: '{m} moves.',
  sayMovesOne: '1 move.',
  sayInPlace: '{C} is in place.',
  sayClose: 'So close: {w} still has to move.',
  sayTidy: '{B} moved to spot {n}. The picture can’t tell, so it isn’t a move.',
  sayStuck: 'It’s stuck! The {t} is sitting on the {b}.',
  sayEmpty: 'Spot {n} is empty.',
  sayUndo: 'Took back a move. {m}',
  sayRestart: 'Starting again.',
  sayWin: 'It matches! {m} moves, {s} of 3 stars.',
  sayPlanned: 'Planned: {B} onto {t}. {m} in the plan.',
  sayUnplanned: 'Took back a planned move. {m} in the plan.',
  sayPlanFull: 'The plan is full: 12 moves.',
  sayGo: 'Go! The crane follows the plan.',
  sayMiss: 'Not the picture yet. Back to planning, with your plan kept.',
  sayHintOff: 'Hint off.',
};

type Key = keyof typeof en;

const zh: Record<Key, string> = {
  title: '小吊车',
  docTitle: 'Little Crane · 小吊车',
  langGroup: '语言 / Language',
  moves: '步数',
  undo: '退一步',
  restart: '重来',
  hint: '提示',
  go: '出发',
  soundOn: '声音：开',
  soundOff: '声音：关',
  fullscreenEnter: '全屏',
  fullscreenExit: '退出全屏',
  sceneAlt: '工地上有一台吊车和 {n} 块积木。左边的木板上画着要搭的塔，从下往上是：{list}。',
  sceneAltPlan: '计划关：{n} 块积木。紫色的虚线框里是想象中的样子，按“出发”之前，吊车不会动。',
  caption: '点一块积木，再点要放的地方。|照着木板上的图，|搭一座一样的塔！',
  captionHold: '现在点一个地方，|把它放下来。',
  hint1: '想一想：|图里最下面是哪一块？|它上面压着东西吗？',
  hintOff: '把{b}从{u}上面|拿下来，放到地上。',
  hintOnto: '把{b}|放到{t}上面。',
  hintHoldGround: '把它放到地上。',
  hintHoldOnto: '把它放到{t}上面。',
  hintBack: '先把{b}放回去，|换一块试试。',
  oopsTitle: '拿不动！',
  oopsWhy: '{t}压在{b}上面。|吊车只能拿起|上面空着的积木。',
  oopsOk: '知道了',
  almostTitle: '差一点？',
  almostWhy: '{x}已经在{y}上面了，|和图里一样。|可是{w}还得挪，|{x}挡住它了！',
  planTitle: '先想好，再出发！',
  planSay: '点一块积木，再点要放的地方，|每一步都会排进下面的计划。|按“出发”，|吊车就一口气做完。',
  planStrip: '你的计划',
  now: '现在',
  nowLabel: '现在：计划开始前积木的样子',
  stepLabel: '第 {n} 步：{B}放到{t}',
  moreSteps: '前面还有 {n} 步',
  laterSteps: '后面还有 {n} 步',
  nextSlot: '下一步放在这里',
  missTitle: '和图还不一样！',
  missSay: '这是你的计划搭出来的。|改一改计划，再试一次。',
  missBack: '回去改计划',
  winTitle: '一模一样！',
  winSub: '你的塔和图里的一样啦！',
  winUnit: '步',
  winUnitOne: '步',
  winBest: '这是最少的步数！',
  winMore: '最少只要 {b} 步，|再试一次？',
  winFirst: '计划一次就成功了！',
  starsLabel: '3 颗星里得到 {s} 颗',
  again: '再玩一次',
  seeMap: '看看地图',
  next: '下一关',
  mapTitle: '谜题地图',
  mapSub: '每张小图是积木的一种摆法，|每条线是吊车的一步。|最中间是“全都在地上”。',
  mapAlt: '{n} 块积木一共有 {s} 种摆法，用吊车的一步步连起来：中间是全都在地上，越往外叠得越高。你走了 {m} 步，最少要 {f} 步。',
  legState: '一种摆法',
  legPath: '你走的路 · {m} 步',
  legPathOne: '你走的路 · 1 步',
  legLoop: '放上去又拿下来',
  legOther: '别的走法',
  legTick: '放对了的积木',
  back: '返回',
  startLbl: '起点',
  finishLbl: '终点',
  groundLbl: '全都在地上',
  loopNote: '{x}先放上去，|后来又得拿下来',
  bR: '红积木',
  bG: '绿积木',
  bB: '蓝积木',
  bP: '紫积木',
  cR: '红积木',
  cG: '绿积木',
  cB: '蓝积木',
  cP: '紫积木',
  theGround: '地上',
  ontoGround: '地上',
  ontoBlock: '{b}上',
  onB: '{B}，在{u}上面',
  onG: '{B}，在地上',
  spotLbl: '第 {n} 块空地：{list}',
  empty: '空的',
  listJoin: '、',
  level: '第 {l} 关：{n} 块积木。',
  levelPlan: '第 {l} 关：{n} 块积木。先想好，再按“出发”。',
  sayLift: '吊起了{B}。现在选一个地方放下。',
  sayBack: '{B}放回去了。',
  sayGround: '{B}放到地上。',
  sayOnto: '{B}放到{t}上面。',
  sayMoves: '一共 {m} 步。',
  sayMovesOne: '一共 1 步。',
  sayInPlace: '{C}放对了。',
  sayClose: '差一点：{w}还得挪。',
  sayTidy: '{B}挪到了第 {n} 块空地。图看不出区别，所以不算一步。',
  sayStuck: '拿不动！{t}压在{b}上面。',
  sayEmpty: '第 {n} 块空地是空的。',
  sayUndo: '退了一步。{m}',
  sayRestart: '重新开始。',
  sayWin: '一模一样！用了 {m} 步，得到 {s} 颗星。',
  sayPlanned: '排进计划：{B}放到{t}。计划里有 {m} 步。',
  sayUnplanned: '从计划里退了一步。计划里有 {m} 步。',
  sayPlanFull: '计划排满了：12 步。',
  sayGo: '出发！吊车照着计划做。',
  sayMiss: '和图还不一样。回去改计划，计划还在。',
  sayHintOff: '提示关了。',
};

export const strings = createStrings<Key>({ en, zh });
export const { say, raw, setText } = strings;
export type StringKey = Key;

/** "the red block" (without "the"): for cards and labels. */
export function blockName(block: Block): string {
  return say(`b${block}` as Key);
}

/** "red": the colour on its own, for short sentences. */
export function colourName(block: Block): string {
  return say(`c${block}` as Key);
}

/** What a block sits on, as words: "the green block" or "the ground" (without "the" for blocks). */
export function supportName(support: Support): string {
  return support === 'ground' ? say('theGround') : blockName(support);
}

/** Where a move puts a block, for "… onto {t}": "the ground" or "the blue block". */
export function ontoName(support: Support): string {
  return support === 'ground' ? say('ontoGround') : say('ontoBlock', { b: blockName(support) });
}

/** "Red block", with a capital letter where the language has them. */
export function capital(text: string): string {
  return getLang() === 'en' ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** "{m} moves." with the right ending for one. */
export function movesSaid(moves: number): string {
  return moves === 1 ? say('sayMovesOne') : say('sayMoves', { m: moves });
}
