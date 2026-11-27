/**
 * The cast, hand-drawn as inline SVG in a 200×200 box with their feet near the
 * bottom edge.
 *
 * Each drawing holds every expression it can make. Parts tagged `m m-<mood>`
 * are only shown while the root's `data-mood` matches, so a character changes
 * expression by changing one attribute (see `setMood`). Parts that move on
 * their own (eyes, tail, tongue) carry class names the stylesheet animates.
 */

export type Mood = 'neutral' | 'happy' | 'cheeky' | 'hungry' | 'worried' | 'cheer' | 'oops';
export type CharacterId = 'farmer' | 'wolf' | 'sheep' | 'cabbage';

const INK = '#1E2330';
const SHADOW = '#22324A';
const BLUSH = '#F4A6AE';

// ---------------------------------------------------------------- farmer --

const farmer = `
<ellipse class="art-shadow" cx="100" cy="188" rx="48" ry="8" fill="${SHADOW}" opacity="0.15"/>
<g class="art-body">
  <rect x="66" y="172" width="32" height="15" rx="7.5" fill="#6B4A32"/>
  <rect x="102" y="172" width="32" height="15" rx="7.5" fill="#6B4A32"/>
  <rect x="73" y="140" width="24" height="40" rx="8" fill="#3E7CC9"/>
  <rect x="103" y="140" width="24" height="40" rx="8" fill="#3E7CC9"/>
  <g class="m m-neutral m-oops">
    <rect x="52" y="100" width="20" height="46" rx="10" transform="rotate(14 62 104)" fill="#F0705A"/>
    <rect x="128" y="100" width="20" height="46" rx="10" transform="rotate(-14 138 104)" fill="#F0705A"/>
    <circle cx="52" cy="146" r="9" fill="#F7CFA9"/>
    <circle cx="148" cy="146" r="9" fill="#F7CFA9"/>
  </g>
  <g class="m m-cheer">
    <g class="farmer-arm farmer-arm-l">
      <path d="M72 108 Q42 102 35 66" fill="none" stroke="#F0705A" stroke-width="18" stroke-linecap="round"/>
      <circle cx="34" cy="60" r="9.5" fill="#F7CFA9"/>
    </g>
    <g class="farmer-arm farmer-arm-r">
      <path d="M128 108 Q158 102 165 66" fill="none" stroke="#F0705A" stroke-width="18" stroke-linecap="round"/>
      <circle cx="166" cy="60" r="9.5" fill="#F7CFA9"/>
    </g>
  </g>
  <rect x="66" y="96" width="68" height="60" rx="20" fill="#F0705A"/>
  <rect x="70" y="138" width="60" height="20" rx="8" fill="#3E7CC9"/>
  <rect x="78" y="116" width="44" height="36" rx="6" fill="#3E7CC9"/>
  <path d="M82 118 L78 99 M118 118 L122 99" fill="none" stroke="#3E7CC9" stroke-width="8" stroke-linecap="round"/>
  <circle cx="83" cy="121" r="3.5" fill="#FFD96A"/>
  <circle cx="117" cy="121" r="3.5" fill="#FFD96A"/>
  <rect x="90" y="129" width="20" height="14" rx="4" fill="#3470B8"/>
  <g class="art-head">
    <circle cx="68" cy="70" r="7" fill="#F7CFA9"/>
    <circle cx="132" cy="70" r="7" fill="#F7CFA9"/>
    <circle cx="100" cy="66" r="32" fill="#F7CFA9"/>
    <circle cx="79" cy="82" r="6" fill="${BLUSH}" opacity="0.65"/>
    <circle cx="121" cy="82" r="6" fill="${BLUSH}" opacity="0.65"/>
    <g class="m m-neutral m-oops">
      <g class="blink">
        <circle cx="88" cy="72" r="4" fill="${INK}"/>
        <circle cx="112" cy="72" r="4" fill="${INK}"/>
      </g>
    </g>
    <path class="m m-neutral" d="M90 84 Q100 93 110 84" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <g class="m m-oops">
      <path d="M82 63 Q88 59 94 62 M106 62 Q112 59 118 63" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="100" cy="87" rx="4.5" ry="5.5" fill="#7A2E2E"/>
    </g>
    <g class="m m-cheer">
      <path d="M82 75 Q88 66 94 75" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M106 75 Q112 66 118 75" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M89 82 Q100 98 111 82 Z" fill="#7A2E2E" stroke="#7A2E2E" stroke-width="2" stroke-linejoin="round"/>
    </g>
    <ellipse cx="100" cy="46" rx="56" ry="11" fill="#E9BC45"/>
    <path d="M70 46 C70 4 130 4 130 46 Z" fill="#F6CF57"/>
    <path d="M70.4 36 C86 43 114 43 129.6 36 L130 46 C114 52 86 52 70 46 Z" fill="#E2574C"/>
  </g>
</g>`;

