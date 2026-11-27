import { describe, expect, it } from 'vitest';
import { pitch } from '../audio';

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
