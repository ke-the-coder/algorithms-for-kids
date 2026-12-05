/**
 * The side panel: Mimi's wish card (every way the switches can be set, what
 * she wants the lamp to do, and what yours did, with ✓ or ✗) and the toolbox.
 * Buttons are made once per level and changed in place, so focus stays put.
 */
import { button, el, fragment } from '@shared/dom';
import { getLang } from '@shared/i18n';
import { MIMI_HEAD_VIEWBOX, mimiHead } from '../art/characters';
import { icons } from '../art/icons';
import { PIECE_VIEWBOX, badgeIcon, cheese, miniBulb, miniSwitch, pieceIcon } from '../art/parts';
import { cap, lampName, pieceMeaning, pieceName, say, setText, wayWords } from '../i18n';
import type { Pattern } from '../logic/circuits';
import { lampNumber, ways } from '../logic/rules';
import type { Level, Piece, Way } from '../logic/types';
import { svgPicture } from './svg';

export interface PanelView {
  readonly switches: Way;
  readonly checked: readonly boolean[];
  /** What the circuit on the board does each way; null while it's incomplete. */
  readonly pattern: Pattern | null;
  /** The row the first hint points at. */
  readonly glowRow: number | null;
  readonly pick: Piece | null;
  /** The piece the second hint names. */
  readonly ready: Piece | null;
  /** Pieces new on this level, until first placed. */
  readonly fresh: ReadonlySet<Piece>;
  /** A piece still on its way in (level 5's XOR, during the reveal). */
  readonly arriving: Piece | null;
}

export interface PanelHandlers {
  readonly row: (way: number) => void;
  readonly pick: (piece: Piece) => void;
}

const sameWay = (a: Way, b: Way) => a.every((v, k) => v === b[k]);

export class Panel {
  readonly element = el('div', 'wishp');
  private readonly head = el('div', 'wphead');
  private readonly title = el('span');
  private readonly table = el('div', 'wtab');
  private readonly headRow = el('div', 'whead', { 'aria-hidden': 'true' });
  private readonly wishWord = el('span');
  private readonly yoursWord = el('span');
  private readonly box = el('div', 'tbox');
  private readonly boxWord = el('span');
  private readonly tray = el('div', 'tray');
  private rows: HTMLButtonElement[] = [];
  private pieces: HTMLButtonElement[] = [];
  private level: Level | null = null;
  private last: PanelView | null = null;

  constructor(private readonly handlers: PanelHandlers) {
    this.head.append(svgPicture('', MIMI_HEAD_VIEWBOX, mimiHead('happy').replace(' class="breathe"', '')), this.title);
    const boxHead = el('div', 'tbhead');
    boxHead.append(fragment(icons.box), this.boxWord);
    this.box.append(boxHead, this.tray);
    this.element.append(this.head, this.table, this.box);
    this.element.addEventListener('click', (event) => {
      const target = event.target as Element;
      const row = target.closest<HTMLElement>('[data-row]');
      if (row) {
        this.handlers.row(Number(row.dataset.row));
        return;
      }
      const piece = target.closest<HTMLElement>('[data-piece]');
      if (piece) this.handlers.pick(piece.dataset.piece as Piece);
    });
  }

  setLevel(level: Level): void {
    this.level = level;
    this.last = null;
    const n = level.inputs.length;
    this.table.dataset.inputs = String(n);
    this.table.dataset.ways = String(ways(level).length);
    this.table.dataset.lamps = String(level.lamps.length);
    this.headRow.replaceChildren(
      ...level.inputs.map((input) => svgPicture('badge', '-18 -18 36 36', `<circle r="17" fill="#FFF8E6" stroke="#E3CF9F" stroke-width="3"/>${badgeIcon(input.badge)}`)),
      el('span'),
      this.wishWord,
      this.yoursWord,
      el('span'),
    );
    this.rows = ways(level).map((_, i) => button('wrow', 'row', { 'data-row': i, 'aria-pressed': 'false' }));
    this.table.replaceChildren(this.headRow, ...this.rows);
    this.pieces = level.pieces.map((piece) => {
      const node = button('piece', 'piece', { 'data-piece': piece, 'aria-pressed': 'false' });
      node.dataset.kind = piece;
      return node;
    });
    this.tray.replaceChildren(...this.pieces);
    this.tray.dataset.count = String(level.pieces.length);
  }

