/**
 * Sound: a soft paddle splash when the raft moves; for a build, a clink of
 * shells and a quick wooden rattle as the bridge unrolls; a flutter when flags
 * flip; the bunnies' happy two-note "boing"; a "no thanks" whoosh as a rope
 * floats away; a gentle "uh-oh" for a loop and a sad slide for a cut-off
 * island; the rattle backwards for Take it back; a shimmer for the lens and a
 * chime for each hint; a little hop per bridge on Hoppy's visit; a fanfare with
 * one chime per star; and on the map, a soft knot for a rope built and a
 * muffled tap for a rope skipped.
 *
 * All in C major, so whatever overlaps still belongs together. The scores are
 * plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';

const STORAGE_KEY = 'minimum-spanning-tree.muted';

export type Cue =
  | 'paddle'
  | 'clink'
  | 'rattle'
  | 'unrattle'
  | 'flutter'
  | 'boing'
  | 'whoosh'
  | 'uhoh'
  | 'sad'
  | 'shimmer'
  | 'unshimmer'
  | 'hint'
  | 'hop'
  | 'win'
  | 'knot'
  | 'tap'
  | 'blip'
  | 'open'
  | 'close';

/** Planks knocking as a bridge unrolls (or, backwards, rolls up): quick and wooden. */
function rattle(up: boolean): Part[] {
  const notes = ['C4', 'D4', 'E4', 'D4', 'E4', 'G4', 'E4', 'G4', 'A4', 'C5'];
  const run = up ? notes : [...notes].reverse();
  return run.map((note, k) => tone(0.08 + k * 0.075, note, 0.05, 0.16 + (k % 2) * 0.04, 'thump', 0.92));
}

export const SCORES: Record<Cue, readonly Part[]> = {
  // Two soft dips of a paddle.
  paddle: [wash(0, [900, 280], 0.26, 0.11), wash(0.3, [800, 260], 0.24, 0.08)],
  // Shells tumbling into Captain Otter's pocket.
  clink: [tone(0, 'E6', 0.09, 0.2, 'bell'), tone(0.07, 'G6', 0.09, 0.18, 'bell'), tone(0.14, 'C7', 0.14, 0.16, 'bell')],
  rattle: rattle(true),
  unrattle: rattle(false),
  flutter: [wash(0, [1800, 3400], 0.16, 0.05), wash(0.11, [2000, 3800], 0.16, 0.045), wash(0.22, [1900, 3600], 0.14, 0.035)],
  // "Boing!": up a fifth.
  boing: [tone(0, 'C5', 0.12, 0.28, 'voice', 1.4), tone(0.13, 'G5', 0.2, 0.28, 'voice', 1.25)],
  // A rope floating away.
  whoosh: [wash(0, [500, 2000], 0.42, 0.12), tone(0.05, 'G5', 0.25, 0.08, 'bell', 1.2)],
  // "Uh-oh": two notes down.
  uhoh: [tone(0, 'E5', 0.2, 0.3, 'voice', 0.98), tone(0.24, 'C5', 0.38, 0.3, 'voice', 0.94)],
  // A soft, sad slide.
  sad: [tone(0, 'G4', 0.62, 0.26, 'voice', 0.72), tone(0.05, 'D5', 0.4, 0.06, 'bell', 0.8)],
  shimmer: [tone(0, 'G6', 0.3, 0.14, 'bell'), tone(0.05, 'B6', 0.3, 0.13, 'bell'), tone(0.1, 'D7', 0.32, 0.12, 'bell'), tone(0.15, 'G7', 0.4, 0.1, 'bell')],
  unshimmer: [tone(0, 'D7', 0.22, 0.1, 'bell'), tone(0.06, 'B6', 0.22, 0.1, 'bell'), tone(0.12, 'G6', 0.3, 0.1, 'bell')],
  hint: [tone(0, 'E6', 0.5, 0.4, 'bell'), tone(0.13, 'A6', 0.7, 0.4, 'bell')],
  hop: [tone(0, 'G5', 0.08, 0.18, 'voice', 1.35), wash(0.02, [1200, 600], 0.06, 0.03)],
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
  // A rope tied: a soft knot.
  knot: [tone(0, 'D4', 0.08, 0.3, 'thump', 0.8), tone(0.04, 'A4', 0.14, 0.18)],
  // A rope skipped: a muffled tap.
  tap: [tone(0, 'C3', 0.07, 0.22, 'thump', 0.9)],
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
};

/** One chime per star, climbing the chord; three stars get a top note to finish. */
export function starScore(count: number): Part[] {
  const notes = ['C6', 'E6', 'G6'];
  const parts: Part[] = notes.slice(0, Math.max(0, Math.min(3, count))).map((note, i) => tone(i * 0.17, note, 0.6, 0.4, 'bell'));
  if (count >= 3) parts.push(tone(0.51, 'C7', 0.9, 0.34, 'bell'));
  return parts;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  stars(count: number): void {
    this.perform(starScore(count));
  }
}
