/**
 * The message slot's contents: captions, the hint card, Mimi's opening card,
 * and the result card. Each builder returns a fresh element; buttons carry
 * `data-act` and are handled by the game.
 */
import { button, el, fragment } from '@shared/dom';
import { getLang, type Vars } from '@shared/i18n';
import { MIMI_HEAD_VIEWBOX, mimiHead } from '../art/characters';
import { icons, type IconName } from '../art/icons';
import { PIECE_VIEWBOX, pieceArt, pieceIcon } from '../art/parts';
import { key, pieceLabel, say, setText, type StringKey } from '../i18n';
import type { Result } from '../logic/result';
import type { Level, Piece } from '../logic/types';
import { svgPicture } from './svg';

function text(tag: 'p' | 'h2' | 'span', className: string, name: StringKey, vars?: Vars): HTMLElement {
  const node = el(tag, className);
  setText(node, name, vars);
  return node;
}

function actionButton(className: string, act: string, label: StringKey, iconName?: IconName, iconAfter = false): HTMLButtonElement {
  const node = button(`toy pill ${className}`.trim(), act);
  const words = el('span');
  words.textContent = say(label);
  if (iconName && !iconAfter) node.append(fragment(icons[iconName]));
  node.append(words);
  if (iconName && iconAfter) node.append(fragment(icons[iconName]));
  return node;
}

export type CaptionTone = '' | 'lost' | 'good' | 'pk';

/** A caption with an icon, or with a piece's picture when a piece is picked. */
export function caption(name: StringKey, vars: Vars | undefined, iconName: IconName | Piece, tone: CaptionTone = ''): HTMLElement {
  const node = el('div', `caption${tone ? ` ${tone}` : ''}`);
  if (iconName in icons) node.append(fragment(icons[iconName as IconName]));
  else node.append(svgPicture('pic', PIECE_VIEWBOX, pieceIcon(iconName as Piece)));
  node.append(text('span', '', name, vars));
  return node;
}

export function hintCard(name: StringKey, vars?: Vars): HTMLElement {
  const node = el('div', 'msg hintcard');
  node.append(fragment(icons.bulb), text('p', '', name, vars));
  return node;
}

/** Mimi's portrait in a round frame. */
export function who(): SVGSVGElement {
  return svgPicture('who', MIMI_HEAD_VIEWBOX, mimiHead('happy').replace(' class="breathe"', ''));
}

/** Each level opens with a card from Mimi. On level 5 it shows the new gold piece. */
export function openingCard(level: Level): HTMLElement {
  const node = el('div', 'msg intro');
  const top = el('div', 'introtop');
  top.append(who());
  if (level.pieces.includes('XOR')) {
    const pic = svgPicture('xorpic', '-56 -50 112 100', `<circle r="48" fill="url(#gGlow)"/>${pieceArt('XOR', pieceLabel('XOR'), getLang() === 'zh', false)}`);
    top.append(pic);
  }
  const row = el('div', 'row');
  row.append(actionButton('primary', 'letsGo', 'letsGo', 'next', true));
  node.append(top, text('p', '', key(`open${level.id}`)), row);
  return node;
}

/** After the level works: bulbs for stars, the title, the bars, a note, and the buttons. */
export function resultCard(level: Level, result: Result, hasNext: boolean): HTMLElement {
  const node = el('div', 'msg win');
  const bulbs = el('div', 'bulbs', { role: 'img', 'aria-label': say('starsLbl', { n: result.stars }) });
  for (let i = 0; i < 3; i += 1) {
    const badge = el('span', i >= result.stars ? 'off' : '');
    badge.append(fragment(icons.bulbFill));
    bulbs.append(badge);
  }
  const parts: HTMLElement[] = [bulbs, text('h2', '', key(`res${level.id}`)), text('p', '', key(`resSub${level.id}`))];

  const bars = el('div', 'bars');
  const most = Math.max(result.mine, result.fewest, 1);
  const bar = (label: StringKey, value: number, best: boolean) => {
    const name = el('span', 'bl');
    name.textContent = say(label);
    const track = el('span', 'track');
    const fill = el('span', `fill${best ? ' best' : ''}`);
    fill.style.width = `${Math.round((value / most) * 100)}%`;
    track.append(fill);
    bars.append(name, track, el('b', '', {}, [String(value)]));
  };
  bar('barMine', result.mine, result.stars === 3);
  bar('barBest', result.fewest, true);
  parts.push(bars);

  const three = result.stars === 3;
  parts.push(
    three
      ? text('p', 'note', key(`best${level.id}`))
      : text('p', 'note some', result.fewest === 1 ? 'noteMore1' : 'noteMore', { n: result.fewest }),
  );

  const row = el('div', 'row');
  const next = hasNext && result.stars >= 2;
  row.append(actionButton(next ? '' : 'primary', 'again', 'tryAgain', 'restart'), actionButton('', 'seeMap', 'seeMap', 'map'));
  if (next) row.append(actionButton('primary', 'next', 'next', 'next', true));
  parts.push(row);
  node.append(...parts);
  return node;
}
