/**
 * Sound: a short musical cue for each moment that matters, all in C major so
 * whatever overlaps still sounds like it belongs together.
 *
 * Picking rises with each acorn; acorns plop into a basket; Beep gives one
 * soft beep per move it weighs, a bright chirp when it sees a win and a
 * falling "boop" when every move looks bad. The wrong move gets River
 * Crossing's sung "uh-oh"; a win gets a fanfare with one chime per star, and
 * a loss a gentle two-note "good game".
 *
 * The scores are plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, type Part } from '@shared/audio';

const STORAGE_KEY = 'take-away.muted';

export type Cue =
  /** An acorn is put back. */
  | 'unpick'
  /** An acorn lands in a basket. */
  | 'plop'
  /** Beep starts thinking. */
  | 'think'
  /** Beep weighs one move (one per row of its bubble). */
  | 'weigh'
  /** "I can win from here!" */
  | 'chirp'
  /** "Every move looks bad for me." */
  | 'boop'
  /** Beep can't see far enough: a small shrug. */
  | 'shrug'
  /** A tap that can't do anything yet. */
  | 'nope'
  /** The wrong-move card. */
  | 'uhoh'
  /** Going back: undo, take a move back, go back to where it turned. */
  | 'rewind'
  /** Starting a game again. */
  | 'restart'
  /** The hint question appears. */
  | 'hint'
  /** The hint shows the move. */
  | 'reveal'
  /** The child won. */
  | 'win'
  /** Beep won: a gentle "good game". */
  | 'goodGame'
  /** A small button press: language, sound, who goes first. */
  | 'blip'
  /** A view opens: the map, the levels. */
  | 'open'
  /** A view closes. */
  | 'close';

const RUN_DOWN: Part[] = [
  tone(0, 'A5', 0.1, 0.4),
  tone(0.05, 'G5', 0.1, 0.4),
  tone(0.1, 'E5', 0.1, 0.4),
  tone(0.15, 'D5', 0.1, 0.4),
  tone(0.2, 'C5', 0.22, 0.42),
];

export const SCORES: Record<Cue, readonly Part[]> = {
  unpick: [tone(0, 'A5', 0.12, 0.4), tone(0.06, 'E5', 0.18, 0.4)],
  plop: [tone(0, 'G4', 0.12, 0.5, 'thump', 0.6), tone(0.02, 'C5', 0.14, 0.3)],
  think: [tone(0, 'E5', 0.16, 0.3, 'bell'), tone(0.12, 'G5', 0.22, 0.3, 'bell')],
  weigh: [tone(0, 'A5', 0.12, 0.3, 'bell')],
  chirp: [tone(0, 'G5', 0.12, 0.46), tone(0.1, 'C6', 0.3, 0.46)],
  boop: [tone(0, 'E4', 0.5, 0.4, 'voice', 0.8)],
  shrug: [tone(0, 'D5', 0.14, 0.36), tone(0.13, 'D5', 0.2, 0.32)],
  nope: [tone(0, 'F4', 0.13, 0.46), tone(0.15, 'D4', 0.2, 0.46)],
  // Sung rather than struck, and a little softer than the rest: it should be gentle.
  uhoh: [tone(0, 'G4', 0.24, 0.36, 'voice'), tone(0.27, 'E4', 0.6, 0.36, 'voice', 0.9)],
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
  // Two soft notes that settle, like "good game": friendly, not sad.
  goodGame: [tone(0, 'E5', 0.3, 0.38, 'bell'), tone(0.22, 'C5', 0.6, 0.38, 'bell')],
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
};

/** The scale the picking ticks climb: one step per acorn picked. */
const PICK_NOTES = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'];

/** A soft tick for the `count`-th acorn picked, a step higher each time. */
export function pickScore(count: number): Part[] {
  const note = PICK_NOTES[Math.max(0, Math.min(PICK_NOTES.length - 1, count - 1))];
  return [tone(0, note, 0.14, 0.42)];
}

/** One chime per star, climbing the chord; three stars get a top note to finish. */
export function starScore(count: number): Part[] {
  const notes = ['C6', 'E6', 'G6'];
  const parts: Part[] = notes.slice(0, Math.max(0, Math.min(3, count))).map((note, index) => tone(index * 0.17, note, 0.6, 0.4, 'bell'));
  if (count >= 3) parts.push(tone(0.51, 'C7', 0.9, 0.34, 'bell'));
  return parts;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  pick(count: number): void {
    this.perform(pickScore(count));
  }

  stars(count: number): void {
    this.perform(starScore(count));
  }
}
