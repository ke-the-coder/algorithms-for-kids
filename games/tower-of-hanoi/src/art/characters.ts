/**
 * The turtles and Frog, hand-drawn as SVG strings (started from the approved
 * mock). Each drawing's origin is its feet, bottom centre, facing right.
 *
 * The parts are grouped so they can move on their own: a turtle's head (with
 * its eyes and mouth) nods, its eyes blink; Frog's eyes blink and its face
 * swaps to a grin when it cheers.
 */

export const INK = '#2B2850';
const SKIN = '#9ED37A';
const SKIN_DARK = '#5FA548';
const MOUTH = '#8C2F2F';
const BLUSH = '#F58A8A';

export interface Shell {
  /** The shell. */
  readonly c: string;
  /** Its rim and outlines. */
  readonly d: string;
  /** The plates. */
  readonly l: string;
}

/**
 * Shell colours, smallest turtle first. Size is the main way to tell turtles
 * apart; colour helps on the map and names them from 4 turtles up. The sixth
 * only appears in the "how many for 6?" picture.
 */
export const SHELLS: readonly Shell[] = [
  { c: '#FFD24A', d: '#D9A514', l: '#FFEDA8' },
  { c: '#F59BBE', d: '#D06892', l: '#FFD3E3' },
  { c: '#4C86E0', d: '#2F62B8', l: '#A9C8F5' },
  { c: '#9A7BDB', d: '#6F52B5', l: '#D6C7F5' },
  { c: '#3FBFAD', d: '#23907F', l: '#B5EBE2' },
  { c: '#C9925A', d: '#9A6634', l: '#EBCBA4' },
];

/** Where the next turtle up stands, and the top of a shell, as fractions of a turtle's width. */
export const H_STEP = 0.47;
export const H_TOP = 0.505;

/** Turtle widths for each tower size, smallest first: a full stack and a lifted turtle must fit below the message slot. */
export const WIDTHS: Readonly<Record<number, readonly number[]>> = {
  1: [190],
  2: [130, 190],
  3: [110, 150, 190],
  4: [90, 122, 156, 190],
  5: [80, 107, 134, 162, 190],
};

/** Widths for the little stack pictures (the ladder, the badge): up to six turtles. */
export const PICTURE_WIDTHS: readonly number[] = [70, 94, 118, 142, 166, 190];

export type Face = '' | 'happy' | 'oof' | 'worried';

const q = (value: number): number => Math.round(value * 10) / 10;

