/**
 * The characters, from the mock: the carriages with their passengers, the
 * dotted picture's outlines, the engine (no face, on purpose) and the
 * hedgehog who runs the yard. Each function returns SVG markup.
 *
 * Parts that move are their own groups: a carriage's passenger (`.face`) and
 * wheels (`.wheel` > `.spin`), the hedgehog's eyes (`.blink`), flag (`.wave`)
 * and thinking dots (`.dot`).
 */
import { CARS, type Car } from '../logic/rules';

export const INK = '#2B2850';
const MOUTH = '#8C2F2F';
const BLUSH = '#F58A8A';

export interface CarColours {
  /** Body. */
  readonly c: string;
  /** Roof and outline. */
  readonly d: string;
  /** Stripe. */
  readonly l: string;
}

/** Colour is the quick signal; the passenger (fox, chick, bunny, bear) tells them apart without it. */
export const COLOURS: Readonly<Record<Car, CarColours>> = {
  R: { c: '#EC5A43', d: '#B83E2B', l: '#FFC2B5' },
  Y: { c: '#FFC93C', d: '#CF970E', l: '#FFF0B8' },
  B: { c: '#4C86E0', d: '#2F62B8', l: '#BCD4F7' },
  G: { c: '#3DB37A', d: '#25855A', l: '#C3EDD5' },
};

export type Mood = '' | 'happy' | 'oof' | 'worried';
export type HogMood = '' | 'happy' | 'worried' | 'think';

export const q = (value: number): number => Math.round(value * 10) / 10;