// ------------------------------------------------------------------ wolf --

const wolf = `
<ellipse class="art-shadow" cx="100" cy="187" rx="58" ry="8" fill="${SHADOW}" opacity="0.15"/>
<g class="art-body">
  <g class="m m-neutral m-happy">
    <g class="wolf-tail">
      <path d="M70 178 C34 188 10 160 20 128 C22 120 31 120 33 128 C36 146 50 156 72 154 Z" fill="#6E7A8E"/>
      <ellipse cx="26.5" cy="131" rx="6.5" ry="9" fill="#E9EDF3"/>
    </g>
  </g>
  <path class="m m-cheeky" d="M70 182 C40 192 14 178 16 152 C28 165 46 167 70 160 Z" fill="#6E7A8E"/>
  <path d="M62 186 C52 150 64 110 100 108 C136 110 148 150 138 186 Z" fill="#8A96A8"/>
  <path d="M82 186 C76 160 84 136 100 134 C116 136 124 160 118 186 Z" fill="#E9EDF3"/>
  <ellipse cx="80" cy="182" rx="15" ry="8" fill="#6E7A8E"/>
  <ellipse cx="120" cy="182" rx="15" ry="8" fill="#6E7A8E"/>
  <g class="m m-cheeky">
    <path d="M72 146 Q46 150 26 128" fill="none" stroke="#8A96A8" stroke-width="13" stroke-linecap="round"/>
    <path d="M128 146 Q154 150 174 128" fill="none" stroke="#8A96A8" stroke-width="13" stroke-linecap="round"/>
    <g class="wolf-napkin">
      <path d="M74 118 Q100 134 126 118 L120 160 Q100 170 80 160 Z" fill="#FFFFFF"/>
      <path d="M80 141 Q100 151 120 141 M82 152 Q100 161 118 152" fill="none" stroke="#7CCBF2" stroke-width="3" stroke-linecap="round"/>
    </g>
  </g>
  <g class="art-head">
    <path d="M52 62 L46 10 L94 38 Z" fill="#6E7A8E" stroke="#6E7A8E" stroke-width="5" stroke-linejoin="round"/>
    <path d="M148 62 L154 10 L106 38 Z" fill="#6E7A8E" stroke="#6E7A8E" stroke-width="5" stroke-linejoin="round"/>
    <path d="M60 50 L56 26 L80 40 Z" fill="${BLUSH}"/>
    <path d="M140 50 L144 26 L120 40 Z" fill="${BLUSH}"/>
    <path d="M50 78 L28 102 L62 108 Z" fill="#8A96A8" stroke="#8A96A8" stroke-width="4" stroke-linejoin="round"/>
    <path d="M150 78 L172 102 L138 108 Z" fill="#8A96A8" stroke="#8A96A8" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="100" cy="78" rx="56" ry="46" fill="#8A96A8"/>
    <ellipse cx="100" cy="99" rx="34" ry="24" fill="#E9EDF3"/>
    <g class="m m-neutral m-cheeky">
      <g class="blink">
        <ellipse cx="78" cy="68" rx="10" ry="11" fill="#FFFFFF"/>
        <ellipse cx="122" cy="68" rx="10" ry="11" fill="#FFFFFF"/>
        <g class="pupils">
          <circle cx="80" cy="70" r="5.5" fill="${INK}"/>
          <circle cx="124" cy="70" r="5.5" fill="${INK}"/>
          <circle cx="82" cy="68" r="1.8" fill="#FFFFFF"/>
          <circle cx="126" cy="68" r="1.8" fill="#FFFFFF"/>
        </g>
      </g>
    </g>
    <g class="m m-neutral">
      <path d="M66 53 Q77 46 89 53" fill="none" stroke="#566176" stroke-width="4" stroke-linecap="round"/>
      <path d="M112 55 L134 50" fill="none" stroke="#566176" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="m m-cheeky">
      <path d="M66 52 Q77 43 89 51" fill="none" stroke="#566176" stroke-width="4" stroke-linecap="round"/>
      <path d="M111 51 Q123 43 134 52" fill="none" stroke="#566176" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="m m-happy">
      <circle cx="60" cy="88" r="6.5" fill="${BLUSH}" opacity="0.85"/>
      <circle cx="140" cy="88" r="6.5" fill="${BLUSH}" opacity="0.85"/>
      <path d="M68 72 Q78 59 88 72" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M112 72 Q122 59 132 72" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
    </g>
    <ellipse cx="100" cy="89" rx="9" ry="6.5" fill="#2A2E3A"/>
    <g class="m m-neutral">
      <path d="M86 104 Q100 115 116 101" fill="none" stroke="#2A2E3A" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M106 108 L110 116 L113 106 Z" fill="#FFFFFF" stroke="#2A2E3A" stroke-width="1.4" stroke-linejoin="round"/>
    </g>
    <g class="m m-cheeky">
      <path d="M84 102 Q100 122 118 100 Q100 109 84 102 Z" fill="#2A2E3A" stroke="#2A2E3A" stroke-width="2.4" stroke-linejoin="round"/>
      <path class="wolf-tongue" d="M100 109 C99 125 115 127 115 110 Z" fill="${BLUSH}" stroke="#E07F8B" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M89 105 L92 112 L95 107 Z" fill="#FFFFFF"/>
    </g>
    <g class="m m-happy">
      <path d="M84 101 Q100 124 116 101 Z" fill="#7A2E2E" stroke="#7A2E2E" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M93 108 Q100 114 107 108 Q100 105 93 108 Z" fill="${BLUSH}"/>
    </g>
  </g>
  <g class="m m-cheeky">
    <g class="wolf-fork">
      <path d="M24 126 V90 M15 90 V74 M24 90 V72 M33 90 V74 M15 90 H33" fill="none" stroke="#5F6B7D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="25" cy="128" r="8.5" fill="#DCE2EA"/>
    </g>
    <g class="wolf-knife">
      <path d="M176 126 V102" fill="none" stroke="#5F6B7D" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M171 104 H181 V72 Q171 80 171 104 Z" fill="#E9EDF3" stroke="#5F6B7D" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="175" cy="128" r="8.5" fill="#DCE2EA"/>
    </g>
  </g>
</g>`;

