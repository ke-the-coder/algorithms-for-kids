import { describe, expect, it } from 'vitest';
import { pitch, type Tone } from '@shared/audio';
import { FRIEND_NOTES, SCORES, footstepsScore, pickScore, unpickScore, winScore } from '../src/ui/audio';

describe('the cue scores', () => {
  it('give each friend a note whose pitch matches their speed: Bunny highest, Sloth lowest', () => {
    const order = ['bunny', 'fox', 'bear', 'snail', 'sloth'] as const;
    const hz = order.map((id) => pitch(FRIEND_NOTES[id]));
    for (let i = 1; i < hz.length; i += 1) expect(hz[i]).toBeLessThan(hz[i - 1]);
  });

  it('play a friend lower when they are put back', () => {
    const picked = pickScore('fox')[0] as Tone;
    const back = unpickScore('fox')[0] as Tone;
    expect(pitch(back.note)).toBeLessThan(pitch(picked.note));
  });

  it('patter for a quick walker and plod for a slow one', () => {
    const quick = footstepsScore(1, 2) as Tone[];
    const slow = footstepsScore(10, 2) as Tone[];
    expect(quick.length).toBeGreaterThan(slow.length);
    expect(pitch(quick[0].note)).toBeGreaterThan(pitch(slow[0].note));
    expect(footstepsScore(5, 0)).toEqual([]);
  });

  it('end a win brighter for "Just in time!" than for "Home!"', () => {
    const ids = ['bunny', 'fox', 'bear', 'snail'] as const;
    expect(winScore(ids, true).length).toBeGreaterThan(winScore(ids, false).length);
    // The tune rises: slowest friend first.
    const first = winScore(ids, true)[0] as Tone;
    expect(first.note).toBe(FRIEND_NOTES.snail);
  });

  it('only use notes the engine can play', () => {
    const all = [...Object.values(SCORES).flat(), ...winScore(['bunny', 'fox', 'bear', 'snail', 'sloth'], true), ...footstepsScore(12, 5)];
    for (const part of all) if ('note' in part) expect(() => pitch(part.note)).not.toThrow();
    for (const id of Object.keys(FRIEND_NOTES) as (keyof typeof FRIEND_NOTES)[]) expect(() => pitch(unpickScore(id)[0] && (unpickScore(id)[0] as Tone).note)).not.toThrow();
  });
});