/** Eyes and mouth for a round face of radius r centred on 0,0. */
export function eyesMouth(r: number, mood: Mood, noMouth: boolean): string {
  const ex = q(0.36 * r);
  const ey = q(-0.1 * r);
  const er = q(0.12 * r);
  const sw = q(Math.max(1, r * 0.11));
  let s = '';
  if (mood === 'happy') {
    s += [-ex, ex]
      .map(
        (x) =>
          `<path d="M${q(x - er * 1.3)},${q(ey + er * 0.5)} Q${x},${q(ey - er * 1.6)} ${q(x + er * 1.3)},${q(ey + er * 0.5)}" stroke="${INK}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`,
      )
      .join('');
    if (!noMouth) s += `<path d="M${q(-0.26 * r)},${q(0.42 * r)} Q0,${q(0.82 * r)} ${q(0.26 * r)},${q(0.42 * r)}Z" fill="${MOUTH}"/>`;
  } else if (mood === 'oof') {
    s += `<path d="M${q(-ex - er)},${q(ey - er)} L${q(-ex + er)},${ey} L${q(-ex - er)},${q(ey + er)} M${q(ex + er)},${q(ey - er)} L${q(ex - er)},${ey} L${q(ex + er)},${q(ey + er)}" stroke="${INK}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (!noMouth) {
      s += `<path d="M${q(-0.26 * r)},${q(0.5 * r)} q${q(0.087 * r)},${q(-0.1 * r)} ${q(0.173 * r)},0 t${q(0.173 * r)},0 t${q(0.173 * r)},0" stroke="${MOUTH}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
    }
  } else if (mood === 'worried') {
    s += [-ex, ex]
      .map(
        (x) =>
          `<ellipse cx="${x}" cy="${ey}" rx="${q(er * 1.5)}" ry="${q(er * 1.75)}" fill="#fff" stroke="${INK}" stroke-width="${q(sw * 0.45)}"/><circle cx="${x}" cy="${q(ey + er * 0.45)}" r="${q(er * 0.85)}" fill="${INK}"/>`,
      )
      .join('');
    s += `<path d="M${q(-ex - er * 1.6)},${q(ey - er * 2.7)} L${q(-ex + er * 1.2)},${q(ey - er * 2.1)} M${q(ex - er * 1.2)},${q(ey - er * 2.1)} L${q(ex + er * 1.6)},${q(ey - er * 2.7)}" stroke="${INK}" stroke-width="${q(sw * 0.8)}" stroke-linecap="round"/>`;
    if (!noMouth) s += `<ellipse cx="0" cy="${q(0.5 * r)}" rx="${q(0.11 * r)}" ry="${q(0.14 * r)}" fill="${MOUTH}"/>`;
  } else {
    s += `<g class="blink">${[-ex, ex]
      .map(
        (x) =>
          `<ellipse cx="${x}" cy="${ey}" rx="${er}" ry="${q(er * 1.3)}" fill="${INK}"/><circle cx="${q(x + er * 0.35)}" cy="${q(ey - er * 0.45)}" r="${q(er * 0.42)}" fill="#fff"/>`,
      )
      .join('')}</g>`;
    if (!noMouth) s += `<path d="M${q(-0.2 * r)},${q(0.44 * r)} Q0,${q(0.62 * r)} ${q(0.2 * r)},${q(0.44 * r)}" stroke="${MOUTH}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
  }
  return s;
}

/** The passenger looking out of the window: a head of radius r centred on 0,0. Red has a fox, yellow a chick, blue a bunny, green a bear. */
export function passenger(car: Car, r: number, mood: Mood): string {
  const f = (k: number) => q(k * r);
  const cheeks = `<circle cx="${f(-0.6)}" cy="${f(0.24)}" r="${f(0.16)}" fill="${BLUSH}" opacity=".6"/><circle cx="${f(0.6)}" cy="${f(0.24)}" r="${f(0.16)}" fill="${BLUSH}" opacity=".6"/>`;
  let s = '';
  if (car === 'R') {
    const F = '#F08A3C';
    const Fd = '#C9621E';
    s += `<path d="M${f(-0.95)},${f(-0.25)} L${f(-0.82)},${f(-1.3)} L${f(-0.15)},${f(-0.85)}Z M${f(0.95)},${f(-0.25)} L${f(0.82)},${f(-1.3)} L${f(0.15)},${f(-0.85)}Z" fill="${F}" stroke="${Fd}" stroke-width="${f(0.09)}" stroke-linejoin="round"/>`;
    s += `<path d="M${f(-0.74)},${f(-0.62)} L${f(-0.76)},${f(-1.08)} L${f(-0.44)},${f(-0.84)}Z M${f(0.74)},${f(-0.62)} L${f(0.76)},${f(-1.08)} L${f(0.44)},${f(-0.84)}Z" fill="#5A2E18" opacity=".55"/>`;
    s += `<circle r="${f(1)}" fill="${F}" stroke="${Fd}" stroke-width="${f(0.09)}"/>`;
    s += `<path d="M${f(-0.97)},${f(0.12)} Q${f(-0.45)},${f(0.06)} 0,${f(0.4)} Q${f(0.45)},${f(0.06)} ${f(0.97)},${f(0.12)} Q${f(0.8)},${f(0.9)} 0,${f(0.98)} Q${f(-0.8)},${f(0.9)} ${f(-0.97)},${f(0.12)}Z" fill="#FFF4E8"/>`;
    s += eyesMouth(r, mood, false) + `<ellipse cx="0" cy="${f(0.28)}" rx="${f(0.16)}" ry="${f(0.12)}" fill="${INK}"/>`;
    return s + cheeks;
  }
  if (car === 'Y') {
    const Y = '#FFE15C';
    const Yd = '#DDAE1C';
    s += `<path d="M0,${f(-0.9)} q${f(-0.2)},${f(-0.3)} ${f(-0.1)},${f(-0.48)} M0,${f(-0.9)} q${f(0.22)},${f(-0.26)} ${f(0.3)},${f(-0.34)}" stroke="${Yd}" stroke-width="${f(0.14)}" fill="none" stroke-linecap="round"/>`;
    s += `<circle r="${f(1)}" fill="${Y}" stroke="${Yd}" stroke-width="${f(0.09)}"/>` + cheeks + eyesMouth(r, mood, true);
    s +=
      mood === 'happy' || mood === 'worried'
        ? `<path d="M${f(-0.24)},${f(0.16)} L${f(0.24)},${f(0.16)} L0,${f(0.34)}Z M${f(-0.2)},${f(0.38)} L${f(0.2)},${f(0.38)} L0,${f(0.56)}Z" fill="#FF9A3C" stroke="#E07A1F" stroke-width="${f(0.05)}" stroke-linejoin="round"/>`
        : `<path d="M${f(-0.24)},${f(0.18)} L${f(0.24)},${f(0.18)} L0,${f(0.5)}Z" fill="#FF9A3C" stroke="#E07A1F" stroke-width="${f(0.05)}" stroke-linejoin="round"/>`;
    return s;
  }
  if (car === 'B') {
    const W = '#F6F3FB';
    const Wd = '#BDB5D6';
    for (const k of [-1, 1]) {
      s += `<ellipse cx="${f(0.38 * k)}" cy="${f(-1.25)}" rx="${f(0.26)}" ry="${f(0.62)}" fill="${W}" stroke="${Wd}" stroke-width="${f(0.08)}" transform="rotate(${k * 10} ${f(0.38 * k)} ${f(-0.7)})"/><ellipse cx="${f(0.38 * k)}" cy="${f(-1.2)}" rx="${f(0.11)}" ry="${f(0.42)}" fill="#F7B8C8" transform="rotate(${k * 10} ${f(0.38 * k)} ${f(-0.7)})"/>`;
    }
    s += `<circle r="${f(1)}" fill="${W}" stroke="${Wd}" stroke-width="${f(0.09)}"/>` + cheeks + eyesMouth(r, mood, false);
    s += `<path d="M${f(-0.13)},${f(0.18)} L${f(0.13)},${f(0.18)} L0,${f(0.32)}Z" fill="#F08AA8" stroke="#F08AA8" stroke-width="${f(0.06)}" stroke-linejoin="round"/>`;
    return s + cheeks;
  }
  const Br = '#B07A4F';
  const Brd = '#87582F';
  for (const k of [-1, 1]) {
    s += `<circle cx="${f(0.72 * k)}" cy="${f(-0.72)}" r="${f(0.34)}" fill="${Br}" stroke="${Brd}" stroke-width="${f(0.08)}"/><circle cx="${f(0.72 * k)}" cy="${f(-0.72)}" r="${f(0.17)}" fill="#E5B98F"/>`;
  }
  s += `<circle r="${f(1)}" fill="${Br}" stroke="${Brd}" stroke-width="${f(0.09)}"/><ellipse cx="0" cy="${f(0.36)}" rx="${f(0.46)}" ry="${f(0.34)}" fill="#EBCB9E"/>`;
  s += eyesMouth(r, mood, false) + `<ellipse cx="0" cy="${f(0.22)}" rx="${f(0.15)}" ry="${f(0.11)}" fill="${INK}"/>`;
  return s + cheeks;
}

/** A wheel: the tyre and two spokes turn (`.spin`), so a rolling carriage's wheels can be seen going round. */
function wheel(x: number, y: number, r: number, hub: number): string {
  const spoke = q(r * 0.72);
  return (
    `<g class="wheel" transform="translate(${x},${y})"><g class="spin">` +
    `<circle r="${r}" fill="#3B3758"/>` +
    `<path d="M${-spoke},0H${spoke}M0,${-spoke}V${spoke}" stroke="#6E6990" stroke-width="${q(r * 0.2)}" stroke-linecap="round"/>` +
    `</g><circle r="${hub}" fill="#C9C5E6"/></g>`
  );
}

/** A carriage, side view. Origin at rail level, centre. Body ±.46u, couplers reach ±.54u. */
export function carriage(car: Car, u: number, mood: Mood = ''): string {
  const C = COLOURS[car];
  const f = (k: number) => q(k * u);
  let s = '';
  s += `<rect x="${f(-0.54)}" y="${f(-0.19)}" width="${f(1.08)}" height="${f(0.04)}" rx="${f(0.02)}" fill="#4A4566"/>`;
  s += `<rect x="${f(-0.44)}" y="${f(-0.23)}" width="${f(0.88)}" height="${f(0.08)}" rx="${f(0.025)}" fill="#4A4566"/>`;
  for (const x of [-0.27, 0.27]) s += wheel(f(x), f(-0.09), f(0.09), f(0.038));
  s += `<rect x="${f(-0.46)}" y="${f(-0.6)}" width="${f(0.92)}" height="${f(0.4)}" rx="${f(0.07)}" fill="${C.c}" stroke="${C.d}" stroke-width="${f(0.02)}"/>`;
  s += `<rect x="${f(-0.45)}" y="${f(-0.29)}" width="${f(0.9)}" height="${f(0.045)}" fill="${C.l}"/>`;
  s += `<rect x="${f(-0.5)}" y="${f(-0.69)}" width="${f(1)}" height="${f(0.11)}" rx="${f(0.055)}" fill="${C.d}"/>`;
  s += `<path d="M${f(-0.42)},${f(-0.655)} H${f(0.05)}" stroke="#fff" stroke-opacity=".4" stroke-width="${f(0.03)}" stroke-linecap="round"/>`;
  for (const x of [-0.335, 0.335]) {
    s += `<rect x="${f(x - 0.075)}" y="${f(-0.53)}" width="${f(0.15)}" height="${f(0.17)}" rx="${f(0.04)}" fill="#FFF8E6" fill-opacity=".9" stroke="${C.d}" stroke-width="${f(0.014)}"/>`;
  }
  s += `<rect x="${f(-0.2)}" y="${f(-0.56)}" width="${f(0.4)}" height="${f(0.27)}" rx="${f(0.07)}" fill="#FFF8E6" stroke="${C.d}" stroke-width="${f(0.016)}"/>`;
  s += `<g class="face" transform="translate(0,${f(-0.42)})">${passenger(car, f(0.12), mood)}</g>`;
  s += `<rect x="${f(-0.22)}" y="${f(-0.32)}" width="${f(0.44)}" height="${f(0.04)}" rx="${f(0.02)}" fill="${C.d}"/>`;
  return s;
}

/** One slot of the dotted picture on the train's track: a dashed outline, filled faintly, with its passenger faint in the window. */
export function ghostCar(car: Car, u: number, line = '#fff'): string {
  const C = COLOURS[car];
  const f = (k: number) => q(k * u);
  return (
    `<rect x="${f(-0.47)}" y="${f(-0.69)}" width="${f(0.94)}" height="${f(0.5)}" rx="${f(0.08)}" fill="${C.c}" fill-opacity=".32"/>` +
    `<g opacity=".5" transform="translate(0,${f(-0.42)})">${passenger(car, f(0.12), '')}</g>` +
    `<rect class="gline" x="${f(-0.47)}" y="${f(-0.69)}" width="${f(0.94)}" height="${f(0.5)}" rx="${f(0.08)}" fill="none" stroke="${line}" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round"/>` +
    [-0.27, 0.27].map((x) => `<circle cx="${f(x)}" cy="${f(-0.09)}" r="${f(0.07)}" fill="${line}" fill-opacity=".35"/>`).join('')
  );
}

