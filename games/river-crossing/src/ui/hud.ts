/**
 * Everything drawn over the scene: the top bar, the caption, the hint bubble,
 * the "uh-oh" card, the win card and the confetti.
 *
 * It lives in its own layer with its own scale, so buttons stay finger-sized
 * on a phone while the scene behind them shrinks. The three arrangements
 * (`regular`, `compact`, `port`) are chosen in layouts.ts and styled in CSS.
 */
import { characterSvg } from '../art/characters';
import { icons } from '../art/icons';
import { getLang, itemName, say, setText, type Lang, type StringKey, type Vars } from '../i18n';
import type { HintQuestion } from '../logic/hints';
import type { ItemId, Level, Trouble } from '../logic/puzzle';
import { button, el, fragment, round, setArt } from '@shared/dom';
import type { Fit, HudMode } from './layouts';
import { motion } from '@shared/motion';
import type { Skin } from './skin';

export interface HudHandlers {
  onUndo(): void;
  onRestart(): void;
  onHint(): void;
  onShowMe(): void;
  onCloseHint(): void;
  onLang(lang: Lang): void;
  onSound(): void;
  onFullscreen(): void;
  onGoBackStep(): void;
  onPlayAgain(): void;
  onSeeMap(): void;
}

export interface WinInfo {
  crossings: number;
  best: number;
  stars: number;
}

export interface Tip {
  key: StringKey;
  vars?: Vars;
}

const CONFETTI_COLOURS = ['#FFC83D', '#F0705A', '#3E7CC9', '#FFFFFF', '#F4A6AE'];

function iconSpan(markup: string): HTMLElement {
  const span = el('span', 'btn-icon', { 'aria-hidden': 'true' });
  span.append(fragment(markup));
  return span;
}

export class Hud {
  readonly root = el('div', 'ui');

  private mode: HudMode = 'regular';
  private uiScale = 1;

  private readonly undo = button('tool', 'undo');
  private readonly restart = button('tool', 'restart');
  private readonly hint = button('tool', 'hint', { 'aria-expanded': 'false' });
  private readonly counter = el('div', 'counter', { role: 'img' });
  private readonly counterLabel = el('span', 'counter-label');
  private readonly counterNumber = el('span', 'counter-number');
  private readonly langGroup = el('div', 'lang', { role: 'group' });
  private readonly langButtons: Record<Lang, HTMLButtonElement> = {
    zh: button('lang-option', 'lang-zh', { lang: 'zh-Hans' }),
    en: button('lang-option', 'lang-en', { lang: 'en' }),
  };
  private readonly sound = button('round', 'sound');
  /** Hidden until the game learns the browser can do it (see `setFullscreen`). */
  private readonly fullscreen = button('round', 'fullscreen', { hidden: true });

  private readonly caption = el('div', 'caption');
  private readonly captionText = el('p');

  private readonly bubble = el('div', 'card hint-bubble', { role: 'status' });
  private readonly bubbleText = el('p', 'hint-question');
  private readonly bubblePics = el('div', 'pics hint-pics', { 'aria-hidden': 'true' });
  private readonly showMe = button('btn btn-soft', 'show-me');
  private readonly showMeLabel = el('span');
  private readonly closeBubble = button('bubble-close', 'close-hint');

  private readonly tip = el('div', 'hint-tip', { role: 'status' });
  private readonly tipText = el('p');

  private readonly uhoh = el('div', 'card uhoh', {
    role: 'alertdialog',
    'aria-labelledby': 'uhoh-title',
    'aria-describedby': 'uhoh-why',
  });
  private readonly uhohTitle = el('h2', '', { id: 'uhoh-title' });
  private readonly uhohWhy = el('p', 'uhoh-why', { id: 'uhoh-why' });
  private readonly uhohPics = el('div', 'pics uhoh-pics', { 'aria-hidden': 'true' });
  private readonly awayLabel = el('span', 'away-label');
  private readonly goBack = button('btn btn-primary', 'go-back-step');
  private readonly goBackLabel = el('span');

