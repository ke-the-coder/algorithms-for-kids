/**
 * Sound: soft taps for signposts, a two-tap waddle per tick (one for the whole
 * crowd), a rising "whee" for a slide and a bonk for a bump (at most one of
 * each per tick), a splash with bubbles and a brr-chatter, the seal's friendly
 * bark, a gulp for each chick home, the seagull's cheeky "kee-ow", a fanfare
 * with one chime per star, the spinner's ticks slowing to a stop, and a soft
 * plink per round on the map.
 *
 * All in C major, so whatever overlaps still belongs together. The scores are
 * plain data; @shared/audio turns them into sound.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';

const STORAGE_KEY = 'grid-world.muted';

export type Cue =
  | 'signUp'
  | 'signDown'
  | 'pick'
  | 'shake'
  | 'waddle'
  | 'whee'
  | 'bonk'
  | 'splash'
  | 'bark'
  | 'gulp'
  | 'gull'
  | 'go'
  | 'lost'
  | 'hint'
  | 'reveal'
  | 'clear'
  | 'blip'
  | 'open'
  | 'close'
  | 'plink'
  | 'win'
  | 'tired';

export const SCORES: Record<Cue, readonly Part[]> = {
  signUp: [tone(0, 'G5', 0.07, 0.32, 'thump', 0.8), tone(0.04, 'C6', 0.14, 0.26)],
  signDown: [tone(0, 'C5', 0.07, 0.3, 'thump', 0.8), tone(0.04, 'G4', 0.14, 0.24)],
  pick: [tone(0, 'E5', 0.1, 0.24)],
  shake: [tone(0, 'D4', 0.08, 0.3, 'thump', 0.8), tone(0.09, 'C4', 0.12, 0.3, 'thump', 0.8)],
  // Two soft pats: the whole crowd's step.
  waddle: [tone(0, 'G3', 0.06, 0.22, 'thump', 0.7), wash(0, [600, 300], 0.05, 0.05), tone(0.13, 'C4', 0.06, 0.2, 'thump', 0.7)],
  // A whistle that rises: whee!
  whee: [tone(0, 'G5', 0.34, 0.24, 'voice', 1.6), wash(0, [1200, 3000], 0.3, 0.06)],
  bonk: [tone(0, 'C3', 0.16, 0.48, 'thump', 0.6), tone(0.02, 'G4', 0.1, 0.2, 'mallet', 0.8)],
  // Water jumps, bubbles rise, and a little brr-chatter.
  splash: [
    wash(0, [2400, 500], 0.36, 0.38),
    tone(0.12, 'C6', 0.06, 0.16, 'bell', 1.4),
    tone(0.2, 'E6', 0.06, 0.14, 'bell', 1.4),
    tone(0.27, 'G6', 0.06, 0.12, 'bell', 1.4),
    tone(0.42, 'D5', 0.05, 0.18, 'thump'),
    tone(0.48, 'D5', 0.05, 0.18, 'thump'),
    tone(0.54, 'D5', 0.05, 0.18, 'thump'),
    tone(0.6, 'D5', 0.05, 0.16, 'thump'),
  ],
  // A friendly "arf-arf".
  bark: [tone(0, 'A3', 0.12, 0.34, 'voice', 0.8), tone(0.17, 'C4', 0.14, 0.34, 'voice', 0.8)],
  gulp: [tone(0, 'G4', 0.07, 0.3, 'voice', 1.3), tone(0.08, 'C5', 0.12, 0.3, 'voice', 1.2), tone(0.12, 'E6', 0.3, 0.18, 'bell')],
  // "Kee-ow": up, then down.
  gull: [tone(0, 'E6', 0.16, 0.24, 'voice', 1.05), tone(0.17, 'B5', 0.32, 0.24, 'voice', 0.8)],
  go: [tone(0, 'C5', 0.12, 0.36), tone(0.09, 'E5', 0.12, 0.36), tone(0.18, 'G5', 0.24, 0.38)],
  // A curious "hmm?".
  lost: [tone(0, 'E4', 0.22, 0.34, 'voice', 1.02), tone(0.24, 'A4', 0.42, 0.34, 'voice', 1.06)],
  hint: [tone(0, 'E6', 0.5, 0.4, 'bell'), tone(0.13, 'A6', 0.7, 0.4, 'bell')],
  reveal: [tone(0, 'C6', 0.4, 0.32, 'bell'), tone(0.09, 'E6', 0.4, 0.32, 'bell'), tone(0.18, 'G6', 0.45, 0.32, 'bell'), tone(0.27, 'C7', 0.7, 0.32, 'bell')],
  clear: [wash(0, [3000, 900], 0.3, 0.12), tone(0, 'G5', 0.1, 0.3), tone(0.06, 'E5', 0.1, 0.3), tone(0.12, 'C5', 0.2, 0.3)],
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
  plink: [tone(0, 'G6', 0.18, 0.16, 'bell')],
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
  tired: [tone(0, 'E5', 0.2, 0.2, 'voice', 0.9), tone(0.2, 'C5', 0.4, 0.18, 'voice', 0.9)],
};

/** One chime per star, climbing the chord; three stars get a top note to finish. */
export function starScore(count: number): Part[] {
  const notes = ['C6', 'E6', 'G6'];
  const parts: Part[] = notes.slice(0, Math.max(0, Math.min(3, count))).map((note, i) => tone(i * 0.17, note, 0.6, 0.4, 'bell'));
  if (count >= 3) parts.push(tone(0.51, 'C7', 0.9, 0.34, 'bell'));
  return parts;
}

/** The spinner's ticks, slowing to a stop over `seconds`. */
export function spinScore(seconds: number): Part[] {
  const parts: Part[] = [];
  let t = 0;
  let gap = 0.035;
  while (t < seconds - 0.05) {
    parts.push(tone(t, 'A5', 0.03, 0.14, 'thump', 0.9));
    t += gap;
    gap *= 1.14;
  }
  parts.push(tone(seconds - 0.02, 'E6', 0.16, 0.22, 'bell'));
  return parts;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  stars(count: number): void {
    this.perform(starScore(count));
  }

  spin(seconds: number): void {
    this.perform(spinScore(seconds));
  }
}
