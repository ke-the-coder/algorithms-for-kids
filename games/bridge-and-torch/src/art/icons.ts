/** Line icons for buttons and cards, from the mock. They take their colour from the text around them. */

function icon(paths: string): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
}

const line = (d: string, width = 2.7) =>
  `<g fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;

const CLOCK = line('<circle cx="12" cy="12.5" r="8.4"/><path d="M12 8v4.5l3 2M9.5 2.5h5"/>', 2.6);
/** The lantern in its own colours, for the light counter, the score and the map. */
const LANTERN =
  '<path d="M8.6 4.2a3.4 3.4 0 0 1 6.8 0" fill="none" stroke="#4A3A5A" stroke-width="1.9" stroke-linecap="round"/><path d="M5.8 8.2 12 4.6l6.2 3.6Z" fill="#4A3A5A" stroke="#4A3A5A" stroke-width="1.6" stroke-linejoin="round"/><rect x="6.8" y="8.2" width="10.4" height="10.6" rx="2" fill="#FFD24A" stroke="#4A3A5A" stroke-width="1.7"/><path d="M12 10.6c1.7 1.9 1.7 3.7 0 5-1.7-1.3-1.7-3.1 0-5Z" fill="#FF8F3F"/><rect x="5.4" y="18.6" width="13.2" height="2.7" rx="1.3" fill="#4A3A5A"/>';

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
  arrow: icon(line('<path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5"/>', 3.2)),
  back: icon(line('<path d="M20 12H5M11 5.5 4.5 12l6.5 6.5"/>', 3)),
  map: icon(line('<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>', 2.4)),
  tap: icon(
    line(
      '<path d="M10 12V6.6a1.7 1.7 0 0 1 3.4 0V11l4.3 1c1.2.3 2 1.4 1.8 2.6l-.5 3.4a3 3 0 0 1-3 2.6h-3.2a3 3 0 0 1-2.4-1.2l-3.2-4.2c-.6-.8-.3-1.9.5-2.3.7-.4 1.5-.2 2 .4l.3.4"/><path d="M6.6 6.4A5.4 5.4 0 0 1 11.7 2a5.4 5.4 0 0 1 5.1 4.4" opacity=".55"/>',
      2.3,
    ),
  ),
  next: icon(line('<path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5"/>', 3)),
  check: icon('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  clock: icon(CLOCK),
  grid: icon(
    '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></g>',
  ),
  star: icon(
    '<path fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3L2.8 9.5l6.4-.9z"/>',
  ),
  lock: icon(line('<rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>', 2.6)),
  lantern: icon(LANTERN),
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

/** Symbols the scene and the map point into with `<use>`. */
export function iconSymbols(): string {
  return `<symbol id="i-clock" viewBox="0 0 24 24">${CLOCK}</symbol><symbol id="i-lantern" viewBox="0 0 24 24">${LANTERN}</symbol>`;
}