  private readonly win = el('div', 'card win', { role: 'dialog', 'aria-labelledby': 'win-title' });
  private readonly winStars = el('div', 'stars', { role: 'img' });
  private readonly winTitle = el('h2', '', { id: 'win-title' });
  private readonly winPre = el('span');
  private readonly winNumber = el('b');
  private readonly winPost = el('span');
  private readonly winMessage = el('p', 'win-message');
  private readonly playAgain = button('btn btn-primary', 'play-again');
  private readonly playAgainLabel = el('span');
  private readonly seeMap = button('btn btn-soft', 'see-map');
  private readonly seeMapLabel = el('span');

  private readonly confetti = el('div', 'confetti', { 'aria-hidden': 'true' });
  private readonly live = el('div', 'sr-only', { 'aria-live': 'polite' });

  private crossings = 0;
  private muted = false;
  private isFullscreen = false;
  private question: HintQuestion | null = null;
  private tipContent: Tip | null = null;
  private trouble: Trouble | null = null;
  private troubleRect: DOMRect | null = null;
  private winInfo: WinInfo | null = null;
  private captionShown = false;

  constructor(
    level: Level,
    private readonly skin: Skin,
    handlers: HudHandlers,
  ) {
    const passengers = level.items.filter((item) => !level.pilots.includes(item));
    const pilot = level.pilots[0];

    // Top bar.
    for (const [node, icon] of [
      [this.undo, icons.undo],
      [this.restart, icons.restart],
      [this.hint, icons.hint],
    ] as const) {
      node.append(iconSpan(icon), el('span', 'tool-label'));
    }
    const tools = el('div', 'tools', {}, [this.undo, this.restart, this.hint]);
    this.counter.append(iconSpan(icons.boat), this.counterLabel, this.counterNumber);
    this.langButtons.zh.textContent = '中文';
    this.langButtons.en.textContent = 'EN';
    this.langGroup.append(this.langButtons.zh, this.langButtons.en);
    const prefs = el('div', 'prefs', {}, [this.langGroup, this.sound, this.fullscreen]);
    const topbar = el('div', 'topbar', {}, [tools, this.counter, prefs]);
    this.topbar = topbar;

    this.undo.addEventListener('click', () => handlers.onUndo());
    this.restart.addEventListener('click', () => handlers.onRestart());
    this.hint.addEventListener('click', () => handlers.onHint());
    this.sound.addEventListener('click', () => handlers.onSound());
    this.fullscreen.addEventListener('click', () => handlers.onFullscreen());
    for (const lang of ['zh', 'en'] as const) {
      this.langButtons[lang].addEventListener('click', () => handlers.onLang(lang));
    }

    // Caption.
    this.caption.append(iconSpan(icons.tap), this.captionText);

    // Hint, first ask: a question.
    const bulb = () => {
      const node = el('span', 'bulb', { 'aria-hidden': 'true' });
      node.append(fragment(icons.hint));
      return node;
    };
    passengers.forEach((item, index) => {
      if (index > 0) this.bubblePics.append(el('span', 'pics-mark', {}, ['?']));
      const picture = el('span', 'pic');
      setArt(picture, characterSvg(skin[item].drawing));
      this.bubblePics.append(picture);
    });
    this.showMe.append(this.showMeLabel, iconSpan(icons.arrowRight));
    this.showMe.addEventListener('click', () => handlers.onShowMe());
    this.closeBubble.append(fragment(icons.close));
    this.closeBubble.addEventListener('click', () => handlers.onCloseHint());
    this.bubble.append(
      el('span', 'card-pointer', { 'aria-hidden': 'true' }),
      el('div', 'hint-head', {}, [bulb(), this.bubbleText]),
      el('div', 'hint-row', {}, [this.bubblePics, this.showMe]),
      this.closeBubble,
    );

    // Hint, second ask: what to try.
    this.tip.append(el('span', 'card-pointer', { 'aria-hidden': 'true' }), bulb(), this.tipText);

    // Wrong move.
    const awayFace = el('span', 'away-face');
    setArt(awayFace, characterSvg(skin[pilot].drawing));
    awayFace.append(el('span', 'away-slash'));
    this.goBack.append(iconSpan(icons.undo), this.goBackLabel);
    this.goBack.addEventListener('click', () => handlers.onGoBackStep());
    this.uhoh.append(
      el('span', 'card-pointer', { 'aria-hidden': 'true' }),
      el('div', 'uhoh-text', {}, [
        el('div', 'uhoh-head', {}, [el('span', 'bang', { 'aria-hidden': 'true' }, ['!']), this.uhohTitle]),
        this.uhohWhy,
      ]),
      this.uhohPics,
      this.goBack,
    );
    this.awayFace = el('span', 'away', {}, [awayFace, this.awayLabel]);

    // Win.
    for (let index = 0; index < 3; index += 1) this.winStars.append(fragment(icons.star));
    this.playAgain.append(iconSpan(icons.restart), this.playAgainLabel);
    this.seeMap.append(iconSpan(icons.map), this.seeMapLabel);
    this.playAgain.addEventListener('click', () => handlers.onPlayAgain());
    this.seeMap.addEventListener('click', () => handlers.onSeeMap());
    this.win.append(
      this.winStars,
      this.winTitle,
      el('p', 'win-count', {}, [this.winPre, this.winNumber, this.winPost]),
      this.winMessage,
      el('div', 'win-actions', {}, [this.playAgain, this.seeMap]),
    );

    this.root.append(this.confetti, topbar, this.caption, this.bubble, this.tip, this.uhoh, this.win, this.live);
    for (const node of [this.caption, this.bubble, this.tip, this.uhoh, this.win]) node.hidden = true;
    this.refreshLanguage();
  }

