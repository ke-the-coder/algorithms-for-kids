/**
 * Pip's notebook, beside the cave: every way the cave could still be, as
 * little pictures, one list for the hole(s) and one for Rumbles.
 *
 * On level 1 the child crosses pictures out by hand and they stay in the list,
 * faded, with a ✗ and a dashed ring on the clue they break. From level 2 the
 * notebook crosses them out by itself, one after another, and the list closes
 * up. While a dark room is picked, every picture rings that room and the
 * verdict strip says what that adds up to.
 */
import { button, el, fragment } from '@shared/dom';
import { animate, done, motion, wait } from '@shared/motion';
import { writePhrases } from '@shared/i18n';
import { miniCave } from '../art/cave';
import { icons } from '../art/icons';
import { symbolPic } from '../art/scenery';
import { roomKey, type Room } from '../logic/grid';
import type { Level } from '../logic/levels';
import { firstBreak, picturesFor, type Clue, type Fact, type Kind, type Picture, type Verdict } from '../logic/notebook';
import { raw, say, type StringKey } from '../i18n';

export interface NotebookView {
  readonly level: Level;
  readonly facts: readonly Fact[];
  /** By picture id: crossed out, as shown. */
  readonly crossed: readonly boolean[];
  /** Level 1, with pictures waiting to be crossed out: they can be tapped. */
  readonly sorting: boolean;
  /** The prompt under the lists while sorting. */
  readonly prompt: { readonly key: StringKey; readonly vars?: Record<string, number> } | null;
  /** The dark room being checked in every picture, and what that adds up to. */
  readonly check: Room | null;
  readonly verdict: Verdict | null;
  /** The picture the hint points at. */
  readonly glow: number | null;
}

/** The verdict strip's words. */
export function verdictWords(verdict: Verdict, rumbles: boolean): { key: StringKey; vars: Record<string, number> } {
  if (verdict.kind === 'safe') {
    if (rumbles) return { key: 'vSafeAll', vars: {} };
    return { key: verdict.hole.of === 1 ? 'vSafe1' : 'vSafe', vars: { m: verdict.hole.of } };
  }
  if (verdict.kind === 'sureHole') return { key: 'vSureHole', vars: {} };
  if (verdict.kind === 'sureRumbles') return { key: 'vSureMon', vars: {} };
  const tally = verdict.about === 'hole' ? verdict.hole : verdict.rumbles!;
  return { key: verdict.about === 'hole' ? 'vMaybeHole' : 'vMaybeMon', vars: { a: tally.count, b: tally.of } };
}

export function verdictTone(verdict: Verdict): 'safe' | 'maybe' | 'danger' {
  return verdict.kind === 'safe' ? 'safe' : verdict.kind === 'maybe' ? 'maybe' : 'danger';
}

/** "The hole in row 2, room 1", for a picture's label. */
export function pictureLabel(picture: Picture, crossed: boolean): string {
  const [a, b] = picture.at;
  let text: string;
  if (picture.kind === 'rumbles') text = say('cardMon', { r: a[0] + 1, c: a[1] + 1 });
  else if (b) text = say('cardHoles', { r: a[0] + 1, c: a[1] + 1, r2: b[0] + 1, c2: b[1] + 1 });
  else text = say('cardHole', { r: a[0] + 1, c: a[1] + 1 });
  return crossed ? text + say('cardOut') : text;
}

export class Notebook {
  readonly element = el('div', 'gallery');
  /** How many pictures fit on a row; set by `measure`. */
  private perRow = 4;
  private view: NotebookView | null = null;

  constructor(private readonly onPicture: (id: number) => void) {
    this.element.addEventListener('click', (event) => {
      const tile = (event.target as Element).closest<HTMLElement>('.cv');
      if (tile) this.onPicture(Number(tile.dataset.id));
    });
  }

