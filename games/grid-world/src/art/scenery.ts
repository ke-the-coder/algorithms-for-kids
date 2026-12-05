/**
 * The snowy day around the pond: a pale sky, snowy mountains, pines heavy with
 * snow, drifts, clouds and the sun. Drawn in the scene's 1200 × 590 space and
 * bled far past its edges, so no window shape shows bars.
 */

/** Gradients, markers and shapes the scene uses. */
export const sceneDefs = `
<linearGradient id="gSky" gradientUnits="userSpaceOnUse" x1="0" y1="-500" x2="0" y2="150"><stop offset="0" stop-color="#9FD3F0"/><stop offset=".7" stop-color="#CFEAF8"/><stop offset="1" stop-color="#F3F9FF"/></linearGradient>
<linearGradient id="gSnow" gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="700"><stop offset="0" stop-color="#F6FAFF"/><stop offset="1" stop-color="#DCEAF6"/></linearGradient>
<linearGradient id="gIce" gradientUnits="userSpaceOnUse" x1="0" y1="178" x2="0" y2="540"><stop offset="0" stop-color="#A8D9EF"/><stop offset="1" stop-color="#8CC8E6"/></linearGradient>
<linearGradient id="gThin" gradientUnits="userSpaceOnUse" x1="0" y1="178" x2="0" y2="540"><stop offset="0" stop-color="#92CDEC"/><stop offset="1" stop-color="#6FB5DE"/></linearGradient>
<linearGradient id="gTile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9F8FE"/><stop offset="1" stop-color="#C4E7F6"/></linearGradient>
<linearGradient id="gTileThin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D6F0FC"/><stop offset="1" stop-color="#A9DAF2"/></linearGradient>
<linearGradient id="gOpen" gradientUnits="userSpaceOnUse" x1="0" y1="440" x2="0" y2="540"><stop offset="0" stop-color="#2F6E9E"/><stop offset="1" stop-color="#173F66"/></linearGradient>
<radialGradient id="gWater" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#2F6E9E"/><stop offset="1" stop-color="#173F66"/></radialGradient>
<radialGradient id="gGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF3B0" stop-opacity=".95"/><stop offset="1" stop-color="#FFF3B0" stop-opacity="0"/></radialGradient>
<clipPath id="cpSwim"><rect x="-90" y="-160" width="180" height="162"/></clipPath>
<marker id="ah-o" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="24" markerHeight="24" orient="auto"><path d="M0,0 10,5 0,10 2.6,5Z" fill="#FF8F3F" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></marker>
<marker id="ah-b" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="20" orient="auto"><path d="M0,0 10,5 0,10 2.6,5Z" fill="#3E9BD6" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></marker>
<marker id="ah-r" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="20" orient="auto"><path d="M0,0 10,5 0,10 2.6,5Z" fill="#EC5A43" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></marker>
<marker id="ah-y" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="24" markerHeight="24" orient="auto"><path d="M0,0 10,5 0,10 2.6,5Z" fill="#F2B417" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></marker>
<g id="spine"><rect x="-5" y="-20" width="10" height="22" rx="3" fill="#8A5A3A"/><path d="M0-104-27-52h54Z M0-80-33-18h66Z" fill="#3F9C7A" stroke="#3F9C7A" stroke-width="8" stroke-linejoin="round"/>
  <path d="M0,-110 L-13,-84 Q-6.5,-79 0,-84 Q6.5,-79 13,-84Z" fill="#fff"/>
  <path d="M-31,-54q7.75,7 15.5,0t15.5,0 15.5,0 15.5,0" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  <path d="M-37,-20q9.25,7 18.5,0t18.5,0 18.5,0 18.5,0" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>
<g id="cloudShape"><ellipse cx="0" cy="0" rx="58" ry="20" fill="#fff"/><circle cx="-22" cy="-13" r="21" fill="#fff"/><circle cx="12" cy="-20" r="27" fill="#fff"/><circle cx="38" cy="-6" r="17" fill="#fff"/></g>
<g id="drift"><ellipse rx="70" ry="14" fill="#FFFFFF"/><ellipse cx="-18" cy="-6" rx="30" ry="10" fill="#FFFFFF"/></g>
`;

