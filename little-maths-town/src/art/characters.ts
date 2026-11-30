import { PAL } from '../content/colours';

const INK = PAL.ink;
const FUR = '#EADFCB';
const FUR_D = '#D8C8AC';
const PINK = '#F2A7A0';
const MOSS = '#6F9A55';
const MOSS_D = '#4F7A3F';

/**
 * Pip: small felt rabbit, round body, two tall ears, moss-green satchel, simple black eyes.
 * Drawn in a 200 x 290 box, feet at y = 280. Poses are CSS classes on the root (.pose-*).
 */
export function pipSvg(): string {
  return `
<g class="pip" filter="url(#felt)">
  <ellipse cx="100" cy="282" rx="66" ry="10" fill="${INK}" opacity=".14"/>
  <g class="pip-all">
    <g class="pip-ear pip-ear-l">
      <path d="M72 96 C50 40 54 -6 76 -8 C98 -6 100 44 92 96Z" fill="${FUR}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M76 84 C64 44 66 10 77 8 C88 10 88 46 85 84Z" fill="${PINK}"/>
    </g>
    <g class="pip-ear pip-ear-r">
      <path d="M108 96 C104 44 112 -2 132 2 C152 8 140 54 126 98Z" fill="${FUR}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M114 86 C112 50 118 18 130 18 C140 22 134 56 124 88Z" fill="${PINK}"/>
    </g>
    <g class="pip-arm pip-arm-l">
      <path d="M56 178 C34 190 26 212 34 226" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round"/>
      <path d="M56 178 C34 190 26 212 34 226" fill="none" stroke="${FUR}" stroke-width="16" stroke-linecap="round"/>
    </g>
    <path d="M100 128 C152 128 172 178 170 220 C168 262 140 280 100 280 C60 280 32 262 30 220 C28 178 48 128 100 128Z" fill="${FUR}" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="100" cy="226" rx="42" ry="40" fill="#FFF6E6"/>
    <ellipse cx="66" cy="278" rx="26" ry="12" fill="${FUR_D}" stroke="${INK}" stroke-width="4.5"/>
    <ellipse cx="134" cy="278" rx="26" ry="12" fill="${FUR_D}" stroke="${INK}" stroke-width="4.5"/>
    <path d="M58 150 L150 248" stroke="${MOSS_D}" stroke-width="11" stroke-linecap="round"/>
    <g class="pip-satchel">
      <rect x="126" y="226" width="58" height="46" rx="12" fill="${MOSS}" stroke="${INK}" stroke-width="5"/>
      <path d="M126 240 Q155 258 184 240 L184 236 Q184 226 172 226 L138 226 Q126 226 126 236Z" fill="${MOSS_D}" stroke="${INK}" stroke-width="4"/>
      <circle cx="155" cy="250" r="5" fill="${PAL.marigold}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M134 230 l6 -14 M144 228 l3 -16" stroke="${PAL.woodDark}" stroke-width="5" stroke-linecap="round"/>
    </g>
    <g class="pip-head">
      <ellipse cx="100" cy="116" rx="62" ry="52" fill="${FUR}" stroke="${INK}" stroke-width="5"/>
      <g class="pip-eyes">
        <g class="pip-eyes-open">
          <ellipse cx="78" cy="112" rx="7" ry="9" fill="${INK}"/><ellipse cx="122" cy="112" rx="7" ry="9" fill="${INK}"/>
          <circle cx="80.5" cy="108.5" r="2.4" fill="#fff"/><circle cx="124.5" cy="108.5" r="2.4" fill="#fff"/>
        </g>
        <g class="pip-eyes-happy" opacity="0">
          <path d="M70 114 Q78 104 86 114 M114 114 Q122 104 130 114" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        </g>
      </g>
      <ellipse cx="64" cy="130" rx="11" ry="7" fill="${PINK}" opacity=".75"/>
      <ellipse cx="136" cy="130" rx="11" ry="7" fill="${PINK}" opacity=".75"/>
      <path d="M94 124 Q100 130 106 124 Q100 119 94 124Z" fill="${PAL.tomato}" stroke="${INK}" stroke-width="2"/>
      <g class="pip-mouth">
        <path class="pip-mouth-smile" d="M100 128 V134 M90 136 Q95 141 100 134 Q105 141 110 136" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
        <ellipse class="pip-mouth-open" cx="100" cy="138" rx="6" ry="5" fill="${INK}" opacity="0"/>
      </g>
    </g>
    <g class="pip-arm pip-arm-r">
      <path d="M146 176 C168 186 176 206 168 222" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round"/>
      <path d="M146 176 C168 186 176 206 168 222" fill="none" stroke="${FUR}" stroke-width="16" stroke-linecap="round"/>
    </g>
  </g>
</g>`;
}

