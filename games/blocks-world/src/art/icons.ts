/** Line icons for buttons and cards, from the mock. They take their colour from the text around them. */

function icon(paths: string): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
}

const line = (d: string, width = 2.7) =>
  `<g fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;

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
  star: icon(
    '<path fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3L2.8 9.5l6.4-.9z"/>',
  ),
  next: icon(line('<path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5"/>', 3)),
  chevron: icon('<path d="M8 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'),
  check: icon('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  hook: icon(
    line(
      '<path d="M12 1.8v4.4"/><rect x="8.4" y="6.2" width="7.2" height="4.4" rx="1.4" fill="currentColor"/><path d="M12 10.6v5.2a3.4 3.4 0 1 1-6.4-1.7"/>',
      2.4,
    ),
  ),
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
