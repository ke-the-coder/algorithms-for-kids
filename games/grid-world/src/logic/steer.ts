/**
 * Level 1: Bobo alone, steered one step at a time. The child picks a square
 * next to him (not a rock; the water and the fish can be picked), the ice
 * spinner decides what happens, and a splash puts him back on the start.
 */
import type { Level } from './levels';
import { choose, outcomes, waysFrom, type Dir, type Draw, type Outcome, type Square } from './rules';
import { bestSign, isLongWay } from './solver';

/** What happened, as Bobo feels it. */
export type StepKind = 'straight' | 'slide' | 'bump' | 'splash' | 'fish';

export interface Steered {
  readonly aim: Dir;
  readonly outcome: Outcome;
  /** The spinner's slice and where in it to stop. */
  readonly draw: Draw;
  readonly kind: StepKind;
  /** Where Bobo ends up (in the water after a splash; the game then sends him back to the start). */
  readonly to: Square;
}

/** The ways Bobo can go from `at`: any square next to him that isn't a rock. */
export const aimsFrom = (level: Level, at: Square): Dir[] => waysFrom(level.pond, at);

/** One step: the ice decides, from the random number `x` in [0, 1). */
export function steer(level: Level, at: Square, aim: Dir, x: number): Steered {
  const draw = choose(level.ice, x);
  const outcome = outcomes(level.pond, level.ice, at, aim)[draw.index];
  const kind: StepKind =
    outcome.kind === 'bump' ? 'bump' : outcome.kind === 'water' ? 'splash' : outcome.kind === 'fish' ? 'fish' : outcome.aimed ? 'straight' : 'slide';
  return { aim, outcome, draw, kind, to: outcome.to };
}

/** Level 1's verdict on a move, before it is made. The signpost levels never call a move safe or risky. */
export type Verdict = 'safe' | 'risky' | 'water' | 'fish';

export function verdict(level: Level, at: Square, aim: Dir): Verdict {
  const [main, ...sides] = outcomes(level.pond, level.ice, at, aim);
  if (main.kind === 'fish') return 'fish';
  if (main.kind === 'water') return 'water';
  return sides.some((o) => o.kind === 'water') ? 'risky' : 'safe';
}

export type SteerHint = {
  readonly dir: Dir;
  /** Why: the fish is right there, the long way round, a little risky but the best there is, or safe. */
  readonly why: 'fish' | 'long' | 'risky' | 'safe';
  /** Bobo's square is one where the best move goes the long way. */
  readonly longWay: boolean;
};

/** The hint on level 1: the best move from Bobo's square, and why. */
export function steerHint(level: Level, at: Square): SteerHint {
  const dir = bestSign(level, at);
  const longWay = isLongWay(level, at);
  const v = verdict(level, at, dir);
  const why = v === 'fish' ? 'fish' : longWay ? 'long' : v === 'risky' ? 'risky' : 'safe';
  return { dir, why, longWay };
}
