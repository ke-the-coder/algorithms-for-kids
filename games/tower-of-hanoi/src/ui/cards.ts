/**
 * The message slot's contents: the caption, hint cards, the too-heavy card,
 * Frog's card and the win card with its move-count ladder. Each builder
 * returns a fresh element; buttons carry `data-act` and are handled by the
 * game.
 */
import { button, el, fragment } from '@shared/dom';
import { SHELLS, frog, stackArt, stackViewBox, turtle, type Face } from '../art/characters';
import { icons } from '../art/icons';
import { greyRock, sunRock } from '../art/scenery';
import { say, setText, type StringKey } from '../i18n';
import { fewestMoves } from '../logic/rules';
import type { Vars } from '@shared/i18n';

function svgPic(className: string, viewBox: string, markup: string, align = 'xMidYMid'): DocumentFragment {
  return fragment(
    `<svg class="${className}" viewBox="${viewBox}" preserveAspectRatio="${align} meet" aria-hidden="true" focusable="false">${markup}</svg>`,
  );
}

/** A turtle as a small picture, in a frame shared by all sizes so a bigger turtle looks bigger. */
export function turtlePic(width: number, size: number, face: Face = '', className = 'w'): DocumentFragment {
  return svgPic(className, '-128 -104 272 112', turtle(width, SHELLS[size], face));
}

export function frogPic(className = 'who', happy = false): DocumentFragment {
  return svgPic(className, '-62 -100 124 106', frog(happy));
}

/** A little tower of `count` turtles on a sunny rock, drawn to the scale of a tower of `tallest`, standing at the bottom. */
export function stackPic(count: number, className = '', tallest = count): DocumentFragment {
  return svgPic(className, stackViewBox(tallest), stackArt(count), 'xMidYMax');
}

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

/** Level 1's caption, teaching the control. */
export function caption(key: 'caption' | 'captionHold'): HTMLElement {
  const node = el('div', 'caption');
  node.append(icon('tap'), text('span', '', key));
  return node;
}

/** The first hint: a question about the biggest turtle not yet in the sun. */
export function hintAsk(name: string, width: number, size: number): HTMLElement {
  const node = el('div', 'msg hintcard');
  const body = el('div');
  const pair = el('span', 'pair q');
  pair.append(turtlePic(width, size), icon('arrow', 'arr'), svgPic('rockpic', '0 0 40 40', sunRock), el('i', '', {}, ['?']));
  const pairs = el('div', 'pairs');
  pairs.append(pair);
  body.append(text('p', '', 'hint1', { t: name }), pairs);
  node.append(icon('bulb'), body);
  return node;
}

/** The second hint, in words: the move, or "put it back", or "ask Frog". */
export function hintSay(key: 'hintMove' | 'hintBack' | 'hintFrog', vars: Vars, rock: number | null): HTMLElement {
  const node = el('div', 'msg hintcard');
  node.append(key === 'hintFrog' ? frogPic('lead') : icon('bulb'), text('p', '', key, vars));
  if (rock !== null) node.append(svgPic('rockpic end', '0 0 40 40', rock === 2 ? sunRock : greyRock));
  return node;
}

/** Too heavy: the two turtles with a "!" between them, one sentence, one button. */
export function oops(big: { width: number; size: number }, small: { width: number; size: number }): HTMLElement {
  const node = el('div', 'msg oops', { role: 'alertdialog', 'aria-labelledby': 'oops-title', 'aria-describedby': 'oops-why' });
  const pic = el('div', 'pic');
  const pair = el('span', 'pair');
  pair.append(turtlePic(big.width, big.size, 'worried'), el('i', '', {}, ['!']), turtlePic(small.width, small.size, 'oof'));
  pic.append(pair);
  const title = text('h2', '', 'oopsTitle');
  title.id = 'oops-title';
  const why = text('p', '', 'oopsWhy');
  why.id = 'oops-why';
  node.append(pic, title, why, actionButton('primary', 'putBack', 'oopsBack', 'undo'));
  return node;
}

export type FrogSays = 'ask' | 'cant' | 'learn' | 'later';

