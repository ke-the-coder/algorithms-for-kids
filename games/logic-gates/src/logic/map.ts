/**
 * The map's numbers, all worked out here: every circuit in its band with the
 * child's tries numbered, level 5's grid of what the lamps say, and the "It
 * can add!" steps. Nothing on the map is typed in.
 */
import { allCircuits, bands, patternKey, patternOf, rightCircuit, rightWays, waysRight, type Band, type BandName } from './circuits';
import { boardFromKey, boardKey, evaluate, lampNumber } from './rules';
import type { Board, Level, Piece, Way } from './types';

export interface MapChip {
  readonly board: Board;
  readonly key: string;
  /** 1-based number of the child's try, or null if never tried. */
  readonly tryNo: number | null;
}

export interface MapBand extends Omit<Band, 'circuits'> {
  readonly wrong: readonly boolean[];
  readonly chips: readonly MapChip[];
}

export function mapBands(level: Level, tries: readonly string[]): MapBand[] {
  return bands(level).map((band) => ({
    pattern: band.pattern,
    key: band.key,
    name: band.name,
    right: band.right,
    wrong: rightWays(level, band.pattern).map((ok) => !ok),
    chips: band.circuits.map((board) => {
      const key = boardKey(level, board);
      const at = tries.indexOf(key);
      return { board, key, tryNo: at >= 0 ? at + 1 : null };
    }),
  }));
}

export interface TryNote {
  readonly key: string;
  readonly name: BandName | null;
  readonly right: number;
  readonly ways: number;
  readonly wish: boolean;
}

/** What try k (1-based) was, for the step's note. */
export function tryNote(level: Level, tries: readonly string[], k: number): TryNote | null {
  const key = tries[k - 1];
  if (!key) return null;
  const pattern = patternOf(level, boardFromKey(level, key));
  const band = bands(level).find((b) => b.key === patternKey(pattern));
  const right = waysRight(level, pattern);
  return { key, name: band?.name ?? null, right, ways: level.wish.length, wish: band?.name === 'wish' };
}

export interface GridCell {
  /** The piece under the "2" lamp (down the side) and under the "1" lamp (across the top). */
  readonly twos: Piece;
  readonly ones: Piece;
  readonly key: string;
  /** What the lamps say, per way in card order. */
  readonly counts: readonly number[];
  readonly wrong: readonly boolean[];
  readonly wish: boolean;
  readonly tryNo: number | null;
}

/** Level 5's map: a grid, because its circuits are two separate spots. */
export function mapGrid(level: Level, tries: readonly string[]): GridCell[][] {
  const twosSpot = level.lamps.find((l) => l.worth === 2)?.from;
  const onesSpot = level.lamps.find((l) => l.worth === 1)?.from;
  if (!twosSpot || !onesSpot) return [];
  const pieces = level.pieces.filter((p) => p !== 'NOT');
  const wishKey = boardKey(level, rightCircuit(level));
  const byKey = new Map(allCircuits(level).map((b) => [boardKey(level, b), b]));
  return pieces.map((twos) =>
    pieces.map((ones) => {
      const board = byKey.get(boardKey(level, { [twosSpot]: twos, [onesSpot]: ones })) as Board;
      const key = boardKey(level, board);
      const pattern = patternOf(level, board);
      const at = tries.indexOf(key);
      return {
        twos,
        ones,
        key,
        counts: pattern.map((lamps) => lampNumber(level, lamps)),
        wrong: rightWays(level, pattern).map((ok) => !ok),
        wish: key === wishKey,
        tryNo: at >= 0 ? at + 1 : null,
      };
    }),
  );
}

/** The cheese counted: what each wish-card way should show, as a number. */
export function wishCounts(level: Level): number[] {
  return level.wish.map((lamps) => lampNumber(level, lamps));
}

export interface AddStep {
  /** Each input on (a piece of cheese) or off. */
  readonly way: Way;
  /** The "1" lamp: the bedtime circuit (level 4) or XOR (level 5). */
  readonly ones: boolean;
  /** The "2" lamp: AND. */
  readonly twos: boolean;
  readonly sum: number;
}

/**
 * "It can add!": none, the first, the other, then both pieces of cheese.
 * On level 4 the "1" lamp is the bedtime circuit and a new AND lights the "2";
 * on level 5 they are the right circuit's two lamps.
 */
export function addSteps(level: Level): AddStep[] {
  if (level.inputs.length !== 2) return [];
  const right = rightCircuit(level);
  const steps: Way[] = [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ];
  return steps.map((way) => {
    const power = evaluate(level, right, way);
    let ones: boolean;
    let twos: boolean;
    if (level.lamps.length === 2) {
      ones = !!power.lamps[level.lamps.findIndex((l) => l.worth === 1)];
      twos = !!power.lamps[level.lamps.findIndex((l) => l.worth === 2)];
    } else {
      ones = !!power.lamps[0];
      twos = way[0] && way[1];
    }
    return { way, ones, twos, sum: (ones ? 1 : 0) + (twos ? 2 : 0) };
  });
}

/** Whether the map has the "It can add!" view: the levels with the bedtime circuit. */
export function canAdd(level: Level): boolean {
  return level.id >= 4;
}
