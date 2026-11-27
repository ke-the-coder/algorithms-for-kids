/**
 * The six levels. Each one changes a single thing, so the child has to find
 * the pattern again: Beep looks further, the child gets to choose who goes
 * first, a third count is allowed, the last one becomes prickly, and finally
 * the counts stop making a simple step.
 */
import type { Level } from './rules';

export const LEVELS: readonly Level[] = [
  // Grab the golden acorn when you can; never leave Beep 1 or 2.
  { id: 1, piles: [7, 5, 8], take: [1, 2], lastWins: true, lookAhead: 1, first: 'you' },
  // Leave Beep 3, and the golden acorn is yours. From 9, go second.
  { id: 2, piles: [8, 9, 10], take: [1, 2], lastWins: true, lookAhead: 2, first: 'choose' },
  // Leave a multiple of 3 every time; one slip loses.
  { id: 3, piles: [10, 12, 11], take: [1, 2], lastWins: true, lookAhead: 'end', first: 'choose' },
  // The pattern is now 4, 8, 12; from 12, let Beep go first.
  { id: 4, piles: [12, 10, 13], take: [1, 2, 3], lastWins: true, lookAhead: 'end', first: 'choose' },
  // Nobody wants the last one; the magic piles shift to 1, 4, 7, 10.
  { id: 5, piles: [10, 9, 11], take: [1, 2], lastWins: false, lookAhead: 'end', first: 'choose' },
  // No simple step any more; the map shows the pattern.
  { id: 6, piles: [13, 11, 14], take: [1, 3, 4], lastWins: true, lookAhead: 'end', first: 'choose' },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

/** How many of Beep's three antenna lights are lit: how far it looks. */
export function lightsFor(level: Level): 1 | 2 | 3 {
  return level.lookAhead === 1 ? 1 : level.lookAhead === 2 ? 2 : 3;
}

/** The biggest pile any level uses. Layouts make room for one more. */
export const MAX_PILE = Math.max(...LEVELS.flatMap((level) => level.piles));
