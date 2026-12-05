/**
 * The side column's two panels.
 *
 * The ice panel shows what one move does on this ice: a wheel of ten slices,
 * one per chance in ten, coloured by outcome, and the three outcomes in words.
 * On level 1 the wheel spins under a fixed pointer to decide each step.
 *
 * The tally shows tonight's dinner while the chicks run: fish caught, the
 * seal's, the seagull's (with its 25-pip meter), and the total.
 */
import { el, fragment } from '@shared/dom';
import { motion } from '@shared/motion';
import { icons } from '../art/icons';
import { FISH_BLUE, INK, glyph, gull, q, seal } from '../art/props';
import { say, setText, sideWord, signed, type StringKey } from '../i18n';
import type { Level } from '../logic/levels';
import { blockedBy, outcomes, sliceAngles, type Dir, type Square } from '../logic/rules';
import { GULL_EVERY, dinner, gullMeter, type Run } from '../logic/run';
import { SHADES, TONE, toneOf, type Tone } from './outcome';
import { setSvg, svgEl, svgPicture } from './svg';

const R = 52;

function slicePath(a0: number, a1: number): string {
  const r = Math.PI / 180;
  const x0 = q(R * Math.sin(a0 * r));
  const y0 = q(-R * Math.cos(a0 * r));
  const x1 = q(R * Math.sin(a1 * r));
  const y1 = q(-R * Math.cos(a1 * r));
  return `M0,0L${x0},${y0}A${R},${R} 0 0 1 ${x1},${y1}Z`;
}

const polar = (angle: number, r: number): [number, number] => [q(r * Math.sin((angle * Math.PI) / 180)), q(-r * Math.cos((angle * Math.PI) / 180))];

export const FISH_VIEWBOX = '-28 -14 56 28';
export const SEAL_VIEWBOX = '-32 -52 64 60';
export const GULL_VIEWBOX = '-44 -46 92 56';

export const fishPic = (): SVGSVGElement => svgPicture('', FISH_VIEWBOX, FISH_BLUE);
export const sealPic = (): SVGSVGElement => svgPicture('', SEAL_VIEWBOX, seal(false));
export const gullPic = (): SVGSVGElement => svgPicture('', GULL_VIEWBOX, gull(false));

export type SpinResult = 'straight' | 'slide' | 'bump' | 'splash' | 'fish';

const RESULT_KEY: Readonly<Record<SpinResult, StringKey>> = {
  straight: 'resStraight',
  slide: 'resSlide',
  bump: 'resBump',
  splash: 'resSplash',
  fish: 'resFish',
};

const RESULT_TONE: Readonly<Record<SpinResult, Tone>> = { straight: 'main', slide: 'side', bump: 'bump', splash: 'water', fish: 'fish' };

export class IcePanel {
  readonly element = el('div', 'spin');
  private readonly title = el('span');
  private readonly result = el('span', 'res', { hidden: true });
  private readonly wheel = svgEl('svg', { class: 'wheel', viewBox: '-64 -68 128 132', 'aria-hidden': 'true', focusable: 'false' });
  private readonly rot = svgEl('g', { class: 'rot' });
  private readonly fixed = svgEl('g');
  private readonly legend = el('div', 'splegend');
  private angle = 0;
  private level: Level | null = null;
  private move: { sq: Square; dir: Dir } | null = null;
  private landed: { slice: number; result: SpinResult } | null = null;

  constructor() {
    const head = el('div', 'sphead');
    head.append(fragment(icons.flake), this.title, this.result);
    this.wheel.append(this.rot, this.fixed);
    const body = el('div', 'spbody');
    body.append(this.wheel, this.legend);
    this.element.append(head, body);
  }

  setLevel(level: Level): void {
    this.level = level;
    this.move = null;
    this.landed = null;
    this.angle = 0;
    this.rot.getAnimations?.().forEach((a) => a.cancel());
    this.rot.style.transform = '';
    this.draw();
  }

