/**
 * The message slot's contents: level 1's caption, the hint cards, "Not
 * yet!", "It's blocked!", "Stuck!", the hedgehog's cards ("It can be done!"
 * and the one introducing "Can't be done?"), "You're right!" and the win
 * card. Each builder returns a fresh element; buttons carry `data-act` and
 * are handled by the game.
 */
import { button, el, fragment } from '@shared/dom';
import type { Vars } from '@shared/i18n';
import { icons } from '../art/icons';
import { bridgesArt, carSymbol } from '../art/mini';
import type { Mood } from '../art/characters';
import { bridgesOf, crossings } from '../logic/bridges';
import type { ClaimResult } from '../logic/claim';
import type { Car, Move } from '../logic/rules';
import { carVars, colourName, say, setText, type StringKey } from '../i18n';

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

const svgUse = (className: string, viewBox: string, href: string) =>
  fragment(`<svg class="${className}" viewBox="${viewBox}" aria-hidden="true" focusable="false"><use href="${href}"/></svg>`);

export function carPic(car: Car, mood: Mood = '', className = 'cw'): DocumentFragment {
  return svgUse(className, '0 0 140 100', carSymbol(car, mood));
}

function ghostPic(car: Car): DocumentFragment {
  return svgUse('cw', '0 0 140 100', `#ty-gh-${car}`);
}

export function enginePic(className = 'ew'): DocumentFragment {
  return svgUse(className, '0 0 150 124', '#ty-engine');
}

function hogPic(mood: '' | 'happy' | 'think' | 'worried'): DocumentFragment {
  return svgUse('who', '0 0 128 112', `#ty-hog${mood ? `-${mood}` : ''}`);
}

export function claimPic(className = ''): DocumentFragment {
  return svgUse(className, '0 0 40 40', '#ty-claim');
}

/** Level 1's caption, teaching the control. */
export function caption(): HTMLElement {
  const node = el('div', 'caption');
  node.append(icon('tap'), text('span', '', 'caption'));
  return node;
}

/** The first hint: which carriage does the train need next? Can it get out right now? */
export function hintAsk(next: Car): HTMLElement {
  const node = el('div', 'msg hintcard');
  const body = el('div');
  const pair = el('span', 'pair q');
  pair.append(ghostPic(next), icon('arrow', 'arr'), enginePic(), el('i', '', {}, ['?']));
  const pairs = el('div', 'pairs');
  pairs.append(pair);
  body.append(text('p', '', 'hint1'), pairs);
  node.append(icon('bulb'), body);
  return node;
}

/** The second hint, in words: the next move. */
export function hintSay(move: Move): HTMLElement {
  const node = el('div', 'msg hintcard');
  node.append(icon('bulb'), text('p', '', move.kind === 'in' ? 'hintIn' : 'hintOut', carVars(move.car)));
  return node;
}

function oopsCard(kind: string, pic: (Node | string)[], title: StringKey, why: HTMLElement, act: string, label: StringKey, iconName: keyof typeof icons): HTMLElement {
  const node = el('div', `msg oops ${kind}`, { role: 'alertdialog', 'aria-labelledby': 'oops-title', 'aria-describedby': 'oops-why' });
  const box = el('div', 'pic');
  const pair = el('span', 'pair');
  pair.append(...pic);
  box.append(pair);
  const heading = text('h2', '', title);
  heading.id = 'oops-title';
  why.id = 'oops-why';
  node.append(box, heading, why, actionButton('primary', act, label, iconName));
  return node;
}

/** "Not yet!": the carriage ≠ the dotted slot the picture wants next. */
export function notYetCard(car: Car, next: Car): HTMLElement {
  return oopsCard(
    'notyet',
    [carPic(car, 'oof'), el('i', '', {}, ['≠']), ghostPic(next)],
    'notYetTitle',
    text('p', '', 'notYetWhy', carVars(next)),
    'rollBack',
    'rollBack',
    'undo',
  );
}

/** "It's blocked!": names the carriage that can move from there. */
export function blockedCard(car: Car, inFront: Car, inSiding: boolean): HTMLElement {
  return oopsCard(
    'blocked',
    [carPic(car, 'oof'), el('i', '', {}, ['!']), carPic(inFront)],
    'blockedTitle',
    text('p', '', inSiding ? 'blockedSiding' : 'blockedLine', { d: colourName(inFront) }),
    'dismiss',
    'ok',
    'check',
  );
}

