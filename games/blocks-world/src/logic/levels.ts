/** The levels, as data. Stacks are listed bottom to top. */
import type { Arrangement, Block, Spots } from './rules';

export interface Level {
  readonly id: number;
  readonly blocks: readonly Block[];
  /** One stack per spot: there is one spot per block. */
  readonly start: Spots;
  /** What sits on what; the spots don't matter. */
  readonly picture: Arrangement;
  /** A plan level: the child plans every move first, then presses Go. */
  readonly plan: boolean;
  /** The fewest moves, checked by a test. */
  readonly fewest: number;
  /** A line of its own under the map's title. */
  readonly mapNote?: { readonly zh: string; readonly en: string };
}

const RED_ON_GREEN = {
  en: '“Red on green” already has 2 ✓, but it is 3 moves from the picture.',
  zh: '“红在绿上”已经有 2 个 ✓，|离图里的塔却还有 3 步。',
};

export const LEVELS: readonly Level[] = [
  // Swap. Tapping red first is the natural first move, so the oops comes early.
  { id: 1, blocks: ['R', 'B'], start: [['R', 'B'], []], picture: [['B', 'R']], plan: false, fewest: 2 },
  // Build from the bottom; red on green first is "So close?".
  { id: 2, blocks: ['R', 'G', 'B'], start: [['R'], ['G'], ['B']], picture: [['B', 'G', 'R']], plan: false, fewest: 2, mapNote: RED_ON_GREEN },
  // Taking a tower apart to build it again, the other way up.
  { id: 3, blocks: ['R', 'G', 'B'], start: [[], ['B', 'G', 'R'], []], picture: [['R', 'G', 'B']], plan: false, fewest: 3 },
  // The Sussman anomaly, starting in its trap: "red on green" is done (2 ✓), and it has to come apart
  // before green can go on blue. Every child meets the trap, not just those who walk into it.
  { id: 4, blocks: ['R', 'G', 'B'], start: [['G', 'R'], ['B'], []], picture: [['B', 'G', 'R']], plan: false, fewest: 3, mapNote: RED_ON_GREEN },
  // Plan first, then Go.
  { id: 5, blocks: ['R', 'G', 'B', 'P'], start: [['R', 'B'], ['G', 'P'], [], []], picture: [['G', 'B', 'R', 'P']], plan: true, fewest: 4 },
  // A plan with the trap in it.
  {
    id: 6,
    blocks: ['R', 'G', 'B', 'P'],
    start: [['B', 'P', 'G'], ['R'], [], []],
    picture: [['B', 'G', 'R', 'P']],
    plan: true,
    fewest: 5,
    mapNote: {
      en: '“Red on green” looks right, but green is still on purple: 6 moves from the picture.',
      zh: '“红在绿上”看着对了，|可是绿积木还压在紫积木上：|离图里的塔还有 6 步。',
    },
  },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

export function nextLevel(level: Level): Level | null {
  return LEVELS.find((other) => other.id === level.id + 1) ?? null;
}
