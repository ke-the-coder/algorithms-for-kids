/**
 * The message slot's contents: the caption, the hint cards, the stuck card,
 * "So close?", the plan card, the miss card and the win card. Each builder
 * returns a fresh element; buttons carry `data-act` and are handled by the
 * game.
 */
import { button, el, fragment } from '@shared/dom';
import type { Vars } from '@shared/i18n';
import { HEAD_VIEWBOX, beaverHead, type Mood } from '../art/beaver';
import { miniStack, tileArt, type MiniOptions } from '../art/blocks';
import { icons, type IconName } from '../art/icons';
import { say, setText, type StringKey } from '../i18n';
import type { Block, Spots, Stack, Support } from '../logic/rules';
import { svgPicture } from './svg';

function icon(name: IconName, className = ''): DocumentFragment {
  const art = fragment(icons[name]);
  if (className) art.firstElementChild?.classList.add(className);
  return art;
}

function text(tag: 'p' | 'h2' | 'span' | 'div', className: string, key: StringKey, vars?: Vars): HTMLElement {
  const node = el(tag, className);
  setText(node, key, vars);
  return node;
}

function actionButton(className: string, act: string, label: StringKey, iconName?: IconName, iconAfter = false): HTMLButtonElement {
  const node = button(`toy pill ${className}`, act);
  const words = el('span');
  words.textContent = say(label);
  if (iconName && !iconAfter) node.append(icon(iconName));
  node.append(words);
  if (iconName && iconAfter) node.append(icon(iconName));
  return node;
}

/** A stack as a little card picture. */
export function stackPic(ids: Stack, options: MiniOptions = {}): SVGSVGElement {
  const { markup, width, height } = miniStack(ids, options);
  return svgPicture('mst', `0 0 ${width} ${height}`, markup, { width, height });
}

/** The beaver's head in a white circle, for the lavender cards. */
export function who(mood: Mood): SVGSVGElement {
  return svgPicture('who', HEAD_VIEWBOX, beaverHead(mood));
}

/** Some spots as a small picture: what a plan built. */
export function spotsPic(spots: Spots, blockCount: number): SVGSVGElement {
  const w = blockCount >= 4 ? 120 : 104;
  const h = 84;
  const size = blockCount >= 4 ? 17 : 20;
  return svgPicture('tilepic', `${-w / 2} ${-h / 2} ${w} ${h}`, tileArt(spots, w, h, size, { spots: true, gap: size + 8 }));
}

/** Level 1's caption, teaching the control. */
export function caption(key: 'caption' | 'captionHold'): HTMLElement {
  const node = el('div', 'caption');
  node.append(icon('tap'), text('span', '', key));
  return node;
}

/** The first ask: a question about the bottom of the picture, with its bottom block ringed. */
export function hintAsk(stack: Stack, bottom: Block): HTMLElement {
  const node = el('div', 'msg hintcard');
  const pic = el('span', 'q');
  pic.append(stackPic(stack, { ring: bottom, ringColour: '#D9A514' }), el('i', '', {}, ['?']));
  node.append(icon('bulb'), text('p', '', 'hint1'), pic);
  return node;
}

/** The second ask, in words. */
export function hintSay(key: StringKey, vars: Vars): HTMLElement {
  const node = el('div', 'msg hintcard');
  node.append(icon('bulb'), text('p', '', key, vars));
  return node;
}

/** It's stuck: the tapped block with a "!" and the block on it, one sentence, one button. */
export function stuckCard(tapped: Block, onTop: Block, vars: Vars): HTMLElement {
  const node = el('div', 'msg oops', { role: 'alertdialog', 'aria-labelledby': 'oops-title', 'aria-describedby': 'oops-why' });
  const pic = el('div', 'pic');
  pic.append(stackPic([tapped, onTop], { bang: tapped }));
  const title = text('h2', '', 'oopsTitle');
  title.id = 'oops-title';
  const why = text('p', '', 'oopsWhy', vars);
  why.id = 'oops-why';
  node.append(pic, title, why, actionButton('primary', 'ok', 'oopsOk', 'check'));
  return node;
}

/**
 * "So close?": the stack from w up to x, with a ✓ on x and a dashed "?" on w,
 * an arrow, and the block w belongs on (nothing, when it belongs on the ground).
 */
export function soCloseCard(stack: Stack, x: Block, w: Block, wBelongsOn: Support, vars: Vars): HTMLElement {
  const node = el('div', 'msg think', { role: 'status' });
  const pic = el('div', 'pic');
  pic.append(stackPic(stack, { tick: x, ring: w, ringQuestion: true }), icon('arrow', 'arr'));
  if (wBelongsOn !== 'ground') pic.append(stackPic([wBelongsOn]));
  node.append(who('think'), text('h2', '', 'almostTitle'), text('p', '', 'almostWhy', vars), pic);
  return node;
}

/** Level 5's plan card: "Plan it, then go!". */
export function planCard(): HTMLElement {
  const node = el('div', 'msg think', { role: 'status' });
  node.append(who('think'), text('h2', '', 'planTitle'), text('p', '', 'planSay'));
  return node;
}

/** The plan ran but didn't build the picture. */
export function missCard(built: Spots, blockCount: number): HTMLElement {
  const node = el('div', 'msg think miss', { role: 'alertdialog', 'aria-labelledby': 'miss-title' });
  const title = text('h2', '', 'missTitle');
  title.id = 'miss-title';
  const pic = el('div', 'pic');
  pic.append(spotsPic(built, blockCount));
  node.append(who('think'), title, text('p', '', 'missSay'), pic, actionButton('primary', 'replan', 'missBack', 'back'));
  return node;
}

export interface WinInfo {
  readonly moves: number;
  readonly fewest: number;
  readonly stars: number;
  readonly hasNext: boolean;
  /** A plan level whose first run matched. */
  readonly firstTime: boolean;
}

/** The win card: stars, the count, the fewest, and where to go next. */
export function winCard(info: WinInfo): HTMLElement {
  const node = el('div', 'msg win', { role: 'dialog', 'aria-labelledby': 'win-title' });
  const stars = el('div', 'stars', { role: 'img', 'aria-label': say('starsLabel', { s: info.stars }) });
  for (let star = 1; star <= 3; star += 1) stars.append(icon('star', star <= info.stars ? 'on' : 'off'));
  const title = text('h2', '', 'winTitle');
  title.id = 'win-title';
  const score = el('span', 'score');
  const count = el('b');
  count.textContent = String(info.moves);
  score.append(icon('hook'), count, text('span', '', info.moves === 1 ? 'winUnitOne' : 'winUnit'));
  const scoreRow = el('div');
  scoreRow.append(score);
  const best = info.moves <= info.fewest ? text('div', 'best', 'winBest') : text('div', 'best more', 'winMore', { b: info.fewest });
  node.append(stars, title, text('p', 'sub', 'winSub'), scoreRow, best);
  if (info.firstTime) node.append(text('div', 'first', 'winFirst'));
  const row = el('div', 'row');
  row.append(actionButton('', 'again', 'again', 'restart'), actionButton('', 'seeMap', 'seeMap', 'map'));
  if (info.hasNext) row.append(actionButton('primary', 'next', 'next', 'next', true));
  node.append(row);
  return node;
}
