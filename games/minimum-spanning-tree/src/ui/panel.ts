/**
 * Captain Otter's raft, under the message slot: the rope on offer (both
 * islands with their flag colour and emblem, a little rope, the price), the
 * Cheaper ropes button (from level 2), and the prices of the ropes still on
 * the raft, cheapest first, with those cheaper than the offer ringed in cyan
 * while the lens is on.
 */
import { button, el, fragment } from '@shared/dom';
import { OTTER_VIEWBOX, raftArt, shellShape } from '../art/characters';
import { icons } from '../art/icons';
import { FLAG_COLOUR, emblem } from '../art/islands';
import { islandName, say, setText, shells } from '../i18n';
import type { Flag, IslandId, Level } from '../logic/levels';
import type { Position } from '../logic/play';
import { svgPicture } from './svg';

export const SHELL_VIEWBOX = '-23 -21 46 40';

export function shellPic(className = ''): SVGSVGElement {
  return svgPicture(className, SHELL_VIEWBOX, shellShape());
}

export function otterPic(className = ''): SVGSVGElement {
  return svgPicture(className, OTTER_VIEWBOX, raftArt(false, false));
}

/** A round flag badge: the colour with its white emblem. */
export function flagBadge(flag: Flag, className = 'fb'): SVGSVGElement {
  return svgPicture(className, '-11 -11 22 22', `<circle r="9.6" fill="${FLAG_COLOUR[flag]}" stroke="#fff" stroke-width="2.2"/>${emblem(flag, '#fff', 0.72)}`);
}

export interface PanelView {
  readonly level: Level;
  readonly position: Position;
  readonly glow: boolean;
}

export class RaftPanel {
  readonly element = el('div', 'raftp');
  /** The Cheaper ropes toggle. */
  readonly lens = button('tog', 'lens', { 'aria-pressed': 'false' });
  private readonly title = el('span');
  private readonly offer = el('div', 'rpoffer', { 'aria-hidden': 'true' });
  private readonly offerWords = el('p', 'sr-only');
  private readonly lensWords = el('span');
  private readonly left = el('div', 'rpleft');
  private stamp = '';

  constructor() {
    const head = el('div', 'rphead');
    head.append(otterPic(), this.title);
    this.lens.append(fragment(icons.glass), this.lensWords);
    this.element.append(head, this.offerWords, this.offer, this.lens, this.left);
  }

  /** Draws the raft for a rope on offer; hidden when there is none. */
  draw(view: PanelView | null, lang: string): void {
    if (!view || view.position.offer === null) {
      this.element.hidden = true;
      this.stamp = '';
      return;
    }
    this.element.hidden = false;
    const { level, position, glow } = view;
    const i = position.offer as number;
    const rope = level.ropes[i];
    const flags = `${position.groups.flag(rope.a)}${position.groups.flag(rope.b)}`;
    const stamp = `${lang}:${level.id}:${position.choices.length}:${i}:${glow}:${flags}`;
    if (stamp === this.stamp) return;
    this.stamp = stamp;

    setText(this.title, 'panelTitle');
    this.offerWords.textContent = say('offerLbl', { a: islandName(rope.a), b: islandName(rope.b), shells: shells(rope.price) });

    const pillOf = (id: IslandId) => {
      const node = el('span', 'ipill');
      node.append(flagBadge(position.groups.flag(id)), el('span', '', {}, [islandName(id)]));
      return node;
    };
    const ropeIcon = svgPicture(
      'ropeic',
      '0 0 40 14',
      '<path d="M2,4Q20,12 38,4" stroke="#7E5434" stroke-width="7" fill="none"/><path d="M2,4Q20,12 38,4" stroke="#D9A06A" stroke-width="5" stroke-dasharray="3 1.6" fill="none"/>',
    );
    const price = el('span', 'ptag');
    price.append(shellPic(), el('span', '', {}, [String(rope.price)]));
    this.offer.replaceChildren(pillOf(rope.a), ropeIcon, pillOf(rope.b), price);

    // The lens only matters once a cheaper rope can still be coming: from level 2.
    this.lens.hidden = level.id === 1;
    this.lens.setAttribute('aria-pressed', String(glow));
    setText(this.lensWords, 'glow');

    const later = [...position.later].sort((x, y) => level.ropes[x].price - level.ropes[y].price);
    const words = el('span');
    setText(words, later.length ? 'left' : 'leftNone');
    const minis = later.map((j) => {
      const lo = glow && level.ropes[j].price < rope.price;
      return el('span', `mini${lo ? ' lo' : ''}`, {}, [String(level.ropes[j].price)]);
    });
    this.left.replaceChildren(words, ...minis);
  }
}
