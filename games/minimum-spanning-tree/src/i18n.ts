/**
 * Every word the game shows or says, in English and 简体中文. A `|` marks
 * where a line may wrap so a phrase stays whole; it is never shown.
 *
 * The same few words everywhere: join / joined (连起来 / 连上), a loop (围成圈),
 * a way round (绕过去), the cheapest way (最省的连法), still on the raft (木筏上还有).
 * Never "tree", "graph", "edge", "node" or "algorithm" on screen. Prices are
 * always shells.
 */
import { createStrings, getLang, plain } from '@shared/i18n';
import type { IslandId } from './logic/levels';

const en = {
  title: 'Island Hop',
  docTitle: 'Island Hop · 小岛串门',
  langGroup: '语言 / Language',
  level1: 'Level 1 · Harbour Bay',
  level2: 'Level 2 · Lighthouse Rock',
  level3: 'Level 3 · Windmill Isle',
  level4: 'Bonus · The whole bay',
  spent: 'Shells spent',
  build: 'Build!',
  pass: 'No thanks',
  undo: 'Undo',
  hint: 'Hint',
  takeBack: 'Take it back',
  keep: 'Keep it',
  back: 'Back',
  play: 'Play',
  letsGo: 'Let’s go!',
  soundOn: 'Sound: on',
  soundOff: 'Sound: off',
  fullscreenEnter: 'Full screen',
  fullscreenExit: 'Leave full screen',

  n_harbour: 'Harbour',
  n_pine: 'Pine',
  n_carrot: 'Carrot',
  n_flower: 'Flower',
  n_mushroom: 'Mushroom',
  n_lighthouse: 'Lighthouse Rock',
  n_apple: 'Apple',
  n_windmill: 'Windmill',
  n_strawberry: 'Strawberry',
  n_palm: 'Palm',
  n_gull: 'Gull Rock',
  s_lighthouse: 'Lighthouse',
  s_gull: 'Gull',

  sceneAlt:
    'A blue lagoon with {n} islands: {list}. A bunny lives on each, beside a little flag; joined islands fly the same colour. Dotted lines are rope bridges that could be built, each marked with its price in shells. Captain Otter rows up on a raft with one rope at a time.',

  open1: 'Ahoy! I sell rope bridges, one at a time, cheapest first. Build the ones you need, and say no thanks to the rest!',
  open2: 'Oh dear, my ropes got all mixed up! A cheaper one might still be coming. Tap Cheaper ropes to see them.',
  open3: 'Today I’ll bring the most expensive ropes first!',
  open4: 'The whole bay! Seven islands, and the ropes are all mixed up.',
  otterSays: 'Captain Otter',

  capStart: 'Captain Otter is selling rope bridges! Help Hoppy join every island, for as few shells as you can. First up: {a} to {b}.',
  capNext: 'Next: {a} to {b}. Build it, or no thanks?',
  pBuilt: 'Built!',
  pPass: 'Captain Otter rows on.',
  pBack: 'Taken back.',
  capGlow: 'Glowing: the ropes already built, and cheaper ropes still on the raft. Is there a way round from {a} to {b}?',
  capLoop: 'Oops! {a} and {b} were already joined. This rope makes a loop: {shells} for nothing.',
  capStrand: 'Oh no! That was the last rope to {x}. Take it back and think again.',

  hint1: 'Look at the glowing ropes: the built ones, and the cheaper ones still to come. Can you get from {a} to {b} on them?',
  hint1L1: 'Look at the flags on {a} and {b}. Do they match?',
  hint2Way: 'Yes: {path}. You don’t need this rope. Say no thanks!',
  hint2Built: '{a} and {b} are already joined: {path}. Say no thanks!',
  hint2None: 'No way round! Cheaper ropes can’t join {a} and {b}. Build it!',
  hint2NoneL1: 'The flags don’t match: {a} and {b} aren’t joined yet. Build it!',

  panelTitle: 'Captain Otter’s raft',
  glow: 'Cheaper ropes',
  left: 'Still on the raft:',
  leftNone: 'This is the last rope.',
  offerLbl: 'On offer: {a} to {b}, {shells}',

  resTitle: 'Everyone can visit!',
  resSub: 'You spent {shells}.',
  barMine: 'Your bridges',
  barBest: 'Cheapest way',
  noteBest: 'That’s the cheapest way to join every island!',
  noteMore: '{rope} wasn’t needed: there was a cheaper way round.',
  tryAgain: 'Try again',
  seeMap: 'See the map',
  next: 'Next level',
  starsLbl: '{n} of 3 stars',

  mapTitle: 'Ropes in price order',
  modeK: 'Cheapest first',
  modeP: 'Grow from Harbour',
  mapSubK:
    'If Captain Otter brought the cheapest rope first, the rule would be easy: build every rope that doesn’t close a loop. Those are exactly the cheapest bridges.',
  mapSubK1:
    'Today Captain Otter did bring the cheapest rope first, so the rule was easy: build every rope that doesn’t close a loop. Those are exactly the cheapest bridges.',
  mapSubK3: 'Today Captain Otter brought the most expensive first, so the rule turned round: say no thanks unless it’s the last way to an island.',
  mapSubP: 'Or start from Harbour and keep adding the cheapest rope that reaches a new island. You get the same ropes.',
  step0: 'Start',
  stepLbl: 'Step {k}',
  stepDone: 'Step {k} · done',
  k0: 'Every island starts with its own flag colour. Look at the ropes one at a time, cheapest first.',
  kTake: '{shells}, {a}–{b}: different colours, so it joins two groups. Build!',
  kSkip: '{shells}, {a}–{b}: the same colour already, so it would close a loop. Skip.',
  kEnd: 'Done! {c} ropes, {s}: the cheapest way to join every island.',
  p0: 'Start from Harbour. Each step, take the cheapest rope from the joined islands to a new one.',
  pTake: 'Of the ropes to a new island, {a}–{b} is the cheapest: {shells}. Build!',
  pEnd: 'Done! The same {c} ropes, {s}.',
  yourBuilt: 'You built',
  yourPassed: 'You passed',
  yourNone: 'Never came',
  legTake: 'In the cheapest way',
  legLoop: 'Would close a loop',
  legMatch: 'Your choice matched',
  legMiss: 'Your choice didn’t',
  mapAlt:
    'The map: on the left, the {n} ropes in price order; on the right, a small lagoon. Looking at the cheapest first and building every rope that doesn’t close a loop gives {c} ropes: the cheapest way.',
  prevStep: 'Previous step',
  nextStep: 'Next step',
  rowLbl: '{rope}. {status}. {choice}.',
  stTake: 'In the cheapest way',
  stLoop: 'Would close a loop',
  stWait: 'Not looked at yet',
  chMatch: 'that matched',
  chMiss: 'that didn’t match',

  shell1: '1 shell',
  shellN: '{n} shells',
  ropeName: '{a}–{b} ({n})',
  and: ' and ',
  comma: ', ',
  arrow: ' → ',

  sayOffer: 'Next rope: {a} to {b}, {shells}. {joined}',
  sayJoinedYes: '{a} and {b} are already joined.',
  sayJoinedNo: '{a} and {b} are not joined yet.',
  sayBuilt: 'Built. {a} is now joined to {b}.',
  sayPassed: 'No thanks. Captain Otter rows on.',
  sayBack: 'Taken back.',
  sayKept: 'Kept it. The loop stays.',
  sayResult: 'Everyone can visit! You spent {shells}. The cheapest way is {best}.',
  sayStars: '{n} of 3 stars.',
  sayUnlocked: 'The next level is open.',
  sayHintOff: 'Hint off.',
  sayLensOff: 'Cheaper ropes off.',
  sayMap: 'The map: the ropes in price order.',
  sayIsland: '{name}. Its flag is {flag}.',
  f_orange: 'orange',
  f_green: 'green',
  f_purple: 'purple',
  f_pink: 'pink',
  f_blue: 'blue',
  f_teal: 'teal',
  f_gold: 'gold',
};

