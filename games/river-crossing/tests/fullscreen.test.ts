import { describe, expect, it } from 'vitest';
import { canFullscreen, isFullscreen, onFullscreenChange, toggleFullscreen } from '../src/ui/fullscreen';

/** A stand-in for `document` that speaks either the standard names or Safari's old ones. */
function fakePage(names: 'standard' | 'webkit' | 'none', enabled = true) {
  const calls: string[] = [];
  const listeners: Record<string, () => void> = {};
  const doc: Record<string, unknown> = {
    documentElement: {},
    addEventListener: (type: string, listener: () => void) => {
      listeners[type] = listener;
    },
  };
  const root = doc.documentElement as Record<string, unknown>;
  if (names === 'standard') {
    doc.fullscreenEnabled = enabled;
    doc.fullscreenElement = null;
    root.requestFullscreen = async () => {
      calls.push('enter');
      doc.fullscreenElement = root;
    };
    doc.exitFullscreen = async () => {
      calls.push('exit');
      doc.fullscreenElement = null;
    };
  } else if (names === 'webkit') {
    doc.webkitFullscreenEnabled = enabled;
    doc.webkitFullscreenElement = null;
    // Old Safari returns nothing from these, not a promise.
    root.webkitRequestFullscreen = () => {
      calls.push('enter');
      doc.webkitFullscreenElement = root;
    };
    doc.webkitExitFullscreen = () => {
      calls.push('exit');
      doc.webkitFullscreenElement = null;
    };
  }
  return { doc: doc as never, calls, listeners };
}

describe('full screen', () => {
  it('is offered where the browser has it, under either name', () => {
    expect(canFullscreen(fakePage('standard').doc)).toBe(true);
    expect(canFullscreen(fakePage('webkit').doc)).toBe(true);
  });

  it('is not offered where the browser lacks it or forbids it', () => {
    expect(canFullscreen(fakePage('none').doc)).toBe(false);
    expect(canFullscreen(fakePage('standard', false).doc)).toBe(false);
    expect(canFullscreen(fakePage('webkit', false).doc)).toBe(false);
  });

  for (const names of ['standard', 'webkit'] as const) {
    it(`goes in and comes back out (${names} names)`, async () => {
      const { doc, calls } = fakePage(names);
      expect(isFullscreen(doc)).toBe(false);
      await toggleFullscreen(doc);
      expect(isFullscreen(doc)).toBe(true);
      await toggleFullscreen(doc);
      expect(isFullscreen(doc)).toBe(false);
      expect(calls).toEqual(['enter', 'exit']);
    });
  }

  it('shrugs off a refusal', async () => {
    const { doc } = fakePage('standard');
    (doc as { documentElement: { requestFullscreen(): Promise<void> } }).documentElement.requestFullscreen = () =>
      Promise.reject(new TypeError('not allowed'));
    await expect(toggleFullscreen(doc)).resolves.toBeUndefined();
    expect(isFullscreen(doc)).toBe(false);
  });

  it('listens for the change under both names', () => {
    const { doc, listeners } = fakePage('webkit');
    onFullscreenChange(() => undefined, doc);
    expect(Object.keys(listeners).sort()).toEqual(['fullscreenchange', 'webkitfullscreenchange']);
  });
});
