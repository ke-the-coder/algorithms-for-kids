/**
 * Sound: a soft wooden "tok" for each slide (lifting a little at the end for
 * a step closer, dipping for a step away), each friend's own note when they
 * get home (rising with their number), a questioning "hmm?" on arriving at a
 * stuck position, a dull tap for a tap that can't slide, then for the photo
 * a "boing" as Owl hops in and the shutter's click and whirr. A win plays the
 * level's friends' notes in order, ending on a bright chord.
 *
 * All in C major (pentatonic for the friends), so whatever overlaps still
 * belongs together. The scores are plain data; @shared/audio turns them into
 * sound. There is no background loop.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';

const STORAGE_KEY = 'sliding-puzzle.muted';

export type Cue =
  /** A slide that takes a footprint away. */
  | 'closer'
  /** A slide that adds one. */
  | 'away'
  /** Arriving at a stuck position, and Owl's "Even better?". */
  | 'hmm'
  /** A tap that can't slide. */
  | 'nope'
  /** Owl hops into the corner. */
  | 'boing'
  /** The camera: a click and a soft whirr. */
  | 'shutter'
  | 'undo'
  | 'restart'
  /** The hint question. */
  | 'hint'
  /** The hint shows the slide. */
  | 'reveal'
  /** A small button press: language, sound, OK. */
  | 'blip'
  /** The map, the album or a new level opens. */
  | 'open'
  | 'close';

const RUN_DOWN: Part[] = [tone(0, 'A5', 0.1, 0.36), tone(0.05, 'G5', 0.1, 0.36), tone(0.1, 'E5', 0.1, 0.36), tone(0.15, 'D5', 0.1, 0.36), tone(0.2, 'C5', 0.22, 0.38)];

export const SCORES: Record<Cue, readonly Part[]> = {
  closer: [tone(0, 'G4', 0.1, 0.5, 'thump', 1.3), tone(0.005, 'G5', 0.05, 0.12, 'mallet')],
  away: [tone(0, 'E4', 0.12, 0.5, 'thump', 0.75), tone(0.005, 'E5', 0.05, 0.1, 'mallet')],
  hmm: [tone(0, 'D4', 0.3, 0.26, 'voice', 1.06), tone(0.34, 'G4', 0.32, 0.24, 'voice', 1.18)],
  nope: [tone(0, 'D3', 0.12, 0.44, 'thump', 0.8), tone(0.09, 'D3', 0.1, 0.26, 'thump', 0.8)],
  boing: [tone(0, 'G3', 0.2, 0.34, 'voice', 2.2), tone(0.18, 'D5', 0.24, 0.2, 'voice', 0.6)],
  shutter: [wash(0, [6000, 3000], 0.05, 0.5), tone(0, 'C6', 0.04, 0.2, 'thump', 0.6), wash(0.08, [700, 1500], 0.42, 0.14)],
  undo: [tone(0, 'G5', 0.1, 0.34), tone(0.07, 'D5', 0.18, 0.34)],
  restart: [...RUN_DOWN, tone(0.38, 'C5', 0.2, 0.42), tone(0.5, 'G5', 0.36, 0.42)],
  hint: [tone(0, 'E6', 0.5, 0.36, 'bell'), tone(0.13, 'A6', 0.7, 0.36, 'bell')],
  reveal: [tone(0, 'C6', 0.4, 0.3, 'bell'), tone(0.09, 'E6', 0.4, 0.3, 'bell'), tone(0.18, 'G6', 0.45, 0.3, 'bell'), tone(0.27, 'C7', 0.7, 0.3, 'bell')],
  blip: [tone(0, 'A5', 0.12, 0.4)],
  open: [tone(0, 'C5', 0.14, 0.4), tone(0.07, 'E5', 0.14, 0.4), tone(0.14, 'G5', 0.28, 0.4)],
  close: [tone(0, 'G5', 0.14, 0.4), tone(0.07, 'E5', 0.14, 0.4), tone(0.14, 'C5', 0.28, 0.4)],
};

/** Friend k's note, rising with their number. */
const NOTES = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'];

export function friendNote(friend: number): string {
  return NOTES[Math.max(0, Math.min(NOTES.length - 1, friend - 1))];
}

/** A friend gets home: their note, as a little chime. */
export function homeScore(friend: number): Part[] {
  const note = friendNote(friend);
  return [tone(0.06, note, 0.3, 0.34), tone(0.06, note, 0.9, 0.16, 'bell')];
}

/** The win: the level's friends' notes in order, rising, ending on a bright chord. */
export function winScore(friends: number): Part[] {
  const parts: Part[] = [];
  for (let k = 1; k <= friends; k += 1) parts.push(tone((k - 1) * 0.11, friendNote(k), 0.22, 0.36));
  const at = friends * 0.11 + 0.1;
  parts.push(tone(at, 'C5', 1.2, 0.2, 'bell'), tone(at, 'E5', 1.2, 0.2, 'bell'), tone(at, 'G5', 1.2, 0.2, 'bell'), tone(at + 0.02, 'C6', 1.3, 0.3));
  parts.push(tone(at + 0.3, 'E6', 0.9, 0.2, 'bell'), tone(at + 0.46, 'G6', 1, 0.2, 'bell'));
  return parts;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  home(friend: number): void {
    this.perform(homeScore(friend));
  }

  win(friends: number): void {
    this.perform(winScore(friends));
  }
}
