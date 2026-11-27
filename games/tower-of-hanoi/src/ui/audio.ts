/**
 * Sound: every turtle has its own note, lower for bigger turtles, played
 * softly when it is picked up and again when it lands. Frog's trick plays
 * those notes quickly, one per move, so the recursion is heard as a tune:
 * little, middle, little, big, little, middle, little…
 *
 * All in C major, so whatever overlaps still belongs together. The scores
 * are plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, type Part } from '@shared/audio';

const STORAGE_KEY = 'tower-of-hanoi.muted';

export type Cue =
  /** A tap on an empty rock: a soft "boing". */
  | 'boing'
  /** The too-heavy card: River Crossing's sung "uh-oh". */
  | 'uhoh'
  /** Put it back, after too heavy. */
  | 'putBack'
  /** Frog's trick switches on. */
  | 'frogOn'
  /** Frog's trick switches off without moving. */
  | 'frogOff'
  /** Frog talks (its card appears). */
  | 'ribbit'
  /** Undo. */
  | 'rewind'
  /** Restart, Play again. */
  | 'restart'
  /** The hint question. */
  | 'hint'
  /** The hint shows the move. */
  | 'reveal'
  /** Everyone is in the sun. */
  | 'win'
  /** A small button press: language, sound. */
  | 'blip'
  /** The map or a new level opens. */
  | 'open'
  /** The map closes. */
  | 'close'
  /** The ladder's "?" turns into its number. */
  | 'sparkle';

const RUN_DOWN: Part[] = [
  tone(0, 'A5', 0.1, 0.4),
  tone(0.05, 'G5', 0.1, 0.4),
  tone(0.1, 'E5', 0.1, 0.4),
  tone(0.15, 'D5', 0.1, 0.4),
  tone(0.2, 'C5', 0.22, 0.42),
];

export const SCORES: Record<Cue, readonly Part[]> = {
  boing: [tone(0, 'G3', 0.12, 0.42, 'thump', 1.6), tone(0.1, 'D4', 0.26, 0.3, 'thump', 0.7)],
  // Sung rather than struck, and a little softer than the rest: it should be gentle.
  uhoh: [tone(0, 'G4', 0.24, 0.36, 'voice'), tone(0.27, 'E4', 0.6, 0.36, 'voice', 0.9)],
  putBack: [tone(0, 'E5', 0.12, 0.36), tone(0.08, 'C5', 0.2, 0.36)],
  frogOn: [tone(0, 'D4', 0.1, 0.42, 'voice', 1.3), tone(0.12, 'G4', 0.16, 0.42, 'voice', 1.2)],
  frogOff: [tone(0, 'G4', 0.12, 0.36, 'voice', 0.85), tone(0.12, 'D4', 0.18, 0.32, 'voice', 0.85)],
  ribbit: [tone(0, 'A3', 0.09, 0.4, 'voice', 1.25), tone(0.1, 'C4', 0.12, 0.4, 'voice', 1.3)],
  rewind: RUN_DOWN,
  restart: [...RUN_DOWN, tone(0.38, 'C5', 0.2, 0.46), tone(0.5, 'G5', 0.36, 0.46)],
  hint: [tone(0, 'E6', 0.5, 0.4, 'bell'), tone(0.13, 'A6', 0.7, 0.4, 'bell')],
  reveal: [
    tone(0, 'C6', 0.4, 0.32, 'bell'),
    tone(0.09, 'E6', 0.4, 0.32, 'bell'),
    tone(0.18, 'G6', 0.45, 0.32, 'bell'),
    tone(0.27, 'C7', 0.7, 0.32, 'bell'),
  ],
  // "Ta-da-da-da DAAA": up the chord, then the whole chord at once.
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
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
  sparkle: [tone(0, 'G6', 0.5, 0.3, 'bell'), tone(0.08, 'C7', 0.6, 0.3, 'bell'), tone(0.16, 'E7', 0.8, 0.26, 'bell')],
};

/** Each turtle's own note, smallest first: the littlest sings highest. */
export const TURTLE_NOTES: readonly string[] = ['G5', 'E5', 'C5', 'G4', 'E4'];

export function turtleNote(turtle: number): string {
  return TURTLE_NOTES[Math.max(0, Math.min(TURTLE_NOTES.length - 1, turtle))];
}

/** Picking a turtle up: its note, soft and short. */
export function pickScore(turtle: number): Part[] {
  return [tone(0, turtleNote(turtle), 0.16, 0.3)];
}

/** A turtle landing: its note with a soft knock under it. */
export function landScore(turtle: number): Part[] {
  return [tone(0, 'C4', 0.1, 0.32, 'thump', 0.6), tone(0.01, turtleNote(turtle), 0.22, 0.4)];
}

/** One of Frog's quick moves: just the turtle's note, so the moves play as a tune. */
export function hopScore(turtle: number): Part[] {
  return [tone(0, turtleNote(turtle), 0.2, 0.42), tone(0, 'C4', 0.06, 0.18, 'thump', 0.6)];
}

/** One chime per star, climbing the chord; three stars get a top note to finish. */
export function starScore(count: number): Part[] {
  const notes = ['C6', 'E6', 'G6'];
  const parts: Part[] = notes
    .slice(0, Math.max(0, Math.min(3, count)))
    .map((note, index) => tone(index * 0.17, note, 0.6, 0.4, 'bell'));
  if (count >= 3) parts.push(tone(0.51, 'C7', 0.9, 0.34, 'bell'));
  return parts;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  pick(turtle: number): void {
    this.perform(pickScore(turtle));
  }

  land(turtle: number): void {
    this.perform(landScore(turtle));
  }

  hop(turtle: number): void {
    this.perform(hopScore(turtle));
  }

  stars(count: number): void {
    this.perform(starScore(count));
  }
}
