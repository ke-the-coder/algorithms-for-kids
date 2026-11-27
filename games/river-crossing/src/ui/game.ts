/**
 * The game itself: it holds the path the player has taken, asks the logic
 * module what each tap means, and tells the scene and the HUD what to show.
 *
 * Taps are handled one at a time, in order. A tap that arrives while a piece
 * is still hopping waits for it (so "sheep, Go!" in quick succession works),
 * and a third is dropped rather than piling up.
 */
import { getLang, itemName, onLangChange, say, setLang, type Lang } from '../i18n';
import { getHint, type Hint } from '../logic/hints';
import {
  applyMove,
  checkMove,
  findTrouble,
  initialState,
  isWon,
  makeMove,
  stateKey,
  type ItemId,
  type Level,
  type State,
  type Trouble,
} from '../logic/puzzle';
import { crossingsNeeded } from '../logic/solver';
import { Sound } from './audio';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { el } from '@shared/dom';
import { Hud, type Tip } from './hud';
import { fitScene } from './layouts';
import { MapView } from './mapView';
import { ms, motion, wait, watchMotionPreference } from '@shared/motion';
import { Scene, type SceneView } from './scene';
import type { Skin } from './skin';

type Phase = 'play' | 'uhoh' | 'won';

export class Game {
  private readonly scene: Scene;
  private readonly hud: Hud;
  private readonly mapView: MapView;
  private readonly sound = new Sound();
  private readonly pilot: ItemId;
  private readonly best: number;

  /** Every safe state the player has passed through; the last one is where they are now. */
  private history: State[];
  /** The passenger sitting in the boat, waiting for Go. */
  private aboard: ItemId | null = null;
  private phase: Phase = 'play';
  /** 0: no hint showing. 1: the question. 2: the next move is highlighted. */
  private hintStage: 0 | 1 | 2 = 0;

  private chain: Promise<void> = Promise.resolve();
  private waiting = 0;