  private readonly awayFace: HTMLElement;
  private readonly topbar: HTMLElement;

  /** How far down the window the top bar reaches, in screen pixels. */
  topBarBottom(): number {
    return this.topbar.getBoundingClientRect().bottom;
  }

  // -------------------------------------------------------------- layout --

  setFit(fit: Fit, width: number, height: number): void {
    this.mode = fit.hud;
    this.uiScale = fit.uiScale;
    this.root.dataset.hud = fit.hud;
    this.root.style.width = `${round(width / fit.uiScale)}px`;
    this.root.style.height = `${round(height / fit.uiScale)}px`;
    this.root.style.transform = fit.uiScale === 1 ? '' : `scale(${fit.uiScale})`;
    this.confetti.style.setProperty('--fall', `${Math.round(height / fit.uiScale + 80)}px`);
    this.positionUhoh();
  }

  // ----------------------------------------------------------- top bar --

  setCrossings(count: number): void {
    this.crossings = count;
    this.counterNumber.textContent = String(count);
    this.counter.setAttribute('aria-label', say('crossingsLabel', { n: count }));
  }

  setTools(enabled: { undo: boolean; restart: boolean; hint: boolean }): void {
    this.undo.disabled = !enabled.undo;
    this.restart.disabled = !enabled.restart;
    this.hint.disabled = !enabled.hint;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    setArt(this.sound, muted ? icons.soundOff : icons.soundOn);
    this.sound.setAttribute('aria-label', say(muted ? 'soundOff' : 'soundOn'));
    this.sound.setAttribute('aria-pressed', String(!muted));
    this.sound.classList.toggle('is-off', muted);
  }

  /** Shows the full-screen button (only ever called where the browser offers it) in its current state. */
  setFullscreen(on: boolean): void {
    this.isFullscreen = on;
    this.fullscreen.hidden = false;
    setArt(this.fullscreen, on ? icons.fullscreenExit : icons.fullscreenEnter);
    this.fullscreen.setAttribute('aria-label', say(on ? 'fullscreenExit' : 'fullscreenEnter'));
    this.fullscreen.setAttribute('aria-pressed', String(on));
  }

  /** Lets screen-reader users hear what just happened. */
  announce(text: string): void {
    this.live.textContent = text;
  }

  // ------------------------------------------------------------ caption --

