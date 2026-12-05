/**
 * Slides to the photo for every way to stand on the 3×3 board, as a table.
 *
 * The shared breadth-first search keeps maps of string keys and reversed
 * moves, which is too heavy for 181,440 ways to stand. Here each arrangement
 * of the nine squares is numbered by its permutation rank (0 to 9! − 1), and
 * a breadth-first search from the photo fills a `Uint8Array` of 362,880
 * entries, with 255 for an arrangement that can't become the photo (exactly
 * half of them). It is built once, the first time the bonus level needs it.
 */
import { squares, type Level } from './levels';
import { photoBoard, type Board } from './rules';

export const UNREACHABLE = 255;

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880];

/** The permutation rank of a board of n squares holding 0 to n − 1 (its Lehmer code). */
export function rankOf(board: Board): number {
  const n = board.length;
  let rank = 0;
  for (let i = 0; i < n; i += 1) {
    let smaller = 0;
    for (let j = i + 1; j < n; j += 1) if (board[j] < board[i]) smaller += 1;
    rank += smaller * FACT[n - 1 - i];
  }
  return rank;
}

/** The board with a given rank. */
export function boardOfRank(rank: number, n: number): number[] {
  const left = Array.from({ length: n }, (_, i) => i);
  const out: number[] = [];
  let r = rank;
  for (let i = 0; i < n; i += 1) {
    const f = FACT[n - 1 - i];
    const k = Math.floor(r / f);
    r -= k * f;
    out.push(left.splice(k, 1)[0]);
  }
  return out;
}

export interface DistanceTable {
  readonly level: Level;
  /** Slides to the photo by rank, `UNREACHABLE` for the half that can't get there. */
  readonly table: Uint8Array;
  /** How long it took to build, in milliseconds. */
  readonly ms: number;
}

/** Builds the table by a breadth-first search from the photo, along slides (every slide can be undone). */
export function buildTable(level: Level): DistanceTable {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const n = squares(level);
  const R = level.rows;
  const C = level.cols;
  const table = new Uint8Array(FACT[n]).fill(UNREACHABLE);
  const goal = photoBoard(level);
  // Boards in the queue are packed as base-n numbers (9 squares of base 9 fit in 32 bits).
  const queue = new Int32Array(FACT[n] / 2 + 1);
  const pack = (b: ArrayLike<number>) => {
    let v = 0;
    for (let i = 0; i < n; i += 1) v = v * n + b[i];
    return v;
  };
  const cells = new Array<number>(n);
  let tail = 0;
  table[rankOf(goal)] = 0;
  queue[tail++] = pack(goal);
  for (let head = 0; head < tail; head += 1) {
    let v = queue[head];
    for (let i = n - 1; i >= 0; i -= 1) {
      cells[i] = v % n;
      v = (v - cells[i]) / n;
    }
    const d = table[rankOf(cells)];
    const gap = cells.indexOf(0);
    const gr = Math.floor(gap / C);
    const gc = gap % C;
    const tryFrom = (from: number) => {
      cells[gap] = cells[from];
      cells[from] = 0;
      const r = rankOf(cells);
      if (table[r] === UNREACHABLE) {
        table[r] = d + 1;
        queue[tail++] = pack(cells);
      }
      cells[from] = cells[gap];
      cells[gap] = 0;
    };
    if (gr > 0) tryFrom(gap - C);
    if (gc < C - 1) tryFrom(gap + 1);
    if (gr < R - 1) tryFrom(gap + C);
    if (gc > 0) tryFrom(gap - 1);
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return { level, table, ms: t1 - t0 };
}

const built = new Map<string, DistanceTable>();

/** The table for a level's board, built the first time it is asked for. */
export function tableFor(level: Level): DistanceTable {
  const key = `${level.rows}x${level.cols}`;
  let entry = built.get(key);
  if (!entry) {
    entry = buildTable(level);
    built.set(key, entry);
  }
  return entry;
}

export function isTableBuilt(level: Level): boolean {
  return built.has(`${level.rows}x${level.cols}`);
}
