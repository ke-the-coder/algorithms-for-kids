/**
 * Things for sale, and the goods on the back shelf. The ice cream and the
 * balloon are the mock's; the others are quick new drawings in the same
 * style. Origin = where each one stands on the counter.
 */
import type { Item } from '../logic/levels';
import { INK } from './coins';

export interface Goods {
  readonly art: string;
  /** Where the price tag's string is tied on. */
  readonly tie: readonly [number, number];
  /** How tall it stands, for placing the "hop to the child" and the pointer. */
  readonly height: number;
}

const shadow = (rx: number) => `<ellipse cx="0" cy="2" rx="${rx}" ry="6" fill="${INK}" opacity=".14"/>`;

const ICE =
  shadow(30) +
  '<path d="M-24-8h48l-5 10h-38Z" fill="#B97A45"/><rect x="-28" y="-18" width="56" height="12" rx="5" fill="#C98B4E"/>' +
  '<path d="M-27-92 0-6 27-92Z" fill="#EDB36C" stroke="#EDB36C" stroke-width="6" stroke-linejoin="round"/>' +
  '<path d="M-17-86-2-40M-5-90 9-48M7-92 15-66M-23-78 15-80M-15-56 9-58" stroke="#C9884A" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
  '<circle cx="0" cy="-104" r="32" fill="#F7A8C4"/><path d="M-30-96q6 14 12 2 6 16 14 2 8 14 14 0 7 12 14-2" fill="#F7A8C4"/>' +
  '<circle cx="3" cy="-140" r="27" fill="#A8E6CF"/><path d="M-22-130q6 12 12 0 6 12 12 0 7 12 13 0 6 10 9-4" fill="#A8E6CF"/>' +
  '<ellipse cx="-8" cy="-150" rx="9" ry="5" fill="#fff" opacity=".6"/><ellipse cx="-12" cy="-112" rx="9" ry="5" fill="#fff" opacity=".55"/>' +
  '<g stroke-width="4" stroke-linecap="round"><path d="M10-118l6-3" stroke="#FFD24A"/><path d="M-14-100l4 5" stroke="#4474D9"/><path d="M14-96l5 3" stroke="#3DB37A"/><path d="M-4-132l5-2" stroke="#EC5A43"/><path d="M16-146l3 5" stroke="#FFD24A"/></g>' +
  '<path d="M6-166q4-14 14-18" stroke="#3E8E4A" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="5" cy="-167" r="9" fill="#E5533D"/><circle cx="2" cy="-170" r="2.5" fill="#fff" opacity=".7"/>';

const BALLOON =
  shadow(22) +
  '<g class="sway"><path d="M0-20C-14-70 18-110 4-150" stroke="#6E7394" stroke-width="2.6" fill="none"/>' +
  '<path d="M4-150l-7 8h14Z" fill="#C8432F" transform="translate(0,-2)"/>' +
  '<ellipse cx="4" cy="-196" rx="40" ry="48" fill="#EC5A43"/><ellipse cx="-10" cy="-218" rx="10" ry="16" fill="#fff" opacity=".45" transform="rotate(-20 -10 -218)"/></g>' +
  '<path d="M-16 0-12-22H12L16 0Z" fill="#7A7FA0"/><path d="M-12-22H12" stroke="#5D6280" stroke-width="3" stroke-linecap="round"/>';

const BOAT =
  shadow(44) +
  '<rect x="-6" y="-26" width="12" height="26" rx="3" fill="#C98B4E"/><rect x="-26" y="-6" width="52" height="8" rx="4" fill="#B97A45"/>' +
  '<path d="M-52-46H52L36-20H-36Z" fill="#EC5A43" stroke="#B83E2B" stroke-width="3" stroke-linejoin="round"/><path d="M-46-38H46" stroke="#FFF8E6" stroke-width="4" stroke-linecap="round"/>' +
  '<path d="M-2-46V-150" stroke="#8A5A3A" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M4-142C40-120 46-80 44-54H4Z" fill="#FFF8E6" stroke="#E3CF9F" stroke-width="3" stroke-linejoin="round"/>' +
  '<path d="M-8-130C-30-110-36-80-36-56H-8Z" fill="#FFD24A" stroke="#D9A514" stroke-width="3" stroke-linejoin="round"/>' +
  '<path d="M-2-150l20 7-20 7Z" fill="#4474D9"/>';

