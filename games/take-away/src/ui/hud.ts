/**
 * Everything drawn over the scene: the top bar, the first-game caption, the
 * hint bubble and tip, Beep's thought bubble, the who-goes-first card, the
 * "uh-oh" card, the end cards and the confetti.
 *
 * It lives in its own layer with its own scale, so buttons stay finger-sized
 * on a phone while the scene behind them shrinks. The three arrangements
 * (`regular`, `compact`, `port`) are chosen in layouts.ts and styled in CSS.
 */
import { headSvg } from '../art/characters';
import { icons } from '../art/icons';
import { faceForScore, faceIcon, minis, nutSvg, starSvg, type Nut } from '../art/items';
import {
  acornCount,
  endKey,
  getLang,
  lookKey,
  say,
  setText,
  takeRule,
  type Lang,
  type StringKey,
  type Vars,
} from '../i18n';
import type { Option, Verdict } from '../logic/search';
import type { Player } from '../logic/rules';
import { button, el, fragment, round, setArt } from '@shared/dom';
import { motion } from '@shared/motion';
import type { Fit, HudMode } from './layouts';

export interface HudHandlers {
  onUndo(): void;
  onRestart(): void;
  onHint(): void;
  onLevels(): void;
  onLang(lang: Lang): void;
  onSound(): void;
  onFullscreen(): void;
  onShowMe(): void;
  onCloseHint(): void;
  onBackToTurn(): void;
  onChoose(first: Player): void;
  onTakeBack(): void;
  onPlayOn(): void;
  onNextLevel(): void;
  onPlayAgain(): void;
  onSeeMap(): void;
}

export interface WhoFirstInfo {
  readonly pile: number;
  readonly take: readonly number[];
  readonly lastWins: boolean;
  readonly lights: number;
}

export interface UhohInfo {
  /** The pile Beep is looking at. */
  readonly pile: number;
}

export interface EndInfo {
  readonly won: boolean;
  readonly lastWins: boolean;
  readonly lookAhead: number | 'end';
  /** Stars on this level after this game. */
  readonly stars: number;
  /** Stars earned by this game (they pop in). */
  readonly newStars: number;
  /** The level that this win opened, if any. */
  readonly opened: number | null;
  readonly hasNext: boolean;
  /** There is a place where the game turned, to go back to. */
  readonly canGoBack: boolean;
}

export type Tip =
  | { readonly kind: 'move'; readonly take: number; readonly left: number }
  | { readonly kind: 'take'; readonly left: number }
  | { readonly kind: 'none'; readonly canGoBack: boolean };

const CONFETTI_COLOURS = ['#FFC83D', '#F0705A', '#5CC6BA', '#58B7E8', '#B57EDC', '#8FD46A', '#FFFFFF'];

function iconSpan(markup: string, className = 'btn-icon'): HTMLElement {
  const span = el('span', className, { 'aria-hidden': 'true' });
  span.append(fragment(markup));
  return span;
}

function head(who: 'squirrel' | 'beep', lights = 3, className = 'head'): HTMLElement {
  const span = el('span', className, { 'aria-hidden': 'true' });
  setArt(span, headSvg(who, lights));
  return span;
}

/** "10 left" with the number big; "剩 10 个" in Chinese. */
function leftLabel(n: number): HTMLElement {
  const box = el('span', 'left');
  const pre = say('leftPre');
  const post = say('leftPost');
  if (pre) box.append(el('small', '', {}, [pre]));
  box.append(el('span', 'num', {}, [String(n)]));
  if (post) box.append(el('small', '', {}, [post]));
  return box;
}

export class Hud {
  readonly root = el('div', 'ui');

  private mode: HudMode = 'regular';
  private uiScale = 1;