// ----------------------------------------------------------------- sheep --

const sheep = `
<ellipse class="art-shadow" cx="98" cy="187" rx="60" ry="8" fill="${SHADOW}" opacity="0.15"/>
<g class="art-body">
  <rect x="60" y="146" width="13" height="40" rx="6.5" fill="#4B4B5A"/>
  <rect x="80" y="150" width="13" height="36" rx="6.5" fill="#3D3D4A"/>
  <rect x="106" y="150" width="13" height="36" rx="6.5" fill="#3D3D4A"/>
  <rect x="126" y="146" width="13" height="40" rx="6.5" fill="#4B4B5A"/>
  <g class="sheep-tail">
    <circle cx="30" cy="116" r="12" fill="#E6E0D4"/>
    <circle cx="30" cy="112" r="12" fill="#FFFFFF"/>
  </g>
  <g fill="#E6E0D4">
    <circle cx="62" cy="122" r="32"/><circle cx="98" cy="110" r="40"/><circle cx="132" cy="124" r="30"/><circle cx="80" cy="142" r="26"/><circle cx="116" cy="144" r="26"/>
  </g>
  <g fill="#FFFFFF">
    <circle cx="62" cy="116" r="32"/><circle cx="98" cy="104" r="40"/><circle cx="132" cy="118" r="30"/><circle cx="80" cy="136" r="26"/><circle cx="116" cy="138" r="26"/><circle cx="78" cy="88" r="22"/><circle cx="112" cy="84" r="22"/>
  </g>
  <g class="art-head">
    <g class="m m-neutral">
      <ellipse cx="124" cy="86" rx="13" ry="7" transform="rotate(-20 124 86)" fill="#4B4B5A"/>
      <ellipse cx="176" cy="86" rx="13" ry="7" transform="rotate(20 176 86)" fill="#4B4B5A"/>
    </g>
    <g class="m m-worried">
      <ellipse cx="124" cy="88" rx="13" ry="7" transform="rotate(-38 124 88)" fill="#4B4B5A"/>
      <ellipse cx="176" cy="88" rx="13" ry="7" transform="rotate(38 176 88)" fill="#4B4B5A"/>
    </g>
    <g class="m m-hungry m-happy">
      <ellipse cx="124" cy="84" rx="13" ry="7" transform="rotate(-8 124 84)" fill="#4B4B5A"/>
      <ellipse cx="176" cy="84" rx="13" ry="7" transform="rotate(8 176 84)" fill="#4B4B5A"/>
    </g>
    <ellipse cx="150" cy="94" rx="27" ry="31" fill="#4B4B5A"/>
    <circle cx="138" cy="66" r="12" fill="#FFFFFF"/><circle cx="152" cy="60" r="13" fill="#FFFFFF"/><circle cx="165" cy="67" r="11" fill="#FFFFFF"/>
    <g class="m m-neutral">
      <g class="blink">
        <circle cx="141" cy="92" r="7.5" fill="#FFFFFF"/><circle cx="160" cy="92" r="7.5" fill="#FFFFFF"/>
        <circle cx="142.5" cy="93" r="3.8" fill="${INK}"/><circle cx="161.5" cy="93" r="3.8" fill="${INK}"/>
      </g>
      <ellipse cx="150.5" cy="108" rx="6" ry="4" fill="${BLUSH}"/>
      <path d="M145 114 Q150.5 119 156 114" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    </g>
    <g class="m m-worried">
      <circle cx="141" cy="93" r="9" fill="#FFFFFF"/><circle cx="160" cy="93" r="9" fill="#FFFFFF"/>
      <circle cx="137" cy="93" r="3" fill="${INK}"/><circle cx="156" cy="93" r="3" fill="${INK}"/>
      <path d="M132 81 L145 77" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M156 77 L169 81" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="150.5" cy="109" rx="6" ry="4" fill="${BLUSH}"/>
      <path d="M144 117 q3.2 -4 6.5 0 t6.5 0" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      <path class="sweat" d="M118 46 C111 57 111 64 118 64 C125 64 125 57 118 46 Z" fill="#7CCBF2"/>
    </g>
    <g class="m m-hungry">
      <circle cx="141" cy="92" r="8" fill="#FFFFFF"/><circle cx="160" cy="92" r="8" fill="#FFFFFF"/>
      <circle cx="144" cy="95" r="4" fill="${INK}"/><circle cx="163" cy="95" r="4" fill="${INK}"/>
      <ellipse cx="150.5" cy="108" rx="6" ry="4" fill="${BLUSH}"/>
      <path d="M143 113 Q150.5 121 158 113" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      <path class="sheep-tongue" d="M148 117 C148 128 158 128 157 116 Z" fill="${BLUSH}"/>
      <path class="sparkle" d="M186 48 L188.5 55.5 L196 58 L188.5 60.5 L186 68 L183.5 60.5 L176 58 L183.5 55.5 Z" fill="#FFD96A"/>
    </g>
    <g class="m m-happy">
      <circle cx="132" cy="103" r="4.5" fill="${BLUSH}" opacity="0.6"/>
      <circle cx="169" cy="103" r="4.5" fill="${BLUSH}" opacity="0.6"/>
      <path d="M134.5 94 Q141 85 147.5 94" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M153.5 94 Q160 85 166.5 94" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/>
      <ellipse cx="150.5" cy="107" rx="6" ry="4" fill="${BLUSH}"/>
      <path d="M143 113 Q150.5 122 158 113" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
    </g>
  </g>
</g>`;