/** A turtle, side on, facing right. Origin: its feet, bottom centre. */
export function turtle(width: number, shell: Shell, face: Face = ''): string {
  const f = (k: number) => q(k * width);
  const r = q(0.085 * width + 8);
  const hx = f(0.55);
  const hy = f(-0.27);
  const ex1 = q(hx - 0.22 * r);
  const ex2 = q(hx + 0.32 * r);
  const ey = q(hy - 0.12 * r);
  const er = q(0.15 * r);
  const sw = q(Math.max(1.4, r * 0.12));
  const st = q(width * 0.012 + 0.8);
  let eyes: string;
  let mouth: string;
  let extra = '';
  if (face === 'happy') {
    eyes = [ex1, ex2]
      .map(
        (x) =>
          `<path d="M${q(x - er)},${q(ey + er * 0.4)} Q${x},${q(ey - er * 1.3)} ${q(x + er)},${q(ey + er * 0.4)}" stroke="${INK}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`,
      )
      .join('');
    mouth = `<path d="M${q(hx - 0.22 * r)},${q(hy + 0.26 * r)} Q${q(hx + 0.1 * r)},${q(hy + 0.8 * r)} ${q(hx + 0.44 * r)},${q(hy + 0.2 * r)}Z" fill="${MOUTH}"/>`;
  } else if (face === 'oof') {
    eyes =
      `<path d="M${q(ex1 - er)},${q(ey - er)} L${q(ex1 + er)},${ey} L${q(ex1 - er)},${q(ey + er)}" stroke="${INK}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M${q(ex2 + er)},${q(ey - er)} L${q(ex2 - er)},${ey} L${q(ex2 + er)},${q(ey + er)}" stroke="${INK}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    mouth = `<path d="M${q(hx - 0.25 * r)},${q(hy + 0.45 * r)} q${q(0.11 * r)},${q(-0.14 * r)} ${q(0.22 * r)},0 t${q(0.22 * r)},0 t${q(0.22 * r)},0" stroke="${MOUTH}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
    extra =
      `<g fill="#8FD8F5" stroke="#5DC1E0" stroke-width="1.5"><path class="drop" d="M${q(hx - 0.9 * r)},${q(hy - 1.6 * r)}q-6 9 0 12 6-3 0-12Z"/>` +
      `<path class="drop" style="animation-delay:-.6s" d="M${q(hx + 0.9 * r)},${q(hy - 1.7 * r)}q-6 9 0 12 6-3 0-12Z"/></g>`;
  } else if (face === 'worried') {
    eyes =
      [ex1, ex2]
        .map(
          (x) =>
            `<ellipse cx="${x}" cy="${ey}" rx="${q(er * 1.35)}" ry="${q(er * 1.55)}" fill="#fff"/><circle cx="${q(x + er * 0.3)}" cy="${q(ey + er * 0.5)}" r="${q(er * 0.75)}" fill="${INK}"/>`,
        )
        .join('') +
      `<path d="M${q(ex1 - er * 1.4)},${q(ey - er * 2.2)} L${q(ex1 + er)},${q(ey - er * 1.6)} M${q(ex2 - er)},${q(ey - er * 1.6)} L${q(ex2 + er * 1.4)},${q(ey - er * 2.2)}" stroke="${INK}" stroke-width="${q(sw * 0.8)}" stroke-linecap="round"/>`;
    mouth = `<ellipse cx="${q(hx + 0.1 * r)}" cy="${q(hy + 0.5 * r)}" rx="${q(0.12 * r)}" ry="${q(0.16 * r)}" fill="${MOUTH}"/>`;
  } else {
    eyes =
      `<g class="blink" style="transform-origin:${hx}px ${ey}px">` +
      [ex1, ex2].map((x) => `<ellipse cx="${x}" cy="${ey}" rx="${er}" ry="${q(er * 1.25)}" fill="${INK}"/>`).join('') +
      [ex1, ex2].map((x) => `<circle cx="${q(x + er * 0.35)}" cy="${q(ey - er * 0.45)}" r="${q(er * 0.4)}" fill="#fff"/>`).join('') +
      '</g>';
    mouth = `<path d="M${q(hx - 0.18 * r)},${q(hy + 0.3 * r)} Q${q(hx + 0.1 * r)},${q(hy + 0.6 * r)} ${q(hx + 0.4 * r)},${q(hy + 0.26 * r)}" stroke="${MOUTH}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
  }
  const leg = (x: number, fill: string) =>
    `<ellipse cx="${f(x)}" cy="${f(-0.05)}" rx="${f(0.09)}" ry="${f(0.065)}" fill="${fill}" stroke="${SKIN_DARK}" stroke-width="${st}"/>`;
  const plate = (points: readonly (readonly [number, number])[]) =>
    `<path d="M${points.map(([x, y]) => `${f(x)},${f(y)}`).join(' L')}Z" fill="${shell.l}" stroke="${shell.d}" stroke-width="${q(width * 0.016)}" stroke-linejoin="round"/>`;
  // The neck joins the shell, so the head nods about there.
  const neckX = f(0.36);
  const neckY = f(-0.16);
  return (
    `<g class="t-back">${leg(-0.3, SKIN_DARK)}${leg(0.15, SKIN_DARK)}` +
    `<path d="M${f(-0.44)},${f(-0.2)} L${f(-0.6)},${f(-0.12)} L${f(-0.42)},${f(-0.11)}Z" fill="${SKIN}" stroke="${SKIN_DARK}" stroke-width="${st}" stroke-linejoin="round"/></g>` +
    `<g class="t-head" style="transform-origin:${neckX}px ${neckY}px">` +
    `<path d="M${f(0.32)},${f(-0.15)} Q${f(0.46)},${f(-0.16)} ${q(hx - 0.5 * r)},${q(hy + 0.45 * r)}" stroke="${SKIN}" stroke-width="${f(0.12)}" stroke-linecap="round" fill="none"/>` +
    `<circle cx="${hx}" cy="${hy}" r="${r}" fill="${SKIN}" stroke="${SKIN_DARK}" stroke-width="${st}"/>` +
    `<circle cx="${q(hx + 0.6 * r)}" cy="${q(hy + 0.3 * r)}" r="${q(0.16 * r)}" fill="${BLUSH}" opacity=".6"/>` +
    `<g class="t-face">${eyes}${mouth}${extra}</g></g>` +
    `<g class="t-front">${leg(-0.22, SKIN)}${leg(0.27, SKIN)}</g>` +
    `<g class="t-shell"><ellipse cx="0" cy="${f(-0.15)}" rx="${f(0.5)}" ry="${f(0.065)}" fill="${shell.d}"/>` +
    `<path d="M${f(-0.48)},${f(-0.16)} C${f(-0.46)},${f(-0.64)} ${f(0.46)},${f(-0.64)} ${f(0.48)},${f(-0.16)}Z" fill="${shell.c}" stroke="${shell.d}" stroke-width="${q(width * 0.018)}" stroke-linejoin="round"/>` +
    plate([
      [-0.13, -0.3],
      [-0.07, -0.43],
      [0.07, -0.43],
      [0.13, -0.3],
      [0.07, -0.2],
      [-0.07, -0.2],
    ]) +
    plate([
      [-0.42, -0.2],
      [-0.36, -0.34],
      [-0.21, -0.4],
      [-0.17, -0.3],
      [-0.22, -0.2],
    ]) +
    plate([
      [0.42, -0.2],
      [0.36, -0.34],
      [0.21, -0.4],
      [0.17, -0.3],
      [0.22, -0.2],
    ]) +
    `<path d="M${f(-0.33)},${f(-0.38)} Q${f(-0.22)},${f(-0.48)} ${f(-0.06)},${f(-0.49)}" stroke="#fff" stroke-width="${q(width * 0.025)}" fill="none" stroke-linecap="round" opacity=".55"/></g>`
  );
}

/** The dashed outline of a turtle: the goal picture on the sunny rock. */
export function ghostTurtle(width: number): string {
  const f = (k: number) => q(k * width);
  const r = q(0.085 * width + 8);
  return (
    `<path d="M${f(-0.48)},${f(-0.16)} C${f(-0.46)},${f(-0.64)} ${f(0.46)},${f(-0.64)} ${f(0.48)},${f(-0.16)}Z" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-width="4" stroke-dasharray="10 8" stroke-linejoin="round"/>` +
    `<circle cx="${f(0.55)}" cy="${f(-0.27)}" r="${r}" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-width="4" stroke-dasharray="8 7"/>`
  );
}

/** Frog: round, green and cheerful. Origin: its feet, bottom centre. */
export function frog(happy = false): string {
  const F = '#6CC04A';
  const D = '#3F8F2C';
  const L = '#D7F2B8';
  const eyes = happy
    ? `<path d="M-30-76Q-22-88-14-76M14-76Q22-88 30-76" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
    : `<g class="blink" style="transform-origin:0px -77px"><circle cx="-22" cy="-77" r="11" fill="#fff"/><circle cx="22" cy="-77" r="11" fill="#fff"/><circle cx="-19" cy="-76" r="6" fill="${INK}"/><circle cx="25" cy="-76" r="6" fill="${INK}"/><circle cx="-17" cy="-79" r="2" fill="#fff"/><circle cx="27" cy="-79" r="2" fill="#fff"/></g>`;
  const mouth = happy
    ? `<path d="M-24-52Q0-24 24-52Z" fill="${MOUTH}"/><path d="M-11-43Q0-37 11-43" stroke="#F58A8A" stroke-width="5" fill="none" stroke-linecap="round"/>`
    : `<path d="M-24-52Q0-36 24-52" stroke="${D}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return (
    `<g class="f-legs"><ellipse cx="-38" cy="-16" rx="24" ry="15" fill="${D}"/><ellipse cx="38" cy="-16" rx="24" ry="15" fill="${D}"/>` +
    `<ellipse cx="-50" cy="-4" rx="16" ry="6" fill="${D}"/><ellipse cx="50" cy="-4" rx="16" ry="6" fill="${D}"/></g>` +
    `<ellipse cx="0" cy="-40" rx="46" ry="38" fill="${F}"/><ellipse cx="0" cy="-28" rx="28" ry="24" fill="${L}"/>` +
    `<ellipse cx="-17" cy="-5" rx="13" ry="6" fill="${F}" stroke="${D}" stroke-width="2"/><ellipse cx="17" cy="-5" rx="13" ry="6" fill="${F}" stroke="${D}" stroke-width="2"/>` +
    `<circle cx="-22" cy="-76" r="18" fill="${F}"/><circle cx="22" cy="-76" r="18" fill="${F}"/>` +
    `<g class="f-eyes">${eyes}</g>` +
    `<circle cx="-32" cy="-52" r="6" fill="${BLUSH}" opacity=".6"/><circle cx="32" cy="-52" r="6" fill="${BLUSH}" opacity=".6"/>` +
    `<g class="f-mouth">${mouth}</g>`
  );
}

/** How tall a picture stack of `count` turtles is, from the rock's top to the top shell. */
export function stackHeight(count: number): number {
  let height = H_TOP * PICTURE_WIDTHS[0];
  for (let size = 1; size < count; size += 1) height += H_STEP * PICTURE_WIDTHS[size];
  return height;
}

/** A viewBox for `stackArt`, tall enough for a tower of `tallest` (so pictures side by side share a scale). */
export function stackViewBox(tallest: number): string {
  const top = Math.ceil(stackHeight(tallest)) + 8;
  return `-132 ${-top} 274 ${top + 42}`;
}

/** Real turtles stacked on a small sunny rock, for the ladder and badges. Origin: the rock's top centre. */
export function stackArt(count: number): string {
  let markup =
    '<path d="M-110 34C-118 10-96-4-60-6H60C96-4 118 10 110 34Z" fill="#E9CF96" stroke="#C4A363" stroke-width="5"/>';
  let y = 0;
  for (let size = count - 1; size >= 0; size -= 1) {
    // A taller tower also has bigger turtles at the bottom, as in the game.
    const width = PICTURE_WIDTHS[size];
    markup += `<g transform="translate(0,${q(y)})">${turtle(width, SHELLS[size])}</g>`;
    y -= H_STEP * width;
  }
  return markup;
}

/**
 * The map's simple picture of one rock: a slab with a shell-coloured bar for
 * each turtle on it, wider for bigger turtles. `sizes` is bottom first.
 */
export function barStack(sizes: readonly number[], turtles: number, cx: number, baseY: number, scale: number, sunny: boolean): string {
  const widthOf = (size: number) => q((12 + size * (turtles > 1 ? 18 / (turtles - 1) : 0)) * scale);
  let markup = `<rect x="${q(cx - 14 * scale)}" y="${baseY}" width="${q(28 * scale)}" height="${q(5 * scale)}" rx="${q(2.5 * scale)}" fill="${sunny ? '#E2B865' : '#9AA0B8'}"/>`;
  sizes.forEach((size, k) => {
    const w = widthOf(size);
    const h = q(6.5 * scale);
    const y = q(baseY - h * (k + 1) + 0.5);
    markup += `<rect x="${q(cx - w / 2)}" y="${y}" width="${w}" height="${h}" rx="${q(h / 2)}" fill="${SHELLS[size].c}" stroke="${SHELLS[size].d}" stroke-width="${q(0.9 * scale)}"/>`;
  });
  return markup;
}
