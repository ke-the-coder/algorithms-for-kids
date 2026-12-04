/**
 * Every word the game shows or says, in English and 简体中文, starting from the
 * approved mock. A `|` marks where a line may wrap so a phrase stays whole; it
 * is never shown. `{a}`, `{b}`, `{x}` and `{who}` are friends: a little head
 * with its minute badge in cards and captions, and "Bunny (1)" in plain text.
 * `{mm}`, `{ll}`, `{oo}` and `{ss}` are amounts already worded ("10 minutes").
 *
 * On screen it is "minutes", "crossing", "the light", "the quickest way" and
 * "the map": never "search", "algorithm", "cost", "optimal", "state" or
 * "torch". In Chinese it is 灯 (灯笼 for the object), 一趟 and 最快的走法, and
 * never 手电筒.
 */
import { createStrings, getLang } from '@shared/i18n';
import type { FriendId, Level } from './logic/levels';

const en = {
  title: 'Lantern Bridge',
  docTitle: 'Lantern Bridge · 夜过独木桥',
  langGroup: '语言 / Language',
  lightLbl: 'Light',
  minUnit: 'min',
  undo: 'Undo',
  restart: 'Restart',
  hint: 'Hint',
  go: 'Go!',
  levels: 'Levels',
  soundOn: 'Sound: on',
  soundOff: 'Sound: off',
  fullscreenEnter: 'Full screen',
  fullscreenExit: 'Leave full screen',
  lightAria: 'Light left: {ll}',
  sceneAlt:
    'Night. A narrow log bridge over a stream. {n} friends with one lantern stand on this side; their home is on the other side. The light lasts {L} minutes.',
  capStart: 'Tap one or two friends, then press Go. Get everyone home before the light runs out!',
  capNext: 'Who crosses next? Tap one or two.',
  capBack: 'The light is over by the house. Who will bring it back?',
  capOne: '{a} goes alone: {mm}. Tap one more, or press Go.',
  capOneBack: '{a} brings the light back: {mm}. Press Go!',
  capTwo: 'Together they walk at the slower one’s pace: {mm}. Press Go!',
  capShort: 'Only {ll} of light left, but this crossing takes {mm}.',
  capWalkPair: '{a} has to wait for {b}: they share one light.',
  capWalkOne: '{a} crosses: {mm}.',
  capOut: 'The light went out! Slow, careful steps…',
  capPick: 'Tap one or two friends first.',
  hint1Fast: 'Think: who is quickest at bringing the light back?',
  hint1Off: 'Hmm… those trips used a lot of minutes. Is there a quicker way?',
  hint1Slow: 'Think: who is slowing everyone down? What if they didn’t have to walk separately?',
  hint1Add: 'Think: last time, the two slowest went together. Does that still save time here? Add up the minutes.',
  hintPair: 'Send {a} and {b} over together.',
  hintOne: 'Send {a} over alone.',
  hintBack1: 'Bring the light back with {a}.',
  hintBack2: 'Bring the light back with {a} and {b}.',
  hintGo: 'That’s it! Press Go.',
  hintSwap: '{x} can wait. Tap {x} to step back.',
  hintUndo: 'That crossing used more minutes than it needed. Undo it and try another way.',
  oopsThreeT: 'Only two at a time!',
  oopsThreeP: 'The bridge is narrow: two friends at most, sharing one light.',
  oopsDarkT: 'Too dark over there!',
  oopsDarkP: 'The light is on the other side. Someone has to bring it back first.',
  oopsOk: 'OK',
  fasterT: 'Even faster?',
  fasterP: 'Everyone made it home! But the last {oo} were in the dark. I know a way that saves {ss}. Can you find it?',
  fasterYou: 'Your way',
  fasterMe: 'My way',
  fasterAgain: 'Try again',
  fasterKeep: 'Keep it',
  darkT: 'The light ran out',
  darkPAll: 'Everyone will snuggle up and wait for morning. Shall we try again?',
  darkP: '{who} will snuggle up and wait for morning. Shall we try again?',
  darkUndo: 'Undo',
  darkAgain: 'Start again',
  winTJust: 'Just in time!',
  winTHome: 'Home!',
  winP: 'Everyone is home safe.',
  winUnit: 'minutes',
  winBest: 'That’s the quickest way!',
  winMore: 'The quickest way takes {b} minutes. Try again?',
  again: 'Play again',
  seeMap: 'See the map',
  next: 'Next level',
  mapTitle: 'Puzzle map',
  mapSubSame:
    'Each little picture is one moment: who has crossed, and which side the light is on. Both ways take {k} crossings, but yours takes {u} minutes and the quickest takes {b}.',
  mapSubBest: 'Each little picture is one moment: who has crossed, and which side the light is on. Your way is the quickest: {b} minutes.',
  mapSubDiff:
    'Each little picture is one moment: who has crossed, and which side the light is on. Yours took {k} crossings and {u} minutes; the quickest takes {k2} crossings and {b} minutes.',
  mapAlt:
    'All {N} moments of the puzzle, joined by crossings. The orange route is yours ({u} minutes), the green route is the quickest ({b} minutes). The number under each picture is the fewest minutes it takes to get there.',
  mapOver: '{who} over: {mm}',
  mapBack: '{who} back: {mm}',
  legYou: 'Your way',
  legBest: 'Quickest',
  legBoth: 'Your way is the quickest',
  legNum: 'Fewest minutes to get here',
  back: 'Back',
  startLbl: 'Start',
  homeLbl: 'Home',
  levelsTitle: 'Who’s crossing tonight?',
  levelsSub: 'On every level, the light lasts just long enough for the quickest way.',
  lvLight: 'Light: {L} min',
  lvBonus: 'Bonus',
  lvLocked: 'Finish level {n} first.',
  lvStars: '{s} of 3 stars',
  lvNoStars: 'Not finished yet',
  lvLabel: 'Level {n}: {name}. {who}. Light: {L} minutes. {stars}',
  lvthree: 'Three friends',
  lvclassic: 'Four friends',
  lvgap: 'Bear carries the picnic',
  lvtricky: 'Count carefully',
  lvfive: 'Five friends',
  backGame: 'Back to the game',
  bunny: 'Bunny',
  fox: 'Fox',
  bear: 'Bear',
  snail: 'Snail',
  sloth: 'Sloth',
  and: ' and ',
  comma: ', ',
  friendNear: '{name}, crosses in {mm}, on this side',
  friendNearLight: '{name}, crosses in {mm}, on this side with the light',
  friendFar: '{name}, crosses in {mm}, across, by the house',
  friendFarLight: '{name}, crosses in {mm}, across, by the house, with the light',
  friendSel: ' (picked)',
  bridgeLbl: 'Cross the bridge',
  sayLevel: 'Level {n}: {name}.',
  sayCrossed: '{who} crossed: {mm}. {ll} of light left.',
  sayCrossedOut: '{who} crossed: {mm}. The light is out.',
  sayLightOut: 'The light went out.',
  sayWin: 'Everyone is home in {u} minutes. That’s the quickest way!',
  sayHome: 'Everyone is home in {u} minutes.',
  sayFaster: 'Everyone is home in {u} minutes, {oo} after the light went out.',
  sayDark: 'The light ran out. {who} will wait for morning.',
  sayDarkAll: 'The light ran out. Everyone will wait for morning.',
  sayUndo: 'Took back the last crossing. {ll} of light left.',
  sayRestart: 'Starting again. The light lasts {L} minutes.',
  sayRewind: 'Back to where the quickest way was still possible. {ll} of light left.',
};

