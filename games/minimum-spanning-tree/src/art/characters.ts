/**
 * The characters, from the mock: the bunnies (Hoppy is the white one with the
 * orange scarf), Captain Otter on her raft, and the shells that are the money.
 * Each returns SVG markup with its origin on the ground; the parts that move
 * (eyes, ears, arms, the paddle, the otter's head) are grouped so CSS can
 * animate them.
 */

export const INK = '#2B2850';

/** A scallop shell, about 44 × 38, centred. */
export function shellShape(): string {
  return (
    '<path d="M0,15 L-6,10 C-21,7 -22,-11 -13,-17 C-5,-22 5,-22 13,-17 C22,-11 21,7 6,10 Z" fill="#FFC6AA" stroke="#E07F5F" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M0,11 V-18 M-3.5,11 L-11,-15 M3.5,11 L11,-15 M-6,10.5 L-17,-7 M6,10.5 L17,-7" stroke="#EC9272" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M-7,9.5 L-10,16 H10 L7,9.5" fill="#FFC6AA" stroke="#E07F5F" stroke-width="2.2" stroke-linejoin="round"/>'
  );
}

export type Face = '' | 'happy' | 'oops' | 'sad';
export type Pose = 'stand' | 'cheer' | 'sad';

export const HOPPY_SCARF = '#FF8F3F';

/**
 * A bunny, about 120 tall, origin between the feet.
 * face: idle (blinking), happy, oops (round eyes, little "o" mouth), sad (a tear).
 * pose: standing, cheering (arms up), sad (ears drooping).
 */
export function bunny(fur: readonly [string, string], face: Face, pose: Pose, scarf: string | null): string {
  const F = fur[0];
  const D = fur[1];
  const P = '#F7A8B8';
  const E = [-7.5, 7.5];
  const ear = (cx: number, cy: number, rot: number) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="7" ry="20" transform="rotate(${rot} ${cx} ${cy})" fill="${F}" stroke="${D}" stroke-width="2.4"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="3.2" ry="13" transform="rotate(${rot} ${cx} ${cy})" fill="${P}"/>`;
  let fig = '';
  fig += `<g class="ears">${pose === 'sad' ? ear(-17, -80, -62) + ear(17, -80, 62) : ear(-9, -100, -9) + ear(9, -100, 9)}</g>`;
  fig += `<ellipse cx="-10" cy="-3" rx="9.5" ry="4.8" fill="${F}" stroke="${D}" stroke-width="2.2"/><ellipse cx="10" cy="-3" rx="9.5" ry="4.8" fill="${F}" stroke="${D}" stroke-width="2.2"/>`;
  fig += `<ellipse cy="-28" rx="21" ry="24" fill="${F}" stroke="${D}" stroke-width="2.4"/><ellipse cy="-24" rx="13" ry="15" fill="#fff" opacity=".7"/>`;
  fig +=
    pose === 'cheer'
      ? `<g class="arms"><ellipse cx="-23" cy="-52" rx="5.5" ry="10" transform="rotate(-35 -23 -52)" fill="${F}" stroke="${D}" stroke-width="2.2"/><ellipse cx="23" cy="-52" rx="5.5" ry="10" transform="rotate(35 23 -52)" fill="${F}" stroke="${D}" stroke-width="2.2"/></g>`
      : `<g class="arms"><ellipse cx="-19" cy="-30" rx="5.5" ry="9.5" transform="rotate(18 -19 -30)" fill="${F}" stroke="${D}" stroke-width="2.2"/><ellipse cx="19" cy="-30" rx="5.5" ry="9.5" transform="rotate(-18 19 -30)" fill="${F}" stroke="${D}" stroke-width="2.2"/></g>`;
  fig += `<circle cy="-68" r="21" fill="${F}" stroke="${D}" stroke-width="2.4"/>`;
  const nose = '<path d="M-3,-62 3,-62 0,-59Z" fill="#E77F96"/>';
  if (face === 'happy') {
    fig +=
      E.map((x) => `<path d="M${x - 3.6},-68Q${x},-74 ${x + 3.6},-68" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('') +
      nose +
      `<path d="M-5.5,-57Q0,-50 5.5,-57Z" fill="#C2452E" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
  } else if (face === 'oops') {
    fig +=
      E.map((x) => `<circle cx="${x}" cy="-70" r="4.6" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="${x}" cy="-70.5" r="2.3" fill="${INK}"/>`).join('') +
      nose +
      `<ellipse cy="-54.5" rx="3" ry="3.4" fill="#C2452E" stroke="${INK}" stroke-width="1.3"/>`;
  } else if (face === 'sad') {
    fig +=
      E.map(
        (x) =>
          `<ellipse cx="${x}" cy="-68" rx="2.6" ry="3.2" fill="${INK}"/><path d="M${x - 4.5},${x < 0 ? -74 : -77} L${x + 4.5},${x < 0 ? -77 : -74}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
      ).join('') +
      nose +
      `<path d="M-5,-53Q0,-58 5,-53" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
      '<path class="tear" d="M11,-63c-1.6,2.4-2.4,3.8-2.4,5a2.4,2.4 0 0 0 4.8,0c0-1.2-.8-2.6-2.4-5Z" fill="#8FD0EA"/>';
  } else {
    fig +=
      `<g class="blink">${E.map((x) => `<ellipse cx="${x}" cy="-69" rx="2.9" ry="3.7" fill="${INK}"/><circle cx="${x + 1}" cy="-70.5" r="1.1" fill="#fff"/>`).join('')}</g>` +
      nose +
      `<path d="M0,-59v2.6M0,-56.4q-3.2,2.8 -5.6,0M0,-56.4q3.2,2.8 5.6,0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  }
  fig += '<circle cx="-13" cy="-59" r="3.6" fill="#F58A8A" opacity=".5"/><circle cx="13" cy="-59" r="3.6" fill="#F58A8A" opacity=".5"/>';
  if (scarf)
    fig +=
      `<path d="M-17,-49Q0,-41 17,-49L17,-43Q0,-35 -17,-43Z" fill="${scarf}" stroke="#D9651C" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M7,-43 11,-30 17,-32 13,-45Z" fill="${scarf}" stroke="#D9651C" stroke-width="1.6" stroke-linejoin="round"/>`;
  return `<ellipse cy="0" rx="23" ry="5.5" fill="${INK}" opacity=".16"/><g class="breathe">${fig}</g>`;
}

