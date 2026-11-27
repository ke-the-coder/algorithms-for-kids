/**
 * Every word the game shows or speaks, in English and 简体中文.
 *
 * `{name}` is a placeholder. In Chinese strings a `|` marks a place where the
 * line may wrap, so a phrase is never split in the middle; it is never shown.
 */

export type Lang = 'en' | 'zh';

const en = {
  title: 'River Crossing',

  undo: 'Undo',
  restart: 'Restart',
  hint: 'Hint',
  crossings: 'Crossings',
  crossingsLabel: 'Crossings: {n}',
  soundOn: 'Sound is on. Tap to turn it off',
  soundOff: 'Sound is off. Tap to turn it on',
  fullscreenEnter: 'Fill the whole screen',
  fullscreenExit: 'Leave full screen',
  lang: 'Language',
  go: 'Go!',
  goAcross: 'Go across',
  goBack: 'Go back across',
  boat: 'Boat',
  scene: 'The river',

  'item.farmer': 'farmer',
  'item.wolf': 'wolf',
  'item.sheep': 'sheep',
  'item.cabbage': 'cabbage',
  'Item.farmer': 'Farmer',
  'Item.wolf': 'Wolf',
  'Item.sheep': 'Sheep',
  'Item.cabbage': 'Cabbage',

  onBoatBank: '{Item}. Tap to put in the boat',
  onFarBank: '{Item}, on the other side',
  inBoat: '{Item}, in the boat. Tap to take out',
  hintBoard: '{Item}. Hint: put the {item} in the boat',
  hintUnboard: '{Item}, in the boat. Hint: take the {item} out',
  eyeing: '{Item}, eyeing the {other}',
  worried: '{Item}, looking worried',

  intro: 'Tap someone to put them in the boat. Get everyone across!',

  uhoh: 'Uh-oh!',
  why: 'Without the farmer, the {threat} can’t be left with the {victim}.',
  goBackStep: 'Go back a step',
  away: 'away',

  'q.who-cant-stay': 'Who can’t be left alone together?',
  'q.who-is-waiting': 'Who is still waiting on the other side?',
  'q.can-bring-back': 'Can the boat bring someone back, too?',
  'q.who-is-safe-with': 'Who is safe to leave with the {companion}?',
  'q.who-is-left': 'Who is left to bring across?',
  showMe: 'Show me',
  closeHint: 'Close the hint',
  'try.across': 'Try taking the {item} across.',
  'try.back': 'Try taking the {item} back.',
  'try.emptyAcross': 'Try crossing with an empty boat.',
  'try.emptyBack': 'Try going back with an empty boat.',
  'try.go': 'Now tap Go!',
  'try.unboard': 'Let the {item} hop out first.',

  youDidIt: 'You did it!',
  countPre: '',
  countPost: 'crossings',
  best: 'That’s the fewest possible!',
  invite: 'Can you do it in {best}?',
  playAgain: 'Play again',
  seeMap: 'See the map',
  stars: '{n} out of 3 stars',

  mapTitle: 'The puzzle map',
  mapSub: 'Each picture is one situation. Solving the puzzle means finding a path from Start to Home.',
  back: 'Back',
  start: 'Start',
  home: 'Home',
  yourPath: 'Your path: {n} crossings',
  shortest: 'Shortest path: {n} crossings',
  notSafe: 'Not safe: a dead end',
  mapSummary:
    'A map of the puzzle. Your path from Start to Home took {n} crossings. The shortest path takes {best}.',
  nodeBanks: 'Left bank: {left}. Right bank: {right}.',
  nodeEmpty: 'empty',
  nodeUnsafe: 'Not safe.',
  nodeVisited: 'On your path.',
  listJoin: ', ',
};

type Key = keyof typeof en;