const TEDDY =
  shadow(40) +
  '<g fill="#C98B4E"><circle cx="-36" cy="-122" r="15"/><circle cx="36" cy="-122" r="15"/><ellipse cx="0" cy="-42" rx="38" ry="40"/><circle cx="0" cy="-104" r="36"/>' +
  '<ellipse cx="-38" cy="-50" rx="12" ry="20" transform="rotate(25 -38 -50)"/><ellipse cx="38" cy="-50" rx="12" ry="20" transform="rotate(-25 38 -50)"/>' +
  '<ellipse cx="-22" cy="-6" rx="16" ry="12"/><ellipse cx="22" cy="-6" rx="16" ry="12"/></g>' +
  '<g fill="#F3D9A8"><circle cx="-36" cy="-122" r="7"/><circle cx="36" cy="-122" r="7"/><ellipse cx="0" cy="-38" rx="22" ry="24"/><ellipse cx="0" cy="-92" rx="17" ry="13"/><ellipse cx="-22" cy="-5" rx="8" ry="6"/><ellipse cx="22" cy="-5" rx="8" ry="6"/></g>' +
  `<circle cx="-13" cy="-110" r="4.5" fill="${INK}"/><circle cx="13" cy="-110" r="4.5" fill="${INK}"/><ellipse cx="0" cy="-96" rx="6" ry="4.5" fill="${INK}"/>` +
  `<path d="M-6-87q6 5 12 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>` +
  '<path d="M-14-70l14 7 14-7v14l-14-7-14 7Z" fill="#4474D9"/><circle cy="-63" r="4" fill="#3358B0"/>';

const LOLLY =
  shadow(26) +
  '<path d="M-18 0-14-14H14L18 0Z" fill="#7A7FA0"/><path d="M0-14V-90" stroke="#FFF8E6" stroke-width="7" stroke-linecap="round"/>' +
  '<circle cx="0" cy="-122" r="40" fill="#F7A8C4"/>' +
  '<path d="M0-122m-30 0a30 30 0 1 1 30 30 22 22 0 1 1 -22-22 14 14 0 1 1 14 14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' +
  '<path d="M-18-102q18 8 36 0" stroke="#EC5A43" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/>';

const DUCK =
  shadow(40) +
  '<rect x="-44" y="-8" width="88" height="10" rx="5" fill="#4FA6A1"/>' +
  '<path d="M-42-34C-44-6 38 0 42-30 34-18 12-20 6-30 4-52-20-56-30-46Z" fill="#FFD24A"/><circle cx="-6" cy="-68" r="25" fill="#FFD24A"/>' +
  `<path d="M14-70l24 5-21 8Z" fill="#FF8F3F"/><circle cx="2" cy="-74" r="4.5" fill="${INK}"/><circle cx="3.5" cy="-75.5" r="1.4" fill="#fff"/>` +
  '<path d="M-24-28q16 10 32 0" stroke="#E5B22A" stroke-width="5" fill="none" stroke-linecap="round"/>';

const GIFT =
  shadow(46) +
  '<rect x="-42" y="-74" width="84" height="74" rx="8" fill="#4474D9"/><rect x="-46" y="-90" width="92" height="22" rx="7" fill="#5B89E8"/>' +
  '<rect x="-8" y="-90" width="16" height="90" fill="#FFD24A"/>' +
  '<path d="M0-90c-22-28-40-6-10 0M0-90c22-28 40-6 10 0" fill="none" stroke="#FFD24A" stroke-width="7" stroke-linecap="round"/>' +
  '<g fill="#fff" opacity=".5"><circle cx="-26" cy="-46" r="4"/><circle cx="24" cy="-28" r="4"/><circle cx="26" cy="-56" r="3"/><circle cx="-22" cy="-18" r="3"/></g>';

function sweetsJar(): string {
  const colours = ['#EC5A43', '#FFD24A', '#4474D9', '#3DB37A', '#F7A8C4', '#FF8F3F', '#A8E6CF', '#9A6AD8'];
  let s = `${shadow(40)}<circle cy="-44" r="42" fill="#E3F3F8" fill-opacity=".85" stroke="#9CC6D4" stroke-width="3"/>`;
  const spots = [[-18, -20], [0, -16], [18, -22], [-24, -40], [-6, -36], [12, -40], [26, -44], [-12, -56], [6, -58], [20, -62], [-26, -60]];
  spots.forEach(([x, y], i) => {
    s += `<circle cx="${x}" cy="${y}" r="8.5" fill="${colours[i % colours.length]}"/>`;
  });
  return `${s}<path d="M-26-70Q-30-50-24-32" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/><rect x="-24" y="-96" width="48" height="16" rx="6" fill="#EC5A43"/>`;
}