// --------------------------------------------------------------- cabbage --

const cabbage = `
<ellipse class="art-shadow" cx="100" cy="186" rx="62" ry="9" fill="${SHADOW}" opacity="0.15"/>
<g class="art-body">
  <path d="M100 186 C40 198 10 150 28 94 C62 104 96 136 100 186 Z" fill="#2F7F4F"/>
  <path d="M100 186 C160 198 190 150 172 94 C138 104 104 136 100 186 Z" fill="#2F7F4F"/>
  <path d="M84 174 C58 162 42 136 34 106" fill="none" stroke="#56B065" stroke-width="3" stroke-linecap="round"/>
  <path d="M116 174 C142 162 158 136 166 106" fill="none" stroke="#56B065" stroke-width="3" stroke-linecap="round"/>
  <circle cx="100" cy="122" r="56" fill="#4FA85A"/>
  <path d="M156 122 C156 152 132 176 100 178 C130 166 146 146 148 104 C153 109 156 115 156 122 Z" fill="#3F9450"/>
  <path d="M44 122 C46 72 110 46 144 88 C116 70 72 82 60 152 C50 144 44 134 44 122 Z" fill="#C8EE9C"/>
  <path d="M56 134 C64 100 92 78 126 80" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
  <path d="M66 110 C74 106 82 107 88 112 M82 93 C90 91 97 94 101 100" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>
  <path d="M94 68 C86 52 106 46 112 60 C110 65 102 68 94 68 Z" fill="#3F9450"/>
  <g class="art-head">
    <g class="m m-neutral">
      <circle cx="76" cy="139" r="6.5" fill="#F6B2A6" opacity="0.9"/>
      <circle cx="132" cy="139" r="6.5" fill="#F6B2A6" opacity="0.9"/>
      <g class="blink">
        <ellipse cx="88" cy="126" rx="5" ry="6" fill="${INK}"/>
        <ellipse cx="120" cy="126" rx="5" ry="6" fill="${INK}"/>
        <circle cx="89.6" cy="124" r="1.8" fill="#FFFFFF"/>
        <circle cx="121.6" cy="124" r="1.8" fill="#FFFFFF"/>
      </g>
      <path d="M97 138 Q104 146 111 138" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    </g>
    <g class="m m-worried">
      <ellipse cx="88" cy="127" rx="7.5" ry="8.5" fill="#FFFFFF"/>
      <ellipse cx="120" cy="127" rx="7.5" ry="8.5" fill="#FFFFFF"/>
      <circle cx="90.5" cy="124.5" r="3" fill="${INK}"/>
      <circle cx="122.5" cy="124.5" r="3" fill="${INK}"/>
      <path d="M79 114 L94 110" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <path d="M114 110 L129 114" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="104" cy="145" rx="4" ry="5" fill="#1F5A36"/>
      <path class="sweat" d="M152 70 C145 81 145 88 152 88 C159 88 159 81 152 70 Z" fill="#7CCBF2"/>
    </g>
    <g class="m m-happy">
      <circle cx="76" cy="139" r="6.5" fill="#F6B2A6" opacity="0.9"/>
      <circle cx="132" cy="139" r="6.5" fill="#F6B2A6" opacity="0.9"/>
      <path d="M81 129 Q88 119 95 129" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M113 129 Q120 119 127 129" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M95 137 Q104 152 113 137 Z" fill="#1F5A36" stroke="#1F5A36" stroke-width="2" stroke-linejoin="round"/>
    </g>
  </g>
</g>`;

const DRAWINGS: Record<CharacterId, string> = { farmer, wolf, sheep, cabbage };

/**
 * Inline SVG markup for a character, showing the given expression.
 * `attrs` is for placing the drawing inside a larger SVG (x, y, width, height).
 */
export function characterSvg(id: CharacterId, mood: Mood = 'neutral', attrs = ''): string {
  return `<svg class="art art-${id}" data-mood="${mood}" viewBox="0 0 200 200" ${attrs} aria-hidden="true" focusable="false">${DRAWINGS[id]}</svg>`;
}

/** Switches the expression of a drawing that is already on the page. */
export function setMood(host: Element, mood: Mood): void {
  const art = host.matches('svg.art') ? host : host.querySelector('svg.art');
  art?.setAttribute('data-mood', mood);
}
