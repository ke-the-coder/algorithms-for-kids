/**
 * The game: what the child has done, what each tap means, and keeping the
 * room, the board, the top bar, the dock, the side column and the map in step
 * with it.
 *
 * The rules, the checking, Try every way, the hints and the map's numbers are
 * in logic/; the drawing is in scene.ts, panel.ts, cards.ts and mapView.ts.
 */
import { button, el, fragment, setArt } from '@shared/dom';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '@shared/fullscreen';
import { getLang, onLangChange, setLang, type Lang, type Vars } from '@shared/i18n';
import { ms, motion, wait, watchMotionPreference } from '@shared/motion';
import type { Face, Pose } from '../art/characters';
import { icons, type IconName } from '../art/icons';
import { PIECE_VIEWBOX, logoArt, pieceIcon } from '../art/parts';
import { PAGE_DEFS, mimiPlace } from '../art/rooms';
import {
  cap,
  lampName,
  pieceName,
  raw,
  say,
  setText,
  spotName,
  switchName,
  wayWords,
  wrongLine,
  type StringKey,
} from '../i18n';
import { patternOf } from '../logic/circuits';
import { firstAsk, secondAsk } from '../logic/hints';
import { levelById, nextLevel } from '../logic/levels';
import {
  count,
  flip,
  isComplete,
  lampsNow,
  powerNow,
  rightNow,
  setPiece,
  showWay,
  startPlay,
  tryEveryWay,
  undo,
  wayNow,
  works,
  type Play,
} from '../logic/play';
import { loadProgress, recordStars, saveProgress, type Progress } from '../logic/progress';
import { resultOf, type Result } from '../logic/result';
import { fits, lampNumber, spotById, ways } from '../logic/rules';
import type { Level, Piece } from '../logic/types';
import { Sound } from './audio';
import { caption, hintCard, openingCard, resultCard, type CaptionTone } from './cards';
import { MapView } from './mapView';
import { Panel } from './panel';
import { POWER_STEP, Scene, type MimiView, type ViewMode } from './scene';
import { setSvg, svgEl, svgPicture } from './svg';

type Mode = 'build' | 'test' | 'done';

const portraitQuery = matchMedia('(max-aspect-ratio: 4/5)');
const shortQuery = matchMedia('(max-height: 560px) and (min-aspect-ratio: 3/2)');

/** Where the side column starts, in scene units: just past the wiring board. */
const SIDE_X = 808;

const PICK_KEYS: Readonly<Record<string, Piece>> = { a: 'AND', o: 'OR', n: 'NOT', x: 'XOR' };

/** Pieces new on a level, tagged until first placed. */
const NEW_ON: Readonly<Record<number, Piece>> = { 3: 'NOT', 5: 'XOR' };

export class Game {
  private readonly root = el('main', 'game', { 'data-screen': 'play', 'data-mode': 'build' });
  private readonly sound = new Sound();
  private readonly scene: Scene;
  private readonly panel: Panel;
  private readonly mapView: MapView;
  private progress: Progress = loadProgress();
  private level: Level = levelById(this.progress.reached);
  private play: Play = startPlay(this.level);
  private mode: Mode = 'build';
  private screen: 'play' | 'map' = 'play';
  private viewMode: ViewMode = 'wide';
  private usingKeys = false;
  private slotKey = '';
  /** Bumped whenever what is under way (a run, an ending, the reveal) should stop. */
  private gen = 0;

  private pick: Piece | null = null;
  private hint: 0 | 1 | 2 = 0;
  private flash: { key: StringKey; vars?: Vars } | null = null;
  private opening = false;
  private revealing = false;
  private testK = 0;
  /** The input flipped last, and whether a whole way was set at once: they say where Mimi stands. */
  private last: number | null = null;
  private byWay = false;
  private ending = false;
  private yawn = false;
  private cardReady = false;
  private result: Result | null = null;
  private placed = new Set<Piece>();

  // The top bar.
  private readonly heading = el('h1');
  private readonly levelLabel = el('span', 'lvl');
  private readonly counter = el('div', 'counter', { role: 'status' });
  private readonly counterLabel = el('span', 'lbl');
  private readonly count = el('b');
  private readonly langButtons: HTMLButtonElement[];
  private readonly langGroup = el('div', 'langs', { role: 'group' });
  private readonly muteButton = button('toy roundbtn', 'mute');
  private readonly fullButton = button('toy roundbtn', 'fullscreen', { hidden: true });
  // The dock.
  private readonly undoButton = button('toy sq', 'undo');
  private readonly goButton = button('toy go', 'go');
  private readonly hintButton = button('toy sq hint', 'hint');
  private readonly backButton = button('toy pill primary', 'mapBack');
  // The side column and the words read out by screen readers.
  private readonly stage = el('section', 'stagewrap');
  private readonly slot = el('div', 'slot');
  private readonly side = el('div', 'side');
  /** The compact wish card, once a level needed it on this screen: it stays until the level or the screen changes. */
  private compactKept = false;
  private readonly liveRegion = el('div', 'sr-only', { 'aria-live': 'polite' });