  // Top bar.
  private readonly undo = button('tool', 'undo');
  private readonly restart = button('tool', 'restart');
  private readonly hint = button('tool', 'hint', { 'aria-expanded': 'false' });
  private readonly levels = button('round levels-btn', 'levels');
  private readonly tools = el('div', 'tools');
  private readonly turn = el('div', 'turn', { role: 'status' });
  private readonly turnHead = el('span', 'head');
  private readonly turnText = el('b');
  private readonly langGroup = el('div', 'lang', { role: 'group' });
  private readonly langButtons: Record<Lang, HTMLButtonElement> = {
    zh: button('lang-option', 'lang-zh', { lang: 'zh-Hans' }),
    en: button('lang-option', 'lang-en', { lang: 'en' }),
  };
  private readonly sound = button('round', 'sound');
  /** Hidden until the game learns the browser can do it (see `setFullscreen`). */
  private readonly fullscreen = button('round', 'fullscreen', { hidden: true });
  private readonly prefs = el('div', 'prefs');
  private readonly topbar = el('div', 'topbar');

  // Caption.
  private readonly caption = el('div', 'caption');
  private readonly captionText = el('p');

  // Hint, first ask.
  private readonly question = el('div', 'card hint-card', { role: 'dialog', 'aria-labelledby': 'hint-q' });
  private readonly questionText = el('p', 'hint-q', { id: 'hint-q' });
  private readonly questionPics = el('div', 'hint-opts', { 'aria-hidden': 'true' });
  private readonly showMe = button('btn btn-soft', 'show-me');
  private readonly showMeLabel = el('span');
  private readonly closeQuestion = button('bubble-close', 'close-hint');

  // Hint, second ask.
  private readonly tip = el('div', 'hint-tip', { role: 'status' });
  private readonly tipText = el('p');
  private readonly tipBack = button('btn btn-primary tip-back', 'back-to-turn');
  private readonly tipBackLabel = el('span');

  // Beep's thought bubble.
  private readonly bubble = el('div', 'bubble', { role: 'status', 'aria-live': 'off' });
  private readonly bubbleHead = el('p', 'bubble-head');
  private readonly bubbleRows = el('div', 'bubble-rows');
  private readonly bubbleLine = el('p', 'bubble-line');
  private readonly dots = [el('span', 'bubble-dot'), el('span', 'bubble-dot')];

  // Who goes first.
  private readonly whoFirst = el('div', 'card who-card', { role: 'dialog', 'aria-labelledby': 'who-title', tabindex: -1 });
  private readonly whoTitle = el('h2', '', { id: 'who-title' });
  private readonly whoRow = el('div', 'who-row', { 'aria-hidden': 'true' });
  private readonly whoTags = el('div', 'who-tags');
  private readonly chooseMe = button('choice', 'me-first');
  private readonly chooseBeep = button('choice', 'beep-first');
  private readonly chooseMeLabel = el('span');
  private readonly chooseBeepLabel = el('span');
  private readonly chooseBeepHead = el('span', 'head');

  // Uh-oh.
  private readonly uhoh = el('div', 'card uhoh', { role: 'alertdialog', 'aria-labelledby': 'uhoh-title', 'aria-describedby': 'uhoh-why' });
  private readonly uhohTitle = el('h2', '', { id: 'uhoh-title' });
  private readonly uhohPic = el('div', 'uhoh-pic', { 'aria-hidden': 'true' });
  private readonly uhohWhy = el('p', 'uhoh-why', { id: 'uhoh-why' });
  private readonly takeBack = button('btn btn-primary', 'take-back');
  private readonly takeBackLabel = el('span');
  private readonly playOn = button('btn btn-soft', 'play-on');

  // The end of a game.
  private readonly end = el('div', 'card end-card', { role: 'dialog', 'aria-labelledby': 'end-title' });
  private readonly endStars = el('div', 'stars', { role: 'img' });
  private readonly endTitle = el('h2', '', { id: 'end-title' });
  private readonly endText = el('p', 'end-text');
  private readonly endSmall = el('p', 'end-small');
  private readonly endPrimary = button('btn btn-primary', 'end-primary');
  private readonly endPrimaryIcon = el('span', 'btn-icon', { 'aria-hidden': 'true' });
  private readonly endPrimaryLabel = el('span');
  private readonly playAgain = button('btn btn-soft', 'play-again');
  private readonly playAgainLabel = el('span');
  private readonly seeMap = button('btn btn-soft', 'see-map');
  private readonly seeMapLabel = el('span');

