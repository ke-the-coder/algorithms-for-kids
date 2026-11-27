/**
 * After a game: the map of stepping stones, and for grown-ups, Beep's real
 * search tree.
 *
 * Stones: one per pile size, from the start down to 0. They colour in from 0
 * upwards (the order minimax, worked backwards, finds the magic ones), then
 * the game's moves draw in: the child's above, Beep's below. Where the game
 * turned is marked, with the better move from there.
 *
 * Tree: `searchTree` runs the same alpha-beta Beep plays with, with a
 * recorder attached, and this draws what it recorded. Everything on both tabs
 * comes from the logic module; this file only draws.
 */
import { headSvg } from '../art/characters';
import { icons } from '../art/icons';
import { acornParts, chestnutParts, faceIcon, lightsMeter, STAR_PATH } from '../art/items';
import { lookKey, orList, say, setText, type StringKey } from '../i18n';
import { buildStoneMap, defaultTreePile, findSteps, treeFits, type StoneMap } from '../logic/map';
import type { GameRecord } from '../logic/record';
import type { Level } from '../logic/rules';
import { beepOptions, chosenPath, countLeaves, searchTree, treeDepth, type SearchNode } from '../logic/search';
import { button, el, fragment, round } from '@shared/dom';
import { motion } from '@shared/motion';

export interface MapHandlers {
  onBack(): void;
}

const INK = '#22324A';
const ORANGE = '#E0782C';
const TEAL = '#3C9A90';
const WARN = '#D9480F';

function iconSpan(markup: string, className = 'btn-icon'): HTMLElement {
  const span = el('span', className, { 'aria-hidden': 'true' });
  span.append(fragment(markup));
  return span;
}

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

type Tab = 'stones' | 'tree';

