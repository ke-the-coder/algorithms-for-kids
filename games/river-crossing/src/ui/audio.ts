/**
 * Sound: a short musical cue for each moment that matters, synthesised with
 * Web Audio so nothing has to be downloaded.
 *
 * Every cue is a few notes in C major, so whatever overlaps still sounds like
 * it belongs together. Direction is part of the tune: hopping in rises and
 * hopping out falls; setting off across rises and rowing back falls.
 *
 * The scores are plain data; @shared/audio turns them into sound.
 */

import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';

const STORAGE_KEY = 'river-crossing.muted';

export type Cue =
  /** A passenger hops into the boat. */
  | 'hopIn'
  /** A passenger hops out onto a bank. */
  | 'hopOut'
  /** The boat sets off toward the far bank. */
  | 'depart'
  /** The boat sets off back toward the start bank. */
  | 'departBack'
  /** The boat arrives with nobody to hop out. */
  | 'arrive'
  /** A tap that can't do anything. */
  | 'nope'
  /** A pair has been left alone together. */
  | 'uhoh'
  /** Stepping back: undo, or "Go back a step". */
  | 'rewind'
  /** Starting over. */
  | 'restart'
  /** The hint question appears. */
  | 'hint'
  /** The hint shows the next move. */
  | 'reveal'
  /** Everyone is across. */
  | 'win'
  /** A small button press: language, sound. */
  | 'blip'
  /** The puzzle map opens. */
  | 'open'
  /** The puzzle map closes. */
  | 'close';

const SPLASH = wash(0, [1700, 520], 0.5, 0.6);
const RUN_DOWN: Part[] = [
  tone(0, 'A5', 0.1, 0.4),
  tone(0.05, 'G5', 0.1, 0.4),
  tone(0.1, 'E5', 0.1, 0.4),
  tone(0.15, 'D5', 0.1, 0.4),
  tone(0.2, 'C5', 0.22, 0.42),
];

export const SCORES: Record<Cue, readonly Part[]> = {
  hopIn: [tone(0, 'E5', 0.16, 0.5), tone(0.07, 'A5', 0.24, 0.5)],
  hopOut: [tone(0, 'A5', 0.14, 0.5), tone(0.07, 'E5', 0.26, 0.5)],
  depart: [SPLASH, tone(0.06, 'C5', 0.26, 0.44), tone(0.2, 'E5', 0.26, 0.44), tone(0.34, 'G5', 0.4, 0.44)],
  departBack: [SPLASH, tone(0.06, 'G5', 0.26, 0.44), tone(0.2, 'E5', 0.26, 0.44), tone(0.34, 'C5', 0.4, 0.44)],
  arrive: [tone(0, 'C4', 0.1, 0.5, 'thump', 0.5), tone(0.03, 'G5', 0.2, 0.38), tone(0.12, 'C6', 0.3, 0.38)],
  nope: [tone(0, 'F4', 0.13, 0.52), tone(0.15, 'D4', 0.2, 0.52)],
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
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
};

/** One chime per star earned, climbing the chord; three stars get a top note to finish. */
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

  /** The chimes that go with the stars on the win card. */
  stars(count: number): void {
    this.perform(starScore(count));
  }
}
