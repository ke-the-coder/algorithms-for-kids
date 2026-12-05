/**
 * The game: what the child has done, what each tap means, and keeping the
 * pond, the top bar, the dock, the side column and the map in step with it.
 *
 * Level 1 is steered: Bobo alone, one step at a time, the ice spinner deciding
 * each step. Levels 2 to 4 are planned: signposts on the ice, then ten chicks
 * follow them at once, each with its own luck.
 *
 * The rules, the solver, the runs, the hints and the map's numbers are in
 * logic/; the drawing is in scene.ts, panel.ts, cards.ts and mapView.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang, type Vars } from '@shared/i18n';
import { motion, watchMotionPreference } from '@shared/motion';
import { HEAD_VIEWBOX, headArt } from '../art/chick';
import { icons } from '../art/icons';
import { BANK_RIGHT } from '../art/pond';
import { DirWord, chances, chicksWord, dinnerTitle, dirWord, levelName, say, setText, signed, type StringKey } from '../i18n';
import { signHint, type SignHint } from '../logic/hints';
import { solve } from '../logic/solver';
import { levelById, nextLevel, type Level } from '../logic/levels';
import { loadProgress, recordSigns, recordStars, recordTutorial, saveProgress, signsFor, type Progress } from '../logic/progress';
import { resultOf, type Result } from '../logic/result';
import { DIRS, blockedBy, cellOf, isIce, key, neighbour, same, waysFrom, type Dir, type Square } from '../logic/rules';
import { resume, startRun, tick, type Move, type Run } from '../logic/run';
import { steer, steerHint, verdict, type Steered } from '../logic/steer';
import { Sound } from './audio';
import { caption, hintCard, introCard, resultCard, splashCard, tutorialWinCard, type CaptionTone } from './cards';
import { MapView } from './mapView';
import { IcePanel, Tally } from './panel';
import { Scene, type ChickPlace, type ChickView, type PetalView, type TileView, type TrailStep, type ViewMode } from './scene';
import { svgPicture } from './svg';

/** Level 1 is always 'steer'; the signpost levels plan, run, and show the result. */
type Mode = 'steer' | 'plan' | 'run' | 'done';

/** Level 1's caption between moves. */
type SteerNote = { readonly kind: 'next' } | { readonly kind: 'slid' } | { readonly kind: 'bump'; readonly thing: 'rock' | 'bank' };

const portraitQuery = matchMedia('(max-aspect-ratio: 4/5)');
const shortQuery = matchMedia('(max-height: 560px) and (min-aspect-ratio: 3/2)');

const SPIN_SECONDS = 1.2;

const VERDICT_ICON = { safe: 'vSafe', risky: 'vRisky', water: 'vWater', fish: 'vFish' } as const;
const VERDICT_KEY = { safe: 'vSafe', risky: 'vRisky', water: 'vWater', fish: 'vFish' } as const;