/** The family igloo. Origin: the middle of its base. */
export const igloo =
  `<path d="M-62,0 A62,58 0 0 1 62,0Z" fill="#FBFDFF" stroke="#C7DBEC" stroke-width="3"/>` +
  `<path d="M-58,-19H58M-47,-37H47M-28,-51H28M-34,0V-19M8,0V-19M42,0V-19M-14,-19V-37M24,-19V-37M-38,-19V-37M4,-37V-51" stroke="#C7DBEC" stroke-width="2.6"/>` +
  `<path d="M-22,2V-14A22,21 0 0 1 22,-14V2Z" fill="#FBFDFF" stroke="#C7DBEC" stroke-width="3"/><path d="M-13,2V-10A13,13 0 0 1 13,-10V2Z" fill="#4E6E96"/>` +
  `<ellipse cx="0" cy="3" rx="70" ry="9" fill="#2B2850" opacity=".06"/>`;

/** The backdrop: everything behind the pond. */
export const backdrop = `
<rect x="-1400" y="-1800" width="4000" height="1960" fill="url(#gSky)"/>
<circle cx="1060" cy="44" r="66" fill="#FFF6CC" opacity=".6"/><circle cx="1060" cy="44" r="36" fill="#FFE27A"/>
<g opacity=".95">
  <g transform="translate(330,34) scale(.8)"><use href="#cloudShape" class="cloud"/></g>
  <g transform="translate(800,58) scale(.6)"><use href="#cloudShape" class="cloud" style="animation-delay:-14s"/></g>
  <g transform="translate(-220,44)"><use href="#cloudShape" class="cloud" style="animation-delay:-7s"/></g>
  <g transform="translate(1500,50)"><use href="#cloudShape" class="cloud" style="animation-delay:-22s"/></g>
  <g transform="translate(560,-180) scale(1.3)"><use href="#cloudShape" class="cloud" style="animation-delay:-30s"/></g>
</g>
<path d="M-1400,150 L-1100,40 -900,120 -700,10 -460,140 -260,30 -40,140 160,52 380,150 600,36 820,140 1040,46 1260,150 1480,30 1700,140 1960,40 2600,150Z" fill="#C9DDF0"/>
<path d="M-760,32 -700,10 -640,34 -670,46 -700,36 -730,48Z M-300,48 -260,30 -220,50 -248,58 -262,50 -282,60Z M120,68 160,52 200,70 176,78 160,70 140,80Z M560,52 600,36 640,54 616,62 600,54 580,64Z M1000,62 1040,46 1080,64 1056,72 1040,64 1020,74Z M1440,46 1480,30 1520,48 1496,56 1480,48 1460,58Z" fill="#fff"/>
<path d="M-1400,160 C-1100,120 -800,138 -560,128 C-300,116 -60,142 200,128 C460,114 700,140 960,126 C1200,114 1500,138 1800,126 C2100,116 2400,136 2600,130 L2600,170 L-1400,170Z" fill="#E4EFF9"/>
<rect x="-1400" y="146" width="4000" height="1600" fill="url(#gSnow)"/>
<g fill="#fff" opacity=".85"><use href="#drift" transform="translate(-120,300)"/><use href="#drift" transform="translate(-300,520) scale(1.4)"/><use href="#drift" transform="translate(860,620) scale(1.2)"/><use href="#drift" transform="translate(1300,330) scale(1.3)"/><use href="#drift" transform="translate(1500,560) scale(1.5)"/></g>
<use href="#spine" transform="translate(-260,168)"/><use href="#spine" transform="translate(-150,176) scale(.8)"/><use href="#spine" transform="translate(30,160) scale(.7)"/>
<use href="#spine" transform="translate(1180,166) scale(.9)"/><use href="#spine" transform="translate(1320,172)"/><use href="#spine" transform="translate(1450,160) scale(.8)"/>
`;

/** Falling snow, purely decorative. */
export function snowfall(): string {
  let seed = 5;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let s = '';
  for (let i = 0; i < 22; i += 1) {
    const x = Math.round(-300 + rnd() * 1900);
    const dur = (9 + rnd() * 9).toFixed(1);
    const del = (-rnd() * 18).toFixed(1);
    const r = (1.6 + rnd() * 2.6).toFixed(1);
    s += `<circle class="flake" cx="${x}" cy="${Math.round(-60 + rnd() * 40)}" r="${r}" fill="#fff" opacity=".9" style="animation-duration:${dur}s;animation-delay:${del}s"/>`;
  }
  return s;
}
