/**
 * The islands: a sandy oval with a grass top (or a grey rock), each with its
 * landmark, its flag and its bunny. Landmarks are drawn round the island's
 * centre; on an island they sit left of centre, leaving room for the bunny on
 * the right. Flags carry a white emblem as well as their colour.
 */
import { q } from '../logic/layout';
import type { Flag, Island, Kind } from '../logic/levels';

export const FLAG_COLOUR: Readonly<Record<Flag, string>> = {
  orange: '#FF8F3F',
  green: '#3DB37A',
  purple: '#9B6BD6',
  pink: '#F27BA8',
  blue: '#3E9BD6',
  teal: '#2BB3A8',
  gold: '#F2B417',
};

/** Each colour's white emblem, about 14 across, centred: ● ▲ ◆ ♥ ■ ★ ✚. */
export function emblem(flag: Flag, fill = '#fff', scale = 1): string {
  const star = () => {
    const pts: string[] = [];
    for (let k = 0; k < 10; k += 1) {
      const r = k % 2 ? 2.9 : 7;
      const a = (k * Math.PI) / 5 - Math.PI / 2;
      pts.push(`${q(Math.cos(a) * r)},${q(Math.sin(a) * r + 0.6)}`);
    }
    return `M${pts.join('L')}Z`;
  };
  const d: Record<Flag, string> = {
    orange: '',
    green: 'M0,-6.4L6.4,5L-6.4,5Z',
    purple: 'M0,-7L5.6,0L0,7L-5.6,0Z',
    pink: 'M0,5.8C-7.4,0.4 -6.6,-6.6 -3,-6.2C-1.3,-6 -0.4,-4.8 0,-3.6C0.4,-4.8 1.3,-6 3,-6.2C6.6,-6.6 7.4,0.4 0,5.8Z',
    blue: 'M-5,-5H5V5H-5Z',
    teal: star(),
    gold: 'M-1.9,-6.4H1.9V-1.9H6.4V1.9H1.9V6.4H-1.9V1.9H-6.4V-1.9H-1.9Z',
  };
  const shape = flag === 'orange' ? `<circle r="5.6" fill="${fill}"/>` : `<path d="${d[flag]}" fill="${fill}" stroke-linejoin="round"/>`;
  return scale === 1 ? shape : `<g transform="scale(${scale})">${shape}</g>`;
}

/** A flag's cloth: a notched pennant in the group's colour with its emblem. Drawn from the pole at x = 2. */
export function cloth(flag: Flag): string {
  return `<path d="M2,-53H35L28.5,-42L35,-31H2Z" fill="${FLAG_COLOUR[flag]}" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><g transform="translate(15,-42)">${emblem(flag)}</g>`;
}

/** The pole and its gold ball; the cloth goes in `.cloth`. Origin: the foot of the pole. */
export function flagPole(): string {
  return '<rect x="-2" y="-54" width="4" height="56" rx="2" fill="#8A5A3A"/><circle cy="-56" r="3.6" fill="#FFD24A" stroke="#D9A514" stroke-width="1"/>';
}

// ------------------------------------------------------------------ landmarks

function pineTree(x: number, y: number, sc: number): string {
  return `<g transform="translate(${x},${y}) scale(${sc})"><rect x="-4" y="-12" width="8" height="14" rx="2" fill="#8A5A3A"/><path d="M0,-70 -20,-38 -10,-38 -25,-10 25,-10 10,-38 20,-38Z" fill="#3F9C7A" stroke="#2D7A5D" stroke-width="2.4" stroke-linejoin="round"/><path d="M-6,-46 0,-56 6,-46M-9,-20 0,-32 9,-20" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".35"/></g>`;
}

function flower(x: number, y: number, c: string): string {
  let s = `<g transform="translate(${x},${y})"><path d="M0,0v-14" stroke="#4DA64D" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="4" cy="-6" rx="4" ry="2" fill="#4DA64D" transform="rotate(-30 4 -6)"/>`;
  for (let i = 0; i < 5; i += 1) {
    const a = (i * 72 * Math.PI) / 180;
    s += `<circle cx="${q(Math.sin(a) * 5.6)}" cy="${q(-18 - Math.cos(a) * 5.6)}" r="4.6" fill="${c}" stroke="#fff" stroke-width="1.2"/>`;
  }
  return `${s}<circle cy="-18" r="3.6" fill="#FFD24A"/></g>`;
}