/**
 * Captain Otter on her log raft, with a coil of rope bridge to sell. Origin:
 * the middle of the raft at the waterline. Rowing, she holds her paddle;
 * waving, one arm goes up.
 */
export function raftArt(wave: boolean, blink = true): string {
  const BR = '#9A6A45';
  const BD = '#6E4A2E';
  const CR = '#F2DDBB';
  let s = '<ellipse class="wake" cy="5" rx="68" ry="13" fill="#E6FAFF" opacity=".6"/>';
  for (let j = 0; j < 3; j += 1)
    s += `<rect x="-58" y="${-20 + j * 9}" width="116" height="10" rx="5" fill="${j % 2 ? '#B67D4E' : '#C99060'}" stroke="#7E5434" stroke-width="2"/>`;
  s += '<path d="M-40,-21v29M40,-21v29" stroke="#EBD5A2" stroke-width="3.2"/>';
  s +=
    '<g transform="translate(30,-24)"><ellipse rx="20" ry="8.5" fill="none" stroke="#7E5434" stroke-width="7.5"/><ellipse rx="20" ry="8.5" fill="none" stroke="#D9A06A" stroke-width="5" stroke-dasharray="4 2"/>' +
    '<ellipse cy="-7" rx="16" ry="7" fill="none" stroke="#7E5434" stroke-width="6.5"/><ellipse cy="-7" rx="16" ry="7" fill="none" stroke="#D9A06A" stroke-width="4.2" stroke-dasharray="4 2"/></g>';
  let o = '<g transform="translate(-24,-18)">';
  o += `<path d="M12,-4C30,0 38,-8 42,-17C32,-11 22,-11 12,-13Z" fill="${BR}" stroke="${BD}" stroke-width="2"/>`;
  if (!wave)
    o +=
      '<g class="paddle"><path d="M-14,-26 L-48,16" stroke="#8A5A3A" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="-50" cy="20" rx="6" ry="11" transform="rotate(32 -50 20)" fill="#C08A5B" stroke="#7E5434" stroke-width="2"/></g>';
  o += `<ellipse cy="-24" rx="20" ry="24" fill="${BR}" stroke="${BD}" stroke-width="2.4"/><ellipse cy="-20" rx="13" ry="17" fill="${CR}"/>`;
  o += wave
    ? `<g class="wavearm"><ellipse cx="20" cy="-46" rx="6" ry="12" transform="rotate(32 20 -46)" fill="${BR}" stroke="${BD}" stroke-width="2"/></g>`
    : `<ellipse cx="-15" cy="-25" rx="6.5" ry="5.5" fill="${BR}" stroke="${BD}" stroke-width="2"/>`;
  o += '<g class="head">';
  o += `<circle cx="-14" cy="-71" r="5" fill="${BR}" stroke="${BD}" stroke-width="2"/><circle cx="14" cy="-71" r="5" fill="${BR}" stroke="${BD}" stroke-width="2"/>`;
  o += `<circle cy="-58" r="18" fill="${BR}" stroke="${BD}" stroke-width="2.4"/><ellipse cy="-51" rx="11" ry="8" fill="${CR}"/>`;
  o += `<g${blink ? ' class="blink"' : ''}><circle cx="-7" cy="-62" r="2.8" fill="${INK}"/><circle cx="7" cy="-62" r="2.8" fill="${INK}"/></g>`;
  o += `<ellipse cy="-55" rx="4.2" ry="3" fill="${INK}"/><path d="M-4,-49q4,3 8,0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  o += `<path d="M-10,-52h-12M-10,-50l-11,3M10,-52h12M10,-50l11,3" stroke="${BD}" stroke-width="1.2" stroke-linecap="round"/>`;
  o +=
    '<g transform="rotate(-8 0 -74)"><path d="M-16,-70C-16,-85 16,-85 16,-70Z" fill="#2E4A7A" stroke="#1F3358" stroke-width="2"/><rect x="-20" y="-72.5" width="40" height="5.5" rx="2.7" fill="#1F3358"/><circle cy="-78" r="3.4" fill="#FFD24A"/></g>';
  o += '</g></g>';
  return s + o;
}

/** Captain Otter's head and shoulders, for the raft panel and her cards. */
export const OTTER_VIEWBOX = '-50 -106 66 64';
