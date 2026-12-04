/**
 * The coins, from the mock. Value, colour, size and a row of dots all name a
 * coin, so it reads before a child can read numbers and without colour
 * vision. A bigger value is a bigger coin. No real country's designs.
 */

export const INK = '#2B2850';

/** Rounds to one decimal place, to keep the markup short. */
export const q = (v: number): number => Math.round(v * 10) / 10;

export interface CoinColours {
  /** Face. */
  readonly c: string;
  /** Rim. */
  readonly d: string;
  /** Highlight. */
  readonly l: string;
  /** Numeral and dots. */
  readonly t: string;
  /** The bar it lays across the dots on the mat. */
  readonly bar: string;
}

export const COIN: Readonly<Record<number, CoinColours>> = {
  1: { c: '#E99B5F', d: '#B5652C', l: '#FBD2AC', t: '#6E3510', bar: '#F7C9A0' },
  2: { c: '#8FD3C3', d: '#3F8F7C', l: '#D5F3EC', t: '#1F5246', bar: '#BFE8DE' },
  3: { c: '#D6DEEA', d: '#8491AC', l: '#FFFFFF', t: '#3A4562', bar: '#E9EEF5' },
  4: { c: '#F8CB4A', d: '#C79215', l: '#FFEBA6', t: '#6B4B00', bar: '#FCE29A' },
  5: { c: '#F2A3B8', d: '#B85A76', l: '#FFE0E8', t: '#6A2238', bar: '#F9CCD8' },
};

/** Purse coin sizes: a bigger value is a bigger coin. */
export const PURSE_R: Readonly<Record<number, number>> = { 1: 44, 2: 47, 3: 50, 4: 54, 5: 56 };

export const coinColours = (v: number): CoinColours => COIN[v] ?? COIN[1];

/** A coin, face on. Origin = centre. Small coins drop the dots and keep a bigger numeral. */
export function coin(v: number, r: number): string {
  const k = coinColours(v);
  let s = `<circle r="${q(r)}" fill="${k.d}"/>`;
  s += `<circle cy="${q(-r * 0.07)}" r="${q(r * 0.93)}" fill="${k.c}"/>`;
  s += `<circle cy="${q(-r * 0.07)}" r="${q(r * 0.72)}" fill="none" stroke="${k.d}" stroke-width="${q(Math.max(1, r * 0.06))}" opacity=".4"/>`;
  s += `<path d="M${q(-r * 0.6)},${q(-r * 0.42)}A${q(r * 0.72)} ${q(r * 0.72)} 0 0 1 ${q(-r * 0.12)},${q(-r * 0.79)}" fill="none" stroke="${k.l}" stroke-width="${q(r * 0.11)}" stroke-linecap="round" opacity=".9"/>`;
  if (r >= 16) {
    s += `<text y="${q(r * 0.2)}" text-anchor="middle" font-size="${q(r * 0.78)}" fill="${k.t}">${v}</text>`;
    const gap = r * 0.19;
    const x0 = (-(v - 1) * gap) / 2;
    for (let i = 0; i < v; i += 1) {
      s += `<circle cx="${q(x0 + i * gap)}" cy="${q(r * 0.47)}" r="${q(r * 0.065)}" fill="${k.t}" opacity=".75"/>`;
    }
  } else {
    s += `<text y="${q(r * 0.33)}" text-anchor="middle" font-size="${q(r * 1.02)}" fill="${k.t}">${v}</text>`;
  }
  return s;
}

/** The gold coin with a star: the counter's icon and the Pay button's. */
export const starCoin =
  '<circle r="12" fill="#C79215"/><circle cy="-.8" r="11.2" fill="#F8CB4A"/><circle cy="-.8" r="8.2" fill="none" stroke="#C79215" stroke-width="1.3" opacity=".5"/><path fill="#C79215" d="M0-6.4l1.9 3.9 4.3.6-3.1 3 .7 4.3L0 3.4-3.8 5.4l.7-4.3-3.1-3 4.3-.6z"/>';

/**
 * A small mat for the cards: n dots, the coins on it, and what spills over
 * the end (dashed coral). With no coins it is the empty mat of the first hint.
 */
export function miniMat(n: number, coins: readonly number[]): string {
  const cw = 24;
  const pad = 8;
  const total = coins.reduce((a, b) => a + b, 0);
  const cells = Math.max(n, total);
  const W = pad * 2 + cells * cw + 6;
  const H = 46;
  let s = `<rect x="2" y="4" width="${pad * 2 + n * cw - 4}" height="${H - 8}" rx="12" fill="#3DB37A"/>`;
  for (let i = 0; i < cells; i += 1) {
    const cx = pad + i * cw + cw / 2;
    s += `<circle cx="${cx}" cy="${H / 2}" r="7" fill="none" stroke="${i < n ? '#E9F7EE' : '#EC5A43'}" stroke-width="2" stroke-dasharray="3 2.5"/>`;
  }
  let x = pad;
  for (const v of coins) {
    const k = coinColours(v);
    const over = x + v * cw > pad + n * cw;
    s += `<rect x="${x + 2}" y="${H / 2 - 10}" width="${v * cw - 4}" height="20" rx="10" fill="${k.bar}" stroke="${over ? '#EC5A43' : k.d}" stroke-width="2"${over ? ' stroke-dasharray="4 3"' : ''}/>`;
    s += `<g transform="translate(${x + (v * cw) / 2},${H / 2})">${coin(v, 10)}</g>`;
    x += v * cw;
  }
  return `<svg class="mst" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${s}</svg>`;
}
