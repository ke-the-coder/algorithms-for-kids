/**
 * Sound: each block has its own note (red lowest, then green, blue, purple),
 * played softly when it lifts and again, a little brighter, when it lands, so
 * a plan run plays as a tune. A ✓ earned chimes up; one lost blips down. The
 * trolley hums while it moves, and the fingers clack.
 *
 * All in C major, so whatever overlaps still belongs together. The scores are
 * plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';
import type { Block } from '../logic/rules';

const STORAGE_KEY = 'blocks-world.muted';

export type Cue =
  /** The fingers close on a block. */
  | 'clack'
  /** The fingers let go. */
  | 'release'
  /** A tap on an empty spot: a soft "boing". */
  | 'boing'
  /** The grabber bumps the top of a stack it can't lift from: a dull clunk, then the sung "uh-oh". */
  | 'stuck'
  /** OK on the stuck card. */
  | 'ok'
  /** "So close?": a curious two-note "hmm?". */
  | 'hmm'
  /** A ✓ earned. */
  | 'tick'
  /** A ✓ lost. */
  | 'untick'
  /** Go on a plan level: a whistle. */
  | 'whistle'
  /** A move joins the plan. */
  | 'plan'
  /** The plan is full: the strip shakes. */
  | 'full'
  /** The plan didn't build the picture. */
  | 'miss'
  /** Undo. */
  | 'rewind'
  /** Restart, Play again. */
  | 'restart'
  /** The hint question. */
  | 'hint'
  /** The hint shows the move. */
  | 'reveal'
  /** The picture is built. */
  | 'win'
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
  clack: [tone(0, 'G5', 0.05, 0.3, 'thump', 0.7), tone(0.035, 'D5', 0.05, 0.26, 'thump', 0.7)],
  release: [tone(0, 'D5', 0.05, 0.22, 'thump', 0.8), tone(0.04, 'A5', 0.06, 0.2, 'thump', 0.8)],
  boing: [tone(0, 'G3', 0.12, 0.42, 'thump', 1.6), tone(0.1, 'D4', 0.26, 0.3, 'thump', 0.7)],
  // A dull clunk on the stack, then the gentle sung "uh-oh".
  stuck: [
    tone(0, 'C3', 0.18, 0.5, 'thump', 0.7),
    wash(0, [900, 300], 0.12, 0.12),
    tone(0.3, 'G4', 0.24, 0.36, 'voice'),
    tone(0.57, 'E4', 0.6, 0.36, 'voice', 0.9),
  ],
  ok: [tone(0, 'E5', 0.12, 0.36), tone(0.08, 'G5', 0.2, 0.36)],
  // Up a step, then up and a little bent: a question.
  hmm: [tone(0, 'E4', 0.22, 0.34, 'voice', 1.02), tone(0.24, 'A4', 0.42, 0.34, 'voice', 1.06)],
  tick: [tone(0, 'E6', 0.3, 0.26, 'bell'), tone(0.07, 'G6', 0.36, 0.26, 'bell'), tone(0.14, 'C7', 0.5, 0.22, 'bell')],
  untick: [tone(0, 'G5', 0.1, 0.22, 'mallet', 0.85), tone(0.07, 'D5', 0.14, 0.2, 'mallet', 0.85)],
  // Two notes up, the second bending higher: a site whistle.
  whistle: [tone(0, 'G5', 0.16, 0.34, 'voice', 1.04), tone(0.2, 'D6', 0.42, 0.34, 'voice', 1.08)],
  plan: [tone(0, 'C6', 0.2, 0.24, 'bell'), tone(0.06, 'G6', 0.3, 0.2, 'bell')],
  full: [tone(0, 'D4', 0.08, 0.36, 'thump', 0.8), tone(0.09, 'D4', 0.08, 0.36, 'thump', 0.8), tone(0.18, 'C4', 0.18, 0.36, 'thump', 0.8)],
  miss: [tone(0, 'E5', 0.2, 0.32, 'voice'), tone(0.22, 'D5', 0.2, 0.32, 'voice'), tone(0.44, 'C5', 0.5, 0.32, 'voice', 0.97)],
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
};

/** Each block's own note: red lowest, then green, blue, purple. */
export const BLOCK_NOTES: Readonly<Record<Block, string>> = { R: 'C5', G: 'E5', B: 'G5', P: 'C6' };

/** Lifting a block: its note, soft. */
export function liftScore(block: Block): Part[] {
  return [tone(0, BLOCK_NOTES[block], 0.18, 0.26)];
}

/** Landing: its note a little brighter, with a soft knock under it. */
export function landScore(block: Block): Part[] {
  return [tone(0, 'C4', 0.1, 0.3, 'thump', 0.6), tone(0.01, BLOCK_NOTES[block], 0.28, 0.4), tone(0.01, BLOCK_NOTES[block], 0.5, 0.12, 'bell')];
}

/** The trolley's quiet motor, for as long as it moves. */
export function humScore(seconds: number): Part[] {
  const length = Math.max(0.15, seconds);
  return [tone(0, 'G2', length, 0.1, 'voice', 1.03), wash(0, [380, 420], length, 0.05)];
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

  lift(block: Block): void {
    this.perform(liftScore(block));
  }

  land(block: Block): void {
    this.perform(landScore(block));
  }

  hum(seconds: number): void {
    if (seconds > 0.05) this.perform(humScore(seconds));
  }

  stars(count: number): void {
    this.perform(starScore(count));
  }
}
