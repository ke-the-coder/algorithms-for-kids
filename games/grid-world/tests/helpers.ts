import { levelById } from '../src/logic/levels';
import type { Dir } from '../src/logic/rules';

export const L1 = levelById(1);
export const L2 = levelById(2);
export const L3 = levelById(3);
export const L4 = levelById(4);
export const SIGNPOST_LEVELS = [L2, L3, L4];

export const ARROW: Record<string, Dir> = { '↑': 'up', '→': 'right', '↓': 'down', '←': 'left' };

/** Reads a table of settled values (×100) and best arrows, as written in the brief: "81→  rock  fish  water". */
export function readTable(rows: string[]): Map<string, { value: number | null; dir: Dir | null; what: string }> {
  const out = new Map<string, { value: number | null; dir: Dir | null; what: string }>();
  rows.forEach((row, r) => {
    row.trim().split(/\s+/).forEach((cell, c) => {
      const m = /^(-?\d+)([↑→↓←])$/.exec(cell);
      if (m) out.set(`${c},${r}`, { value: Number(m[1]), dir: ARROW[m[2]], what: 'ice' });
      else out.set(`${c},${r}`, { value: null, dir: null, what: cell });
    });
  });
  return out;
}

export const signsOf = (record: Readonly<Record<string, Dir>>) => new Map(Object.entries(record));
