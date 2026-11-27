/**
 * Every word the game shows or says, in English and 简体中文. In Chinese a
 * `|` marks where a line may wrap so a phrase stays whole; in English it marks
 * a preferred break. It is never shown.
 */
import { createStrings, getLang } from '@shared/i18n';

const en = {
  title: 'Shy Dragons',
  docTitle: 'Shy Dragons · 害羞的小龙',
  langGroup: '语言 / Language',
  dragons: 'Dragons',
  goBack: 'Go back',
  goBackWho: 'Go back: the {d} flies out',
  restart: 'Restart',
  hint: 'Hint',
  soundOn: 'Sound: on',
  soundOff: 'Sound: off',
  fullscreenEnter: 'Full screen',
  fullscreenExit: 'Leave full screen',
  sceneAlt:
    'A cliff with {n} ledges of {n} caves. Each dragon has its own ledge and needs a cave on it. Shy dragons must never see each other in a straight line: across, up and down, or slantwise.',
  caption: 'Pick a cave on the glowing ledge. Shy dragons must never see each other in a straight line!',
  captionX: '{x} marks every cave a dragon can see. Find a cave with no {x}!',
  captionTried: 'Footprints mark the caves you’ve tried. Try another one!',
  hint1: 'Look ahead: once this dragon moves in, will every ledge below still have a cave with no ✗?',
  hint1Stuck: 'Think: which choice did you make last?',
  hintMove: 'Put the {d} in the {k} cave from the left.',
  hintBack: 'Nothing works from here. Go back and move the {d} to another cave.',
  hintBackStuck: 'Tap Go back to send the {d} out, then try another cave.',
  oopsTitle: 'I can see you!',
  oopsWhy: 'Shy dragons can’t share a line: across, up and down, or slantwise.',
  oopsBack: 'Put it back',
  stuckTitle: 'Stuck!',
  stuckNext: 'The {d} has nowhere to go. Go back to your last choice and try another cave.',
  stuckTried: 'The {d} has tried every cave it can use. Go back one more step!',
  aheadTitle: 'Dead end ahead!',
  aheadWhy: 'Look down: the {d} will have nowhere to go. Go back now: no need to go any further.',
  winTitle: 'You did it!',
  winSub: 'Nobody can see anybody. Every dragon has a home!',
  shelfLbl: 'Ways found',
  shelfMore: 'There’s {m} more way. Can you find it?',
  shelfMoreN: 'There are {m} more ways. Can you find one?',
  shelfSame: 'That’s the same way as before. There’s {m} more to find!',
  shelfSameN: 'That’s the same way as before. There are {m} more to find!',
  shelfAll: 'You’ve found every way!',
  shelfCount: 'Ways found: {f} of {t}',
  backsN: 'You went back {b} times on the way.',
  backs1: 'You went back once on the way.',
  backs0: 'You never had to go back!',
  again: 'Find another way',
  seeMap: 'See the map',
  next: 'Next level',
  mapTitle: 'Puzzle map',
  mapSub:
    'Each little board is one choice. Follow a line down and the next dragon moves in. ✗ is a dead end, where you went back. Gold boards are the ways that work.',
  mapSubDots:
    'Each dot is one choice. Follow a line down and the next dragon moves in. ✗ is a dead end, where you went back. Gold stars are the ways that work.',
  mapAlt:
    'Every choice for {n} dragons drawn as a tree of {b} little boards. Each row down is the next dragon picking a cave. {d} are dead ends and {w} are ways that work. Your path reached {r} of them.',
  legChoice: 'One choice',
  legPath: 'Your path',
  legDead: 'Dead end: go back',
  legWin: 'A way that works',
  legNot: 'Not tried yet',
  back: 'Back',
  startLbl: 'Start',
  d0: 'red dragon',
  d1: 'green dragon',
  d2: 'blue dragon',
  d3: 'purple dragon',
  d4: 'yellow dragon',
  d5: 'pink dragon',
  ord0: 'first',
  ord1: 'second',
  ord2: 'third',
  ord3: 'fourth',
  ord4: 'fifth',
  ord5: 'sixth',
  caveLbl: 'The {d}’s ledge, cave {k}: {s}',
  stOpen: 'empty',
  stSeen: 'a dragon can see it',
  stTried: 'tried already',
  stHas: 'the {d} lives here',
  pipsLbl: '{a} of {b} dragons have a cave',
  caveOne: 'cave {k}',
  caveMany: 'caves {list}',
  listJoin: ', ',
  listAnd: ' and ',
  level: 'Level {l}: {n} dragons.',
  sayMoved: 'The {d} moved into cave {k}.',
  sayCanUse: 'The {d} can use {caves}.',
  sayCantUse: 'The {d} has no cave without a ✗.',
  sayStuckNowhere: 'Stuck: the {d} has nowhere to go.',
  sayStuckTried: 'Stuck: the {d} has tried every cave it can use.',
  sayAhead: 'Dead end ahead: the {d} will have nowhere to go.',
  sayBack: 'The {d} went back.',
  sayBackPrints: 'The {d} went back. Footprints on cave {k}.',
  sayOops: 'I can see you! The {who} can see cave {k}.',
  sayPutBack: 'The {d} is beside its ledge again.',
  sayLook: 'The {d} looks around.',
  sayTried: 'Cave {k} has footprints: the {d} tried it already.',
  sayNotYet: 'That is the {d}’s ledge. Dragons move in from the top.',
  sayWin: 'You did it! Every dragon has a home. Ways found: {f} of {t}.',
  sayRestart: 'Starting again.',
};

