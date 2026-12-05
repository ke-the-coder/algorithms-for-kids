/**
 * Hints, worked out by the solver from wherever the child is (or, on a plan
 * level, from wherever the plan has got to in their head).
 *
 * The first ask is a question about the bottom of the picture: it points at
 * building from the bottom up, and at the crane's rule, without naming a
 * move. The second ask is the next move of a shortest plan.
 */
import { nextStep, shortestSteps } from './solver';
import {
  spotOf,
  stepToMove,
  underOf,
  type Arrangement,
  type Block,
  type Spots,
  type Stack,
  type Support,
} from './rules';

/** The first ask: the picture's stack, with its bottom block to think about. */
export function firstHint(picture: Arrangement): { readonly stack: Stack; readonly bottom: Block } {
  const stack = picture.reduce((tallest, other) => (other.length > tallest.length ? other : tallest), picture[0]);
  return { stack, bottom: stack[0] };
}

export type SecondHint =
  /** Nothing held: lift `block` (pointed at) and put it on `onto`. `under` is what it sits on now. */
  | { readonly kind: 'lift'; readonly block: Block; readonly onto: Support; readonly under: Support; readonly spot: number }
  /** The right block is held: put it on `onto`, which is spot `spot`. */
  | { readonly kind: 'put'; readonly block: Block; readonly onto: Support; readonly spot: number }
  /** A block that doesn't start a shortest plan is held: put it back on its own spot. */
  | { readonly kind: 'back'; readonly block: Block; readonly spot: number };

/**
 * The second ask from `spots`, where `held` (if any) is still standing on top
 * of its own spot. `null` once the picture is built.
 */
export function secondHint(picture: Arrangement, spots: Spots, held: Block | null = null): SecondHint | null {
  if (held) {
    const from = spotOf(spots, held);
    const steps = shortestSteps(picture, spots).filter((step) => step.block === held);
    if (steps.length === 0) {
      if (!nextStep(picture, spots)) return null;
      return { kind: 'back', block: held, spot: from };
    }
    const step = steps[0];
    return { kind: 'put', block: held, onto: step.onto, spot: stepToMove(spots, step).to };
  }
  const step = nextStep(picture, spots);
  if (!step) return null;
  const move = stepToMove(spots, step);
  return { kind: 'lift', block: step.block, onto: step.onto, under: underOf(spots, step.block), spot: move.from };
}
