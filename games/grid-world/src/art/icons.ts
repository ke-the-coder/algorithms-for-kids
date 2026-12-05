/** Line icons for buttons and cards, from the mock. They take their colour from the text around them. */

function icon(paths: string): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths}</svg>`;
}

const line = (d: string, width = 2.7) =>
  `<g fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;

export const icons = {
  restart: icon(line('<path d="M19.6 12.4a7.6 7.6 0 1 1-2.5-6"/><path d="M18 2.6v4.6h-4.6"/>')),
  erase: icon(
    line(
      '<path d="M9 20.5h11"/><path d="M4.4 15.2 13.6 6a2 2 0 0 1 2.8 0l3 3a2 2 0 0 1 0 2.8l-8.7 8.7H8.4l-4-4a.9.9 0 0 1 0-1.3Z"/><path d="m9.2 10.4 5.8 5.8"/>',
      2.5,
    ),
  ),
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
  prev1: icon('<path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  next1: icon('<path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  play: icon('<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  fast: icon('<path d="M3.5 6v12l8-6Zm9 0v12l8-6Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'),
  slow: icon('<path d="M7 6v12l9-6Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'),
  map: icon(line('<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>', 2.4)),
  sign: icon(line('<path d="M11 21.5v-9"/><path d="M4 4.5h12.5L20 8l-3.5 3.5H4Z"/>', 2.4)),
  tap: icon(
    line(
      '<path d="M10 12V6.6a1.7 1.7 0 0 1 3.4 0V11l4.3 1c1.2.3 2 1.4 1.8 2.6l-.5 3.4a3 3 0 0 1-3 2.6h-3.2a3 3 0 0 1-2.4-1.2l-3.2-4.2c-.6-.8-.3-1.9.5-2.3.7-.4 1.5-.2 2 .4l.3.4"/><path d="M6.6 6.4A5.4 5.4 0 0 1 11.7 2a5.4 5.4 0 0 1 5.1 4.4" opacity=".55"/>',
      2.3,
    ),
  ),
  // Penguin footprints: three toes each.
  steps: icon(line('<path d="M7 21v-6M7 15l-3.6-4.2M7 15V9.4M7 15l3.6-4.2"/><path d="M17 14V8M17 8l-3.6-4.2M17 8V2.4M17 8l3.6-4.2"/>', 2.4)),
  flake: icon(
    '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="m9.4 4.2 2.6 2.4 2.6-2.4M9.4 19.8l2.6-2.4 2.6 2.4"/></g>',
  ),
  whoosh: icon(line('<path d="M3 15c5 0 7-7 13-7"/><path d="M12.5 4.5 16.5 8l-4 3.5"/><path d="M3 20h9M6 11H3"/>', 2.5)),
  q: icon(
    '<circle cx="12" cy="12" r="11" fill="#F2B417"/><path d="M9 9.2a3 3 0 1 1 4.4 2.7c-.9.5-1.4 1.1-1.4 2.1v.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="18" r="1.6" fill="#fff"/>',
  ),
  vSafe: icon('<circle cx="12" cy="12" r="11" fill="#3DB37A"/><path d="m6.8 12.4 3.4 3.4 7-7.2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  vRisky: icon('<circle cx="12" cy="12" r="11" fill="#F2A417"/><path d="M12 6v7.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="17.8" r="1.8" fill="#fff"/>'),
  vWater: icon('<circle cx="12" cy="12" r="11" fill="#EC5A43"/><path d="M12 5.2c-2.6 3.4-4.6 6-4.6 8.4a4.6 4.6 0 0 0 9.2 0c0-2.4-2-5-4.6-8.4Z" fill="#fff"/>'),
  vFish: icon(
    '<circle cx="12" cy="12" r="11" fill="#F2B417"/><path d="M5 12c2-3 7-4 11 0-4 4-9 3-11 0Zm11 0 3.5-3v6Z" fill="#fff"/><circle cx="8.6" cy="11.2" r="1.1" fill="#F2B417"/>',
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
