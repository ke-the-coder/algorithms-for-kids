/**
 * The game: what the child has done, what each tap means, and keeping the
 * building site, the top bar, the dock and the message slot in step with it.
 *
 * The rules, the solver, the hints, plans and the map are in logic/; the
 * drawing and movement are in scene.ts; the cards are in cards.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang, type Vars } from '@shared/i18n';
import { motion, wait, watchMotionPreference } from '@shared/motion';
import { blockArt } from '../art/blocks';
import { icons } from '../art/icons';
import type { Mood } from '../art/beaver';
import { blockName, capital, colourName, movesSaid, ontoName, say, setText, supportName, type StringKey } from '../i18n';
import { firstHint, secondHint, type SecondHint } from '../logic/hints';
import { levelById, nextLevel, type Level } from '../logic/levels';
import { addStep, canPlanMore, imagined, removeStep, runPlan, type Plan, type Run } from '../logic/plan';
import { loadProgress, recordWin, saveProgress, type Progress } from '../logic/progress';
import {
  isMatch,
  moveToStep,
  soClose,
  spotOf,
  supportsOf,
  ticks,
  topOf,
  tryLift,
  tryMove,

  type Block,
  type Move,
  type SoClose,
  type Spots,
} from '../logic/rules';
import { Sound } from './audio';
import { caption, hintAsk, hintSay, missCard, planCard, soCloseCard, stuckCard, winCard } from './cards';
import { MapView } from './mapView';
import { PlanStrip } from './planStrip';
import { Scene, type Mode, type Point, type SceneCue } from './scene';
import { svgPicture } from './svg';

interface Played {
  readonly move: Move;
  readonly before: Spots;
  readonly after: Spots;
}

interface Won {
  readonly moves: number;
  readonly stars: number;
  readonly firstTime: boolean;
  /** The spots passed through, from the start: the map's path. */
  readonly along: readonly Spots[];
}

/** On a plan level: lining up moves in the head, the crane running them, or a run that missed. */
type Phase = 'imagine' | 'run' | 'miss';

interface Guide {
  readonly key: string;
  readonly build: () => HTMLElement;
  readonly hintBlock: Block | null;
  readonly hintSpot: number | null;
  readonly pointer: Point | null;
}