const zh: Record<Key, string> = {
  title: '农夫过河',

  undo: '撤销',
  restart: '重来',
  hint: '提示',
  crossings: '过河次数',
  crossingsLabel: '过河次数：{n}',
  soundOn: '声音已打开。点一下关闭',
  soundOff: '声音已关闭。点一下打开',
  fullscreenEnter: '全屏显示',
  fullscreenExit: '退出全屏',
  lang: '语言',
  go: '出发',
  goAcross: '过河',
  goBack: '划回去',
  boat: '小船',
  scene: '小河',

  'item.farmer': '农夫',
  'item.wolf': '狼',
  'item.sheep': '羊',
  'item.cabbage': '白菜',
  'Item.farmer': '农夫',
  'Item.wolf': '狼',
  'Item.sheep': '羊',
  'Item.cabbage': '白菜',

  onBoatBank: '{Item}。点一下让它上船',
  onFarBank: '{Item}，在对岸',
  inBoat: '{Item}，在船上。点一下让它下船',
  hintBoard: '{Item}。提示：让{item}上船',
  hintUnboard: '{Item}，在船上。提示：让{item}下船',
  eyeing: '{Item}，正盯着{other}',
  worried: '{Item}，有点担心',

  intro: '点一点谁，|谁就上船。|把大家都|送到对岸！',

  uhoh: '哎呀！',
  why: '农夫不在，|{threat}和{victim}|不能单独|待在一起。',
  goBackStep: '回到上一步',
  away: '不在',

  'q.who-cant-stay': '谁和谁|不能单独|待在一起？',
  'q.who-is-waiting': '对岸|还有谁|在等着？',
  'q.can-bring-back': '小船|也能把谁|带回来吗？',
  'q.who-is-safe-with': '谁和{companion}|待在一起|是安全的？',
  'q.who-is-left': '还剩谁|没有过河？',
  showMe: '告诉我',
  closeHint: '关闭提示',
  'try.across': '试试把{item}|带过河。',
  'try.back': '试试把{item}|带回去。',
  'try.emptyAcross': '试试空船|划过去。',
  'try.emptyBack': '试试空船|划回去。',
  'try.go': '现在点|“出发”！',
  'try.unboard': '先让{item}|下船。',

  youDidIt: '成功啦！',
  countPre: '过河',
  countPost: '次',
  best: '这是最少的次数！',
  invite: '能只用 {best} 次吗？',
  playAgain: '再玩一次',
  seeMap: '看地图',
  stars: '{n} 颗星（共 3 颗）',

  mapTitle: '谜题地图',
  mapSub: '每张小图|是一种情况。|解开谜题，|就是找到一条|从起点|走到家的路。',
  back: '返回',
  start: '起点',
  home: '到家',
  yourPath: '你的路线：|{n} 次',
  shortest: '最短路线：|{n} 次',
  notSafe: '不安全：|此路不通',
  mapSummary: '谜题地图。你从起点到家的路线过河 {n} 次。最短的路线是 {best} 次。',
  nodeBanks: '左岸：{left}。右岸：{right}。',
  nodeEmpty: '空',
  nodeUnsafe: '不安全。',
  nodeVisited: '在你的路线上。',
  listJoin: '、',
};

const STRINGS: Record<Lang, Record<Key, string>> = { en, zh };
const STORAGE_KEY = 'river-crossing.lang';

export type StringKey = Key;
export type Vars = Record<string, string | number>;

function readStored(): Lang | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'en' || stored === 'zh' ? stored : null;
  } catch {
    return null;
  }
}

function browserLang(): Lang {
  const preferred = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  for (const tag of preferred) {
    const lower = (tag ?? '').toLowerCase();
    if (lower.startsWith('zh')) return 'zh';
    if (lower.startsWith('en')) return 'en';
  }
  return 'en';
}

let current: Lang = readStored() ?? browserLang();
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Private windows may refuse storage; the choice then lasts for this visit.
  }
  for (const listener of listeners) listener();
}

export function onLangChange(listener: () => void): void {
  listeners.add(listener);
}

function fill(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

/** The raw string, wrap marks included. Use `say` or `setText` to show it. */
function raw(key: StringKey, vars?: Vars): string {
  return fill(STRINGS[current][key] ?? en[key] ?? key, vars);
}

/** A plain string for labels read by screen readers and for attributes. */
export function say(key: StringKey, vars?: Vars): string {
  return raw(key, vars).split('|').join('');
}

/** The name of an item, e.g. "wolf" / "狼". Unknown items fall back to their id. */
export function itemName(item: string, capital = false): string {
  const key = `${capital ? 'Item' : 'item'}.${item}` as StringKey;
  return key in en ? say(key) : item;
}

/**
 * Puts a string on screen. Each run between wrap marks becomes an unbreakable
 * chunk, so Chinese text wraps between phrases rather than inside them.
 */
export function setText(element: Element, key: StringKey, vars?: Vars): void {
  const chunks = raw(key, vars).split('|');
  if (chunks.length === 1) {
    element.textContent = chunks[0];
    return;
  }
  element.textContent = '';
  for (const chunk of chunks) {
    const span = document.createElement('span');
    span.className = 'phrase';
    span.textContent = chunk;
    element.append(span);
  }
}
