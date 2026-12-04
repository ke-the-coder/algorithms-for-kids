/**
 * The message slot's contents: the captions, the hint cards, "Too much!",
 * "Even fewer?", the elephant's "My coin jars" card and the win card. Each
 * builder returns a fresh element; buttons carry `data-act` and are handled
 * by the game.
 */
import { button, el, fragment } from '@shared/dom';
import type { Vars } from '@shared/i18n';
import { miniMat } from '../art/coins';
import { icons } from '../art/icons';
import { coinPic, headPic } from '../art/symbols';
import { list, one, say, setText, type StringKey } from '../i18n';
import type { FirstAsk, Move } from '../logic/hint';
import type { Stars } from '../logic/progress';

function icon(name: keyof typeof icons, className = ''): DocumentFragment {
  const art = fragment(icons[name]);
  if (className) art.firstElementChild?.classList.add(className);
  return art;
}

function text(tag: 'p' | 'h2' | 'span' | 'div', className: string, key: StringKey, vars?: Vars): HTMLElement {
  const node = el(tag, className);
  setText(node, key, vars);
  return node;
}

function actionButton(className: string, act: string, label: StringKey, iconName?: keyof typeof icons, iconAfter = false): HTMLButtonElement {
  const node = button(`toy pill ${className}`, act);
  const words = el('span');
  words.textContent = say(label);
  if (iconName && !iconAfter) node.append(icon(iconName));
  node.append(words);
  if (iconName && iconAfter) node.append(icon(iconName));
  return node;
}

/** A row of little coins: (4)(1)(1), or (3)+(3), or (?)(?), with an optional count. */
export function coinRow(coins: readonly (number | '?')[], options: { plus?: boolean; total?: number; good?: boolean } = {}): HTMLElement {
  const row = el('span', 'coins');
  coins.forEach((v, i) => {
    if (i && options.plus) row.append(el('i', '', {}, ['+']));
    row.append(v === '?' ? el('span', 'qc', {}, ['?']) : fragment(coinPic(v)));
  });
  if (options.total !== undefined) row.append(el('span', `tot${options.good ? ' good' : ''}`, {}, [String(options.total)]));
  return row;
}

const questionMarks = (n: number): '?'[] => Array.from({ length: n }, () => '?' as const);

/** A caption: a line of words with a small icon, in the message slot. */
export function caption(key: StringKey, vars?: Vars, iconName: keyof typeof icons = 'tap'): HTMLElement {
  const node = el('div', 'caption');
  node.append(icon(iconName), text('span', '', key, vars));
  return node;
}

/** The first hint: a question. */
export function hintAsk(ask: FirstAsk): HTMLElement {
  const node = el('div', 'msg hintcard');
  const q = el('span', 'q');
  let words: HTMLElement;
  if (ask.kind === 'count') {
    words = text('p', '', ask.fewest === 1 ? 'hint1One' : 'hint1', { b: ask.fewest, p: ask.price });
    q.append(fragment(miniMat(ask.price, [])), coinRow(questionMarks(ask.fewest)));
  } else {
    words = text('p', '', 'hint1Jars', { list: list(ask.coins, 'or') });
    q.append(coinRow(ask.coins));
  }
  node.append(icon('bulb'), words, q);
  return node;
}

/** The second hint, in words: the move. */
export function hintSay(move: Move, matGroupJar: number | null): HTMLElement {
  const node = el('div', 'msg hintcard');
  let words: HTMLElement;
  if (move.kind === 'put') words = text('p', '', 'hintPut', { c: move.coin });
  else if (move.kind === 'pour') words = text('p', '', 'hintJar', { n: move.jar });
  else if (move.kind === 'pay') words = text('p', '', 'hintPay');
  else if (matGroupJar !== null) words = text('p', '', 'hintBackJar', { n: matGroupJar });
  else if (move.tryCoin !== null) words = text('p', '', 'hintBack', { c: move.value, d: move.tryCoin });
  else words = text('p', '', 'hintBackOnly', { c: move.value });
  node.append(icon('bulb'), words);
  return node;
}

