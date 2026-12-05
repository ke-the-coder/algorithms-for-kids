/**
 * Every word the game shows or says, in English and 简体中文, starting from the
 * approved mock. A `|` marks where a line may wrap so a phrase stays whole; it
 * is never shown. `{a}` is a friend: their little head in a ring of their
 * colour in cards and captions, their name in plain text. `{dir}` is a
 * direction word; amounts arrive already worded ("2 slides", "2 步").
 *
 * On screen it is "friends", "spots", "footprints", "slides", "the quickest
 * way" and "the map": never "search", "algorithm", "heuristic", "Manhattan",
 * "A*", "optimal", "state", "tile" or "move"; nor 搜索, 算法, 启发, 曼哈顿, 方块
 * or 状态.
 */
import { createStrings, getLang } from '@shared/i18n';
import type { FriendId, Level } from './logic/levels';
import type { Dir } from './logic/rules';

const en = {
  title: 'Say Cheese!',
  docTitle: 'Say Cheese! · 拍全家福',
  langGroup: '语言 / Language',
  fpLbl: 'Footprints',
  slLbl: 'Slides',
  undo: 'Undo',
  restart: 'Restart',
  hint: 'Hint',
  album: 'Album',
  soundOn: 'Sound: on',
  soundOff: 'Sound: off',
  fullscreenEnter: 'Full screen',
  fullscreenExit: 'Leave full screen',
  counterAria: '{f} left, {s} so far',
  sceneAlt:
    'A wooden picture frame stands on the grass, divided into {r} rows and {c} columns. {n} friends stand one to a square, and one square is empty. On the left, Owl the photographer waits by the camera; on the right, an easel holds the photo to take.',
  capStart: 'Tap a friend next to the empty spot to slide them in. Get everyone into their own spot for the photo!',
  capCloser: '{a} is one step closer to their spot: one footprint fewer!',
  capAway: '{a} stepped away from their spot: one more footprint.',
  capHome: '{a} is in their spot!',
  capStuck: 'Every slide from here adds a footprint… Who could make way?',
  capFar: 'Only a friend next to the empty spot can slide into it.',
  capDone: 'Everyone’s in place! Owl sets the timer…',
  capCheese: 'One, two, three… cheese!',
  hint1Look: 'Think: which slide takes a footprint away?',
  hint1Stuck: 'Think: every slide here adds a footprint. Who could step aside now and come back later?',
  hint1Trap: 'Think: the slide that takes a footprint away isn’t always the best one. Is someone in the others’ way?',
  hintMove: 'Slide {a} {dir}.',
  hintAside: 'Let {a} make way for now: slide {dir}.',
  dir_left: 'left',
  dir_right: 'right',
  dir_up: 'up',
  dir_down: 'down',
  oopsT: 'Can’t jump!',
  oopsP: 'Only a friend next to the empty spot can slide into it.',
  oopsOk: 'OK',
  betterT: 'Even better?',
  betterP: 'What a lovely photo! But {aw} went away from the spots. I know a way with {ss} fewer. Can you find it?',
  betterYou: 'Your way',
  betterMe: 'My way',
  betterAgain: 'Try again',
  betterKeep: 'Keep this photo',
  winT: 'Say cheese!',
  winP: 'Everyone is in place for the photo.',
  winUnit: 'slides',
  winBest: 'That’s the quickest way!',
  winMore: 'The quickest way takes {b} slides. Try again?',
  again: 'Play again',
  seeMap: 'See the map',
  next: 'Next level',
  mapTitle: 'Puzzle map',
  mapSubPic: 'Each little picture is one way the friends can stand: {N} in all. Further right is closer to the photo.',
  mapSubDot: 'Each dot is one way the friends can stand: {N} in all. Further right is closer to the photo.',
  mapSubSome: 'Each dot is one way the friends can stand. Here are {n} of the {N}. Further right is closer to the photo.',
  mapSubBig: 'On this level the friends can stand {N} ways: too many to draw. These are the ones Owl looked at.',
  mapSubBest: 'At the start there were {f} footprints, so it takes at least {f} slides. Your way is the quickest: {b} slides.',
  mapSubDiff: 'At the start there were {f} footprints, so it takes at least {f} slides. You took {u}; the quickest takes {b}.',
  mapAlt:
    'Ways the friends can stand, in columns by how many slides they are from the photo. The orange route is yours ({u} slides), the green route is the quickest ({b} slides), and the purple dots are the ones Owl looked at to find it.',
  legYou: 'Your way',
  legBest: 'Quickest',
  legBoth: 'Your way is the quickest',
  srchT: 'To find the quickest way, how many ways did Owl look at?',
  srchFoot: 'counting footprints',
  srchHome: 'counting friends not in place',
  srchNone: 'no counting at all',
  startLbl: 'Start',
  photoLbl: 'Photo!',
  back: 'Back',
  levelsTitle: 'Photo album',
  levelsSub: 'Every page is a photo to take.',
  lvBonus: 'Bonus',
  lvLocked: 'Finish level {n} first.',
  lvStars: '{s} stars',
  lvStar1: '1 star',
  lvNoStars: 'not taken yet',
  lvLabel: 'Level {n}: {name}. {r} by {c}, {f} footprints at the start. {stars}',
  backGame: 'Back to the game',
  lvthree: 'Three friends',
  lvpicnic: 'Picnic photo',
  lvmakeway: 'Make way',
  lvpond: 'By the pond',
  lvclass: 'Big group photo',
  bunny: 'Bunny',
  fox: 'Fox',
  bear: 'Bear',
  frog: 'Frog',
  duck: 'Duck',
  cat: 'Cat',
  pig: 'Pig',
  penguin: 'Penguin',
  owl: 'Owl',
  tileLbl: '{name}, row {r}, column {c}: {k} from their spot',
  tileHome: '{name}, row {r}, column {c}: in their spot',
  tileCan: ', can slide {dir}',
  gapLbl: 'Empty spot, row {r}, column {c}',
  sayCloser: '{a} slid {dir}: one footprint fewer. {f} left.',
  sayAway: '{a} slid {dir}: one more footprint. {f} left.',
  sayWin: 'Everyone is in place! Say cheese! {n} slides: that’s the quickest way!',
  sayBetter: 'Everyone is in place in {n} slides. Owl knows a way with {m} fewer.',
  sayKept: 'You kept the photo: {n} slides. The quickest way takes {b}.',
  sayLevel: 'Level {n}: {name}.',
  sayUndo: 'Took back a slide. {f} left.',
  sayRestart: 'Starting again. {f} at the start.',
  sayRewind: 'Back to where the quickest way was still open. {f} left.',
  sayLocked: 'Finish level {n} first.',
};