  setCaption(shown: boolean): void {
    this.captionShown = shown;
    this.refreshCaption();
  }

  private refreshCaption(): void {
    // The caption gives way to anything more specific.
    const crowded = this.question !== null || this.tipContent !== null || this.trouble !== null || this.winInfo !== null;
    this.caption.hidden = !this.captionShown || crowded;
  }

  // --------------------------------------------------------------- hints --

  /** First ask: a question that points at the problem. */
  setQuestion(question: HintQuestion | null): void {
    this.question = question;
    this.bubble.hidden = question === null;
    if (question) this.writeQuestion(question);
    this.refreshHintButton();
    this.refreshCaption();
  }

  /** Second ask: a short caption saying what to try. */
  setTip(tip: Tip | null): void {
    this.tipContent = tip;
    this.tip.hidden = tip === null;
    if (tip) setText(this.tipText, tip.key, tip.vars);
    this.refreshHintButton();
    this.refreshCaption();
  }

  private refreshHintButton(): void {
    const open = this.question !== null || this.tipContent !== null;
    this.hint.setAttribute('aria-expanded', String(open));
    this.hint.classList.toggle('is-active', open);
  }

  private writeQuestion(question: HintQuestion): void {
    const key = `q.${question.kind}` as StringKey;
    const vars = question.kind === 'who-is-safe-with' ? { companion: itemName(question.companion) } : undefined;
    setText(this.bubbleText, key, vars);
  }

  focusShowMe(): void {
    this.showMe.focus({ preventScroll: true });
  }

  focusHint(): void {
    this.hint.focus({ preventScroll: true });
  }

  // --------------------------------------------------------- wrong move --

  /** Shows the "uh-oh" card for a pair, pointing at the ring drawn around them. */
  setTrouble(trouble: Trouble | null, ring: DOMRect | null = null): void {
    this.trouble = trouble;
    this.troubleRect = ring;
    this.uhoh.hidden = trouble === null;
    if (trouble) {
      this.drawTroublePics(trouble);
      this.writeTrouble(trouble);
      this.positionUhoh();
      this.goBack.focus({ preventScroll: true });
    }
    this.refreshCaption();
  }

  /** The ring may have moved (the window was resized); point at it again. */
  pointUhohAt(ring: DOMRect | null): void {
    this.troubleRect = ring;
    this.positionUhoh();
  }

  private drawTroublePics(trouble: Trouble): void {
    const picture = (item: ItemId, role: 'asThreat' | 'asVictim') => {
      const node = el('span', 'pic');
      setArt(node, characterSvg(this.skin[item].drawing, this.skin[item][role]));
      return node;
    };
    this.uhohPics.replaceChildren(picture(trouble.threat, 'asThreat'), picture(trouble.victim, 'asVictim'), this.awayFace);
  }

  private writeTrouble(trouble: Trouble): void {
    setText(this.uhohWhy, 'why', { threat: itemName(trouble.threat), victim: itemName(trouble.victim) });
  }

  private positionUhoh(): void {
    const card = this.uhoh;
    card.style.left = '';
    card.style.top = '';
    card.style.width = '';
    card.removeAttribute('data-points');
    if (!this.trouble || !this.troubleRect || this.mode === 'port') return;

    const scale = this.uiScale;
    const viewWidth = this.root.clientWidth;
    const ring = {
      left: this.troubleRect.left / scale,
      right: this.troubleRect.right / scale,
      middle: (this.troubleRect.top + this.troubleRect.bottom) / 2 / scale,
    };
    const gap = this.mode === 'regular' ? 28 : 16;
    const margin = 12;
    const ringOnLeft = (ring.left + ring.right) / 2 < viewWidth / 2;
    const room = ringOnLeft ? viewWidth - margin - (ring.right + gap) : ring.left - gap - margin;
    const width = Math.max(280, Math.min(396, room));
    const left = ringOnLeft ? ring.right + gap : ring.left - gap - width;
    card.style.width = `${round(width)}px`;
    card.style.left = `${round(Math.max(margin, Math.min(left, viewWidth - margin - width)))}px`;
    card.dataset.points = ringOnLeft ? 'left' : 'right';

    const top = card.offsetTop;
    const height = card.offsetHeight;
    const pointer = Math.max(46, Math.min(height - 46, ring.middle - top));
    card.style.setProperty('--pointer-y', `${round(pointer)}px`);
  }

