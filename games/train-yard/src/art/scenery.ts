/**
 * The yard's scenery, from the mock: sky, hills, the station and platform,
 * the lamp, the tracks, the buffer stop, the points lever, the tunnel hill
 * and the flowers.
 *
 * Everything is drawn in a 1200-wide space with the action between y = 60
 * and y = 650 (the scene shifts it up by 60); the scenery bleeds far past
 * that, so any window shape is filled.
 */
import { A, D, PX, QX, S } from '../ui/track';

export const sceneDefs = `
<linearGradient id="ty-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-320" x2="0" y2="270"><stop offset="0" stop-color="#A6DCF2"/><stop offset=".62" stop-color="#D3F0F4"/><stop offset="1" stop-color="#FFF1CC"/></linearGradient>
<linearGradient id="ty-grass" gradientUnits="userSpaceOnUse" x1="0" y1="290" x2="0" y2="700"><stop offset="0" stop-color="#ACDB91"/><stop offset="1" stop-color="#86C66C"/></linearGradient>
<linearGradient id="ty-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CC56A"/><stop offset="1" stop-color="#5FAE52"/></linearGradient>
<g id="ty-tree"><rect x="-6" y="-34" width="12" height="36" rx="4" fill="#8A5A3A"/><circle cx="0" cy="-58" r="30" fill="#4FAE5E"/><circle cx="-17" cy="-42" r="18" fill="#46A055"/><circle cx="15" cy="-44" r="17" fill="#46A055"/><circle cx="9" cy="-70" r="14" fill="#74C87A"/></g>
<g id="ty-pine"><rect x="-5" y="-22" width="10" height="24" rx="3" fill="#8A5A3A"/><path d="M0-104-27-52h54Z M0-80-33-18h66Z" fill="#3F9C63" stroke="#3F9C63" stroke-width="8" stroke-linejoin="round"/><path d="M0-104-16-72h32Z" fill="#59B37A" stroke="#59B37A" stroke-width="8" stroke-linejoin="round"/></g>
<g id="ty-cloud"><ellipse cx="0" cy="0" rx="58" ry="20" fill="#fff"/><circle cx="-22" cy="-13" r="21" fill="#fff"/><circle cx="12" cy="-20" r="27" fill="#fff"/><circle cx="38" cy="-6" r="17" fill="#fff"/></g>
<g id="ty-bush"><circle cx="-22" cy="-14" r="20" fill="#5FAE52"/><circle cx="4" cy="-22" r="25" fill="#6DBA5C"/><circle cx="28" cy="-12" r="18" fill="#5FAE52"/><circle cx="-4" cy="-30" r="9" fill="#86CC72"/></g>
<g id="ty-daisy"><path d="M0 0v-15" stroke="#4FA956" stroke-width="3" stroke-linecap="round"/><g transform="translate(0,-18)"><circle cx="0" cy="-5" r="3.6" fill="#fff"/><circle cx="4.8" cy="-1.5" r="3.6" fill="#fff"/><circle cx="3" cy="4" r="3.6" fill="#fff"/><circle cx="-3" cy="4" r="3.6" fill="#fff"/><circle cx="-4.8" cy="-1.5" r="3.6" fill="#fff"/><circle r="2.8" fill="#FFD24A"/></g></g>
<g id="ty-tulip"><path d="M0 0v-16" stroke="#4FA956" stroke-width="3" stroke-linecap="round"/><path d="M-6-16C-7-25-3-28 0-24 3-28 7-25 6-16Z" fill="#F7A8C4" stroke="#E0789E" stroke-width="1.5" stroke-linejoin="round"/></g>
`;

