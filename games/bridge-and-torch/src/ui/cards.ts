/**
 * Everything that goes in the message slot, from the mock: the caption, the
 * hint cards, the two oops cards, the Moon's "Even faster?" and "The light
 * ran out" cards, and the win card. Each is built fresh from the game's own
 * strings and drawings (never from anything typed), and its buttons carry a
 * `data-act` the game listens for.
 */
import { fragment } from '@shared/dom';
import { CHARACTERS } from '../art/characters';
import { icons } from '../art/icons';
import { friendText, minutes, raw, say, type StringKey } from '../i18n';
import type { FirstAsk, SecondAsk } from '../logic/hints';
import type { Level } from '../logic/levels';
import { minutesOf, type Crossing } from '../logic/rules';

/** A friend inside a sentence: the little head and badge on screen, "Bunny (1)" in plain text. */
export interface Rich {
  readonly html: string;
  readonly text: string;
}
export type RichVars = Record<string, string | number | Rich | null>;

export function chip(level: Level, friend: number): string {
  const id = level.friends[friend];
  const info = CHARACTERS[id];
  return `<span class="fc"><svg viewBox="${info.head}" aria-hidden="true"><use href="#m-${id}"/></svg><b style="background:${info.colour}">${level.minutes[friend]}</b></span>`;
}

export function friendVar(level: Level, friend: number): Rich {
  return { html: chip(level, friend), text: friendText(level, friend) };
}

/** Several friends in a sentence: "a and b", "a, b and c". */
export function friendsVar(level: Level, friends: readonly number[]): Rich {
  const and = raw('and');
  const comma = raw('comma');
  const sep = (k: number) => (k === 0 ? '' : k === friends.length - 1 ? and : comma);
  return {
    html: friends.map((f, k) => sep(k) + chip(level, f)).join(''),
    text: friends.map((f, k) => sep(k) + friendText(level, f)).join(''),
  };
}

function fillRich(template: string, vars: RichVars, html: boolean): string {
  return template.replace(/\{(\w+)\}([:：,，.。!！?？]*)/g, (whole, name: string, punct: string) => {
    if (!(name in vars)) return whole;
    const value = vars[name];
    if (value === null || value === undefined) return punct;
    if (typeof value === 'object') {
      if (!html) return value.text + punct;
      // Keep a friend chip and the punctuation after it on one line.
      return punct ? `<span class="nw">${value.html}${punct}</span>` : value.html;
    }
    return String(value) + punct;
  });
}

/** A string with friends in it, as markup that wraps only between phrases. */
export function richHtml(key: StringKey, vars: RichVars = {}): string {
  const text = fillRich(raw(key), vars, true);
  if (!text.includes('|')) return text;
  return text
    .split('|')
    .map((part) => `<span class="phrase">${part}</span>`)
    .join('');
}

/** The same string as plain words, for screen readers. */
export function richText(key: StringKey, vars: RichVars = {}): string {
  return fillRich(raw(key), vars, false).split('|').join('');
}

function build(markup: string): HTMLElement {
  return fragment(markup).firstElementChild as HTMLElement;
}

const ico = (name: keyof typeof icons) => icons[name];

function moonFace(mood: 'think' | 'worried'): string {
  return `<svg class="who" viewBox="-70 -70 140 140" aria-hidden="true"><use href="#m-moon-${mood}"/></svg>`;
}

function pillButton(act: string, icon: keyof typeof icons, key: StringKey, primary = false, iconAfter = false): string {
  const label = `<span>${say(key)}</span>`;
  return `<button type="button" class="toy pill${primary ? ' primary' : ''}" data-act="${act}">${iconAfter ? label + ico(icon) : ico(icon) + label}</button>`;
}

/** Crossings as a row of minute boxes: → over to the house (orange), ← back with the light (purple). `null` is a "?" box. */
export function tripsHtml(list: readonly (Crossing | null)[], small = false): string {
  return (
    `<span class="trips${small ? ' sm' : ''}">` +
    list
      .map((crossing, k) => {
        const over = crossing ? crossing.dir === 'over' : k % 2 === 0;
        return `<span class="trip ${over ? 'f' : 'b'}${crossing ? '' : ' q'}"><i>${over ? '→' : '←'}</i>${crossing ? crossing.minutes : '?'}</span>`;
      })
      .join('') +
    '</span>'
  );
}

export function captionCard(icon: 'tap' | 'clock' | 'lantern', html: string, tone: '' | 'warn' | 'dark' = ''): HTMLElement {
  return build(`<div class="caption${tone ? ` ${tone}` : ''}">${ico(icon)}<span>${html}</span></div>`);
}

export function oopsCard(level: Level, kind: 'tooMany' | 'noLight', picked: readonly number[], friend: number): HTMLElement {
  const pic =
    kind === 'tooMany'
      ? `<span class="pair">${picked.map((f) => chip(level, f)).join('')}</span><span class="away">${chip(level, friend)}</span>`
      : `<span class="pair night">${chip(level, friend)}</span><span class="lamp">${ico('arrow')}${ico('lantern')}</span>`;
  return build(
    `<div class="card oops" role="alertdialog" aria-labelledby="oopsH" aria-describedby="oopsP"><div class="pic">${pic}</div>` +
      `<h2 id="oopsH">${say(kind === 'tooMany' ? 'oopsThreeT' : 'oopsDarkT')}</h2>` +
      `<p id="oopsP">${richHtml(kind === 'tooMany' ? 'oopsThreeP' : 'oopsDarkP')}</p>` +
      pillButton('oopsOk', 'check', 'oopsOk', true) +
      '</div>',
  );
}

