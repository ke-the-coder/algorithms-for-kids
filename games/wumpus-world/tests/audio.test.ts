import { describe, expect, it } from 'vitest';
import { pitch } from '@shared/audio';
import { SCORES, puffScore, winScore } from '../src/ui/audio';

describe('cue scores', () => {
  it('uses only real notes, at sensible levels', () => {
    for (const [cue, parts] of Object.entries(SCORES)) {
      expect(parts.length, cue).toBeGreaterThan(0);
      for (const part of parts) {
        if ('note' in part) expect(() => pitch(part.note), `${cue}: ${part.note}`).not.toThrow();
        expect(part.level).toBeGreaterThan(0);
        expect(part.level).toBeLessThanOrEqual(0.5);
        expect(part.at).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('plays one chime per gem after the fanfare, and one puff per picture', () => {
    const chimes = (gems: number) => winScore(gems).length - SCORES.fanfare.length;
    expect([1, 2, 3].map(chimes)).toEqual([1, 2, 3]);
    expect(puffScore([0, 0.1, 0.2])).toHaveLength(3);
  });
});