  constructor(private readonly host: HTMLElement) {
    this.scene = new Scene((id) => this.onHit(id));
    this.panel = new Panel({ row: (way) => this.setRow(way), pick: (piece) => this.pickPiece(piece) });
    this.mapView = new MapView(() => this.sound.play('tap'));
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
    watchMotionPreference(() => this.render());
    onLangChange(() => this.applyLang());
    if (canFullscreen()) {
      this.showFullscreen();
      onFullscreenChange(() => this.showFullscreen());
    }
    this.applyLang();
    this.layout();
    this.enterLevel(this.level, true);
  }

  // ------------------------------------------------------------------ building the page

  private build(): void {
    // The gradients every drawing shares, once for the whole page.
    const defs = svgEl('svg', { class: 'page-defs', 'aria-hidden': 'true', focusable: 'false', width: 0, height: 0 });
    const inner = svgEl('defs');
    setSvg(inner, PAGE_DEFS);
    defs.append(inner);

    const hud = el('header', 'hud');
    const brand = el('div', 'brand');
    const logo = el('span', 'logo', { 'aria-hidden': 'true' });
    logo.append(svgPicture('', '0 0 48 48', logoArt()));
    brand.append(logo, this.heading, this.levelLabel);
    this.counter.append(svgPicture('pic', PIECE_VIEWBOX, pieceIcon('OR')), this.counterLabel, this.count);
    this.langGroup.append(...this.langButtons);
    const tools = el('div', 'tools');
    tools.append(this.langGroup, this.muteButton, this.fullButton);
    hud.append(brand, this.counter, tools);

    const sceneBox = el('div', 'scenebox');
    sceneBox.append(this.scene.svg);
    this.side.append(this.slot, this.panel.element);
    this.slot.setAttribute('aria-live', 'off');
    this.stage.append(sceneBox, this.mapView.element, this.side);

    const dock = el('footer', 'dock');
    const dockGame = el('div', 'dock-game');
    const left = el('div', 'grp');
    const right = el('div', 'grp right');
    this.undoButton.append(fragment(icons.undo), el('span', 'lbl'));
    this.hintButton.append(fragment(icons.bulb), el('span', 'lbl'));
    this.goButton.append(fragment(icons.flash), el('span', 'lbl'));
    left.append(this.undoButton);
    right.append(this.hintButton);
    const mid = el('div', 'mid');
    mid.append(this.goButton);
    dockGame.append(left, mid, right);
    const mapDock = el('div', 'dock-map');
    this.backButton.append(fragment(icons.back), el('span'));
    mapDock.append(this.mapView.legend, this.backButton);
    dock.append(dockGame, mapDock);

    this.root.append(defs, hud, this.stage, dock, this.liveRegion);
    this.host.prepend(this.root);
  }

