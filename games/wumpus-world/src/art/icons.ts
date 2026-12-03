/** Line icons for buttons and cards, from the mock. They take their colour from the text around them. */

function icon(paths: string): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
}

const line = (d: string, width = 2.7) =>
  `<g fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;

/** The breeze and snoring marks, as plain paths (also used inside the scene's badges and the map). */
export const WIND_PATHS = '<path d="M3 9h11.5a3 3 0 1 0-3-3"/><path d="M3 14h15a3 3 0 1 1-3 3"/><path d="M5 19h5"/>';
export const ZZZ_PATHS = '<path d="M3 11h7l-7 8h7"/><path d="M13 5h5l-5 6h5"/><path d="M18.5 15.5h3l-3 4h3"/>';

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
  next: icon(line('<path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5"/>', 3)),
  climb: icon(line('<path d="M7 21V3M17 21V3M7 7.5h10M7 12.5h10M7 17.5h10"/>', 2.6)),
  map: icon(
    line('<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>', 2.4),
  ),
  tap: icon(
    line(
      '<path d="M10 12V6.6a1.7 1.7 0 0 1 3.4 0V11l4.3 1c1.2.3 2 1.4 1.8 2.6l-.5 3.4a3 3 0 0 1-3 2.6h-3.2a3 3 0 0 1-2.4-1.2l-3.2-4.2c-.6-.8-.3-1.9.5-2.3.7-.4 1.5-.2 2 .4l.3.4"/><path d="M6.6 6.4A5.4 5.4 0 0 1 11.7 2a5.4 5.4 0 0 1 5.1 4.4" opacity=".55"/>',
      2.3,
    ),
  ),
  steps: icon(
    '<g fill="currentColor"><ellipse cx="7.6" cy="14.6" rx="3.1" ry="4.4" transform="rotate(-12 7.6 14.6)"/><circle cx="5.4" cy="8.6" r="1.3"/><circle cx="7.6" cy="7.9" r="1.3"/><circle cx="9.8" cy="8.6" r="1.3"/><ellipse cx="16.4" cy="9.8" rx="3.1" ry="4.4" transform="rotate(12 16.4 9.8)"/><circle cx="14.2" cy="3.8" r="1.3"/><circle cx="16.4" cy="3.1" r="1.3"/><circle cx="18.6" cy="3.8" r="1.3"/></g>',
  ),
  book: icon(
    line(
      '<path d="M4 4.5h11.5a3 3 0 0 1 3 3V20H7a3 3 0 0 1-3-3V4.5Z" fill="#FFE9B8"/><path d="M4 17a3 3 0 0 1 3-3h11.5"/><path d="M8 8h6.5M8 11h4"/>',
      2.3,
    ),
  ),
  wind: icon(line(WIND_PATHS, 2.5)),
  zzz: icon(line(ZZZ_PATHS, 2.4)),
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
  /** The verdict marks: ✓ safe, ? maybe, ! danger, and the ✗ badge on a crossed-out picture. */
  safe: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="#3DB37A"/><path d="m6.8 12.4 3.4 3.4 7-7.2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  maybe:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="#F2B417"/><path d="M8.8 9.2a3.3 3.3 0 1 1 4.6 3c-.9.4-1.4 1-1.4 2v.6" fill="none" stroke="#fff" stroke-width="2.9" stroke-linecap="round"/><circle cx="12" cy="18.3" r="1.6" fill="#fff"/></svg>',
  danger:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="#EC5A43"/><path d="M12 6v7.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="17.8" r="1.8" fill="#fff"/></svg>',
  cross:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="#EC5A43" stroke="#fff" stroke-width="1.6"/><path d="m7.6 7.6 8.8 8.8m0-8.8-8.8 8.8" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>',
};