type Key = keyof typeof en;

const zh: Record<Key, string> = {
  title: '小岛串门',
  docTitle: 'Island Hop · 小岛串门',
  langGroup: '语言 / Language',
  level1: '第 1 关 · 小海湾',
  level2: '第 2 关 · 灯塔礁',
  level3: '第 3 关 · 风车岛',
  level4: '附加关 · 整个海湾',
  spent: '花掉的贝壳',
  build: '建桥！',
  pass: '不要',
  undo: '退一步',
  hint: '提示',
  takeBack: '退回去',
  keep: '留着吧',
  back: '返回',
  play: '播放',
  letsGo: '出发！',
  soundOn: '声音：开',
  soundOff: '声音：关',
  fullscreenEnter: '全屏',
  fullscreenExit: '退出全屏',

  n_harbour: '港湾岛',
  n_pine: '松树岛',
  n_carrot: '萝卜岛',
  n_flower: '花花岛',
  n_mushroom: '蘑菇岛',
  n_lighthouse: '灯塔礁',
  n_apple: '苹果岛',
  n_windmill: '风车岛',
  n_strawberry: '草莓岛',
  n_palm: '椰子岛',
  n_gull: '海鸥礁',
  s_lighthouse: '灯塔礁',
  s_gull: '海鸥礁',

  sceneAlt:
    '蓝蓝的海湾里有{n}座小岛：{list}。每座岛上住着一只小兔子，插着一面小旗；连在一起的岛，旗子颜色一样。岛和岛之间的虚线是可以建的绳桥，每根都标着要几个贝壳。水獭船长划着木筏，一次送来一根。',

  open1: '你好呀！|我卖绳桥，|一次一根，|便宜的先送。|需要的就建，|不需要的|就说“不要”！',
  open2: '哎呀，|我的绳桥|弄乱了！|更便宜的|可能还在后面。|按“更便宜的绳桥”|就能看到。',
  open3: '今天|我先送|最贵的绳桥！',
  open4: '整个海湾！|七座小岛，|绳桥全都|弄乱了。',
  otterSays: '水獭船长',

  capStart: '水獭船长|来卖绳桥啦！|帮跳跳|把每座小岛|都连起来，|贝壳|花得越少越好。|第一根：|{a}到{b}。',
  capNext: '下一根：|{a}到{b}。|建，|还是不要？',
  pBuilt: '建好了！',
  pPass: '水獭船长|划走了。',
  pBack: '退回来了。',
  capGlow: '亮起来的是：|建好的绳桥，|还有木筏上|更便宜的绳桥。|从{a}到{b}，|能绕过去吗？',
  capLoop: '哎呀！|{a}和{b}|早就连上了。|这根绳桥|围成了一个圈，|白花了{shells}。',
  capStrand: '糟糕！|这是去{x}的|最后一根绳桥。|退回去，|再想一想。',

  hint1: '看看|亮起来的绳桥：|建好的，|还有更便宜、|还没送来的。|走这些绳桥，|能从{a}|走到{b}吗？',
  hint1L1: '看看|{a}和{b}的|旗子。|颜色|一样吗？',
  hint2Way: '能！|{path}。|这根|用不着，|说“不要”吧。',
  hint2Built: '{a}和{b}|已经连上了：|{path}。|说“不要”吧。',
  hint2None: '走不过去！|更便宜的绳桥|连不起|{a}和{b}。|建吧！',
  hint2NoneL1: '旗子颜色|不一样：|{a}和{b}|还没连上。|建吧！',

  panelTitle: '水獭船长的木筏',
  glow: '更便宜的绳桥',
  left: '木筏上还有：',
  leftNone: '这是最后一根了。',
  offerLbl: '这一根：{a}到{b}，{shells}',

  resTitle: '大家都能串门啦！',
  resSub: '你花了{shells}。',
  barMine: '你的绳桥',
  barBest: '最省的连法',
  noteBest: '这就是|最省的连法！',
  noteMore: '{rope}|用不着：|有更便宜的路|可以绕过去。',
  tryAgain: '再试一次',
  seeMap: '看看地图',
  next: '下一关',
  starsLbl: '3 颗星里得了 {n} 颗',

  mapTitle: '按价格排好队',
  modeK: '便宜的先来',
  modeP: '从港湾岛长出去',
  mapSubK: '要是水獭船长|先送最便宜的，|规则就很简单：|不会围成圈的|就建。|建出来的，|正好是|最省的连法。',
  mapSubK1: '今天水獭船长|先送的就是|最便宜的，|规则很简单：|不会围成圈的|就建。|建出来的，|正好是|最省的连法。',
  mapSubK3: '今天水獭船长|先送最贵的，|规则就反过来了：|除非是|去某座岛的|最后一条路，|都说“不要”。',
  mapSubP: '也可以|从港湾岛出发，|每次|往外加一根|通到新岛的、|最便宜的绳桥。|建出来的|还是这几根。',
  step0: '开始',
  stepLbl: '第 {k} 步',
  stepDone: '第 {k} 步 · 算好了',
  k0: '每座岛|先插着|自己颜色的旗子。|从最便宜的开始，|一根一根看。',
  kTake: '{shells}，|{a}–{b}：|旗子颜色不一样，|建了能把|两群岛连起来。|建！',
  kSkip: '{shells}，|{a}–{b}：|旗子颜色|已经一样了，|建了会围成圈。|跳过。',
  kEnd: '算好了！|{c} 根绳桥，|{s}，|就是|最省的连法。',
  p0: '从港湾岛出发。|每一步，|从连好的岛|往外找|通到新岛的、|最便宜的绳桥。',
  pTake: '通到新岛的绳桥里，|{a}–{b}|最便宜：|{shells}。|建！',
  pEnd: '算好了！|还是这 {c} 根绳桥，|{s}。',
  yourBuilt: '你：建了',
  yourPassed: '你：不要',
  yourNone: '没送来',
  legTake: '最省的连法里有',
  legLoop: '会围成圈',
  legMatch: '你选对了',
  legMiss: '你选的不一样',
  mapAlt: '地图：左边是按价格排好的 {n} 根绳桥，右边是小小的海湾。从最便宜的看起，不会围成圈的就建，建出来的 {c} 根就是最省的连法。',
  prevStep: '上一步',
  nextStep: '下一步',
  rowLbl: '{rope}。{status}。{choice}。',
  stTake: '最省的连法里有',
  stLoop: '会围成圈',
  stWait: '还没看到',
  chMatch: '选对了',
  chMiss: '和最省的连法不一样',

  shell1: '1 个贝壳',
  shellN: '{n} 个贝壳',
  ropeName: '{a}–{b}（{n}）',
  and: '和',
  comma: '、',
  arrow: ' →|',

  sayOffer: '下一根：{a}到{b}，{shells}。{joined}',
  sayJoinedYes: '{a}和{b}已经连上了。',
  sayJoinedNo: '{a}和{b}还没连上。',
  sayBuilt: '建好了。{a}和{b}连上了。',
  sayPassed: '不要了。水獭船长划走了。',
  sayBack: '退回来了。',
  sayKept: '留着了。这个圈留下了。',
  sayResult: '大家都能串门啦！你花了{shells}。最省的连法要{best}。',
  sayStars: '3 颗星里得了 {n} 颗。',
  sayUnlocked: '下一关开了。',
  sayHintOff: '提示关了。',
  sayLensOff: '不看更便宜的绳桥了。',
  sayMap: '地图：按价格排好队的绳桥。',
  sayIsland: '{name}，旗子是{flag}的。',
  f_orange: '橙色',
  f_green: '绿色',
  f_purple: '紫色',
  f_pink: '粉色',
  f_blue: '蓝色',
  f_teal: '青色',
  f_gold: '金色',
};