  private readonly confetti = el('div', 'confetti', { 'aria-hidden': 'true' });
  private readonly live = el('div', 'sr-only', { 'aria-live': 'polite' });

  private muted = false;
  private isFullscreen = false;
  private turnWho: Player | null = null;
  private lights = 1;
  private captionShown = false;
  private questionTakes: number[] | null = null;
  private tipContent: Tip | null = null;
  private whoInfo: WhoFirstInfo | null = null;
  private uhohInfo: UhohInfo | null = null;
  private endInfo: EndInfo | null = null;
  private endHidden = false;
  private bubbleOptions: Option[] = [];
  private bubbleVerdict: Verdict | null = null;
  private bubbleChosen: number | null = null;
  private beepHead: { left: number; right: number; top: number; bottom: number } | null = null;

  constructor(handlers: HudHandlers) {
    // Top bar.
    for (const [node, icon] of [
      [this.undo, icons.undo],
      [this.restart, icons.restart],
      [this.hint, icons.hint],
    ] as const) {
      node.append(iconSpan(icon), el('span', 'tool-label'));
    }
    this.levels.append(iconSpan(icons.levels), el('span', 'tool-label'));
    this.tools.append(this.undo, this.restart, this.hint);
    this.turn.append(this.turnHead, this.turnText);
    this.langButtons.zh.textContent = '中文';
    this.langButtons.en.textContent = 'EN';
    this.langGroup.append(this.langButtons.zh, this.langButtons.en);
    this.prefs.append(this.levels, this.langGroup, this.sound, this.fullscreen);
    this.topbar.append(this.tools, this.turn, this.prefs);

    this.undo.addEventListener('click', () => handlers.onUndo());
    this.restart.addEventListener('click', () => handlers.onRestart());
    this.hint.addEventListener('click', () => handlers.onHint());
    this.levels.addEventListener('click', () => handlers.onLevels());
    this.sound.addEventListener('click', () => handlers.onSound());
    this.fullscreen.addEventListener('click', () => handlers.onFullscreen());
    for (const lang of ['zh', 'en'] as const) this.langButtons[lang].addEventListener('click', () => handlers.onLang(lang));

    // Caption.
    this.caption.append(iconSpan(icons.tap, 'caption-icon'), this.captionText);

    // Hint, first ask.
    const bulb = () => iconSpan(icons.hint, 'bulb');
    this.showMe.append(this.showMeLabel, iconSpan(icons.next));
    this.showMe.addEventListener('click', () => handlers.onShowMe());
    this.closeQuestion.append(fragment(icons.close));
    this.closeQuestion.addEventListener('click', () => handlers.onCloseHint());
    this.question.append(
      el('span', 'card-pointer', { 'aria-hidden': 'true' }),
      el('div', 'hint-head', {}, [bulb(), this.questionText]),
      el('div', 'hint-row', {}, [this.questionPics, this.showMe]),
      this.closeQuestion,
    );

    // Hint, second ask.
    this.tipBack.append(iconSpan(icons.undo), this.tipBackLabel);
    this.tipBack.addEventListener('click', () => handlers.onBackToTurn());
    this.tip.append(el('span', 'card-pointer', { 'aria-hidden': 'true' }), el('div', 'tip-line', {}, [bulb(), this.tipText]), this.tipBack);

    // Thought bubble.
    this.bubble.append(this.bubbleHead, this.bubbleRows, this.bubbleLine);

    // Who goes first. The two buttons are built the same way and look exactly alike.
    this.chooseMe.append(head('squirrel', 3), this.chooseMeLabel);
    this.chooseBeep.append(this.chooseBeepHead, this.chooseBeepLabel);
    this.chooseMe.addEventListener('click', () => handlers.onChoose('you'));
    this.chooseBeep.addEventListener('click', () => handlers.onChoose('beep'));
    this.whoFirst.append(this.whoTitle, this.whoRow, this.whoTags, el('div', 'who-choices', {}, [this.chooseMe, this.chooseBeep]));

    // Uh-oh.
    this.takeBack.append(iconSpan(icons.undo), this.takeBackLabel);
    this.takeBack.addEventListener('click', () => handlers.onTakeBack());
    this.playOn.addEventListener('click', () => handlers.onPlayOn());
    this.uhoh.append(
      el('div', 'uhoh-head', {}, [el('span', 'bang', { 'aria-hidden': 'true' }, ['!']), this.uhohTitle]),
      this.uhohPic,
      this.uhohWhy,
      this.takeBack,
      this.playOn,
    );

    // End.
    for (let index = 0; index < 3; index += 1) this.endStars.append(fragment(starSvg()));
    this.endPrimary.append(this.endPrimaryIcon, this.endPrimaryLabel);
    this.endPrimary.addEventListener('click', () => {
      if (!this.endInfo) return;
      if (this.endInfo.won) {
        if (this.endInfo.hasNext) handlers.onNextLevel();
        else handlers.onPlayAgain();
      } else if (this.endInfo.canGoBack) {
        handlers.onBackToTurn();
      } else {
        handlers.onPlayAgain();
      }
    });
    this.playAgain.append(iconSpan(icons.restart), this.playAgainLabel);
    this.seeMap.append(iconSpan(icons.map), this.seeMapLabel);
    this.playAgain.addEventListener('click', () => handlers.onPlayAgain());
    this.seeMap.addEventListener('click', () => handlers.onSeeMap());
    this.end.append(
      this.endStars,
      this.endTitle,
      this.endText,
      this.endSmall,
      this.endPrimary,
      el('div', 'end-actions', {}, [this.playAgain, this.seeMap]),
    );

    this.root.append(
      this.confetti,
      this.topbar,
      this.caption,
      ...this.dots,
      this.bubble,
      this.question,
      this.tip,
      this.whoFirst,
      this.uhoh,
      this.end,
      this.live,
    );
    for (const node of [this.caption, this.question, this.tip, this.bubble, ...this.dots, this.whoFirst, this.uhoh, this.end]) {
      node.hidden = true;
    }
    this.refreshLanguage();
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
    // Upright phones keep Undo, Restart, Hint and Levels in a row along the bottom edge.
    if (fit.hud === 'port') {
      if (this.levels.parentElement !== this.tools) this.tools.append(this.levels);
      this.levels.className = 'tool levels-btn';
      if (this.tools.parentElement === this.topbar) this.root.insertBefore(this.tools, this.caption);
    } else {
      if (this.levels.parentElement !== this.prefs) this.prefs.prepend(this.levels);
      this.levels.className = 'round levels-btn';
      if (this.tools.parentElement !== this.topbar) this.topbar.prepend(this.tools);
    }
    this.place();
  }

