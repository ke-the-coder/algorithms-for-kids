/**
 * Every word the game shows or speaks, in English and 简体中文.
 *
 * `{name}` is a placeholder. In Chinese strings a `|` marks a place where the
 * line may wrap, so a phrase is never split in the middle; it is never shown.
 * Choosing, remembering and wrapping live in @shared/i18n.
 *
 * Lines about the golden acorn come in pairs: `.gold` for the golden levels
 * and `.prickly` for the level where the last one is a prickly chestnut.
 */
import { createStrings, getLang, onLangChange, setLang, type Lang, type Vars } from '@shared/i18n';

const en = {
  title: 'Golden Acorn',
  tagline: 'Take turns with Beep the robot. Whoever gets the golden acorn wins!',

  undo: 'Undo',
  restart: 'Restart',
  hint: 'Hint',
  levels: 'Levels',
  game: 'Game',
  back: 'Back',
  lang: 'Language',
  soundOn: 'Sound is on. Tap to turn it off',
  soundOff: 'Sound is off. Tap to turn it on',
  fullscreenEnter: 'Fill the whole screen',
  fullscreenExit: 'Leave full screen',

  you: 'You, the squirrel',
  beep: 'Beep the robot',
  yourTurn: 'Your turn',
  beepTurn: 'Beep’s turn',
  scene: 'The log',

  take: 'Take!',
  takeLabel: 'Take {n}',
  takeNone: 'Take. Pick some acorns first',
  acorns1: '1 acorn',
  acornsN: '{n} acorns',
  leftFor: '{n} left for Beep',
  'looks.1': 'Looks 1 move ahead',
  'looks.2': 'Looks 2 moves ahead',
  'looks.end': 'Sees to the end',
  'looksShort.1': '1 move ahead',
  'looksShort.2': '2 moves ahead',
  'looksShort.end': 'to the end',
  intro: 'Tap 1 or 2 acorns, then Take. Get the golden acorn to win!',

  takeList: 'take {list}',
  listSep: ', ',
  listOr: ' or ',
  listAnd: ' and ',
  'goal.gold': 'Get the golden acorn',
  'goal.prickly': 'Don’t get the prickly one!',
  'end.gold': 'golden acorn wins',
  'end.prickly': 'prickly one loses',

  acornPick: 'Acorn {n}. Tap to pick {k}',
  acornPicked: 'Acorn {n}, picked. Tap to put back',
  acornWait: 'Acorn {n}',
  goldName: 'The golden acorn',
  pricklyName: 'The prickly chestnut',

  whoFirst: 'Who goes first?',
  meFirst: 'Me',
  beepFirst: 'Beep',

  thinking: 'Beep is thinking…',
  takeN: 'take {k}',
  leftPre: '',
  leftPost: 'left',
  canWin: 'I can win from here!',
  allBad: 'Oh no… every move looks bad for me.',
  cantSee: 'I can’t see past your next turn.',
  seeOwn: 'I can only see my own move.',

  uhoh: 'Uh-oh!',
  uhohWhy: 'From {n}, Beep can see a way to win.',
  takeBack: 'Take my move back',
  playOn: 'Play on',

  hintQ: 'After your turn, how many will Beep have?',
  hintChoice: 'Which pile do you want to leave Beep?',
  showMe: 'Show me',
  closeHint: 'Close the hint',
  hintMove: 'Take {k}, and leave Beep {n}.',
  hintTake: 'Now tap Take, and leave Beep {n}.',
  noSafe: 'No move is safe from here.',
  backToTurn: 'Go back to where it turned',

  'youWin.gold': 'You got the golden acorn!',
  'youWin.prickly': 'Beep got the prickly one!',
  'beat.1': 'You beat Beep, who looks 1 move ahead.',
  'beat.2': 'You beat Beep, who looks 2 moves ahead.',
  'beat.end': 'You beat Beep, who sees to the end.',
  nextStar: 'Win again with a new pile for the next star.',
  allStars: 'All three stars!',
  newLevel: 'Level {n} is open!',
  stars: '{n} out of 3 stars',
  nextLevel: 'Next level',
  playAgain: 'Play again',
  seeMap: 'See the map',
  'beepWins.gold': 'Beep got the golden acorn',
  'beepWins.prickly': 'You got the prickly one',
  goodGame: 'Good game! Want to try that bit again?',

  level: 'Level {n}',
  locked: 'Locked',
  levelLabel: 'Level {n}. {stars}. {rule}. {pile}. {end}. Beep {looks}.',
  levelLocked: 'Level {n}. Locked.',
  levelsTitle: 'Choose a level',

  youTook: 'You took {k}. {n} left.',
  beepTook: 'Beep took {k}. {n} left.',
  pickedSay: '{k} picked. {n} left for Beep.',
  youFirst: 'You go first.',
  beepGoesFirst: 'Beep goes first.',

  mapTitle: 'The game map',
  mapSub: 'Each stone is how many acorns are left. Leave Beep on a magic stone, and Beep can’t win.',
  tabStones: 'The stones',
  tabThinks: 'How Beep thinks',
  yourHops: 'Your turns',
  beepHops: 'Beep’s turns',
  magic: 'Magic stone',
  notMagic: 'Not magic',
  turned: 'Here it turned',
  slipped: 'Lucky: Beep didn’t see it',
  betterKey: 'A better move',
  better: 'Better: take {k}, leave {n}',
  betterFirst: 'Better: go first',
  betterSecond: 'Better: let Beep go first',
  turnedFirst: 'Here it turned: you went first',
  turnedSecond: 'Here it turned: Beep went first',
  start: 'Start',
  stoneLabel: '{n} left.',
  stoneMagic: 'Magic.',
  mapSummary: 'The game map, from {start} down to 0. Magic stones: {magic}.',
  findTitle: 'How to find the magic stones: start at the end',
  'find.g12.1': '0 is magic: if Beep is left 0, you took the golden acorn.',
  'find.g12.2': 'Leave Beep 1 or 2, and Beep takes the golden acorn. So 1 and 2 are not magic.',
  'find.g12.3': 'Leave Beep 3: whatever Beep takes, you can take the rest. So 3 is magic. Keep going back…',
  'find.g123.1': '0 is magic: if Beep is left 0, you took the golden acorn.',
  'find.g123.2': 'Leave Beep 1, 2 or 3, and Beep takes the golden acorn. So 1, 2 and 3 are not magic.',
  'find.g123.3': 'Leave Beep 4: whatever Beep takes, you can take the rest. So 4 is magic. Keep going back…',
  'find.p12.1': '1 is magic: if Beep is left 1, Beep has to take the prickly one.',
  'find.p12.2': 'Leave Beep 2 or 3, and Beep can leave you just the prickly one. So 2 and 3 are not magic.',
  'find.p12.3': 'Leave Beep 4: whatever Beep takes, you can leave Beep 1 again. So 4 is magic. Keep going back…',
  'find.g134.1': '0 is magic: if Beep is left 0, you took the golden acorn. 1 is not: Beep takes it.',
  'find.g134.2': '2 is magic: Beep can only take 1, and then you take the golden acorn.',
  'find.g134.3': 'A stone is magic when every move from it lands on a stone that isn’t. So 7 is magic: it leads to 6, 4 or 3. Keep going back…',
  'find.any.1': 'The last stone is where the game ends. Is it good to leave Beep there?',
  'find.any.2': 'A stone is not magic if one move from it lands on a magic stone.',
  'find.any.3': 'A stone is magic if every move from it lands on a stone that isn’t. Keep going back…',

  treeTitle: 'How Beep thinks · for grown-ups',
  'treeSub.end': 'Beep tries every move, then every reply, to the end of the game. This is minimax.',
  'treeSub.cut': 'Beep tries every move, then every reply, as far as it can see. This is minimax, cut off at its look-ahead.',
  from: 'From {n} acorns, Beep to move',
  position: 'Position',
  lookAhead: 'Beep looks',
  maxRow: 'Beep · MAX',
  minRow: 'You · MIN',
  treeP:
    'On its own turn, Beep takes the highest score (MAX). On your turn, it expects your best reply, which is the lowest score for Beep (MIN).',
  keyMax: 'Beep’s turn',
  keyMin: 'Your turn',
  keyEnd: 'Game over',
  keyPlus: 'Beep wins',
  keyMinus: 'you win',
  keyUnknown: 'can’t see that far',
  keyPruned: 'Skipped. One reply already beats that move, so the rest can’t change Beep’s choice (alpha-beta pruning).',
  'keyCut.1': 'A Beep that looks 1 move ahead stops at the dotted line and scores what it can’t see as “?”.',
  'keyCut.2': 'A Beep that looks 2 moves ahead stops at the dotted line and scores what it can’t see as “?”.',
  'cutShort.1': 'looks 1 ahead: stops here',
  'cutShort.2': 'looks 2 ahead: stops here',
  choice: 'Beep’s choice: take {k}, leave you {n}.',
  choiceTie: 'Beep can’t tell {list} apart, so it picks one at random.',
  tooBig: 'Too big to draw from here',
  treeSummary: 'Beep’s search tree from {n} acorns. {choice}',
};

