/**
 * The message slot's contents: level 1's captions, the hint cards, the
 * wrong-move card, the stuck cards and the win card with its shelf of ways
 * found. Each builder returns a fresh element; buttons carry `data-act` and
 * are handled by the game.
 */
import { button, el, fragment } from '@shared/dom';
import { writePhrases, type Vars } from '@shared/i18n';
import { headPic } from '../art/dragon';
import { icons } from '../art/icons';
import { ledgeStrip, miniBoard, mysteryBoard } from '../art/marks';
import { keyOf, type Placement } from '../logic/rules';
import { plural, raw, say, setText, type StringKey } from '../i18n';
import type { StuckKind } from '../logic/rules';

function icon(name: keyof typeof icons): DocumentFragment {
  return fragment(icons[name]);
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

/** A string with `{x}` drawn as a little ✗ badge, wrapping only between phrases. */
function withCross(element: HTMLElement, key: StringKey): void {
  const parts = raw(key).split('{x}');
  element.textContent = '';
  parts.forEach((part, index) => {
    if (index > 0) element.append(el('span', 'xk', { 'aria-hidden': 'true' }, ['✗']));
    if (!part) return;
    const span = el('span');
    writePhrases(span, part);
    element.append(...Array.from(span.childNodes));
  });
}

export type CaptionKey = 'caption' | 'captionX' | 'captionTried';

/** Level 1's caption, teaching the control. */
export function caption(key: CaptionKey): HTMLElement {
  const node = el('div', 'caption');
  const words = el('span');
  if (key === 'captionX') {
    withCross(words, key);
    words.setAttribute('aria-label', say(key, { x: '✗' }));
  } else {
    setText(words, key);
  }
  node.append(icon('tap'), words);
  return node;
}

/** A hint: the question, or the move in words. */
export function hintCard(key: StringKey, vars?: Vars): HTMLElement {
  const node = el('div', 'msg hintcard', { role: 'status' });
  node.append(icon('bulb'), text('p', '', key, vars));
  return node;
}

/** The wrong move: the two shy heads with a "!" between them, one sentence, one button. */
export function oopsCard(seer: number, mover: number): HTMLElement {
  const node = el('div', 'msg oops', { role: 'alertdialog', 'aria-labelledby': 'oops-title', 'aria-describedby': 'oops-why' });
  const pic = el('div', 'pic');
  const pair = el('span', 'pair');
  pair.append(fragment(headPic(seer, 'shy')), el('i', '', {}, ['!']), fragment(headPic(mover, 'shy')));
  pic.append(pair);
  const title = text('h2', '', 'oopsTitle');
  title.id = 'oops-title';
  const why = text('p', '', 'oopsWhy');
  why.id = 'oops-why';
  node.append(pic, title, why, actionButton('primary', 'putBack', 'oopsBack', 'back'));
  return node;
}

export interface StuckInfo {
  readonly kind: StuckKind;
  /** The ledge with no cave left: its dragon's worried head is the picture. */
  readonly ledge: number;
  readonly name: string;
  readonly size: number;
  readonly placed: Placement;
  readonly tried: readonly number[];
}

/** Stuck: the worried head, the ledge as a strip of caves with their ✗ marks and footprints, and Go back. */
export function stuckCard(info: StuckInfo): HTMLElement {
  const ahead = info.kind === 'ahead';
  const node = el('div', 'msg stuck', { role: 'alertdialog', 'aria-labelledby': 'stuck-title', 'aria-describedby': 'stuck-why' });
  const pic = el('div', 'pic');
  pic.append(fragment(headPic(info.ledge, 'worried')));
  const title = text('h2', '', ahead ? 'aheadTitle' : 'stuckTitle');
  title.id = 'stuck-title';
  const why = text('p', '', ahead ? 'aheadWhy' : info.kind === 'tried' ? 'stuckTried' : 'stuckNext', { d: info.name });
  why.id = 'stuck-why';
  node.append(pic, title, why, fragment(ledgeStrip(info.size, info.placed, info.ledge, info.tried)));
  node.append(actionButton('primary', 'goBack', 'goBack', 'goBack'));
  return node;
}

export interface WinInfo {
  readonly size: number;
  readonly way: Placement;
  /** Every way found on this level, this one included, in the order found. */
  readonly found: readonly Placement[];
  readonly total: number;
  readonly isNew: boolean;
  readonly backs: number;
  readonly hasNext: boolean;
}

function boardSvg(markup: string, width: number, className: string, style = ''): string {
  return `<svg class="${className}" viewBox="0 0 ${width} ${width}" aria-hidden="true" focusable="false"${style ? ` style="${style}"` : ''}>${markup}</svg>`;
}

/** The win card: the happy heads, the shelf of ways found, a plain fact about going back, and where to go next. */
export function winCard(info: WinInfo): HTMLElement {
  const node = el('div', 'msg win', { role: 'dialog', 'aria-labelledby': 'win-title' });
  const heads = el('div', 'heads', { 'aria-hidden': 'true' });
  for (let index = 0; index < info.size; index += 1) {
    const pic = fragment(headPic(index, 'happy'));
    (pic.firstElementChild as SVGElement | null)?.style.setProperty('animation-delay', `${(index * 0.12).toFixed(2)}s`);
    heads.append(pic);
  }
  const title = text('h2', '', 'winTitle');
  title.id = 'win-title';

  // The shelf: this way and the latest others (all of them when there are few), then a "?" while some are left.
  const cell = info.size > 4 ? 11 : 14;
  const room = info.total <= 4 ? info.total : 3;
  const key = keyOf(info.way);
  const others = info.found.filter((way) => keyOf(way) !== key);
  const shown = [...others.slice(Math.max(0, others.length - (room - 1))), info.way];
  const left = info.total - info.found.length;
  const shelf = el('div', 'shelf', { role: 'img', 'aria-label': say('shelfCount', { f: info.found.length, t: info.total }) });
  shelf.append(text('span', 'lbl', 'shelfLbl'));
  for (const way of shown) {
    const board = miniBoard(info.size, way, { cell });
    const current = keyOf(way) === key;
    shelf.append(fragment(boardSvg(board.svg, board.width, `way${current ? (info.isNew ? ' new' : ' again') : ''}`)));
  }
  if (left > 0) {
    const mystery = mysteryBoard(info.size, cell);
    shelf.append(fragment(boardSvg(mystery.svg, mystery.width, 'way ask')));
  }
  const count = el('b');
  count.textContent = `${info.found.length} / ${info.total}`;
  shelf.append(count);

  const more =
    left <= 0
      ? text('p', 'shelfq', 'shelfAll')
      : info.isNew
        ? text('p', 'shelfq', plural('shelfMore', left), { m: left })
        : text('p', 'shelfq', plural('shelfSame', left), { m: left });
  const backs =
    info.backs === 0
      ? text('p', 'backs', 'backs0')
      : info.backs === 1
        ? text('p', 'backs', 'backs1')
        : text('p', 'backs', 'backsN', { b: info.backs });

  const row = el('div', 'row');
  row.append(actionButton('', 'again', 'again', 'search'), actionButton('', 'seeMap', 'seeMap', 'map'));
  if (info.hasNext) row.append(actionButton('primary', 'next', 'next', 'next', true));

  node.append(heads, title, text('p', 'sub', 'winSub'), shelf, more, backs, row);
  return node;
}
