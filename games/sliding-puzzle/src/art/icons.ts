/** Line icons for buttons and cards, from the mock. They take their colour from the text around them. */

function icon(paths: string): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
}

const line = (d: string, width = 2.7) =>
  `<g fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;

/** A footprint (a paw print): one per step a friend is away from their spot. */
const FOOT =
  '<g fill="currentColor"><path d="M12 11.2c-2.9 0-6 3.6-6 6.2 0 1.8 1.4 2.6 3 2.6 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.6 0 3-.8 3-2.6 0-2.6-3.1-6.2-6-6.2Z"/><ellipse cx="5.2" cy="10.2" rx="2.1" ry="2.6" transform="rotate(-18 5.2 10.2)"/><ellipse cx="9.3" cy="5.7" rx="2.2" ry="2.8"/><ellipse cx="14.7" cy="5.7" rx="2.2" ry="2.8"/><ellipse cx="18.8" cy="10.2" rx="2.1" ry="2.6" transform="rotate(18 18.8 10.2)"/></g>';

export const icons = {
  undo: icon(line('<path d="M9 5.5 4 10.5l5 5"/><path d="M4.5 10.5H14a5 5 0 0 1 0 10h-3.5"/>')),
  restart: icon(line('<path d="M19.6 12.4a7.6 7.6 0 1 1-2.5-6"/><path d="M18 2.6v4.6h-4.6"/>')),
  bulb: icon(
    line(
      '<path d="M9.4 18.2h5.2M10.4 21.2h3.2"/><path d="M12 2.8a6.2 6.2 0 0 0-3.7 11.2c.7.5 1.1 1.2 1.1 2h5.2c0-.8.4-1.5 1.1-2A6.2 6.2 0 0 0 12 2.8Z"/>',
      2.5,
    ),
  ),
  soundOn: icon(
    line('<path d="M3.5 9.5v5H7l4.8 4v-13L7 9.5H3.5Z" fill="currentColor"/><path d="M15.4 9a4.2 4.2 0 0 1 0 6M18 6.2a8 8 0 0 1 0 11.6"/>', 2.5),
  ),
  soundOff: icon(line('<path d="M3.5 9.5v5H7l4.8 4v-13L7 9.5H3.5Z" fill="currentColor"/><path d="m15.8 9.4 5.2 5.2M21 9.4l-5.2 5.2"/>', 2.5)),
  back: icon(line('<path d="M20 12H5M11 5.5 4.5 12l6.5 6.5"/>', 3)),
  map: icon(line('<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>', 2.4)),
  tap: icon(
    line(
      '<path d="M10 12V6.6a1.7 1.7 0 0 1 3.4 0V11l4.3 1c1.2.3 2 1.4 1.8 2.6l-.5 3.4a3 3 0 0 1-3 2.6h-3.2a3 3 0 0 1-2.4-1.2l-3.2-4.2c-.6-.8-.3-1.9.5-2.3.7-.4 1.5-.2 2 .4l.3.4"/><path d="M6.6 6.4A5.4 5.4 0 0 1 11.7 2a5.4 5.4 0 0 1 5.1 4.4" opacity=".55"/>',
      2.3,
    ),
  ),
  star: icon(
    '<path fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3L2.8 9.5l6.4-.9z"/>',
  ),
  next: icon(line('<path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5"/>', 3)),
  check: icon('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  /** The Album button and the album cards' size: four squares, the last one dashed. */
  grid: icon(
    '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2" stroke-dasharray="2.4 2.2"/></g>',
  ),
  foot: icon(FOOT),
  slide: icon(line('<rect x="2.5" y="6.5" width="11" height="11" rx="2.5"/><path d="M16.5 12h5M19 9.5l2.5 2.5-2.5 2.5"/>', 2.4)),
  camera: icon(
    '<g fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"><path d="M3.5 8.5a2 2 0 0 1 2-2h2.6l1.6-2.2h4.6l1.6 2.2h2.6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/><circle cx="12" cy="12.8" r="3.8"/></g>',
  ),
  /** A jump arrow, crossed out: only a friend next to the empty spot can slide. */
  jump: icon(
    '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17C5 7 15 6 19.5 13" stroke-dasharray="2.6 3.2"/><path d="M15.6 13.7 19.6 13.9 20.4 10"/></g><path d="M9.6 14.6l4 4M13.6 14.6l-4 4" stroke="#EC5A43" stroke-width="2.6" stroke-linecap="round"/>',
  ),
  lock: icon(line('<rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>', 2.6)),
  fullscreenEnter: icon(
    line(
      '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M21 16v3a2 2 0 0 1-2 2h-3"/>',
      2.6,
    ),
  ),
  fullscreenExit: icon(
    line(
      '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M16 3v3a2 2 0 0 0 2 2h3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/>',
      2.6,
    ),
  ),
};

export type IconName = keyof typeof icons;

/** Symbols the scene points into with `<use>`: the paw on the badges and pills. */
export function iconSymbols(): string {
  return `<symbol id="i-foot" viewBox="0 0 24 24">${FOOT}</symbol>`;
}
