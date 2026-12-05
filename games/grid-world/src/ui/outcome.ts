/**
 * The five outcome colours, used the same way in the fan, the wheel, the
 * legend and the map's sums: where you aim, a slide, a bump, the water and the
 * fish.
 */
import type { Outcome } from '../logic/rules';

export type Tone = 'main' | 'side' | 'bump' | 'water' | 'fish';

export const TONE: Readonly<Record<Tone, string>> = {
  main: '#FF8F3F',
  side: '#3E9BD6',
  bump: '#8FA3BA',
  water: '#EC5A43',
  fish: '#F2B417',
};

/** Two shades of each, for the wheel's alternating slices. */
export const SHADES: Readonly<Record<Tone, readonly [string, string]>> = {
  main: ['#FF8F3F', '#FFA864'],
  side: ['#3E9BD6', '#64B3E3'],
  bump: ['#9AAEC4', '#B3C3D4'],
  water: ['#EC5A43', '#F27C67'],
  fish: ['#F2B417', '#FFD24A'],
};

export function toneOf(outcome: Outcome): Tone {
  if (outcome.kind === 'water') return 'water';
  if (outcome.kind === 'bump') return 'bump';
  if (outcome.kind === 'fish') return 'fish';
  return outcome.aimed ? 'main' : 'side';
}