export const strings = createStrings<Key>({ en, zh });
export const { say, raw, setText } = strings;
export type StringKey = Key;

/** Every island's name in both languages, for sizing labels and crops before a language is chosen. */
export const ISLAND_NAMES: Readonly<Record<'en' | 'zh', Readonly<Record<string, string>>>> = {
  en: Object.fromEntries(Object.entries(en).filter(([k]) => k.startsWith('n_')).map(([k, v]) => [k.slice(2), v])),
  zh: Object.fromEntries(Object.entries(zh).filter(([k]) => k.startsWith('n_')).map(([k, v]) => [k.slice(2), v])),
};

export const zhNow = (): boolean => getLang() === 'zh';

export function islandName(id: IslandId): string {
  return say(`n_${id}` as Key);
}

/** The short name, for the map: "Lighthouse", "Gull". */
export function shortName(id: IslandId): string {
  const key = `s_${id}`;
  return strings.has(key) ? say(key) : islandName(id);
}

/** The letter on the map's circle: the first letter in English (unique within each level), a character in Chinese. */
const ZH_LETTER: Readonly<Record<string, string>> = {
  harbour: '港',
  pine: '松',
  carrot: '萝',
  flower: '花',
  mushroom: '蘑',
  lighthouse: '灯',
  apple: '苹',
  windmill: '风',
  strawberry: '莓',
  palm: '椰',
  gull: '鸥',
};

export function letterOf(id: IslandId): string {
  return zhNow() ? ZH_LETTER[id] : islandName(id).charAt(0);
}

/** "{n} shells", "1 shell" / "{n} 个贝壳". */
export function shells(n: number): string {
  return n === 1 ? say('shell1') : say('shellN', { n });
}

/** "Carrot–Flower (2)" / "萝卜岛–花花岛（2）". */
export function ropeTitle(a: IslandId, b: IslandId, price: number): string {
  return say('ropeName', { a: islandName(a), b: islandName(b), n: price });
}

/** "Palm and Gull Rock", "A, B and C" / "椰子岛和海鸥礁", "A、B和C". */
export function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(say('comma')) + say('and') + items[items.length - 1];
}

/** "Pine → Harbour → Carrot", breaking after an arrow in Chinese (the wrap mark stays in, for raw strings). */
export function pathWords(ids: readonly IslandId[]): string {
  return ids.map(islandName).join(raw('arrow'));
}

export function levelName(id: number): string {
  return say(`level${id}` as Key);
}

export { plain };