  // ----------------------------------------------------------------- win --

  setWin(info: WinInfo | null): void {
    this.winInfo = info;
    this.win.hidden = info === null;
    if (info) {
      this.writeWin(info);
      this.playAgain.focus({ preventScroll: true });
    }
    this.refreshCaption();
  }

  private writeWin(info: WinInfo): void {
    this.winStars.setAttribute('aria-label', say('stars', { n: info.stars }));
    [...this.winStars.children].forEach((star, index) => star.classList.toggle('is-earned', index < info.stars));
    this.winNumber.textContent = String(info.crossings);
    this.winPre.textContent = say('countPre');
    this.winPost.textContent = say('countPost');
    if (info.crossings <= info.best) setText(this.winMessage, 'best');
    else setText(this.winMessage, 'invite', { best: info.best });
  }

  focusSeeMap(): void {
    this.seeMap.focus({ preventScroll: true });
  }

  setConfetti(on: boolean): void {
    this.confetti.replaceChildren();
    this.confetti.classList.toggle('is-on', on);
    if (!on) return;
    const pieces = motion.calm ? 30 : 54;
    for (let index = 0; index < pieces; index += 1) {
      const piece = el('i', index % 3 === 0 ? 'dot' : 'strip');
      piece.style.left = `${round(Math.random() * 100)}%`;
      piece.style.background = CONFETTI_COLOURS[index % CONFETTI_COLOURS.length];
      piece.style.setProperty('--turn', `${Math.round(Math.random() * 360)}deg`);
      piece.style.setProperty('--sway', `${Math.round(Math.random() * 80 - 40)}px`);
      if (motion.calm) {
        // No falling: scatter the pieces across the sky and leave them there.
        piece.style.top = `${round(8 + Math.random() * 62)}%`;
      } else {
        piece.style.animationDuration = `${round(2.6 + Math.random() * 2.2)}s`;
        piece.style.animationDelay = `${round(Math.random() * 2.4)}s`;
      }
      this.confetti.append(piece);
    }
  }

  // ------------------------------------------------------------ language --

  refreshLanguage(): void {
    const lang = getLang();
    for (const [node, key] of [
      [this.undo, 'undo'],
      [this.restart, 'restart'],
      [this.hint, 'hint'],
    ] as const) {
      node.querySelector('.tool-label')!.textContent = say(key);
      node.setAttribute('aria-label', say(key));
    }
    this.counterLabel.textContent = say('crossings');
    this.setCrossings(this.crossings);
    this.langGroup.setAttribute('aria-label', say('lang'));
    for (const option of ['zh', 'en'] as const) {
      this.langButtons[option].setAttribute('aria-pressed', String(option === lang));
    }
    this.setMuted(this.muted);
    if (!this.fullscreen.hidden) this.setFullscreen(this.isFullscreen);

    setText(this.captionText, 'intro');
    this.showMeLabel.textContent = say('showMe');
    this.closeBubble.setAttribute('aria-label', say('closeHint'));
    if (this.question) this.writeQuestion(this.question);
    if (this.tipContent) setText(this.tipText, this.tipContent.key, this.tipContent.vars);

    this.uhohTitle.textContent = say('uhoh');
    this.awayLabel.textContent = say('away');
    this.goBackLabel.textContent = say('goBackStep');
    if (this.trouble) {
      this.writeTrouble(this.trouble);
      this.positionUhoh();
    }

    this.winTitle.textContent = say('youDidIt');
    this.playAgainLabel.textContent = say('playAgain');
    this.seeMapLabel.textContent = say('seeMap');
    if (this.winInfo) this.writeWin(this.winInfo);
  }
}
