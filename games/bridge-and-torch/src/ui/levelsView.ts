/**
 * The level picker, "Who's crossing tonight?": a card per level with its
 * number and name, its friends with their minutes, its light and its best
 * stars. Levels not yet reached are faded with a padlock; tapping one gives a
 * small shake and nothing else.
 */
import { el, fragment } from '@shared/dom';
import { motion } from '@shared/motion';
import { icons } from '../art/icons';
import { friendText, joinList, levelName, say, setText } from '../i18n';
import { LEVELS, type Level } from '../logic/levels';
import { isUnlocked, type Progress } from '../logic/progress';
import { chip } from './cards';

export class LevelsView {
  readonly element = el('div', 'levelview', { hidden: true, role: 'region', 'aria-labelledby': 'levelsH' });
  private readonly heading = el('h2', '', { id: 'levelsH' });
  private readonly sub = el('p');
  private readonly grid = el('div', 'lvgrid');

  constructor(private readonly onPick: (level: Level) => void) {
    this.element.append(el('div', 'maphead', {}, [this.heading, this.sub]), this.grid);
    this.grid.addEventListener('click', (event) => {
      const card = (event.target as Element).closest<HTMLButtonElement>('.lvcard');
      if (!card) return;
      const level = LEVELS[Number(card.dataset.lv)];
      if (card.classList.contains('locked')) {
        if (motion.calm) return;
        card.classList.remove('nope');
        void card.offsetWidth;
        card.classList.add('nope');
        return;
      }
      this.onPick(level);
    });
    this.grid.addEventListener('animationend', (event) => (event.target as Element).classList.remove('nope'));
  }

  get isOpen(): boolean {
    return !this.element.hidden;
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
        const card = el('button', `lvcard${level === current ? ' cur' : ''}${open ? '' : ' locked'}`, {
          type: 'button',
          'data-lv': index,
          'aria-disabled': open ? undefined : 'true',
          'aria-current': level === current ? 'true' : undefined,
        });
        const who = joinList(level.friends.map((_, f) => friendText(level, f)));
        const status = open ? (stars ? say('lvStars', { s: stars }) : say('lvNoStars')) : say('lvLocked', { n: n - 1 });
        card.setAttribute('aria-label', say('lvLabel', { n, name: levelName(level), who, L: level.light, stars: status }));
        const meta = open
          ? `<span class="lvstars">${star(stars >= 1)}${star(stars >= 2)}${star(stars >= 3)}</span>`
          : `<span class="lvlocked">${icons.lock}<span>${say('lvLocked', { n: n - 1 })}</span></span>`;
        card.append(
          fragment(
            `<span class="lvtop"><b class="lvnum">${n}</b><span class="lvname">${levelName(level)}</span>${level.bonus ? `<span class="lvbonus">${say('lvBonus')}</span>` : ''}</span>` +
              `<span class="lvfr">${level.friends.map((_, f) => chip(level, f)).join('')}</span>` +
              `<span class="lvmeta">${icons.lantern}<span>${say('lvLight', { L: level.light })}</span>${meta}</span>`,
          ),
        );
        return card;
      }),
    );
  }

  /** The card to focus when the picker opens. */
  focusCurrent(): void {
    this.grid.querySelector<HTMLElement>('.lvcard.cur')?.focus();
  }
}
