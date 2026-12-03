/**
 * Sound: every carriage has its own note, red lowest, then yellow, blue and
 * green. It plays softly when the carriage starts to move, and again, a
 * little brighter, when it couples onto the train, so a whole win plays the
 * dotted picture as a tune. A soft clickety-clack runs under each roll, and
 * a soft thud stops it in the siding.
 *
 * All in C major, so whatever overlaps still belongs together. The scores
 * are plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';
import type { Car } from '../logic/rules';

const STORAGE_KEY = 'train-yard.muted';

export type Cue =
  /** "Not yet!": a gentle two-note "uh-uh". */
  | 'notYet'
  /** "Stuck!": River Crossing's sung "uh-oh". */
  | 'uhoh'
  /** "It's blocked!": a dull tap. */
  | 'blocked'
  /** A tap on a carriage already on the train. */
  | 'boop'
  /** "It can be done!": a curious "hmm?". */
  | 'hmm'
  /** A correct claim: a bright rising chime and a short whistle. */
  | 'right'
  /** Rolling a "Not yet!" carriage back. */
  | 'rollBack'
  /** The points lever. */
  | 'lever'
  /** Undo. */
  | 'rewind'
  /** Restart. */
  | 'restart'
  /** The hint question. */
  | 'hint'
  /** The hint shows the move. */
  | 'reveal'
  /** The finished train: the engine's two-tone whistle, then a small fanfare. */
  | 'win'
  /** A small button press: language, sound, OK. */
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

/** The engine's whistle: two notes sung together, held, twice. */
const WHISTLE: Part[] = [
  tone(0, 'D5', 0.34, 0.3, 'voice'),
  tone(0, 'F5', 0.34, 0.24, 'voice'),
  tone(0.42, 'D5', 0.6, 0.32, 'voice', 0.97),
  tone(0.42, 'F5', 0.6, 0.26, 'voice', 0.97),
];

export const SCORES: Record<Cue, readonly Part[]> = {
  notYet: [tone(0, 'E4', 0.16, 0.34, 'voice'), tone(0.22, 'C4', 0.26, 0.32, 'voice', 0.94)],
  // Sung rather than struck, and a little softer than the rest: it should be gentle.
  uhoh: [tone(0, 'G4', 0.24, 0.36, 'voice'), tone(0.27, 'E4', 0.6, 0.36, 'voice', 0.9)],
  blocked: [tone(0, 'D3', 0.12, 0.44, 'thump', 0.8), tone(0.09, 'D3', 0.1, 0.26, 'thump', 0.8)],
  boop: [tone(0, 'C6', 0.14, 0.26, 'bell')],
  hmm: [tone(0, 'D4', 0.32, 0.32, 'voice', 1.06), tone(0.36, 'G4', 0.3, 0.3, 'voice', 1.18)],
  right: [
    tone(0, 'C6', 0.4, 0.32, 'bell'),
    tone(0.09, 'E6', 0.4, 0.32, 'bell'),
    tone(0.18, 'G6', 0.45, 0.32, 'bell'),
    tone(0.27, 'C7', 0.8, 0.32, 'bell'),
    tone(0.62, 'G6', 0.12, 0.2, 'voice', 1.06),
    tone(0.76, 'C7', 0.3, 0.2, 'voice', 1.02),
  ],
  rollBack: [tone(0, 'E5', 0.12, 0.34), tone(0.08, 'C5', 0.2, 0.34)],
  lever: [tone(0, 'G5', 0.05, 0.22, 'thump', 0.7), tone(0.05, 'C5', 0.06, 0.2, 'thump', 0.7)],
  rewind: RUN_DOWN,
  restart: [...RUN_DOWN, tone(0.38, 'C5', 0.2, 0.46), tone(0.5, 'G5', 0.36, 0.46)],
  hint: [tone(0, 'E6', 0.5, 0.4, 'bell'), tone(0.13, 'A6', 0.7, 0.4, 'bell')],
  reveal: [
    tone(0, 'C6', 0.4, 0.32, 'bell'),
    tone(0.09, 'E6', 0.4, 0.32, 'bell'),
    tone(0.18, 'G6', 0.45, 0.32, 'bell'),
    tone(0.27, 'C7', 0.7, 0.32, 'bell'),
  ],
  win: [
    ...WHISTLE,
    tone(1.15, 'G4', 0.2, 0.42),
    tone(1.26, 'C5', 0.2, 0.42),
    tone(1.37, 'E5', 0.2, 0.42),
    tone(1.48, 'G5', 0.24, 0.42),
    tone(1.65, 'C5', 1.0, 0.18, 'bell'),
    tone(1.65, 'E5', 1.0, 0.18, 'bell'),
    tone(1.65, 'G5', 1.0, 0.18, 'bell'),
    tone(1.65, 'C6', 1.1, 0.3),
  ],
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
};

/** Each carriage's own note: red lowest, then yellow, blue and green. */
export const CAR_NOTES: Readonly<Record<Car, string>> = { R: 'C5', Y: 'E5', B: 'G5', G: 'A5' };

/** A carriage starting to move: its note, soft. */
export function startScore(car: Car): Part[] {
  return [tone(0, CAR_NOTES[car], 0.18, 0.26)];
}

/** Coupling onto the train: the note again, brighter, with a small bump under it. */
export function coupleScore(car: Car): Part[] {
  return [
    tone(0, 'C4', 0.08, 0.3, 'thump', 0.6),
    tone(0.01, CAR_NOTES[car], 0.3, 0.42),
    tone(0.01, CAR_NOTES[car], 0.5, 0.18, 'bell'),
  ];
}

/** A soft thud as a carriage stops in the siding (or at the front of the waiting line). */
export function thudScore(): Part[] {
  return [tone(0, 'G3', 0.16, 0.36, 'thump', 0.7)];
}

/** Clickety-clack: soft pairs of clicks for as long as the carriage rolls. */
export function clackScore(seconds: number): Part[] {
  const parts: Part[] = [];
  for (let at = 0.08; at < seconds - 0.1; at += 0.26) {
    parts.push(wash(at, [2600, 1800], 0.035, 0.09), wash(at + 0.07, [2400, 1600], 0.035, 0.07));
  }
  return parts;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  start(car: Car, seconds: number): void {
    this.perform([...startScore(car), ...clackScore(seconds)]);
  }

  couple(car: Car): void {
    this.perform(coupleScore(car));
  }

  thud(): void {
    this.perform(thudScore());
  }
}
