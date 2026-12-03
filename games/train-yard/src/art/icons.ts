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
  map: icon(
    line('<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>', 2.4),
  ),
  tap: icon(
    line(
      '<path d="M10 12V6.6a1.7 1.7 0 0 1 3.4 0V11l4.3 1c1.2.3 2 1.4 1.8 2.6l-.5 3.4a3 3 0 0 1-3 2.6h-3.2a3 3 0 0 1-2.4-1.2l-3.2-4.2c-.6-.8-.3-1.9.5-2.3.7-.4 1.5-.2 2 .4l.3.4"/><path d="M6.6 6.4A5.4 5.4 0 0 1 11.7 2a5.4 5.4 0 0 1 5.1 4.4" opacity=".55"/>',
      2.3,
    ),
  ),
  next: icon(line('<path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5"/>', 3)),
  check: icon('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  close: icon(line('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 3)),
  phone: icon(
    line(
      '<rect x="3" y="7.5" width="18" height="9.5" rx="2.2"/><path d="M6.2 4.2A9 9 0 0 1 12 2.5M17.8 4.2 18.4 1.6M17.8 4.2 15.3 3.5"/>',
      2.2,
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

/** "Can't be done?": a no-entry sign with a small "?" badge. */
export const claimArt =
  '<circle cx="18" cy="22" r="15.5" fill="#fff"/><circle cx="18" cy="22" r="12.6" fill="#EC5A43"/><rect x="9.4" y="19.4" width="17.2" height="5.2" rx="2.2" fill="#fff"/><circle cx="31" cy="9.5" r="8.2" fill="#FFD24A" stroke="#fff" stroke-width="2.2"/><path d="M28.2 7.6a2.9 2.9 0 1 1 3.9 2.7c-.7.3-1.1.8-1.1 1.5v.5" fill="none" stroke="#2B2850" stroke-width="2.1" stroke-linecap="round"/><circle cx="31" cy="15" r="1.2" fill="#2B2850"/>';