  constructor(
    private readonly host: HTMLElement,
    private readonly level: Level,
    skin: Skin,
  ) {
    this.pilot = level.pilots[0];
    this.best = crossingsNeeded(level) ?? 0;
    this.history = [initialState(level)];

    this.scene = new Scene(
      level,
      skin,
      {
        onPassenger: (item) => this.tapPassenger(item),
        onGo: () => this.go(),
        onDrop: (item, target) => this.dropPassenger(item, target),
      },
      this.view(),
    );
    this.hud = new Hud(level, skin, {
      onUndo: () => this.undo(),
      onRestart: () => this.restart(),
      onHint: () => this.askForHint(),
      onShowMe: () => this.showNextMove(),
      onCloseHint: () => this.dismissHint(),
      onLang: (lang) => this.chooseLanguage(lang),
      onSound: () => this.toggleSound(),
      onFullscreen: () => this.toggleFullscreen(),
      onGoBackStep: () => this.goBackStep(),
      onPlayAgain: () => this.restart(),
      onSeeMap: () => this.openMap(),
    });
    this.mapView = new MapView(level, skin, { onBack: () => this.closeMap() });

    const stage = el('div', 'stage', {}, [this.scene.root, this.hud.root]);
    host.append(stage, this.mapView.root);

    this.hud.setMuted(this.sound.muted);
    if (canFullscreen()) {
      this.hud.setFullscreen(isFullscreen());
      onFullscreenChange(() => this.hud.setFullscreen(isFullscreen()));
    }
    this.resize();
    this.sync();
    this.applyLanguage();

    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
    onLangChange(() => this.applyLanguage());
    watchMotionPreference(() => {
      this.scene.refreshMotion();
      if (this.phase === 'won') this.hud.setConfetti(true);
    });

    const unlock = () => this.sound.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.hintStage > 0 && !this.mapView.isOpen) {
        this.closeHint();
        this.hud.focusHint();
      }
    });
    host.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  // --------------------------------------------------------------- state --

  private get current(): State {
    return this.history[this.history.length - 1];
  }

  private get crossings(): number {
    return this.history.length - 1;
  }

  private view(state: State = this.current, aboard: ItemId | null = this.aboard): SceneView {
    const where: Record<ItemId, 'left' | 'right'> = {};
    for (const item of this.level.items) if (item !== this.pilot) where[item] = state.where[item];
    return { boat: state.boat, where, aboard };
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

  /** Brings the buttons, counter, caption and silhouettes in line with the state. */
  private sync(): void {
    const playing = this.phase === 'play';
    this.hud.setCrossings(this.crossings);
    this.hud.setCaption(playing && this.crossings === 0);
    this.scene.setGhosts(this.phase !== 'won' && this.crossings === 0);
    this.hud.setTools({
      undo: this.phase === 'uhoh' || (playing && (this.crossings > 0 || this.aboard !== null)),
      restart: true,
      hint: playing,
    });
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const fit = fitScene(width, height);
    this.host.dataset.hud = fit.hud;
    this.scene.setFit(fit);
    this.hud.setFit(fit, width, height);
    this.scene.setTopBar(this.hud.topBarBottom(), fit.offsetY);
    if (this.phase === 'uhoh') this.hud.pointUhohAt(this.scene.troubleRect());
    this.mapView.refresh();
  }

  // ------------------------------------------------------------- playing --

  private tapPassenger(item: ItemId): void {
    this.enqueue(async () => {
      if (this.phase !== 'play') return;
      if (this.aboard === item) {
        await this.takeOut(item);
      } else if (this.current.where[item] !== this.current.boat) {
        // On the far bank: the boat isn't there to pick them up.
        this.sound.play('nope');
        this.scene.shake(item);
      } else {
        await this.putIn(item);
      }
    });
  }

  private dropPassenger(item: ItemId, target: 'boat' | 'bank'): void {
    this.enqueue(async () => {
      const here = this.phase === 'play' && this.current.where[item] === this.current.boat;
      if (here && target === 'boat' && this.aboard !== item) {
        await this.putIn(item);
      } else if (here && target === 'bank' && this.aboard === item) {
        await this.takeOut(item);
      } else {
        if (this.phase === 'play' && !here) {
          this.sound.play('nope');
          this.scene.shake(item);
        }
        await this.scene.settle(item);
      }
    });
  }

  private async putIn(item: ItemId): Promise<void> {
    const leaving = this.aboard;
    this.aboard = item;
    this.sound.play('hopIn');
    // If someone else was sitting there, they swap: friendlier than saying "the boat is full".
    const moving = leaving ? this.scene.swap(leaving, item) : this.scene.board(item);
    this.refreshHint();
    this.sync();
    await moving;
  }

  private async takeOut(item: ItemId): Promise<void> {
    this.aboard = null;
    this.sound.play('hopOut');
    const moving = this.scene.unboard(item);
    this.refreshHint();
    this.sync();
    await moving;
  }

  private go(): void {
    this.enqueue(async () => {
      if (this.phase !== 'play') return;
      const riders = this.aboard ? [this.pilot, this.aboard] : [this.pilot];
      const move = makeMove(this.level, riders);
      if (checkMove(this.level, this.current, move) !== null) {
        this.scene.nudgeGo();
        return;
      }
      const next = applyMove(this.level, this.current, move);
      const trouble = findTrouble(this.level, next)[0] ?? null;
      const focusOnGo = document.activeElement?.getAttribute('data-act') === 'go';

      this.closeHint();
      // The tune rises when setting off across and falls when rowing back.
      this.sound.play(this.current.boat === this.level.goalBank ? 'departBack' : 'depart');

      if (trouble) {
        await this.wrongMove(trouble);
        return;
      }

      await this.scene.cross();
      this.history.push(next);
      this.hud.setCrossings(this.crossings);
      this.hud.announce(say('crossingsLabel', { n: this.crossings }));
      this.sync();

      // Passengers hop out on arrival, so bringing one back is always a choice.
      const passenger = this.aboard;
      if (passenger) {
        this.aboard = null;
        this.sound.play('hopOut');
        await this.scene.unboard(passenger);
      } else {
        this.sound.play('arrive');
      }

      if (isWon(this.level, this.current)) {
        await this.celebrate();
        return;
      }
      this.scene.setGoVisible(true);
      this.sync();
      if (focusOnGo) this.scene.focusGo();
    });
  }

  /**
   * The boat goes, and the bank left behind shows why that was a mistake.
   * Nothing is eaten and nothing is lost: one tap puts it all back.
   */
  private async wrongMove(trouble: Trouble): Promise<void> {
    this.phase = 'uhoh';
    const crossing = this.scene.cross();
    // The pair notice each other while the boat is still pulling away.
    await wait(ms(motion.calm ? 0 : 800));
    this.scene.setTrouble(trouble);
    this.sound.play('uhoh');
    await crossing;
    await wait(ms(350));
    this.scene.setInteractive(false);
    this.hud.setTrouble(trouble, this.scene.troubleRect());
    this.hud.announce(
      say('why', { threat: itemName(trouble.threat), victim: itemName(trouble.victim) }),
    );
    this.sync();
  }

  /** Puts everything back exactly as it was just before the boat left. */
  private goBackStep(): void {
    this.enqueue(async () => {
      if (this.phase !== 'uhoh') return;
      this.sound.play('rewind');
      this.hud.setTrouble(null);
      this.scene.setTrouble(null);
      await this.scene.glideTo(this.view());
      this.phase = 'play';
      this.scene.setInteractive(true);
      this.scene.setGoVisible(true);
      this.sync();
      this.scene.focusGo();
    });
  }

  private undo(): void {
    if (this.phase === 'uhoh') {
      this.goBackStep();
      return;
    }
    this.enqueue(async () => {
      if (this.phase !== 'play') return;
      if (this.crossings === 0 && this.aboard === null) return;
      this.closeHint();
      this.sound.play('rewind');
      if (this.history.length > 1) this.history.pop();
      this.aboard = null;
      this.sync();
      await this.scene.glideTo(this.view());
    });
  }

  private restart(): void {
    this.enqueue(async () => {
      const wasModal = this.phase !== 'play';
      this.closeHint();
      this.sound.play('restart');
      this.hud.setWin(null);
      this.hud.setConfetti(false);
      this.hud.setTrouble(null);
      this.scene.setCelebrating(false);
      this.scene.setTrouble(null);
      this.history = [initialState(this.level)];
      this.aboard = null;
      this.phase = 'play';
      this.sync();
      await this.scene.glideTo(this.view());
      this.scene.setInteractive(true);
      this.scene.setGoVisible(true);
      if (wasModal) this.scene.focusGo();
    });
  }

  private async celebrate(): Promise<void> {
    this.phase = 'won';
    this.scene.setGoVisible(false);
    this.scene.setCelebrating(true);
    this.sound.play('win');
    this.hud.setConfetti(true);
    this.sync();
    await wait(ms(1100));
    this.scene.setInteractive(false);
    const stars = this.crossings <= this.best ? 3 : this.crossings <= this.best + 4 ? 2 : 1;
    this.hud.setWin({ crossings: this.crossings, best: this.best, stars });
    this.sound.stars(stars);
    this.hud.announce(`${say('youDidIt')} ${say('crossingsLabel', { n: this.crossings })}`);
  }

  // --------------------------------------------------------------- hints --

  private currentHint(): Hint | null {
    return getHint(this.level, this.current, this.aboard ? [this.aboard] : []);
  }

  /** The Hint button: first a question, then the move itself, then away again. */
  private askForHint(): void {
    this.enqueue(() => {
      if (this.phase !== 'play') return;
      if (this.hintStage === 0) {
        this.hintStage = 1;
        this.sound.play('hint');
        this.refreshHint();
        this.hud.focusShowMe();
      } else if (this.hintStage === 1) {
        this.hintStage = 2;
        this.sound.play('reveal');
        this.refreshHint();
      } else {
        this.closeHint();
      }
    });
  }

  private showNextMove(): void {
    this.enqueue(() => {
      if (this.phase !== 'play' || this.hintStage === 0) return;
      this.hintStage = 2;
      this.sound.play('reveal');
      this.refreshHint();
      this.hud.focusHint();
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

  /** Redraws whichever hint is showing for the state as it is now. */
  private refreshHint(): void {
    const hint = this.hintStage > 0 && this.phase === 'play' ? this.currentHint() : null;
    this.hud.setQuestion(hint && this.hintStage === 1 ? hint.question : null);
    this.hud.setTip(hint && this.hintStage === 2 ? this.tipFor(hint) : null);
    this.scene.setHint(hint && this.hintStage === 2 ? hint.step : null);
  }

  private tipFor(hint: Hint): Tip {
    const back = hint.direction === 'back';
    switch (hint.step.kind) {
      case 'board':
        return { key: back ? 'try.back' : 'try.across', vars: { item: itemName(hint.step.item) } };
      case 'unboard':
        return { key: 'try.unboard', vars: { item: itemName(hint.step.item) } };
      default:
        if (hint.passengers.length === 0) return { key: back ? 'try.emptyBack' : 'try.emptyAcross' };
        return { key: 'try.go' };
    }
  }

  // ------------------------------------------------------------- the map --

  private openMap(): void {
    if (this.phase !== 'won') return;
    this.sound.play('open');
    this.scene.root.parentElement!.inert = true;
    this.mapView.open(this.history.map((state) => stateKey(this.level, state)));
  }

  private closeMap(): void {
    if (!this.mapView.isOpen) return;
    this.sound.play('close');
    this.mapView.close();
    this.scene.root.parentElement!.inert = false;
    this.hud.focusSeeMap();
  }

  // ---------------------------------------------------------- preferences --

  private chooseLanguage(lang: Lang): void {
    this.sound.play('blip');
    setLang(lang);
  }

  private applyLanguage(): void {
    document.documentElement.lang = getLang() === 'zh' ? 'zh-Hans' : 'en';
    document.title = say('title');
    this.hud.refreshLanguage();
    this.scene.refreshLabels();
    this.refreshHint();
    if (this.phase === 'uhoh') this.hud.pointUhohAt(this.scene.troubleRect());
    this.mapView.refresh();
  }

  private toggleSound(): void {
    this.sound.setMuted(!this.sound.muted);
    this.hud.setMuted(this.sound.muted);
    this.sound.play('blip');
  }

  /** The button follows the browser, not the tap: it changes when the screen really does. */
  private toggleFullscreen(): void {
    this.sound.play('blip');
    void toggleFullscreen();
  }
}