export function fasterCard(level: Level, history: readonly Crossing[], quickestCrossings: number, quickest: number): HTMLElement {
  const used = minutesOf(history);
  const questions = Array.from({ length: quickestCrossings }, () => null);
  return build(
    `<div class="card think" role="dialog" aria-labelledby="fasterH">${moonFace('think')}<h2 id="fasterH">${say('fasterT')}</h2>` +
      `<p>${richHtml('fasterP', { oo: minutes(used - level.light), ss: minutes(used - quickest) })}</p>` +
      `<div class="pic"><div class="tr"><span class="tl">${say('fasterYou')}</span>${tripsHtml(history)}<i class="eq">=</i><span class="tot">${used}</span></div>` +
      `<div class="tr"><span class="tl">${say('fasterMe')}</span>${tripsHtml(questions)}<i class="eq">=</i><span class="tot good">${quickest}</span></div></div>` +
      `<div class="row">${pillButton('keep', 'check', 'fasterKeep')}${pillButton('again', 'restart', 'fasterAgain', true)}</div></div>`,
  );
}

export function darkCard(level: Level, waiting: readonly number[]): HTMLElement {
  const all = waiting.length === level.minutes.length;
  return build(
    `<div class="card think" role="dialog" aria-labelledby="darkH">${moonFace('worried')}<h2 id="darkH">${say('darkT')}</h2>` +
      `<p>${all ? richHtml('darkPAll') : richHtml('darkP', { who: friendsVar(level, waiting) })}</p>` +
      `<div class="row">${pillButton('undo', 'undo', 'darkUndo')}${pillButton('again', 'restart', 'darkAgain', true)}</div></div>`,
  );
}

const FIRST_KEYS: Record<FirstAsk['question'], StringKey> = {
  offTrack: 'hint1Off',
  quickBack: 'hint1Fast',
  slowTogether: 'hint1Slow',
  addUp: 'hint1Add',
};

export function firstAskText(ask: FirstAsk): string {
  return richText(FIRST_KEYS[ask.question]);
}

export function hint1Card(level: Level, ask: FirstAsk): HTMLElement {
  let pic: string;
  if (ask.question === 'offTrack') pic = `<span class="pair">${tripsHtml(ask.crossings, true)}<i class="eq">=</i><span class="tot">${ask.total}</span></span>`;
  else if (ask.question === 'addUp')
    pic = `<span class="pair">${tripsHtml(Array.from({ length: ask.count }, () => null), true)}<i class="eq">=</i><span class="tot good">${ask.total}</span></span>`;
  else if (ask.question === 'quickBack') pic = `<span class="pair">${ask.friends.map((f) => chip(level, f)).join('')}${ico('lantern')}</span>`;
  else pic = `<span class="pair">${ask.friends.map((f) => chip(level, f)).join('')}</span>`;
  return build(`<div class="card hintcard" role="status">${ico('bulb')}<div><p>${richHtml(FIRST_KEYS[ask.question])}</p><div class="pairs">${pic}</div></div></div>`);
}

/** The second ask's words, with its friends. */
export function secondAskParts(level: Level, ask: SecondAsk): { key: StringKey; vars: RichVars } {
  if (ask.kind === 'undo') return { key: 'hintUndo', vars: {} };
  if (ask.kind === 'go') return { key: 'hintGo', vars: {} };
  if (ask.kind === 'stepBack') return { key: 'hintSwap', vars: { x: friendVar(level, ask.friend) } };
  const { group, dir } = ask.crossing;
  const vars: RichVars = { a: friendVar(level, group[0]), b: group[1] !== undefined ? friendVar(level, group[1]) : null };
  if (dir === 'over') return { key: group.length === 2 ? 'hintPair' : 'hintOne', vars };
  return { key: group.length === 2 ? 'hintBack2' : 'hintBack1', vars };
}

export function hint2Card(level: Level, ask: SecondAsk): HTMLElement {
  const { key, vars } = secondAskParts(level, ask);
  return build(`<div class="card hintcard" role="status">${ico('bulb')}<p>${richHtml(key, vars)}</p></div>`);
}

export function winCard(level: Level, history: readonly Crossing[], starCount: number, quickest: number, hasNext: boolean): HTMLElement {
  const used = minutesOf(history);
  const star = (on: boolean) => `<span class="star${on ? '' : ' off'}">${ico('star')}</span>`;
  const best = used === quickest ? `<div class="best">${say('winBest')}</div>` : `<div class="best more">${richHtml('winMore', { b: quickest })}</div>`;
  return build(
    `<div class="card win" role="dialog" aria-labelledby="winH"><div class="stars" role="img" aria-label="${say('lvStars', { s: starCount })}">${star(true)}${star(starCount >= 2)}${star(starCount >= 3)}</div>` +
      `<h2 id="winH">${say(used <= level.light ? 'winTJust' : 'winTHome')}</h2><p>${say('winP')}</p>` +
      `<div><span class="score">${ico('lantern')}<b>${used}</b><span>${say('winUnit')}</span></span></div>` +
      `<div class="wtrips">${tripsHtml(history, true)}</div>${best}` +
      `<div class="row">${pillButton('again', 'restart', 'again')}${pillButton('seeMap', 'map', 'seeMap')}${hasNext ? pillButton('next', 'next', 'next', true, true) : ''}</div></div>`,
  );
}
