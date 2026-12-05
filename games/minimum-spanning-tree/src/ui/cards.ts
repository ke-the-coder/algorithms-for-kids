/**
 * The message slot's contents: captions, the hint card, Captain Otter's card
 * when a level opens, and the result card when everyone is joined. Each
 * builder returns a fresh element; buttons carry `data-act` and are handled by
 * the game. Text arrives with its wrap marks, so Chinese wraps between phrases.
 */
import { button, el, fragment } from '@shared/dom';
import { writePhrases } from '@shared/i18n';
import { icons, type IconName } from '../art/icons';
import { ropeTitle, say, setText, shells, type StringKey } from '../i18n';
import type { Level } from '../logic/levels';
import type { Result } from '../logic/solver';
import { otterPic, shellPic } from './panel';

function icon(name: IconName): DocumentFragment {
  return fragment(icons[name]);
}

function actionButton(className: string, act: string, label: StringKey, iconName?: IconName, iconAfter = false): HTMLButtonElement {
  const node = button(`toy pill ${className}`.trim(), act);
  const words = el('span');
  words.textContent = say(label);
  if (iconName && !iconAfter) node.append(icon(iconName));
  node.append(words);
  if (iconName && iconAfter) node.append(icon(iconName));
  return node;
}

export type CaptionTone = '' | 'lost' | 'glow';

/** A one-line caption. `text` keeps its wrap marks. */
export function caption(text: string, iconName: IconName, tone: CaptionTone = ''): HTMLElement {
  const node = el('div', `caption${tone ? ` ${tone}` : ''}`);
  const words = el('span');
  writePhrases(words, text);
  node.append(icon(iconName), words);
  return node;
}

export function hintCard(text: string): HTMLElement {
  const node = el('div', 'msg hintcard');
  const words = el('p');
  writePhrases(words, text);
  node.append(icon('bulb'), words);
  return node;
}

/** Captain Otter opens each level with one line. */
export function openCard(level: Level): HTMLElement {
  const node = el('div', 'msg open');
  const who = el('div', 'who');
  who.append(otterPic());
  const name = el('span', 'whoname');
  setText(name, 'otterSays');
  const words = el('p');
  setText(words, `open${level.id}` as StringKey);
  const row = el('div', 'row');
  row.append(actionButton('primary', 'letsGo', 'letsGo', 'next', true));
  node.append(who, name, words, row);
  return node;
}

/** Everyone is joined: stars as shell badges, the bars, a note, and the buttons. */
export function resultCard(level: Level, result: Result, hasNext: boolean): HTMLElement {
  const node = el('div', 'msg win');
  const badges = el('div', 'shells', { role: 'img', 'aria-label': say('starsLbl', { n: result.stars }) });
  for (let i = 0; i < 3; i += 1) {
    const badge = el('span', i >= result.stars ? 'off' : '');
    badge.append(shellPic());
    badges.append(badge);
  }
  const title = el('h2');
  setText(title, 'resTitle');
  const sub = el('p');
  setText(sub, 'resSub', { shells: shells(result.spent) });

  const bars = el('div', 'bars');
  const most = Math.max(result.spent, result.best, 1);
  const bar = (label: StringKey, value: number, green: boolean) => {
    const name = el('span', 'bl');
    name.textContent = say(label);
    const track = el('span', 'track');
    const fill = el('span', `fill${green ? ' best' : ''}`);
    fill.style.width = `${Math.round((value / most) * 100)}%`;
    track.append(fill);
    bars.append(name, track, el('b', '', {}, [String(value)]));
  };
  bar('barMine', result.spent, result.stars === 3);
  bar('barBest', result.best, true);

  const note = el('p', `note${result.stars < 3 ? ' some' : ''}`);
  if (result.stars === 3 || result.extra === null) setText(note, 'noteBest');
  else {
    const r = level.ropes[result.extra];
    setText(note, 'noteMore', { rope: ropeTitle(r.a, r.b, r.price) });
  }

  const row = el('div', 'row');
  // The main button: Try again below 2 stars; from 2, Next level (or, on the last level, See the map).
  const good = result.stars >= 2;
  const next = hasNext && good;
  row.append(actionButton(good ? '' : 'primary', 'again', 'tryAgain', 'restart'), actionButton(good && !hasNext ? 'primary' : '', 'seeMap', 'seeMap', 'map'));
  if (next) row.append(actionButton('primary', 'next', 'next', 'next', true));
  node.append(badges, title, sub, bars, note, row);
  return node;
}
