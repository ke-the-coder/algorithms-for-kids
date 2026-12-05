/**
 * Sound: a soft click to pick a piece and a snap when it lands, a pop to take
 * one out and a dull bonk where it doesn't fit; a switch's two-tone click; a
 * rising hum as power climbs the board and a warm "ting" when a lamp lights;
 * Try every way's ticks, chimes and gentle "uh-oh"; a chime per hint; each
 * room's own sound (a door creak, a cupboard door, a baby's coo, a cheese
 * plop, Grandpa's footsteps); a fanfare with one chime per star, a yawn, the
 * XOR reveal's sparkle, and a soft tap per step on the map.
 *
 * All in C major, so whatever overlaps still belongs together. The scores are
 * plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';

const STORAGE_KEY = 'logic-gates.muted';

export type Cue =
  | 'pick'
  | 'putBack'
  | 'snap'
  | 'pop'
  | 'bonk'
  | 'swOn'
  | 'swOff'
  | 'ting'
  | 'tick'
  | 'chime'
  | 'uhoh'
  | 'hint'
  | 'creak'
  | 'cupboard'
  | 'coo'
  | 'plop'
  | 'steps'
  | 'win'
  | 'yawn'
  | 'sparkle'
  | 'tap'
  | 'blip'
  | 'open'
  | 'close'
  | 'undo';

export const SCORES: Record<Cue, readonly Part[]> = {
  pick: [tone(0, 'E5', 0.08, 0.24), tone(0.03, 'A5', 0.08, 0.14)],
  putBack: [tone(0, 'A5', 0.08, 0.18), tone(0.05, 'E5', 0.1, 0.16)],
  // A piece clicks into its spot.
  snap: [tone(0, 'C5', 0.05, 0.3, 'thump', 0.8), tone(0.03, 'G5', 0.12, 0.3), tone(0.06, 'C6', 0.16, 0.16, 'bell')],
  pop: [tone(0, 'G5', 0.06, 0.3, 'voice', 1.4), tone(0.06, 'C5', 0.1, 0.2)],
  bonk: [tone(0, 'C3', 0.16, 0.48, 'thump', 0.6), tone(0.02, 'G4', 0.1, 0.2, 'mallet', 0.8)],
  swOn: [tone(0, 'G4', 0.05, 0.3, 'thump', 0.9), tone(0.05, 'D5', 0.09, 0.3, 'mallet')],
  swOff: [tone(0, 'D5', 0.05, 0.28, 'thump', 0.9), tone(0.05, 'G4', 0.09, 0.28, 'mallet')],
  ting: [tone(0, 'E6', 0.5, 0.3, 'bell'), tone(0.04, 'C7', 0.4, 0.12, 'bell')],
  tick: [tone(0, 'A5', 0.04, 0.18, 'thump', 0.9)],
  chime: [tone(0, 'G5', 0.3, 0.22, 'bell'), tone(0.07, 'C6', 0.4, 0.22, 'bell')],
  // "Uh-oh": two notes down.
  uhoh: [tone(0, 'E4', 0.16, 0.3, 'voice', 1.01), tone(0.2, 'C4', 0.3, 0.3, 'voice', 0.96)],
  hint: [tone(0, 'E6', 0.5, 0.4, 'bell'), tone(0.13, 'A6', 0.7, 0.4, 'bell')],
  creak: [tone(0, 'D3', 0.5, 0.2, 'voice', 1.35), wash(0, [500, 900], 0.45, 0.05), tone(0.5, 'G3', 0.08, 0.2, 'thump')],
  cupboard: [tone(0, 'A3', 0.14, 0.18, 'voice', 1.2), wash(0, [700, 1100], 0.12, 0.04), tone(0.14, 'E4', 0.07, 0.24, 'thump')],
  // A baby's coo: up and down.
  coo: [tone(0, 'G5', 0.18, 0.16, 'voice', 1.12), tone(0.18, 'E5', 0.3, 0.14, 'voice', 0.94)],
  plop: [tone(0, 'C5', 0.1, 0.3, 'voice', 0.7), tone(0.06, 'G4', 0.12, 0.24, 'thump', 0.8)],
  steps: [tone(0, 'G3', 0.06, 0.18, 'thump', 0.7), tone(0.24, 'C4', 0.06, 0.16, 'thump', 0.7), tone(0.48, 'G3', 0.06, 0.16, 'thump', 0.7), tone(0.72, 'C4', 0.06, 0.14, 'thump', 0.7)],
  // "Ta-da-da-da DAAA".
  win: [
    tone(0, 'G4', 0.2, 0.42),
    tone(0.11, 'C5', 0.2, 0.42),
    tone(0.22, 'E5', 0.2, 0.42),
    tone(0.33, 'G5', 0.24, 0.42),
    tone(0.5, 'C5', 1.0, 0.18, 'bell'),
    tone(0.5, 'E5', 1.0, 0.18, 'bell'),
    tone(0.5, 'G5', 1.0, 0.18, 'bell'),
    tone(0.5, 'C6', 1.1, 0.3),
  ],
  yawn: [tone(0, 'E5', 0.35, 0.2, 'voice', 1.08), tone(0.35, 'A4', 0.6, 0.18, 'voice', 0.88)],
  sparkle: [
    tone(0, 'C6', 0.4, 0.28, 'bell'),
    tone(0.08, 'E6', 0.4, 0.28, 'bell'),
    tone(0.16, 'G6', 0.45, 0.28, 'bell'),
    tone(0.24, 'C7', 0.7, 0.28, 'bell'),
    wash(0.1, [3000, 6000], 0.5, 0.05),
  ],
  tap: [tone(0, 'G6', 0.18, 0.16, 'bell')],
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
  undo: [tone(0, 'E5', 0.08, 0.24), tone(0.06, 'C5', 0.12, 0.22)],
};

/** One chime per star, climbing the chord; three stars get a top note to finish. */
export function starScore(count: number): Part[] {
  const notes = ['C6', 'E6', 'G6'];
  const parts: Part[] = notes.slice(0, Math.max(0, Math.min(3, count))).map((note, i) => tone(0.4 + i * 0.35, note, 0.6, 0.4, 'bell'));
  if (count >= 3) parts.push(tone(0.4 + 1.05, 'C7', 0.9, 0.34, 'bell'));
  return parts;
}

/** Power climbing the board: a hum that rises for as long as it takes. */
export function humScore(seconds: number): Part[] {
  const length = Math.max(0.15, seconds);
  return [tone(0, 'C4', length, 0.1, 'voice', 1.5), wash(0, [300, 900], length, 0.03)];
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  stars(count: number): void {
    this.perform(starScore(count));
  }

  hum(seconds: number): void {
    this.perform(humScore(seconds));
  }
}