export class MapView {
  readonly root = el('div', 'mapview', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'map-title' });

  private readonly page = el('div', 'map-page');
  private readonly title = el('h1', '', { id: 'map-title' });
  private readonly sub = el('p', 'map-sub');
  private readonly back = button('btn btn-white map-back', 'map-back');
  private readonly backLabel = el('span');
  private readonly tabs = el('div', 'map-tabs', { role: 'tablist' });
  private readonly tabStones = button('map-tab', 'tab-stones', { role: 'tab' });
  private readonly tabTree = button('map-tab', 'tab-tree', { role: 'tab' });

  private readonly stonesPanel = el('div', 'map-panel stones-panel', { role: 'tabpanel' });
  private readonly stonesNote = el('p', 'stones-note');
  private readonly stonesCanvas = el('div', 'stones-canvas');
  private readonly legend = el('div', 'map-legend');
  private readonly findBox = el('div', 'find-box');

  private readonly treePanel = el('div', 'map-panel tree-panel', { role: 'tabpanel' });
  private readonly treeControls = el('div', 'tree-controls');
  private readonly pilePicker = el('div', 'tree-piles', { role: 'group' });
  private readonly lookPicker = el('div', 'tree-looks', { role: 'group' });
  private readonly treeCanvas = el('div', 'tree-canvas');
  private readonly treeSide = el('div', 'tree-side');

  private record: GameRecord | null = null;
  private tab: Tab = 'stones';
  private treePile = 1;
  private treeLook: number | 'end' = 'end';
  private played = false;
  /** In a won game, a wrong move Beep missed is "lucky", not where the game turned. */
  private won = false;

  constructor(private readonly handlers: MapHandlers) {
    this.root.hidden = true;
    this.back.append(iconSpan(icons.back), this.backLabel);
    this.back.addEventListener('click', () => this.handlers.onBack());
    this.tabStones.addEventListener('click', () => this.showTab('stones'));
    this.tabTree.addEventListener('click', () => this.showTab('tree'));
    this.tabs.append(this.tabStones, this.tabTree);
    this.tabs.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        this.showTab(this.tab === 'stones' ? 'tree' : 'stones');
        (this.tab === 'stones' ? this.tabStones : this.tabTree).focus();
      }
    });

    this.stonesPanel.append(this.stonesNote, this.stonesCanvas, this.findBox, this.legend);
    // On a narrow screen the stones scroll sideways; a fade at the edge says there is more.
    this.stonesCanvas.addEventListener('scroll', () => this.markScroll(), { passive: true });
    this.treeControls.append(this.pilePicker, this.lookPicker);
    this.treePanel.append(this.treeControls, el('div', 'tree-body', {}, [this.treeCanvas, this.treeSide]));

    const header = el('div', 'map-header', {}, [el('div', 'map-heading', {}, [this.title, this.sub]), this.back]);
    this.page.append(header, this.tabs, this.stonesPanel, this.treePanel);
    this.root.append(this.page);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(record: GameRecord, won: boolean): void {
    this.record = record;
    this.won = won;
    this.tab = 'stones';
    this.treeLook = record.level.lookAhead;
    this.treePile = defaultTreePile(record, this.treeLook);
    this.played = false;
    this.root.hidden = false;
    this.page.scrollTop = 0;
    this.refresh();
    this.back.focus({ preventScroll: true });
  }

  close(): void {
    this.root.hidden = true;
  }

  private showTab(tab: Tab): void {
    if (this.tab === tab) return;
    this.tab = tab;
    this.refresh();
  }

  refresh(): void {
    if (!this.record || this.root.hidden) return;
    const stones = this.tab === 'stones';
    setText(this.title, stones ? 'mapTitle' : 'treeTitle');
    const cut = this.treeLook !== 'end';
    setText(this.sub, stones ? 'mapSub' : cut ? 'treeSub.cut' : 'treeSub.end');
    this.backLabel.textContent = say('back');
    this.tabStones.textContent = say('tabStones');
    this.tabTree.textContent = say('tabThinks');
    this.tabs.setAttribute('aria-label', `${say('tabStones')} / ${say('tabThinks')}`);
    for (const [node, on] of [
      [this.tabStones, stones],
      [this.tabTree, !stones],
    ] as const) {
      node.setAttribute('aria-selected', String(on));
      node.tabIndex = on ? 0 : -1;
      node.classList.toggle('is-on', on);
    }
    this.stonesPanel.hidden = !stones;
    this.treePanel.hidden = stones;
    if (stones) this.drawStones();
    else this.drawTree();
  }

  // ------------------------------------------------------------ stones --

  private drawStones(): void {
    const record = this.record!;
    const map = buildStoneMap(record);
    const level = record.level;
    this.stonesCanvas.replaceChildren(fragment(this.stonesSvg(map, level)));
    const svg = this.stonesCanvas.querySelector('svg')!;
    // Colour the stones in from 0 upwards, then draw the moves in; only the first time it opens.
    if (!this.played && !motion.calm) {
      svg.classList.add('is-waiting');
      requestAnimationFrame(() => requestAnimationFrame(() => svg.classList.remove('is-waiting')));
    }
    this.played = true;
    this.markScroll();

    // When it turned at the who-goes-first choice, say so in words above the map.
    const turn = map.turn;
    this.stonesNote.hidden = !(turn && turn.decision.kind === 'choice');
    if (turn && turn.decision.kind === 'choice') {
      const wentFirst = turn.decision.first === 'you';
      const better = turn.better && turn.better.kind === 'choice' && turn.better.first === 'beep' ? 'betterSecond' : 'betterFirst';
      this.stonesNote.replaceChildren(
        el('span', 'bang small', { 'aria-hidden': 'true' }, ['!']),
        el('b', '', {}, [say(wentFirst ? 'turnedFirst' : 'turnedSecond')]),
        el('span', '', {}, [say(better)]),
      );
    }

    const steps = findSteps(level);
    const list = el('ol');
    for (const step of [1, 2, 3]) {
      const item = el('li');
      setText(item, `find.${steps}.${step}` as StringKey);
      list.append(item);
    }
    const heading = el('h3');
    setText(heading, 'findTitle');
    this.findBox.replaceChildren(heading, list);

    const key = (art: string, label: string) => {
      const item = el('span', 'key');
      item.append(fragment(art), el('span', '', {}, [label]));
      return item;
    };
    const items = [
      key(`<svg width="34" height="14" aria-hidden="true"><path d="M2 12 Q17 -4 32 12" fill="none" stroke="${ORANGE}" stroke-width="4" stroke-linecap="round"/></svg>`, say('yourHops')),
      key(`<svg width="34" height="14" aria-hidden="true"><path d="M2 2 Q17 18 32 2" fill="none" stroke="${TEAL}" stroke-width="4" stroke-linecap="round"/></svg>`, say('beepHops')),
      key(
        `<svg width="40" height="28" aria-hidden="true"><rect x="2" y="4" width="36" height="22" rx="11" fill="#FFC83D"/><circle cx="34" cy="7" r="6" fill="#fff"/><path transform="translate(29.2 2.2) scale(0.4)" d="${STAR_PATH}" fill="#FFC83D" stroke="#D4941A" stroke-width="2"/></svg>`,
        say('magic'),
      ),
      key(`<svg width="40" height="28" aria-hidden="true"><rect x="2" y="4" width="36" height="22" rx="11" fill="#E3EAF0"/></svg>`, say('notMagic')),
    ];
    if (map.turn) {
      if (map.turn.better?.kind === 'take') {
        items.push(
          key(`<svg width="34" height="14" aria-hidden="true"><path d="M2 2 Q17 18 32 2" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round"/></svg>`, say('betterKey')),
        );
      }
      items.push(
        key(`<span class="bang small" aria-hidden="true">!</span>`, say(this.won ? 'slipped' : 'turned')),
      );
    }
    this.legend.replaceChildren(...items);
  }

  private markScroll(): void {
    const canvas = this.stonesCanvas;
    canvas.classList.toggle('has-more', canvas.scrollLeft + canvas.clientWidth < canvas.scrollWidth - 4);
  }

  private stonesSvg(map: StoneMap, level: Level): string {
    const start = map.start;
    // Stones spread to fit the window; on a narrow one they keep a readable size and the map scrolls.
    const left = 80;
    const room = this.stonesCanvas.clientWidth || 940;
    const step = Math.max(60, Math.min(86, (room - left * 2) / Math.max(1, start)));
    // A stone is 64 wide, less when they crowd, so there is always a gap between them.
    const half = Math.min(32, (step - 8) / 2);
    const width = left * 2 + start * step;
    // Room above for the child's highest hop and its label, below for Beep's and the better move.
    const turn = map.turn;
    const liftOf = (span: number) => 40 + span * 22;
    const highest = Math.max(0, ...map.hops.filter((hop) => hop.who === 'you').map((hop) => liftOf(hop.from - hop.to)));
    const lowest = Math.max(
      0,
      ...map.hops.filter((hop) => hop.who === 'beep').map((hop) => liftOf(hop.from - hop.to)),
      turn && turn.better?.kind === 'take' ? 60 + turn.better.count * 30 + 24 : 0,
    );
    const Y = 28 + Math.max(highest + 58, 110);
    const X = (pile: number) => left + (start - pile) * step;
    const height = Y + 28 + Math.max(lowest + 30, 70);
    const parts: string[] = [];
    const stoneCount = start + 1;
    const hopDelay = (index: number) => stoneCount * 0.12 + 0.2 + index * 0.32;

    // The better move, dashed, on the side away from the child's hops.
    if (turn && turn.better?.kind === 'take') {
      const from = turn.from;
      const to = from - turn.better.count;
      const x1 = X(from);
      const x2 = X(to);
      const y0 = Y + 28;
      parts.push(
        `<g class="hop better" style="--d:${hopDelay(map.hops.length)}s"><path d="M${x1} ${y0} Q${(x1 + x2) / 2} ${y0 + 2 * (30 + turn.better.count * 30)} ${x2} ${y0}" pathLength="1" fill="none" stroke="${INK}" stroke-width="3.5" stroke-dasharray="0.03 0.03" stroke-linecap="round"/></g>`,
      );
      parts.push(
        `<text class="hop-label" style="--d:${hopDelay(map.hops.length)}s" x="${(x1 + x2) / 2}" y="${y0 + 30 + turn.better.count * 30 + 22}" text-anchor="middle" font-size="16" font-weight="800" fill="${INK}" stroke="#F2F9FC" stroke-width="5" paint-order="stroke">${esc(say('better', { k: turn.better.count, n: to }))}</text>`,
      );
    }

    map.hops.forEach((hop, index) => {
      const up = hop.who === 'you';
      const x1 = X(hop.from);
      const x2 = X(hop.to);
      const lift = 40 + (hop.from - hop.to) * 22;
      const y0 = up ? Y - 28 : Y + 28;
      const apex = up ? y0 - lift : y0 + lift;
      const ctrl = up ? y0 - 2 * lift : y0 + 2 * lift;
      const colour = up ? ORANGE : TEAL;
      const mx = (x1 + x2) / 2;
      let mark = '';
      if (turn && turn.index === hop.index) {
        mark = `<circle cx="${mx + 30}" cy="${apex - 26}" r="15" fill="${WARN}"/><text x="${mx + 30}" y="${apex - 19}" text-anchor="middle" font-size="20" font-weight="900" fill="#FFFFFF">!</text>
<text x="${mx + 52}" y="${apex - 20}" font-size="17" font-weight="800" fill="${WARN}" stroke="#F2F9FC" stroke-width="5" paint-order="stroke">${esc(say(this.won ? 'slipped' : 'turned'))}</text>`;
      }
      parts.push(`<g class="hop" style="--d:${hopDelay(index)}s">
<path d="M${x1} ${y0} Q${mx} ${ctrl} ${x2} ${y0}" pathLength="1" fill="none" stroke="${colour}" stroke-width="5" stroke-linecap="round"/>
<circle class="hop-end" cx="${x2}" cy="${y0}" r="6" fill="${colour}"/>
<g class="hop-badge"><circle cx="${mx}" cy="${apex}" r="16" fill="${colour}" stroke="#FFFFFF" stroke-width="3"/><text x="${mx}" y="${apex + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="#FFFFFF">${index + 1}</text>${mark}</g>
</g>`);
    });

    // Where it turned, when that was the who-goes-first choice: a badge on the start stone
    // (the words go in the note above the map, where no hop can cross them).
    const choiceTurn = turn && turn.decision.kind === 'choice';

    // The stones, coloured in from 0 upwards.
    for (const stone of map.stones) {
      const x = X(stone.pile);
      const order = map.order.indexOf(stone.pile);
      const magic = stone.magic;
      parts.push(`<g class="stone${magic ? ' is-magic' : ''}" style="--d:${round(order * 0.12)}s">
<rect class="stone-shadow" x="${round(x - half)}" y="${Y - 19}" width="${round(half * 2)}" height="48" rx="22"/>
<rect class="stone-top" x="${round(x - half)}" y="${Y - 24}" width="${round(half * 2)}" height="48" rx="22"/>
<text x="${x}" y="${Y + 9}" text-anchor="middle" font-size="25" font-weight="800" fill="${INK}">${stone.pile}</text>
${magic ? `<g class="stone-star"><circle cx="${x + half - 4}" cy="${Y - 22}" r="12" fill="#FFFFFF"/><path transform="translate(${x + half - 13.5} ${Y - 31.5}) scale(0.8)" d="${STAR_PATH}" fill="#FFC83D" stroke="#D4941A" stroke-width="1.8" stroke-linejoin="round"/></g>` : ''}
</g>`);
    }
    if (choiceTurn) {
      const x = X(start) - half + 4;
      const y = Y - 26;
      parts.push(`<g class="hop" style="--d:${hopDelay(map.hops.length)}s"><g class="hop-badge"><circle cx="${x}" cy="${y}" r="15" fill="${WARN}" stroke="#FFFFFF" stroke-width="3"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="900" fill="#FFFFFF">!</text></g></g>`);
    }
    // The prize, over the last stone; and the word "Start" beside the first.
    const end = level.lastWins ? acornParts(true) : chestnutParts();
    parts.push(`<g transform="translate(${X(0) - 17} ${Y - 92}) scale(0.34)">${end}</g>`);
    parts.push(`<text x="${X(start) - 40}" y="${Y + 6}" text-anchor="end" font-size="15" font-weight="800" fill="#44566C">${esc(say('start'))}</text>`);

    const magicList = map.stones.filter((stone) => stone.magic).map((stone) => stone.pile).reverse();
    const summary = say('mapSummary', { start, magic: magicList.join(', ') });
    return `<svg class="stones-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(summary)}" focusable="false">${parts.join('')}</svg>`;
  }

  // -------------------------------------------------------------- tree --

  private drawTree(): void {
    const record = this.record!;
    const level = record.level;
    const look = this.treeLook;

    // The position picker: every pile from the start down to 1; trees too big to draw are greyed.
    const pileButtons: HTMLButtonElement[] = [];
    for (let pile = record.start; pile >= 1; pile -= 1) {
      const fits = treeFits(level, pile, look);
      const node = button('tree-pile', `tree-pile-${pile}`, { 'aria-pressed': String(pile === this.treePile) });
      node.textContent = String(pile);
      node.disabled = !fits;
      if (!fits) node.title = say('tooBig');
      node.addEventListener('click', () => {
        this.treePile = pile;
        this.refresh();
      });
      pileButtons.push(node);
    }
    this.pilePicker.replaceChildren(el('span', 'picker-label', {}, [say('position')]), ...pileButtons);
    this.pilePicker.setAttribute('aria-label', say('position'));

    const lookButtons = ([1, 2, 'end'] as const).map((option) => {
      const node = button('tree-look', `tree-look-${option}`, { 'aria-pressed': String(option === look) });
      node.append(fragment(lightsMeter(option === 'end' ? 3 : option)), el('span', '', {}, [say(`looksShort.${lookKey(option)}` as StringKey)]));
      node.addEventListener('click', () => {
        this.treeLook = option;
        if (!treeFits(level, this.treePile, option)) this.treePile = defaultTreePile(record, option);
        this.refresh();
      });
      return node;
    });
    this.lookPicker.replaceChildren(el('span', 'picker-label', {}, [say('lookAhead')]), ...lookButtons);
    this.lookPicker.setAttribute('aria-label', say('lookAhead'));

    if (!treeFits(level, this.treePile, look)) this.treePile = defaultTreePile(record, look);
    const tree = searchTree(level, this.treePile, look);
    const choiceText = this.choiceText(level, this.treePile, look);
    this.treeCanvas.replaceChildren(fragment(this.treeSvg(tree, look, choiceText)));
    this.fitTree();
    this.drawTreeSide(tree, look, choiceText);
  }

  /** Shrinks a tall tree to fit the window (down to a readable size; past that, the page scrolls). */
  private fitTree(): void {
    const svg = this.treeCanvas.querySelector('svg');
    if (!svg) return;
    const width = Number(svg.getAttribute('width'));
    const height = Number(svg.getAttribute('height'));
    const top = this.treeCanvas.getBoundingClientRect().top - this.root.getBoundingClientRect().top + this.root.scrollTop;
    const roomY = window.innerHeight - top - 12;
    const roomX = this.treeCanvas.clientWidth || width;
    const scale = Math.max(0.55, Math.min(1, roomY / height, roomX / width));
    svg.style.width = `${round(width * scale)}px`;
    svg.style.height = `${round(height * scale)}px`;
  }

  private choiceText(level: Level, pile: number, look: number | 'end'): string {
    const options = beepOptions({ ...level, lookAhead: look }, pile);
    const top = Math.max(...options.map((option) => option.score));
    const best = options.filter((option) => option.score === top);
    if (best.length === 1) return say('choice', { k: best[0].take, n: best[0].left });
    return say('choiceTie', { list: orList(best.map((option) => say('takeN', { k: option.take }))) });
  }

  private treeSvg(root: SearchNode, look: number | 'end', choice: string): string {
    // Lay out the leaves left to right; each parent sits over its children.
    const leaves = countLeaves(root);
    const depth = treeDepth(root);
    const spacing = 60;
    const labelW = 118;
    const top = 44;
    const dy = 86;
    const width = labelW + Math.max(4, leaves) * spacing + 20;
    const height = top + depth * dy + 70;
    const pos = new Map<SearchNode, { x: number; y: number }>();
    let next = 0;
    const placeNode = (node: SearchNode): number => {
      let x: number;
      if (node.children.length === 0) {
        x = labelW + spacing * (next + 0.5);
        next += 1;
      } else {
        const xs = node.children.map(placeNode);
        x = (xs[0] + xs[xs.length - 1]) / 2;
      }
      pos.set(node, { x, y: top + node.depth * dy });
      return x;
    };
    placeNode(root);
    const path = new Set(chosenPath(root));
    const parts: string[] = [];

    for (let row = 0; row <= depth; row += 1) {
      const max = row % 2 === 0;
      parts.push(
        `<text x="8" y="${top + row * dy + 5}" font-size="14" font-weight="800" fill="${max ? '#2F8077' : '#C0601F'}">${esc(say(max ? 'maxRow' : 'minRow'))}</text>`,
      );
    }
    const hasCut = look !== 'end' && [...pos.keys()].some((node) => node.status === 'cutoff');
    if (hasCut) {
      const cutY = top + ((look as number) + 0.5) * dy;
      parts.push(`<line x1="8" y1="${cutY}" x2="${width - 8}" y2="${cutY}" stroke="${INK}" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round"/>`);
      parts.push(
        `<text x="8" y="${cutY + 20}" font-size="13" font-weight="800" fill="#44566C" stroke="#F2F9FC" stroke-width="5" paint-order="stroke">${esc(say(`cutShort.${look === 1 ? '1' : '2'}` as StringKey))}</text>`,
      );
    }

    const edges = (node: SearchNode) => {
      const from = pos.get(node)!;
      node.children.forEach((child, index) => {
        const to = pos.get(child)!;
        const pruned = child.status === 'pruned';
        const onPath = path.has(node) && path.has(child) && node.best === index;
        const stroke = pruned ? '#C3CDD7' : onPath ? INK : '#9AA8B8';
        parts.push(
          `<line x1="${round(from.x)}" y1="${from.y + 20}" x2="${round(to.x)}" y2="${to.y - 20}" stroke="${stroke}" stroke-width="${onPath ? 5 : 2.5}"${pruned ? ' stroke-dasharray="5 5"' : ''} stroke-linecap="round"/>`,
        );
        if (node === root) {
          const lx = (from.x + to.x) / 2 + (to.x < from.x ? -10 : 10);
          parts.push(
            `<text x="${round(lx)}" y="${(from.y + to.y) / 2 - 2}" text-anchor="${to.x < from.x ? 'end' : to.x > from.x ? 'start' : 'middle'}" font-size="14" font-weight="800" fill="${INK}" stroke="#F2F9FC" stroke-width="4" paint-order="stroke">${esc(say('takeN', { k: child.take! }))}</text>`,
          );
        }
        edges(child);
      });
    };
    edges(root);

    for (const [node, at] of pos) {
      const pruned = node.status === 'pruned';
      const end = node.status === 'end';
      const fill = pruned ? '#EDF1F5' : end ? '#FFFFFF' : node.max ? '#5CC6BA' : '#E58B3A';
      const stroke = pruned ? '#C3CDD7' : end ? INK : 'none';
      parts.push(
        `<circle cx="${round(at.x)}" cy="${at.y}" r="20" fill="${fill}" stroke="${stroke}" stroke-width="2.5"${pruned ? ' stroke-dasharray="4 4"' : ''}/>`,
      );
      parts.push(
        `<text x="${round(at.x)}" y="${at.y + 7}" text-anchor="middle" font-size="19" font-weight="800" fill="${pruned ? '#A3B1C0' : end ? INK : '#FFFFFF'}">${node.pile}</text>`,
      );
      if (!pruned && node.score !== null) {
        const label = node.score > 0 ? '+1' : node.score < 0 ? '−1' : '?';
        const badge = node.score > 0 ? TEAL : node.score < 0 ? WARN : '#7F95A8';
        parts.push(
          `<rect x="${round(at.x + 14)}" y="${at.y - 34}" width="30" height="20" rx="10" fill="${badge}"/><text x="${round(at.x + 29)}" y="${at.y - 19.5}" text-anchor="middle" font-size="13" font-weight="800" fill="#FFFFFF">${label}</text>`,
        );
      }
    }
    const summary = say('treeSummary', { n: root.pile, choice });
    return `<svg class="tree-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(summary)}" focusable="false">${parts.join('')}</svg>`;
  }

  private drawTreeSide(root: SearchNode, look: number | 'end', choice: string): void {
    const dot = (fill: string, stroke = 'none', dash = '') =>
      `<svg width="26" height="26" aria-hidden="true"><circle cx="13" cy="13" r="11" fill="${fill}" stroke="${stroke}" stroke-width="2"${dash}/></svg>`;
    const badge = (text: string, colour: string) => `<span class="score-badge" style="background:${colour}">${text}</span>`;
    const key = (art: string, text: string, wrap = false) => {
      const item = el('div', `key${wrap ? ' top' : ''}`);
      item.append(fragment(art));
      const label = el('span');
      label.textContent = text;
      item.append(label);
      return item;
    };
    const from = el('div', 'tag');
    from.append(fragment(`<span class="tag-head">${headSvg('beep', look === 'end' ? 3 : look)}</span>`), el('span', '', {}, [say('from', { n: root.pile })]));
    const looks = el('div', 'tag');
    looks.append(fragment(lightsMeter(look === 'end' ? 3 : look)), el('span', '', {}, [`${say('lookAhead')}: ${say(`looksShort.${lookKey(look)}` as StringKey)}`]));
    const explain = el('p', 'tree-p');
    setText(explain, 'treeP');
    const items: HTMLElement[] = [
      from,
      looks,
      explain,
      key(dot('#5CC6BA'), say('keyMax')),
      key(dot('#E58B3A'), say('keyMin')),
      key(dot('#FFFFFF', INK), say('keyEnd')),
      key(badge('+1', TEAL), say('keyPlus')),
      key(badge('−1', WARN), say('keyMinus')),
    ];
    if (look !== 'end') items.push(key(badge('?', '#7F95A8'), say('keyUnknown')));
    items.push(key(dot('#EDF1F5', '#C3CDD7', ' stroke-dasharray="4 4"'), say('keyPruned'), true));
    if (look !== 'end') {
      items.push(
        key(
          `<svg width="26" height="26" aria-hidden="true"><line x1="1" y1="13" x2="25" y2="13" stroke="${INK}" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round"/></svg>`,
          say(`keyCut.${look === 1 ? '1' : '2'}` as StringKey),
          true,
        ),
      );
    }
    const choiceBox = el('div', 'tree-choice');
    choiceBox.append(fragment(`<span class="choice-face">${faceIcon(root.score === 1 ? 'happy' : root.score === -1 ? 'worried' : 'unknown')}</span>`));
    const choiceLabel = el('span');
    choiceLabel.textContent = choice;
    choiceBox.append(choiceLabel);
    items.push(choiceBox);
    this.treeSide.replaceChildren(...items);
  }
}
