/**
 * Shared drawings the cards, buttons and the counter sign point into with
 * <use>: the little coins, the star coin, the elephant's heads and the logo.
 * Drawn once, from the same art functions as the scene.
 */
import { coin, starCoin } from './coins';
import { elephantHead, HEAD_VIEWBOX, type Mood } from './elephant';

const MOODS: Mood[] = ['idle', 'think', 'worried', 'happy'];

export function symbols(): string {
  let d = '';
  for (const mood of MOODS) d += `<symbol id="cc-head-${mood}" viewBox="${HEAD_VIEWBOX}">${elephantHead(mood)}</symbol>`;
  for (const v of [1, 2, 3, 4, 5]) d += `<symbol id="cc-c${v}" viewBox="-13 -13 26 26">${coin(v, 12)}</symbol>`;
  d += `<symbol id="cc-coin" viewBox="-13 -13 26 26">${starCoin}</symbol>`;
  d +=
    '<symbol id="cc-logo" viewBox="0 0 48 48"><path d="M8 22C9 13 39 13 40 22Z" fill="#C94F6C"/>' +
    `<g transform="translate(24,15)">${coin(4, 9)}</g>` +
    '<path d="M6 21C4 36 12 43 18 43h12c6 0 14-7 12-22Z" fill="#F27D98"/><path d="M6 21Q24 27 42 21" fill="none" stroke="#F4BF3A" stroke-width="3.4" stroke-linecap="round"/>' +
    '<circle cx="21" cy="11.5" r="2.6" fill="#F8CB4A" stroke="#C79215" stroke-width="1"/><circle cx="17" cy="33" r="2" fill="#FFC2D0"/><circle cx="29" cy="36" r="2" fill="#FFC2D0"/></symbol>';
  return d;
}

/** An <svg> that shows one of the symbols. */
export function useSymbol(id: string, viewBox: string, className = ''): string {
  // The <use> covers the whole viewBox, so a symbol drawn around its centre lands in the middle.
  const [x, y, w, h] = viewBox.split(' ');
  return `<svg${className ? ` class="${className}"` : ''} viewBox="${viewBox}" aria-hidden="true" focusable="false"><use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h}"/></svg>`;
}

export const coinPic = (v: number, className = '') => useSymbol(`cc-c${v}`, '-13 -13 26 26', className);
export const headPic = (mood: Mood, className = 'who') => useSymbol(`cc-head-${mood}`, HEAD_VIEWBOX, className);
