/**
 * Where everything stands, for each of the two scene designs, and how a
 * design is fitted to the window.
 *
 * `land` is the main 1024×768 scene (tablets, laptops, and phones held
 * sideways, cropped from the top). `port` is 390×844 for phones held upright:
 * Beep at the top, the acorns in rows of five on short logs in the middle,
 * the squirrel and Take at the bottom.
 */

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A basket: top-left corner and width (it is 3:2). */
export interface BasketSpot {
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

export interface Slot {
  /** Centre of the spot along the log. */
  readonly cx: number;
  /** Top of the log under it. */
  readonly logY: number;
}

export interface LogPiece {
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

/** Everything that depends on how many spots the row has. */
export interface RowPlan {
  readonly slots: Slot[];
  readonly logs: LogPiece[];
  readonly logH: number;
  readonly acorn: number;
}

export interface Arrangement {
  readonly squirrel: Spot;
  readonly beep: Spot;
  /** The look-ahead chip: centre x and top. */
  readonly chip: Point;
  readonly basketYou: BasketSpot;
  readonly basketBeep: BasketSpot;
  /** The counter pill: centre x and top. */
  readonly counter: Point;
  readonly take: Spot;
  readonly row: RowPlan;
}

export interface SceneLayout {
  readonly id: 'land' | 'port';
  readonly width: number;
  readonly height: number;
  /** Where everything goes for a row of `total` spots. */
  arrange(total: number): Arrangement;
}

// ------------------------------------------------------------------ land --

const LAND_ROW = { cx: 572, logY: 610, logH: 58, slot: 62, maxW: 776, acorn: 58 };

export const landLayout: SceneLayout = {
  id: 'land',
  width: 1024,
  height: 768,
  arrange(total) {
    const R = LAND_ROW;
    // Spots are the same size everywhere on the log; a long pile shrinks them a little to fit.
    const slot = Math.min(R.slot, Math.floor(R.maxW / total));
    const acorn = Math.min(R.acorn, slot - 4);
    const x0 = R.cx - (slot * total) / 2;
    const slots = Array.from({ length: total }, (_, index) => ({ cx: x0 + slot * (index + 0.5), logY: R.logY }));
    const logs = [{ x: x0 - R.logH * 0.4, w: slot * total + R.logH * 0.8, y: R.logY }];
    return {
      squirrel: { x: 0, y: 292, size: 214 },
      beep: { x: 800, y: 290, size: 204 },
      chip: { x: 896, y: 494 },
      basketYou: { x: 176, y: 452, w: 84 },
      basketBeep: { x: 702, y: 450, w: 84 },
      counter: { x: R.cx, y: 470 },
      take: { x: 36, y: 600, size: 112 },
      row: { slots, logs, logH: R.logH, acorn },
    };
  },
};

// ------------------------------------------------------------------ port --

const PER_ROW = 5;

function grid(total: number, x0: number, logY0: number, dy: number, logH: number, slot: number): Pick<RowPlan, 'slots' | 'logs'> {
  const slots: Slot[] = [];
  for (let index = 0; index < total; index += 1) {
    const row = Math.floor(index / PER_ROW);
    slots.push({ cx: x0 + slot * ((index % PER_ROW) + 0.5), logY: logY0 + row * dy });
  }
  const logs: LogPiece[] = [];
  for (let row = 0; row * PER_ROW < total; row += 1) {
    const count = Math.min(PER_ROW, total - row * PER_ROW);
    logs.push({ x: x0 - logH * 0.4, w: slot * count + logH * 0.8, y: logY0 + row * dy });
  }
  return { slots, logs };
}

export const portLayout: SceneLayout = {
  id: 'port',
  width: 390,
  height: 844,
  arrange(total) {
    if (total <= PER_ROW * 2) {
      // Up to two rows: the mock's arrangement.
      return {
        squirrel: { x: 8, y: 586, size: 180 },
        beep: { x: 206, y: 112, size: 168 },
        chip: { x: 290, y: 284 },
        basketYou: { x: 186, y: 702, w: 72 },
        basketBeep: { x: 116, y: 226, w: 72 },
        counter: { x: 195, y: 344 },
        take: { x: 270, y: 610, size: 104 },
        row: { ...grid(total, 40, 456, 94, 42, 62), logH: 42, acorn: 54 },
      };
    }
    // Three rows: Beep a little smaller and higher, the rows closer, the squirrel lower.
    return {
      squirrel: { x: 4, y: 618, size: 156 },
      beep: { x: 222, y: 98, size: 146 },
      chip: { x: 295, y: 244 },
      basketYou: { x: 168, y: 714, w: 64 },
      basketBeep: { x: 144, y: 196, w: 64 },
      counter: { x: 195, y: 292 },
      take: { x: 278, y: 640, size: 96 },
      row: { ...grid(total, 40, 404, 84, 40, 62), logH: 40, acorn: 52 },
    };
  },
};

// ------------------------------------------------------------------- fit --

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

/** The part of the land scene that must stay on screen: from Beep's antenna to the Take button. */
const LAND_TOP = 268;
const LAND_BOTTOM = 726;
/** How far down the top bar reaches, before the HUD's own scale. */
const BAR = { regular: 104, compact: 66 };
/** The size characters are drawn at before scaling; used to pick the roomier design. */
const LAND_CHARACTER = 204;
const PORT_CHARACTER = 168;

export function fitScene(width: number, height: number): Fit {
  const compact = height < 540 || width < 620;
  const uiFor = (scale: number) => (compact ? 1 : Math.min(1.6, Math.max(0.6, scale)));

  const landWhole = Math.min(width / landLayout.width, height / landLayout.height);
  const bar = compact ? BAR.compact : BAR.regular * uiFor(landWhole);
  const landCropped = Math.min(width / landLayout.width, (height - bar) / (LAND_BOTTOM - LAND_TOP));
  // Crop the sky to draw things bigger, but never past the scene's own size.
  const landScale = Math.max(landWhole, Math.min(landCropped, 1));
  const portScale = Math.min(width / portLayout.width, height / portLayout.height);

  // Whichever design draws the characters bigger is the one that is easier to tap.
  const usePort = height > width && portScale * PORT_CHARACTER > landScale * LAND_CHARACTER;

  if (usePort) {
    return {
      layout: portLayout,
      hud: 'port',
      scale: portScale,
      offsetX: (width - portLayout.width * portScale) / 2,
      // Anchored to the bottom, where the squirrel and the thumbs are; extra room goes to the sky.
      offsetY: height - portLayout.height * portScale,
      uiScale: Math.min(1.6, Math.max(1, width / portLayout.width)),
    };
  }

  const scale = landScale;
  const tall = landLayout.height * scale;
  // Room to spare: share it between sky and grass. Too tall: keep the essential part just under the top bar.
  const offsetY = tall <= height ? (height - tall) / 2 : Math.max(height - tall, Math.min(0, bar - LAND_TOP * scale));
  return {
    layout: landLayout,
    hud: compact ? 'compact' : 'regular',
    scale,
    offsetX: (width - landLayout.width * scale) / 2,
    offsetY,
    uiScale: uiFor(scale),
  };
}
