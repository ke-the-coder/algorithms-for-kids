/**
 * The Levels screen: the six levels as cards along a dotted path, each with
 * its stars (or a lock), its rule, its pile, how the game ends and how far
 * Beep looks. The current level has a yellow ring.
 */
import { beepSvg, setLights, squirrelSvg } from '../art/characters';
import { icons } from '../art/icons';
import { lightsMeter, nutSvg, starSvg } from '../art/items';
import { landScenery } from '../art/scenery';
import { acornCount, endKey, getLang, lookKey, say, setText, takeRule, type Lang, type StringKey } from '../i18n';
import { LEVELS, lightsFor } from '../logic/levels';
import { firstPile, isUnlocked, starsFor, type Progress } from '../logic/progress';
import { button, el, fragment, round, setArt } from '@shared/dom';

export interface LevelsHandlers {
  onPick(id: number): void;
  onBack(): void;
  onLang(lang: Lang): void;
  onSound(): void;
}

function iconSpan(markup: string, className = 'btn-icon'): HTMLElement {
  const span = el('span', className, { 'aria-hidden': 'true' });
  span.append(fragment(markup));
  return span;
}

export class LevelsView {
  readonly root = el('div', 'levels-view', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'levels-title' });

  private readonly backdrop = el('div', 'levels-backdrop', { 'aria-hidden': 'true' });
  private readonly back = button('tool', 'levels-back');
  private readonly backLabel = el('span', 'tool-label');
  private readonly title = el('h1', '', { id: 'levels-title' });
  private readonly tagline = el('p', 'levels-tagline');
  private readonly langGroup = el('div', 'lang', { role: 'group' });
  private readonly langButtons: Record<Lang, HTMLButtonElement> = {
    zh: button('lang-option', 'lang-zh', { lang: 'zh-Hans' }),
    en: button('lang-option', 'lang-en', { lang: 'en' }),
  };
  private readonly sound = button('round', 'sound');
  private readonly path = el('div', 'levels-path', { 'aria-hidden': 'true' });
  private readonly grid = el('div', 'levels-grid');
  private readonly cards: HTMLButtonElement[] = [];
  private readonly scroller = el('div', 'levels-scroll');

  private progress: Progress | null = null;
  private currentId = 1;
  private muted = false;

  constructor(handlers: LevelsHandlers) {
    this.root.hidden = true;
    setArt(this.backdrop, landScenery());

    this.back.append(iconSpan(icons.back), this.backLabel);
    this.back.addEventListener('click', () => handlers.onBack());
    this.langButtons.zh.textContent = '中文';
    this.langButtons.en.textContent = 'EN';
    this.langGroup.append(this.langButtons.zh, this.langButtons.en);
    for (const lang of ['zh', 'en'] as const) this.langButtons[lang].addEventListener('click', () => handlers.onLang(lang));
    this.sound.addEventListener('click', () => handlers.onSound());

    const titleCard = el('div', 'levels-title-card', {}, [this.title, this.tagline]);
    const header = el('div', 'levels-header', {}, [
      el('div', 'side', {}, [this.back]),
      titleCard,
      el('div', 'side right', {}, [this.langGroup, this.sound]),
    ]);

    LEVELS.forEach((level, index) => {
      const card = button('level-card', `level-${level.id}`, { 'data-level': level.id });
      card.style.setProperty('--order', String(index));
      card.addEventListener('click', () => {
        if (this.progress && isUnlocked(this.progress, level)) handlers.onPick(level.id);
      });
      this.cards.push(card);
      this.grid.append(card);
    });

    const squirrel = el('div', 'levels-squirrel', { 'aria-hidden': 'true' });
    setArt(squirrel, squirrelSvg());
    const beep = el('div', 'levels-beep', { 'aria-hidden': 'true' });
    setArt(beep, beepSvg());
    setLights(beep.querySelector('svg')!, 3);

    this.scroller.append(this.path, this.grid);
    this.root.append(this.backdrop, squirrel, beep, header, this.scroller);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(progress: Progress, currentId: number): void {
    this.progress = progress;
    this.currentId = currentId;
    this.root.hidden = false;
    this.refresh();
    const current = this.cards.find((card) => Number(card.dataset.level) === currentId);
    (current ?? this.back).focus({ preventScroll: false });
  }

  close(): void {
    this.root.hidden = true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    setArt(this.sound, muted ? icons.soundOff : icons.soundOn);
    this.sound.setAttribute('aria-label', say(muted ? 'soundOff' : 'soundOn'));
    this.sound.setAttribute('aria-pressed', String(!muted));
    this.sound.classList.toggle('is-off', muted);
  }

  refresh(): void {
    const lang = getLang();
    this.backLabel.textContent = say('game');
    this.back.setAttribute('aria-label', say('back'));
    setText(this.title, 'title');
    setText(this.tagline, 'tagline');
    this.langGroup.setAttribute('aria-label', say('lang'));
    for (const option of ['zh', 'en'] as const) this.langButtons[option].setAttribute('aria-pressed', String(option === lang));
    this.setMuted(this.muted);
    this.root.setAttribute('aria-label', say('levelsTitle'));
    if (!this.progress || !this.isOpen) return;
    const progress = this.progress;

    LEVELS.forEach((level, index) => {
      const card = this.cards[index];
      const open = isUnlocked(progress, level);
      const stars = starsFor(progress, level);
      card.disabled = !open;
      card.classList.toggle('is-locked', !open);
      card.classList.toggle('is-current', level.id === this.currentId);
      card.setAttribute('aria-current', String(level.id === this.currentId));
      const mark = open
        ? `<span class="level-stars">${[0, 1, 2].map((star) => starSvg().replace('class="star"', `class="star${star < stars ? ' is-earned' : ''}"`)).join('')}</span>`
        : `<span class="level-lock">${icons.lock}</span>`;
      const end = level.lastWins ? 'gold' : 'chestnut';
      card.replaceChildren(
        fragment(`<span class="level-head"><span class="level-n">${say('level', { n: level.id })}</span>${mark}</span>
<span class="level-rule dim">${takeRule(level.take)}</span>
<span class="level-pile dim">${acornCount(firstPile(progress, level))}</span>
<span class="level-line dim"><span class="level-nut">${nutSvg(end, false)}</span><span>${say(`end.${endKey(level.lastWins)}`)}</span></span>
<span class="level-line dim">${lightsMeter(lightsFor(level))}<span>${say(`looksShort.${lookKey(level.lookAhead)}` as StringKey)}</span></span>`),
      );
      card.setAttribute(
        'aria-label',
        open
          ? say('levelLabel', {
              n: level.id,
              stars: say('stars', { n: stars }),
              rule: takeRule(level.take),
              pile: acornCount(firstPile(progress, level)),
              end: say(`end.${endKey(level.lastWins)}`),
              looks: say(`looksShort.${lookKey(level.lookAhead)}` as StringKey),
            })
          : say('levelLocked', { n: level.id }),
      );
    });
    // The dotted path joins the cards in order, once they are laid out.
    requestAnimationFrame(() => this.drawPath());
  }

  private drawPath(): void {
    if (!this.isOpen) return;
    const base = this.scroller.getBoundingClientRect();
    const points = this.cards.map((card) => {
      const box = card.getBoundingClientRect();
      return [box.left - base.left + this.scroller.scrollLeft + box.width / 2, box.top - base.top + this.scroller.scrollTop + box.height / 2];
    });
    const d = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${round(x)} ${round(y)}`).join(' ');
    const w = this.scroller.scrollWidth;
    const h = this.scroller.scrollHeight;
    setArt(
      this.path,
      `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 22" opacity="0.9"/></svg>`,
    );
  }
}
