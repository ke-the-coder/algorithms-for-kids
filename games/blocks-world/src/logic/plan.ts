/**
 * Plan levels: the child lines up every move in their head first, then
 * presses Go and the crane does them all. A plan is a list of moves on spots,
 * starting from the level's real start, so running it is just making its
 * moves one after another.
 */
import { applyMove, isMatch, tryMove, type Arrangement, type Block, type Move, type Spots } from './rules';

/** The longest plan the strip takes. */
export const PLAN_LIMIT = 12;

export type Plan = readonly Move[];

/** The spots a plan leaves, imagined: the start with every planned move made. */
export function imagined(start: Spots, plan: Plan): Spots {
  return plan.reduce(applyMove, start);
}

export type PlanAttempt =
  /** The step joins the plan. */
  | { readonly kind: 'added'; readonly plan: Plan; readonly spots: Spots }
  /** Planning catches a covered block, as the crane would. */
  | { readonly kind: 'covered'; readonly onTop: Block }
  /** Back on its own spot, or a lone block to another empty spot: nothing for the plan. */
  | { readonly kind: 'back' }
  /** The plan is already as long as it can be. */
  | { readonly kind: 'full' };

/** Whether a block can be picked up to plan a step with it. */
export function canPlanMore(plan: Plan): boolean {
  return plan.length < PLAN_LIMIT;
}

/** Plans moving `block` onto spot `to`, from wherever the plan has got to. */
export function addStep(start: Spots, plan: Plan, block: Block, to: number): PlanAttempt {
  const attempt = tryMove(imagined(start, plan), block, to);
  if (attempt.kind === 'covered') return { kind: 'covered', onTop: attempt.onTop };
  // A tidy-up changes nothing in the picture's terms, so the plan has nothing to keep.
  if (attempt.kind !== 'move') return { kind: 'back' };
  if (!canPlanMore(plan)) return { kind: 'full' };
  return { kind: 'added', plan: [...plan, attempt.move], spots: attempt.spots };
}

/** Takes back the last planned move. */
export function removeStep(plan: Plan): Plan {
  return plan.slice(0, -1);
}

/** One picture in the strip: the spots after a step, with the moved block outlined. */
export interface Tile {
  readonly spots: Spots;
  readonly moved: Block;
}

export function planTiles(start: Spots, plan: Plan): Tile[] {
  const tiles: Tile[] = [];
  let spots = start;
  for (const move of plan) {
    spots = applyMove(spots, move);
    tiles.push({ spots, moved: move.block });
  }
  return tiles;
}

export interface Run {
  /** The spots before each move and after the last: `along[i]` is before move i. */
  readonly along: readonly Spots[];
  readonly end: Spots;
  readonly matched: boolean;
}

/** Carries out a plan from the start. */
export function runPlan(start: Spots, plan: Plan, picture: Arrangement): Run {
  const along: Spots[] = [start];
  let spots = start;
  for (const move of plan) {
    spots = applyMove(spots, move);
    along.push(spots);
  }
  return { along, end: spots, matched: isMatch(spots, picture) };
}