/** Frog's card: what it can carry and where, or why it can't help yet. */
export function frogCard(says: FrogSays, size: number): HTMLElement {
  const node = el('div', `msg frogcard ${says}`, { role: 'status' });
  node.append(frogPic('who', says === 'ask'));
  if (says === 'ask') {
    node.append(
      text('h2', '', 'trickSay', { k: size }),
      text('p', '', 'trickAsk'),
      text('p', 'note', 'trickNote', { m: fewestMoves(size) }),
    );
  } else if (says === 'cant') {
    node.append(text('p', 'say', 'frogCant', { k: size }));
  } else if (says === 'learn') {
    node.append(text('p', 'say', 'frogLearn'));
  } else {
    node.append(text('p', 'say', 'frogLater', { k: size }));
  }
  return node;
}

export interface WinInfo {
  readonly moves: number;
  readonly turtles: number;
  readonly stars: number;
  /** The tower size Frog just learned, or 0. */
  readonly frogLearned: number;
  readonly hasNext: boolean;
  /** This is the last level: the "?" can be tapped to show its number. */
  readonly last: boolean;
  /** The last level's "?" has been tapped. */
  readonly revealed: boolean;
}

/** The win card: stars, the count, the ladder of fewest moves, and where to go next. */
export function winCard(info: WinInfo): HTMLElement {
  const node = el('div', 'msg win', { role: 'dialog', 'aria-labelledby': 'win-title' });
  const fewest = fewestMoves(info.turtles);
  const stars = el('div', 'stars', { role: 'img', 'aria-label': say('starsLabel', { s: info.stars }) });
  for (let star = 1; star <= 3; star += 1) stars.append(icon('star', star <= info.stars ? 'on' : 'off'));
  const title = text('h2', '', 'winTitle');
  title.id = 'win-title';
  const score = el('span', 'score');
  const count = el('b');
  count.textContent = String(info.moves);
  score.append(turtlePic(150, 1, 'happy', 'pic'), count, text('span', '', 'winUnit'));
  const scoreRow = el('div');
  scoreRow.append(score);
  const best =
    info.moves <= fewest ? text('div', 'best', 'winBest') : text('div', 'best more', 'winMore', { b: fewest });

  // The ladder: the fewest moves for each tower so far, then a "?" to guess.
  const ask = info.turtles + 1;
  const rungs: string[] = [];
  for (let count = 2; count <= info.turtles; count += 1) rungs.push(say('ladderRung', { n: count, m: fewestMoves(count) }));
  const ladder = el('div', 'ladder', { role: 'group', 'aria-label': `${rungs.join(', ')}. ${say('ladderAsk', { n: ask })}` });
  for (let count = 2; count <= ask; count += 1) {
    const isAsk = count === ask;
    const rung = el(isAsk && info.last && !info.revealed ? 'button' : 'span', `rung${isAsk ? ' ask' : ''}`);
    if (rung instanceof HTMLButtonElement) {
      rung.type = 'button';
      rung.dataset.act = 'reveal';
      rung.setAttribute('aria-label', say('ladderTap', { n: ask }));
    }
    const number = el('b');
    number.textContent = isAsk && !info.revealed ? '?' : String(fewestMoves(count));
    rung.append(stackPic(count, '', ask), number);
    if (count > 2) ladder.append(icon('chevron', 'sep'));
    ladder.append(rung);
  }
  const question = info.revealed
    ? text('p', 'ladderq reveal', 'ladderReveal')
    : text('p', 'ladderq', info.last ? 'ladderQLast' : 'ladderQ', { n: ask });

  const row = el('div', 'row');
  row.append(actionButton('', 'again', 'again', 'restart'), actionButton('', 'seeMap', 'seeMap', 'map'));
  if (info.hasNext) row.append(actionButton('primary', 'next', 'next', 'next', true));

  node.append(stars, title, text('p', 'sub', 'winSub'), scoreRow, best);
  if (info.frogLearned) {
    const learned = el('div', 'learned');
    learned.append(frogPic('mini', true), text('span', '', 'frogLearned', { k: info.frogLearned }));
    node.append(learned);
  }
  node.append(ladder, question, row);
  return node;
}