  private wire(): void {
    this.undoButton.addEventListener('click', () => this.undoChange());
    this.goButton.addEventListener('click', () => void this.tryAll());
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

  private enterLevel(level: Level, fresh: boolean): void {
    this.gen += 1;
    this.level = level;
    this.play = startPlay(level);
    this.mode = 'build';
    this.screen = 'play';
    this.mapView.hide();
    this.pick = null;
    this.hint = 0;
    this.flash = null;
    this.last = null;
    this.byWay = false;
    this.ending = false;
    this.yawn = false;
    this.cardReady = false;
    this.result = null;
    this.revealing = false;
    this.opening = fresh;
    this.scene.setLevel(level);
    this.scene.setConfetti(false);
    this.panel.setLevel(level);
    this.slotKey = '';
    this.root.dataset.level = String(level.id);
    this.root.dataset.ways = String(ways(level).length);
    setText(this.levelLabel, `level${level.id}` as StringKey);
    this.scene.setTitle(this.sceneDescription());
    this.compactKept = false;
    this.render();
    this.layout();
    if (fresh && level.pieces.includes('XOR') && !motion.calm) void this.reveal();
    else this.focusStart();
  }

  /** Before level 5: the bedtime circuit becomes one gold piece, which drops into the toolbox. */
  private async reveal(): Promise<void> {
    const gen = this.gen;
    this.revealing = true;
    this.opening = false;
    this.render();
    await wait(400);
    if (gen !== this.gen) return;
    window.setTimeout(() => gen === this.gen && this.sound.play('sparkle'), 2300);
    this.announce(say('sayReveal'));
    await this.scene.reveal(this.panel.pieceRect('XOR'), getLang() === 'zh');
    if (gen !== this.gen) return;
    this.revealing = false;
    this.opening = true;
    this.sound.play('snap');
    this.render();
    this.focusStart();
  }

  private sceneDescription(): string {
    const level = this.level;
    const rounds = level.spots.filter((s) => s.shape === 'round').length;
    const n = level.spots.length;
    const spots = n === 1 ? say('spots1') : rounds ? say('spotsRound', { n, r: rounds }) : say('spotsN', { n });
    const names = level.pieces.map(pieceName);
    const zh = getLang() === 'zh';
    const pieces = names.length > 1 ? `${names.slice(0, -1).join(zh ? '、' : ', ')}${zh ? '' : ' '}${say('and')}${zh ? '' : ' '}${names[names.length - 1]}` : names[0];
    return `${say(`room${level.id}` as StringKey)} ${say('sceneBoard', { spots, lamp: lampName(level), pieces })}`;
  }

  // ------------------------------------------------------------------ what a tap means

  /** The board can't change while a run is going, during the reveal, or once the level works. */
  private busy(): boolean {
    return this.mode !== 'build' || this.revealing || this.screen !== 'play';
  }

  private onHit(id: string): void {
    if (id.startsWith('sw')) this.flipInput(Number(id.slice(2)));
    else this.tapSpot(id);
  }

  private pickPiece(piece: Piece): void {
    if (this.busy() || !this.level.pieces.includes(piece)) return;
    this.opening = false;
    this.flash = null;
    if (this.pick === piece) {
      this.pick = null;
      this.sound.play('putBack');
      this.announce(say('sayPutBack', { piece: pieceName(piece) }));
    } else {
      this.pick = piece;
      this.sound.play('pick');
      const spots = this.level.spots.filter((s) => fits(s, piece));
      const round = spots[0]?.shape === 'round';
      const fitsKey: StringKey = round ? (spots.length > 1 ? 'fitsRoundN' : 'fitsRound1') : spots.length > 1 ? 'fitsSquareN' : 'fitsSquare1';
      this.announce(say('sayPick', { meaning: say(`mean${piece}` as StringKey), fits: say(fitsKey) }));
    }
    this.render();
  }

  private tapSpot(id: string): void {
    if (this.busy()) return;
    this.opening = false;
    this.flash = null;
    const level = this.level;
    const spot = spotById(level, id);
    const rounds = level.spots.filter((s) => s.shape === 'round').length;
    const before = this.play;
    if (this.pick) {
      const piece = this.pick;
      if (!fits(spot, piece)) {
        this.flash = { key: piece === 'NOT' ? (rounds > 1 ? 'capNoFitNOTs' : 'capNoFitNOT') : rounds > 1 ? 'capNoFit2s' : 'capNoFit2' };
        this.scene.shake(id);
        this.sound.play('bonk');
        this.announce(say(this.flash.key));
        this.render();
        return;
      }
      this.play = setPiece(this.play, id, piece);
      this.pick = null;
      if (this.play !== before) {
        this.placed.add(piece);
        this.scene.flyIn(id, piece, this.panel.pieceRect(piece));
        window.setTimeout(() => this.sound.play('snap'), motion.calm ? 0 : 240);
        this.announce(say('sayPlace', { piece: pieceName(piece), spot: spotName(level, id) }));
      } else this.sound.play('putBack');
    } else if (this.play.board[id]) {
      const piece = this.play.board[id] as Piece;
      this.play = setPiece(this.play, id, null);
      this.scene.flyOut(id, piece, this.panel.pieceRect(piece));
      this.sound.play('pop');
      this.announce(say('sayTakeOut', { piece: pieceName(piece), spot: spotName(level, id) }));
    } else {
      this.flash = { key: 'capPickFirst' };
      this.sound.play('bonk');
      this.announce(say('capPickFirst'));
      this.render();
      return;
    }
    this.hint = 0;
    this.afterChange(before, true);
  }

  private undoChange(): void {
    if (this.busy() || !this.play.changes.length) return;
    this.opening = false;
    const before = this.play;
    const change = before.changes[before.changes.length - 1];
    this.play = undo(this.play);
    this.pick = null;
    this.hint = 0;
    this.flash = null;
    this.sound.play('undo');
    const what = change.from ? pieceName(change.from) : say('sayEmpty');
    this.announce(say('sayUndo', { Spot: cap(spotName(this.level, change.spot)), what }));
    this.afterChange(before, true);
  }

  private flipInput(index: number): void {
    if (this.busy() || index >= this.level.inputs.length) return;
    this.opening = false;
    const before = this.play;
    this.play = flip(this.play, index);
    this.last = index;
    this.byWay = false;
    this.hint = 0;
    this.flash = null;
    const on = !!this.play.switches[index];
    this.sound.play(on ? 'swOn' : 'swOff');
    this.roomSound(index, on);
    const input = this.level.inputs[index];
    this.announce(
      `${say('sayFlip', { sw: switchName(input.id), onoff: say(on ? 'on' : 'off'), way: this.wayText(this.play.switches) })} ${this.lampSentence()}`.trim(),
    );
    this.afterChange(before, false);
  }

  private setRow(way: number): void {
    if (this.busy()) return;
    this.opening = false;
    const before = this.play;
    this.setWay(way);
    this.hint = 0;
    this.flash = null;
    this.announce(`${say('sayRow', { way: this.wayText(this.play.switches) })} ${this.lampSentence()}`.trim());
    this.afterChange(before, false);
  }

  /** Sets every switch to one way, with the clicks and the room's sounds for the ones that change. */
  private setWay(way: number): void {
    const before = this.play.switches;
    this.play = showWay(this.play, way);
    const changed = this.play.switches.map((v, k) => v !== before[k]).indexOf(true);
    if (changed >= 0) {
      this.last = changed;
      const on = !!this.play.switches[changed];
      this.sound.play(on ? 'swOn' : 'swOff');
      this.roomSound(changed, on);
    }
    this.byWay = true;
  }

  private roomSound(index: number, on: boolean): void {
    const room = this.level.room;
    if (room === 'cupboard') this.sound.play('cupboard');
    else if (room === 'nursery' && index === 1) this.sound.play('coo');
    else if (room === 'kitchen' && on) window.setTimeout(() => this.sound.play('plop'), motion.calm ? 0 : 260);
    else if (room === 'porch' && index === 1) this.sound.play('steps');
  }

  /** After the board or the switches changed: power, the lamp, Mimi's reaction, and whether it works now. */
  private afterChange(before: Play, boardChanged: boolean): void {
    const lampsBefore = lampsNow(before);
    const lampsAfter = lampsNow(this.play);
    const powerChanged = JSON.stringify(powerNow(before).at) !== JSON.stringify(powerNow(this.play).at);
    if (powerChanged && Object.values(this.play.board).some(Boolean)) {
      const depth = this.level.spots.length + 1;
      this.sound.hum((depth * POWER_STEP) / 1000);
    }
    const lit = lampsAfter?.some((on, k) => on && !(lampsBefore?.[k] ?? false));
    if (lit) window.setTimeout(() => this.sound.play('ting'), motion.calm ? 0 : this.level.spots.length * POWER_STEP + 80);
    const right = rightNow(this.play);
    if (right !== null) {
      const sameWay = before.switches.every((v, k) => v === this.play.switches[k]);
      if (!boardChanged || !sameWay || rightNow(before) !== right) this.scene.hop(right ? 'happy' : 'oops');
    }
    if (boardChanged && isComplete(this.play)) this.announce(this.lampSentence(), true);
    this.render();
    if (works(this.play)) void this.win(false);
  }

  // ------------------------------------------------------------------ Try every way

  private async tryAll(): Promise<void> {
    if (this.busy()) return;
    this.opening = false;
    if (!isComplete(this.play)) {
      this.flash = { key: 'capFill' };
      this.hint = 0;
      this.sound.play('bonk');
      this.announce(say('capFill'));
      this.render();
      return;
    }
    const run = tryEveryWay(this.play);
    if (!run) return;
    this.mode = 'test';
    this.pick = null;
    this.hint = 0;
    this.flash = null;
    this.gen += 1;
    const gen = this.gen;
    const all = ways(this.level);
    const pace = this.level.tryPace * 1000;
    for (const k of run.visits) {
      this.testK = k;
      const before = this.play;
      this.setWay(k);
      this.sound.play('tick');
      this.render();
      const right = rightNow(this.play);
      const lit = lampsNow(this.play)?.some((on, j) => on && !(lampsNow(before)?.[j] ?? false));
      if (lit) window.setTimeout(() => gen === this.gen && this.sound.play('ting'), motion.calm ? 0 : 160);
      window.setTimeout(() => {
        if (gen !== this.gen) return;
        this.sound.play(right ? 'chime' : 'uhoh');
        this.scene.hop(right ? 'happy' : 'oops');
      }, Math.min(pace * 0.4, 320));
      this.announce(`${say('sayTryWay', { k: k + 1, n: all.length, way: this.wayText(all[k]) })} ${this.lampSentence()}`);
      await wait(pace);
      if (gen !== this.gen) return;
    }
    await wait(200);
    if (gen !== this.gen) return;
    this.mode = 'build';
    this.setWay(run.end);
    if (!run.wrong.length) {
      this.announce(say('sayTryAll', { n: all.length }));
      this.render();
      void this.win(true);
      return;
    }
    const r = all.length - run.wrong.length;
    const wrong = run.wrong.map((w) => this.wayText(all[w])).join(say('waySep'));
    this.announce(say(r === 1 ? 'sayTryDone1' : 'sayTryDone', { n: all.length, r, wrong }));
    this.scene.hop('oops');
    this.sound.play('uhoh');
    this.render();
  }

  // ------------------------------------------------------------------ it works

  private async win(viaTry: boolean): Promise<void> {
    if (this.mode === 'done') return;
    this.gen += 1;
    const gen = this.gen;
    this.mode = 'done';
    this.pick = null;
    this.hint = 0;
    this.flash = null;
    this.cardReady = false;
    const level = this.level;
    this.result = resultOf(level, count(this.play));
    const recorded = recordStars(this.progress, level, this.result.stars);
    this.progress = recorded.progress;
    saveProgress(this.progress);
    this.render();
    const later = async (time: number) => {
      await wait(ms(time));
      return gen === this.gen;
    };
    // After a win by hand, the switches go to the level's happiest way, so the room's ending fits.
    if (!viaTry && wayNow(this.play) !== level.happyWay) {
      if (!(await later(700))) return;
      this.setWay(level.happyWay);
      this.render();
    }
    if (!(await later(650))) return;
    switch (level.room) {
      case 'porch':
        this.sound.play('creak');
        break;
      case 'nursery':
        this.yawn = true;
        this.render();
        this.sound.play('yawn');
        if (!(await later(1100))) return;
        this.yawn = false;
        break;
      case 'bedroom':
        this.sound.play('yawn');
        break;
      case 'kitchen':
        break;
      default:
        this.sound.play('cupboard');
    }
    this.ending = true;
    this.render();
    if (level.room === 'kitchen') {
      // Mimi eats the cheese; the plates are empty again and the lamps go out.
      if (!(await later(1100))) return;
      this.setWay(0);
      this.render();
    }
    this.sound.play('win');
    this.scene.setConfetti(true);
    if (!(await later(1100))) return;
    this.cardReady = true;
    this.render();
    this.sound.stars(this.result.stars);
    const r = this.result;
    this.announce(
      `${say('sayResult', { title: say(`res${level.id}` as StringKey), mine: this.piecesText(r.mine), f: r.fewest })} ${say('sayStars', { n: r.stars })}${recorded.unlockedNext ? ` ${say('sayUnlocked')}` : ''}`,
    );
    this.focusCard();
  }

  private piecesText(n: number): string {
    return n === 1 ? say('piece1') : say('pieceN', { n });
  }

  private cardAction(act: string): void {
    this.sound.play('blip');
    if (act === 'letsGo') {
      this.opening = false;
      this.render();
      if (this.usingKeys) this.scene.focusHit('sw0');
    } else if (act === 'again') this.enterLevel(this.level, false);
    else if (act === 'next') {
      const next = nextLevel(this.level);
      if (next) this.enterLevel(next, true);
    } else if (act === 'seeMap') this.openMap();
  }

  // ------------------------------------------------------------------ hints

  private askHint(): void {
    if (this.busy()) return;
    this.opening = false;
    const first = firstAsk(this.level, this.play.board);
    let next = ((this.hint + 1) % 3) as 0 | 1 | 2;
    if (first.kind === 'ok' && next === 2) next = 0;
    this.hint = next;
    this.flash = null;
    if (next) {
      this.sound.play('hint');
      const content = this.hintContent();
      if (content) this.announce(say(content.key, content.vars));
    } else this.announce(say('sayHintOff'));
    this.render();
  }

  private hintContent(): { key: StringKey; vars?: Vars } | null {
    if (!this.hint) return null;
    const level = this.level;
    const first = firstAsk(level, this.play.board);
    if (this.hint === 2 && first.kind !== 'ok') {
      const fix = secondAsk(level, this.play.board);
      return fix ? { key: `h_${level.id}_${fix.spot}` as StringKey } : null;
    }
    if (first.kind === 'fill') return { key: 'hintFill' };
    if (first.kind === 'ok') return { key: 'hintOk' };
    const way = ways(level)[first.way];
    const looking = wayNow(this.play) === first.way;
    const want = level.wish[first.way];
    if (level.lamps.length === 2) return { key: looking ? 'hint1nLook' : 'hint1n', vars: { way: wayWords(level, way), want: lampNumber(level, want) } };
    return { key: looking ? 'hint1Look' : 'hint1', vars: { way: wayWords(level, way), lamp: lampName(level), want: raw(want[0] ? 'lit' : 'unlit') } };
  }

  // ------------------------------------------------------------------ the map

  private openMap(): void {
    if (this.mode !== 'done') return;
    this.screen = 'map';
    this.mapView.show(this.level, this.play.tries);
    this.sound.play('open');
    this.announce(say('sayMap'));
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
    if (this.usingKeys) window.requestAnimationFrame(() => this.slot.querySelector<HTMLElement>('[data-act="seeMap"]')?.focus({ preventScroll: true }));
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
    // Nothing has focus yet (the page just opened): Enter or Space presses the card's main button, such as Let's go!
    if ((event.key === 'Enter' || event.key === ' ') && (event.target === document.body || event.target === this.host)) {
      const primary = this.screen === 'play' ? this.slot.querySelector<HTMLButtonElement>('.toy.primary') : null;
      if (primary) {
        event.preventDefault();
        primary.focus({ preventScroll: true });
        primary.click();
        return;
      }
    }
    if (this.screen === 'map') {
      if (event.key === 'ArrowLeft') this.mapView.go(this.mapView.stepNow - 1);
      else if (event.key === 'ArrowRight') this.mapView.go(this.mapView.stepNow + 1);
      else if (event.key === 'Home') this.mapView.home();
      else if (event.key === 'End') this.mapView.end();
      else return;
      event.preventDefault();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.tagName === 'INPUT') return;
    const k = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (k === '1' || k === '2' || k === '3') {
      const index = Number(k) - 1;
      if (index < this.level.inputs.length) {
        event.preventDefault();
        this.flipInput(index);
      }
    } else if (k === 'ArrowUp' || k === 'ArrowDown') {
      if (this.busy()) return;
      event.preventDefault();
      const n = ways(this.level).length;
      const now = wayNow(this.play);
      const next = (now + (k === 'ArrowDown' ? 1 : -1) + n) % n;
      this.setRow(next);
      if (target?.closest('.wrow')) this.panel.focusRow(next);
    } else if (PICK_KEYS[k] && this.level.pieces.includes(PICK_KEYS[k])) {
      event.preventDefault();
      this.pickPiece(PICK_KEYS[k]);
    } else if (k === 't') {
      event.preventDefault();
      void this.tryAll();
    } else if (k === 'u' || k === 'Backspace') {
      event.preventDefault();
      this.undoChange();
    } else if (k === 'h') {
      event.preventDefault();
      this.askHint();
    }
  }

  private escape(): void {
    if (this.screen === 'map') {
      this.closeMap();
      return;
    }
    if (this.pick) {
      this.announce(say('sayPutBack', { piece: pieceName(this.pick) }));
      this.pick = null;
      this.sound.play('putBack');
    } else if (this.hint) {
      this.hint = 0;
      this.announce(say('sayHintOff'));
    } else if (this.flash) this.flash = null;
    else if (this.opening) this.opening = false;
    this.render();
  }

  private focusStart(): void {
    if (!this.usingKeys) return;
    window.requestAnimationFrame(() => {
      const target = this.slot.querySelector<HTMLElement>('button');
      if (target) target.focus({ preventScroll: true });
      else this.scene.focusHit('sw0');
    });
  }

  private focusCard(): void {
    if (!this.usingKeys) return;
    window.requestAnimationFrame(() => this.slot.querySelector<HTMLElement>('.toy.primary')?.focus({ preventScroll: true }));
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
    setText(this.levelLabel, `level${this.level.id}` as StringKey);
    this.langGroup.setAttribute('aria-label', say('langGroup'));
    for (const node of this.langButtons) node.setAttribute('aria-pressed', String(node.dataset.lang === lang));
    const words = this.backButton.querySelector('span');
    if (words) words.textContent = say('back');
    this.showMute();
    if (!this.fullButton.hidden) this.showFullscreen();
    this.scene.setTitle(this.sceneDescription());
    if (this.screen === 'map') this.mapView.draw();
    this.slotKey = '';
    this.compactKept = false;
    this.render();
    window.requestAnimationFrame(() => this.placeSide());
  }

  // ------------------------------------------------------------------ layout

  private layout(): void {
    const mode: ViewMode = portraitQuery.matches ? 'portrait' : shortQuery.matches ? 'short' : 'wide';
    this.viewMode = mode;
    this.scene.setMode(mode);
    this.root.dataset.view = mode;
    this.host.dataset.hud = mode === 'portrait' ? 'port' : '';
    this.compactKept = false;
    this.placeSide();
    this.fitSide();
    window.requestAnimationFrame(() => {
      this.placeSide();
      this.fitSide();
    });
  }

  /**
   * Phones in landscape always get the compact wish card. On other wide screens it comes in when Mimi's message and
   * the full card would not both fit in the column, and stays for the rest of the level, so the card does not change
   * shape back and forth as the messages change.
   */
  private fitSide(): void {
    const classes = this.root.classList;
    if (this.viewMode !== 'wide') {
      classes.toggle('compact', this.viewMode === 'short');
      return;
    }
    if (this.compactKept) {
      classes.add('compact');
      return;
    }
    classes.remove('compact');
    const card = this.panel.element;
    if (!card.offsetHeight) return;
    const message = (this.slot.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
    const gap = parseFloat(getComputedStyle(this.side).rowGap) || 0;
    if (message + (message ? gap : 0) + card.offsetHeight > this.side.clientHeight) {
      classes.add('compact');
      this.compactKept = true;
    }
  }

  /** On tablets and laptops the side column starts just past the wiring board. */
  private placeSide(): void {
    if (this.viewMode !== 'wide') {
      this.root.style.removeProperty('--sideL');
      return;
    }
    const x = this.scene.screenX(SIDE_X);
    if (x === null) return;
    const left = Math.round(x - this.stage.getBoundingClientRect().left);
    this.root.style.setProperty('--sideL', `${left}px`);
  }

  // ------------------------------------------------------------------ keeping the screen in step

  private wayText(way: readonly boolean[]): string {
    return wayWords(this.level, way).replace(/\|/g, '');
  }

  /** What the lamp did, for screen readers: only once the circuit is complete. */
  private lampSentence(): string {
    const level = this.level;
    const lamps = lampsNow(this.play);
    if (!lamps) return '';
    const want = level.wish[wayNow(this.play)];
    const right = rightNow(this.play);
    if (level.lamps.length === 2) {
      const n = lampNumber(level, lamps);
      return right ? say('sayRight5', { n }) : say('sayWrong5', { n, m: lampNumber(level, want) });
    }
    const Lamp = cap(lampName(level));
    const lit = say(lamps[0] ? 'lit' : 'unlit');
    return right ? say('sayRight', { Lamp, lit }) : say('sayWrong', { Lamp, lit, want: say(want[0] ? 'lit' : 'unlit') });
  }

  private mimiView(): MimiView {
    const level = this.level;
    const lamps = lampsNow(this.play);
    const right = rightNow(this.play);
    const place = mimiPlace(level, this.last, wayNow(this.play), this.byWay, this.ending);
    let face: Face = '';
    let pose: Pose = 'stand';
    let held: MimiView['held'] = level.room === 'nursery' && !this.play.switches[1] ? 'peanut' : null;
    let bubble: MimiView['bubble'] = null;
    let sleep = false;
    if (right === true) {
      face = 'happy';
      if (level.room === 'bedroom' && place === 'bed' && lamps && !lamps[0]) {
        face = 'sleep';
        sleep = true;
      } else if (this.mode === 'done') pose = 'cheer';
    } else if (right === false && lamps) {
      face = 'oops';
      bubble = level.lamps.length === 2 ? { kind: 'num', text: String(lampNumber(level, lamps)) } : { kind: lamps[0] ? 'bright' : 'dark' };
    }
    if (this.ending) {
      if (level.room === 'porch') pose = 'wave';
      if (level.room === 'cupboard') held = 'teddy';
      if (!sleep) face = 'happy';
    }
    if (held) pose = 'hold';
    return { place, face, pose, held, bubble, sleep };
  }

  private render(): void {
    const level = this.level;
    const play = this.play;
    this.root.dataset.mode = this.mode;
    this.root.dataset.screen = this.screen;
    this.root.classList.toggle('revealing', this.revealing);
    this.root.classList.toggle('opening', this.opening && this.mode === 'build' && this.screen === 'play' && !this.revealing);
    const hintNow = this.hint ? firstAsk(level, play.board) : null;
    const fix = this.hint === 2 && hintNow && hintNow.kind !== 'ok' ? secondAsk(level, play.board) : null;
    const mimi = this.mimiView();
    this.scene.update({
      board: play.board,
      switches: play.switches,
      power: powerNow(play),
      pick: this.pick,
      fix: fix?.spot ?? null,
      mimi,
      end: this.ending,
      yawn: this.yawn,
      inBed: level.room === 'bedroom' && mimi.place === 'bed',
    });
    this.panel.draw({
      switches: play.switches,
      checked: play.checked,
      pattern: isComplete(play) ? patternOf(level, play.board) : null,
      glowRow: this.hint === 1 && hintNow?.kind === 'way' ? hintNow.way : null,
      pick: this.pick,
      ready: fix?.piece ?? null,
      fresh: new Set(level.pieces.filter((p) => NEW_ON[level.id] === p && !this.placed.has(p))),
      arriving: this.revealing ? 'XOR' : null,
    });
    setText(this.counterLabel, 'placed');
    this.count.textContent = String(count(play));
    this.counter.setAttribute('aria-label', `${say('placed')}: ${count(play)}`);
    this.renderDock(hintNow?.kind === 'ok' && this.hint === 1);
    this.renderSlot();
  }

  private renderDock(tryPulses: boolean): void {
    const setButton = (node: HTMLButtonElement, label: StringKey, iconName?: IconName) => {
      if (iconName && node.dataset.icon !== iconName) {
        node.dataset.icon = iconName;
        node.querySelector('.icon')?.replaceWith(fragment(icons[iconName]));
      }
      const words = node.querySelector('.lbl');
      if (words) words.textContent = say(label);
      node.setAttribute('aria-label', say(label));
    };
    setButton(this.undoButton, 'undo');
    this.undoButton.disabled = this.busy() || !this.play.changes.length;
    const go = this.goButton;
    go.hidden = this.mode === 'done';
    go.classList.toggle('busy', this.mode === 'test');
    go.classList.toggle('ready', tryPulses && this.mode === 'build');
    go.disabled = this.mode === 'test' || this.revealing;
    setButton(go, this.mode === 'test' ? 'testing' : 'test');
    setButton(this.hintButton, 'hint');
    const hintWorks = !this.busy();
    this.hintButton.disabled = !hintWorks;
    this.hintButton.classList.toggle('is-active', this.hint > 0 && hintWorks);
    this.hintButton.setAttribute('aria-pressed', String(this.hint > 0 && hintWorks));
  }

  private renderSlot(): void {
    const level = this.level;
    let stamp = '';
    let build: (() => HTMLElement) | null = null;
    const show = (key: StringKey, vars: Vars | undefined, iconName: IconName | Piece, tone: CaptionTone = '') => {
      stamp = `cap|${key}|${JSON.stringify(vars ?? {})}|${iconName}|${tone}`;
      build = () => caption(key, vars, iconName, tone);
    };
    if (this.screen === 'map' || this.revealing) stamp = 'none';
    else if (this.mode === 'done') {
      if (this.cardReady && this.result) {
        const result = this.result;
        stamp = `result|${level.id}`;
        build = () => resultCard(level, result, !!nextLevel(level));
      } else stamp = 'none';
    } else if (this.mode === 'test') show('capTesting', { k: this.testK + 1, n: ways(level).length }, 'flash');
    else if (this.opening) {
      stamp = `open|${level.id}`;
      build = () => openingCard(level);
    } else if (this.hint) {
      const content = this.hintContent();
      if (content) {
        stamp = `hint|${content.key}|${JSON.stringify(content.vars ?? {})}`;
        build = () => hintCard(content.key, content.vars);
      }
    } else if (this.flash) show(this.flash.key, this.flash.vars, 'q', 'lost');
    else if (this.pick) {
      const rounds = level.spots.filter((s) => s.shape === 'round').length;
      show(this.pick === 'NOT' && rounds > 1 ? 'capPickNOTs' : (`capPick${this.pick}` as StringKey), undefined, this.pick, 'pk');
    } else if (isComplete(this.play)) {
      const right = rightNow(this.play);
      if (right) show('capRight', undefined, 'check', 'good');
      else {
        const lamps = lampsNow(this.play) ?? [];
        const line = wrongLine(level, this.play.switches, wayNow(this.play), lampNumber(level, lamps));
        show(line.key, line.vars, 'q', 'lost');
      }
    } else if (!this.play.changes.length) show(`capStart${level.id}` as StringKey, undefined, 'tap');
    else show('capFill', undefined, 'box');
    stamp += `|${getLang()}`;
    if (stamp === this.slotKey) return;
    this.slotKey = stamp;
    const made = build as (() => HTMLElement) | null;
    this.slot.replaceChildren(...(made ? [made()] : []));
    this.fitSide();
  }

  private announce(text: string, append = false): void {
    if (!text) return;
    const now = this.liveRegion.dataset.pending;
    const full = append && now ? `${now} ${text}` : text;
    this.liveRegion.dataset.pending = full;
    this.liveRegion.textContent = '';
    window.setTimeout(() => {
      this.liveRegion.textContent = full;
      delete this.liveRegion.dataset.pending;
    }, 30);
  }
}