const portraitQuery = matchMedia('(max-aspect-ratio: 4/5)');
const shortQuery = matchMedia('(max-height: 560px) and (min-aspect-ratio: 3/2)');
const stackedDockQuery = matchMedia('(max-width: 900px)');

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly mapView = new MapView();
  private readonly strip = new PlanStrip();
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  /** Where the blocks really are. */
  private spots: Spots = this.level.start;
  private history: Played[] = [];
  /** The block lifted (by the crane, or in the head on a plan level). It still stands on its spot in the data. */
  private held: Block | null = null;
  /** The crane couldn't lift a covered block. */
  private stuck: { readonly block: Block; readonly onTop: Block } | null = null;
  /** "So close?" is showing, until the next tap. */
  private close: SoClose | null = null;
  private hint: 0 | 1 | 2 = 0;
  private won: Won | null = null;
  private screen: 'play' | 'map' = 'play';
  private busy = false;
  private usingKeys = false;
  private slotKey = '';
  private mode: Mode = 'wide';
  // Plan levels.
  private phase: Phase = 'imagine';
  private plan: Plan = [];
  private runs = 0;
  private lastRun: Run | null = null;
  private playing: number | null = null;
  private planCardDone = false;

  // The top bar.
  private readonly heading = el('h1');
  private readonly counter = el('div', 'counter', { role: 'status' });
  private readonly counterLabel = el('span', 'lbl');
  private readonly count = el('b');
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly dockGame = el('div', 'dock-game');
  private readonly leftGroup = el('div', 'grp');
  private readonly rightGroup = el('div', 'grp right');
  private readonly undoButton = button('toy sq', 'undo');
  private readonly restartButton = button('toy sq', 'restart');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly backButton = button('toy pill primary', 'mapBack');
  // The message slot, and the words read out by screen readers.
  private readonly stage = el('section', 'stagewrap');
  private readonly slot = el('div', 'slot');
  private readonly liveRegion = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(host: HTMLElement) {
    this.scene = new Scene({
      onBlock: (block) => void this.tapBlock(block),
      onSpot: (spot) => void this.tapSpot(spot),
      cue: (cue) => this.cue(cue),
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
    this.enterLevel(this.level);
    this.applyLang();
    this.layout();
  }

  // ------------------------------------------------------------------ building the page

  private build(host: HTMLElement): void {
    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    const logo = el('span', 'logo', { 'aria-hidden': 'true' });
    logo.append(
      svgPicture(
        '',
        '0 0 48 48',
        '<path d="M10 44V9" stroke="#D99A12" stroke-width="4.5" stroke-linecap="round"/><path d="M4 9h38" stroke="#FFC531" stroke-width="5.5" stroke-linecap="round"/><path d="M10 9 15 3" stroke="#D99A12" stroke-width="3" stroke-linecap="round"/>' +
          `<path d="M33 11v6" stroke="#3E4160" stroke-width="2"/><rect x="28" y="16" width="10" height="4" rx="2" fill="#5D6280"/><g transform="translate(33,38)">${blockArt('R', 17)}</g><path d="M4 44.5h40" stroke="#E2C486" stroke-width="3" stroke-linecap="round"/>`,
      ),
    );
    brand.append(logo, this.heading);
    const counterIcon = el('span', 'pic', { 'aria-hidden': 'true' });
    counterIcon.append(fragment(icons.hook));
    this.counter.append(counterIcon, this.counterLabel, this.count);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    this.stage.append(sceneBox, this.mapView.element, this.slot);

    const dock = el('footer', 'dock');
    this.undoButton.append(fragment(icons.undo), el('span', 'lbl'));
    this.restartButton.append(fragment(icons.restart), el('span', 'lbl'));
    this.leftGroup.append(this.undoButton, this.restartButton);
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    this.rightGroup.append(this.hintButton);
    this.dockGame.append(this.leftGroup, this.strip.element, this.rightGroup);
    const mapDock = el('div', 'dock-map');
    this.backButton.append(fragment(icons.back), el('span'));
    mapDock.append(this.mapView.legend, this.backButton);
    dock.append(this.dockGame, mapDock);

    this.root.append(hud, this.stage, dock, this.liveRegion);
    host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => void this.undo());
    this.restartButton.addEventListener('click', () => void this.restart());
    this.hintButton.addEventListener('click', () => void this.askHint());
    this.strip.goButton.addEventListener('click', () => void this.go());
    this.muteButton.addEventListener('click', () => this.toggleMute());
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.backButton.addEventListener('click', () => this.closeMap());
    this.slot.addEventListener('click', (event) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-act]');
      if (target) void this.cardAction(target.dataset.act ?? '');
    });
    // Any tap or key wakes the sound up (browsers only allow it after one).
    this.root.addEventListener('pointerdown', () => {
      this.usingKeys = false;
      this.sound.unlock();
    });
    document.addEventListener('keydown', (event) => this.onKey(event));
    const relayout = () => this.layout();
    window.addEventListener('resize', relayout);
    portraitQuery.addEventListener?.('change', relayout);
    shortQuery.addEventListener?.('change', relayout);
  }

  private onKey(event: KeyboardEvent): void {
    this.usingKeys = true;
    this.sound.unlock();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      void this.escape();
      return;
    }
    if (this.screen !== 'play') return;
    const spot = ['1', '2', '3', '4'].indexOf(event.key);
    if (spot >= 0 && spot < this.level.blocks.length) {
      event.preventDefault();
      void this.tapSpot(spot);
    } else if ((event.key === 'g' || event.key === 'G') && this.level.plan) {
      event.preventDefault();
      void this.go();
    }
  }

  private cue(cue: SceneCue): void {
    if (cue.kind === 'hum') this.sound.hum(cue.seconds);
    else if (cue.kind === 'clack') this.sound.play('clack');
    else if (cue.kind === 'release') this.sound.play('release');
    else this.sound.land(cue.block);
  }

  // ------------------------------------------------------------------ what the board and the hints follow

  private get imagining(): boolean {
    return this.level.plan && this.phase === 'imagine';
  }

  /** The spots the board, the hints and the labels follow: imagined while planning, real otherwise. */
  private view(): Spots {
    return this.imagining ? imagined(this.level.start, this.plan) : this.spots;
  }

  /** Whether taps on blocks and spots do anything now. */
  private canTap(): boolean {
    return this.screen === 'play' && !this.won && !this.busy && !(this.level.plan && this.phase !== 'imagine');
  }

  // ------------------------------------------------------------------ taps

  private async tapBlock(block: Block): Promise<void> {
    if (!this.canTap()) return;
    this.dismissForTap();
    if (this.held !== null) return;
    const spots = this.view();
    if (this.imagining && !canPlanMore(this.plan)) {
      this.planFull();
      return;
    }
    const lift = tryLift(spots, block);
    if (!lift.ok) {
      await this.gotStuck(block, lift.onTop);
      return;
    }
    this.held = block;
    this.sound.lift(block);
    this.announce(say('sayLift', { B: capital(blockName(block)) }));
    this.render();
    await this.during(() => (this.imagining ? this.scene.floatUp(spots, block) : this.scene.craneLift(spots, block)));
    this.render();
    this.focusSpot(lift.from);
  }

  private async tapSpot(spot: number): Promise<void> {
    if (!this.canTap()) return;
    this.dismissForTap();
    const spots = this.view();
    if (this.held === null) {
      const top = topOf(spots[spot]);
      if (!top) {
        // An empty spot with nothing held: its outline wiggles, and that is all.
        this.scene.wiggleSpot(spot);
        this.announce(say('sayEmpty', { n: spot + 1 }));
        return;
      }
      await this.tapBlock(top);
      return;
    }
    const block = this.held;
    if (this.imagining) await this.planDrop(spots, block, spot);
    else await this.craneDrop(spots, block, spot);
  }

  /** Any tap on a block or spot closes "So close?" and the stuck card. */
  private dismissForTap(): void {
    this.close = null;
    if (this.stuck) {
      this.stuck = null;
      this.scene.clearStuck();
      if (!this.imagining) void this.scene.craneRise();
    }
  }

  private async craneDrop(spots: Spots, block: Block, to: number): Promise<void> {
    const attempt = tryMove(spots, block, to);
    this.held = null;
    if (attempt.kind === 'back' || attempt.kind === 'covered') {
      this.render();
      await this.during(() => this.scene.craneDrop(spots, block, spotOf(spots, block), spots));
      this.announce(say('sayBack', { B: capital(blockName(block)) }));
      this.render();
      this.focusBlock(block);
      return;
    }
    const after = attempt.spots;
    this.render();
    await this.during(() => this.scene.craneDrop(spots, block, to, after));
    this.spots = after;
    if (attempt.kind === 'tidy') {
      // A lone block to another empty spot: the picture can't tell, so it isn't counted.
      this.announce(say('sayTidy', { B: capital(blockName(block)), n: to + 1 }));
      this.render();
      this.focusBlock(block);
      return;
    }
    this.history.push({ move: attempt.move, before: spots, after });
    await this.afterMove(attempt.move, spots, after);
  }

  private async planDrop(spots: Spots, block: Block, to: number): Promise<void> {
    const attempt = addStep(this.level.start, this.plan, block, to);
    this.held = null;
    if (attempt.kind !== 'added') {
      if (attempt.kind === 'full') this.planFull();
      this.render();
      await this.during(() => this.scene.floatDrop(spots, block, spotOf(spots, block), spots));
      this.announce(say('sayBack', { B: capital(blockName(block)) }));
      this.render();
      this.focusBlock(block);
      return;
    }
    const after = attempt.spots;
    const move = attempt.plan[attempt.plan.length - 1];
    this.render();
    await this.during(() => this.scene.floatDrop(spots, block, to, after));
    this.plan = attempt.plan;
    this.planCardDone = true;
    this.sound.play('plan');
    const close = soClose(after, this.level.picture, block);
    this.close = close;
    this.updateTicks(true);
    if (close) this.sound.play('hmm');
    const step = moveToStep(spots, move);
    let words = say('sayPlanned', { B: capital(blockName(block)), t: ontoName(step.onto), m: this.plan.length });
    if (close) words += ` ${say('sayClose', { w: colourName(close.w) })}`;
    this.announce(words);
    this.render();
    if (isMatch(after, this.level.picture) && this.usingKeys) this.strip.goButton.focus();
    else this.focusBlock(block);
  }

  private planFull(): void {
    this.strip.shake();
    this.sound.play('full');
    this.announce(say('sayPlanFull'));
  }

  /** After a real move: the ✓ circles, then a win or "So close?". */
  private async afterMove(move: Move, before: Spots, after: Spots): Promise<void> {
    this.updateTicks(true);
    if (isMatch(after, this.level.picture)) {
      await this.win(this.history.map((played) => played.after), this.history.length);
      return;
    }
    const close = soClose(after, this.level.picture, move.block);
    this.close = close;
    if (close) this.sound.play('hmm');
    this.announce(this.moveWords(move, before, after, this.history.length, close));
    this.render();
    this.focusBlock(move.block);
  }

  private moveWords(move: Move, before: Spots, after: Spots, moves: number, close: SoClose | null): string {
    const step = moveToStep(before, move);
    const B = capital(blockName(move.block));
    let words = step.onto === 'ground' ? say('sayGround', { B }) : say('sayOnto', { B, t: blockName(step.onto) });
    words += ` ${movesSaid(moves)}`;
    if (close) words += ` ${say('sayClose', { w: colourName(close.w) })}`;
    else if (ticks(after, this.level.picture).get(move.block)) words += ` ${say('sayInPlace', { C: capital(colourName(move.block)) })}`;
    return words;
  }

  /** Brings the board's ✓ circles up to date, with a chime for one earned and a blip for one lost. */
  private updateTicks(withSound: boolean): void {
    const change = this.scene.setTicks(ticks(this.view(), this.level.picture), withSound);
    if (!withSound) return;
    if (change.earned.length) window.setTimeout(() => this.sound.play('tick'), 140);
    else if (change.lost.length) window.setTimeout(() => this.sound.play('untick'), 140);
  }

  /** The crane (or, while planning, the child) tried a covered block. */
  private async gotStuck(block: Block, onTop: Block): Promise<void> {
    const spots = this.view();
    this.hint = 0;
    this.render();
    if (!this.imagining) await this.during(() => this.scene.craneStuck(spots, block));
    this.stuck = { block, onTop };
    this.scene.showStuck(spots, block);
    this.sound.play('stuck');
    this.announce(say('sayStuck', { t: blockName(onTop), b: blockName(block) }));
    this.render();
  }

  private async clearStuck(): Promise<void> {
    if (!this.stuck) return;
    const block = this.stuck.block;
    this.stuck = null;
    this.scene.clearStuck();
    this.sound.play('ok');
    this.render();
    if (!this.imagining) await this.during(() => this.scene.craneRise());
    this.render();
    this.focusBlock(block);
  }

  /** Runs an animation with input paused, so taps can't pile up mid-move. */
  private async during(work: () => Promise<void>): Promise<void> {
    this.busy = true;
    this.render();
    try {
      await work();
    } finally {
      this.busy = false;
    }
  }

  // ------------------------------------------------------------------ plan levels: Go, and back to planning

  private async go(): Promise<void> {
    if (!this.level.plan || this.phase !== 'imagine' || this.busy || this.won || this.screen !== 'play') return;
    if (this.plan.length === 0) return;
    if (this.stuck) {
      this.stuck = null;
      this.scene.clearStuck();
    }
    this.held = null;
    this.close = null;
    this.hint = 0;
    this.phase = 'run';
    this.runs += 1;
    const run = runPlan(this.level.start, this.plan, this.level.picture);
    this.lastRun = run;
    this.sound.play('whistle');
    this.announce(say('sayGo'));
    // The imagining ends: the frame fades and the blocks snap back to the real start.
    this.spots = this.level.start;
    this.scene.setImagine(false);
    this.scene.place(this.spots, null);
    this.playing = -1;
    this.updateTicks(false);
    this.render();
    await this.during(async () => {
      if (!motion.calm) await wait(350);
      for (let k = 0; k < this.plan.length; k += 1) {
        const move = this.plan[k];
        const before = run.along[k];
        const after = run.along[k + 1];
        this.playing = k;
        this.render();
        await this.scene.craneLift(before, move.block, 0.6);
        await this.scene.craneDrop(before, move.block, move.to, after, 0.6);
        this.spots = after;
        this.updateTicks(true);
        this.render();
        await wait(motion.calm ? 380 : 120);
      }
    });
    this.playing = null;
    if (run.matched) {
      await this.win(run.along.slice(1), this.plan.length);
      return;
    }
    this.phase = 'miss';
    this.sound.play('miss');
    this.announce(say('sayMiss'));
    this.render();
  }

  /** After a miss: the blocks go back to the start, imagined, with the plan kept. */
  private async backToPlanning(): Promise<void> {
    if (this.phase !== 'miss' || this.busy) return;
    this.phase = 'imagine';
    this.spots = this.level.start;
    this.scene.setImagine(true);
    this.updateTicks(false);
    this.render();
    await this.during(async () => {
      await Promise.all([this.scene.flyTo(this.view(), 520), this.scene.park()]);
    });
    this.render();
    if (this.usingKeys) this.strip.goButton.focus();
  }

  // ------------------------------------------------------------------ undo, restart, hint

  private async undo(): Promise<void> {
    if (this.busy || this.screen !== 'play') return;
    if (this.level.plan && this.phase === 'run') return;
    if (this.phase === 'miss' && this.level.plan) {
      await this.backToPlanning();
      return;
    }
    if (this.stuck) {
      await this.clearStuck();
      return;
    }
    const spots = this.view();
    if (this.held !== null) {
      // With a block held, Undo puts it back.
      const block = this.held;
      this.held = null;
      this.render();
      await this.during(() =>
        this.imagining
          ? this.scene.floatDrop(spots, block, spotOf(spots, block), spots)
          : this.scene.craneDrop(spots, block, spotOf(spots, block), spots),
      );
      this.render();
      return;
    }
    this.close = null;
    if (this.imagining) {
      if (this.plan.length === 0) return;
      this.plan = removeStep(this.plan);
      this.sound.play('rewind');
      this.updateTicks(false);
      this.render();
      await this.during(() => this.scene.flyTo(this.view()));
      this.announce(say('sayUnplanned', { m: this.plan.length }));
      this.render();
      return;
    }
    const last = this.history.pop();
    if (!last) return;
    this.leaveWin();
    this.spots = last.before;
    this.sound.play('rewind');
    this.updateTicks(false);
    this.render();
    await this.during(() => this.scene.flyTo(this.spots));
    this.announce(say('sayUndo', { m: movesSaid(this.history.length) }));
    this.render();
  }

  private async restart(sound = true): Promise<void> {
    if (this.busy) return;
    if (this.screen === 'map') this.closeMap(false);
    this.history = [];
    this.held = null;
    this.stuck = null;
    this.close = null;
    this.hint = 0;
    this.plan = [];
    this.runs = 0;
    this.lastRun = null;
    this.playing = null;
    this.phase = 'imagine';
    this.leaveWin();
    this.scene.clearStuck();
    this.spots = this.level.start;
    this.scene.setImagine(this.level.plan);
    if (sound) this.sound.play('restart');
    this.announce(say('sayRestart'));
    this.updateTicks(false);
    this.render();
    await this.during(async () => {
      const moving: Promise<void>[] = [this.scene.flyTo(this.spots, 520)];
      moving.push(this.level.plan ? this.scene.park() : this.scene.craneRise());
      await Promise.all(moving);
    });
    this.render();
  }

  private async askHint(): Promise<void> {
    if (this.busy || this.screen !== 'play' || this.won) return;
    if (this.level.plan && this.phase !== 'imagine') return;
    if (this.stuck) await this.clearStuck();
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (this.hint === 1) this.sound.play('hint');
    else if (this.hint === 2) this.sound.play('reveal');
    else this.announce(say('sayHintOff'));
    this.render();
  }

  private async escape(): Promise<void> {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.busy) return;
    if (this.stuck) await this.clearStuck();
    else if (this.phase === 'miss' && this.level.plan) await this.backToPlanning();
    else if (this.held !== null) await this.tapSpot(spotOf(this.view(), this.held));
    else if (this.close) {
      this.close = null;
      this.render();
    } else if (this.hint) {
      this.hint = 0;
      this.render();
    }
  }

  // ------------------------------------------------------------------ winning, levels, the map

  private async win(along: readonly Spots[], moves: number): Promise<void> {
    const result = recordWin(this.progress, this.level, moves);
    this.progress = result.progress;
    saveProgress(this.progress);
    this.won = {
      moves,
      stars: result.stars,
      firstTime: this.level.plan && this.runs === 1,
      along: [this.level.start, ...along],
    };
    this.hint = 0;
    this.close = null;
    this.render();
    await this.during(async () => {
      this.sound.play('win');
      this.scene.celebrate();
      await this.scene.popTicks();
      await wait(motion.calm ? 0 : 200);
    });
    this.render();
    window.setTimeout(() => this.sound.stars(result.stars), 450);
    this.announce(say('sayWin', { m: moves, s: result.stars }));
    if (this.usingKeys) (this.slot.querySelector<HTMLElement>('[data-act="next"]') ?? this.slot.querySelector<HTMLElement>('[data-act="again"]'))?.focus();
  }

  private leaveWin(): void {
    if (!this.won) return;
    this.won = null;
    this.scene.calmDown();
  }

  private async cardAction(act: string): Promise<void> {
    this.sound.unlock();
    if (act === 'ok') await this.clearStuck();
    else if (act === 'replan') await this.backToPlanning();
    else if (act === 'again') await this.restart();
    else if (act === 'seeMap') this.openMap();
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (next && !this.busy) {
        this.enterLevel(next);
        this.sound.play('open');
        this.render();
      }
    }
  }

  private enterLevel(level: Level): void {
    this.level = level;
    this.spots = level.start;
    this.history = [];
    this.held = null;
    this.stuck = null;
    this.close = null;
    this.hint = 0;
    this.plan = [];
    this.runs = 0;
    this.lastRun = null;
    this.playing = null;
    this.phase = 'imagine';
    this.planCardDone = false;
    this.leaveWin();
    this.root.classList.toggle('planlevel', level.plan);
    this.scene.setLevel(level, this.spots);
    this.scene.setImagine(level.plan);
    this.updateTicks(false);
    this.announce(say(level.plan ? 'levelPlan' : 'level', { l: level.id, n: level.blocks.length }));
    this.slotKey = '';
    this.layout();
    this.render();
    this.focusBlock(null);
  }

  private openMap(): void {
    if (!this.won) return;
    this.screen = 'map';
    this.mapView.show(this.level, this.won.along);
    this.sound.play('open');
    this.render();
    if (this.usingKeys) this.backButton.focus();
  }

  private closeMap(sound = true): void {
    if (this.screen !== 'map') return;
    this.screen = 'play';
    if (sound) this.sound.play('close');
    this.slotKey = '';
    this.render();
    if (this.usingKeys) this.slot.querySelector<HTMLElement>('[data-act="seeMap"]')?.focus();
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
    setText(this.counterLabel, 'moves');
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
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    if (this.screen === 'map') this.mapView.draw();
    this.slotKey = '';
    this.render();
    this.measureStrip();
  }

  // ------------------------------------------------------------------ layout

  private layout(): void {
    const mode: Mode = portraitQuery.matches ? 'portrait' : shortQuery.matches ? 'short' : 'wide';
    this.mode = mode;
    this.scene.setMode(mode);
    this.placeWinCard();
    this.measureStrip();
    this.render();
  }

  /** How wide the plan strip may grow: the whole dock row when it has a row of its own, else the room between the side buttons. */
  private measureStrip(): void {
    if (!this.level.plan) return;
    const width = this.dockGame.clientWidth;
    const gap = parseFloat(getComputedStyle(this.dockGame).columnGap) || 10;
    const room = stackedDockQuery.matches ? width : width - this.leftGroup.offsetWidth - this.rightGroup.offsetWidth - 2 * gap;
    this.strip.setRoom(Math.max(160, room - 4));
  }

  /** On tablets and laptops the win card sits right of the blocks, over the crane, so the finished tower stays in view. */
  private placeWinCard(): void {
    if (this.mode !== 'wide') {
      this.root.style.removeProperty('--winL');
      return;
    }
    const x = this.scene.screenX(this.scene.spotsRight());
    if (x === null) return;
    const left = Math.round(x - this.stage.getBoundingClientRect().left);
    this.root.style.setProperty('--winL', `${left}px`);
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private render(): void {
    const playing = this.screen === 'play';
    const spots = this.view();
    this.root.dataset.screen = playing ? 'play' : 'map';
    const shown = this.level.plan ? (this.phase === 'run' ? Math.max(0, (this.playing ?? 0) + (this.playing === null ? this.plan.length : 0)) : this.plan.length) : this.history.length;
    const moves = this.won ? this.won.moves : shown;
    this.count.textContent = String(moves);
    this.counter.setAttribute('aria-label', `${say('moves')}: ${moves}`);

    // Dock.
    const running = this.level.plan && this.phase === 'run' && !this.won;
    const nothingToUndo = this.level.plan
      ? this.phase === 'imagine' && this.plan.length === 0 && this.held === null && !this.stuck
      : this.history.length === 0 && this.held === null && !this.stuck;
    this.undoButton.disabled = running || nothingToUndo || Boolean(this.won);
    this.restartButton.disabled = running;
    this.hintButton.disabled = Boolean(this.won) || running || (this.level.plan && this.phase === 'miss') || isMatch(spots, this.level.picture);
    this.hintButton.classList.toggle('is-active', this.hint > 0);
    this.hintButton.setAttribute('aria-pressed', String(this.hint > 0));
    if (this.level.plan) {
      this.strip.render({
        start: this.level.start,
        plan: this.plan,
        blockCount: this.level.blocks.length,
        ready: this.phase === 'imagine' && this.plan.length > 0 && isMatch(spots, this.level.picture) && this.held === null,
        canGo: this.phase === 'imagine' && this.plan.length > 0 && !this.busy && !this.won,
        playing: this.phase === 'run' ? this.playing : null,
      });
    }

    // The site: what can be tapped, labels, the beaver.
    const live = this.canTap();
    this.scene.setTappable(live && this.held === null, live, live && this.held !== null);
    this.scene.setLabels(this.blockLabels(spots), spots.map((_, c) => this.spotLabel(spots, c)));
    this.scene.setMood(this.mood());
    this.scene.setTitle(
      this.imagining
        ? say('sceneAltPlan', { n: this.level.blocks.length })
        : say('sceneAlt', { n: this.level.blocks.length, list: this.level.picture[0].map(blockName).join(say('listJoin')) }),
    );

    const guide = this.hint === 2 && live && !this.stuck ? this.secondHint(spots) : null;
    const droppable = this.held !== null && !this.busy ? spots.map((_, c) => c).filter((c) => c !== spotOf(spots, this.held!)) : [];
    this.scene.setMarks(spots, this.held, {
      droppable,
      hintSpot: guide?.hintSpot ?? null,
      hintBlock: guide?.hintBlock ?? null,
    });
    this.scene.setPointer(guide?.pointer ?? null);
    this.renderSlot(guide);
    if (this.won) this.placeWinCard();
  }

  private mood(): Mood {
    if (this.won) return 'happy';
    if (this.stuck) return 'worried';
    if (this.close) return 'think';
    if (this.level.plan && this.phase !== 'run') return 'think';
    return 'idle';
  }

  private blockLabels(spots: Spots): Map<Block, string> {
    const labels = new Map<Block, string>();
    const under = supportsOf(spots);
    for (const block of this.level.blocks) {
      const B = capital(blockName(block));
      const on = under.get(block) ?? 'ground';
      labels.set(block, on === 'ground' ? say('onG', { B }) : say('onB', { B, u: blockName(on) }));
    }
    return labels;
  }

  private spotLabel(spots: Spots, spot: number): string {
    const stack = spots[spot];
    const list = stack.length ? stack.map(blockName).join(say('listJoin')) : say('empty');
    return say('spotLbl', { n: spot + 1, list });
  }

  /** The second ask: the next move of a shortest plan, from wherever the child is (or has planned to). */
  private secondHint(spots: Spots): Guide | null {
    const hint: SecondHint | null = secondHint(this.level.picture, spots, this.held);
    if (!hint) return null;
    if (hint.kind === 'lift') {
      const key = hint.onto === 'ground' ? 'hintOff' : 'hintOnto';
      const vars: Vars = hint.onto === 'ground' ? { b: blockName(hint.block), u: supportName(hint.under) } : { b: blockName(hint.block), t: blockName(hint.onto) };
      return {
        key: `lift-${hint.block}-${hint.onto}`,
        build: () => hintSay(key, vars),
        hintBlock: hint.block,
        hintSpot: null,
        pointer: this.scene.pointAtBlock(spots, hint.block),
      };
    }
    if (hint.kind === 'put') {
      const key = hint.onto === 'ground' ? 'hintHoldGround' : 'hintHoldOnto';
      const vars: Vars = hint.onto === 'ground' ? {} : { t: blockName(hint.onto) };
      return {
        key: `put-${hint.block}-${hint.onto}`,
        build: () => hintSay(key, vars),
        hintBlock: null,
        hintSpot: hint.spot,
        pointer: this.scene.pointAtSpot(spots, hint.block, hint.spot),
      };
    }
    return {
      key: `back-${hint.block}`,
      build: () => hintSay('hintBack', { b: blockName(hint.block) }),
      hintBlock: null,
      hintSpot: hint.spot,
      pointer: this.scene.pointAtSpot(spots, hint.block, hint.spot),
    };
  }

  private renderSlot(guide: Guide | null): void {
    const spots = this.view();
    let key = '';
    let build: (() => HTMLElement) | null = null;
    if (this.screen === 'map') {
      key = 'map';
    } else if (this.stuck) {
      const { block, onTop } = this.stuck;
      key = `stuck-${block}-${onTop}`;
      build = () => stuckCard(block, onTop, { t: blockName(onTop), b: blockName(block) });
    } else if (this.won) {
      const won = this.won;
      key = `win-${won.moves}-${won.stars}`;
      build = () =>
        winCard({ moves: won.moves, fewest: this.level.fewest, stars: won.stars, hasNext: nextLevel(this.level) !== null, firstTime: won.firstTime });
    } else if (this.level.plan && this.phase === 'miss' && this.lastRun) {
      const end = this.lastRun.end;
      key = `miss-${this.runs}`;
      build = () => missCard(end, this.level.blocks.length);
    } else if (this.hint === 1 && !(this.level.plan && this.phase === 'run')) {
      const ask = firstHint(this.level.picture);
      key = 'hint1';
      build = () => hintAsk(ask.stack, ask.bottom);
    } else if (this.hint === 2 && guide) {
      key = `hint2-${guide.key}`;
      build = guide.build;
    } else if (this.close) {
      const close = this.close;
      const stack = spots[spotOf(spots, close.x)];
      const pic = stack.slice(stack.indexOf(close.w), stack.indexOf(close.x) + 1);
      const belongs = supportsOf(this.level.picture).get(close.w) ?? 'ground';
      key = `close-${close.x}-${close.y}-${close.w}`;
      build = () => soCloseCard(pic, close.x, close.w, belongs, { x: blockName(close.x), y: blockName(close.y), w: blockName(close.w) });
    } else if (this.level.plan && this.level.id === 5 && this.phase === 'imagine' && !this.planCardDone) {
      key = 'plan';
      build = planCard;
    } else if (this.level.id === 1) {
      // Level 1 teaches the control; from level 2 the slot stays quiet.
      const which = this.held === null ? 'caption' : 'captionHold';
      key = which;
      build = () => caption(which);
    }
    key = `${getLang()}:${key}`;
    if (key === this.slotKey) return;
    this.slotKey = key;
    const card = build ? build() : null;
    this.slot.replaceChildren(...(card ? [card] : []));
    this.slot.dataset.kind = card ? (card.className.split(' ').find((name) => ['win', 'oops', 'think', 'hintcard', 'caption', 'miss'].includes(name)) ?? '') : '';
    if (card && this.usingKeys && (this.stuck || this.phase === 'miss')) card.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ focus and announcements

  private focusBlock(block: Block | null): void {
    if (!this.usingKeys || this.screen !== 'play') return;
    const target = block ?? this.view().flat()[0];
    if (!target) return;
    window.requestAnimationFrame(() => (this.scene.blockElement(target) as unknown as HTMLElement | null)?.focus?.({ preventScroll: true }));
  }

  private focusSpot(spot: number): void {
    if (!this.usingKeys) return;
    window.requestAnimationFrame(() => (this.scene.spotElement(spot) as unknown as HTMLElement | null)?.focus?.({ preventScroll: true }));
  }

  private announce(text: string): void {
    this.liveRegion.textContent = '';
    window.setTimeout(() => (this.liveRegion.textContent = text), 30);
  }
}