  /**
   * Shows one move's outcomes (or none: the plain chances). After a spin, the
   * result stays until a new move is picked; the wheel then turns upright.
   */
  show(move: { sq: Square; dir: Dir } | null): void {
    const same = (a: typeof move, b: typeof move) => (!a && !b) || (!!a && !!b && a.sq[0] === b.sq[0] && a.sq[1] === b.sq[1] && a.dir === b.dir);
    if (!move && this.landed) return;
    if (same(move, this.move) && !this.landed) return;
    this.move = move;
    this.landed = null;
    this.upright();
    this.draw();
  }

  /** Forgets the last spin. */
  clear(): void {
    this.move = null;
    this.landed = null;
    this.upright();
    this.draw();
  }

  private upright(): void {
    this.angle = Math.round(this.angle / 360) * 360;
    this.rot.style.transform = this.angle ? `rotate(${this.angle}deg)` : '';
  }

  /** Redraws in the current language. */
  draw(): void {
    const level = this.level;
    if (!level) return;
    const ice = level.ice;
    const steer = level.kind === 'steer';
    setText(this.title, ice.aim < 8 ? 'spinTitleThin' : 'spinTitle');
    const outs = this.move ? outcomes(level.pond, ice, this.move.sq, this.move.dir) : null;
    const tones: Tone[] = outs ? outs.map(toneOf) : ['main', 'side', 'side'];
    let s = '';
    for (let i = 0; i < 10; i += 1) {
      const [a0, a1] = sliceAngles(ice, i);
      const index = i < ice.aim ? 0 : i < ice.aim + ice.side ? 1 : 2;
      const within = index === 0 ? i : index === 1 ? i - ice.aim : i - ice.aim - ice.side;
      s += `<path d="${slicePath(a0, a1)}" fill="${SHADES[tones[index]][within % 2]}" stroke="#fff" stroke-width="2"/>`;
    }
    const half = ice.aim * 18;
    const side1 = -half - 18 * ice.side;
    const side2 = half + 18 * ice.side;
    if (outs && this.move) {
      s += glyph(this.move.dir, 0, -30, 24, '#fff', ` stroke="${INK}" stroke-width=".8"`);
      const [x1, y1] = polar(side1, 36);
      const [x2, y2] = polar(side2, 36);
      s += glyph(outs[1].dir, x1, y1, 15, '#fff') + glyph(outs[2].dir, x2, y2, 15, '#fff');
    } else {
      s += `<text y="-22" text-anchor="middle" font-size="17" fill="#fff">${ice.aim}</text>`;
      const [x1, y1] = polar(side1, 38);
      const [x2, y2] = polar(side2, 38);
      s += `<text x="${x1}" y="${q(y1 + 4)}" text-anchor="middle" font-size="12" fill="#fff">${ice.side}</text><text x="${x2}" y="${q(y2 + 4)}" text-anchor="middle" font-size="12" fill="#fff">${ice.side}</text>`;
    }
    if (this.landed) {
      const [a0, a1] = sliceAngles(ice, this.landed.slice);
      s += `<path d="${slicePath(a0, a1)}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    }
    setSvg(this.rot, s);
    let fixed = `<circle r="53.5" fill="none" stroke="${INK}" stroke-width="3"/><circle r="11" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
    fixed += `<g transform="translate(-7,-7) scale(.58)" style="color:#4AA8DC">${icons.flake.replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g>`;
    if (steer) fixed += `<path d="M-10,-66 10,-66 0,-47Z" fill="${INK}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>`;
    setSvg(this.fixed, fixed);

    // The words.
    this.legend.replaceChildren();
    const row = (tone: Tone, swatch: Node, key: StringKey, vars: Record<string, string | number> = {}) => {
      const line = el('div', 'sprow');
      const sw = el('span', 'sw');
      sw.style.background = TONE[tone];
      sw.append(swatch);
      const words = el('span');
      setText(words, key, { a: ice.aim, s: ice.side, ...vars });
      line.append(sw, words);
      this.legend.append(line);
    };
    const arrow = (dir: Dir) => svgPicture('', '-12 -12 24 24', glyph(dir, 0, 0, 20, '#fff'));
    const number = (n: number) => el('b', '', {}, [String(n)]);
    if (outs && this.move) {
      const main = outs[0];
      row(tones[0], arrow(this.move.dir), main.kind === 'water' ? 'spinAimWater' : main.kind === 'fish' ? 'spinAimFish' : steer ? 'spinAimL1' : 'spinAim');
      for (const i of [1, 2]) {
        const o = outs[i];
        const blocked = blockedBy(level.pond, this.move.sq, o.dir);
        row(
          tones[i],
          arrow(o.dir),
          o.kind === 'water' ? 'spinSideWater' : o.kind === 'bump' ? 'spinSideBonk' : o.kind === 'fish' ? 'spinSideFish' : 'spinSide',
          { side: sideWord(o.dir), thing: say(blocked === 'rock' ? 'thingRock' : 'thingBank') },
        );
      }
    } else {
      row('main', number(ice.aim), steer ? 'spinAimL1' : 'spinAim');
      row('side', number(ice.side), 'spinSideAny');
      const idle = el('p', 'spidle');
      setText(idle, steer ? 'spinIdleL1' : 'spinIdle');
      this.legend.append(idle);
    }
    if (this.landed) {
      this.result.hidden = false;
      this.result.textContent = say(RESULT_KEY[this.landed.result]);
      this.result.style.background = TONE[RESULT_TONE[this.landed.result]];
    } else this.result.hidden = true;
  }

  /**
   * Level 1: spins forwards, at least two whole turns, and stops with a random
   * point of `slice` under the pointer. Resolves when it stops.
   */
  async spin(slice: number, within: number, result: SpinResult, seconds: number): Promise<void> {
    const level = this.level;
    if (!level) return;
    this.landed = null;
    this.draw();
    const [a0, a1] = sliceAngles(level.ice, slice);
    const point = a0 + (0.15 + 0.7 * within) * (a1 - a0);
    const from = this.angle;
    const delta = (((-point - from) % 360) + 360) % 360;
    const to = from + 720 + delta;
    this.angle = to;
    const finish = () => {
      this.rot.style.transform = `rotate(${q(to)}deg)`;
      this.landed = { slice, result };
      this.draw();
    };
    if (motion.calm || typeof this.rot.animate !== 'function') {
      finish();
      return;
    }
    const animation = this.rot.animate([{ transform: `rotate(${q(from)}deg)` }, { transform: `rotate(${q(to)}deg)` }], {
      duration: seconds * 1000,
      easing: 'cubic-bezier(.12,.7,.18,1)',
      fill: 'forwards',
    });
    await animation.finished.catch(() => undefined);
    finish();
    animation.cancel();
  }
}

export class Tally {
  readonly element = el('div', 'tally', { 'aria-live': 'off' });
  private flashGull = false;