/** Sky, sun, clouds, hills, the far trees, the station and the platform with its lamp: everything behind the tracks. */
export const backdrop = `
<rect x="-1400" y="-1800" width="4000" height="2120" fill="url(#ty-sky)"/>
<circle cx="150" cy="128" r="76" fill="#FFE9A8" opacity=".55"/><circle cx="150" cy="128" r="43" fill="#FFD45E"/>
<g opacity=".95">
  <g transform="translate(380,112)"><use href="#ty-cloud" class="cloud"/></g>
  <g transform="translate(820,84) scale(.7)"><use href="#ty-cloud" class="cloud" style="animation-delay:-14s"/></g>
  <g transform="translate(-260,80) scale(1.1)"><use href="#ty-cloud" class="cloud" style="animation-delay:-7s"/></g>
  <g transform="translate(1520,120)"><use href="#ty-cloud" class="cloud" style="animation-delay:-22s"/></g>
  <g transform="translate(560,-150) scale(1.3)"><use href="#ty-cloud" class="cloud" style="animation-delay:-30s"/></g>
  <g transform="translate(980,-420) scale(1.5)"><use href="#ty-cloud" class="cloud" style="animation-delay:-11s"/></g>
  <g transform="translate(240,-700) scale(1.6)"><use href="#ty-cloud" class="cloud" style="animation-delay:-19s"/></g>
</g>
<path d="M-1400,300 L-1400,220 C-1150,160 -900,175 -700,215 C-560,165 -420,155 -280,205 C-150,160 0,150 130,205 C260,160 400,170 520,220 C600,195 700,190 780,220 C900,160 1040,155 1180,205 C1300,160 1450,155 1600,205 C1750,160 2100,170 2600,220 L2600,300Z" fill="#BFE5C6"/>
<path d="M-1400,310 L-1400,250 C-1150,222 -900,228 -760,252 C-600,220 -450,224 -300,252 C-180,230 -40,226 100,254 C220,232 360,234 470,262 C560,244 640,242 720,258 C800,232 920,234 1040,252 C1180,226 1320,224 1460,252 C1650,226 2000,230 2600,252 L2600,310Z" fill="#9DD6A2"/>
<rect x="-1400" y="288" width="4000" height="1500" fill="url(#ty-grass)"/>
<path d="M-1400,290 C-800,282 -200,296 400,288 S1200,282 2600,292" fill="none" stroke="#C3E8A8" stroke-width="6" opacity=".8"/>
<use href="#ty-pine" transform="translate(-380,300)"/><use href="#ty-tree" transform="translate(-240,304) scale(1.1)"/><use href="#ty-tree" transform="translate(-90,300) scale(.8)"/>
<use href="#ty-pine" transform="translate(36,298) scale(.62)"/><use href="#ty-tree" transform="translate(96,300) scale(.62)"/>
<use href="#ty-tree" transform="translate(300,302) scale(.85)"/><use href="#ty-pine" transform="translate(372,298) scale(.55)"/>
<use href="#ty-pine" transform="translate(560,296) scale(.48)"/><use href="#ty-tree" transform="translate(860,298) scale(.55)"/>
<use href="#ty-tree" transform="translate(1330,302)"/><use href="#ty-pine" transform="translate(1450,298) scale(.9)"/><use href="#ty-tree" transform="translate(1600,302) scale(1.1)"/>
<g>
  <rect x="950" y="236" width="300" height="112" fill="#FFF1CC" stroke="#E3CF9F" stroke-width="4"/>
  <path d="M928 242 L1100 166 L1272 242Z" fill="#E0674C" stroke="#B84E37" stroke-width="7" stroke-linejoin="round"/>
  <circle cx="1100" cy="212" r="19" fill="#fff" stroke="#B84E37" stroke-width="4"/><path d="M1100 212V200M1100 212h9" stroke="#2B2850" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M974 316V284a22 22 0 0 1 44 0v32Z" fill="#A6DCF2" stroke="#E3CF9F" stroke-width="4"/><path d="M996 264v52M974 290h44" stroke="#fff" stroke-width="3" opacity=".7"/>
  <path d="M1182 316V284a22 22 0 0 1 44 0v32Z" fill="#A6DCF2" stroke="#E3CF9F" stroke-width="4"/>
  <rect x="1078" y="268" width="44" height="80" rx="6" fill="#C98A5A" stroke="#A86E44" stroke-width="3"/>
</g>
<path d="M596,372 L612,336 H1500 V372Z" fill="#D6CBB3"/>
<path d="M612,338 H1500" stroke="#EFE6CF" stroke-width="7" stroke-linecap="round"/>
<path d="M596,372 H1500" stroke="#B4A888" stroke-width="4"/>
<g transform="translate(622,336)"><rect x="-3" y="-78" width="6" height="78" fill="#4A4566"/><path d="M-12-80h24l-4-12h-16Z" fill="#4A4566"/><circle cy="-86" r="6" fill="#FFE27A"/></g>
`;

/** The five pieces of track: the siding, the curve up to the train, the train's track, the curve down to the waiting track, and the waiting track. */
export function tracks(): string {
  const up = `M${PX} ${S} C${PX + 40} ${S} ${QX - 40} ${D} ${QX} ${D}`;
  const down = `M${PX} ${S} C${PX + 40} ${S} ${QX - 40} ${A} ${QX} ${A}`;
  const paths = [`M14 ${S} H${PX}`, up, `M${QX} ${D} H1500`, down, `M${QX} ${A} H1160`];
  let s = '';
  for (const d of paths) s += `<path d="${d}" transform="translate(0,9)" fill="none" stroke="#D8CBB0" stroke-width="20" stroke-linecap="round"/>`;
  for (const d of paths) s += `<path d="${d}" transform="translate(0,6)" fill="none" stroke="#8A6A4A" stroke-width="9" stroke-dasharray="6 12"/>`;
  for (const d of paths) s += `<path d="${d}" fill="none" stroke="#7C7896" stroke-width="5" stroke-linecap="round"/>`;
  for (const d of paths) s += `<path d="${d}" transform="translate(0,-1.5)" fill="none" stroke="#E2DFF0" stroke-width="1.6" stroke-linecap="round"/>`;
  return s;
}