  /** Where a piece's button is on screen, for pieces flying to and from it. */
  pieceRect(piece: Piece): DOMRect | null {
    const node = this.pieces.find((p) => p.dataset.piece === piece);
    if (!node) return null;
    const rect = node.getBoundingClientRect();
    return rect.width ? rect : null;
  }

  focusRow(way: number): void {
    this.rows[way]?.focus({ preventScroll: true });
  }

  focusPiece(piece: Piece): void {
    this.pieces.find((p) => p.dataset.piece === piece)?.focus({ preventScroll: true });
  }

  draw(view: PanelView | null = this.last): void {
    const level = this.level;
    if (!level || !view) return;
    this.last = view;
    const zh = getLang() === 'zh';
    setText(this.title, 'panelTitle');
    setText(this.wishWord, 'colWish');
    setText(this.yoursWord, 'colYours');
    setText(this.boxWord, 'toolbox');
    const all = ways(level);
    const two = level.lamps.length === 2;
    const lamps = (want: readonly boolean[]) => {
      if (!two) return miniBulb(!!want[0]);
      return `<span class="pair">${miniBulb(!!want[0], 'bl b2')}${miniBulb(!!want[1], 'bl b1')}<i>${lampNumber(level, want)}</i></span>`;
    };
    all.forEach((way, i) => {
      const row = this.rows[i];
      const want = level.wish[i];
      const yours = view.pattern && view.checked[i] ? view.pattern[i] : null;
      const right = yours ? yours.every((v, k) => v === want[k]) : null;
      let html = way
        .map((on) => `<span class="sw-cell">${miniSwitch(on)}${two && on ? `<svg class="ch" viewBox="-16 -16 32 26" aria-hidden="true">${cheese()}</svg>` : ''}</span>`)
        .join('');
      html += '<span class="arr" aria-hidden="true">→</span>';
      html += `<span class="want">${lamps(want)}</span>`;
      html += yours ? `<span class="mine">${lamps(yours)}</span>` : '<span class="q" aria-hidden="true">?</span>';
      html += yours
        ? `<span class="tick ${right ? 'ok' : 'no'}">${right ? icons.check : icons.x}</span>`
        : '<span class="tick none"></span>';
      if (row.dataset.html !== html) {
        row.dataset.html = html;
        row.replaceChildren(fragment(html));
      }
      row.setAttribute('aria-pressed', String(sameWay(view.switches, way)));
      row.classList.toggle('hl', view.glowRow === i);
      const words = cap(wayWords(level, way).replace(/\|/g, ''));
      const label = two
        ? say('rowLbl5', { Way: words, want: lampNumber(level, want), yours: yours ? say('yoursSay', { n: lampNumber(level, yours) }) : say('yoursNot') })
        : say('rowLbl', {
            Way: words,
            lamp: lampName(level),
            want: say(want[0] ? 'lit' : 'unlit'),
            yours: yours ? say('yoursIs', { lamp: say(yours[0] ? 'lit' : 'unlit') }) : say('yoursNot'),
          });
      row.setAttribute('aria-label', label);
    });

    this.pieces.forEach((node) => {
      const piece = node.dataset.piece as Piece;
      const key = `${piece}|${zh}|${view.fresh.has(piece)}`;
      if (node.dataset.key !== key) {
        node.dataset.key = key;
        node.replaceChildren(svgPicture('pic', PIECE_VIEWBOX, pieceIcon(piece)));
        const words = el('span', 'words');
        words.append(el('b', '', {}, [pieceName(piece)]), el('small', '', {}, [pieceMeaning(piece)]));
        node.append(words);
        if (view.fresh.has(piece)) node.append(el('span', 'newtag', { 'aria-hidden': 'true' }, [say('newTag')]));
      }
      node.setAttribute('aria-pressed', String(view.pick === piece));
      node.setAttribute('aria-label', `${pieceName(piece)}: ${pieceMeaning(piece)}${view.fresh.has(piece) ? ` (${say('newTag')})` : ''}`);
      node.classList.toggle('ready', view.ready === piece && view.pick !== piece);
      node.classList.toggle('arriving', view.arriving === piece);
    });
  }
}
