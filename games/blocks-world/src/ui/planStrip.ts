/**
 * The plan strip, in the dock on plan levels: Now (the real start), each
 * planned move as a small picture of the spots after it (the moved block
 * outlined), a dashed "?" slot for the next one, and Go. When it no longer
 * fits, the earliest moves collapse into a "+3" chip, so the latest moves and
 * Go stay in view.
 */
import { button, el, fragment } from '@shared/dom';
import { motion, animate } from '@shared/motion';
import { tileArt } from '../art/blocks';
import { icons } from '../art/icons';
import { capital, blockName, ontoName, say } from '../i18n';
import { planTiles, type Plan } from '../logic/plan';
import { moveToStep, type Spots } from '../logic/rules';
import { svgPicture } from './svg';

export interface StripState {
  readonly start: Spots;
  readonly plan: Plan;
  readonly blockCount: number;
  /** The imagined spots build the picture: Go pulses. */
  readonly ready: boolean;
  /** Go can be pressed. */
  readonly canGo: boolean;
  /** While the crane runs the plan: the move playing now (0 first), or −1 before the first. */
  readonly playing: number | null;
}

const TILE_W = 92;
const TILE_H = 84;

function tile(spots: Spots, blockCount: number, mark: string | null): SVGSVGElement {
  const size = blockCount >= 4 ? 13 : 15;
  const gap = blockCount >= 4 ? 18 : 20;
  return svgPicture('', `${-TILE_W / 2} ${-TILE_H / 2} ${TILE_W} ${TILE_H}`, tileArt(spots, TILE_W, TILE_H, size, { gap, spots: true, mark: (mark as never) ?? null }));
}

export class PlanStrip {
  readonly element = el('div', 'plan', { role: 'group' });
  readonly goButton = button('toy go', 'go');
  private readonly goLabel = el('span');
  private state: StripState | null = null;
  /** How long the plan was at the last render, so a newly added move can pop in. */
  private shown = 0;
  private fresh = false;
  /** Where the strip may grow to, in CSS pixels; set by the game from the dock's width. */
  private room = Infinity;

  constructor() {
    this.goButton.append(this.goLabel, fragment(icons.arrow));
  }

  setRoom(width: number): void {
    if (Math.abs(width - this.room) < 1) return;
    this.room = width;
    if (this.state) this.render(this.state);
  }

  render(state: StripState): void {
    this.state = state;
    this.fresh = state.playing === null && state.plan.length > this.shown;
    this.element.setAttribute('aria-label', say('planStrip'));
    this.goLabel.textContent = say('go');
    this.goButton.setAttribute('aria-keyshortcuts', 'G');
    this.goButton.disabled = !state.canGo;
    this.goButton.classList.toggle('ready', state.ready && state.canGo);
    const total = state.plan.length;
    let show = total;
    this.draw(state, show);
    // Too wide: show only as many moves as fit, behind "+n" chips.
    if (this.element.scrollWidth > this.room + 1 && total > 1) {
      const step = this.element.querySelector<HTMLElement>('.pstep.step');
      const sep = this.element.querySelector<HTMLElement>('.sep');
      const gap = parseFloat(getComputedStyle(this.element).columnGap || '0') || 6;
      const per = (step?.offsetWidth ?? 70) + (sep?.offsetWidth ?? 16) + gap * 2;
      const over = this.element.scrollWidth - this.room;
      show = Math.max(1, Math.min(total - 2, total - Math.ceil(over / per) - 1));
      this.draw(state, show);
      // Still too wide (a very narrow screen): keep hiding until it fits or one move is left.
      while (this.element.scrollWidth > this.room + 1 && show > 1) {
        show -= 1;
        this.draw(state, show);
      }
    }
    this.shown = state.plan.length;
  }

  /** Which moves are in view: the latest while planning; while the crane runs, a window that keeps the playing one in. */
  private window(state: StripState, show: number): [number, number] {
    const total = state.plan.length;
    if (state.playing !== null && state.playing >= 0) {
      const first = Math.max(0, Math.min(state.playing, total - show));
      return [first, first + show];
    }
    return [total - show, total];
  }

  private draw(state: StripState, show: number): void {
    const tiles = planTiles(state.start, state.plan);
    const [first, last] = this.window(state, show);
    const parts: Node[] = [];
    const sep = () => fragment(icons.chevron.replace('class="icon"', 'class="icon sep"'));
    const chip = (count: number, key: 'moreSteps' | 'laterSteps') => {
      const node = el('span', 'pmore', { role: 'img', 'aria-label': say(key, { n: count }) });
      node.textContent = `+${count}`;
      return node;
    };
    const now = el('span', `pstep now${state.playing === -1 ? ' playing' : ''}`, { role: 'img', 'aria-label': say('nowLabel') });
    now.append(el('b', '', {}, [say('now')]), tile(state.start, state.blockCount, null));
    parts.push(now);
    if (first > 0) parts.push(sep(), chip(first, 'moreSteps'));
    let before = state.start;
    tiles.forEach((t, k) => {
      const move = state.plan[k];
      const step = moveToStep(before, move);
      before = t.spots;
      if (k < first || k >= last) return;
      parts.push(sep());
      const playing = state.playing !== null && state.playing === k;
      const done = state.playing !== null && state.playing > k;
      const label = say('stepLabel', { n: k + 1, B: capital(blockName(move.block)), t: ontoName(step.onto) });
      // While planning, the newest move's picture is what the plan has built so far.
      const newest = state.playing === null && k === tiles.length - 1;
      const classes = `pstep step${playing ? ' playing' : ''}${done ? ' done' : ''}${newest ? ' last' : ''}${newest && this.fresh ? ' fresh' : ''}`;
      const node = el('span', classes, { role: 'img', 'aria-label': label });
      node.append(el('b', '', {}, [String(k + 1)]), tile(t.spots, state.blockCount, move.block));
      parts.push(node);
    });
    if (last < tiles.length) parts.push(sep(), chip(tiles.length - last, 'laterSteps'));
    if (state.playing === null) {
      parts.push(sep());
      parts.push(el('span', 'pstep next', { 'aria-label': say('nextSlot'), role: 'img' }, ['?']));
    }
    parts.push(this.goButton);
    this.element.replaceChildren(...parts);
  }

  /** The plan is full: a small shake. */
  shake(): void {
    if (motion.calm) return;
    animate(
      this.element,
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-10px)' },
        { transform: 'translateX(9px)' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(4px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 420, easing: 'ease-in-out' },
    );
  }
}