type Key = keyof typeof en;

const zh: Record<Key, string> = {
  title: '拍全家福',
  docTitle: 'Say Cheese! · 拍全家福',
  langGroup: '语言 / Language',
  fpLbl: '脚印',
  slLbl: '滑了',
  undo: '退一步',
  restart: '重来',
  hint: '提示',
  album: '相册',
  soundOn: '声音：开',
  soundOff: '声音：关',
  fullscreenEnter: '全屏',
  fullscreenExit: '退出全屏',
  counterAria: '还有 {f}，已经滑了 {s}',
  sceneAlt:
    '草地上立着一个木头相框，分成 {r} 行 {c} 列的格子。{n} 个好朋友各站一格，还有一格空着。左边，猫头鹰摄影师站在相机旁边；右边的画架上放着要拍的照片。',
  capStart: '点空格旁边的朋友，|它就会滑进空格。|让大家都站到自己的位置上，|就能拍照啦！',
  capCloser: '{a} 离自己的位置|近了一步：|少了一个脚印！',
  capAway: '{a} 离自己的位置|远了一步：|多了一个脚印。',
  capHome: '{a} 站到|自己的位置上啦！',
  capStuck: '现在不管滑哪一个，|都会多一个脚印……|谁可以先让一让？',
  capFar: '只有空格旁边的朋友，|才能滑进空格。',
  capDone: '大家都站好啦！|猫头鹰按下自拍键……',
  capCheese: '一、二、三，|茄子！',
  hint1Look: '想一想：|滑哪一个，|能少一个脚印？',
  hint1Stuck: '想一想：|这里滑哪一个，|都会多一个脚印。|谁可以先让开，|待会儿再回来？',
  hint1Trap: '想一想：|少一个脚印的那一步，|不一定最好。|是不是有谁|挡住了别人的路？',
  hintMove: '让 {a} 往{dir}滑。',
  hintAside: '让 {a} 先让一让：|往{dir}滑。|待会儿再回来。',
  dir_left: '左',
  dir_right: '右',
  dir_up: '上',
  dir_down: '下',
  oopsT: '跳不过去！',
  oopsP: '只有空格旁边的朋友，|才能滑进空格。',
  oopsOk: '知道了',
  betterT: '还能更好吗？',
  betterP: '照片拍好啦！|不过有 {aw}|是往远处滑的。|我知道一个办法，|能少滑 {ss}。|你能找到吗？',
  betterYou: '你的走法',
  betterMe: '我的办法',
  betterAgain: '再试一次',
  betterKeep: '就要这张',
  winT: '茄子！',
  winP: '大家都站好了，|拍了一张全家福。',
  winUnit: '步',
  winBest: '这是最快的走法！',
  winMore: '最快只要 {b} 步，|再试一次？',
  again: '再玩一次',
  seeMap: '看看地图',
  next: '下一关',
  mapTitle: '谜题地图',
  mapSubPic: '每张小图是大家的一种站法，|一共 {N} 种。|越往右，|离拍照越近。',
  mapSubDot: '每个点是大家的一种站法，|一共 {N} 种。|越往右，|离拍照越近。',
  mapSubSome: '每个点是大家的一种站法。|这里画了其中 {n} 种，|一共有 {N} 种。|越往右，|离拍照越近。',
  mapSubBig: '这一关一共有 {N} 种站法，|太多了，画不下。|这里只画了|猫头鹰看过的那些。',
  mapSubBest: '一开始有 {f} 个脚印，|所以至少要滑 {f} 步。|你的走法就是最快的：|{b} 步。',
  mapSubDiff: '一开始有 {f} 个脚印，|所以至少要滑 {f} 步。|你滑了 {u} 步，|最快的只要 {b} 步。',
  mapAlt: '这个谜题的站法，按离拍照还有几步排成一列一列。橙色是你的走法（{u} 步），绿色是最快的走法（{b} 步），紫色的是猫头鹰找最快走法时看过的站法。',
  legYou: '你的走法',
  legBest: '最快的走法',
  legBoth: '你的走法就是最快的',
  srchT: '找最快的走法，猫头鹰看了几种站法？',
  srchFoot: '数脚印',
  srchHome: '数没站好的朋友',
  srchNone: '什么都不数',
  startLbl: '开始',
  photoLbl: '拍照',
  back: '返回',
  levelsTitle: '相册',
  levelsSub: '每一页是一张要拍的照片。',
  lvBonus: '挑战关',
  lvLocked: '先过了第 {n} 关吧。',
  lvStars: '{s} 颗星',
  lvStar1: '1 颗星',
  lvNoStars: '还没拍',
  lvLabel: '第 {n} 关：{name}。{r} 行 {c} 列，一开始有 {f} 个脚印。{stars}',
  backGame: '回到游戏',
  lvthree: '三个好朋友',
  lvpicnic: '野餐合影',
  lvmakeway: '让一让',
  lvpond: '池塘边',
  lvclass: '大合照',
  bunny: '小兔',
  fox: '小狐狸',
  bear: '小熊',
  frog: '青蛙',
  duck: '小鸭',
  cat: '小猫',
  pig: '小猪',
  penguin: '企鹅',
  owl: '猫头鹰',
  tileLbl: '{name}，第 {r} 行第 {c} 列：离自己的位置 {k}',
  tileHome: '{name}，第 {r} 行第 {c} 列：站在自己的位置上',
  tileCan: '，可以往{dir}滑',
  gapLbl: '空格，第 {r} 行第 {c} 列',
  sayCloser: '{a} 往{dir}滑：少了一个脚印。还有 {f}。',
  sayAway: '{a} 往{dir}滑：多了一个脚印。还有 {f}。',
  sayWin: '大家都站好啦！茄子！滑了 {n} 步：这是最快的走法！',
  sayBetter: '大家用 {n} 步站好了。猫头鹰知道一个能少滑 {m} 步的办法。',
  sayKept: '就要这张照片：滑了 {n} 步。最快的走法要 {b} 步。',
  sayLevel: '第 {n} 关：{name}。',
  sayUndo: '退回了一步。还有 {f}。',
  sayRestart: '从头再来。一开始有 {f}。',
  sayRewind: '退回到还能走最快的那一步。还有 {f}。',
  sayLocked: '先过了第 {n} 关吧。',
};