  /** Works out how many pictures fit on one row of the panel as it is now laid out. */
  measure(): void {
    if (!this.view || this.element.hidden) return;
    const cards = this.element.querySelector<HTMLElement>('.cards');
    const tile = this.element.querySelector<HTMLElement>('.cv, .more');
    if (!cards || !tile) return;
    const gap = parseFloat(getComputedStyle(cards).columnGap || '0') || 0;
    const width = cards.getBoundingClientRect().width;
    const one = tile.getBoundingClientRect().width;
    if (!width || !one) return;
    const fit = Math.max(3, Math.floor((width + gap) / (one + gap)));
    if (fit !== this.perRow) {
      this.perRow = fit;
      this.render(this.view);
    }
  }

  render(view: NotebookView): void {
    this.view = view;
    const { level } = view;
    const all = picturesFor(level);
    const kinds: Kind[] = level.rumbles ? ['hole', 'rumbles'] : ['hole'];
    const clues = new Map<string, Clue>();
    for (const fact of view.facts) if (fact.kind === 'visit') clues.set(roomKey(fact.room), fact.clue);
    this.element.classList.toggle('n4', level.size > 3);
    this.element.classList.toggle('n5', level.size > 4);
    this.element.classList.toggle('sorting', view.sorting);

    const head = el('div', 'galhead');
    const title = el('span');
    writePhrases(title, raw('galTitle'));
    head.append(fragment(icons.book), title);
    const parts: HTMLElement[] = [head];

    for (const kind of kinds) {
      const mine = all.filter((picture) => picture.kind === kind);
      const standing = mine.filter((picture) => !view.crossed[picture.id]);
      const list = level.crossOutByHand ? mine : standing;
      // Level 1 keeps all seven, crossed out or not, so the child sees the list shrink; later lists show two rows.
      const room = level.crossOutByHand ? Infinity : this.perRow * 2;
      const shown = list.length > room ? list.slice(0, room - 1) : list;
      const section = el('div', 'galsec');
      const heading = el('h3');
      const words = el('span');
      writePhrases(words, raw(kind === 'rumbles' ? 'galMon' : level.holes > 1 ? 'galHoles' : 'galHole'));
      const count = el('b');
      count.textContent = String(standing.length);
      if (level.crossOutByHand) count.append(el('small', '', {}, [` / ${mine.length}`]));
      heading.append(fragment(symbolPic(kind === 'rumbles' ? 'tc-rum' : 'tc-hole')), words, count);
      const cards = el('div', 'cards');
      for (const picture of shown) cards.append(this.tile(view, picture, clues));
      if (list.length > shown.length) {
        const more = el('span', 'more', { 'aria-label': say('galMore', { k: list.length - shown.length }) });
        writePhrases(more, raw('galMore', { k: list.length - shown.length }));
        cards.append(more);
      }
      section.append(heading, cards);
      parts.push(section);
    }

    if (view.sorting && view.prompt) {
      const prompt = el('div', 'prompt');
      const words = el('span');
      writePhrases(words, raw(view.prompt.key, view.prompt.vars));
      prompt.append(fragment(icons.tap), words);
      parts.push(prompt);
    } else if (view.check && view.verdict) {
      const tone = verdictTone(view.verdict);
      const { key, vars } = verdictWords(view.verdict, level.rumbles);
      const strip = el('div', `verdict ${tone}`);
      const words = el('span');
      writePhrases(words, raw(key, vars));
      strip.append(fragment(icons[tone]), words);
      parts.push(strip);
    }
    // Redrawing must not lose the keyboard's place: stay on the same picture, or the next one to cross out.
    const active = document.activeElement as HTMLElement | null;
    const focused = active && this.element.contains(active) && active.classList.contains('cv') ? Number(active.dataset.id) : null;
    this.element.replaceChildren(...parts);
    if (focused !== null) {
      const again = this.element.querySelector<HTMLElement>(`.cv.tap[data-id="${focused}"]`) ?? this.element.querySelector<HTMLElement>('.cv.tap');
      again?.focus({ preventScroll: true });
    }
  }