/** The buffer stop at the siding's dead end: coral with white stripes. */
export const bufferStop = `
<path d="M20,482 L30,446 M44,482 L36,446" stroke="#6B5A49" stroke-width="7" stroke-linecap="round"/>
<rect x="14" y="428" width="36" height="24" rx="5" fill="#EC5A43" stroke="#B83E2B" stroke-width="3"/>
<path d="M22,430 l9,20 M36,430 l9,20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
<rect x="48" y="436" width="8" height="9" rx="2.5" fill="#8E8AA8"/>
<circle cx="32" cy="420" r="6" fill="#EC5A43" stroke="#fff" stroke-width="2.5"/>
`;

/** Where the points lever stands, beside the way out of the siding. */
export const LEVER_AT = { x: 436, y: 560 };

/** The points lever: a base, and a handle that pivots on it (the `.lever-arm` group, turned by the scene). */
export const leverBase = '<rect x="-18" y="-8" width="36" height="16" rx="4" fill="#8A6A4A"/>';
export const leverArm =
  '<path d="M0-4 L0-44" stroke="#4A4566" stroke-width="5" stroke-linecap="round"/><circle cy="-47" r="7" fill="#EC5A43" stroke="#fff" stroke-width="2.5"/>';

/**
 * The hill the waiting carriages came out of. It is drawn in front of the
 * carriages, so a train rolling out of the tunnel appears from inside it.
 */
export const tunnelHill = `
<path d="M1062,720 C1064,600 1112,506 1196,484 C1266,466 1380,460 1700,474 V720Z" fill="url(#ty-hill)"/>
<path d="M1072,640 C1082,570 1122,516 1196,496" fill="none" stroke="#8ED17A" stroke-width="5" stroke-linecap="round" opacity=".7"/>
<path d="M1100,590 V544 A50,50 0 0 1 1200,544 V590Z" fill="#B9B2A0"/>
<path d="M1112,590 V546 A38,38 0 0 1 1188,546 V590Z" fill="#3A3557"/>
<use href="#ty-tree" transform="translate(1270,480) scale(.8)"/><use href="#ty-pine" transform="translate(1340,474) scale(.7)"/>
<use href="#ty-bush" transform="translate(1250,650) scale(1.1)"/>
`;

/** Flowers and bushes in the grass. */
export const flowers = `
<use href="#ty-bush" transform="translate(-20,650) scale(1.2)"/><use href="#ty-bush" transform="translate(140,660) scale(.8)"/>
<use href="#ty-daisy" transform="translate(70,612)"/><use href="#ty-tulip" transform="translate(96,630)"/><use href="#ty-daisy" transform="translate(200,622)"/>
<use href="#ty-daisy" transform="translate(560,640)"/><use href="#ty-tulip" transform="translate(590,628)"/>
<use href="#ty-daisy" transform="translate(760,470)"/><use href="#ty-tulip" transform="translate(800,492)"/><use href="#ty-daisy" transform="translate(930,462)"/><use href="#ty-tulip" transform="translate(1010,500)"/>
<use href="#ty-daisy" transform="translate(720,640)"/><use href="#ty-tulip" transform="translate(880,636)"/><use href="#ty-daisy" transform="translate(1000,644)"/>
`;

/** Confetti for the win: the same pieces every time. */
export function confetti(): string {
  let seed = 11;
  const colours = ['#FF8F3F', '#FFD24A', '#EC5A43', '#3DB37A', '#4474D9', '#F7A8C4', '#FFFDF5'];
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let s = '';
  for (let i = 0; i < 46; i += 1) {
    const x = Math.round(-260 + random() * 1720);
    const rest = Math.round(60 + random() * 560);
    const duration = (3.6 + random() * 3.4).toFixed(2);
    const delay = (-random() * 7).toFixed(2);
    const turn = Math.round(random() * 360);
    const colour = colours[i % colours.length];
    const style = `--rest:${rest}px;--rot:${turn}deg;animation-duration:${duration}s;animation-delay:${delay}s`;
    const shape =
      i % 3 === 0
        ? `<circle class="conf" r="7" cx="0" cy="0" fill="${colour}" style="${style}"/>`
        : `<rect class="conf" x="-6" y="-10" width="12" height="20" rx="3" fill="${colour}" style="${style}"/>`;
    s += `<g transform="translate(${x},-40)">${shape}</g>`;
  }
  return s;
}

/** A coral "!" badge, centred on 0,0. */
export const bangMark =
  '<g class="bangmark"><circle r="22" fill="#EC5A43" stroke="#fff" stroke-width="5"/><rect x="-4" y="-13" width="8" height="15" rx="4" fill="#fff"/><circle cy="9.5" r="4.4" fill="#fff"/></g>';

/** The hint's bouncing pointer, its tip at 0,0. */
export const pointerArt =
  '<g class="pbounce"><path d="M-12-32h24v18h13L0 14-25-14h13Z" fill="#FFD24A" stroke="#2B2850" stroke-width="5" stroke-linejoin="round"/></g>';