/** Duck resident (pond), 160 x 150 box. */
export function duckSvg(): string {
  return `<g class="resident duck" filter="url(#felt)">
  <ellipse cx="80" cy="144" rx="60" ry="7" fill="${INK}" opacity=".14"/>
  <path d="M30 100 C30 70 60 66 84 76 C100 50 140 46 146 86 C150 120 120 140 82 140 C50 140 30 128 30 100Z" fill="#FFF8EC" stroke="${INK}" stroke-width="5"/>
  <circle cx="112" cy="58" r="30" fill="#FFF8EC" stroke="${INK}" stroke-width="5"/>
  <path d="M138 58 Q160 60 158 70 Q146 76 134 70Z" fill="${PAL.marigold}" stroke="${INK}" stroke-width="4"/>
  <circle cx="118" cy="52" r="5" fill="${INK}"/><circle cx="119.5" cy="50.5" r="1.6" fill="#fff"/>
  <path d="M52 100 Q74 84 96 104" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M86 28 q-6 -16 8 -18 q-2 10 4 16" fill="${PAL.tomato}" stroke="${INK}" stroke-width="3"/>
</g>`;
}

/** Hedgehog resident (workshop). */
export function hedgehogSvg(): string {
  let spikes = '';
  for (let i = 0; i < 9; i++) {
    const a = (-170 + i * 18) * (Math.PI / 180);
    const x = 70 + Math.cos(a) * 58, y = 95 + Math.sin(a) * 50;
    const x2 = 70 + Math.cos(a) * 84, y2 = 95 + Math.sin(a) * 74;
    spikes += `<path d="M${x - 8} ${y} L${x2} ${y2} L${x + 8} ${y + 4}Z" fill="#8a6a4a" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
  }
  return `<g class="resident hedgehog" filter="url(#felt)">
  <ellipse cx="80" cy="146" rx="62" ry="7" fill="${INK}" opacity=".14"/>
  ${spikes}
  <path d="M14 112 C14 70 50 50 86 54 C126 58 150 86 150 112 C150 136 120 144 80 144 C40 144 14 136 14 112Z" fill="#A67C52" stroke="${INK}" stroke-width="5"/>
  <path d="M100 70 C132 70 158 96 156 120 C150 140 112 144 96 132 C86 112 88 84 100 70Z" fill="#F3DFC1" stroke="${INK}" stroke-width="5"/>
  <circle cx="158" cy="118" r="7" fill="${INK}"/>
  <circle cx="124" cy="100" r="5" fill="${INK}"/><circle cx="125.5" cy="98.5" r="1.6" fill="#fff"/>
  <ellipse cx="128" cy="118" rx="8" ry="5" fill="#F2A7A0" opacity=".8"/>
  <path d="M60 60 l10 -20 l10 18" fill="none" stroke="${PAL.leaf}" stroke-width="0"/>
</g>`;
}

/** Bird resident (festival). */
export function birdSvg(): string {
  return `<g class="resident bird" filter="url(#felt)">
  <ellipse cx="80" cy="146" rx="50" ry="7" fill="${INK}" opacity=".14"/>
  <path d="M70 136 L66 146 M92 136 L96 146" stroke="${PAL.marigold}" stroke-width="5" stroke-linecap="round"/>
  <path d="M30 96 C26 56 60 34 90 40 C124 46 140 76 132 104 C124 132 96 140 70 136 C46 132 32 118 30 96Z" fill="${PAL.sky}" stroke="${INK}" stroke-width="5"/>
  <path d="M40 104 Q70 86 96 110 Q70 128 40 104Z" fill="#6aaec0" stroke="${INK}" stroke-width="4"/>
  <path d="M130 70 L152 78 L130 88Z" fill="${PAL.marigold}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="110" cy="66" r="6" fill="${INK}"/><circle cx="112" cy="64" r="2" fill="#fff"/>
  <ellipse cx="110" cy="86" rx="9" ry="5" fill="#F2A7A0" opacity=".8"/>
  <path d="M78 40 q-4 -18 10 -20 q0 10 2 18" fill="${PAL.tomato}" stroke="${INK}" stroke-width="3"/>
</g>`;
}

/** Felt hand pointer for demonstrations. Fingertip at (0,0). */
export function handSvg(): string {
  return `<g class="hand-art" filter="url(#shadow)">
  <path d="M-6 2 C-12 -2 -12 -14 -4 -16 C4 -18 8 -10 10 -2 L18 34 C30 30 42 34 46 44 C58 42 66 50 66 60 C76 60 82 70 80 82 L76 112 C72 134 54 148 32 148 C6 148 -12 132 -18 112 L-30 74 C-34 62 -22 54 -12 62 L0 74 Z"
    fill="#FFF3E2" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M18 34 L24 60 M46 44 L48 66 M66 60 L64 78" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M-6 148 C10 168 50 170 70 150 L68 176 L-2 176Z" fill="${MOSS}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
</g>`;
}