export type StuckExtra = 'ask' | 'hintUndo' | 'hintNoWay' | null;

/** "Stuck!": the carriage the train needs (worried), "!", the one in front of it. One button: Undo. */
export function stuckCard(need: Car, front: Car, extra: StuckExtra, glowUndo: boolean): HTMLElement {
  const node = oopsCard(
    'stuck',
    [carPic(need, 'worried'), el('i', '', {}, ['!']), carPic(front, 'oof')],
    'stuckTitle',
    text('p', '', 'stuckWhy', { c: colourName(need), d: colourName(front) }),
    'undo',
    'undo',
    'undo',
  );
  if (extra) {
    const line = text('p', extra === 'hintUndo' ? 'ask hintline' : 'ask', extra === 'ask' ? 'stuckAsk' : extra);
    node.insertBefore(line, node.querySelector('button'));
  }
  if (glowUndo) node.querySelector('button')?.classList.add('hinted');
  return node;
}

/** The hedgehog's thinking card, after "Can't be done?" on a train that can be made. */
export function canDoCard(): HTMLElement {
  const node = el('div', 'msg hogcard', { role: 'status' });
  node.append(hogPic('think'), text('h2', '', 'canDoTitle'), text('p', '', 'canDoSay'), actionButton('primary', 'dismiss', 'ok', 'check'));
  return node;
}

/** The one-time card on level 4 that introduces "Can't be done?". */
export function introCard(): HTMLElement {
  const node = el('div', 'msg hogcard intro', { role: 'status' });
  const say = text('p', '', 'introSay');
  node.append(hogPic(''), say, claimPic('claimpic'), actionButton('primary', 'dismiss', 'ok', 'check'));
  return node;
}

function headRow(title: StringKey, sub: StringKey): HTMLElement {
  const head = el('div', 'winhead');
  const words = el('div');
  const heading = text('h2', '', title);
  heading.id = 'end-title';
  words.append(heading, text('p', '', sub));
  head.append(hogPic('happy'), words);
  return head;
}

function endRow(hasNext: boolean): HTMLElement {
  const row = el('div', 'row');
  row.append(actionButton('', 'seeMap', 'seeMap', 'map'));
  if (hasNext) row.append(actionButton('primary', 'next', 'next', 'next', true));
  return row;
}

/** "You're right!": the bridges that would have to cross, and the reason in words. */
export function rightCard(result: Extract<ClaimResult, { right: true }>, hasNext: boolean): HTMLElement {
  const node = el('div', 'msg right', { role: 'dialog', 'aria-labelledby': 'end-title' });
  const box = el('div', 'archbox');
  box.append(fragment(bridgesArt(result.moves, result.bridges, result.crossings, say('archAltCross'))), text('p', 'archq', 'archCross'));
  const { a, b, c } = result.reason;
  const why = text('p', 'why', 'rightWhy', { a: colourName(a), b: colourName(b), c: colourName(c), C: carVars(c).C });
  node.append(headRow('rightTitle', 'rightSub'), box, why, endRow(hasNext));
  return node;
}

/** The win card: the move count, the child's moves as bridges (which never cross), and where to go next. */
export function winCard(moves: readonly Move[], hasNext: boolean): HTMLElement {
  const node = el('div', 'msg win', { role: 'dialog', 'aria-labelledby': 'end-title' });
  const score = el('span', 'score', { 'aria-label': say('movesLabel', { m: moves.length }) });
  const count = el('b');
  count.textContent = String(moves.length);
  score.append(carPic('Y', 'happy', 'sw'), count, text('span', '', 'winUnit'));
  const scoreRow = el('div');
  scoreRow.append(score);
  const bridges = bridgesOf(moves);
  const box = el('div', 'archbox');
  box.append(fragment(bridgesArt(moves, bridges, crossings(bridges), say('archAlt'))), text('p', 'archq', 'archWin'));
  node.append(headRow('winTitle', 'winSub'), scoreRow, box, endRow(hasNext));
  return node;
}