  /** How far down the window the top bar reaches, in window pixels. */
  topBarBottom(): number {
    return this.topbar.getBoundingClientRect().bottom;
  }

  // ----------------------------------------------------------- top bar --

  setTurn(who: Player | null, lights: number): void {
    this.turnWho = who;
    this.lights = lights;
    this.turn.hidden = who === null;
    if (!who) return;
    setArt(this.turnHead, headSvg(who === 'you' ? 'squirrel' : 'beep', lights));
    this.turnText.textContent = say(who === 'you' ? 'yourTurn' : 'beepTurn');
    this.turn.classList.toggle('is-beep', who === 'beep');
  }

  setTools(enabled: { undo: boolean; restart: boolean; hint: boolean; levels: boolean }): void {
    this.undo.disabled = !enabled.undo;
    this.restart.disabled = !enabled.restart;
    this.hint.disabled = !enabled.hint;
    this.levels.disabled = !enabled.levels;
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
    this.live.textContent = '';
    window.setTimeout(() => (this.live.textContent = text), 30);
  }

  focusHint(): void {
    this.hint.focus({ preventScroll: true });
  }

  focusLevels(): void {
    this.levels.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------ caption --

  setCaption(shown: boolean): void {
    this.captionShown = shown;
    this.refreshCaption();
  }

  private refreshCaption(): void {
    const crowded = this.questionTakes !== null || this.tipContent !== null || this.whoInfo !== null || this.endInfo !== null;
    this.caption.hidden = !this.captionShown || crowded;
  }

  // --------------------------------------------------------------- hints --

  /** First ask: "After your turn, how many will Beep have?", one picture per move. */
  setQuestion(takes: number[] | null): void {
    this.questionTakes = takes;
    this.question.hidden = takes === null;
    if (takes) this.drawQuestion(takes);
    this.refreshHintButton();
    this.refreshCaption();
  }

  private drawQuestion(takes: number[]): void {
    setText(this.questionText, 'hintQ');
    this.questionPics.replaceChildren(
      ...takes.map((count) => {
        const option = el('span', 'hint-opt');
        option.append(fragment(minis(count)), iconSpan(icons.next, 'opt-arrow'), head('beep', this.lights), el('span', 'num q', {}, ['?']));
        return option;
      }),
    );
  }

  focusShowMe(): void {
    this.showMe.focus({ preventScroll: true });
  }

  /** Second ask: the move, or "take now", or that no move is safe. */
  setTip(tip: Tip | null): void {
    this.tipContent = tip;
    this.tip.hidden = tip === null;
    if (tip) this.writeTip(tip);
    this.refreshHintButton();
    this.refreshCaption();
  }

  private writeTip(tip: Tip): void {
    this.tip.dataset.kind = tip.kind;
    if (tip.kind === 'move') setText(this.tipText, 'hintMove', { k: tip.take, n: tip.left });
    else if (tip.kind === 'take') setText(this.tipText, 'hintTake', { n: tip.left });
    else setText(this.tipText, 'noSafe');
    this.tipBack.hidden = !(tip.kind === 'none' && tip.canGoBack);
  }

  focusTipBack(): boolean {
    if (this.tip.hidden || this.tipBack.hidden) return false;
    this.tipBack.focus({ preventScroll: true });
    return true;
  }

  private refreshHintButton(): void {
    const open = this.questionTakes !== null || this.tipContent !== null;
    this.hint.setAttribute('aria-expanded', String(open));
    this.hint.classList.toggle('is-active', open);
  }

  // ------------------------------------------------------ thought bubble --

  /** "Beep is thinking…", with no rows yet. */
  openBubble(): void {
    this.bubbleOptions = [];
    this.bubbleVerdict = null;
    this.bubbleChosen = null;
    this.bubbleRows.replaceChildren();
    this.bubbleLine.hidden = true;
    this.bubble.classList.remove('is-done');
    this.bubbleHead.textContent = say('thinking');
    this.bubble.hidden = false;
    for (const dot of this.dots) dot.hidden = false;
    this.place();
  }

  addBubbleRow(option: Option): void {
    this.bubbleOptions.push(option);
    this.bubbleRows.append(this.bubbleRow(option));
    this.place();
  }

  private bubbleRow(option: Option): HTMLElement {
    const row = el('div', 'opt', { 'data-take': option.take });
    const take = el('div', 'tk', {}, [el('span', '', {}, [say('takeN', { k: option.take })])]);
    take.append(fragment(minis(option.take)));
    const face = el('span', 'opt-face');
    setArt(face, faceIcon(faceForScore(option.score)));
    row.append(take, iconSpan(icons.next, 'opt-arrow'), leftLabel(option.left), face);
    return row;
  }

  /** Rings the move Beep chose and has it say its line. */
  finishBubble(chosen: Option, verdict: Verdict): void {
    this.bubbleVerdict = verdict;
    this.bubbleChosen = chosen.take;
    this.bubble.classList.add('is-done');
    this.markChosen();
    setText(this.bubbleLine, verdict);
    this.bubbleLine.dataset.verdict = verdict;
    this.bubbleLine.hidden = false;
    this.place();
  }

  private markChosen(): void {
    for (const row of this.bubbleRows.children) {
      row.classList.toggle('is-chosen', Number((row as HTMLElement).dataset.take) === this.bubbleChosen);
    }
  }

  closeBubble(): void {
    this.bubble.hidden = true;
    for (const dot of this.dots) dot.hidden = true;
    this.bubbleOptions = [];
    this.bubbleVerdict = null;
  }

  /** Upright phones: cards rise to just above the squirrel, so its face and the buttons below stay in view. */
  setCardFloor(squirrelTop: number, windowHeight: number): void {
    const above = (windowHeight - squirrelTop) / this.uiScale + 6;
    this.root.style.setProperty('--card-bottom', `${round(above)}px`);
  }

  /** Where Beep's head is, in window pixels, so the bubble can sit beside it. */
  setBeepHead(head: { left: number; right: number; top: number; bottom: number }): void {
    this.beepHead = head;
    this.place();
  }

  // ---------------------------------------------------- who goes first --

  setWhoFirst(info: WhoFirstInfo | null): void {
    this.whoInfo = info;
    this.whoFirst.hidden = info === null;
    if (info) {
      this.writeWhoFirst(info);
      // The card takes the focus, not either button: a ring on one would make the two look different.
      this.whoFirst.focus({ preventScroll: true });
    }
    this.refreshCaption();
  }

  private writeWhoFirst(info: WhoFirstInfo): void {
    setText(this.whoTitle, 'whoFirst');
    const end: Nut = info.lastWins ? 'gold' : 'chestnut';
    this.whoRow.replaceChildren(fragment(minis(info.pile, end)));
    const endTag = el('span', 'tag');
    endTag.append(fragment(`<span class="tag-nut">${nutSvg(end, false)}</span>`), el('span', '', {}, [say(`goal.${endKey(info.lastWins)}`)]));
    this.whoTags.replaceChildren(
      el('span', 'tag', {}, [acornCount(info.pile)]),
      el('span', 'tag', {}, [takeRule(info.take)]),
      endTag,
    );
    setArt(this.chooseBeepHead, headSvg('beep', info.lights));
    this.chooseMeLabel.textContent = say('meFirst');
    this.chooseBeepLabel.textContent = say('beepFirst');
  }

  // --------------------------------------------------------------- uh-oh --

  setUhoh(info: UhohInfo | null): void {
    this.uhohInfo = info;
    this.uhoh.hidden = info === null;
    if (info) {
      this.writeUhoh(info);
      this.place();
      this.takeBack.focus({ preventScroll: true });
    }
  }

  private writeUhoh(info: UhohInfo): void {
    this.uhohTitle.textContent = say('uhoh');
    const nut = el('span', 'uhoh-nut');
    setArt(nut, nutSvg('acorn', false));
    const face = el('span', 'opt-face big');
    setArt(face, faceIcon('happy'));
    this.uhohPic.replaceChildren(nut, el('span', 'num', {}, [String(info.pile)]), iconSpan(icons.next, 'opt-arrow'), face);
    setText(this.uhohWhy, 'uhohWhy', { n: info.pile });
    this.takeBackLabel.textContent = say('takeBack');
    this.playOn.textContent = say('playOn');
  }

  // ------------------------------------------------------------------ end --

  setEnd(info: EndInfo | null): void {
    this.endInfo = info;
    this.endHidden = false;
    this.end.hidden = info === null;
    if (info) {
      this.writeEnd(info);
      this.place();
      this.endPrimary.focus({ preventScroll: true });
    }
    this.refreshCaption();
  }

  /** Escape tucks the end card away to see the log; Escape again brings it back. */
  toggleEnd(): boolean {
    if (!this.endInfo) return false;
    this.endHidden = !this.endHidden;
    this.end.hidden = this.endHidden;
    if (!this.endHidden) this.endPrimary.focus({ preventScroll: true });
    return true;
  }

  private writeEnd(info: EndInfo): void {
    const gold = endKey(info.lastWins);
    this.end.classList.toggle('is-won', info.won);
    this.endStars.hidden = !info.won;
    this.endStars.setAttribute('aria-label', say('stars', { n: info.stars }));
    [...this.endStars.children].forEach((star, index) => {
      star.classList.toggle('is-earned', index < info.stars);
      star.classList.toggle('is-new', index < info.stars && index >= info.stars - info.newStars);
    });
    if (info.won) {
      setText(this.endTitle, `youWin.${gold}` as StringKey);
      setText(this.endText, `beat.${lookKey(info.lookAhead)}` as StringKey);
      this.endText.hidden = false;
      const small: [StringKey, Vars?] = info.opened
        ? ['newLevel', { n: info.opened }]
        : info.stars >= 3
          ? ['allStars']
          : ['nextStar'];
      setText(this.endSmall, small[0], small[1]);
      setArt(this.endPrimaryIcon, info.hasNext ? icons.next : icons.restart);
      this.endPrimaryLabel.textContent = say(info.hasNext ? 'nextLevel' : 'playAgain');
      this.endPrimary.classList.toggle('icon-after', info.hasNext);
      this.playAgain.hidden = !info.hasNext;
    } else {
      setText(this.endTitle, `beepWins.${gold}` as StringKey);
      this.endText.hidden = true;
      setText(this.endSmall, 'goodGame');
      setArt(this.endPrimaryIcon, info.canGoBack ? icons.undo : icons.restart);
      this.endPrimaryLabel.textContent = say(info.canGoBack ? 'backToTurn' : 'playAgain');
      this.endPrimary.classList.remove('icon-after');
      this.playAgain.hidden = !info.canGoBack;
    }
    this.playAgainLabel.textContent = say('playAgain');
    this.seeMapLabel.textContent = say('seeMap');
  }

  focusSeeMap(): void {
    this.seeMap.focus({ preventScroll: true });
  }

  setConfetti(on: boolean): void {
    this.confetti.replaceChildren();
    this.confetti.classList.toggle('is-on', on);
    if (!on) return;
    const pieces = motion.calm ? 30 : 56;
    for (let index = 0; index < pieces; index += 1) {
      const piece = el('i', index % 3 === 0 ? 'dot' : 'strip');
      piece.style.left = `${round(Math.random() * 100)}%`;
      piece.style.background = CONFETTI_COLOURS[index % CONFETTI_COLOURS.length];
      piece.style.setProperty('--turn', `${Math.round(Math.random() * 360)}deg`);
      piece.style.setProperty('--sway', `${Math.round(Math.random() * 80 - 40)}px`);
      if (motion.calm) {
        piece.style.top = `${round(8 + Math.random() * 62)}%`;
      } else {
        piece.style.animationDuration = `${round(2.6 + Math.random() * 2.2)}s`;
        piece.style.animationDelay = `${round(Math.random() * 2.4)}s`;
      }
      this.confetti.append(piece);
    }
  }

  // ------------------------------------------------------------ placing --

  /**
   * Places Beep's thought bubble beside its head (above and to the left when
   * there is room, otherwise to its left), the dots that join them, and the
   * "uh-oh" card beside the bubble.
   */
  private place(): void {
    const view = { width: this.root.clientWidth, height: this.root.clientHeight };
    const k = this.uiScale;
    const barBottom = this.topbar.offsetTop + this.topbar.offsetHeight;
    const margin = 10;

    if (!this.bubble.hidden && this.beepHead) {
      const headBox = {
        left: this.beepHead.left / k,
        right: this.beepHead.right / k,
        top: this.beepHead.top / k,
        bottom: this.beepHead.bottom / k,
      };
      const w = this.bubble.offsetWidth;
      const h = this.bubble.offsetHeight;
      let left = headBox.left - 12 - w;
      let top = headBox.top + 28 - h;
      top = Math.max(barBottom + 8, top);
      left = Math.max(margin, Math.min(view.width - margin - w, left));
      this.bubble.style.left = `${round(left)}px`;
      this.bubble.style.top = `${round(top)}px`;
      // Two dots from the bubble to Beep's head: from its corner when it sits above the head,
      // from its side when it had to sit beside it.
      const headMid = headBox.top + (headBox.bottom - headBox.top) * 0.4;
      const above = top + h <= headBox.top + 40;
      const from = above
        ? { x: left + w - 26, y: top + h - 6 }
        : { x: left + w + 4, y: Math.max(top + 24, Math.min(top + h - 24, headMid)) };
      const to = above ? { x: headBox.left + 14, y: Math.max(top + h + 18, headMid) } : { x: headBox.left + 10, y: headMid };
      this.dots.forEach((dot, index) => {
        const t = index === 0 ? 0.4 : 0.78;
        const r = index === 0 ? 8 : 5;
        dot.style.left = `${round(from.x + (to.x - from.x) * t - r)}px`;
        dot.style.top = `${round(from.y + (to.y - from.y) * t - r)}px`;
        dot.style.width = dot.style.height = `${r * 2}px`;
      });
    }

    // The uh-oh card: beside the bubble where there is room, otherwise centred.
    if (!this.uhoh.hidden) {
      this.uhoh.style.left = '';
      this.uhoh.style.top = '';
      if (this.mode !== 'port') {
        const w = this.uhoh.offsetWidth;
        const bubbleLeft = this.bubble.hidden ? view.width : this.bubble.offsetLeft;
        const besideLeft = bubbleLeft - 18 - w;
        const left = besideLeft >= margin ? besideLeft : (view.width - w) / 2;
        const top = this.bubble.hidden || besideLeft < margin ? barBottom + 8 : this.bubble.offsetTop;
        this.uhoh.style.left = `${round(left)}px`;
        this.uhoh.style.top = `${round(Math.max(barBottom + 8, Math.min(top, view.height - this.uhoh.offsetHeight - margin)))}px`;
      }
    }
  }

  // ------------------------------------------------------------ language --

  refreshLanguage(): void {
    const lang = getLang();
    for (const [node, key] of [
      [this.undo, 'undo'],
      [this.restart, 'restart'],
      [this.hint, 'hint'],
      [this.levels, 'levels'],
    ] as const) {
      node.querySelector('.tool-label')!.textContent = say(key);
      node.setAttribute('aria-label', say(key));
    }
    this.langGroup.setAttribute('aria-label', say('lang'));
    for (const option of ['zh', 'en'] as const) this.langButtons[option].setAttribute('aria-pressed', String(option === lang));
    this.setMuted(this.muted);
    if (!this.fullscreen.hidden) this.setFullscreen(this.isFullscreen);
    this.setTurn(this.turnWho, this.lights);

    setText(this.captionText, 'intro');
    this.showMeLabel.textContent = say('showMe');
    this.closeQuestion.setAttribute('aria-label', say('closeHint'));
    this.tipBackLabel.textContent = say('backToTurn');
    if (this.questionTakes) this.drawQuestion(this.questionTakes);
    if (this.tipContent) this.writeTip(this.tipContent);

    if (!this.bubble.hidden) {
      this.bubbleHead.textContent = say('thinking');
      const options = this.bubbleOptions;
      this.bubbleRows.replaceChildren(...options.map((option) => this.bubbleRow(option)));
      if (this.bubbleVerdict) {
        setText(this.bubbleLine, this.bubbleVerdict);
        this.markChosen();
      }
    }
    if (this.whoInfo) this.writeWhoFirst(this.whoInfo);
    if (this.uhohInfo) this.writeUhoh(this.uhohInfo);
    if (this.endInfo) this.writeEnd(this.endInfo);
    this.place();
  }
}
