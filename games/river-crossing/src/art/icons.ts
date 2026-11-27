/** Small line icons for buttons and labels. They take their colour from the text around them. */

function icon(paths: string, strokeWidth = 2.6, extra = ''): string {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ${extra}>${paths}</svg>`;
}

const STAR_POINTS = '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26';

export const icons = {
  undo: icon('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  restart: icon('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
  hint: icon(
    '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  ),
  boat: icon(
    '<path d="M3 15h18l-2.2 4.2a1.5 1.5 0 0 1-1.3.8H6.5a1.5 1.5 0 0 1-1.3-.8L3 15z"/><path d="M12 15V3"/><path d="M12 4l6 8h-6"/>',
    2.4,
  ),
  soundOn: icon(
    '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  ),
  soundOff: icon('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m16 9 6 6"/><path d="m22 9-6 6"/>'),
  fullscreenEnter: icon(
    '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M21 16v3a2 2 0 0 1-2 2h-3"/>',
  ),
  fullscreenExit: icon(
    '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M16 3v3a2 2 0 0 0 2 2h3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/>',
  ),
  tap: icon(
    '<path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    2.2,
  ),
  arrowRight: icon('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 3),
  arrowLeft: icon('<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>', 3),
  arrowUp: icon('<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>', 3),
  arrowDown: icon('<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>', 3),
  map: icon(
    '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="5" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M7.3 10.9 16.7 6.1"/><path d="M7.3 13.1 16.700 17.9"/>',
  ),
  close: icon('<path d="M6 6l12 12"/><path d="M18 6 6 18"/>', 3),
  star: `<svg class="icon star" viewBox="0 0 24 24" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true" focusable="false"><polygon points="${STAR_POINTS}"/></svg>`,
};

export type Arrow = 'left' | 'right' | 'up' | 'down';

export function arrowIcon(direction: Arrow): string {
  switch (direction) {
    case 'left':
      return icons.arrowLeft;
    case 'right':
      return icons.arrowRight;
    case 'up':
      return icons.arrowUp;
    default:
      return icons.arrowDown;
  }
}
