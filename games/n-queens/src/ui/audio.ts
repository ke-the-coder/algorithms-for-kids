/**
 * Sound. Every cave has a note, low on the left and high on the right, so a
 * dragon moving in plays its cave's note, and a finished way plays as a tune:
 * each dragon's cave from the top ledge down, one note each. Every way sounds
 * different, and a way and its mirror image sound like each other turned
 * upside down.
 *
 * All in C major pentatonic, so whatever overlaps still belongs together.
 * The scores are plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';

const STORAGE_KEY = 'n-queens.muted';

export type Cue =
  /** A tap that can't do anything: a soft "boing". */
  | 'boing'
  /** The wrong move: a shy two-note "eep". */
  | 'eep'
  /** Stuck: River Crossing's sung "uh-oh". */
  | 'uhoh'
  /** Put it back, after the wrong move. */
  | 'putBack'
  /** Go back: a falling slide. */
  | 'back'
  /** Footprints appear: a soft "pff". */
  | 'pff'
  /** A dragon looks around (tapped to see its sight lines again). */
  | 'look'
  /** Restart, Find another way. */
  | 'restart'
  /** The hint question. */
  | 'hint'
  /** The hint shows the move. */
  | 'reveal'
  /** The fanfare after a win's tune. */
  | 'fanfare'
  /** A small button press: language, sound. */
  | 'blip'
  /** The map or a new level opens. */
  | 'open'
  /** The map closes. */
  | 'close';

const RUN_DOWN: Part[] = [
  tone(0, 'A5', 0.1, 0.4),
  tone(0.05, 'G5', 0.1, 0.4),
  tone(0.1, 'E5', 0.1, 0.4),
  tone(0.15, 'D5', 0.1, 0.4),
  tone(0.2, 'C5', 0.22, 0.42),
];

export const SCORES: Record<Cue, readonly Part[]> = {
  boing: [tone(0, 'G3', 0.12, 0.42, 'thump', 1.6), tone(0.1, 'D4', 0.26, 0.3, 'thump', 0.7)],
  eep: [tone(0, 'E6', 0.1, 0.3, 'voice', 1.12), tone(0.13, 'G6', 0.16, 0.28, 'voice', 1.08)],
  // Sung rather than struck, and a little softer than the rest: it should be gentle.
  uhoh: [tone(0, 'G4', 0.24, 0.36, 'voice'), tone(0.27, 'E4', 0.6, 0.36, 'voice', 0.9)],
  putBack: [tone(0, 'E5', 0.12, 0.36), tone(0.08, 'C5', 0.2, 0.36)],
  back: [tone(0, 'G5', 0.42, 0.34, 'voice', 0.55), tone(0.02, 'C4', 0.1, 0.2, 'thump', 0.7)],
  pff: [wash(0, [2400, 700], 0.22, 0.3)],
  look: [tone(0, 'C6', 0.35, 0.22, 'bell'), tone(0.06, 'G6', 0.45, 0.2, 'bell')],
  restart: [...RUN_DOWN, tone(0.38, 'C5', 0.2, 0.46), tone(0.5, 'G5', 0.36, 0.46)],
  hint: [tone(0, 'E6', 0.5, 0.4, 'bell'), tone(0.13, 'A6', 0.7, 0.4, 'bell')],
  reveal: [
    tone(0, 'C6', 0.4, 0.32, 'bell'),
    tone(0.09, 'E6', 0.4, 0.32, 'bell'),
    tone(0.18, 'G6', 0.45, 0.32, 'bell'),
    tone(0.27, 'C7', 0.7, 0.32, 'bell'),
  ],
  // "Ta-da-da-da DAAA": up the chord, then the whole chord at once.
  fanfare: [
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
};

/** The cave notes for each size, left to right: low to high, evenly up the pentatonic scale. */
export const CAVE_NOTES: Readonly<Record<number, readonly string[]>> = {
  4: ['C5', 'E5', 'G5', 'C6'],
  5: ['C5', 'D5', 'E5', 'G5', 'A5'],
  6: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'],
};

export function caveNote(size: number, cave: number): string {
  const notes = CAVE_NOTES[size] ?? CAVE_NOTES[6];
  return notes[Math.max(0, Math.min(notes.length - 1, cave))];
}

/** A dragon moving in: its cave's note with a soft knock under it. */
export function landScore(size: number, cave: number): Part[] {
  return [tone(0, 'C4', 0.1, 0.3, 'thump', 0.6), tone(0.01, caveNote(size, cave), 0.32, 0.42)];
}

/** Soft ticks as ✗ marks pop in, one at each delay (in seconds). */
export function tickScore(delays: readonly number[]): Part[] {
  return delays.map((at) => tone(at, 'A6', 0.05, 0.12, 'thump', 0.8));
}

/**
 * A way as a tune: each dragon's cave from the top down, one note each.
 * `bright` plays it an octave up as bells, for the win.
 */
export function tuneScore(size: number, way: readonly number[], bright = false): Part[] {
  const step = bright ? 0.16 : 0.2;
  return way.map((cave, index) => {
    const note = caveNote(size, cave);
    const up = bright ? note.replace(/\d$/, (octave) => String(Number(octave) + 1)) : note;
    return tone(index * step, up, bright ? 0.5 : 0.3, bright ? 0.34 : 0.4, bright ? 'bell' : 'mallet');
  });
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  land(size: number, cave: number): void {
    this.perform(landScore(size, cave));
  }

  ticks(delays: readonly number[]): void {
    if (delays.length) this.perform(tickScore(delays));
  }

  /** The way as a tune, then the brighter version and the fanfare. */
  winTune(size: number, way: readonly number[]): void {
    const plain = tuneScore(size, way);
    const bright = tuneScore(size, way, true);
    const brightAt = way.length * 0.2 + 0.25;
    const fanfareAt = brightAt + way.length * 0.16 + 0.2;
    this.perform([
      ...plain,
      ...bright.map((part) => ({ ...part, at: part.at + brightAt })),
      ...SCORES.fanfare.map((part) => ({ ...part, at: part.at + fanfareAt })),
    ]);
  }
}
