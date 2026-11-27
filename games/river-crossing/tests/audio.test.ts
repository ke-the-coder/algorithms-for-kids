import { describe, expect, it } from 'vitest';
import { pitch, SCORES, starScore, type Part, type Tone } from '../src/ui/audio';

const tones = (parts: readonly Part[]): Tone[] => parts.filter((part): part is Tone => 'note' in part);
const ends = (parts: readonly Part[]) => Math.max(...parts.map((part) => part.at + part.length));

describe('note names', () => {
  it('tunes A4 to 440 Hz', () => {
    expect(pitch('A4')).toBeCloseTo(440, 6);
  });

  it('knows the rest of the scale from there', () => {
    expect(pitch('C5')).toBeCloseTo(523.25, 1);
    expect(pitch('A5')).toBeCloseTo(880, 6);
    expect(pitch('C4')).toBeCloseTo(261.63, 1);
  });

  it('understands sharps and flats', () => {
    expect(pitch('A#4')).toBeCloseTo(pitch('Bb4'), 6);
    expect(pitch('Bb4')).toBeCloseTo(466.16, 1);
  });

  it('refuses nonsense', () => {
    expect(() => pitch('H2')).toThrow();
    expect(() => pitch('C')).toThrow();
  });
});

describe('the cues', () => {
  it('are all short: a jingle, not a song', () => {
    for (const [cue, parts] of Object.entries(SCORES)) {
      expect(parts.length, cue).toBeGreaterThan(0);
      expect(ends(parts), cue).toBeLessThanOrEqual(1.7);
    }
  });

  it('only use notes that can be played, at levels that are audible but not full blast', () => {
    for (const [cue, parts] of Object.entries(SCORES)) {
      for (const part of parts) {
        expect(part.level, cue).toBeGreaterThanOrEqual(0.15);
        expect(part.level, cue).toBeLessThanOrEqual(0.65);
        if ('note' in part) expect(pitch(part.note), cue).toBeGreaterThan(200);
      }
    }
  });

  it('rise when a passenger hops in and fall when one hops out', () => {
    const [inFirst, inLast] = tones(SCORES.hopIn);
    const [outFirst, outLast] = tones(SCORES.hopOut);
    expect(pitch(inLast.note)).toBeGreaterThan(pitch(inFirst.note));
    expect(pitch(outLast.note)).toBeLessThan(pitch(outFirst.note));
  });

  it('rise when the boat sets off across and fall when it rows back', () => {
    const across = tones(SCORES.depart).map((part) => pitch(part.note));
    const back = tones(SCORES.departBack).map((part) => pitch(part.note));
    expect(across).toEqual([...across].sort((a, b) => a - b));
    expect(back).toEqual([...back].sort((a, b) => b - a));
  });

  it('fall for the "uh-oh"', () => {
    const [first, second] = tones(SCORES.uhoh);
    expect(pitch(second.note)).toBeLessThan(pitch(first.note));
  });

  it('end the win fanfare on a full chord', () => {
    const together = tones(SCORES.win).filter((part) => part.at === 0.5);
    expect(together.map((part) => part.note)).toEqual(['C5', 'E5', 'G5', 'C6']);
  });
});

describe('star chimes', () => {
  it('ring once per star', () => {
    expect(starScore(1)).toHaveLength(1);
    expect(starScore(2)).toHaveLength(2);
  });

  it('add a finishing note for three stars', () => {
    expect(tones(starScore(3)).map((part) => part.note)).toEqual(['C6', 'E6', 'G6', 'C7']);
  });

  it('stay quiet for none', () => {
    expect(starScore(0)).toHaveLength(0);
  });
});
