/**
 * The sound engine every game shares: notes and noise bursts synthesised with
 * Web Audio, so nothing has to be downloaded. Each game writes its own cue
 * scores (plain data built with `tone` and `wash`) and hands them to `Sound`.
 *
 * Levels are set to be clearly audible on a tablet speaker, and everything
 * passes through a soft clipper so cues that pile up round off instead of
 * distorting. If the browser has no Web Audio the game simply stays silent.
 */

/**
 * How a note is voiced.
 * - `mallet`: a quick, bright knock that fades, like a toy xylophone. The main voice.
 * - `bell`: rings on for longer; used for sparkle.
 * - `voice`: swells and can droop, for the sung "uh-oh".
 * - `thump`: a soft wooden knock, pitch falling.
 */
export type Voice = 'mallet' | 'bell' | 'voice' | 'thump';

export interface Tone {
  /** Seconds after the cue starts. */
  readonly at: number;
  /** A note name such as "C5" or "Bb4". */
  readonly note: string;
  /** Seconds until it has faded away. */
  readonly length: number;
  /** Peak loudness, 0 to 1. */
  readonly level: number;
  readonly voice: Voice;
  /** End pitch as a fraction of the start pitch (0.9 droops by about a tone). */
  readonly droop?: number;
}

/** A burst of filtered noise: the watery part of pushing off. */
export interface Wash {
  readonly at: number;
  /** The band of the noise sweeps between these two frequencies, in hertz. */
  readonly sweep: readonly [number, number];
  readonly length: number;
  readonly level: number;
}

export type Part = Tone | Wash;

export const tone = (at: number, note: string, length: number, level: number, voice: Voice = 'mallet', droop?: number): Tone => ({
  at,
  note,
  length,
  level,
  voice,
  droop,
});

export const wash = (at: number, sweep: readonly [number, number], length: number, level: number): Wash => ({
  at,
  sweep,
  length,
  level,
});

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The frequency of a note name in hertz, with A4 at 440. */
export function pitch(note: string): number {
  const match = /^([A-G])(#|b)?(\d)$/.exec(note);
  if (!match) throw new Error(`Not a note: ${note}`);
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  const midi = STEPS[match[1]] + accidental + (Number(match[3]) + 1) * 12;
  return 440 * 2 ** ((midi - 69) / 12);
}

const SILENT = 0.0001;
/** How far a note has faded by the end of its length, just before it is let go. */
const TAIL = 0.03;
/** The short fade that lets a note go without a click. */
const RELEASE = 0.03;
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseFor(context: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return buffer;
}

function scheduleTone(context: BaseAudioContext, out: AudioNode, part: Tone, start: number): void {
  const begin = start + part.at;
  const end = begin + part.length;
  const base = pitch(part.note);
  const envelope = context.createGain();
  envelope.connect(out);

  const partial = (type: OscillatorType, ratio: number, share: number) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(base * ratio, begin);
    if (part.droop) oscillator.frequency.exponentialRampToValueAtTime(base * ratio * part.droop, end);
    gain.gain.value = share;
    oscillator.connect(gain).connect(envelope);
    oscillator.start(begin);
    oscillator.stop(end + RELEASE + 0.02);
  };

  const level = envelope.gain;
  level.setValueAtTime(SILENT, begin);
  switch (part.voice) {
    case 'bell':
      partial('sine', 1, 1);
      partial('sine', 3, 0.16);
      level.exponentialRampToValueAtTime(part.level, begin + 0.004);
      break;
    case 'voice':
      // Swells in, holds, then lets go: closer to a sung note than a struck one.
      partial('triangle', 1, 1);
      partial('sine', 2, 0.25);
      level.exponentialRampToValueAtTime(part.level, begin + 0.03);
      level.setValueAtTime(part.level, begin + part.length * 0.55);
      break;
    case 'thump':
      partial('sine', 1, 1);
      level.exponentialRampToValueAtTime(part.level, begin + 0.004);
      break;
    default:
      // The octave above keeps the note audible on small speakers.
      partial('sine', 1, 1);
      partial('triangle', 2, 0.3);
      level.exponentialRampToValueAtTime(part.level, begin + 0.006);
  }
  // Every voice then fades over the rest of its length and is let go gently.
  level.exponentialRampToValueAtTime(part.level * TAIL, end);
  level.linearRampToValueAtTime(0, end + RELEASE);
}