export type StringKey = keyof typeof en;

const zh: Record<StringKey, string> = {
  title: '夜过独木桥',
  docTitle: 'Lantern Bridge · 夜过独木桥',
  langGroup: '语言 / Language',
  lightLbl: '灯光',
  minUnit: '分钟',
  undo: '退一步',
  restart: '重来',
  hint: '提示',
  go: '出发！',
  levels: '选关',
  soundOn: '声音：开',
  soundOff: '声音：关',
  fullscreenEnter: '全屏',
  fullscreenExit: '退出全屏',
  lightAria: '灯还能亮 {ll}',
  sceneAlt: '夜里，小溪上架着一根窄窄的独木桥。{n} 个好朋友提着一盏灯笼，站在桥这边，他们的家在桥那边。灯只能亮 {L} 分钟。',
  capStart: '点一个或两个朋友，|再按“出发”。|在灯灭之前，|把大家都送回家！',
  capNext: '下一趟谁过桥？|点一个或两个。',
  capBack: '灯在家那边。|谁把灯送回来？',
  capOne: '{a} 一个人走，|要 {mm}。|可以再点一个，|也可以按“出发”。',
  capOneBack: '{a} 把灯送回来，|要 {mm}。|按“出发”！',
  capTwo: '两个一起走，|得跟着慢的那个：|要 {mm}。|按“出发”！',
  capShort: '灯只剩 {ll} 了，|这一趟却要 {mm}。',
  capWalkPair: '{a} 只能等着 {b}：|他们只有一盏灯。',
  capWalkOne: '{a} 过桥：{mm}。',
  capOut: '灯灭了！|慢慢走，|小心脚下……',
  capPick: '先点一个或两个朋友。',
  hint1Fast: '想一想：|谁把灯送回来最快？',
  hint1Off: '嗯……|这几趟用的分钟有点多。|有没有更快的走法？',
  hint1Slow: '想一想：|是谁让大家走得慢？|要是他们不用|分开走呢？',
  hint1Add: '想一想：|上一关，|最慢的两个一起走。|这一关还管用吗？|把分钟加起来看看。',
  hintPair: '让 {a} 和 {b} |一起过桥。',
  hintOne: '让 {a} |一个人过桥。',
  hintBack1: '让 {a} |把灯送回来。',
  hintBack2: '让 {a} 和 {b} |一起把灯送回来。',
  hintGo: '就是这样！|按“出发”。',
  hintSwap: '{x} 先等一等。|点它一下，|让它退回去。',
  hintUndo: '这一趟多花了时间。|退一步，|换个走法。',
  oopsThreeT: '一次只能两个！',
  oopsThreeP: '独木桥很窄，|最多两个一起走，|还要共用一盏灯。',
  oopsDarkT: '那边太黑啦！',
  oopsDarkP: '灯在另一边。|得先有人|把灯送回来。',
  oopsOk: '知道了',
  fasterT: '还能更快吗？',
  fasterP: '大家都到家啦！|可是最后那 {oo}，|是摸黑走的。|我知道一个办法，|能省下 {ss}，|你能找到吗？',
  fasterYou: '你的走法',
  fasterMe: '我的办法',
  fasterAgain: '再试一次',
  fasterKeep: '就这样吧',
  darkT: '灯灭了',
  darkPAll: '大家只好挤在一起，|等天亮再过桥。|我们再试一次吧？',
  darkP: '{who} 只好挤在一起，|等天亮再过桥。|我们再试一次吧？',
  darkUndo: '退一步',
  darkAgain: '从头再来',
  winTJust: '刚好赶上！',
  winTHome: '到家啦！',
  winP: '大家都平平安安到家了。',
  winUnit: '分钟',
  winBest: '这是最快的走法！',
  winMore: '最快只要 {b} 分钟，|再试一次？',
  again: '再玩一次',
  seeMap: '看看地图',
  next: '下一关',
  mapTitle: '谜题地图',
  mapSubSame: '每张小图是一个时刻：|谁过了桥，|灯在哪一边。|两种走法都过了 {k} 趟桥，|你的要 {u} 分钟，|最快的只要 {b} 分钟。',
  mapSubBest: '每张小图是一个时刻：|谁过了桥，|灯在哪一边。|你的走法就是最快的：|{b} 分钟。',
  mapSubDiff: '每张小图是一个时刻：|谁过了桥，|灯在哪一边。|你过了 {k} 趟桥，用了 {u} 分钟；|最快的走法过 {k2} 趟，|只要 {b} 分钟。',
  mapAlt: '这个谜题全部的 {N} 个时刻，用过桥的路线连起来。橙色是你的走法（{u} 分钟），绿色是最快的走法（{b} 分钟）。每张小图下面的数字，是走到那里最少要几分钟。',
  mapOver: '{who} 过桥：{mm}',
  mapBack: '{who} 回来：{mm}',
  legYou: '你的走法',
  legBest: '最快的走法',
  legBoth: '你的走法就是最快的',
  legNum: '走到这里|最少要几分钟',
  back: '返回',
  startLbl: '出发',
  homeLbl: '到家',
  levelsTitle: '今晚谁要过桥？',
  levelsSub: '每一关，|灯都只够最快的走法用。',
  lvLight: '灯光 {L} 分钟',
  lvBonus: '挑战关',
  lvLocked: '先过了第 {n} 关吧。',
  lvStars: '{s} 颗星',
  lvNoStars: '还没过关',
  lvLabel: '第 {n} 关：{name}。{who}。灯光 {L} 分钟。{stars}',
  lvthree: '三个好朋友',
  lvclassic: '四个好朋友',
  lvgap: '小熊背着野餐篮',
  lvtricky: '仔细算一算',
  lvfive: '五个好朋友',
  backGame: '回到游戏',
  bunny: '小兔',
  fox: '小狐狸',
  bear: '小熊',
  snail: '蜗牛',
  sloth: '树懒',
  and: ' 和 ',
  comma: '、',
  friendNear: '{name}，过桥要 {mm}，在这一边',
  friendNearLight: '{name}，过桥要 {mm}，在有灯的这一边',
  friendFar: '{name}，过桥要 {mm}，已经到家那边了',
  friendFarLight: '{name}，过桥要 {mm}，已经到家那边了，灯也在那边',
  friendSel: '（选好了）',
  bridgeLbl: '过桥',
  sayLevel: '第 {n} 关：{name}。',
  sayCrossed: '{who} 过了桥：{mm}。灯还能亮 {ll}。',
  sayCrossedOut: '{who} 过了桥：{mm}。灯已经灭了。',
  sayLightOut: '灯灭了。',
  sayWin: '大家用了 {u} 分钟都到家了。这是最快的走法！',
  sayHome: '大家用了 {u} 分钟都到家了。',
  sayFaster: '大家用了 {u} 分钟都到家了，灯灭以后又走了 {oo}。',
  sayDark: '灯灭了。{who} 要等天亮再过桥。',
  sayDarkAll: '灯灭了。大家要等天亮再过桥。',
  sayUndo: '退回了上一趟。灯还能亮 {ll}。',
  sayRestart: '从头再来。灯能亮 {L} 分钟。',
  sayRewind: '退回到还能走最快的那一步。灯还能亮 {ll}。',
};

const strings = createStrings({ en, zh });

export const { raw, say, setText } = strings;
export { getLang };

/** An amount of minutes in words: "1 minute", "10 minutes", "10 分钟". */
export function minutes(n: number): string {
  if (getLang() === 'zh') return `${n} 分钟`;
  return n === 1 ? '1 minute' : `${n} minutes`;
}

export function friendName(id: FriendId): string {
  return say(id);
}

/** A friend in plain text, with their minutes: "Bunny (1)", "小兔（1）". */
export function friendText(level: Level, friend: number): string {
  const name = friendName(level.friends[friend]);
  return getLang() === 'zh' ? `${name}（${level.minutes[friend]}）` : `${name} (${level.minutes[friend]})`;
}

/** "a", "a and b", "a, b and c". */
export function joinList(items: readonly string[]): string {
  const and = raw('and');
  const comma = raw('comma');
  return items.map((item, k) => (k === 0 ? '' : k === items.length - 1 ? and : comma) + item).join('');
}

export function levelName(level: Level): string {
  return say(`lv${level.id}` as StringKey);
}
