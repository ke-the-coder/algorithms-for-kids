/**
 * Full screen: the game fills the display, with no browser bars around it.
 *
 * Older Safari (the iPad before 16.4) only knows the `webkit` spellings, so
 * each call tries the standard name and then that one. iPhone Safari has
 * neither for a page, and there `canFullscreen` is false and the button stays
 * hidden.
 */

interface FullscreenDocument {
  readonly documentElement: FullscreenElement;
  readonly fullscreenEnabled?: boolean;
  readonly webkitFullscreenEnabled?: boolean;
  readonly fullscreenElement?: unknown;
  readonly webkitFullscreenElement?: unknown;
  exitFullscreen?(): Promise<void> | void;
  webkitExitFullscreen?(): Promise<void> | void;
  addEventListener(type: string, listener: () => void): void;
}

interface FullscreenElement {
  requestFullscreen?(): Promise<void> | void;
  webkitRequestFullscreen?(): Promise<void> | void;
}

const page = (): FullscreenDocument => document as unknown as FullscreenDocument;

export function canFullscreen(doc: FullscreenDocument = page()): boolean {
  const root = doc.documentElement;
  if (root.requestFullscreen) return doc.fullscreenEnabled !== false;
  return Boolean(root.webkitRequestFullscreen) && doc.webkitFullscreenEnabled !== false;
}

export function isFullscreen(doc: FullscreenDocument = page()): boolean {
  return Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
}

/**
 * Enters full screen, or leaves it. Browsers only allow entering from a tap or
 * key press, so call this from one. A refusal is not worth interrupting the
 * game for: the button simply stays as it was.
 */
export async function toggleFullscreen(doc: FullscreenDocument = page()): Promise<void> {
  const root = doc.documentElement;
  try {
    if (isFullscreen(doc)) {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else await doc.webkitExitFullscreen?.();
    } else if (root.requestFullscreen) {
      await root.requestFullscreen();
    } else {
      await root.webkitRequestFullscreen?.();
    }
  } catch {
    // Refused (no tap, or blocked by the page that embeds the game).
  }
}

/** Hears every change, including the ones the game didn't ask for (Escape, a swipe down). */
export function onFullscreenChange(listener: () => void, doc: FullscreenDocument = page()): void {
  doc.addEventListener('fullscreenchange', listener);
  doc.addEventListener('webkitfullscreenchange', listener);
}
