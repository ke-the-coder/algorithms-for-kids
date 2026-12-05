/**
 * Everything that goes in the message slot, from the mock: the caption, the
 * two hint cards, "Can't jump!", Owl's "Even better?" and the win card. Each
 * is built fresh from the game's own strings and drawings (never from
 * anything typed), and its buttons carry a `data-act` the game listens for.
 */
import { fragment } from '@shared/dom';
import { COLOURS } from '../art/characters';
import { photoSvg } from '../art/scenery';
import { icons, type IconName } from '../art/icons';
import { dirWord, fewerWord, friendName, raw, say, slidesWord, type StringKey } from '../i18n';
import type { FirstAskInfo, SecondAskInfo } from '../logic/hints';
import type { Level } from '../logic/levels';
import type { Slide } from '../logic/rules';

/** A friend inside a sentence: their little head in a ring of their colour on screen, their name in plain text. */
export interface Rich {
  readonly html: string;
  readonly text: string;
}
export type RichVars = Record<string, string | number | Rich | null>;

export function chip(level: Level, friend: number): string {
  const id = friend ? level.friends[friend - 1] : 'owl';
  return `<span class="fc" style="--c:${COLOURS[id]}"><svg viewBox="-60 -62 120 120" aria-hidden="true"><use href="#m-${id}"/></svg></span>`;
}

export function friendVar(level: Level, friend: number): Rich {
  return { html: chip(level, friend), text: friendName(level.friends[friend - 1]) };
}

function fillRich(template: string, vars: RichVars, html: boolean): string {
  return template.replace(/\{(\w+)\}([:：,，.。!！?？]*)/g, (whole, name: string, punct: string) => {
    if (!(name in vars)) return whole;
    const value = vars[name];
    if (value === null || value === undefined) return punct;
    if (typeof value === 'object') {
      if (!html) return value.text + punct;
      // Keep a friend's head and the punctuation after it on one line.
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

const ico = (name: IconName) => icons[name];

function owlFace(mood: 'think' | 'idle'): string {
  return `<svg class="who" viewBox="-64 -60 128 128" aria-hidden="true"><use href="#m-owl-${mood}"/></svg>`;
}

function pillButton(act: string, icon: IconName, key: StringKey, primary = false, iconAfter = false): string {
  const label = `<span>${say(key)}</span>`;
  return `<button type="button" class="toy pill${primary ? ' primary' : ''}" data-act="${act}">${iconAfter ? label + ico(icon) : ico(icon) + label}</button>`;
}

/** Slides as a row of chips: green "−" a step closer, plum "+" a step away; `null` is a dashed "?". */
export function trailHtml(list: readonly (Slide | null)[], small = false): string {
  return `<span class="trail${small ? ' sm' : ''}">${list.map((s) => (s ? (s.change < 0 ? '<i>−</i>' : '<i class="a">+</i>') : '<i class="q">?</i>')).join('')}</span>`;
}

export type CaptionTone = '' | 'warn' | 'dark' | 'good';
export type CaptionIcon = 'tap' | 'foot' | 'check' | 'camera';

export function captionCard(icon: CaptionIcon, html: string, tone: CaptionTone): HTMLElement {
  return build(`<div class="caption${tone ? ` ${tone}` : ''}">${ico(icon)}<span>${html}</span></div>`);
}

export function oopsCard(level: Level, friend: number): HTMLElement {
  return build(
    `<div class="card oops" role="alertdialog" aria-labelledby="oopsH" aria-describedby="oopsP"><div class="pic">${chip(level, friend)}${ico('jump')}<span class="gapic"></span></div>` +
      `<h2 id="oopsH">${say('oopsT')}</h2><p id="oopsP">${richHtml('oopsP')}</p>` +
      pillButton('oopsOk', 'check', 'oopsOk', true) +
      '</div>',
  );
}

export function betterCard(slides: readonly Slide[], away: number, fewer: number, quickest: number): HTMLElement {
  const used = slides.length;
  const questions = Array.from({ length: quickest }, () => null);
  return build(
    `<div class="card think" role="dialog" aria-labelledby="betterH">${owlFace('think')}<h2 id="betterH">${say('betterT')}</h2>` +
      `<p>${richHtml('betterP', { aw: slidesWord(away), ss: fewerWord(fewer) })}</p>` +
      `<div class="pic"><div class="tr"><span class="tl">${say('betterYou')}</span>${trailHtml(slides)}<i class="eq">=</i><span class="tot">${used}</span></div>` +
      `<div class="tr"><span class="tl">${say('betterMe')}</span>${trailHtml(questions)}<i class="eq">=</i><span class="tot good">${quickest}</span></div></div>` +
      `<div class="row">${pillButton('keep', 'camera', 'betterKeep')}${pillButton('again', 'restart', 'betterAgain', true)}</div></div>`,
  );
}

const FIRST_KEYS: Record<FirstAskInfo['question'], StringKey> = { stuck: 'hint1Stuck', trap: 'hint1Trap', look: 'hint1Look' };

export function firstAskText(ask: FirstAskInfo): string {
  return richText(FIRST_KEYS[ask.question]);
}

export function hint1Card(level: Level, ask: FirstAskInfo): HTMLElement {
  const pic = ask.options
    .map(({ friend, change }) => `<span class="mvp">${chip(level, friend)}<i class="dd${change > 0 ? ' up' : ''}">${change < 0 ? '−1' : '+1'}${ico('foot')}</i></span>`)
    .join('');
  return build(`<div class="card hintcard" role="status">${ico('bulb')}<div><p>${richHtml(FIRST_KEYS[ask.question])}</p><div class="pairs">${pic}</div></div></div>`);
}

export function secondAskParts(level: Level, ask: SecondAskInfo): { key: StringKey; vars: RichVars } {
  return { key: ask.makesWay ? 'hintAside' : 'hintMove', vars: { a: friendVar(level, ask.friend), dir: dirWord(ask.dir) } };
}

export function hint2Card(level: Level, ask: SecondAskInfo): HTMLElement {
  const { key, vars } = secondAskParts(level, ask);
  return build(`<div class="card hintcard" role="status">${ico('bulb')}<p>${richHtml(key, vars)}</p></div>`);
}

export function winCard(level: Level, slides: readonly Slide[], stars: number, quickest: number, hasNext: boolean): HTMLElement {
  const used = slides.length;
  const star = (on: boolean) => `<span class="star${on ? '' : ' off'}">${ico('star')}</span>`;
  const best = used === quickest ? `<div class="best">${say('winBest')}</div>` : `<div class="best more">${richHtml('winMore', { b: quickest })}</div>`;
  const starsLabel = stars === 1 ? say('lvStar1') : say('lvStars', { s: stars });
  return build(
    `<div class="card win" role="dialog" aria-labelledby="winH"><div class="stars" role="img" aria-label="${starsLabel}">${star(true)}${star(stars >= 2)}${star(stars >= 3)}</div>` +
      `<div class="wbody"><div class="pola">${photoSvg(level, 150, true)}</div><div class="wtext">` +
      `<h2 id="winH">${say('winT')}</h2><p>${richHtml('winP')}</p>` +
      `<div><span class="score">${ico('slide')}<b>${used}</b><span>${say('winUnit')}</span></span></div>` +
      `<div class="wtrail">${trailHtml(slides, true)}</div>${best}</div></div>` +
      `<div class="row">${pillButton('again', 'restart', 'again', !hasNext)}${pillButton('seeMap', 'map', 'seeMap')}${hasNext ? pillButton('next', 'next', 'next', true, true) : ''}</div></div>`,
  );
}
