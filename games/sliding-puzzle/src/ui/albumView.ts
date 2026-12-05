/**
 * The photo album: a card per level with its number and name, its finished
 * photo, its size, a paw with its starting footprints, and its best stars.
 * Levels not yet reached are faded with a padlock; tapping one gives a small
 * shake and nothing else.
 */
import { el, fragment } from '@shared/dom';
import { motion } from '@shared/motion';
import { photoSvg } from '../art/scenery';
import { icons } from '../art/icons';
import { levelName, say, setText } from '../i18n';
import { LEVELS, type Level } from '../logic/levels';
import { isUnlocked, type Progress } from '../logic/progress';
import { footprints, startBoard } from '../logic/rules';

export class AlbumView {
  readonly element = el('div', 'levelview', { hidden: true, role: 'region', 'aria-labelledby': 'levelsH' });
  private readonly heading = el('h2', '', { id: 'levelsH' });
  private readonly sub = el('p');
  private readonly grid = el('div', 'lvgrid');

  constructor(
    private readonly onPick: (level: Level) => void,
    private readonly onLocked: (n: number) => void,
  ) {
    this.element.append(el('div', 'maphead', {}, [el('div', '', {}, [this.heading, this.sub])]), this.grid);
    this.grid.addEventListener('click', (event) => {
      const card = (event.target as Element).closest<HTMLButtonElement>('.lvcard');
      if (!card) return;
      const index = Number(card.dataset.lv);
      if (card.classList.contains('locked')) {
        this.onLocked(index);
        if (motion.calm) return;
        card.classList.remove('nope');
        void card.offsetWidth;
        card.classList.add('nope');
        return;
      }
      this.onPick(LEVELS[index]);
    });
    this.grid.addEventListener('animationend', (event) => (event.target as Element).classList.remove('nope'));
  }

  open(progress: Progress, current: Level): void {
    this.element.hidden = false;
    this.draw(progress, current);
  }

  close(): void {
    this.element.hidden = true;
  }

  draw(progress: Progress, current: Level): void {
    setText(this.heading, 'levelsTitle');
    setText(this.sub, 'levelsSub');
    const star = (on: boolean) => `<span class="${on ? '' : 'off'}">${icons.star}</span>`;
    this.grid.replaceChildren(
      ...LEVELS.map((level, index) => {
        const n = index + 1;
        const open = isUnlocked(progress, level);
        const stars = progress.stars[level.id] ?? 0;
        const f = footprints(level, startBoard(level));
        const card = el('button', `lvcard${level === current ? ' cur' : ''}${open ? '' : ' locked'}`, {
          type: 'button',
          'data-lv': index,
          'aria-disabled': open ? undefined : 'true',
          'aria-current': level === current ? 'true' : undefined,
        });
        const status = open ? (stars ? (stars === 1 ? say('lvStar1') : say('lvStars', { s: stars })) : say('lvNoStars')) : say('lvLocked', { n: n - 1 });
        card.setAttribute('aria-label', say('lvLabel', { n, name: levelName(level), r: level.rows, c: level.cols, f, stars: status }));
        const meta = open
          ? `<span class="lvstars">${star(stars >= 1)}${star(stars >= 2)}${star(stars >= 3)}</span>`
          : `<span class="lvlocked">${icons.lock}<span>${say('lvLocked', { n: n - 1 })}</span></span>`;
        card.append(
          fragment(
            `<span class="lvtop"><b class="lvnum">${n}</b><span class="lvname">${levelName(level)}</span>${level.bonus ? `<span class="lvbonus">${say('lvBonus')}</span>` : ''}</span>` +
              `<span class="lvpic">${photoSvg(level, level.cols * 60, false)}</span>` +
              `<span class="lvmeta"><span class="grid">${icons.grid}</span><span>${level.rows}×${level.cols}</span><span class="foot">${icons.foot}</span><span>${f}</span>${meta}</span>`,
          ),
        );
        return card;
      }),
    );
  }

  focusCurrent(): void {
    this.grid.querySelector<HTMLElement>('.lvcard.cur')?.focus();
  }
}