  draw(run: Run | null): void {
    this.element.replaceChildren();
    if (!run) return;
    const head = el('div', 'thead');
    const title = el('span');
    setText(title, 'tallyTitle');
    head.append(fishPic(), title);
    const row = (pic: SVGSVGElement, key: StringKey, sub: StringKey, value: string, minus: boolean, extra?: HTMLElement) => {
      const line = el('div', 'trow');
      const words = el('span');
      words.textContent = say(key);
      const small = el('small');
      setText(small, sub);
      words.append(small);
      if (extra) words.append(extra);
      line.append(pic, words, el('b', minus ? 'minus' : '', {}, [value]));
      return line;
    };
    const into = gullMeter(run);
    const meter = el('span', 'meter', { role: 'img', 'aria-label': say('tSteps', { n: into }) });
    for (let i = 0; i < GULL_EVERY; i += 1) meter.append(el('i', i < into ? 'on' : ''));
    const gullRow = row(gullPic(), 'tGull', 'tGullSub', run.gull ? `−${run.gull}` : '0', true, meter);
    if (this.flashGull) gullRow.classList.add('flash');
    this.flashGull = false;
    const total = dinner(run);
    const foot = el('div', 'ttotal');
    const label = el('span');
    label.textContent = say('tTotal');
    foot.append(label, el('b', total < 0 ? 'neg' : '', {}, [signed(total)]));
    this.element.append(
      head,
      row(fishPic(), 'tFish', 'tFishSub', String(run.fish), false),
      row(sealPic(), 'tSeal', 'tSealSub', run.seal ? `−${run.seal}` : '0', true),
      gullRow,
      foot,
    );
  }

  /** The seagull's row flashes on the next draw. */
  gullTook(): void {
    this.flashGull = true;
  }
}