type Key = keyof typeof en;

const zh: Record<Key, string> = {
  title: '金橡子',
  tagline: '和机器人哔哔|轮流拿橡子，|谁拿到金橡子|谁就赢！',

  undo: '撤销',
  restart: '重来',
  hint: '提示',
  levels: '关卡',
  game: '游戏',
  back: '返回',
  lang: '语言',
  soundOn: '声音已打开。点一下关闭',
  soundOff: '声音已关闭。点一下打开',
  fullscreenEnter: '全屏显示',
  fullscreenExit: '退出全屏',

  you: '你（小松鼠）',
  beep: '机器人哔哔',
  yourTurn: '轮到你',
  beepTurn: '轮到哔哔',
  scene: '木头',

  take: '拿走',
  takeLabel: '拿走 {n} 个',
  takeNone: '拿走。先选好橡子',
  acorns1: '1 个橡子',
  acornsN: '{n} 个橡子',
  leftFor: '留给哔哔 {n} 个',
  'looks.1': '往前看 1 步',
  'looks.2': '往前看 2 步',
  'looks.end': '一直看到最后',
  'looksShort.1': '看 1 步',
  'looksShort.2': '看 2 步',
  'looksShort.end': '看到最后',
  intro: '点 1 个或 2 个橡子，|再点“拿走”。|拿到金橡子|就赢！',

  takeList: '拿 {list} 个',
  listSep: '、',
  listOr: ' 或 ',
  listAnd: '和',
  'goal.gold': '拿到金橡子就赢',
  'goal.prickly': '别拿到刺球！',
  'end.gold': '拿到金橡子就赢',
  'end.prickly': '拿到刺球就输',

  acornPick: '第 {n} 个橡子。点一下拿 {k} 个',
  acornPicked: '第 {n} 个橡子，已选好。点一下放回去',
  acornWait: '第 {n} 个橡子',
  goldName: '金橡子',
  pricklyName: '刺球',

  whoFirst: '谁先拿？',
  meFirst: '我先',
  beepFirst: '哔哔先',

  thinking: '哔哔在想……',
  takeN: '拿 {k} 个',
  leftPre: '剩',
  leftPost: '个',
  canWin: '这下|我能赢了！',
  allBad: '哎呀……|怎么拿|都不妙。',
  cantSee: '再往后，|我就看不到了。',
  seeOwn: '我只能|看到|自己这一步。',

  uhoh: '哎呀！',
  uhohWhy: '剩 {n} 个时，|哔哔已经看到|赢的办法了。',
  takeBack: '收回这一步',
  playOn: '接着玩',

  hintQ: '你拿完以后，|会给哔哔|留下几个？',
  hintChoice: '你想给哔哔|留下多少个？',
  showMe: '告诉我',
  closeHint: '关闭提示',
  hintMove: '拿 {k} 个，|给哔哔|留下 {n} 个。',
  hintTake: '现在点“拿走”，|给哔哔|留下 {n} 个。',
  noSafe: '从这里开始，|怎么拿|都不安全了。',
  backToTurn: '回到关键的那一步',

  'youWin.gold': '你拿到|金橡子啦！',
  'youWin.prickly': '哔哔拿到了|刺球！',
  'beat.1': '你赢了|往前看 1 步的|哔哔！',
  'beat.2': '你赢了|往前看 2 步的|哔哔！',
  'beat.end': '你赢了|一直看到最后的|哔哔！',
  nextStar: '换一堆橡子|再赢一次，|就能再得|一颗星。',
  allStars: '三颗星|都拿到了！',
  newLevel: '第 {n} 关|打开了！',
  stars: '{n} 颗星（共 3 颗）',
  nextLevel: '下一关',
  playAgain: '再玩一次',
  seeMap: '看地图',
  'beepWins.gold': '这次哔哔|拿到了金橡子',
  'beepWins.prickly': '这次你|拿到了刺球',
  goodGame: '玩得真好！|要不要|回去再试一次？',

  level: '第 {n} 关',
  locked: '还没解锁',
  levelLabel: '第 {n} 关。{stars}。{rule}。{pile}。{end}。哔哔{looks}。',
  levelLocked: '第 {n} 关。还没解锁。',
  levelsTitle: '选一关',

  youTook: '你拿了 {k} 个。还剩 {n} 个。',
  beepTook: '哔哔拿了 {k} 个。还剩 {n} 个。',
  pickedSay: '选了 {k} 个。留给哔哔 {n} 个。',
  youFirst: '你先拿。',
  beepGoesFirst: '哔哔先拿。',

  mapTitle: '游戏地图',
  mapSub: '每块石头|表示还剩几个橡子。|把哔哔留在|魔法石上，|哔哔就赢不了。',
  tabStones: '石头路',
  tabThinks: '哔哔怎么想',
  yourHops: '你拿的',
  beepHops: '哔哔拿的',
  magic: '魔法石',
  notMagic: '不是魔法石',
  turned: '关键的一步',
  slipped: '好险：哔哔没看出来',
  betterKey: '更好的走法',
  better: '更好：拿 {k} 个，留下 {n} 个',
  betterFirst: '更好：自己先拿',
  betterSecond: '更好：让哔哔先拿',
  turnedFirst: '关键的一步：你先拿了',
  turnedSecond: '关键的一步：让哔哔先拿了',
  start: '开始',
  stoneLabel: '剩 {n} 个。',
  stoneMagic: '魔法石。',
  mapSummary: '游戏地图，从 {start} 到 0。魔法石：{magic}。',
  findTitle: '怎样找到魔法石：|从最后往前推',
  'find.g12.1': '0 是魔法石：|给哔哔留下 0 个，|说明金橡子|已经被你拿走了。',
  'find.g12.2': '给哔哔留下 1 或 2 个，|哔哔就能|拿到金橡子。|所以 1 和 2|不是魔法石。',
  'find.g12.3': '给哔哔留下 3 个：|不管它拿几个，|剩下的你都能拿走。|所以 3 是魔法石。|接着往前推……',
  'find.g123.1': '0 是魔法石：|给哔哔留下 0 个，|说明金橡子|已经被你拿走了。',
  'find.g123.2': '给哔哔留下 1、2 或 3 个，|哔哔就能|拿到金橡子。|所以 1、2、3|不是魔法石。',
  'find.g123.3': '给哔哔留下 4 个：|不管它拿几个，|剩下的你都能拿走。|所以 4 是魔法石。|接着往前推……',
  'find.p12.1': '1 是魔法石：|给哔哔留下 1 个，|哔哔就只能|拿走刺球。',
  'find.p12.2': '给哔哔留下 2 或 3 个，|哔哔就能|只给你留下刺球。|所以 2 和 3|不是魔法石。',
  'find.p12.3': '给哔哔留下 4 个：|不管它拿几个，|你都能再给它|留下 1 个。|所以 4 是魔法石。|接着往前推……',
  'find.g134.1': '0 是魔法石：|给哔哔留下 0 个，|说明金橡子|已经被你拿走了。|1 不是：|哔哔会把它拿走。',
  'find.g134.2': '2 是魔法石：|哔哔只能拿 1 个，|然后金橡子|就是你的了。',
  'find.g134.3': '如果从一块石头|怎么走|都落不到魔法石上，|它就是魔法石。|所以 7 是魔法石：|它只能走到 6、4 或 3。|接着往前推……',
  'find.any.1': '最后一块石头|是游戏结束的地方。|把哔哔留在那里|好不好？',
  'find.any.2': '如果从一块石头|有一步|能落到魔法石上，|它就不是魔法石。',
  'find.any.3': '如果从一块石头|怎么走|都落不到魔法石上，|它就是魔法石。|接着往前推……',

  treeTitle: '哔哔是怎么想的 · 给大人看',
  'treeSub.end': '哔哔把每一种拿法、|每一种回应|都试一遍，|一直试到游戏结束。|这就是极小化极大（minimax）。',
  'treeSub.cut': '哔哔把每一种拿法、|每一种回应|都试一遍，|直到它看不到的地方。|这就是在前瞻步数处|截断的极小化极大。',
  from: '局面：剩 {n} 个，轮到哔哔',
  position: '局面',
  lookAhead: '哔哔看',
  maxRow: '哔哔 · MAX',
  minRow: '你 · MIN',
  treeP:
    '轮到自己时，|哔哔选分数最高的（MAX）；|轮到你时，|它假设你会选最好的回应，|也就是对哔哔来说|分数最低的（MIN）。',
  keyMax: '哔哔的回合',
  keyMin: '你的回合',
  keyEnd: '游戏结束',
  keyPlus: '哔哔赢',
  keyMinus: '你赢',
  keyUnknown: '看不到那么远',
  keyPruned: '不用看：|已经有一种回应|能打败这一步，|其他回应|改变不了哔哔的选择|（α-β 剪枝）。',
  'keyCut.1': '只往前看 1 步的哔哔，|看到虚线就停下，|看不到的地方|记作“?”。',
  'keyCut.2': '只往前看 2 步的哔哔，|看到虚线就停下，|看不到的地方|记作“?”。',
  'cutShort.1': '看 1 步：到这里为止',
  'cutShort.2': '看 2 步：到这里为止',
  choice: '哔哔的选择：|拿 {k} 个，|给你留下 {n} 个。',
  choiceTie: '哔哔分不出|{list}|哪个更好，|所以随便挑一个。',
  tooBig: '从这里画出来太大了',
  treeSummary: '哔哔从 {n} 个橡子开始的搜索树。{choice}',
};

