/**
 * The game: what the child has done, what each tap means, and keeping the
 * shop, the top bar, the dock and the message slot in step with it.
 *
 * The rules, the table, the jars, the hints and the map are in logic/; the
 * drawing and moving are in scene.ts; the cards are in cards.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang } from '@shared/i18n';
import { motion, ms, wait, watchMotionPreference } from '@shared/motion';
import { icons } from '../art/icons';
import { symbols, useSymbol } from '../art/symbols';
import { capital, itemName, list, one, say, setText, type StringKey } from '../i18n';
import { firstAsk, nextMove, type Move } from '../logic/hint';
import { levelById, nextLevel, tableLimit, type Level } from '../logic/levels';
import { loadProgress, markJarsSeen, recordWin, saveProgress, type Progress, type Stars } from '../logic/progress';
import { coinCount, coinGroup, groupValue, isOver, jarGroup, matCoins, matValue, pay, put, takeBack, type Group, type Mat } from '../logic/rules';
import { afterFewest, canKeepMore, canPour, hasJars, itemOf, jarAt, jarLook, priceOf, startVisit, type Jar, type JarLook, type Visit } from '../logic/shop';
import { fewestTable, type Table } from '../logic/table';
import { Sound } from './audio';
import { caption, fewerCard, hintAsk, hintSay, jarsCard, oopsCard, winCard } from './cards';
import { MapView } from './mapView';
import { Scene, type Mode, type PointerTarget } from './scene';

type Card =
  | { readonly kind: 'oops'; readonly before: number; readonly value: number; readonly total: number }
  | { readonly kind: 'fewer'; readonly count: number; readonly fewest: number }
  /** The elephant explains its jars, the first time they appear. */
  | { readonly kind: 'jars' }
  /** Pay was pressed with dots still empty. */
  | { readonly kind: 'notYet' }
  /** Level 5, between items: "Jar 6 is full! Next: 7." */
  | { readonly kind: 'jarFull'; readonly n: number; readonly next: number };

