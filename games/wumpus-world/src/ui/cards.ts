/**
 * The message slot's contents: captions and the notebook's short notes, the
 * hint card, the wrong-step card (a fall or a wake-up) and the win card. Each
 * builder returns a fresh element; buttons carry `data-act` and are handled
 * by the game.
 */
import { button, el, fragment } from '@shared/dom';
import { writePhrases, type Vars } from '@shared/i18n';
import { icons } from '../art/icons';
import { symbolPic } from '../art/scenery';
import { plural, raw, say, type StringKey } from '../i18n';
import type { Kind, Verdict } from '../logic/notebook';

function icon(name: keyof typeof icons): DocumentFragment {
  return fragment(icons[name]);
}

function text(tag: 'p' | 'h2' | 'span', className: string, key: StringKey, vars?: Vars): HTMLElement {
  const node = el(tag, className);
  writePhrases(node, raw(key, vars));
  return node;
}

function actionButton(className: string, act: string, label: StringKey, iconName: keyof typeof icons, iconAfter = false): HTMLButtonElement {
  const node = button(`toy pill ${className}`, act);
  const words = el('span');
  words.textContent = say(label);
  if (!iconAfter) node.append(icon(iconName));
  node.append(words);
  if (iconAfter) node.append(icon(iconName));
  return node;
}

/** Inline marks a string can carry: `{wind}` and `{zzz}` draw the breeze and snoring badges. */
const MARKS: Record<string, string> = {
  wind: '<span class="k" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false" style="color:#3E8DBA"><use href="#tc-wind"/></svg></span>',
  zzz: '<span class="k" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false" style="color:#7B5FD0"><use href="#tc-zzz"/></svg></span>',
};

/** Writes a string with wrap marks and inline badges. */
function withMarks(element: HTMLElement, key: StringKey, vars?: Vars): void {
  const parts = raw(key, vars).split(/\{(wind|zzz)\}/);
  element.textContent = '';
  parts.forEach((part, index) => {
    if (index % 2 === 1) {
      element.append(fragment(MARKS[part]));
      return;
    }
    if (!part) return;
    const span = el('span');
    writePhrases(span, part);
    element.append(...Array.from(span.childNodes));
  });
  element.setAttribute('aria-label', say(key, { ...vars, wind: '', zzz: '' }).replace(/\s+/g, ' ').trim());
}

export type CaptionIcon = 'tap' | 'book' | 'bulb';

/** A caption: level 1's teaching lines, level 2's introduction, and the notebook's short notes. */
export function caption(key: StringKey, vars?: Vars, iconName: CaptionIcon = 'tap'): HTMLElement {
  const node = el('div', 'caption', { role: 'status' });
  const words = el('span');
  withMarks(words, key, vars);
  node.append(icon(iconName), words);
  return node;
}

/** A hint: the question, or the answer in words. */
export function hintCard(key: StringKey): HTMLElement {
  const node = el('div', 'msg hintcard', { role: 'status' });
  node.append(icon('bulb'), text('p', '', key));
  return node;
}

/** The wrong step: Pip in the hole or Rumbles' grumpy face, one sentence, one button. */
export function oopsCard(kind: Kind, verdict: Verdict): HTMLElement {
  const hole = kind === 'hole';
  const node = el('div', 'msg oops', { role: 'alertdialog', 'aria-labelledby': 'oops-title', 'aria-describedby': 'oops-why' });
  const pic = el('div', 'pic');
  pic.append(fragment(symbolPic(hole ? 'tc-pipfall' : 'tc-rumawake')));
  const title = text('h2', '', hole ? 'oopsHole' : 'oopsMon');
  title.id = 'oops-title';
  const sure = verdict.kind === 'sureHole' || verdict.kind === 'sureRumbles';
  const tally = hole ? verdict.hole : (verdict.rumbles ?? verdict.hole);
  const whyKey: StringKey = sure ? (verdict.kind === 'sureHole' ? 'oopsSureHole' : 'oopsSureMon') : hole ? 'oopsWhyHole' : 'oopsWhyMon';
  const why = text('p', '', whyKey, { a: tally.count, b: tally.of });
  why.id = 'oops-why';
  node.append(pic, title, why, actionButton('primary', 'climbBack', hole ? 'oopsBackHole' : 'oopsBackMon', hole ? 'climb' : 'back'));
  return node;
}

export interface WinInfo {
  readonly gems: number;
  readonly steps: number;
  readonly maybe: number;
  readonly hasNext: boolean;
}

/** The win card: gems, "Treasure!", sure and maybe steps, and where to go next. */
export function winCard(info: WinInfo): HTMLElement {
  const node = el('div', 'msg win', { role: 'dialog', 'aria-labelledby': 'win-title', 'aria-describedby': 'win-steps' });
  const gems = el('div', 'gems', { role: 'img', 'aria-label': say('gemsLbl', { g: info.gems }) });
  for (let index = 0; index < 3; index += 1) gems.append(fragment(symbolPic('tc-gem', index < info.gems ? '' : 'off')));
  const title = text('h2', '', 'winTitle');
  title.id = 'win-title';
  const stats = el('div', 'stats', { id: 'win-steps' });
  const stat = (mark: string, tone: string, label: StringKey, value: number) => {
    const chip = el('span', 'stat');
    const badge = el('span', `mk ${tone}`, { 'aria-hidden': 'true' });
    badge.textContent = mark;
    const words = el('span');
    words.textContent = say(label);
    const count = el('b');
    count.textContent = String(value);
    chip.append(badge, words, count);
    return chip;
  };
  stats.append(stat('✓', 'sure', 'sureSteps', info.steps - info.maybe), stat('?', 'maybe', 'maybeSteps', info.maybe));
  const verdict = info.maybe
    ? text('p', 'sure some', plural('someMaybe', info.maybe), { k: info.maybe })
    : text('p', 'sure', 'allSure');
  const row = el('div', 'row');
  row.append(actionButton('', 'again', 'again', 'restart'), actionButton('', 'seeMap', 'seeMap', 'map'));
  if (info.hasNext) row.append(actionButton('primary', 'next', 'next', 'next', true));
  node.append(gems, title, text('p', 'sub', 'winSub'), stats, verdict, row);
  return node;
}