/** "Too much!": a small picture of the mat with the overhang, one sentence, and Take it back. */
export function oopsCard(price: number, coins: readonly number[], before: number, value: number, total: number): HTMLElement {
  const node = el('div', 'msg oops', { role: 'alertdialog', 'aria-labelledby': 'oops-title', 'aria-describedby': 'oops-why' });
  const pic = el('div', 'pic');
  pic.append(fragment(miniMat(price, coins)));
  const heading = text('h2', '', 'oopsTitle');
  heading.id = 'oops-title';
  const why = before === 0 ? text('p', '', 'oopsWhyFirst', { c: value, p: price }) : text('p', '', 'oopsWhy', { a: before, c: value, s: total, p: price });
  why.id = 'oops-why';
  node.append(pic, heading, why, actionButton('primary', 'oopsBack', 'oopsBack', 'undo'));
  return node;
}

/** "Even fewer?": lavender, because nothing went wrong. Keep it only where there are no jars. */
export function fewerCard(price: number, coins: readonly number[], fewest: number, canKeep: boolean): HTMLElement {
  const node = el('div', 'msg think', { role: 'dialog', 'aria-labelledby': 'fewer-title', 'aria-describedby': 'fewer-why' });
  const heading = text('h2', '', 'fewerTitle');
  heading.id = 'fewer-title';
  const why = text('p', '', one(canKeep ? 'fewerWhy' : 'fewerWhyJar', fewest), { p: price, b: fewest });
  why.id = 'fewer-why';
  const pic = el('div', 'pic');
  pic.append(coinRow(coins, { total: coins.length }), icon('arrow', 'arr'), coinRow(questionMarks(fewest), { total: fewest, good: true }));
  const row = el('div', 'row');
  if (canKeep) row.append(actionButton('', 'keep', 'fewerKeep', 'check'));
  row.append(actionButton('primary', 'again', 'fewerAgain', 'restart'));
  node.append(fragment(headPic('think')), heading, why, pic, row);
  return node;
}

/** The elephant's card the first time the jars appear. It goes away on the first tap. */
export function jarsCard(): HTMLElement {
  const node = el('div', 'msg think intro', { role: 'status' });
  node.append(fragment(headPic('think')), text('h2', '', 'jarsTitle'), text('p', '', 'jarsSay'));
  return node;
}

/** The win card: the stars, "Just right!", the coins paid with their count, and where to go next. */
export function winCard(coins: readonly number[], stars: Stars, fewest: number, jarsFilled: number, hasNext: boolean): HTMLElement {
  const node = el('div', 'msg win', { role: 'dialog', 'aria-labelledby': 'win-title' });
  const starRow = el('div', 'stars', { role: 'img', 'aria-label': say('starsLbl', { s: stars }) });
  for (let i = 0; i < 3; i += 1) starRow.append(icon('star', i < stars ? 'on' : 'off'));
  const heading = text('h2', '', 'winTitle');
  heading.id = 'win-title';
  const score = el('span', 'score', { 'aria-label': say(one('winScore', coins.length), { k: coins.length }) });
  const count = el('b');
  count.textContent = String(coins.length);
  score.append(coinRow(coins, { plus: true }), count, text('span', 'unit', one('winUnit', coins.length)));
  const scoreRow = el('div');
  scoreRow.append(score);
  node.append(starRow, heading, scoreRow);
  if (stars === 3) node.append(text('div', 'best', 'winBest'));
  else node.append(text('div', 'best more', one('winMore', fewest), { b: fewest }));
  if (jarsFilled > 1) node.append(text('div', 'best jars', 'winJars', { n: jarsFilled }));
  const row = el('div', 'row');
  row.append(actionButton('', 'again', 'again', 'restart'), actionButton('', 'seeMap', 'seeMap', 'map'));
  if (hasNext) row.append(actionButton('primary', 'next', 'next', 'next', true));
  node.append(row);
  return node;
}
