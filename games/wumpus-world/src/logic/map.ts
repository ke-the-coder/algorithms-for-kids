/**
 * The clue map, shown after a win: the notebook's whole story as a truth
 * table drawn as pictures. Columns are every way the cave could have been,
 * before any clue; rows are the rooms Pip entered, in order (rooms found the
 * hard way too); each column is ruled out by the first row whose clue it
 * breaks, and the columns left standing at the bottom include the real cave.
 *
 * Level 1 keeps its columns in their natural order. From level 2 there is one
 * table for the holes and one for Rumbles, each sorted by the row that ruled
 * its columns out, earliest first and the survivors last, so it reads as a
 * staircase going down to the right.
 *
 * Everything the map draws comes from here; nothing on it is typed in.
 */
import type { Cave, Level } from './levels';
import { firstBreak, isReal, picturesFor, type Fact, type Kind, type Picture } from './notebook';

export interface MapColumn {
  readonly picture: Picture;
  /** The row that ruled it out, or -1 if it fits every clue. */
  readonly out: number;
  readonly real: boolean;
}

export interface MapTable {
  readonly kind: Kind;
  /** In the order they are drawn. */
  readonly columns: readonly MapColumn[];
  /** How many columns are still standing after each row. */
  readonly left: readonly number[];
  /** The columns that fit every clue, in drawing order. */
  readonly survivors: readonly MapColumn[];
}

export interface ClueMap {
  /** One row per fact, in the order Pip learned them; the first is the way in. */
  readonly rows: readonly Fact[];
  readonly tables: readonly MapTable[];
}

export function clueMap(level: Level, cave: Cave, facts: readonly Fact[]): ClueMap {
  const staircase = level.id > 1;
  const kinds: Kind[] = level.rumbles ? ['hole', 'rumbles'] : ['hole'];
  const tables = kinds.map((kind): MapTable => {
    let columns: MapColumn[] = picturesFor(level)
      .filter((picture) => picture.kind === kind)
      .map((picture) => ({ picture, out: firstBreak(picture, facts)?.index ?? -1, real: isReal(picture, cave) }));
    if (staircase) {
      const rank = (column: MapColumn) => (column.out < 0 ? Number.MAX_SAFE_INTEGER : column.out);
      columns = columns.slice().sort((a, b) => rank(a) - rank(b) || a.picture.id - b.picture.id);
    }
    const left = facts.map((_, row) => columns.filter((column) => column.out < 0 || column.out > row).length);
    return { kind, columns, left, survivors: columns.filter((column) => column.out < 0) };
  });
  return { rows: facts.slice(), tables };
}
