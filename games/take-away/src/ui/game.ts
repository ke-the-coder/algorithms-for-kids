/**
 * The game itself: it holds the record of the game being played, asks the
 * logic module what each tap means and what Beep does, and tells the scene
 * and the HUD what to show.
 *
 * Taps are handled one at a time, in order; a tap that arrives while acorns
 * are still flying waits for them, and a third is dropped rather than piling up.
 */
import { endKey, getLang, onLangChange, say, setLang, type Lang } from '../i18n';
import { LEVELS, levelById, lightsFor } from '../logic/levels';
import {
  firstPile,
  loadProgress,
  recordWin,
  replayPile,
  saveProgress,
  starsFor,
  type Progress,
} from '../logic/progress';
import {
  awaitingChoice,
  before,
  current,
  isWrongDecision,
  newRecord,
  pendingWrong,
  turningPoint,
  undone,
  withDecision,
  type GameRecord,
} from '../logic/record';
import { isLegal, legalTakes, winner, winningTake, type Level, type Player } from '../logic/rules';
import { beepOptions, chooseOption, verdictOf, type Option, type Random } from '../logic/search';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { el } from '@shared/dom';
import { ms, motion, wait, watchMotionPreference } from '@shared/motion';
import { Sound } from './audio';
import { Hud, type Tip } from './hud';
import { fitScene } from './layouts';
import { LevelsView } from './levelsView';
import { MapView } from './mapView';
import { Scene } from './scene';

type Phase = 'choose' | 'you' | 'beep' | 'uhoh' | 'over';

export class Game {
  private readonly scene: Scene;
  private readonly hud: Hud;
  private readonly mapView: MapView;
  private readonly levelsView: LevelsView;
  private readonly sound = new Sound();
  private readonly random: Random = Math.random;

  private progress: Progress;
  private level: Level;
  private record: GameRecord;
  private phase: Phase = 'you';
  /** Acorns picked up from the front, waiting for Take. */
  private picked = 0;
  /** 0: no hint. 1: the question. 2: the move. */
  private hintStage: 0 | 1 | 2 = 0;
  /** The wrong decision Beep has already pointed out (or the child played on from). */
  private warnedFor: number | null = null;
  /** Beep's move, held while the uh-oh card waits for an answer. */
  private heldMove: Option | null = null;
  private outcome: 'won' | 'lost' | null = null;
  /** The first-game caption goes once the child has taken acorns for the first time. */
  private taughtTake = false;

  private chain: Promise<void> = Promise.resolve();
  private waiting = 0;