const BALL =
  shadow(34) +
  '<ellipse cx="0" cy="-6" rx="24" ry="7" fill="#C98B4E"/>' +
  '<circle cx="0" cy="-50" r="44" fill="#FFF8E6"/>' +
  '<path d="M0-94C-30-80-30-20 0-6C-50-14-52-86 0-94Z" fill="#EC5A43"/><path d="M0-94C30-80 30-20 0-6C50-14 52-86 0-94Z" fill="#4474D9"/>' +
  '<path d="M0-94C-8-70-8-30 0-6C8-30 8-70 0-94Z" fill="#FFD24A"/>' +
  '<circle cx="0" cy="-50" r="44" fill="none" stroke="#E3CF9F" stroke-width="2.5"/><circle cx="0" cy="-94" r="6" fill="#3DB37A"/>' +
  '<ellipse cx="-18" cy="-72" rx="9" ry="14" fill="#fff" opacity=".45" transform="rotate(30 -18 -72)"/>';

export function goods(item: Item): Goods {
  switch (item) {
    case 'ice':
      return { art: ICE, tie: [20, -62], height: 180 };
    case 'balloon':
      return { art: BALLOON, tie: [-6, -80], height: 245 };
    case 'boat':
      return { art: BOAT, tie: [30, -30], height: 150 };
    case 'teddy':
      return { art: TEDDY, tie: [34, -40], height: 140 };
    case 'lolly':
      return { art: LOLLY, tie: [4, -60], height: 162 };
    case 'duck':
      return { art: DUCK, tie: [36, -22], height: 94 };
    case 'gift':
      return { art: GIFT, tie: [40, -40], height: 110 };
    case 'sweets':
      return { art: sweetsJar(), tie: [28, -26], height: 96 };
    case 'ball':
      return { art: BALL, tie: [30, -24], height: 96 };
  }
}

/** The shelf goods on levels without jars. Origin = where each stands on the shelf. */
export function shelfGoods(kind: 'pops' | 'sweets' | 'gifts' | 'duck'): string {
  const s12 = (rx: number) => `<ellipse cx="0" cy="2" rx="${rx}" ry="5" fill="${INK}" opacity=".12"/>`;
  if (kind === 'pops') {
    return (
      s12(38) +
      '<path d="M-12-70V-110M2-70V-122M14-70V-104" stroke="#FFF8E6" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="-12" cy="-112" r="15" fill="#F7A8C4"/><path d="M-12-112m-9 0a9 9 0 1 1 9 9" fill="none" stroke="#fff" stroke-width="3"/><circle cx="2" cy="-126" r="15" fill="#A8E6CF"/><path d="M2-126m-9 0a9 9 0 1 1 9 9" fill="none" stroke="#fff" stroke-width="3"/><circle cx="16" cy="-106" r="14" fill="#FFD24A"/><path d="M16-106m-8 0a8 8 0 1 1 8 8" fill="none" stroke="#fff" stroke-width="3"/>' +
      '<rect x="-34" y="-82" width="68" height="82" rx="16" fill="#E3F3F8" fill-opacity=".85" stroke="#9CC6D4" stroke-width="3"/><path d="M-24-62V-14" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/><rect x="-22" y="-44" width="44" height="18" rx="5" fill="#FFF8E6"/>'
    );
  }
  if (kind === 'sweets') return sweetsJar().replace(shadow(40), s12(40));
  if (kind === 'gifts') {
    return (
      s12(42) +
      '<rect x="-38" y="-44" width="76" height="44" rx="6" fill="#4474D9"/><rect x="-6" y="-44" width="12" height="44" fill="#FFD24A"/>' +
      '<rect x="-26" y="-82" width="52" height="38" rx="6" fill="#F7A8C4"/><rect x="-5" y="-82" width="10" height="38" fill="#fff"/><path d="M0-82c-14-16-22-2-6 0M0-82c14-16 22-2 6 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
    );
  }
  return (
    s12(34) +
    '<path d="M-32-24C-34-2 30 4 34-22 28-12 10-14 4-22 2-40-16-44-24-36Z" fill="#FFD24A"/><circle cx="-4" cy="-52" r="20" fill="#FFD24A"/>' +
    `<path d="M12-54l18 4-16 6Z" fill="#FF8F3F"/><circle cx="2" cy="-56" r="3.5" fill="${INK}"/><path d="M-18-20q12 8 26 0" stroke="#E5B22A" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="-36" y="-2" width="72" height="8" rx="4" fill="#C98B4E"/>`
  );
}

/** The price tag. Origin = the hole it hangs from. */
export function priceTag(p: number): string {
  return (
    '<g transform="rotate(10)"><rect x="-14" y="-6" width="64" height="48" rx="11" fill="#FFF8E6" stroke="#E3CF9F" stroke-width="3.5"/>' +
    '<circle cx="0" cy="0" r="4.5" fill="#E3CF9F"/>' +
    `<text x="22" y="32" text-anchor="middle" font-size="${p > 9 ? 30 : 34}" fill="${INK}">${p}</text></g>`
  );
}