const placeOf = (state: Run['chicks'][number]['state']): ChickPlace => state;

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play', 'data-mode': 'plan' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly panel = new IcePanel();
  private readonly tally = new Tally();
  private readonly mapView: MapView;
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  private mode: Mode = 'plan';
  private screen: 'play' | 'map' = 'play';
  private viewMode: ViewMode = 'wide';
  private usingKeys = false;
  private slotKey = '';
  /** Bumped whenever what is under way (a run, a spin) should stop. */
  private gen = 0;
  private timer: number | null = null;
  private hint: 0 | 1 | 2 = 0;

  // The signpost levels.
  private signs = new Map<string, Dir>();
  private sel: Square | null = null;
  private note: 'capNeedStart' | null = null;
  /** Level 2's card from Bobo, before anything else. */
  private intro = false;
  /** Levels 3 and 4 open with one line naming their new idea, until the first tap. */
  private opening = false;
  private run: Run | null = null;
  private result: Result | null = null;
  private fast = false;
  private pop: string | null = null;
  private duck: { sq: Square; dir: Dir } | null = null;

  // Level 1.
  private bobo: Square = [0, 0];
  private steps = 0;
  private trail: TrailStep[] = [];
  private aim: Dir | null = null;
  private spinning = false;
  private steerNote: SteerNote | null = null;
  private splash: { readonly slid: boolean } | null = null;
  private won = false;

  // The top bar.
  private readonly heading = el('h1');
  private readonly levelLabel = el('span', 'lvl');
  private readonly counter = el('div', 'counter', { role: 'status' });
  private readonly counterPic = el('span', 'pic', { 'aria-hidden': 'true' });
  private readonly counterLabel = el('span', 'lbl');
  private readonly count = el('b');
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly leftButton = button('toy sq', 'clear');
  private readonly goButton = button('toy go', 'go');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly backButton = button('toy pill primary', 'mapBack');
  // The side column and the words read out by screen readers.
  private readonly stage = el('section', 'stagewrap');
  private readonly slot = el('div', 'slot');
  private readonly liveRegion = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(private readonly host: HTMLElement) {
    this.scene = new Scene({
      press: (sq, by) => this.press(sq, by),
      drag: (from, to) => this.drag(from, to),
      petal: (dir) => this.petal(dir),
    });
    this.mapView = new MapView({ plink: () => this.sound.play('plink') });
    this.langButtons = (['zh', 'en'] as Lang[]).map((lang) => {
      const node = button('', 'lang', { 'data-lang': lang, lang: lang === 'zh' ? 'zh-CN' : 'en' });
      node.append(el('span', 'l', {}, [lang === 'zh' ? '简体中文' : 'English']), el('span', 's', {}, [lang === 'zh' ? '中文' : 'EN']));
      node.addEventListener('click', () => {
        this.sound.play('blip');
        setLang(lang);
      });
      return node;
    });
    this.build();
    this.wire();
    watchMotionPreference(() => {
      this.setTick();
      this.render();
    });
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

  private build(): void {
    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    const logo = el('span', 'logo', { 'aria-hidden': 'true' });
    logo.append(svgPicture('', '-34 -128 68 74', headArt('', 0)));
    brand.append(logo, this.heading, this.levelLabel);
    this.counter.append(this.counterPic, this.counterLabel, this.count);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    const side = el('div', 'side');
    side.append(this.slot, this.panel.element, this.tally.element);
    this.slot.setAttribute('aria-live', 'off');
    this.stage.append(sceneBox, this.mapView.element, side);

    const dock = el('footer', 'dock');
    const dockGame = el('div', 'dock-game');
    const left = el('div', 'grp');
    const right = el('div', 'grp right');
    this.leftButton.append(el('span', 'ic'), el('span', 'lbl'));
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    this.goButton.append(el('span', 'ic'), el('span', 'lbl'));
    left.append(this.leftButton);
    right.append(this.hintButton);
    dockGame.append(left, this.goButton, right);
    const mapDock = el('div', 'dock-map');
    this.backButton.append(fragment(icons.back), el('span'));
    mapDock.append(this.mapView.legend, this.backButton);
    dock.append(dockGame, mapDock);

    this.root.append(hud, this.stage, dock, this.liveRegion);
    this.host.prepend(this.root);
  }

  private wire(): void {
    this.leftButton.addEventListener('click', () => (this.level.kind === 'steer' ? this.restartSteer() : this.clearSigns()));
    this.goButton.addEventListener('click', () => this.go());
    this.hintButton.addEventListener('click', () => this.askHint());
    this.muteButton.addEventListener('click', () => {
      this.sound.setMuted(!this.sound.muted);
      this.sound.play('blip');
      this.showMute();
    });
    this.fullButton.addEventListener('click', () => {
      this.sound.unlock();
      void toggleFullscreen();
    });
    this.backButton.addEventListener('click', () => this.closeMap());
    this.slot.addEventListener('click', (event) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-act]');
      if (target) this.cardAction(target.dataset.act ?? '');
    });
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

  // ------------------------------------------------------------------ levels

  private enterLevel(level: Level): void {
    this.stopTimer();
    this.gen += 1;
    this.level = level;
    this.screen = 'play';
    this.mapView.hide();
    this.scene.setLevel(level);
    this.scene.fitPetals();
    this.panel.setLevel(level);
    this.tally.draw(null);
    this.scene.setConfetti(false);
    this.scene.clearFx();
    this.scene.drawPointer(null);
    this.hint = 0;
    this.note = null;
    this.sel = null;
    this.run = null;
    this.result = null;
    this.pop = null;
    this.duck = null;
    this.fast = false;
    this.setTick();
    if (level.kind === 'steer') {
      this.mode = 'steer';
      this.signs = new Map();
      this.resetSteer();
    } else {
      this.mode = 'plan';
      this.signs = signsFor(this.progress, level);
      this.intro = level.id === 2 && !this.progress.stars[2];
      this.opening = level.id >= 3;
      this.drawStartChicks();
    }
    this.slotKey = '';
    this.applyCounterPic();
    this.render();
  }

  private applyCounterPic(): void {
    if (this.level.kind === 'steer') setArt(this.counterPic, icons.steps);
    else this.counterPic.replaceChildren(svgPicture('', HEAD_VIEWBOX, headArt('', 0)));
  }

  // ------------------------------------------------------------------ taps on the pond

  private press(sq: Square, by: 'pointer' | 'key'): void {
    if (this.screen !== 'play') return;
    this.sound.unlock();
    if (this.level.kind === 'steer') {
      this.scene.endDrag();
      this.pressSteer(sq);
      return;
    }
    const pond = this.level.pond;
    if (this.mode === 'run') {
      this.scene.endDrag();
      const lost = this.run?.lost;
      if (lost && same(sq, lost)) {
        this.sel = sq;
        this.render();
      }
      return;
    }
    if (this.mode === 'done') {
      this.scene.endDrag();
      // A tap on the ice after a run goes back to planning, with that square picked.
      if (isIce(pond, sq)) this.backToPlan(sq);
      return;
    }
    if (!isIce(pond, sq)) {
      this.scene.endDrag();
      this.scene.flash(sq, 'shake');
      this.sound.play('shake');
      const cell = cellOf(pond, sq);
      this.announce(cell === 'rock' ? say('sayRock') : say(cell === 'water' ? 'stWater' : 'stFish'));
      return;
    }
    this.intro = false;
    this.opening = false;
    this.note = null;
    if (this.hint === 1) this.hint = 0;
    const changed = !same(this.sel, sq);
    this.sel = sq;
    if (changed) {
      this.sound.play('pick');
      if (!this.signs.has(key(sq))) this.announce(say('sayPicked', { r: sq[1] + 1, c: sq[0] + 1 }));
    }
    this.render();
    if (by === 'key') this.scene.focusTile(sq);
  }

  /** Dragging from one square to the next points the first one's signpost at the second. */
  private drag(from: Square, to: Square): void {
    if (this.level.kind !== 'signposts' || this.mode !== 'plan' || this.screen !== 'play') {
      this.scene.endDrag();
      return;
    }
    const pond = this.level.pond;
    const dir = DIRS.find((d) => same(neighbour(from, d), to));
    if (!dir) return;
    if (isIce(pond, from) && waysFrom(pond, from).includes(dir) && this.signs.get(key(from)) !== dir) this.putSign(from, dir);
    if (isIce(pond, to)) this.sel = to;
    else {
      this.sel = null;
      this.scene.endDrag();
    }
    this.render();
  }

  private petal(dir: Dir): void {
    const sq = this.sel;
    if (!sq || !this.canEdit(sq)) return;
    this.sound.unlock();
    if (this.signs.get(key(sq)) === dir) this.takeSign(sq);
    else this.putSign(sq, dir);
    this.afterSign(sq);
  }

  private canEdit(sq: Square): boolean {
    if (this.level.kind !== 'signposts' || !isIce(this.level.pond, sq)) return false;
    if (this.mode === 'plan') return true;
    return this.mode === 'run' && !!this.run?.lost && same(this.run.lost, sq);
  }

  private putSign(sq: Square, dir: Dir): void {
    this.signs.set(key(sq), dir);
    this.pop = key(sq);
    this.duck = null;
    this.hint = 0;
    this.note = null;
    this.intro = false;
    this.opening = false;
    this.sound.play('signUp');
    this.announce(say('saySignUp', { r: sq[1] + 1, c: sq[0] + 1, dir: dirWord(dir) }));
    this.saveSigns();
  }

  private takeSign(sq: Square): void {
    const dir = this.signs.get(key(sq));
    if (!dir) return;
    this.signs.delete(key(sq));
    this.duck = { sq, dir };
    this.pop = null;
    this.hint = 0;
    this.note = null;
    this.sound.play('signDown');
    this.announce(say('saySignDown', { r: sq[1] + 1, c: sq[0] + 1 }));
    this.saveSigns();
  }

  /** After a signpost change: a paused run carries on once the lost chick's square has one. */
  private afterSign(sq: Square): void {
    const run = this.run;
    if (this.mode === 'run' && run?.lost && same(run.lost, sq) && this.signs.has(key(sq))) {
      this.run = resume(run);
      this.sel = null;
      this.render();
      this.later(motion.calm ? 120 : 380, () => this.step());
      return;
    }
    this.render();
  }

  private clearSigns(): void {
    if (this.mode !== 'plan') return;
    this.signs.clear();
    this.sel = null;
    this.hint = 0;
    this.note = null;
    this.pop = null;
    this.duck = null;
    this.saveSigns();
    this.sound.play('clear');
    this.announce(say('sayCleared'));
    this.render();
  }

  private saveSigns(): void {
    this.progress = recordSigns(this.progress, this.level, this.signs);
    saveProgress(this.progress);
  }

  // ------------------------------------------------------------------ Go

  private go(): void {
    if (this.screen !== 'play') return;
    this.sound.unlock();
    if (this.level.kind === 'steer') {
      void this.steerGo();
      return;
    }
    if (this.mode === 'run') {
      this.fast = !this.fast;
      this.setTick();
      this.render();
      return;
    }
    this.send();
  }

  private send(): void {
    const start = this.level.pond.start;
    if (!this.signs.has(key(start))) {
      this.sel = start;
      this.note = 'capNeedStart';
      this.hint = 0;
      this.intro = false;
      this.opening = false;
      if (this.mode === 'done') this.backToPlan(start);
      this.scene.flash(start, 'wiggle');
      this.sound.play('shake');
      this.announce(say('capNeedStart'));
      this.render();
      if (this.usingKeys) this.scene.focusTile(start);
      return;
    }
    this.stopTimer();
    this.gen += 1;
    this.mode = 'run';
    this.run = startRun(this.level);
    this.result = null;
    this.sel = null;
    this.hint = 0;
    this.note = null;
    this.intro = false;
    this.opening = false;
    this.saveSigns();
    this.scene.setConfetti(false);
    this.scene.clearFx();
    this.drawRunChicks([], true);
    this.tally.draw(this.run);
    this.sound.play('go');
    this.announce(say('sayRunStart'));
    this.render();
    this.later(this.tickMs() * 1.2, () => this.step());
  }

  private tickMs(): number {
    return motion.calm ? 160 : this.fast ? 260 : 620;
  }

  private setTick(): void {
    this.root.style.setProperty('--tick', `${((this.tickMs() / 1000) * 0.9).toFixed(2)}s`);
  }

  private later(ms: number, work: () => void): void {
    this.stopTimer();
    const gen = this.gen;
    this.timer = window.setTimeout(() => {
      this.timer = null;
      if (gen === this.gen) work();
    }, ms);
  }

  private stopTimer(): void {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
  }

  /** One tick of the run. */
  private step(): void {
    const run = this.run;
    if (!run || run.over || this.mode !== 'run') return;
    const randoms = run.chicks.map(() => Math.random());
    const t = tick(this.level, this.signs, run, randoms);
    this.run = t.run;
    if (t.run.lost) {
      const lost = t.run.lost;
      this.sel = lost;
      this.scene.clearFx();
      this.drawRunChicks([]);
      this.sound.play('lost');
      this.announce(say('sayLost', { r: lost[1] + 1, c: lost[0] + 1 }));
      this.tally.draw(t.run);
      this.render();
      if (this.usingKeys) this.scene.focusTile(lost);
      return;
    }
    this.drawRunChicks(t.moves);
    const kinds = new Set(t.moves.map((m) => (m.outcome.kind === 'move' ? (m.outcome.aimed ? 'walk' : 'slide') : m.outcome.kind)));
    if (t.moves.length) this.sound.play('waddle');
    if (kinds.has('slide')) this.sound.play('whee');
    if (kinds.has('bump')) this.sound.play('bonk');
    const splashes = t.moves.filter((m) => m.outcome.kind === 'water').map((m) => m.outcome.to);
    if (splashes.length) {
      this.scene.splashes(splashes);
      this.sound.play('splash');
      window.setTimeout(() => this.sound.play('bark'), 420);
    } else this.scene.clearFx();
    if (kinds.has('fish')) this.sound.play('gulp');
    if (t.moves.some((m) => m.tired)) this.sound.play('tired');
    if (t.gullTook > 0) {
      this.scene.gullGrab();
      this.tally.gullTook();
      window.setTimeout(() => this.sound.play('gull'), 120);
    }
    this.tally.draw(t.run);
    this.render();
    if (t.run.over) this.later(this.tickMs() + (motion.calm ? 100 : 500), () => this.finish());
    else this.later(this.tickMs(), () => this.step());
  }

  /** Puts the run's chicks on the pond, replaying what each did in `moves`. */
  private drawRunChicks(moves: readonly Move[], snap = false): void {
    const run = this.run;
    if (!run) return;
    const byId = new Map(moves.map((m) => [m.id, m]));
    const views = run.chicks.map((c): ChickView => {
      const m = byId.get(c.id);
      let act: ChickView['act'] = null;
      let dir: Dir | undefined;
      if (m) {
        dir = m.outcome.dir;
        if (m.outcome.kind === 'bump') act = 'bump';
        else if (m.outcome.kind === 'fish') act = 'hop';
        else if (m.outcome.kind === 'water') act = null;
        else act = m.outcome.aimed ? 'walk' : 'slide';
      }
      return { id: c.id, at: c.at, place: placeOf(c.state), act, dir, snap };
    });
    this.scene.drawChicks(views, { tick: this.tickMs() });
  }

  private drawStartChicks(): void {
    const start = this.level.pond.start;
    const views: ChickView[] = [];
    for (let id = 0; id < 10; id += 1) views.push({ id, at: start, place: 'ice', snap: true });
    this.scene.drawChicks(views);
  }

  private finish(): void {
    const run = this.run;
    if (!run) return;
    const result = resultOf(this.level, this.signs, run);
    this.result = result;
    this.mode = 'done';
    this.sel = null;
    const recorded = recordStars(this.progress, this.level, result.stars);
    this.progress = recordSigns(recorded.progress, this.level, this.signs);
    saveProgress(this.progress);
    // Anyone still in the water is out on the bank now.
    this.run = { ...run, chicks: run.chicks.map((c) => (c.state === 'splash' ? { ...c, state: 'wet' } : c)) };
    this.drawRunChicks([]);
    this.scene.clearFx();
    this.scene.setConfetti(result.stars === 3);
    this.sound.play('win');
    window.setTimeout(() => this.sound.stars(result.stars), 900);
    const title = say(dinnerTitle(result.dinner), { n: signed(result.dinner) });
    const sub = say('resSub', { f: result.home, chicks: chicksWord(result.home), w: result.splashed });
    let words = `${say('sayResult', { title, sub: `${sub} `, mine: signed(result.mine100), best: signed(result.best100) })} ${say('sayStars', { n: result.stars })}`;
    if (recorded.unlockedNext) words += ` ${say('sayUnlocked')}`;
    this.announce(words);
    this.slotKey = '';
    this.render();
    if (this.usingKeys) this.slot.querySelector<HTMLElement>('button.primary, button')?.focus({ preventScroll: true });
  }

  /** Back to planning: every signpost kept, the chicks home on the start square. */
  private backToPlan(pick: Square | null = null): void {
    this.stopTimer();
    this.gen += 1;
    this.mode = 'plan';
    this.run = null;
    this.result = null;
    this.sel = pick;
    this.hint = 0;
    this.scene.setConfetti(false);
    this.scene.clearFx();
    this.tally.draw(null);
    this.drawStartChicks();
    this.slotKey = '';
    this.render();
  }

  // ------------------------------------------------------------------ level 1: steering Bobo

  private resetSteer(): void {
    this.bobo = this.level.pond.start;
    this.steps = 0;
    this.trail = [];
    this.aim = null;
    this.spinning = false;
    this.steerNote = null;
    this.splash = null;
    this.won = false;
    this.scene.drawTrail([]);
    this.scene.splashMark(null);
    this.scene.drawChicks([{ id: 0, at: this.bobo, place: 'ice', snap: true }], { solo: true });
  }

  private restartSteer(): void {
    if (this.spinning) return;
    this.gen += 1;
    this.hint = 0;
    this.panel.setLevel(this.level);
    this.scene.setConfetti(false);
    this.resetSteer();
    this.sound.play('clear');
    this.announce(say('sayBackToStart'));
    this.slotKey = '';
    this.render();
  }

  private steerBusy(): boolean {
    return this.spinning || this.won || !!this.splash;
  }

  private pressSteer(sq: Square): void {
    if (this.steerBusy() || same(sq, this.bobo)) return;
    const dir = DIRS.find((d) => same(neighbour(this.bobo, d), sq));
    if (!dir) {
      this.scene.flash(sq, 'wiggle');
      this.sound.play('shake');
      this.announce(say('sayFar'));
      return;
    }
    this.steerAt(dir);
  }

  /** The arrow keys on level 1: the square next to Bobo that way. */
  private steerKey(dir: Dir): void {
    if (this.steerBusy()) return;
    this.steerAt(dir);
  }

  private steerAt(dir: Dir): void {
    const blocked = blockedBy(this.level.pond, this.bobo, dir);
    if (blocked) {
      this.scene.flash(blocked === 'rock' ? neighbour(this.bobo, dir) : this.bobo, 'shake');
      this.sound.play('shake');
      this.announce(say(blocked === 'rock' ? 'sayRock' : 'sayBank'));
      return;
    }
    if (this.aim === dir) {
      void this.steerGo();
      return;
    }
    this.aim = dir;
    this.hint = this.hint === 2 ? 2 : 0;
    this.steerNote = null;
    this.sound.play('pick');
    const v = verdict(this.level, this.bobo, dir);
    this.announce(say(VERDICT_KEY[v], { Dir: DirWord(dir), ...chances(this.level.ice) }));
    this.render();
  }

  private async steerGo(): Promise<void> {
    if (this.steerBusy()) return;
    if (!this.aim) {
      this.sound.play('shake');
      this.announce(say('l1Start'));
      return;
    }
    const at = this.bobo;
    const aim = this.aim;
    const step: Steered = steer(this.level, at, aim, Math.random());
    const gen = this.gen;
    this.spinning = true;
    this.hint = 0;
    this.steerNote = null;
    this.render();
    this.sound.spin(motion.calm ? 0.2 : SPIN_SECONDS);
    await this.panel.spin(step.draw.slice, step.draw.within, step.kind, SPIN_SECONDS);
    if (gen !== this.gen) return;
    this.steps += 1;
    const o = step.outcome;
    const solo = { solo: true, tick: 600 };
    if (step.kind === 'bump') {
      this.scene.drawChicks([{ id: 0, at, place: 'ice', act: 'bump', dir: o.dir }], solo);
      this.sound.play('bonk');
      this.steerNote = { kind: 'bump', thing: blockedBy(this.level.pond, at, o.dir) === 'rock' ? 'rock' : 'bank' };
    } else if (step.kind === 'splash') {
      this.bobo = step.to;
      this.trail.push({ from: at, to: step.to, dir: o.dir, slid: !o.aimed });
      this.scene.drawTrail(this.trail);
      this.scene.drawChicks([{ id: 0, at: step.to, place: 'ice', act: o.aimed ? 'walk' : 'slide', dir: o.dir }], solo);
    } else {
      this.bobo = step.to;
      this.trail.push({ from: at, to: step.to, dir: o.dir, slid: step.kind === 'slide' });
      this.scene.drawTrail(this.trail);
      if (step.kind === 'fish') this.scene.drawChicks([{ id: 0, at: step.to, place: 'home', act: 'hop' }], solo);
      else this.scene.drawChicks([{ id: 0, at: step.to, place: 'ice', act: step.kind === 'slide' ? 'slide' : 'walk', dir: o.dir }], solo);
      this.sound.play(step.kind === 'slide' ? 'whee' : 'waddle');
      this.steerNote = step.kind === 'slide' ? { kind: 'slid' } : { kind: 'next' };
    }
    this.aim = null;
    this.spinning = false;
    if (step.kind === 'splash') {
      await new Promise((resolve) => window.setTimeout(resolve, motion.calm ? 60 : 520));
      if (gen !== this.gen) return;
      this.scene.drawChicks([{ id: 0, at: step.to, place: 'splash' }], solo);
      this.scene.splashMark(step.to);
      this.sound.play('splash');
      this.splash = { slid: !o.aimed };
      this.announce(say('saySplash'));
      this.slotKey = '';
      this.render();
      if (this.usingKeys) this.slot.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
      return;
    }
    if (step.kind === 'fish') {
      await new Promise((resolve) => window.setTimeout(resolve, motion.calm ? 60 : 450));
      if (gen !== this.gen) return;
      this.won = true;
      this.progress = recordTutorial(this.progress);
      saveProgress(this.progress);
      this.sound.play('gulp');
      window.setTimeout(() => this.sound.play('win'), 300);
      this.scene.setConfetti(true);
      this.announce(say('sayWin', { n: this.steps }));
      this.slotKey = '';
      this.render();
      if (this.usingKeys) this.slot.querySelector<HTMLElement>('button.primary')?.focus({ preventScroll: true });
      return;
    }
    const counted = this.steps === 1 ? say('sayStep1') : say('sayStepsN', { n: this.steps });
    this.announce(`${this.slidWords(step)} ${counted}`);
    this.render();
  }

  private slidWords(step: Steered): string {
    if (step.kind === 'slide') return say('l1Slid', chances(this.level.ice));
    if (step.kind === 'bump') return say('l1Bump', { thing: say(this.steerNote?.kind === 'bump' && this.steerNote.thing === 'rock' ? 'thingRock' : 'thingBank') });
    return say('resStraight');
  }

  /** After a splash: Bobo climbs out by the igloo and waddles back to the start. */
  private backToStart(): void {
    const gen = ++this.gen;
    this.splash = null;
    this.trail = [];
    this.bobo = this.level.pond.start;
    this.scene.drawTrail([]);
    this.scene.splashMark(null);
    this.scene.drawChicks([{ id: 0, at: this.bobo, place: 'ice', spot: this.scene.iglooSpot(), snap: true }], { solo: true });
    window.setTimeout(() => {
      if (gen !== this.gen) return;
      this.scene.drawChicks([{ id: 0, at: this.bobo, place: 'ice', act: 'walk', dir: 'right' }], { solo: true, tick: 600 });
    }, 60);
    this.steerNote = null;
    this.panel.clear();
    this.announce(say('sayBackToStart'));
    this.slotKey = '';
    this.render();
    if (this.usingKeys) this.scene.focusTile(neighbour(this.bobo, 'up'));
  }

  // ------------------------------------------------------------------ hints

  private askHint(): void {
    if (this.screen !== 'play') return;
    if (this.level.kind === 'steer' ? this.steerBusy() : this.mode !== 'plan') return;
    this.intro = false;
    this.opening = false;
    this.note = null;
    this.hint = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (this.hint === 0) this.announce(say('sayHintOff'));
    else this.sound.play('hint');
    if (this.hint === 2 && this.level.kind === 'signposts') {
      const h = signHint(this.level, this.signs);
      if (h.kind !== 'done') this.sel = h.sq;
    }
    this.slotKey = '';
    this.render();
    const card = this.slot.firstElementChild;
    if (this.hint > 0 && card) this.announce(card.textContent ?? '');
  }

  private signHintNow(): SignHint | null {
    return this.hint === 2 && this.level.kind === 'signposts' && this.mode === 'plan' ? signHint(this.level, this.signs) : null;
  }

  // ------------------------------------------------------------------ cards and the map

  private cardAction(act: string): void {
    this.sound.unlock();
    if (act === 'introOk') {
      this.intro = false;
      this.sound.play('blip');
      this.render();
      this.focusStart();
    } else if (act === 'change') {
      this.backToPlan();
      if (this.usingKeys) this.scene.focusTile(this.level.pond.start);
    } else if (act === 'seeMap') this.openMap();
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (next) {
        this.sound.play('open');
        this.enterLevel(next);
        this.layout();
        this.focusStart();
      }
    } else if (act === 'playAgain') {
      this.restartSteer();
      this.focusStart();
    }
    else if (act === 'backToStart') this.backToStart();
  }

  /** With keys in use, after a new level or a fresh start: the card's button, or a square to begin on. */
  private focusStart(): void {
    if (!this.usingKeys) return;
    window.requestAnimationFrame(() => {
      const button = this.slot.querySelector<HTMLElement>('button');
      if (button) button.focus({ preventScroll: true });
      else if (this.level.kind === 'steer') this.scene.focusTile(neighbour(this.bobo, 'up'));
      else this.scene.focusTile(this.level.pond.start);
    });
  }

  private openMap(): void {
    if (this.mode !== 'done') return;
    this.screen = 'map';
    this.mapView.show(this.level, this.signs);
    this.sound.play('open');
    this.announce(say('sayMap', { k: solve(this.level).settle }));
    this.render();
    if (this.usingKeys) this.mapView.focusFirst();
  }

  private closeMap(): void {
    if (this.screen !== 'map') return;
    this.screen = 'play';
    this.mapView.hide();
    this.sound.play('close');
    this.slotKey = '';
    this.render();
    this.layout();
    if (this.usingKeys) this.slot.querySelector<HTMLElement>('[data-act="seeMap"]')?.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ keys

  private onKey(event: KeyboardEvent): void {
    this.usingKeys = true;
    this.sound.unlock();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.escape();
      return;
    }
    if (this.screen !== 'play') return;
    const target = event.target as HTMLElement | null;
    const onButton = !!target && (target.tagName === 'BUTTON' || target.tagName === 'INPUT');
    const dir = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as Record<string, Dir>)[event.key];
    if (dir) {
      if (this.level.kind === 'steer') {
        event.preventDefault();
        this.steerKey(dir);
        return;
      }
      let sq = this.sel;
      if (!sq || !this.canEdit(sq)) {
        // With a square focused but not picked, the arrow keys pick it first.
        const tile = target?.closest?.('.taps .tt');
        if (tile) sq = [Number(tile.getAttribute('data-c')), Number(tile.getAttribute('data-r'))];
      }
      if (!sq || !this.canEdit(sq)) return;
      event.preventDefault();
      this.sel = sq;
      if (!waysFrom(this.level.pond, sq).includes(dir)) {
        this.scene.flash(sq, 'shake');
        this.sound.play('shake');
        this.announce(say(blockedBy(this.level.pond, sq, dir) === 'rock' ? 'sayRock' : 'sayBank'));
        this.render();
        return;
      }
      if (this.signs.get(key(sq)) !== dir) this.putSign(sq, dir);
      this.afterSign(sq);
      return;
    }
    if ((event.key === 'Backspace' || event.key === 'Delete') && this.level.kind === 'signposts') {
      const sq = this.sel;
      if (sq && this.canEdit(sq) && this.signs.has(key(sq))) {
        event.preventDefault();
        this.takeSign(sq);
        this.afterSign(sq);
      }
      return;
    }
    if (event.key === 'g' || event.key === 'G') {
      event.preventDefault();
      this.go();
      return;
    }
    const nothingFocused = !document.activeElement || document.activeElement === document.body;
    if (event.key === 'Enter' && nothingFocused) {
      event.preventDefault();
      this.go();
      return;
    }
    if (event.key === ' ' && nothingFocused && this.level.kind === 'steer') {
      event.preventDefault();
      this.go();
      return;
    }
    if (event.key === 'Enter' && !onButton && this.level.kind === 'steer' && this.aim) {
      event.preventDefault();
      this.go();
    }
  }

  private escape(): void {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.hint) {
      this.hint = 0;
      this.announce(say('sayHintOff'));
    } else if (this.intro) this.intro = false;
    else if (this.level.kind === 'steer') {
      if (this.splash) {
        this.backToStart();
        return;
      }
      this.aim = null;
    } else if (this.sel && !(this.mode === 'run' && this.run?.lost)) this.sel = null;
    else if (this.note) this.note = null;
    this.slotKey = '';
    this.render();
  }

  // ------------------------------------------------------------------ settings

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
    this.langGroup.setAttribute('aria-label', say('langGroup'));
    for (const node of this.langButtons) node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
    const words = this.backButton.querySelector('span');
    if (words) words.textContent = say('back');
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    this.panel.draw();
    if (this.run) this.tally.draw(this.run);
    if (this.screen === 'map') this.mapView.draw();
    this.slotKey = '';
    this.render();
    window.requestAnimationFrame(() => this.placeSide());
  }

  // ------------------------------------------------------------------ layout

  private layout(): void {
    const mode: ViewMode = portraitQuery.matches ? 'portrait' : shortQuery.matches ? 'short' : 'wide';
    this.viewMode = mode;
    this.scene.setMode(mode);
    this.host.dataset.hud = mode === 'portrait' ? 'port' : '';
    this.placeSide();
    window.requestAnimationFrame(() => {
      this.placeSide();
      this.scene.fitPetals();
      this.render();
    });
  }

  /** On tablets and laptops the side column starts just past the pond's snowy bank. */
  private placeSide(): void {
    if (this.viewMode !== 'wide') {
      this.root.style.removeProperty('--sideL');
      return;
    }
    const x = this.scene.screenX(BANK_RIGHT);
    if (x === null) return;
    const left = Math.round(x - this.stage.getBoundingClientRect().left);
    this.root.style.setProperty('--sideL', `${left}px`);
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private render(): void {
    const steerLevel = this.level.kind === 'steer';
    this.root.dataset.screen = this.screen;
    this.root.dataset.mode = this.mode;
    this.levelLabel.textContent = levelName(this.level.id);
    this.scene.setTitle(say(`sceneAlt${this.level.id}` as StringKey));
    this.renderCounter();
    this.renderDock();

    const pond = this.level.pond;
    const signHintNow = this.signHintNow();
    const steerTarget = steerLevel && this.hint === 2 && !this.steerBusy() ? steerHint(this.level, this.bobo) : null;
    const hintSq: Square | null = signHintNow && signHintNow.kind !== 'done' ? signHintNow.sq : steerTarget ? neighbour(this.bobo, steerTarget.dir) : null;
    const lost = this.mode === 'run' ? (this.run?.lost ?? null) : null;

    // The tap targets and their labels.
    const tiles: TileView[] = [];
    for (let r = 0; r < pond.rows; r += 1) {
      for (let c = 0; c < pond.cols; c += 1) {
        const sq: Square = [c, r];
        let tap: boolean;
        let cue: Dir | null = null;
        if (steerLevel) {
          const dir = DIRS.find((d) => same(neighbour(this.bobo, d), sq)) ?? null;
          tap = !!dir && !this.steerBusy() && cellOf(pond, sq) !== 'rock' && this.screen === 'play';
          if (tap) cue = dir;
        } else tap = this.screen === 'play' && this.canEdit(sq);
        const sel = steerLevel ? !!this.aim && same(neighbour(this.bobo, this.aim), sq) : same(this.sel, sq) && (this.mode === 'plan' || !!lost);
        tiles.push({ sq, tap, sel, hint: !!hintSq && same(hintSq, sq), lost: !!lost && same(lost, sq), label: this.tileLabel(sq, tap, sel), cue });
      }
    }
    this.scene.updateTiles(tiles);

    // Signposts, the arrow buttons and the fan.
    const editing = this.sel && this.canEdit(this.sel) && this.screen === 'play' ? this.sel : null;
    const petals: PetalView[] = editing
      ? waysFrom(pond, editing).map((dir) => {
          const on = this.signs.get(key(editing)) === dir;
          return {
            dir,
            on,
            hint: !!signHintNow && signHintNow.kind !== 'done' && same(signHintNow.sq, editing) && signHintNow.dir === dir,
            label: say(on ? 'petalOn' : 'petal', { dir: dirWord(dir) }),
          };
        })
      : [];
    this.scene.drawPetals(editing, petals);
    this.scene.drawSigns(this.signs, editing, this.pop, this.duck);
    this.pop = null;
    this.duck = null;
    let fan: { sq: Square; dir: Dir } | null = null;
    if (steerLevel) {
      if (this.aim && !this.won && !this.splash) fan = { sq: this.bobo, dir: this.aim };
    } else if (editing) {
      const dir = this.signs.get(key(editing));
      if (dir) fan = { sq: editing, dir };
    }
    this.scene.drawFan(fan?.sq ?? null, fan?.dir ?? null);
    this.scene.drawPointer(steerTarget ? neighbour(this.bobo, steerTarget.dir) : null);
    if (!this.spinning) this.panel.show(fan);

    this.renderSlot(signHintNow, steerTarget);
  }

  private renderCounter(): void {
    if (this.level.kind === 'steer') {
      setText(this.counterLabel, 'steps');
      this.count.textContent = String(this.steps);
      this.counter.setAttribute('aria-label', `${say('steps')}: ${this.steps}`);
      return;
    }
    const run = this.run;
    const done = this.mode === 'done';
    const n = run ? run.chicks.filter((c) => (done ? c.state === 'home' : c.state === 'ice')).length : 10;
    setText(this.counterLabel, done ? 'home' : 'onIce');
    this.count.textContent = String(n);
    this.counter.setAttribute('aria-label', `${say(done ? 'home' : 'onIce')}: ${n}`);
  }

  private renderDock(): void {
    const steerLevel = this.level.kind === 'steer';
    const setButton = (node: HTMLButtonElement, iconMarkup: string, label: StringKey) => {
      const ic = node.querySelector('.ic');
      if (ic && ic.getAttribute('data-icon') !== iconMarkup.length.toString() + label) {
        ic.setAttribute('data-icon', iconMarkup.length.toString() + label);
        setArt(ic, iconMarkup);
      }
      const words = node.querySelector('.lbl');
      if (words) words.textContent = say(label);
      node.setAttribute('aria-label', say(label));
    };
    // Left: Restart on level 1, Clear on the signpost levels.
    if (steerLevel) {
      setButton(this.leftButton, icons.restart, 'restart');
      this.leftButton.disabled = this.spinning || (this.steps === 0 && !this.won && !this.splash);
    } else {
      setButton(this.leftButton, icons.erase, 'clear');
      this.leftButton.disabled = this.mode !== 'plan' || this.signs.size === 0;
    }
    // Go.
    const go = this.goButton;
    go.classList.remove('dim', 'ready', 'soft');
    go.disabled = false;
    if (steerLevel) {
      setButton(go, icons.steps, 'go');
      go.disabled = this.steerBusy();
      if (!this.aim) go.classList.add('dim');
      else if (!this.spinning) go.classList.add('ready');
    } else if (this.mode === 'run') {
      setButton(go, this.fast ? icons.slow : icons.fast, this.fast ? 'slower' : 'faster');
      go.classList.add('soft');
    } else if (this.mode === 'done') {
      setButton(go, icons.restart, 'again');
    } else {
      setButton(go, icons.steps, 'go');
      const ok = this.signs.has(key(this.level.pond.start));
      if (!ok) go.classList.add('dim');
      else if (this.hint !== 1 && !this.intro) go.classList.add('ready');
    }
    if (this.screen === 'map') go.disabled = true;
    // Hint.
    const hintWorks = steerLevel ? !this.steerBusy() : this.mode === 'plan';
    this.hintButton.disabled = !hintWorks;
    this.hintButton.classList.toggle('is-active', this.hint > 0 && hintWorks);
    this.hintButton.setAttribute('aria-pressed', String(this.hint > 0 && hintWorks));
    const hintWords = this.hintButton.querySelector('.lbl');
    if (hintWords) hintWords.textContent = say('hint');
    this.hintButton.setAttribute('aria-label', say('hint'));
  }

  private tileLabel(sq: Square, tap: boolean, sel: boolean): string {
    const pond = this.level.pond;
    const sep = say('sep');
    let text = say('tileLbl', { r: sq[1] + 1, c: sq[0] + 1 });
    const cell = cellOf(pond, sq);
    if (cell === 'rock') return text + say('stRock');
    if (cell === 'water') text += say('stWater');
    else if (cell === 'fish') text += say('stFish');
    else {
      text += say('stIce');
      if (this.level.kind === 'signposts') {
        const dir = this.signs.get(key(sq));
        text += sep + (dir ? say('stSign', { dir: dirWord(dir) }) : say('stNoSign'));
      }
    }
    if (this.level.kind === 'steer') {
      if (same(sq, this.bobo)) text += sep + say('stBobo');
      else if (tap) text += sep + say('stCan');
    }
    if (sel) text += sep + say('stPicked');
    return text;
  }

  private renderSlot(signHintNow: SignHint | null, steerTarget: ReturnType<typeof steerHint> | null): void {
    let stamp = '';
    let build: (() => HTMLElement) | null = null;
    const cap = (k: StringKey, vars: Vars | undefined, icon: Parameters<typeof caption>[2], tone: CaptionTone = '') => {
      stamp = `cap:${k}:${JSON.stringify(vars ?? {})}:${tone}`;
      build = () => caption(k, vars, icon, tone);
    };
    const hintOf = (k: StringKey, vars?: Vars) => {
      stamp = `hint:${k}:${JSON.stringify(vars ?? {})}`;
      build = () => hintCard(k, vars);
    };
    const ice = this.level.ice;
    if (this.screen === 'map') stamp = 'map';
    else if (this.level.kind === 'steer') {
      const next = nextLevel(this.level);
      if (this.won) {
        stamp = `won:${this.steps}`;
        build = () => tutorialWinCard(this.steps, next !== null);
      } else if (this.splash) {
        const slid = this.splash.slid;
        stamp = `splash:${slid}`;
        build = () => splashCard(slid, chances(ice));
      } else if (this.hint === 1) {
        hintOf(steerHint(this.level, this.bobo).longWay ? 'hint1L1Long' : 'hint1L1');
      } else if (this.hint === 2 && steerTarget) {
        const k: StringKey = { fish: 'hint2Fish', long: 'hint2LongL1', risky: 'hint2Risky', safe: 'hint2Safe' }[steerTarget.why] as StringKey;
        hintOf(k, { dir: dirWord(steerTarget.dir), ...chances(ice) });
      } else if (this.aim) {
        const v = verdict(this.level, this.bobo, this.aim);
        cap(VERDICT_KEY[v], { Dir: DirWord(this.aim), ...chances(ice) }, VERDICT_ICON[v], `v-${v}` as CaptionTone);
      } else if (this.steerNote?.kind === 'slid') cap('l1Slid', chances(ice), 'whoosh', 'slid');
      else if (this.steerNote?.kind === 'bump') cap('l1Bump', { thing: say(this.steerNote.thing === 'rock' ? 'thingRock' : 'thingBank') }, 'flake');
      else if (this.steps > 0) cap('l1Next', undefined, 'tap');
      else cap('l1Start', undefined, 'tap');
    } else if (this.mode === 'done' && this.result) {
      const result = this.result;
      const tired = this.run ? this.run.chicks.filter((c) => c.state === 'tired').length : 0;
      const next = nextLevel(this.level);
      stamp = `result:${JSON.stringify(result)}:${tired}`;
      build = () => resultCard(result, tired, next !== null);
    } else if (this.mode === 'run') {
      if (this.run?.lost) cap('capLost', undefined, 'q', 'lost');
      else cap('capRun', undefined, 'flake');
    } else if (this.intro) {
      stamp = 'intro';
      build = introCard;
    } else if (this.hint === 1) hintOf('hint1');
    else if (this.hint === 2 && signHintNow) {
      const k: StringKey = { missing: 'hint2Missing', long: 'hint2Long', better: 'hint2Better', done: 'hint2Done' }[signHintNow.kind] as StringKey;
      hintOf(k, signHintNow.kind === 'done' ? undefined : { dir: dirWord(signHintNow.dir) });
    } else if (this.note) cap(this.note, undefined, 'sign');
    else if (this.opening && this.level.id === 3) cap('capL3', chances(ice), 'flake');
    else if (this.opening && this.level.id === 4) cap('capL4', undefined, 'flake');
    else if (this.sel && !this.signs.has(key(this.sel))) cap('capPick', undefined, 'sign');
    else if (this.signs.size === 0) cap('capPlan', undefined, 'tap');
    else cap('capMore', undefined, 'sign');
    stamp = `${getLang()}:${this.level.id}:${stamp}`;
    if (stamp === this.slotKey) return;
    this.slotKey = stamp;
    const made = build as (() => HTMLElement) | null;
    this.slot.replaceChildren(...(made ? [made()] : []));
  }

  private announce(text: string): void {
    this.liveRegion.textContent = '';
    window.setTimeout(() => (this.liveRegion.textContent = text), 30);
  }
}
