/**
 * How a level's items look: which drawing each one uses, which expression it
 * pulls in each situation, and where it sits in the little map pictures.
 * A re-skinned level would supply another one of these.
 */
import type { CharacterId, Mood } from '../art/characters';
import type { ItemId } from '../logic/puzzle';

export interface Look {
  readonly drawing: CharacterId;
  /** The face it pulls when left alone with something it would eat. */
  readonly asThreat: Mood;
  /** The face it pulls when left alone with something that would eat it. */
  readonly asVictim: Mood;
  /** The face it pulls when everyone is across. */
  readonly celebrating: Mood;
  /**
   * Which way each face is looking in the drawing as drawn: 1 toward the
   * right, -1 toward the left. The scene mirrors the drawing so that the look
   * lands on the other half of the pair.
   */
  readonly gaze: Partial<Record<Mood, 1 | -1>>;
  /** How far up a passenger sits in the boat, as a fraction of its size. */
  readonly seatLift: number;
  /** Its fixed seat (column, row) in each bank of a map picture. */
  readonly mapSeat: readonly [number, number];
}

export type Skin = Record<ItemId, Look>;

export const classicSkin: Skin = {
  farmer: {
    drawing: 'farmer',
    asThreat: 'neutral',
    asVictim: 'oops',
    celebrating: 'cheer',
    gaze: {},
    seatLift: 0,
    mapSeat: [0, 0],
  },
  wolf: {
    drawing: 'wolf',
    asThreat: 'cheeky',
    asVictim: 'neutral',
    celebrating: 'happy',
    gaze: { cheeky: 1 },
    seatLift: 0,
    mapSeat: [1, 0],
  },
  sheep: {
    drawing: 'sheep',
    asThreat: 'hungry',
    asVictim: 'worried',
    celebrating: 'happy',
    gaze: { hungry: 1, worried: -1 },
    seatLift: 0,
    mapSeat: [1, 1],
  },
  cabbage: {
    drawing: 'cabbage',
    asThreat: 'neutral',
    asVictim: 'worried',
    celebrating: 'happy',
    gaze: { worried: 1 },
    seatLift: 0.07,
    mapSeat: [0, 1],
  },
};