const strings = createStrings({ en, zh });

export type StringKey = Key;
export const { raw, say, setText } = strings;
export { getLang };

/** "1 slide", "6 slides", "6 步". */
export function slidesWord(n: number): string {
  if (getLang() === 'zh') return `${n} 步`;
  return n === 1 ? '1 slide' : `${n} slides`;
}

/** How many slides fewer, for "I know a way with 2 fewer" / "能少滑 2 步". */
export function fewerWord(n: number): string {
  return getLang() === 'zh' ? `${n} 步` : String(n);
}

/** "1 footprint", "6 footprints", "6 个脚印". */
export function footprintsWord(n: number): string {
  if (getLang() === 'zh') return `${n} 个脚印`;
  return n === 1 ? '1 footprint' : `${n} footprints`;
}

/** A friend's steps from their spot in their label: "1 step", "2 steps"; in Chinese the 步 is in the sentence. */
export function stepsWord(n: number): string {
  if (getLang() === 'zh') return `${n} 步`;
  return n === 1 ? '1 step' : `${n} steps`;
}

export function num(n: number): string {
  return n.toLocaleString(getLang() === 'zh' ? 'zh-CN' : 'en-US');
}

export function friendName(id: FriendId | 'owl'): string {
  return say(id);
}

export function dirWord(dir: Dir): string {
  return say(`dir_${dir}` as Key);
}

export function levelName(level: Level): string {
  return say(`lv${level.id}` as Key);
}