function scheduleWash(context: BaseAudioContext, out: AudioNode, part: Wash, start: number): void {
  const begin = start + part.at;
  const end = begin + part.length;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noiseFor(context);
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(part.sweep[0], begin);
  filter.frequency.exponentialRampToValueAtTime(part.sweep[1], end);
  gain.gain.setValueAtTime(SILENT, begin);
  gain.gain.exponentialRampToValueAtTime(part.level, begin + 0.04);
  gain.gain.exponentialRampToValueAtTime(part.level * TAIL, end);
  gain.gain.linearRampToValueAtTime(0, end + RELEASE);
  source.connect(filter).connect(gain).connect(out);
  source.start(begin);
  source.stop(end + RELEASE + 0.02);
}

/** Queues a score on any audio context, starting at `start` (in the context's time). */
export function schedule(context: BaseAudioContext, out: AudioNode, parts: readonly Part[], start: number): void {
  for (const part of parts) {
    if ('note' in part) scheduleTone(context, out, part, start);
    else scheduleWash(context, out, part, start);
  }
}

/** Overall volume. A single cue then peaks at roughly 0.6 to 0.9 of full scale. */
const MASTER = 1.25;
/** Up to this level the output is left exactly as mixed. */
const CLEAN = 0.7;
/** The most the output can ever reach, however many cues pile up. */
const CEILING = 0.97;
/** The clipper's curve covers inputs from -HEADROOM to +HEADROOM. */
const HEADROOM = 3;

/** Unchanged up to CLEAN, then rounding off smoothly toward CEILING. */
function softClip(value: number): number {
  const size = Math.abs(value);
  if (size <= CLEAN) return value;
  const room = CEILING - CLEAN;
  return Math.sign(value) * (CLEAN + room * Math.tanh((size - CLEAN) / room));
}

/**
 * The end of the chain: a soft clipper in front of the speakers. Cues are
 * mixed close to full volume, and this keeps several at once from clipping.
 * (A compressor would do the same job, but the browser's one starts up quiet,
 * which muffles the very first sound of a visit.)
 */
export function createOutput(context: BaseAudioContext): AudioNode {
  const input = context.createGain();
  input.gain.value = MASTER / HEADROOM;
  const shaper = context.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let index = 0; index < curve.length; index += 1) {
    const x = (index / (curve.length - 1)) * 2 - 1;
    curve[index] = softClip(x * HEADROOM);
  }
  shaper.curve = curve;
  shaper.oversample = '2x';
  input.connect(shaper).connect(context.destination);
  return input;
}

function readMuted(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/** Plays a game's cues. `storageKey` is where the mute choice is kept, e.g. `river-crossing.muted`. */
export class Sound<Cue extends string> {
  muted: boolean;
  private context: AudioContext | null = null;
  private output: AudioNode | null = null;

  constructor(
    private readonly storageKey: string,
    private readonly scores: Readonly<Record<Cue, readonly Part[]>>,
  ) {
    this.muted = readMuted(storageKey);
  }

  /** Browsers only allow sound after a tap or key press, so call this from one. */
  unlock(): void {
    if (this.muted) return;
    const context = this.ensure();
    if (context && context.state === 'suspended') void context.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(this.storageKey, muted ? '1' : '0');
    } catch {
      // Storage can be unavailable; the choice then lasts for this visit.
    }
    if (!muted) this.unlock();
  }

  play(cue: Cue): void {
    this.perform(this.scores[cue]);
  }

  /** Plays any score, for cues that are built on the spot (one chime per star, say). */
  perform(parts: readonly Part[]): void {
    if (this.muted) return;
    const context = this.ensure();
    if (!context || !this.output) return;
    // Cues queued while the context is still waking up play as soon as it does.
    if (context.state === 'suspended') void context.resume();
    try {
      schedule(context, this.output, parts, context.currentTime + 0.01);
    } catch {
      // A sound that can't be made is never worth interrupting the game for.
    }
  }

  private ensure(): AudioContext | null {
    if (this.context) return this.context;
    const Context =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return null;
    try {
      this.context = new Context();
      this.output = createOutput(this.context);
    } catch {
      this.context = null;
      this.output = null;
    }
    return this.context;
  }
}
