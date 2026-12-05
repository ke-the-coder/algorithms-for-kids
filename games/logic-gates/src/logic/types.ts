/**
 * The words the rules are written in. A level has inputs (switches, or things
 * that act like them), spots that take pieces, and one lamp (two on level 5).
 * Wires carry power from the inputs up through the spots to the lamps.
 */

export type Piece = 'AND' | 'OR' | 'NOT' | 'XOR';

export type InputId = string;
export type SpotId = string;
export type Room = 'porch' | 'cupboard' | 'nursery' | 'bedroom' | 'kitchen';

/** The picture on an input's round badge (and on the board, where its wire comes in). */
export type Badge = 'moon' | 'mat' | 'doorL' | 'doorM' | 'doorR' | 'bigLight' | 'cot' | 'door' | 'bed' | 'plateL' | 'plateR';

/** Where an input's switch hangs in the room: the middle of its plate. */
export interface Input {
  readonly id: InputId;
  readonly badge: Badge;
  readonly x: number;
  readonly y: number;
}

/** A square spot takes two wires (AND, OR, XOR); a round one sits on a single wire (NOT, or nothing). */
export interface Spot {
  readonly id: SpotId;
  readonly shape: 'square' | 'round';
  /** Inputs or lower spots, left wire first. */
  readonly from: readonly string[];
  readonly x: number;
  readonly y: number;
}

/** A lamp, at the point where its wire plugs in. `worth` is level 5's "1" and "2". */
export interface Lamp {
  readonly id: string;
  readonly from: SpotId;
  readonly worth?: 1 | 2;
  readonly x: number;
  readonly y: number;
}

/**
 * One wire, from where its power comes from to one place it goes, routed with
 * square corners (absolute M, H and V), and at most one hop (an A) on a level.
 * Two wires from the same input share their path as far as the branch dot.
 */
export interface Wire {
  readonly from: string;
  readonly to: string;
  readonly path: string;
  readonly hop?: boolean;
}

/** A branch dot, where one input's wire splits in two. */
export interface Join {
  readonly from: string;
  readonly x: number;
  readonly y: number;
}

export interface Level {
  readonly id: number;
  readonly room: Room;
  readonly inputs: readonly Input[];
  /** Bottom to top: each spot only takes wires from inputs and spots listed before it. */
  readonly spots: readonly Spot[];
  readonly lamps: readonly Lamp[];
  readonly wires: readonly Wire[];
  readonly joins: readonly Join[];
  /** The toolbox, in order. */
  readonly pieces: readonly Piece[];
  /** Per way, in card order: one per lamp. */
  readonly wish: readonly (readonly boolean[])[];
  readonly hintOrder: readonly SpotId[];
  /** Where Try every way ends when everything is right. */
  readonly happyWay: number;
  /** Seconds per way in Try every way. */
  readonly tryPace: number;
}

export type Board = Readonly<Record<SpotId, Piece | null>>;
/** One setting of all the inputs, in the level's order. */
export type Way = readonly boolean[];
/** null: no power can be known (an empty square spot, or above one). */
export type Signal = boolean | null;

export interface Change {
  readonly spot: SpotId;
  readonly from: Piece | null;
  readonly to: Piece | null;
}

/** One piece for one spot; `piece` null means take it out. */
export interface Fix {
  readonly spot: SpotId;
  readonly piece: Piece | null;
}

export type Hint =
  | { readonly kind: 'fill'; readonly fix: Fix }
  | { readonly kind: 'way'; readonly way: number; readonly fix: Fix }
  | { readonly kind: 'ok' };
