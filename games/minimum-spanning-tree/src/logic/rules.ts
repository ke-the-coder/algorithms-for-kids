/**
 * The rules of thumb a child might try, played out exactly. They are for the
 * tests (and for checking a level by hand): on every level, only the real
 * question always wins.
 *
 * - Build unless it closes a loop: build every rope whose islands aren't
 *   joined yet. Exactly right when the ropes come cheapest first.
 * - No thanks unless it's the last way: build only when letting go would cut
 *   an island off. Exactly right when the most expensive come first.
 * - Only ropes up to a price: build a rope that costs that much or less and
 *   doesn't close a loop, say no thanks to the rest, and stop at the first
 *   island cut off.
 */
import type { Choice, IslandId, Level } from './levels';
import { cutOff, replay, type Position } from './play';
import { starsFor } from './solver';

export type Rule = { readonly kind: 'loop' } | { readonly kind: 'last-way' } | { readonly kind: 'limit'; readonly price: number };

export interface RuleGame {
  readonly choices: readonly Choice[];
  readonly spent: number;
  /** Null when an island was cut off before everyone was joined. */
  readonly stars: number | null;
  readonly strand: { readonly rope: number; readonly islands: readonly IslandId[] } | null;
}

function choose(rule: Rule, position: Position): Choice {
  const { level } = position;
  const i = position.offer as number;
  const rope = level.ropes[i];
  const joined = position.groups.same(rope.a, rope.b);
  if (rule.kind === 'loop') return joined ? 'pass' : 'build';
  if (rule.kind === 'last-way') return cutOff(replay(level, [...position.choices, 'pass'])).length ? 'build' : 'pass';
  return rope.price <= rule.price && !joined ? 'build' : 'pass';
}

export function playRule(level: Level, rule: Rule): RuleGame {
  let position = replay(level, []);
  while (position.offer !== null) {
    const choice = choose(rule, position);
    const next = replay(level, [...position.choices, choice]);
    if (choice === 'pass') {
      const off = cutOff(next);
      if (off.length) return { choices: next.choices, spent: next.spent, stars: null, strand: { rope: position.offer, islands: off } };
    }
    position = next;
  }
  return { choices: position.choices, spent: position.spent, stars: starsFor(level, position.spent), strand: null };
}
