/**
 * Sound. Soft and cave-like: a padded footstep per room walked, a rising airy
 * whoosh for a breeze, a low two-note snore, a paper "puff" for each picture
 * crossed out, a bright chord for "sure safe" and a questioning two notes for
 * "maybe", a "boing" for a tap that can't do anything, a slide and a bump for
 * the hole, a sleepy grumble from Rumbles, and a fanfare with one chime per
 * gem for a win.
 *
 * The scores are plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';

const STORAGE_KEY = 'wumpus-world.muted';

export type Cue =
  /** One room walked. */
  | 'step'
  /** Pip feels a breeze: a rising airy whoosh. */
  | 'breeze'
  /** Snoring next door: two low notes, in and out. */
  | 'snore'
  /** A picture crossed out: a soft paper puff. */
  | 'puff'
  /** A picture tapped that fits: it stays. */
  | 'keep'
  /** The verdict says sure safe: a bright chord. */
  | 'sure'
  /** The verdict says maybe: two questioning notes. */
  | 'maybe'
  /** The verdict says sure hole or sure monster. */
  | 'danger'
  /** Looking at a dark room: the lamp clicks on. */
  | 'look'
  /** A tap that can't do anything: a soft "boing". */
  | 'boing'
  /** Into the hole: a slide down and a bump. */
  | 'fall'
  /** Rumbles, woken: a sleepy grumble. */
  | 'grumble'
  /** Climb back, Tiptoe back. */
  | 'climb'
  | 'undo'
  | 'restart'
  /** The hint question. */
  | 'hint'
  /** The hint shows the answer. */
  | 'reveal'
  /** The treasure: the fanfare (the gems' chimes follow). */
  | 'fanfare'
  /** A small button press: language, sound. */
  | 'blip'
  /** The map or a new level opens. */
  | 'open'
  /** The map closes. */
  | 'close';

export const SCORES: Record<Cue, readonly Part[]> = {
  step: [tone(0, 'A3', 0.09, 0.26, 'thump', 0.7), wash(0, [900, 400], 0.07, 0.08)],
  breeze: [wash(0, [500, 2600], 0.75, 0.32), wash(0.18, [700, 3200], 0.6, 0.18), tone(0.1, 'E6', 0.5, 0.06, 'bell', 1.06)],
  snore: [
    tone(0, 'D3', 0.55, 0.32, 'voice', 0.94),
    wash(0, [260, 180], 0.55, 0.14),
    tone(0.7, 'A2', 0.6, 0.3, 'voice', 0.92),
    wash(0.7, [200, 140], 0.6, 0.12),
  ],
  puff: [wash(0, [3000, 900], 0.16, 0.26)],
  keep: [tone(0, 'G5', 0.12, 0.3), tone(0.11, 'G5', 0.16, 0.26)],
  sure: [tone(0, 'C5', 0.5, 0.26, 'bell'), tone(0.02, 'E5', 0.5, 0.24, 'bell'), tone(0.04, 'G5', 0.55, 0.24, 'bell'), tone(0.06, 'C6', 0.6, 0.26)],
  maybe: [tone(0, 'E5', 0.2, 0.34, 'voice', 1.02), tone(0.22, 'A5', 0.34, 0.32, 'voice', 1.06)],
  danger: [tone(0, 'A4', 0.18, 0.34, 'voice'), tone(0.2, 'F4', 0.34, 0.32, 'voice', 0.96)],
  look: [tone(0, 'D6', 0.18, 0.18, 'bell'), tone(0.05, 'A6', 0.3, 0.14, 'bell')],
  boing: [tone(0, 'G3', 0.12, 0.42, 'thump', 1.6), tone(0.1, 'D4', 0.26, 0.3, 'thump', 0.7)],
  fall: [tone(0, 'G5', 0.5, 0.34, 'voice', 0.4), tone(0.5, 'C3', 0.16, 0.5, 'thump', 0.7), tone(0.62, 'G3', 0.12, 0.26, 'thump', 0.8)],
  grumble: [
    tone(0, 'C3', 0.35, 0.36, 'voice', 0.9),
    tone(0.3, 'Eb3', 0.3, 0.34, 'voice', 0.9),
    tone(0.58, 'Bb2', 0.6, 0.34, 'voice', 0.85),
    wash(0, [300, 160], 0.9, 0.12),
  ],
  climb: [tone(0, 'C5', 0.1, 0.34), tone(0.09, 'E5', 0.1, 0.34), tone(0.18, 'G5', 0.18, 0.36)],
  undo: [tone(0, 'G5', 0.12, 0.36), tone(0.08, 'D5', 0.2, 0.36)],
  restart: [
    tone(0, 'A5', 0.1, 0.4),
    tone(0.05, 'G5', 0.1, 0.4),
    tone(0.1, 'E5', 0.1, 0.4),
    tone(0.15, 'D5', 0.1, 0.4),
    tone(0.2, 'C5', 0.22, 0.42),
  ],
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

/** Soft puffs, one at each delay in seconds: the notebook crossing out caves by itself. */
export function puffScore(delays: readonly number[]): Part[] {
  return delays.map((at) => wash(at, [3000, 900], 0.14, 0.18));
}

/** The fanfare, then one chime per gem, climbing. */
export function winScore(gems: number): Part[] {
  const chimes = ['E6', 'G6', 'C7'];
  const out: Part[] = [...SCORES.fanfare];
  for (let index = 0; index < gems; index += 1) out.push(tone(1.35 + index * 0.18, chimes[index], 0.7, 0.3, 'bell'));
  return out;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  puffs(delays: readonly number[]): void {
    if (delays.length) this.perform(puffScore(delays));
  }

  win(gems: number): void {
    this.perform(winScore(gems));
  }
}