type Key = keyof typeof en;

const zh: Record<Key, string> = {
  title: '害羞的小龙',
  docTitle: '害羞的小龙 · Shy Dragons',
  langGroup: '语言 / Language',
  dragons: '小龙',
  goBack: '退回去',
  goBackWho: '退回去：{d}飞出来',
  restart: '重来',
  hint: '提示',
  soundOn: '声音：开',
  soundOff: '声音：关',
  fullscreenEnter: '全屏',
  fullscreenExit: '退出全屏',
  sceneAlt:
    '一面山崖有 {n} 层，每层 {n} 个山洞。每条小龙有自己的一层，要在上面选一个山洞住。害羞的小龙不能在一条直线上看到别的龙：横着、竖着、斜着都不行。',
  caption: '在亮着的那一层|给小龙选一个山洞。|害羞的小龙|不能在一条直线上|看见对方！',
  captionX: '打 {x} 的山洞，|有小龙看得见。|找一个没有 {x} 的山洞！',
  captionTried: '有脚印的山洞|已经试过了，|换一个试试！',
  hint1: '往前看：|这条龙住下以后，|下面每一层|还有没打✗的山洞吗？',
  hint1Stuck: '想一想：|你最后做的|是哪一个选择？',
  hintMove: '把{d}放进|左数第 {k} 个山洞。',
  hintBack: '从这里|怎么放都不行。|退回去，|给{d}换一个山洞。',
  hintBackStuck: '点“退回去”，|让{d}飞出来，|再换一个山洞。',
  oopsTitle: '我看见你啦！',
  oopsWhy: '害羞的小龙|不能在同一条线上：|横着、竖着、斜着都不行。',
  oopsBack: '放回去',
  stuckTitle: '没路了！',
  stuckNext: '{d}没有山洞可以住了。|回到上一个选择，|换一个山洞试试。',
  stuckTried: '{d}能住的山洞|都试过了。|再退一步！',
  aheadTitle: '前面走不通！',
  aheadWhy: '往下看：|{d}会没有山洞住。|现在就退回去，|不用再往下放了。',
  winTitle: '成功啦！',
  winSub: '谁也看不见谁，|小龙们都住下啦！',
  shelfLbl: '找到的放法',
  shelfMore: '还有 {m} 种放法，|你能找到吗？',
  shelfMoreN: '还有 {m} 种放法，|你能找到吗？',
  shelfSame: '这和上次的放法一样。|还有 {m} 种，|你能找到吗？',
  shelfSameN: '这和上次的放法一样。|还有 {m} 种，|你能找到吗？',
  shelfAll: '所有的放法|你都找到啦！',
  shelfCount: '找到的放法：{f} / {t}',
  backsN: '一路上你退回了 {b} 次。',
  backs1: '一路上你退回了 1 次。',
  backs0: '一次都没有退回！',
  again: '找另一种',
  seeMap: '看看地图',
  next: '下一关',
  mapTitle: '谜题地图',
  mapSub: '每张小图是一个选择。|顺着线往下，|就是下一条龙住进山洞。|打✗的地方走不通，要退回去；|金色的是成功的放法。',
  mapSubDots: '每个圆点是一个选择。|顺着线往下，|就是下一条龙住进山洞。|打✗的地方走不通，要退回去；|金星是成功的放法。',
  mapAlt:
    '{n} 条小龙的全部选择画成一棵树，一共 {b} 张小图。每往下一层，就是下一条龙选一个山洞。其中 {d} 个是死路，{w} 个是成功的放法。你走到了其中 {r} 个。',
  legChoice: '一个选择',
  legPath: '你走的路',
  legDead: '死路：退回去',
  legWin: '成功的放法',
  legNot: '还没试过',
  back: '返回',
  startLbl: '开始',
  d0: '红龙',
  d1: '绿龙',
  d2: '蓝龙',
  d3: '紫龙',
  d4: '黄龙',
  d5: '粉龙',
  ord0: '1',
  ord1: '2',
  ord2: '3',
  ord3: '4',
  ord4: '5',
  ord5: '6',
  caveLbl: '{d}那一层，左数第 {k} 个山洞：{s}',
  stOpen: '空的',
  stSeen: '有龙看得见',
  stTried: '试过了',
  stHas: '{d}住在这里',
  pipsLbl: '{a} / {b} 条小龙住下了',
  caveOne: '第 {k} 个山洞',
  caveMany: '第 {list} 个山洞',
  listJoin: '、',
  listAnd: '、',
  level: '第 {l} 关：{n} 条小龙。',
  sayMoved: '{d}住进了第 {k} 个山洞。',
  sayCanUse: '{d}可以住{caves}。',
  sayCantUse: '{d}没有不打✗的山洞了。',
  sayStuckNowhere: '没路了：{d}没有山洞可以住。',
  sayStuckTried: '没路了：{d}能住的山洞都试过了。',
  sayAhead: '前面走不通：{d}会没有山洞住。',
  sayBack: '{d}退回去了。',
  sayBackPrints: '{d}退回去了。第 {k} 个山洞留下了脚印。',
  sayOops: '我看见你啦！{who}看得见第 {k} 个山洞。',
  sayPutBack: '{d}又飞回自己那一层旁边了。',
  sayLook: '{d}在四处看。',
  sayTried: '第 {k} 个山洞有脚印：{d}已经试过了。',
  sayNotYet: '那是{d}的一层。小龙从上往下一层一层住。',
  sayWin: '成功啦！小龙们都住下了。找到的放法：{f} / {t}。',
  sayRestart: '重新开始。',
};

export const strings = createStrings<Key>({ en, zh });
export const { say, raw, setText } = strings;
export type StringKey = Key;

/** A dragon's name: "red dragon", 红龙. */
export function dragonName(index: number): string {
  return say(`d${index}` as Key);
}

/** "Red dragon", with a capital letter where the language has them. */
export function capital(text: string): string {
  return getLang() === 'en' ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** A cave counted from the left, for the hint: "second" in English, 2 in Chinese. */
export function ordinal(cave: number): string {
  return say(`ord${cave}` as Key);
}

/** "a, b and c" (or 甲、乙、丙). */
export function list(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(say('listJoin')) + say('listAnd') + items[items.length - 1];
}

/** "cave 3", "caves 3 and 4" (第 3、4 个山洞). Caves count from 1. */
export function caveList(caves: readonly number[]): string {
  if (caves.length === 1) return say('caveOne', { k: caves[0] + 1 });
  return say('caveMany', { list: list(caves.map((cave) => String(cave + 1))) });
}

/** Picks the plural form of a string when there is one and the count isn't 1. */
export function plural(key: 'shelfMore' | 'shelfSame', count: number): Key {
  return count === 1 ? key : (`${key}N` as Key);
}