interface End {
  readonly coins: readonly number[];
  readonly stars: Stars;
  readonly fewest: number;
  readonly jarsFilled: number;
}

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly mapView = new MapView();
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  private table: Table = fewestTable(this.level.coins, tableLimit(this.level));
  private visit: Visit = startVisit(this.level, this.table);
  private mat: Mat = [];
  private ids: number[] = [];
  private nextId = 1;
  private card: Card | null = null;
  private end: End | null = null;
  private hint: 0 | 1 | 2 = 0;
  /** A coin has gone down on this level: from level 2, the goal caption then goes quiet. */
  private started = false;
  private screen: 'play' | 'map' = 'play';
  private busy = false;
  /** A payment is being taken: the slot clears for the celebration. */
  private paying = false;
  /** Bumped when the level changes or restarts, so a sequence still running knows to stop. */
  private epoch = 0;
  private usingKeys = false;
  private slotKey = '';
  private mode: Mode = 'wide';

  // The top bar.
  private readonly heading = el('h1');
  private readonly counter = el('div', 'counter');
  private readonly counterLabel = el('span', 'lbl');
  private readonly count = el('b');
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly undoButton = button('toy sq', 'undo');
  private readonly restartButton = button('toy sq', 'restart');
  private readonly payButton = button('toy go dim', 'pay');
  private readonly payLabel = el('span');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly backButton = button('toy pill primary', 'mapBack');
  // The message slot, and the words read out by screen readers.
  private readonly slot = el('div', 'slot');
  private readonly liveRegion = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(host: HTMLElement) {
    this.scene = new Scene({
      coin: (v) => this.onCoin(v),
      group: (i) => void this.onGroup(i),
      jar: (n) => void this.onJar(n),
    });
    this.langButtons = (['zh', 'en'] as Lang[]).map((lang) => {
      const node = button('', 'lang', { 'data-lang': lang, lang: lang === 'zh' ? 'zh-CN' : 'en' });
      node.append(el('span', 'l', {}, [lang === 'zh' ? '简体中文' : 'English']), el('span', 's', {}, [lang === 'zh' ? '中文' : 'EN']));
      node.addEventListener('click', () => this.chooseLang(lang));
      return node;
    });
    this.build(host);
    this.wire();

    watchMotionPreference(() => this.render());
    onLangChange(() => this.applyLang());
    if (canFullscreen()) {
      this.showFullscreen();
      onFullscreenChange(() => this.showFullscreen());
    }
    this.layout();
    this.goTo(this.level, false);
    this.applyLang();
  }

  // ------------------------------------------------------------------ building the page

  private build(host: HTMLElement): void {
    const defs = fragment(`<svg class="defs" aria-hidden="true" focusable="false"><defs>${symbols()}</defs></svg>`);

    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    const logo = el('span', 'logo', { 'aria-hidden': 'true' });
    logo.append(fragment(useSymbol('cc-logo', '0 0 48 48')));
    brand.append(logo, this.heading);
    this.counter.append(fragment(useSymbol('cc-coin', '-13 -13 26 26')), this.counterLabel, this.count);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const stage = el('section', 'stagewrap');
    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    stage.append(sceneBox, this.mapView.element, this.slot);

    const dock = el('footer', 'dock');
    const play = el('div', 'dock-game');
    const left = el('div', 'grp');
    this.undoButton.append(fragment(icons.undo), el('span', 'lbl'));
    this.restartButton.append(fragment(icons.restart), el('span', 'lbl'));
    left.append(this.undoButton, this.restartButton);
    this.payButton.append(this.payLabel, fragment(useSymbol('cc-coin', '-13 -13 26 26')));
    const right = el('div', 'grp right');
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    right.append(this.hintButton);
    play.append(left, this.payButton, right);
    const mapDock = el('div', 'dock-map');
    this.backButton.append(fragment(icons.back), el('span'));
    mapDock.append(this.mapView.legend, this.backButton);
    dock.append(play, mapDock);

    this.root.append(defs, hud, stage, dock, this.liveRegion);
    host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => void this.undo());
    this.restartButton.addEventListener('click', () => this.restart());
    this.payButton.addEventListener('click', () => void this.pay());
    this.hintButton.addEventListener('click', () => void this.askHint());
    this.muteButton.addEventListener('click', () => this.toggleMute());
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.backButton.addEventListener('click', () => this.closeMap());
    // The shake ends by itself; without this the ready bounce could not start again.
    this.payButton.addEventListener('animationend', (event) => {
      if (event.animationName === 'nope') this.payButton.classList.remove('nope');
    });
    this.slot.addEventListener('click', (event) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-act]');
      if (target) void this.cardAction(target.dataset.act ?? '');
    });
    // Any tap or key wakes the sound up (browsers only allow it after one), and closes the jars card.
    this.root.addEventListener(
      'pointerdown',
      () => {
        this.usingKeys = false;
        this.sound.unlock();
        this.closeJarsCard();
      },
      true,
    );
    document.addEventListener('keydown', (event) => this.onKey(event));
    window.addEventListener('resize', () => this.layout());
  }

  private onKey(event: KeyboardEvent): void {
    this.usingKeys = true;
    this.sound.unlock();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'Tab' && event.key !== 'Shift') this.closeJarsCard();
    if (event.key === 'Escape') {
      event.preventDefault();
      void this.escape();
      return;
    }
    if (this.screen !== 'play') return;
    const value = Number(event.key);
    if (/^[1-9]$/.test(event.key) && this.level.coins.includes(value)) {
      event.preventDefault();
      this.onCoin(value);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      void this.undo();
    } else if (event.key === 'Enter') {
      // Enter on a button or a coin presses that; elsewhere it pays.
      const active = document.activeElement;
      const onControl = active instanceof Element && active !== document.body && active.closest('button, [tabindex]');
      if (!onControl && this.payReady()) {
        event.preventDefault();
        void this.pay();
      }
    }
  }

  // ------------------------------------------------------------------ the state of play

  private get price(): number {
    return priceOf(this.visit);
  }

  private get left(): number {
    return this.price - matValue(this.mat);
  }

  /** Coins, jars and the mat answer taps: nothing is moving, no card is waiting and the level isn't won. */
  private get open(): boolean {
    return !this.busy && this.screen === 'play' && !this.end && (!this.card || this.card.kind === 'notYet' || this.card.kind === 'jarFull' || this.card.kind === 'jars');
  }

  private payReady(): boolean {
    return this.open && this.left === 0;
  }

  // ------------------------------------------------------------------ what a tap means

  private onCoin(value: number): void {
    this.sound.unlock();
    if (this.busy || this.screen !== 'play') return;
    if (!this.open) {
      this.scene.wobbleCoin(value);
      if (this.card?.kind === 'oops') {
        this.scene.shakeMat();
        this.sound.play('nope');
      }
      return;
    }
    void this.putDown(coinGroup(value), (firstDot) => this.scene.putFromPurse(value, firstDot));
  }

  private async onJar(n: number): Promise<void> {
    if (!this.open || !hasJars(this.level)) return;
    const jar = jarAt(this.visit, n);
    if (!jar?.coins || !canPour(this.visit, n, this.left)) {
      this.scene.shakeMat();
      this.sound.play('nope');
      return;
    }
    this.sound.play('tumble');
    const coins = jar.coins;
    await this.putDown(jarGroup(n, coins), (firstDot) => this.scene.pour(n, coins, firstDot));
  }

  /** Puts a coin or a poured jar on the mat: it flies there, lands at the next free dot and its bar grows. */
  private async putDown(group: Group, fly: (firstDot: number) => Promise<void>): Promise<void> {
    const epoch = this.epoch;
    const before = matValue(this.mat);
    this.card = this.card?.kind === 'jars' ? null : this.card?.kind === 'jarFull' ? null : this.card;
    if (this.card?.kind === 'notYet') this.card = null;
    this.hint = 0;
    this.started = true;
    this.busy = true;
    this.render();
    await fly(before);
    if (epoch !== this.epoch) return;
    const result = put(this.mat, group, this.price);
    this.mat = result.mat;
    this.ids.push(this.nextId++);
    this.busy = false;
    this.sound.run(before, before + groupValue(group), this.price);
    if (result.kind === 'over') {
      this.card = { kind: 'oops', before: result.before, value: result.value, total: result.total };
      window.setTimeout(() => this.sound.play('uhoh'), motion.calm ? 0 : 320);
      this.announce(result.before === 0 ? say('sayOverFirst', { c: result.value, p: this.price }) : say('sayOver', { a: result.before, c: result.value, s: result.total, p: this.price }));
    } else {
      this.announce(this.putWords(group, result.left));
    }
    this.render();
    this.scene.growGroup(this.mat.length - 1);
    this.scene.glance();
    this.refocus();
  }

  private putWords(group: Group, left: number): string {
    if (group.jar !== undefined) {
      if (left === 0) return say('sayPourFull', { n: group.jar, p: this.price });
      return say(one('sayPour', left), { n: group.jar, r: left });
    }
    const c = group.coins[0];
    if (left === 0) return say('sayPutFull', { c, p: this.price });
    return say(one('sayPut', left), { c, r: left });
  }

  private async onGroup(index: number): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.end) return;
    if (this.card?.kind === 'oops') {
      if (index === this.mat.length - 1) await this.takeBackGroup(index);
      else {
        this.scene.shakeMat();
        this.sound.play('nope');
      }
      return;
    }
    if (!this.open) return;
    await this.takeBackGroup(index);
  }

  /** A group goes back to the purse (or its jar), and the ones after it slide left. */
  private async takeBackGroup(index: number): Promise<void> {
    const group = this.mat[index];
    if (!group) return;
    const epoch = this.epoch;
    this.busy = true;
    if (this.card && this.card.kind !== 'jarFull') this.card = null;
    this.hint = 0;
    this.sound.play('back');
    this.render();
    await this.scene.takeBack(index, group.jar ?? null);
    if (epoch !== this.epoch) return;
    this.mat = takeBack(this.mat, index);
    this.ids.splice(index, 1);
    this.busy = false;
    const left = this.left;
    if (group.jar !== undefined) this.announce(say(one('sayBackJar', left), { n: group.jar, r: left }));
    else this.announce(say(one('sayBack', left), { c: group.coins[0], r: left }));
    this.render({ slide: true });
    this.refocus();
  }

  // ------------------------------------------------------------------ undo, restart, hint, pay

  private async undo(): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.end) return;
    if (this.card?.kind === 'fewer') {
      // Just closes the card, leaving the coins on the mat.
      this.card = null;
      this.sound.play('blip');
      this.render();
      this.refocus();
      return;
    }
    if (!this.mat.length) {
      this.sound.play('nope');
      return;
    }
    await this.takeBackGroup(this.mat.length - 1);
  }

  /** Clears the mat for the same price. On level 5 the jars already filled stay filled. */
  private restart(): void {
    if (this.busy) return;
    if (this.end) {
      this.goTo(this.level, true);
      return;
    }
    if (this.screen === 'map') this.closeMap(false);
    this.epoch += 1;
    this.mat = [];
    this.ids = [];
    this.card = null;
    this.hint = 0;
    this.scene.clearFlights();
    this.sound.play('restart');
    this.announce(say('sayRestart'));
    this.render();
    this.refocus();
  }

  private async askHint(): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.end) return;
    // A hint closes "Too much!" (taking the coin back) and "Even fewer?" (leaving the coins).
    if (this.card?.kind === 'oops') await this.takeBackGroup(this.mat.length - 1);
    if (this.card) this.card = null;
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (this.hint === 1) this.sound.play('hint');
    if (this.hint === 2) this.sound.play('reveal');
    this.render();
    if (this.hint === 2) this.announce(this.hintWords());
  }

  private hintWords(): string {
    const move = nextMove(this.visit, this.table, this.mat);
    return hintSay(move, this.backJar(move)).textContent ?? '';
  }

  /** The jar a "take it back" hint is about, if the group was poured from one. */
  private backJar(move: Move): number | null {
    return move.kind === 'back' ? (this.mat[move.group]?.jar ?? null) : null;
  }

  private async pay(): Promise<void> {
    this.sound.unlock();
    if (this.busy || this.screen !== 'play' || this.end) return;
    if (this.card?.kind === 'oops') {
      this.scene.shakeMat();
      this.sound.play('nope');
      return;
    }
    if (this.card?.kind === 'fewer') return;
    const result = pay(this.mat, this.price, this.table);
    if (result.kind === 'notFull') {
      this.card = { kind: 'notYet' };
      this.hint = 0;
      this.scene.shakeMat();
      this.payButton.classList.remove('nope');
      void this.payButton.offsetWidth;
      this.payButton.classList.add('nope');
      this.sound.play('nope');
      this.announce(say(one('captionNotYet', result.left), { r: result.left }));
      this.render();
      return;
    }
    if (result.kind === 'over') return;
    this.hint = 0;
    if (result.kind === 'more') {
      this.card = { kind: 'fewer', count: result.count, fewest: result.fewest };
      this.sound.play('hmm');
      this.announce(say(one('sayFewer', result.fewest), { p: this.price, k: result.count, b: result.fewest }));
      this.render();
      return;
    }
    await this.paidFewest();
  }

  // ------------------------------------------------------------------ paying and winning

  /** A fewest payment. On a jar level the coins go into the jar; on level 5 the next item may follow. */
  private async paidFewest(): Promise<void> {
    const epoch = this.epoch;
    const paid = matCoins(this.mat);
    const fewest = this.table.fewest[this.price];
    this.card = null;
    this.busy = true;
    this.paying = true;
    this.sound.play('kaching');
    this.scene.setMood('happy', true);
    this.render();
    if (!hasJars(this.level)) {
      await this.celebrateCoins();
      if (epoch !== this.epoch) return;
      await this.win({ coins: paid, stars: 3, fewest, jarsFilled: 0 }, epoch);
      return;
    }
    const after = afterFewest(this.visit, this.mat);
    const n = after.filledJar!;
    await wait(ms(350));
    if (epoch !== this.epoch) return;
    const filled = jarAt(after.visit, n)!;
    await this.scene.fillJar(n, filled.coins!, {
      onLabel: () => this.sound.play('write'),
      onCoin: () => this.sound.play('clink'),
      fillDrawn: () => {
        this.visit = after.visit;
        this.mat = [];
        this.ids = [];
        this.render({ noLid: n });
      },
      onLid: () => this.sound.play('pop'),
    });
    if (epoch !== this.epoch) return;
    this.render();
    if (after.next) {
      await this.nextItem(after.next, n, epoch);
      return;
    }
    await this.win({ coins: paid, stars: 3, fewest, jarsFilled: after.visit.filled.length }, epoch);
  }

  /** The win on a level without jars: the coins hop one after another, each playing its run again. */
  private async celebrateCoins(): Promise<void> {
    await wait(ms(300));
    let dot = 0;
    const coins = matCoins(this.mat);
    await this.scene.hopCoins((i) => {
      const v = coins[i];
      this.sound.run(dot, dot + v, this.price);
      dot += v;
    });
  }

  /** Level 5: the item goes to the child, and the next arrives with a fresh mat. */
  private async nextItem(next: Visit, filled: number, epoch: number): Promise<void> {
    await this.scene.giveItem();
    if (epoch !== this.epoch) return;
    await this.scene.nextItem();
    if (epoch !== this.epoch) return;
    this.visit = next;
    this.mat = [];
    this.ids = [];
    this.card = { kind: 'jarFull', n: filled, next: this.price };
    this.scene.setMood('idle');
    this.busy = false;
    this.paying = false;
    this.sound.play('open');
    this.render();
    this.scene.dropItemIn();
    this.announce(say('sayJarFull', { n: filled, item: itemName(itemOf(next)), m: this.price }));
    this.refocus();
  }

  private async win(end: End, epoch: number): Promise<void> {
    this.end = end;
    this.progress = recordWin(this.progress, this.level, end.stars).progress;
    saveProgress(this.progress);
    this.scene.setMood('happy', true);
    this.scene.setParty(true);
    this.sound.play('fanfare');
    await this.scene.giveItem();
    if (epoch !== this.epoch) return;
    await wait(ms(250));
    if (epoch !== this.epoch) return;
    this.busy = false;
    this.paying = false;
    const k = end.coins.length;
    this.announce(end.stars === 3 ? say(one('sayWin', k), { p: this.price, k }) : say('sayKeep', { p: this.price, k }));
    this.render();
    this.focusEndButton();
  }

  private async keep(): Promise<void> {
    if (this.card?.kind !== 'fewer' || !canKeepMore(this.level)) return;
    const epoch = this.epoch;
    const paid = matCoins(this.mat);
    const fewest = this.card.fewest;
    this.card = null;
    this.busy = true;
    this.paying = true;
    this.sound.play('kaching');
    this.scene.setMood('happy', true);
    this.render();
    await this.celebrateCoins();
    if (epoch !== this.epoch) return;
    await this.win({ coins: paid, stars: 2, fewest, jarsFilled: 0 }, epoch);
  }

  /** Try again: the same price, a clear mat. */
  private tryAgain(): void {
    if (this.card?.kind !== 'fewer') return;
    this.mat = [];
    this.ids = [];
    this.card = null;
    this.scene.setMood('idle');
    this.sound.play('restart');
    this.announce(say('sayEmpty'));
    this.render();
    this.refocus();
  }

  private async cardAction(act: string): Promise<void> {
    this.sound.unlock();
    if (act === 'oopsBack') {
      if (this.card?.kind === 'oops') await this.takeBackGroup(this.mat.length - 1);
    } else if (act === 'keep') await this.keep();
    else if (act === 'again') {
      if (this.end) this.goTo(this.level, true);
      else this.tryAgain();
    } else if (act === 'seeMap') this.openMap();
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (next) this.goTo(next, true);
    }
  }

  private closeJarsCard(): void {
    if (this.card?.kind !== 'jars') return;
    this.card = null;
    this.render();
  }

  // ------------------------------------------------------------------ levels and the map

  private goTo(level: Level, withSound: boolean): void {
    if (this.screen === 'map') this.closeMap(false);
    this.epoch += 1;
    this.level = level;
    this.table = fewestTable(level.coins, tableLimit(level));
    this.visit = startVisit(level, this.table);
    this.mat = [];
    this.ids = [];
    this.card = null;
    this.end = null;
    this.hint = 0;
    this.started = false;
    this.busy = false;
    this.paying = false;
    this.slotKey = '';
    this.scene.clearFlights();
    this.scene.setParty(false);
    this.scene.setMood('idle');
    this.scene.resetItem();
    if (hasJars(level) && !this.progress.jarsSeen) {
      this.card = { kind: 'jars' };
      this.progress = markJarsSeen(this.progress);
      saveProgress(this.progress);
    }
    if (withSound) this.sound.play('open');
    this.announce(
      say('sayLevel', { l: level.id, Item: capital(itemName(itemOf(this.visit))), p: this.price, list: list(level.coins) }),
    );
    this.render({ full: true });
    this.scene.dropItemIn();
    this.refocus();
  }

  private openMap(): void {
    if (!this.end) return;
    this.screen = 'map';
    this.mapView.show(this.level.coins, this.price, this.end.coins);
    this.sound.play('open');
    this.render();
    if (this.usingKeys) this.backButton.focus();
  }

  private closeMap(withSound = true): void {
    if (this.screen !== 'map') return;
    this.screen = 'play';
    if (withSound) this.sound.play('close');
    this.slotKey = '';
    this.render();
    if (this.usingKeys) this.slot.querySelector<HTMLElement>('[data-act="seeMap"]')?.focus();
  }

  private async escape(): Promise<void> {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.busy) return;
    if (this.card?.kind === 'oops') await this.takeBackGroup(this.mat.length - 1);
    else if (this.card?.kind === 'fewer') await this.undo();
    else if (this.card) {
      this.card = null;
      this.render();
    } else if (this.hint) {
      this.hint = 0;
      this.render();
    }
  }

  // ------------------------------------------------------------------ settings

  private chooseLang(lang: Lang): void {
    this.sound.play('blip');
    setLang(lang);
  }

  private toggleMute(): void {
    this.sound.setMuted(!this.sound.muted);
    this.sound.play('blip');
    this.showMute();
  }

  private showMute(): void {
    const muted = this.sound.muted;
    setArt(this.muteButton, muted ? icons.soundOff : icons.soundOn);
    this.muteButton.setAttribute('aria-pressed', String(muted));
    this.muteButton.setAttribute('aria-label', say(muted ? 'soundOff' : 'soundOn'));
    this.muteButton.classList.toggle('is-off', muted);
  }

  private showFullscreen(): void {
    const on = isFullscreen();
    this.fullButton.hidden = false;
    setArt(this.fullButton, on ? icons.fullscreenExit : icons.fullscreenEnter);
    this.fullButton.setAttribute('aria-label', say(on ? 'fullscreenExit' : 'fullscreenEnter'));
    this.fullButton.setAttribute('aria-pressed', String(on));
  }

  private applyLang(): void {
    const lang = getLang();
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = say('docTitle');
    this.root.dataset.lang = lang;
    setText(this.heading, 'title');
    setText(this.counterLabel, 'coinsLbl');
    this.langGroup.setAttribute('aria-label', say('langGroup'));
    for (const node of this.langButtons) node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
    const label = (node: HTMLButtonElement, key: StringKey) => {
      node.setAttribute('aria-label', say(key));
      const words = node.querySelector('span');
      if (words) words.textContent = say(key);
    };
    label(this.undoButton, 'undo');
    label(this.restartButton, 'restart');
    label(this.hintButton, 'hint');
    label(this.backButton, 'back');
    this.backButton.removeAttribute('aria-label');
    this.payLabel.textContent = say('pay');
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    if (this.screen === 'map') this.mapView.draw();
    this.slotKey = '';
    this.render();
  }

  // ------------------------------------------------------------------ layout

  private currentMode(): Mode {
    if (matchMedia('(max-aspect-ratio: 4/5)').matches) return 'portrait';
    if (matchMedia('(max-height: 560px) and (min-aspect-ratio: 3/2)').matches) return 'short';
    return 'wide';
  }

  private layout(): void {
    const mode = this.currentMode();
    if (mode === this.mode && this.root.dataset.mode) return;
    this.mode = mode;
    this.root.dataset.mode = mode;
    this.scene.setMode(mode);
    this.render();
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private render(options: { slide?: boolean; full?: boolean; noLid?: number } = {}): void {
    const playing = this.screen === 'play';
    const k = coinCount(this.mat);
    this.root.dataset.screen = playing ? 'play' : 'map';
    this.root.dataset.level = String(this.level.id);
    this.count.textContent = String(k);
    this.counter.setAttribute('aria-label', say('coinsNow', { k }));

    // The dock.
    const ready = this.payReady();
    this.payButton.classList.toggle('dim', !ready);
    this.payButton.classList.toggle('ready', ready && this.hint !== 2);
    this.payButton.classList.toggle('hinted', ready && this.hint === 2);
    this.payButton.setAttribute('aria-disabled', String(!ready));
    this.undoButton.disabled = Boolean(this.end) || (this.mat.length === 0 && this.card?.kind !== 'fewer');
    this.hintButton.disabled = Boolean(this.end);
    this.hintButton.classList.toggle('is-active', this.hint > 0);
    this.restartButton.disabled = this.mat.length === 0 && !this.end && this.card?.kind !== 'fewer';

    // The shop.
    const over = isOver(this.mat, this.price);
    const left = Math.max(0, this.left);
    const jarsLive = this.open && !over;
    const jars = this.visit.jars.map((jar) => {
      const look = jarLook(this.visit, jar, left);
      return { jar, look };
    });
    this.scene.show(
      {
        coins: this.level.coins,
        price: this.price,
        item: itemOf(this.visit),
        mat: this.mat,
        ids: this.ids,
        jars,
        live: { purse: this.open && !over, mat: (this.open || this.card?.kind === 'oops') && !this.busy && !this.end, jars: jarsLive },
        labels: {
          coin: (v) => say('coinLbl', { c: v }),
          group: (i) => this.groupLabel(i),
          jar: (jar, look) => this.jarLabel(jar, look),
          mat: say('matLbl', { p: this.price, c: Math.min(this.price, matValue(this.mat)) }),
        },
      },
      { slide: options.slide, full: options.full },
    );
    if (options.noLid !== undefined) this.scene.jarElement(options.noLid)?.querySelector('.jlid')?.remove();
    this.scene.setOver(over);
    if (!this.end && !this.busy) this.scene.setMood(this.mood());
    this.scene.setPointer(this.pointerTarget());
    this.scene.setTitle(this.sceneLabel());
    this.renderSlot();
  }

  private mood(): 'idle' | 'think' | 'worried' {
    if (this.card?.kind === 'oops') return 'worried';
    if (this.card?.kind === 'fewer' || this.card?.kind === 'jars') return 'think';
    return 'idle';
  }

  private groupLabel(index: number): string {
    const group = this.mat[index];
    if (!group) return '';
    if (group.jar !== undefined) return say('matJar', { n: group.jar, k: group.coins.length });
    return say('matCoin', { c: group.coins[0] });
  }

  private jarLabel(jar: Jar, look: JarLook): string {
    if (look === 'target') return say('jarTarget', { n: jar.n });
    if (look === 'later' || !jar.coins) return say('jarLater', { n: jar.n });
    return say(one('jarLbl', jar.coins.length), { n: jar.n, k: jar.coins.length });
  }

  private sceneLabel(): string {
    const words = say('sceneAlt', { p: this.price, item: itemName(itemOf(this.visit)), list: list(this.level.coins) });
    return hasJars(this.level) ? `${words} ${say('sceneJars', { p: this.price })}` : words;
  }

  /** The second hint's move, while it is showing. */
  private shownMove(): Move | null {
    if (this.hint !== 2 || this.screen !== 'play' || this.busy || this.end || this.card || isOver(this.mat, this.price)) return null;
    return nextMove(this.visit, this.table, this.mat);
  }

  private pointerTarget(): PointerTarget | null {
    const move = this.shownMove();
    if (!move) return null;
    if (move.kind === 'put') return { kind: 'coin', value: move.coin };
    if (move.kind === 'pour') return { kind: 'jar', n: move.jar };
    if (move.kind === 'back') return { kind: 'group', index: move.group };
    return null;
  }

  private renderSlot(): void {
    let key = '';
    let build: (() => HTMLElement) | null = null;
    const card = this.card;
    const left = this.left;
    const talkative = this.level.id === 1 || hasJars(this.level);
    if (this.screen === 'map') {
      key = 'map';
    } else if (this.end) {
      if (!this.busy) {
        const end = this.end;
        const hasNext = nextLevel(this.level) !== null;
        key = `win-${end.coins.join('')}-${end.stars}`;
        build = () => winCard(end.coins, end.stars, end.fewest, end.jarsFilled, hasNext);
      }
    } else if (card?.kind === 'oops') {
      const coins = matCoins(this.mat);
      key = `oops-${coins.join('')}`;
      build = () => oopsCard(this.price, coins, card.before, card.value, card.total);
    } else if (card?.kind === 'fewer') {
      const coins = matCoins(this.mat);
      key = `fewer-${coins.join('')}`;
      build = () => fewerCard(this.price, coins, card.fewest, canKeepMore(this.level));
    } else if (this.hint === 1) {
      const ask = firstAsk(this.visit, this.table);
      key = `hint1-${this.price}`;
      build = () => hintAsk(ask);
    } else if (this.hint === 2 && !this.busy) {
      const move = nextMove(this.visit, this.table, this.mat);
      key = `hint2-${JSON.stringify(move)}`;
      build = () => hintSay(move, this.backJar(move));
    } else if (card?.kind === 'jars') {
      key = 'jars';
      build = jarsCard;
    } else if (card?.kind === 'notYet') {
      key = `notyet-${left}`;
      build = () => caption(one('captionNotYet', left), { r: left });
    } else if (card?.kind === 'jarFull') {
      key = `jarfull-${card.n}`;
      build = () => caption('jarFull', { n: card.n, m: card.next }, 'check');
    } else if (this.busy) {
      // While coins move, a caption stays put; a card goes.
      if (this.slot.dataset.kind === 'caption' && !this.paying) return;
    } else if (!this.mat.length && !this.started) {
      key = `goal-${this.price}`;
      build = () => caption('caption', { p: this.price });
    } else if (talkative && this.mat.length) {
      if (left === 0) {
        key = 'full';
        build = () => caption('captionFull', { p: this.price }, 'check');
      } else {
        const k = one(hasJars(this.level) ? 'captionJar' : 'captionLeft', left);
        key = `left-${left}-${k}`;
        build = () => caption(k, { r: left });
      }
    }
    key = `${getLang()}:${key}`;
    if (key === this.slotKey) return;
    this.slotKey = key;
    const node = build ? build() : null;
    this.slot.replaceChildren(...(node ? [node] : []));
    this.slot.dataset.kind = node ? (node.className.split(' ')[1] ?? node.className) : '';
    // On a jar level the mat is empty after a win and the jars matter: the card goes low, over the mat.
    this.slot.classList.toggle('low', Boolean(this.end) && hasJars(this.level));
    if (node && this.usingKeys && node.querySelector('button')) node.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }

  private focusEndButton(): void {
    if (!this.usingKeys) return;
    (this.slot.querySelector<HTMLElement>('[data-act="next"]') ?? this.slot.querySelector<HTMLElement>('[data-act="seeMap"]'))?.focus();
  }

  /**
   * When focus was lost (its card, coin or jar went away), hand it to the
   * first purse coin. A focused button or purse coin keeps its focus, so a
   * coin can be put down again and again from the keyboard.
   */
  private refocus(): void {
    if (!this.usingKeys) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || !this.root.contains(active) || (active instanceof Element && !active.hasAttribute('tabindex') && active.tagName !== 'BUTTON');
    if (!lost) return;
    const first = this.scene.coinElement(this.level.coins[0]) as unknown as HTMLElement | null;
    first?.focus?.();
  }

  private announce(text: string): void {
    this.liveRegion.textContent = '';
    window.setTimeout(() => (this.liveRegion.textContent = text), 30);
  }
}
