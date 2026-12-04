/**
 * Sound: every dot on the mat has a note of a rising scale, ending on the
 * price's dot, so a coin plays a quick run over the dots it covers and
 * filling the mat climbs to the top note. A 3 + 3 payment sounds like two
 * runs, and 4 + 1 + 1 like a run and two single steps.
 *
 * All in C major; the price's dot is always C6, so a full mat always ends on
 * home. The scores are plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';

const STORAGE_KEY = 'coin-change.muted';

export type Cue =
  /** A coin landing on the mat: a soft clink. */
  | 'clink'
  /** Paying too much: River Crossing's sung "uh-oh". */
  | 'uhoh'
  /** "Even fewer?": a curious two-note "hmm?". */
  | 'hmm'
  /** A jar pouring: a glassy tumble. */
  | 'tumble'
  /** A lid going on. */
  | 'pop'
  /** The pencil writing a label. */
  | 'write'
  /** A payment taken: the cash register. */
  | 'kaching'
  /** The win fanfare. */
  | 'fanfare'
  /** Taking a coin back. */
  | 'back'
  /** Pay pressed too early, or a tap that can't happen now. */
  | 'nope'
  /** Restart, Try again. */
  | 'restart'
  /** The hint question. */
  | 'hint'
  /** The hint shows the move. */
  | 'reveal'
  /** A small button press: language, sound, closing a card. */
  | 'blip'
  /** The map or a new level opens. */
  | 'open'
  /** The map closes. */
  | 'close';

export const SCORES: Record<Cue, readonly Part[]> = {
  clink: [tone(0, 'E7', 0.09, 0.16, 'bell'), tone(0.03, 'B6', 0.12, 0.12, 'bell'), tone(0, 'G3', 0.06, 0.2, 'thump', 0.8)],
  // Sung rather than struck, and a little softer than the rest: it should be gentle.
  uhoh: [tone(0, 'G4', 0.24, 0.36, 'voice'), tone(0.27, 'E4', 0.6, 0.36, 'voice', 0.9)],
  hmm: [tone(0, 'D4', 0.32, 0.32, 'voice', 1.06), tone(0.36, 'G4', 0.3, 0.3, 'voice', 1.18)],
  tumble: [
    tone(0, 'G6', 0.18, 0.2, 'bell'),
    tone(0.06, 'D7', 0.14, 0.16, 'bell'),
    tone(0.11, 'B6', 0.16, 0.18, 'bell'),
    tone(0.17, 'E7', 0.12, 0.14, 'bell'),
    tone(0.22, 'A6', 0.2, 0.18, 'bell'),
    wash(0, [5200, 2600], 0.3, 0.07),
  ],
  pop: [tone(0, 'C5', 0.08, 0.4, 'thump', 1.6), tone(0.02, 'G6', 0.18, 0.2, 'bell')],
  write: [wash(0, [3800, 3000], 0.08, 0.08), wash(0.14, [4200, 3200], 0.1, 0.08), wash(0.3, [3600, 2800], 0.08, 0.08), wash(0.44, [4400, 3400], 0.12, 0.08)],
  kaching: [
    tone(0, 'C7', 0.12, 0.26, 'bell'),
    tone(0.07, 'E7', 0.5, 0.3, 'bell'),
    wash(0.06, [6000, 3000], 0.18, 0.12),
    tone(0, 'G3', 0.08, 0.3, 'thump', 0.7),
  ],
  fanfare: [
    tone(0, 'G4', 0.18, 0.4),
    tone(0.12, 'C5', 0.18, 0.4),
    tone(0.24, 'E5', 0.18, 0.4),
    tone(0.36, 'G5', 0.26, 0.42),
    tone(0.56, 'E5', 0.14, 0.36),
    tone(0.68, 'G5', 0.18, 0.4),
    tone(0.86, 'C5', 1.0, 0.18, 'bell'),
    tone(0.86, 'E5', 1.0, 0.18, 'bell'),
    tone(0.86, 'G5', 1.0, 0.18, 'bell'),
    tone(0.86, 'C6', 1.1, 0.32),
  ],
  back: [tone(0, 'G5', 0.1, 0.32), tone(0.07, 'D5', 0.18, 0.3)],
  nope: [tone(0, 'D3', 0.12, 0.44, 'thump', 0.8), tone(0.09, 'D3', 0.1, 0.26, 'thump', 0.8)],
  restart: [tone(0, 'A5', 0.1, 0.36), tone(0.05, 'G5', 0.1, 0.36), tone(0.1, 'E5', 0.1, 0.36), tone(0.15, 'D5', 0.1, 0.36), tone(0.2, 'C5', 0.24, 0.4), tone(0.4, 'G5', 0.3, 0.4)],
  hint: [tone(0, 'E6', 0.5, 0.4, 'bell'), tone(0.13, 'A6', 0.7, 0.4, 'bell')],
  reveal: [tone(0, 'C6', 0.4, 0.32, 'bell'), tone(0.09, 'E6', 0.4, 0.32, 'bell'), tone(0.18, 'G6', 0.45, 0.32, 'bell'), tone(0.27, 'C7', 0.7, 0.32, 'bell')],
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
};

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** The note for a dot: dot `price` is C6, and each dot below it is one step down the C major scale. */
export function dotNote(dot: number, price: number): string {
  const step = 7 * 6 + (dot - price); // C6 counted in scale steps from C0
  const octave = Math.floor(step / 7);
  return `${LETTERS[((step % 7) + 7) % 7]}${octave}`;
}

/** How long one dot of a run takes. */
export const RUN_STEP = 0.07;

/**
 * A quick run over dots `from + 1` to `to` (1-based, inclusive). Dots past
 * the price get a sour bump instead of a note.
 */
export function runScore(from: number, to: number, price: number, start = 0): Part[] {
  const parts: Part[] = [];
  for (let dot = from + 1, i = 0; dot <= to; dot += 1, i += 1) {
    const at = start + i * RUN_STEP;
    if (dot <= price) {
      const top = dot === price;
      parts.push(tone(at, dotNote(dot, price), top ? 0.5 : 0.22, top ? 0.42 : 0.34));
      if (top) parts.push(tone(at, dotNote(dot, price), 0.7, 0.16, 'bell'));
    } else if (dot === price + 1) {
      parts.push(tone(at, 'C3', 0.22, 0.46, 'thump', 0.7), tone(at, 'Db4', 0.26, 0.2, 'voice', 0.94), tone(at, 'C4', 0.26, 0.2, 'voice', 0.94));
    }
  }
  return parts;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  /** The run for a coin or a poured jar covering dots `from + 1` to `to`, with a clink as it lands. */
  run(from: number, to: number, price: number): void {
    this.perform([...SCORES.clink, ...runScore(from, to, price, 0.03)]);
  }

  /** One dot's note: for the coins hopping on a win. */
  dot(dot: number, price: number): void {
    this.perform([tone(0, dotNote(dot, price), 0.3, 0.38), tone(0, dotNote(dot, price), 0.4, 0.14, 'bell')]);
  }
}
