/**
 * Sound: each friend has their own note, and the pitch matches the speed:
 * Bunny highest, Sloth lowest. It plays softly when a friend is picked, and
 * lower when they are put back. Footsteps patter or plod at the slower
 * walker's pace, a soft tick marks each minute of light, and the light going
 * out is a gentle falling "fff". A win plays the friends' notes as a little
 * rising tune, then a soft chime as the Moon comes out.
 *
 * All in C major, so whatever overlaps still belongs together. The scores
 * are plain data; @shared/audio turns them into sound. There is no
 * background loop.
 */
import { Sound as SoundEngine, tone, wash, type Part } from '@shared/audio';
import type { FriendId } from '../logic/levels';

const STORAGE_KEY = 'bridge-and-torch.muted';

export type Cue =
  /** An oops: a dull tap. */
  | 'oops'
  /** Go with nobody picked. */
  | 'nope'
  /** The light runs out with friends still waiting: "uh-oh", then three sleepy lullaby notes. */
  | 'outOfLight'
  /** The Moon's "Even faster?": a curious "hmm?". */
  | 'hmm'
  /** The light goes out on the bridge: a gentle falling "fff". */
  | 'lightOut'
  /** A soft tick as a minute's pip goes out. */
  | 'tick'
  | 'rewind'
  | 'restart'
  /** The hint question. */
  | 'hint'
  /** The hint shows the crossing. */
  | 'reveal'
  /** A small button press: language, sound, OK. */
  | 'blip'
  /** The map, the level picker or a new level opens. */
  | 'open'
  | 'close';

const RUN_DOWN: Part[] = [
  tone(0, 'A5', 0.1, 0.4),
  tone(0.05, 'G5', 0.1, 0.4),
  tone(0.1, 'E5', 0.1, 0.4),
  tone(0.15, 'D5', 0.1, 0.4),
  tone(0.2, 'C5', 0.22, 0.42),
];

export const SCORES: Record<Cue, readonly Part[]> = {
  oops: [tone(0, 'D3', 0.12, 0.44, 'thump', 0.8), tone(0.09, 'D3', 0.1, 0.26, 'thump', 0.8)],
  nope: [tone(0, 'E3', 0.1, 0.36, 'thump', 0.8)],
  outOfLight: [
    tone(0, 'G4', 0.24, 0.34, 'voice'),
    tone(0.27, 'E4', 0.5, 0.34, 'voice', 0.9),
    tone(0.95, 'G4', 0.6, 0.2, 'bell'),
    tone(1.4, 'E4', 0.6, 0.18, 'bell'),
    tone(1.85, 'C4', 1.1, 0.18, 'bell'),
  ],
  hmm: [tone(0, 'D4', 0.32, 0.32, 'voice', 1.06), tone(0.36, 'G4', 0.3, 0.3, 'voice', 1.18)],
  lightOut: [wash(0, [3200, 500], 0.8, 0.16), tone(0.05, 'E4', 0.5, 0.12, 'voice', 0.8)],
  tick: [tone(0, 'G6', 0.07, 0.14, 'thump', 0.85)],
  rewind: RUN_DOWN,
  restart: [...RUN_DOWN, tone(0.38, 'C5', 0.2, 0.46), tone(0.5, 'G5', 0.36, 0.46)],
  hint: [tone(0, 'E6', 0.5, 0.4, 'bell'), tone(0.13, 'A6', 0.7, 0.4, 'bell')],
  reveal: [
    tone(0, 'C6', 0.4, 0.32, 'bell'),
    tone(0.09, 'E6', 0.4, 0.32, 'bell'),
    tone(0.18, 'G6', 0.45, 0.32, 'bell'),
    tone(0.27, 'C7', 0.7, 0.32, 'bell'),
  ],
  blip: [tone(0, 'A5', 0.12, 0.42)],
  open: [tone(0, 'C5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'G5', 0.28, 0.42)],
  close: [tone(0, 'G5', 0.14, 0.42), tone(0.07, 'E5', 0.14, 0.42), tone(0.14, 'C5', 0.28, 0.42)],
};

/** Each friend's note: the quicker, the higher. */
export const FRIEND_NOTES: Readonly<Record<FriendId, string>> = { bunny: 'G5', fox: 'E5', bear: 'C5', snail: 'G4', sloth: 'E4' };
/** The same friend, put back: a fourth lower. */
const LOWER: Readonly<Record<FriendId, string>> = { bunny: 'D5', fox: 'B4', bear: 'G4', snail: 'D4', sloth: 'B3' };

export function pickScore(id: FriendId): Part[] {
  return [tone(0, FRIEND_NOTES[id], 0.22, 0.32), tone(0, FRIEND_NOTES[id], 0.4, 0.1, 'bell')];
}

export function unpickScore(id: FriendId): Part[] {
  return [tone(0, LOWER[id], 0.2, 0.26, 'mallet', 0.97)];
}

/**
 * Footsteps for a crossing walked at `minutes` per crossing over `seconds`:
 * quick light taps for a quick walker, slow soft plods for a slow one, so a
 * pair sounds like the slower friend.
 */
export function footstepsScore(minutes: number, seconds: number): Part[] {
  const gap = Math.min(0.42, 0.14 + 0.022 * minutes);
  const note = minutes <= 2 ? 'E5' : minutes <= 5 ? 'A4' : minutes <= 7 ? 'E4' : 'A3';
  const level = minutes <= 2 ? 0.12 : minutes <= 7 ? 0.17 : 0.22;
  const parts: Part[] = [];
  let left = true;
  for (let at = 0.04; at < seconds - 0.05; at += gap) {
    parts.push(tone(at, note, minutes <= 2 ? 0.05 : 0.11, left ? level : level * 0.8, 'thump', 0.75));
    left = !left;
  }
  return parts;
}

/** A win: the friends' notes rising, slowest to quickest, then a soft chime as the Moon comes out. */
export function winScore(ids: readonly FriendId[], justInTime: boolean): Part[] {
  const rising = [...ids].reverse();
  const parts: Part[] = rising.map((id, k) => tone(k * 0.13, FRIEND_NOTES[id], 0.24, 0.4));
  const at = rising.length * 0.13 + 0.12;
  parts.push(tone(at, 'C5', 1.1, 0.18, 'bell'), tone(at, 'E5', 1.1, 0.18, 'bell'), tone(at, 'G5', 1.1, 0.18, 'bell'));
  parts.push(tone(at + 0.02, 'C6', 1.2, justInTime ? 0.32 : 0.24));
  if (justInTime) parts.push(tone(at + 0.3, 'E6', 0.9, 0.22, 'bell'), tone(at + 0.46, 'G6', 1.0, 0.22, 'bell'), tone(at + 0.62, 'C7', 1.3, 0.2, 'bell'));
  return parts;
}

export class Sound extends SoundEngine<Cue> {
  constructor() {
    super(STORAGE_KEY, SCORES);
  }

  pick(id: FriendId): void {
    this.perform(pickScore(id));
  }

  unpick(id: FriendId): void {
    this.perform(unpickScore(id));
  }

  footsteps(minutes: number, seconds: number): void {
    if (seconds > 0) this.perform(footstepsScore(minutes, seconds));
  }

  win(ids: readonly FriendId[], justInTime: boolean): void {
    this.perform(winScore(ids, justInTime));
  }
}
