import { describe, expect, it } from 'vitest';
import { pitch, type Tone } from '@shared/audio';
import { SCORES, friendNote, homeScore, winScore } from '../src/ui/audio';

describe('the cue scores', () => {
  it('give each friend their own note, rising with their number', () => {
    for (let k = 2; k <= 8; k += 1) expect(pitch(friendNote(k))).toBeGreaterThan(pitch(friendNote(k - 1)));
    expect((homeScore(3)[0] as Tone).note).toBe(friendNote(3));
  });

  it('lift a step closer and dip a step away', () => {
    expect((SCORES.closer[0] as Tone).droop).toBeGreaterThan(1);
    expect((SCORES.away[0] as Tone).droop).toBeLessThan(1);
  });

  it('play the level’s friends’ notes in order for a win', () => {
    const tune = winScore(5) as Tone[];
    expect(tune.slice(0, 5).map((t) => t.note)).toEqual([1, 2, 3, 4, 5].map(friendNote));
  });

  it('only use notes the engine can play', () => {
    const all = [...Object.values(SCORES).flat(), ...winScore(8), ...homeScore(8)];
    for (const part of all) if ('note' in part) expect(() => pitch(part.note)).not.toThrow();
  });
});