function toadstool(x: number, y: number, sc: number): string {
  return (
    `<g transform="translate(${x},${y}) scale(${sc})"><path d="M-8,0V-20H8V0Q0,3 -8,0Z" fill="#FFF3DD" stroke="#C9A57A" stroke-width="2.2" stroke-linejoin="round"/><path d="M-26,-18C-26,-46 26,-46 26,-18Q0,-12 -26,-18Z" fill="#EC5A43" stroke="#B8402D" stroke-width="2.4" stroke-linejoin="round"/>` +
    '<circle cx="-12" cy="-28" r="4" fill="#fff"/><circle cx="4" cy="-34" r="3.4" fill="#fff"/><circle cx="14" cy="-24" r="3" fill="#fff"/><circle cx="-2" cy="-22" r="2.4" fill="#fff"/></g>'
  );
}

function strawberry(x: number, y: number, sc: number): string {
  return (
    `<g transform="translate(${x},${y}) scale(${sc})">` +
    '<path d="M-14,-2c-4,-8 -2,-16 4,-18M14,-2c4,-8 2,-16 -4,-18M0,-4v-18" stroke="#4DA64D" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="-11" cy="-19" rx="7" ry="4" fill="#5DBB5D" transform="rotate(-30 -11 -19)"/><ellipse cx="11" cy="-19" rx="7" ry="4" fill="#5DBB5D" transform="rotate(30 11 -19)"/><ellipse cy="-24" rx="4" ry="7" fill="#5DBB5D"/>' +
    '<path d="M-8,-6C-8,2 -2,8 0,9C2,8 8,2 8,-6C8,-10 -8,-10 -8,-6Z" fill="#EC5A43" stroke="#B8402D" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M-6,-8 -3,-11 0,-8 3,-11 6,-8" fill="#4DB34D" stroke="#3A8A3A" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<circle cx="-3" cy="-3" r=".9" fill="#FFE27A"/><circle cx="3" cy="-2" r=".9" fill="#FFE27A"/><circle cx="0" cy="2" r=".9" fill="#FFE27A"/><circle cx="-3" cy="3" r=".9" fill="#FFE27A"/><circle cx="3" cy="4" r=".9" fill="#FFE27A"/>' +
    '</g>'
  );
}

function gullBird(x: number, y: number, flip: boolean, delay: number): string {
  return (
    `<g transform="translate(${x},${y})${flip ? ' scale(-1,1)' : ''}"><g class="shuffle" style="animation-delay:${delay}s">` +
    '<path d="M-3,0v-6M3,0v-6" stroke="#E8A33A" stroke-width="2" stroke-linecap="round"/>' +
    '<ellipse cy="-13" rx="11" ry="8" fill="#fff" stroke="#9AA6B8" stroke-width="1.8"/>' +
    '<path d="M-10,-14C-6,-20 4,-20 9,-13C3,-15 -4,-15 -10,-14Z" fill="#B4BECB" stroke="#9AA6B8" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<circle cx="9" cy="-21" r="6.5" fill="#fff" stroke="#9AA6B8" stroke-width="1.8"/><circle cx="11" cy="-22.5" r="1.4" fill="#2B2850"/>' +
    '<path d="M15,-21 21,-19.5 15,-18Z" fill="#F2B417" stroke="#D9A514" stroke-width="1" stroke-linejoin="round"/>' +
    '</g></g>'
  );
}