  private tile(view: NotebookView, picture: Picture, clues: ReadonlyMap<string, Clue>): HTMLElement {
    const out = Boolean(view.crossed[picture.id]);
    const canTap = view.sorting && !out;
    const broken = out ? firstBreak(picture, view.facts) : null;
    const mini = miniCave(view.level.size, {
      kind: picture.kind,
      clues,
      holes: picture.kind === 'hole' ? picture.at : [],
      rumbles: picture.kind === 'rumbles' ? picture.at[0] : null,
      check: !out && !view.sorting ? view.check : null,
      bad: broken ? broken.room : null,
    });
    const className = `cv${canTap ? ' tap' : ''}${out ? ' out' : ''}${view.glow === picture.id ? ' hl' : ''}`;
    const node = canTap
      ? button(className, 'picture', { 'data-id': picture.id, 'aria-label': pictureLabel(picture, out) })
      : el('div', className, { 'data-id': picture.id, role: 'img', 'aria-label': pictureLabel(picture, out) });
    node.append(fragment(`<svg viewBox="0 0 ${mini.w} ${mini.w}" aria-hidden="true" focusable="false">${mini.svg}</svg>`));
    const badge = el('span', 'xo');
    badge.append(fragment(icons.cross));
    node.append(badge);
    return node;
  }

  /** Finds the tile of a picture, if it is showing. */
  tileOf(id: number): HTMLElement | null {
    return this.element.querySelector<HTMLElement>(`.cv[data-id="${id}"]`);
  }

  /** A crossed-out picture puffs and its ✗ pops (level 1). */
  puff(id: number): void {
    const tile = this.tileOf(id);
    if (!tile) return;
    tile.classList.add('just');
  }

  /** A picture that fits gives a little shake: it stays. */
  wiggle(id: number): void {
    const tile = this.tileOf(id);
    if (tile) shake(tile, 6);
  }

  shakePrompt(): void {
    const prompt = this.element.querySelector('.prompt');
    if (prompt) shake(prompt, 6);
  }

  /**
   * The notebook crosses pictures out by itself: their ✗s go down the list one
   * after another and, when `collapse`, they then drop out and the list closes
   * up. Resolves when it's done; returns the delays (in seconds) of the ✗s
   * that showed, for the puffs.
   */
  async cascade(ids: readonly number[], collapse: boolean, onDelays?: (delays: number[]) => void): Promise<void> {
    const tiles = ids.map((id) => this.tileOf(id)).filter((tile): tile is HTMLElement => tile !== null);
    if (!tiles.length) {
      onDelays?.([]);
      return;
    }
    const step = motion.calm ? 0 : Math.min(0.14, 1.1 / tiles.length);
    const delays = tiles.map((_, index) => index * step);
    onDelays?.(delays);
    tiles.forEach((tile, index) => {
      tile.style.setProperty('--d', `${delays[index].toFixed(2)}s`);
      tile.classList.add('out', 'just');
    });
    if (motion.calm) return;
    await wait(delays[delays.length - 1] * 1000 + 520);
    if (!collapse) return;
    const closing = tiles.map((tile) => {
      const width = tile.getBoundingClientRect().width;
      return done(
        animate(
          tile,
          [
            { width: `${width}px`, opacity: 1, transform: 'scale(1)', marginRight: '0px' },
            { width: '0px', opacity: 0, transform: 'scale(.4)', marginRight: `calc(-1 * var(--gap, .45rem))` },
          ],
          { duration: 360, easing: 'ease-in', fill: 'forwards' },
        ),
      );
    });
    await Promise.all(closing);
  }
}

function shake(node: Element, size: number): void {
  if (motion.calm) return;
  animate(
    node,
    [
      { transform: 'translateX(0)' },
      { transform: `translateX(${-size}px) rotate(-3deg)` },
      { transform: `translateX(${size}px) rotate(3deg)` },
      { transform: `translateX(${-size / 2}px)` },
      { transform: 'translateX(0)' },
    ],
    { duration: 420, easing: 'ease-in-out' },
  );
}