const strings = createStrings<Key>({ en, zh });

export type StringKey = Key;
export { getLang, onLangChange, setLang, type Lang, type Vars };

export const say = strings.say;
export const raw = strings.raw;
export const setText = strings.setText;
export const hasKey = strings.has;

/** "1 or 2", "1, 2 or 3", "1、2 或 3": a list joined the way each language joins a choice. */
export function orList(items: readonly (string | number)[]): string {
  const words = items.map(String);
  if (words.length <= 1) return words.join('');
  return words.slice(0, -1).join(say('listSep')) + say('listOr') + words[words.length - 1];
}

/** "take 1 or 2" for a level's allowed counts. */
export function takeRule(take: readonly number[]): string {
  return say('takeList', { list: orList(take) });
}

export function acornCount(n: number): string {
  return n === 1 ? say('acorns1') : say('acornsN', { n });
}

/** The suffix for look-ahead strings: `.1`, `.2` or `.end`. */
export function lookKey(lookAhead: number | 'end'): '1' | '2' | 'end' {
  return lookAhead === 1 ? '1' : lookAhead === 2 ? '2' : 'end';
}

/** The suffix for golden-acorn strings: `.gold` or `.prickly`. */
export function endKey(lastWins: boolean): 'gold' | 'prickly' {
  return lastWins ? 'gold' : 'prickly';
}