  constructor(private readonly host: HTMLElement) {
    this.progress = loadProgress(LEVELS);
    this.level = levelById(this.progress.level);
    this.record = newRecord(this.level, firstPile(this.progress, this.level));

    this.scene = new Scene({
      onAcorn: (index) => this.tapAcorn(index),
      onTake: () => this.take(),
    });
    this.hud = new Hud({
      onUndo: () => this.undo(),
      onRestart: () => this.restart(),
      onHint: () => this.askForHint(),
      onLevels: () => this.openLevels(),
      onLang: (lang) => this.chooseLanguage(lang),
      onSound: () => this.toggleSound(),
      onFullscreen: () => this.toggleFullscreen(),
      onShowMe: () => this.showMove(),
      onCloseHint: () => this.dismissHint(),
      onBackToTurn: () => this.backToTurn(),
      onChoose: (first) => this.choose(first),
      onTakeBack: () => this.takeBack(),
      onPlayOn: () => this.playOn(),
      onNextLevel: () => this.nextLevel(),
      onPlayAgain: () => this.playAgain(),
      onSeeMap: () => this.openMap(),
    });
    this.mapView = new MapView({ onBack: () => this.closeMap() });
    this.levelsView = new LevelsView({
      onPick: (id) => this.pickLevel(id),
      onBack: () => this.closeLevels(),
      onLang: (lang) => this.chooseLanguage(lang),
      onSound: () => this.toggleSound(),
    });

    // The HUD comes first so Tab goes top bar, then the acorns, then Take; it still draws on top (z-index).
    const stage = el('div', 'stage', {}, [this.hud.root, this.scene.root]);
    host.append(stage, this.mapView.root, this.levelsView.root);

    this.hud.setMuted(this.sound.muted);
    this.levelsView.setMuted(this.sound.muted);
    if (canFullscreen()) {
      this.hud.setFullscreen(isFullscreen());
      onFullscreenChange(() => this.hud.setFullscreen(isFullscreen()));
    }
    this.applyLanguage();
    this.resize();
    this.startGame(this.level, this.record.start, false);

    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
    onLangChange(() => this.applyLanguage());
    watchMotionPreference(() => {
      if (this.phase === 'over' && this.outcome === 'won') this.hud.setConfetti(true);
    });

    const unlock = () => this.sound.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    window.addEventListener('keydown', (event) => this.key(event));
    host.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  // --------------------------------------------------------------- state --

  private get position() {
    return current(this.record);
  }

  private get pile(): number {
    return this.position?.pile ?? this.record.start;
  }

  /** Runs one thing at a time, in the order the taps arrived. */
  private enqueue(action: () => Promise<void> | void): void {
    if (this.waiting >= 2) return;
    this.waiting += 1;
    this.chain = this.chain
      .then(action)
      .catch((error) => console.error(error))
      .finally(() => {
        this.waiting -= 1;
      });
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const fit = fitScene(width, height);
    this.host.dataset.hud = fit.hud;
    this.scene.setFit(fit);
    this.hud.setFit(fit, width, height);
    this.hud.setBeepHead(this.scene.beepHead());
    this.hud.setCardFloor(this.scene.squirrelTop(), height);
    this.mapView.refresh();
    this.levelsView.refresh();
  }

  /** How many acorns each basket holds, and who has the special one, read from the record. */
  private basketCounts(): { you: number; beep: number; special: Player | null } {
    let you = 0;
    let beep = 0;
    let special: Player | null = null;
    let left = this.record.start;
    for (const decision of this.record.decisions) {
      if (decision.kind !== 'take') continue;
      if (decision.who === 'you') you += decision.count;
      else beep += decision.count;
      left -= decision.count;
      if (left === 0) special = decision.who;
    }
    return { you, beep, special };
  }

  /** Draws everything for the game as it stands, with no animation. */
  private drawState(): void {
    const pile = this.pile;
    const yourTurn = this.phase === 'you';
    this.scene.setRow({
      total: this.record.start,
      pile,
      picked: this.picked,
      tappable: (index) => yourTurn && (index < this.picked || isLegal(this.level, pile, index + 1)),
      end: this.level.lastWins ? 'gold' : 'chestnut',
    });
    const baskets = this.basketCounts();
    this.scene.setBaskets(baskets.you, baskets.beep, baskets.special);
    this.sync();
  }

  /** Brings the buttons, counter, caption and turn in line with the state. */
  private sync(): void {
    const phase = this.phase;
    const yourTurn = phase === 'you';
    this.scene.setCounter(phase === 'choose' || phase === 'over' || phase === 'uhoh' ? 'none' : yourTurn && this.picked > 0 ? 'leave' : 'count');
    this.scene.setTake(phase === 'choose' || phase === 'over' ? 'hidden' : yourTurn && this.picked > 0 ? 'ready' : 'off', this.picked, this.hintStage === 2 && this.hintMoveReady());
    this.hud.setTurn(phase === 'you' ? 'you' : phase === 'beep' || phase === 'uhoh' ? 'beep' : null, lightsFor(this.level));
    this.hud.setCaption(yourTurn && this.level.id === 1 && !this.taughtTake);
    this.hud.setTools({
      undo: phase === 'uhoh' || ((yourTurn || phase === 'over') && (this.picked > 0 || undone(this.record) !== null)),
      restart: phase !== 'beep',
      hint: yourTurn,
      levels: phase !== 'beep',
    });
    this.scene.setInteractive(yourTurn);
  }

  // -------------------------------------------------------------- games --

  private startGame(level: Level, pile: number, withSound = true): void {
    this.level = level;
    this.record = newRecord(level, pile);
    this.picked = 0;
    this.warnedFor = null;
    this.heldMove = null;
    this.outcome = null;
    if (this.progress.level !== level.id) {
      this.progress = { ...this.progress, level: level.id };
      saveProgress(this.progress);
    }
    if (withSound) this.sound.play('restart');
    this.clearOverlays();
    this.scene.setLookAhead(lightsFor(level), level.lookAhead);
    this.scene.setSquirrel('idle');
    this.scene.setBeep('idle');
    this.enterTurn();
  }

  /** After a new game or going back: whoever is to move, or the who-goes-first card. */
  private enterTurn(): void {
    if (awaitingChoice(this.record)) {
      this.phase = 'choose';
      this.drawState();
      this.hud.setWhoFirst({ pile: this.record.start, take: this.level.take, lastWins: this.level.lastWins, lights: lightsFor(this.level) });
      return;
    }
    this.hud.setWhoFirst(null);
    const position = this.position!;
    if (position.toMove === 'beep') {
      this.phase = 'beep';
      this.drawState();
      void this.beepTurn();
      return;
    }
    this.phase = 'you';
    this.drawState();
  }

  private clearOverlays(): void {
    this.closeHint();
    this.hud.closeBubble();
    this.hud.setUhoh(null);
    this.hud.setEnd(null);
    this.hud.setConfetti(false);
    this.scene.setCelebrating(false);
    this.scene.setThinking(false);
  }

  private choose(first: Player): void {
    this.enqueue(async () => {
      if (this.phase !== 'choose') return;
      this.sound.play('blip');
      this.record = withDecision(this.record, { kind: 'choice', first });
      this.hud.setWhoFirst(null);
      this.hud.announce(say(first === 'you' ? 'youFirst' : 'beepGoesFirst'));
      if (first === 'beep') {
        this.phase = 'beep';
        this.drawState();
        await this.beepTurn();
      } else {
        this.phase = 'you';
        this.drawState();
        this.scene.focusAcorn(0);
      }
    });
  }

  // ------------------------------------------------------------- picking --

  private tapAcorn(index: number): void {
    if (this.phase !== 'you') return;
    this.setPicked(index < this.picked ? index : index + 1, index);
  }

  /** Picks the front `count` acorns (0 puts them all back). `tapped` is the acorn that was touched, for its hop or shake. */
  private setPicked(count: number, tapped = count - 1): void {
    if (this.phase !== 'you') return;
    const pile = this.pile;
    if (count === this.picked) return;
    if (count > this.picked && !isLegal(this.level, pile, count)) {
      this.sound.play('nope');
      this.scene.shake(Math.max(0, tapped));
      return;
    }
    const growing = count > this.picked;
    this.picked = count;
    if (growing) this.sound.pick(count);
    else this.sound.play('unpick');
    this.drawState();
    if (growing) this.scene.hop(count - 1);
    this.refreshHint();
    this.hud.announce(count > 0 ? say('pickedSay', { k: count, n: pile - count }) : say('acornsN', { n: pile }));
  }

  private take(): void {
    this.enqueue(async () => {
      if (this.phase !== 'you' || this.picked === 0) return;
      const count = this.picked;
      if (!isLegal(this.level, this.pile, count)) return;
      const focusTake = document.activeElement?.getAttribute('data-act') === 'take';
      this.taughtTake = true;
      this.closeHint();
      this.record = withDecision(this.record, { kind: 'take', who: 'you', count });
      this.phase = 'beep';
      this.sync();
      await this.scene.takeAway(count, 'you', () => this.sound.play('plop'));
      this.picked = 0;
      this.drawState();
      this.hud.announce(say('youTook', { k: count, n: this.pile }));
      if (this.pile === 0) {
        await this.finish();
        return;
      }
      await this.beepTurn();
      if (focusTake && (this.phase as Phase) === 'you') this.scene.focusTake();
    });
  }

  // --------------------------------------------------------- Beep's turn --

  /**
   * Beep thinks out loud: one row per move it could make, each scored as far as
   * it can see. Then it rings its choice, says its line, and takes.
   */
  private async beepTurn(): Promise<void> {
    const pile = this.pile;
    this.phase = 'beep';
    this.sync();
    this.scene.setBeep('think');
    this.scene.setThinking(true);
    this.hud.setBeepHead(this.scene.beepHead());
    this.hud.openBubble();
    this.sound.play('think');
    await wait(motion.calm ? 250 : 450);

    const options = beepOptions(this.level, pile);
    for (const option of options) {
      this.hud.addBubbleRow(option);
      if (!motion.calm) {
        this.sound.play('weigh');
        await wait(380);
      }
    }
    if (motion.calm) this.sound.play('weigh');
    const chosen = chooseOption(options, this.random);
    const verdict = verdictOf(this.level, options);
    await wait(motion.calm ? 250 : 320);
    this.scene.setThinking(false);
    this.hud.finishBubble(chosen, verdict);
    this.scene.setBeep(verdict === 'canWin' ? 'happy' : verdict === 'allBad' ? 'worried' : 'think');
    this.sound.play(verdict === 'canWin' ? 'chirp' : verdict === 'allBad' ? 'boop' : 'shrug');
    this.hud.announce(say(verdict));

    // The wrong move: shown the first time Beep can see what it did. A wrong who-goes-first
    // choice gets no card: Beep simply plays on (the lose card can still go back to it).
    const pending = pendingWrong(this.record);
    const wrongTake = pending !== null && this.record.decisions[pending].kind === 'take';
    if (verdict === 'canWin' && wrongTake && pending !== this.warnedFor) {
      await wait(ms(700));
      this.phase = 'uhoh';
      this.heldMove = chosen;
      this.scene.setSquirrel('oops');
      this.sync();
      this.sound.play('uhoh');
      this.hud.setUhoh({ pile });
      this.hud.announce(`${say('uhoh')} ${say('uhohWhy', { n: pile })}`);
      return;
    }

    await wait(verdict === 'allBad' ? 1300 : 950);
    await this.beepTakes(chosen);
  }

  private async beepTakes(option: Option): Promise<void> {
    this.record = withDecision(this.record, { kind: 'take', who: 'beep', count: option.take });
    await this.scene.takeAway(option.take, 'beep', () => this.sound.play('plop'));
    this.hud.closeBubble();
    this.scene.setBeep('idle');
    this.scene.setSquirrel('idle');
    this.hud.announce(say('beepTook', { k: option.take, n: this.pile }));
    if (this.pile === 0) {
      this.drawState();
      await this.finish();
      return;
    }
    this.phase = 'you';
    this.drawState();
  }

  // ----------------------------------------------------------- wrong move --

  /** Back to just before the wrong decision. */
  private takeBack(): void {
    this.enqueue(async () => {
      if (this.phase !== 'uhoh') return;
      const index = pendingWrong(this.record);
      if (index === null) return;
      await this.goBackTo(index);
    });
  }

  private playOn(): void {
    this.enqueue(async () => {
      if (this.phase !== 'uhoh' || !this.heldMove) return;
      this.warnedFor = pendingWrong(this.record);
      const move = this.heldMove;
      this.heldMove = null;
      this.hud.setUhoh(null);
      this.scene.setSquirrel('idle');
      this.phase = 'beep';
      this.sync();
      await this.beepTakes(move);
    });
  }

  /** Puts the game exactly as it was just before decision `index`. */
  private async goBackTo(index: number): Promise<void> {
    this.sound.play('rewind');
    this.record = before(this.record, index);
    this.picked = 0;
    this.heldMove = null;
    this.warnedFor = null;
    this.outcome = null;
    this.clearOverlays();
    this.scene.setSquirrel('idle');
    this.scene.setBeep('idle');
    await wait(ms(120));
    this.enterTurn();
    if (this.phase === 'you') this.scene.focusAcorn(0);
  }

  /** From the lose card or a hopeless hint: back to the child's last wrong decision. */
  private backToTurn(): void {
    this.enqueue(async () => {
      const index = turningPoint(this.record);
      if (index === null) return;
      await this.goBackTo(index);
    });
  }

  // ---------------------------------------------------------- the end --

  private async finish(): Promise<void> {
    const position = this.position!;
    const won = winner(this.level, position) === 'you';
    this.phase = 'over';
    this.outcome = won ? 'won' : 'lost';
    this.hud.closeBubble();
    this.sync();
    const gold = this.level.lastWins;
    if (won) {
      const before = starsFor(this.progress, this.level);
      const result = recordWin(this.progress, this.level, this.record.start, LEVELS.length);
      this.progress = result.progress;
      saveProgress(this.progress);
      const stars = starsFor(this.progress, this.level);
      this.scene.setSquirrel('cheer', gold ? 'gold' : 'none');
      this.scene.setBeep('clap');
      this.scene.setCelebrating(true);
      this.sound.play('win');
      this.hud.setConfetti(true);
      await wait(ms(1100));
      const next = LEVELS.find((level) => level.id === this.level.id + 1);
      this.hud.setEnd({
        won: true,
        lastWins: gold,
        lookAhead: this.level.lookAhead,
        stars,
        newStars: stars - before,
        opened: result.unlockedNext && next ? next.id : null,
        hasNext: next !== undefined,
        canGoBack: false,
      });
      this.sound.stars(stars);
      this.hud.announce(`${say(`youWin.${endKey(gold)}`)} ${say('stars', { n: stars })}`);
    } else {
      this.scene.setSquirrel('oops');
      this.scene.setBeep(gold ? 'win' : 'happy', 'gold');
      this.sound.play('goodGame');
      await wait(ms(900));
      this.hud.setEnd({
        won: false,
        lastWins: gold,
        lookAhead: this.level.lookAhead,
        stars: starsFor(this.progress, this.level),
        newStars: 0,
        opened: null,
        hasNext: false,
        canGoBack: turningPoint(this.record) !== null,
      });
      this.hud.announce(`${say(`beepWins.${endKey(gold)}`)}. ${say('goodGame')}`);
    }
  }

  private nextLevel(): void {
    this.enqueue(() => {
      const next = LEVELS.find((level) => level.id === this.level.id + 1);
      if (!next) return;
      this.startGame(next, firstPile(this.progress, next));
    });
  }

  private playAgain(): void {
    this.enqueue(() => {
      const pile = replayPile(this.progress, this.level, this.record.start, this.outcome === 'won' ? 'won' : 'lost');
      this.startGame(this.level, pile);
    });
  }

  // ------------------------------------------------------- top-bar tools --

  private undo(): void {
    if (this.phase === 'uhoh') {
      this.takeBack();
      return;
    }
    this.enqueue(async () => {
      if (this.phase !== 'you' && this.phase !== 'over') return;
      if (this.phase === 'you' && this.picked > 0) {
        this.setPicked(0);
        return;
      }
      const previous = undone(this.record);
      if (!previous) return;
      this.sound.play('rewind');
      this.record = previous;
      this.picked = 0;
      this.warnedFor = null;
      this.outcome = null;
      this.clearOverlays();
      this.scene.setSquirrel('idle');
      this.scene.setBeep('idle');
      this.enterTurn();
    });
  }

  private restart(): void {
    this.enqueue(() => {
      if (this.phase === 'beep') return;
      this.startGame(this.level, this.record.start);
    });
  }

  // --------------------------------------------------------------- hints --

  private askForHint(): void {
    this.enqueue(() => {
      if (this.phase !== 'you') return;
      if (this.hintStage === 0) {
        this.hintStage = 1;
        this.sound.play('hint');
        this.refreshHint();
        this.hud.focusShowMe();
      } else if (this.hintStage === 1) {
        this.hintStage = 2;
        this.sound.play('reveal');
        this.refreshHint();
        this.hud.focusTipBack();
      } else {
        this.closeHint();
      }
    });
  }

  private showMove(): void {
    this.enqueue(() => {
      if (this.phase !== 'you' || this.hintStage === 0) return;
      this.hintStage = 2;
      this.sound.play('reveal');
      this.refreshHint();
      if (!this.hud.focusTipBack()) this.hud.focusHint();
    });
  }

  private dismissHint(): void {
    this.enqueue(() => {
      this.closeHint();
      this.hud.focusHint();
    });
  }

  private closeHint(): void {
    if (this.hintStage === 0) return;
    this.hintStage = 0;
    this.refreshHint();
  }

  /** The hint's move is picked: the highlight moves to Take. */
  private hintMoveReady(): boolean {
    const move = winningTake(this.level, this.pile);
    return move !== null && this.picked === move;
  }

  /** Redraws whichever hint is showing for the game as it is now. Hints come from the solver. */
  private refreshHint(): void {
    const stage = this.phase === 'you' ? this.hintStage : 0;
    const pile = this.pile;
    this.hud.setQuestion(stage === 1 ? legalTakes(this.level, pile) : null);
    let tip: Tip | null = null;
    let ring: number | null = null;
    if (stage === 2) {
      const move = winningTake(this.level, pile);
      if (move === null) {
        tip = { kind: 'none', canGoBack: turningPoint(this.record) !== null };
      } else if (this.picked === move) {
        tip = { kind: 'take', left: pile - move };
      } else {
        tip = { kind: 'move', take: move, left: pile - move };
        ring = move;
      }
    }
    this.hud.setTip(tip);
    this.scene.setHint(ring);
    this.scene.setSquirrel(stage === 1 ? 'think' : 'idle');
    this.sync();
  }

  // ------------------------------------------------------- the two views --

  private openMap(): void {
    if (this.phase !== 'over') return;
    this.sound.play('open');
    this.hud.root.parentElement!.inert = true;
    this.mapView.open(this.record, this.outcome === 'won');
  }

  private closeMap(): void {
    if (!this.mapView.isOpen) return;
    this.sound.play('close');
    this.mapView.close();
    this.hud.root.parentElement!.inert = false;
    this.hud.focusSeeMap();
  }

  private openLevels(): void {
    this.enqueue(() => {
      if (this.phase === 'beep') return;
      this.sound.play('open');
      this.hud.root.parentElement!.inert = true;
      this.levelsView.open(this.progress, this.level.id);
    });
  }

  private closeLevels(): void {
    if (!this.levelsView.isOpen) return;
    this.sound.play('close');
    this.levelsView.close();
    this.hud.root.parentElement!.inert = false;
    this.hud.focusLevels();
  }

  private pickLevel(id: number): void {
    const level = levelById(id);
    this.levelsView.close();
    this.hud.root.parentElement!.inert = false;
    this.enqueue(() => {
      this.startGame(level, firstPile(this.progress, level));
      if (this.phase === 'you') this.scene.focusAcorn(0);
    });
  }

  // ------------------------------------------------------------ keyboard --

  private key(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.mapView.isOpen) this.closeMap();
      else if (this.levelsView.isOpen) this.closeLevels();
      else if (this.hintStage > 0) {
        this.closeHint();
        this.hud.focusHint();
      } else if (this.phase === 'uhoh') this.playOn();
      else if (this.phase === 'over') this.hud.toggleEnd();
      return;
    }
    if (this.mapView.isOpen || this.levelsView.isOpen || event.altKey || event.ctrlKey || event.metaKey) return;
    // The number keys pick that many acorns, when the rules allow it.
    if (/^[0-9]$/.test(event.key) && this.phase === 'you') {
      const count = Number(event.key);
      if (count === 0 || count === this.picked) {
        if (count === 0) this.setPicked(0);
        return;
      }
      this.setPicked(count, count - 1);
      if (this.picked === count) this.scene.focusTake();
      event.preventDefault();
    }
  }

  // ---------------------------------------------------------- preferences --

  private chooseLanguage(lang: Lang): void {
    this.sound.play('blip');
    setLang(lang);
  }

  private applyLanguage(): void {
    document.documentElement.lang = getLang() === 'zh' ? 'zh-Hans' : 'en';
    document.title = `${say('title')} · ${getLang() === 'zh' ? 'Golden Acorn' : '金橡子'}`;
    this.hud.refreshLanguage();
    this.scene.setLookAhead(lightsFor(this.level), this.level.lookAhead);
    this.scene.refreshLabels();
    this.mapView.refresh();
    this.levelsView.refresh();
  }

  private toggleSound(): void {
    this.sound.setMuted(!this.sound.muted);
    this.hud.setMuted(this.sound.muted);
    this.levelsView.setMuted(this.sound.muted);
    this.sound.play('blip');
  }

  /** The button follows the browser, not the tap: it changes when the screen really does. */
  private toggleFullscreen(): void {
    this.sound.play('blip');
    void toggleFullscreen();
  }

  /** For checking by hand in the browser console: the record of the game being played. */
  debugState(): { record: GameRecord; phase: Phase; wrong: boolean[] } {
    return {
      record: this.record,
      phase: this.phase,
      wrong: this.record.decisions.map((_, index) => isWrongDecision(this.record, index)),
    };
  }
}