/** The engine, side view, facing right. It has no face: the passengers and the hedgehog do the feeling. Origin at rail level, centre. */
export function engine(u: number): string {
  const f = (k: number) => q(k * u);
  const B = '#3F4FA0';
  const BD = '#28336E';
  const BL = '#8C9BE0';
  const BR = '#E3B341';
  const BRd = '#B8892A';
  let s = '';
  s += `<rect x="${f(-0.56)}" y="${f(-0.2)}" width="${f(0.08)}" height="${f(0.04)}" rx="${f(0.02)}" fill="#4A4566"/>`;
  s += `<rect x="${f(-0.5)}" y="${f(-0.25)}" width="${f(0.98)}" height="${f(0.08)}" rx="${f(0.03)}" fill="#4A4566"/>`;
  s += `<rect x="${f(0.44)}" y="${f(-0.29)}" width="${f(0.1)}" height="${f(0.11)}" rx="${f(0.03)}" fill="#D9483B"/>`;
  s += `<rect x="${f(-0.16)}" y="${f(-0.6)}" width="${f(0.62)}" height="${f(0.36)}" rx="${f(0.13)}" fill="${B}" stroke="${BD}" stroke-width="${f(0.016)}"/>`;
  for (const x of [0.05, 0.25]) s += `<rect x="${f(x)}" y="${f(-0.6)}" width="${f(0.035)}" height="${f(0.36)}" fill="${BR}"/>`;
  s += `<path d="M${f(-0.06)},${f(-0.55)} H${f(0.36)}" stroke="${BL}" stroke-width="${f(0.03)}" stroke-linecap="round"/>`;
  s += `<rect x="${f(0.38)}" y="${f(-0.62)}" width="${f(0.1)}" height="${f(0.4)}" rx="${f(0.045)}" fill="${BD}"/>`;
  s += `<path d="M${f(0.25)},${f(-0.59)} L${f(0.27)},${f(-0.82)} H${f(0.37)} L${f(0.39)},${f(-0.59)}Z" fill="${BD}"/><rect x="${f(0.24)}" y="${f(-0.88)}" width="${f(0.16)}" height="${f(0.07)}" rx="${f(0.025)}" fill="${BD}"/>`;
  s += `<path d="M${f(0.02)},${f(-0.595)} a${f(0.08)},${f(0.09)} 0 0 1 ${f(0.16)},0Z" fill="${BR}" stroke="${BRd}" stroke-width="${f(0.012)}"/>`;
  s += `<circle cx="${f(0.49)}" cy="${f(-0.5)}" r="${f(0.045)}" fill="#FFE27A" stroke="${BRd}" stroke-width="${f(0.014)}"/>`;
  s += `<rect x="${f(-0.5)}" y="${f(-0.8)}" width="${f(0.36)}" height="${f(0.57)}" rx="${f(0.045)}" fill="${B}" stroke="${BD}" stroke-width="${f(0.016)}"/>`;
  s += `<rect x="${f(-0.55)}" y="${f(-0.89)}" width="${f(0.47)}" height="${f(0.1)}" rx="${f(0.045)}" fill="${BD}"/>`;
  s += `<rect x="${f(-0.43)}" y="${f(-0.72)}" width="${f(0.22)}" height="${f(0.18)}" rx="${f(0.045)}" fill="#FFF8E6" stroke="${BD}" stroke-width="${f(0.012)}"/>`;
  s += `<rect x="${f(-0.5)}" y="${f(-0.42)}" width="${f(0.36)}" height="${f(0.03)}" fill="${BR}"/>`;
  s += `<ellipse cx="${f(-0.32)}" cy="${f(-0.32)}" rx="${f(0.07)}" ry="${f(0.045)}" fill="${BR}" stroke="${BRd}" stroke-width="${f(0.012)}"/>`;
  for (const x of [-0.3, 0]) {
    s += `<circle cx="${f(x)}" cy="${f(-0.13)}" r="${f(0.13)}" fill="#3B3758"/><circle cx="${f(x)}" cy="${f(-0.13)}" r="${f(0.09)}" fill="#D9483B"/><circle cx="${f(x)}" cy="${f(-0.13)}" r="${f(0.035)}" fill="#3B3758"/>`;
  }
  s += `<circle cx="${f(0.34)}" cy="${f(-0.08)}" r="${f(0.08)}" fill="#3B3758"/><circle cx="${f(0.34)}" cy="${f(-0.08)}" r="${f(0.035)}" fill="#C9C5E6"/>`;
  s += `<path d="M${f(-0.3)},${f(-0.16)} H0" stroke="#C9C5E6" stroke-width="${f(0.03)}" stroke-linecap="round"/>`;
  return s;
}