export function landmark(kind: Kind): string {
  switch (kind) {
    case 'harbour':
      return (
        '<g transform="translate(-16,-6)"><rect x="-20" y="-30" width="40" height="30" rx="3" fill="#FFF3DD" stroke="#C9A57A" stroke-width="2.4"/><path d="M-27,-27 0,-52 27,-27Z" fill="#EC5A43" stroke="#B8402D" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<rect x="-6" y="-16" width="12" height="16" rx="5" fill="#B07A4F"/><rect x="8" y="-24" width="8" height="8" rx="1.5" fill="#BFE3F5" stroke="#C9A57A" stroke-width="1.5"/><rect x="10" y="-50" width="7" height="13" fill="#B8402D"/></g>'
      );
    case 'pine':
      return pineTree(-46, -8, 0.62) + pineTree(-22, -2, 1) + pineTree(4, -14, 0.78);
    case 'carrot': {
      let s = '<ellipse cx="-14" cy="-6" rx="34" ry="12" fill="#C99668" stroke="#A87548" stroke-width="2"/>';
      [-34, -14, 6].forEach((x, i) => {
        const y = -8 + (i % 2) * 4;
        s +=
          `<path d="M${x - 6},${y} Q${x},${y - 5} ${x + 6},${y} L${x},${y + 7}Z" fill="#FF8F3F" stroke="#D9651C" stroke-width="1.8" stroke-linejoin="round"/>` +
          `<path d="M${x},${y - 3}c-8,-8 -10,-16 -7,-23M${x},${y - 3}c0,-10 0,-17 2,-26M${x},${y - 3}c6,-7 10,-13 10,-21" stroke="#4DB34D" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      });
      return s;
    }
    case 'flower':
      return flower(-40, -2, '#F27BA8') + flower(-22, -12, '#9B6BD6') + flower(-6, -2, '#FFB020') + flower(-28, 8, '#EC5A43') + flower(10, -14, '#4AA8DC');
    case 'mushroom':
      return toadstool(-18, -2, 1) + toadstool(8, -8, 0.55) + toadstool(-44, -4, 0.45);
    case 'lighthouse':
      return (
        '<circle class="lamp" cy="-80" r="30" fill="url(#gGlow)"/>' +
        '<path d="M-12,-4 12,-4 8,-66 -8,-66Z" fill="#fff" stroke="#9AA6B8" stroke-width="2.4" stroke-linejoin="round"/><path d="M-11,-18 11,-18 10.1,-31 -10.1,-31Z M-9.2,-44 9.2,-44 8.4,-56 -8.4,-56Z" fill="#EC5A43"/>' +
        '<rect x="-4" y="-15" width="8" height="11" rx="4" fill="#5E5A82"/><rect x="-10" y="-80" width="20" height="14" rx="3" fill="#FFE27A" stroke="#D9A514" stroke-width="2"/><path d="M-13,-80 0,-95 13,-80Z" fill="#EC5A43" stroke="#B8402D" stroke-width="2" stroke-linejoin="round"/>'
      );
    case 'apple':
      return (
        '<g transform="translate(-20,-4)"><path d="M-4,0V-26H4V0Z" fill="#8A5A3A" stroke="#6E4A2E" stroke-width="1.8"/><path d="M0,-22l-9,-9M0,-26l8,-8" stroke="#8A5A3A" stroke-width="3.4" stroke-linecap="round"/>' +
        '<path d="M-30,-40C-36,-56 -22,-72 -6,-68C2,-80 24,-76 26,-60C38,-54 34,-34 20,-32C14,-24 -2,-24 -8,-30C-20,-24 -34,-30 -30,-40Z" fill="#5DBB5D" stroke="#3E9147" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M-16,-56q4,-5 9,-3M8,-62q5,-4 10,0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".35"/>' +
        ['-18,-44', '-2,-52', '14,-42', '4,-36', '20,-56', '-12,-60'].map((p) => `<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="4.4" fill="#EC5A43" stroke="#B8402D" stroke-width="1.3"/>`).join('') +
        '<ellipse cx="14" cy="-2" rx="4.6" ry="4.2" fill="#EC5A43" stroke="#B8402D" stroke-width="1.3"/></g>'
      );
    case 'windmill':
      return (
        '<g transform="translate(-20,-4)"><path d="M-14,0 14,0 9,-54 -9,-54Z" fill="#FFFDF7" stroke="#B9AFA0" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M-12,-56C-12,-70 12,-70 12,-56Z" fill="#EC5A43" stroke="#B8402D" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<rect x="-5" y="-15" width="10" height="15" rx="5" fill="#B07A4F"/><circle cy="-34" r="4.2" fill="#BFE3F5" stroke="#B9AFA0" stroke-width="1.6"/>' +
        '<g transform="translate(0,-58)"><g class="sails">' +
        [0, 90, 180, 270]
          .map((a) => `<g transform="rotate(${a})"><path d="M0,0V-34" stroke="#8A5A3A" stroke-width="3" stroke-linecap="round"/><path d="M1.5,-8H11V-33H1.5Z" fill="#FFF3DD" stroke="#B9AFA0" stroke-width="1.6"/><path d="M1.5,-16H11M1.5,-24H11M6,-8V-33" stroke="#D9CBB4" stroke-width="1"/></g>`)
          .join('') +
        '<circle r="4" fill="#8A5A3A" stroke="#6E4A2E" stroke-width="1.4"/></g></g></g>'
      );
    case 'strawberry':
      return strawberry(-40, -2, 0.85) + strawberry(-18, -10, 1) + strawberry(2, 0, 0.8) + strawberry(-30, 8, 0.7);
    case 'palm':
      return (
        '<g transform="translate(-24,-4)"><path d="M-2,0C-4,-22 2,-46 16,-66" stroke="#B07A4F" stroke-width="9" fill="none" stroke-linecap="round"/>' +
        '<path d="M-2,-8h8M-2,-20h8M0,-32h8M4,-44h8M9,-55h7" stroke="#8A5A3A" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
        '<g transform="translate(16,-66)">' +
        ['M0,0C-10,-12 -26,-12 -34,-2C-24,-8 -12,-6 0,0Z', 'M0,0C-6,-14 -2,-26 8,-30C2,-20 2,-10 0,0Z', 'M0,0C10,-12 26,-12 34,0C24,-6 12,-4 0,0Z', 'M0,0C-14,-2 -26,6 -28,18C-18,8 -8,4 0,0Z', 'M0,0C14,0 26,8 26,20C18,10 8,4 0,0Z']
          .map((d) => `<path d="${d}" fill="#4DB34D" stroke="#3A8A3A" stroke-width="2" stroke-linejoin="round"/>`)
          .join('') +
        '<circle cx="-4" cy="5" r="4.6" fill="#8A5A3A" stroke="#6E4A2E" stroke-width="1.4"/><circle cx="4" cy="6" r="4.6" fill="#8A5A3A" stroke="#6E4A2E" stroke-width="1.4"/></g></g>'
      );
    case 'gull':
      return gullBird(-10, -4, false, 0) + gullBird(14, -2, true, -1.3);
    default:
      return '';
  }
}

function rockBlob(rx: number, ry: number): string {
  let s = '';
  const n = 14;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (i % 2 ? 0.08 : -0.05) + (i % 3 ? 0 : 0.04);
    s += `${i ? 'L' : 'M'}${q(Math.cos(a) * rx * k)},${q(Math.sin(a) * ry * k)}`;
  }
  return `${s}Z`;
}

/** The island's base, drawn under the ropes: its patch of shallows, sand and grass (or rock), and Harbour's jetty. */
export function islandBase(island: Island): string {
  const { rx, ry } = island;
  let s = `<ellipse cy="4" rx="${q(rx * 1.24)}" ry="${q(ry * 1.38)}" fill="#CDF5F9" opacity=".9"/>`;
  if (island.kind === 'lighthouse' || island.kind === 'gull') {
    s +=
      `<path d="${rockBlob(rx, ry)}" fill="#B4BECB" stroke="#7F8A9C" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M${q(-rx * 0.65)},4q10,-9 22,-3M${q(rx * 0.2)},-4q12,-6 24,3" stroke="#97A2B3" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  } else {
    s += `<ellipse rx="${rx}" ry="${ry}" fill="#F7E0A8" stroke="#E2C07A" stroke-width="3"/>`;
    s += `<path d="M${-rx + 3},4A${rx},${ry} 0 0 0 ${rx - 3},4A${rx},${q(ry * 0.6)} 0 0 1 ${-rx + 3},4Z" fill="#EBCB86" opacity=".75"/>`;
    s += `<ellipse cy="-6" rx="${q(rx * 0.8)}" ry="${q(ry * 0.68)}" fill="#93D46F" stroke="#6FB24C" stroke-width="2.5"/>`;
    s += `<path d="M${q(-rx * 0.45)},-14q4,-4 8,0M${q(rx * 0.2)},-20q4,-4 8,0" stroke="#6FB24C" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }
  if (island.kind === 'harbour')
    s +=
      `<g transform="translate(${-rx + 10},10)"><rect x="-50" y="-6" width="54" height="13" rx="2" fill="#C99060" stroke="#7E5434" stroke-width="2"/><path d="M-40,-6v13M-30,-6v13M-20,-6v13M-10,-6v13" stroke="#7E5434" stroke-width="1.6"/>` +
      '<rect x="-52" y="6" width="5" height="12" rx="2" fill="#7E5434"/><rect x="-26" y="6" width="5" height="12" rx="2" fill="#7E5434"/></g>';
  return s;
}
