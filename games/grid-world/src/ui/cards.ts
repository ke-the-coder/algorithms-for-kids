/**
 * The message slot's contents: captions, the hint card, Bobo's level-2 card,
 * level 1's splash and win cards, and the result card after a run. Each
 * builder returns a fresh element; buttons carry `data-act` and are handled by
 * the game.
 */
import { button, el, fragment } from '@shared/dom';
import type { Vars } from '@shared/i18n';
import { HEAD_VIEWBOX, headArt, type Face } from '../art/chick';
import { icons, type IconName } from '../art/icons';
import { chicksWord, dinnerTitle, say, setText, signed, type StringKey } from '../i18n';
import type { Result } from '../logic/result';
import { fishPic, gullPic, sealPic } from './panel';
import { svgPicture } from './svg';

function icon(name: IconName): DocumentFragment {
  return fragment(icons[name]);
}

function text(tag: 'p' | 'h2' | 'span', className: string, key: StringKey, vars?: Vars): HTMLElement {
  const node = el(tag, className);
  setText(node, key, vars);
  return node;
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

/** A chick's head in a round frame. */
export function who(face: Face, wet = false): SVGSVGElement {
  return svgPicture(`who${wet ? ' wet' : ''}`, HEAD_VIEWBOX, headArt(face, 0));
}

export type CaptionTone = '' | 'lost' | 'slid' | 'v-safe' | 'v-risky' | 'v-water' | 'v-fish';

export function caption(key: StringKey, vars: Vars | undefined, iconName: IconName, tone: CaptionTone = ''): HTMLElement {
  const node = el('div', `caption${tone ? ` ${tone}` : ''}`);
  node.append(icon(iconName), text('span', '', key, vars));
  return node;
}

export function hintCard(key: StringKey, vars?: Vars): HTMLElement {
  const node = el('div', 'msg hintcard');
  node.append(icon('bulb'), text('p', '', key, vars));
  return node;
}

/** Level 2's first card: Bobo introduces the signposts. */
export function introCard(): HTMLElement {
  const node = el('div', 'msg intro');
  const row = el('div', 'row');
  row.append(actionButton('primary', 'introOk', 'introOk', 'next', true));
  node.append(who('happy'), text('p', '', 'introL2'), row);
  return node;
}

/** Level 1: Bobo fell in. */
export function splashCard(slid: boolean, vars: Vars): HTMLElement {
  const node = el('div', 'msg oops');
  const row = el('div', 'row');
  row.append(actionButton('primary', 'backToStart', 'backToStart', 'restart'));
  node.append(who('oops', true), text('h2', '', 'splashTitle'), text('p', '', slid ? 'splashSlid' : 'splashAimed', vars), row);
  return node;
}

/** Level 1: Bobo got the fish. */
export function tutorialWinCard(steps: number, hasNext: boolean): HTMLElement {
  const node = el('div', 'msg intro');
  const stat = el('span', 'stat');
  const label = el('span');
  label.textContent = say('stepsTaken');
  stat.append(icon('steps'), label, el('b', '', {}, [String(steps)]));
  const row = el('div', 'row');
  if (hasNext) row.append(actionButton('', 'playAgain', 'playAgain', 'restart'), actionButton('primary', 'next', 'next', 'next', true));
  else row.append(actionButton('primary', 'playAgain', 'playAgain', 'restart'));
  node.append(who('happy'), text('h2', '', 'winTitle'), text('p', '', 'winSub'), stat, row);
  return node;
}

/** After a run: stars, dinner, the sum in pictures, the bars, a note, and the buttons. */
export function resultCard(result: Result, tired: number, hasNext: boolean): HTMLElement {
  const node = el('div', 'msg win');
  const fishes = el('div', 'fishes', { role: 'img', 'aria-label': say('starsLbl', { n: result.stars }) });
  for (let i = 0; i < 3; i += 1) {
    const badge = el('span', i >= result.stars ? 'off' : '');
    badge.append(fishPic());
    fishes.append(badge);
  }
  const title = text('h2', '', dinnerTitle(result.dinner), { n: signed(result.dinner) });
  const sub = text('p', '', 'resSub', { f: result.home, chicks: chicksWord(result.home), w: result.splashed });
  const parts: HTMLElement[] = [fishes, title, sub];
  if (tired > 0) parts.push(text('p', '', 'resTired', { t: tired }));

  const eq = el('div', 'eq', { role: 'img', 'aria-label': `${result.fish} − ${result.seal} − ${result.gull} = ${signed(result.dinner)}` });
  const span = (cls: string, value: string) => el('span', cls, {}, [value]);
  eq.append(
    fishPic(),
    span('', String(result.fish)),
    span('m', '−'),
    sealPic(),
    span('m', String(result.seal)),
    span('m', '−'),
    gullPic(),
    span('m', String(result.gull)),
    span('', '='),
    span(`tot${result.dinner < 0 ? ' neg' : ''}`, signed(result.dinner)),
  );
  parts.push(eq);

  const bars = el('div', 'bars');
  const width = (v: number) => Math.max(0, Math.min(100, (v / Math.max(1, result.best100)) * 100));
  const bar = (label: StringKey, value: number, best: boolean) => {
    const name = el('span', 'bl');
    name.textContent = say(label);
    const track = el('span', 'track');
    const fill = el('span', `fill${best ? ' best' : ''}`);
    fill.style.width = `${width(value)}%`;
    track.append(fill);
    bars.append(name, track, el('b', value < 0 ? 'neg' : '', {}, [signed(value)]));
  };
  bar('barMine', result.mine100, false);
  bar('barBest', result.best100, true);
  bars.append(text('span', 'cap', 'barCap'));
  parts.push(bars);

  const note = text('p', `note${result.stars < 3 ? ' some' : ''}`, result.stars === 3 ? 'noteBest' : 'noteMore');
  parts.push(note);
  if (result.luck) parts.push(text('p', 'luck', 'noteLuck', { luck: say(result.luck === 'kind' ? 'luckGood' : 'luckBad') }));

  const row = el('div', 'row');
  const next = hasNext && result.stars >= 2;
  row.append(actionButton(next ? '' : 'primary', 'change', 'change', 'sign'), actionButton('', 'seeMap', 'seeMap', 'map'));
  if (next) row.append(actionButton('primary', 'next', 'next', 'next', true));
  parts.push(row);
  node.append(...parts);
  return node;
}