/** Where the engine's chimney top is, from its origin, for the smoke. */
export function chimney(u: number): { readonly x: number; readonly y: number } {
  return { x: q(0.32 * u), y: q(-0.94 * u) };
}

/**
 * The hedgehog who runs the yard, front view, in a navy cap with a brass
 * badge and a whistle on a red cord. Origin at its feet. With `bust`, just
 * head and shoulders, for cards.
 */
export function hedgehog(mood: HogMood, bust = false): string {
  const SP = '#8C5B3B';
  const SPd = '#6A4129';
  const CR = '#F7DFBC';
  const CRd = '#DDB98C';
  const CAP = '#34407E';
  const CAPd = '#232C5C';
  const BR = '#E3B341';
  const cy = -60;
  const R = 47;
  let spines = '';
  for (let i = 0; i <= 18; i += 1) {
    const a = ((-205 + (i * 230) / 18) * Math.PI) / 180;
    const w = 0.12;
    spines += `M${q(R * 0.86 * Math.cos(a - w))},${q(cy + R * 0.86 * Math.sin(a - w))}L${q((R + 16) * Math.cos(a))},${q(cy + (R + 16) * Math.sin(a))}L${q(R * 0.86 * Math.cos(a + w))},${q(cy + R * 0.86 * Math.sin(a + w))}Z`;
  }
  let s = '';
  if (!bust) s += `<ellipse cx="-17" cy="-5" rx="14" ry="7" fill="${CRd}"/><ellipse cx="17" cy="-5" rx="14" ry="7" fill="${CRd}"/>`;
  if (!bust && mood === 'happy') {
    s += `<g class="wave"><path d="M40,-46 L54,-122" stroke="#6B5A49" stroke-width="4" stroke-linecap="round"/><path d="M53,-120 C64,-126 74,-112 86,-118 L82,-96 C70,-90 62,-104 50,-98Z" fill="#3DB37A" stroke="#25855A" stroke-width="2.5" stroke-linejoin="round"/></g>`;
  }
  s += `<path d="${spines}" fill="${SPd}" stroke="${SPd}" stroke-width="4" stroke-linejoin="round"/>`;
  s += `<circle cy="${cy}" r="${R}" fill="${SP}"/>`;
  s += `<path d="M-30,-92 l6,8 M-12,-101 l4,9 M8,-102 l-2,9 M26,-94 l-5,8 M-40,-74 l8,5 M40,-74 l-8,5" stroke="#B07A52" stroke-width="3" stroke-linecap="round"/>`;
  s += `<ellipse cx="0" cy="-28" rx="29" ry="22" fill="${CR}"/>`;
  s += `<path d="M-33,-62 C-33,-90 33,-90 33,-62 C33,-44 18,-38 0,-38 C-18,-38 -33,-44 -33,-62Z" fill="${CR}"/>`;
  s += `<circle cx="-28" cy="-84" r="8" fill="${CR}"/><circle cx="28" cy="-84" r="8" fill="${CR}"/><circle cx="-28" cy="-84" r="4" fill="#F2A7A7"/><circle cx="28" cy="-84" r="4" fill="#F2A7A7"/>`;
  s += `<path d="M-23,-89 C-25,-110 25,-110 23,-89Z" fill="${CAP}"/><path d="M-27,-90 Q0,-83 31,-91" stroke="${CAPd}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="0" cy="-99" r="4.5" fill="${BR}"/>`;
  s += `<g class="hog-eyes" transform="translate(0,-67)">${eyesMouth(30, mood === 'think' ? '' : mood, true)}</g>`;
  if (mood === 'think') s += `<path d="M-15,-76 l8,-2 M7,-78 l8,2" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
  s += `<circle cx="-21" cy="-55" r="5" fill="${BLUSH}" opacity=".55"/><circle cx="21" cy="-55" r="5" fill="${BLUSH}" opacity=".55"/>`;
  s += `<ellipse cx="0" cy="-58" rx="5.5" ry="4.5" fill="${INK}"/><circle cx="-1.6" cy="-59.5" r="1.4" fill="#fff"/>`;
  if (mood === 'happy') s += `<path d="M-8,-51 Q0,-40 8,-51Z" fill="${MOUTH}"/>`;
  else if (mood === 'worried') s += `<ellipse cx="0" cy="-48" rx="3.5" ry="4.5" fill="${MOUTH}"/>`;
  else if (mood === 'think') s += `<path d="M-4,-49 h8" stroke="${MOUTH}" stroke-width="2.5" stroke-linecap="round"/>`;
  else s += `<path d="M-6,-51 Q0,-46 6,-51" stroke="${MOUTH}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M-15,-41 Q0,-31 15,-41" stroke="#C9302C" stroke-width="2" fill="none"/><rect x="-5" y="-37" width="10" height="6" rx="2" fill="${BR}"/>`;
  if (bust) return s;
  // The arms (paws), by mood.
  if (mood === 'happy') {
    s += `<g class="hog-arms"><ellipse cx="-33" cy="-34" rx="7" ry="12" fill="${CRd}" transform="rotate(20 -33 -34)"/><ellipse cx="40" cy="-52" rx="7" ry="13" fill="${CRd}" transform="rotate(-25 40 -52)"/></g>`;
  } else if (mood === 'think') {
    s += `<g class="hog-arms"><ellipse cx="-33" cy="-34" rx="7" ry="12" fill="${CRd}" transform="rotate(20 -33 -34)"/><ellipse cx="12" cy="-44" rx="8" ry="7" fill="${CRd}"/></g>`;
    s += `<g class="hog-dots"><circle class="dot" cx="44" cy="-110" r="4" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle class="dot" style="animation-delay:.25s" cx="56" cy="-124" r="5.5" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle class="dot" style="animation-delay:.5s" cx="70" cy="-138" r="7" fill="#fff" stroke="${INK}" stroke-width="1.5"/></g>`;
  } else if (mood === 'worried') {
    s += `<g class="hog-arms"><ellipse cx="-31" cy="-50" rx="7" ry="10" fill="${CRd}"/><ellipse cx="31" cy="-50" rx="7" ry="10" fill="${CRd}"/></g>`;
    s += `<path class="sweat" d="M36,-92 q-5 8 0 11 5-3 0-11Z" fill="#8FD8F5" stroke="#5DC1E0" stroke-width="1.5"/>`;
  } else {
    s += `<g class="hog-arms"><ellipse cx="-33" cy="-34" rx="7" ry="12" fill="${CRd}" transform="rotate(20 -33 -34)"/><ellipse cx="33" cy="-34" rx="7" ry="12" fill="${CRd}" transform="rotate(-20 33 -34)"/></g>`;
  }
  return s;
}

/** A carriage's index, 0 to 3, for things kept in arrays (notes, symbols). */
export function carIndex(car: Car): number {
  return CARS.indexOf(car);
}
