/**
 * Where everything stands, for each of the two scene designs, and how a
 * design is fitted to the window.
 *
 * `land` is the main 1024×768 scene (tablets, laptops, phones held sideways).
 * `port` turns the river on its side for phones held upright: the start bank
 * is at the bottom, the far bank at the top, and the boat moves up and down.
 */
import type { Arrow } from '../art/icons';
import type { Bank } from '../logic/puzzle';

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface SceneLayout {
  readonly id: 'land' | 'port';
  readonly width: number;
  readonly height: number;
  /** Each passenger's own place on each bank. */
  readonly spots: Record<Bank, Record<string, Spot>>;
  /** Whether passengers on that bank are drawn mirrored, so they face the river. */
  readonly mirrored: Record<Bank, boolean>;
  /** Top-left corner of the hull when the boat is moored at each bank. */
  readonly boat: Record<Bank, Point>;
  readonly hull: { readonly w: number; readonly h: number };
  /** The far rim of the boat, drawn behind whoever is aboard. Relative to the hull. */
  readonly rim: { readonly dx: number; readonly dy: number; readonly w: number; readonly h: number };
  /** The pilot, relative to the hull. */
  readonly pilot: { readonly dx: number; readonly dy: number; readonly size: number };
  /** Where a passenger sits: the middle of their feet, relative to the hull. */
  readonly seat: { readonly cx: number; readonly bottom: number };
  /** The Go button, relative to the hull, for each bank the boat can be at. */
  readonly go: Record<Bank, { readonly dx: number; readonly dy: number }>;
  readonly goSize: number;
  readonly goArrow: Record<Bank, Arrow>;
  /** How high a hop rises. */
  readonly hop: number;
}

export const landLayout: SceneLayout = {
  id: 'land',
  width: 1024,
  height: 768,
  spots: {
    left: {
      wolf: { x: 20, y: 342, size: 128 },
      sheep: { x: 160, y: 362, size: 128 },
      cabbage: { x: 96, y: 516, size: 112 },
    },
    right: {
      wolf: { x: 876, y: 342, size: 128 },
      sheep: { x: 736, y: 362, size: 128 },
      cabbage: { x: 816, y: 516, size: 112 },
    },
  },
  mirrored: { left: false, right: true },
  boat: { left: { x: 290, y: 604 }, right: { x: 470, y: 604 } },
  hull: { w: 264, h: 106 },
  rim: { dx: 12, dy: 9, w: 240, h: 14 },
  pilot: { dx: -4, dy: -90, size: 140 },
  seat: { cx: 188, bottom: 50 },
  go: { left: { dx: 284, dy: 2 }, right: { dx: -120, dy: 2 } },
  goSize: 100,
  goArrow: { left: 'right', right: 'left' },
  hop: 84,
};

export const portLayout: SceneLayout = {
  id: 'port',
  width: 390,
  height: 844,
  spots: {
    left: {
      wolf: { x: 30, y: 596, size: 88 },
      sheep: { x: 151, y: 596, size: 88 },
      cabbage: { x: 276, y: 604, size: 80 },
    },
    right: {
      wolf: { x: 30, y: 246, size: 88 },
      sheep: { x: 151, y: 246, size: 88 },
      cabbage: { x: 276, y: 254, size: 80 },
    },
  },
  mirrored: { left: false, right: false },
  boat: { left: { x: 100, y: 498 }, right: { x: 100, y: 404 } },
  hull: { w: 190, h: 76 },
  rim: { dx: 8, dy: 6, w: 174, h: 10 },
  pilot: { dx: -4, dy: -64, size: 100 },
  seat: { cx: 136, bottom: 36 },
  go: { left: { dx: 202, dy: -6 }, right: { dx: 202, dy: -6 } },
  goSize: 76,
  goArrow: { left: 'up', right: 'down' },
  hop: 56,
};

export type HudMode = 'regular' | 'compact' | 'port';

export interface Fit {
  readonly layout: SceneLayout;
  readonly hud: HudMode;
  /** Scale and offset of the scene inside the window. */
  readonly scale: number;
  readonly offsetX: number;
  readonly offsetY: number;
  /** Scale of the buttons and cards. */
  readonly uiScale: number;
}

/** The least of the land scene that must stay on screen: banks, river and boat. */
const LAND_ESSENTIAL_HEIGHT = 474;
/** The least of the port scene that must stay on screen: both banks and the button row. */
const PORT_ESSENTIAL_HEIGHT = 700;
/** The size a character is drawn at before scaling; used to pick the roomier design. */
const LAND_CHARACTER = 128;
const PORT_CHARACTER = 88;

export function fitScene(width: number, height: number): Fit {
  // Scale that shows the whole land scene, and the larger one allowed when the
  // sky is cropped (never beyond what makes the cropped scene look cramped).
  const landWhole = Math.min(width / landLayout.width, height / landLayout.height);
  const landCropped = Math.min(width / landLayout.width, height / LAND_ESSENTIAL_HEIGHT);
  const landScale = Math.max(landWhole, Math.min(landCropped, 0.85));
  const portScale = Math.min(width / portLayout.width, height / PORT_ESSENTIAL_HEIGHT);

  // Whichever design draws the characters bigger is the one that is easier to tap.
  const usePort = height > width && portScale * PORT_CHARACTER > landScale * LAND_CHARACTER;

  if (usePort) {
    const scale = portScale;
    return {
      layout: portLayout,
      hud: 'port',
      scale,
      offsetX: (width - portLayout.width * scale) / 2,
      // Anchored to the bottom: on short screens the sky is what gets cropped.
      offsetY: height - portLayout.height * scale,
      uiScale: Math.min(1.6, Math.max(1, width / portLayout.width)),
    };
  }

  const scale = landScale;
  const overflow = landLayout.height * scale - height;
  const compact = height < 540 || width < 620;
  return {
    layout: landLayout,
    hud: compact ? 'compact' : 'regular',
    scale,
    offsetX: (width - landLayout.width * scale) / 2,
    // Too tall to fit: crop mostly sky. Room to spare: share it between sky and grass.
    offsetY: overflow > 0 ? -overflow * 0.85 : -overflow / 2,
    uiScale: compact ? 1 : Math.min(1.6, Math.max(0.6, scale)),
  };
}
