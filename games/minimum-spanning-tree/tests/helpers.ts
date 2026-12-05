import { levelById, offerOrder, type Choice, type IslandId, type Level } from '../src/logic/levels';
import { cutOff, replay, type Position } from '../src/logic/play';

export const L1 = levelById(1);
export const L2 = levelById(2);
export const L3 = levelById(3);
export const L4 = levelById(4);
export const ALL = [L1, L2, L3, L4];

const NAMES: Record<string, string> = { lighthouse: 'Lighthouse Rock', gull: 'Gull Rock' };

/** "Lighthouse Rock", "Pine": as the brief writes island names in paths. */
export const full = (id: IslandId): string => NAMES[id] ?? id.charAt(0).toUpperCase() + id.slice(1);

/** "H–P 2" (first letters), or "Harbour–Strawberry 2" written out. */
export function ropeName(level: Level, i: number, written = false): string {
  const r = level.ropes[i];
  const nm = (id: IslandId) => (written ? (id === 'gull' ? 'Gull' : full(id)) : id.charAt(0).toUpperCase());
  return `${nm(r.a)}–${nm(r.b)} ${r.price}`;
}

export const path = (ids: readonly IslandId[]): string => ids.map(full).join(' → ');

/** Reads "build, no, build" (or b / n) as choices. */
export function choicesOf(text: string): Choice[] {
  return text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((w) => (w.startsWith('b') ? 'build' : 'pass'));
}

export interface Leaf {
  readonly choices: readonly Choice[];
  readonly spent: number;
  readonly loops: number;
}

/**
 * Every way a level can go: at each offer, build (a loop is kept) or say no
 * thanks (unless that would cut an island off). Returns the finished games and
 * every position with a rope on offer on the way.
 */
export function explore(level: Level): { leaves: Leaf[]; positions: Position[] } {
  const leaves: Leaf[] = [];
  const positions: Position[] = [];
  const walk = (choices: Choice[]) => {
    const p = replay(level, choices);
    if (p.offer === null) {
      leaves.push({ choices, spent: p.spent, loops: p.loops.length });
      return;
    }
    positions.push(p);
    walk([...choices, 'build']);
    const passed = [...choices, 'pass' as Choice];
    if (cutOff(replay(level, passed)).length === 0) walk(passed);
  };
  walk([]);
  return { leaves, positions };
}

/** The cheapest any finish from a position can cost, by trying every one. */
export function bestFinishByBruteForce(position: Position): number {
  const level = position.level;
  let best = Infinity;
  const walk = (choices: Choice[]) => {
    const p = replay(level, choices);
    if (p.offer === null) {
      best = Math.min(best, p.spent);
      return;
    }
    walk([...choices, 'build']);
    const passed = [...choices, 'pass' as Choice];
    if (cutOff(replay(level, passed)).length === 0) walk(passed);
  };
  walk([...position.choices]);
  return best;
}

export const orderNames = (level: Level, written = false) => offerOrder(level).map((i) => ropeName(level, i, written));
