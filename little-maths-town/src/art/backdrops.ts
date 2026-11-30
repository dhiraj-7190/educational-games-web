import { PAL } from '../content/colours';
import type { ZoneId } from '../content/types';

const I = PAL.ink;

const cloud = (x: number, y: number, s: number) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-60 20 C-80 20 -84 -6 -62 -10 C-60 -34 -26 -40 -14 -22 C-4 -44 34 -44 40 -16 C64 -20 74 8 54 20Z" fill="#FFFDF6" stroke="${I}" stroke-width="3" opacity=".95"/>`;

const tuft = (x: number, y: number, s: number, c = PAL.leafDark) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-30 0 C-28 -30 -18 -50 -10 -60 C-10 -40 -6 -24 0 -8 C2 -40 10 -64 22 -74 C18 -44 16 -24 18 -6 C24 -26 34 -40 44 -44 C38 -26 34 -10 34 0Z" fill="${c}" stroke="${I}" stroke-width="3"/>`;

function garden() {
  return `
  <rect width="1280" height="720" fill="url(#skyFade)"/>
  <circle cx="1120" cy="150" r="44" fill="${PAL.marigold}" stroke="${I}" stroke-width="4" filter="url(#rough)"/>
  ${cloud(380, 150, 1)}${cloud(860, 110, 0.8)}
  <g filter="url(#paper)">
    <path d="M0 360 C200 300 360 330 520 350 C700 372 860 300 1040 320 C1160 332 1230 350 1280 340 V720 H0Z" fill="#B5D69F" stroke="${I}" stroke-width="3"/>
    <path d="M0 430 C180 400 300 420 480 436 C700 452 900 400 1100 414 C1200 420 1250 430 1280 426 V720 H0Z" fill="#9DCB8B" stroke="${I}" stroke-width="3"/>
    <path d="M0 520 C300 500 600 512 900 506 C1080 502 1200 510 1280 506 V720 H0Z" fill="#D7E9B4" stroke="${I}" stroke-width="3"/>
  </g>
  <g filter="url(#paper)">
    <path d="M60 520 V330 C60 270 210 270 210 330 V520" fill="none" stroke="${PAL.woodDark}" stroke-width="16" stroke-linecap="round"/>
    <path d="M44 330 C60 250 210 250 226 330" fill="none" stroke="${PAL.leafDark}" stroke-width="22" stroke-linecap="round"/>
    <path d="M1180 720 C1170 640 1230 600 1280 600 V720Z" fill="#8a5a3c" stroke="${I}" stroke-width="3"/>
    ${tuft(1215, 620, 1.2)}${tuft(1260, 640, 0.9, PAL.leaf)}
  </g>`;
}

function lane() {
  return `
  <rect width="1280" height="720" fill="url(#duskFade)"/>
  <circle cx="1100" cy="160" r="40" fill="#FFF3D9" stroke="${I}" stroke-width="4" filter="url(#rough)"/>
  <g filter="url(#paper)">
    <path d="M0 380 L0 300 L60 300 L60 250 L130 210 L200 250 L200 300 L300 300 L300 270 L380 230 L460 270 L460 330 L560 330 L560 280 L640 240 L720 280 L720 320 L860 320 L860 260 L940 220 L1020 260 L1020 310 L1140 310 L1140 270 L1210 240 L1280 270 V400 H0Z" fill="#9C8FC4" stroke="${I}" stroke-width="3" opacity=".75"/>
    <path d="M0 440 C220 420 400 446 640 438 C880 430 1060 420 1280 436 V720 H0Z" fill="#E9CFA9" stroke="${I}" stroke-width="3"/>
    <path d="M330 440 C420 330 860 330 950 440" fill="none" stroke="${PAL.woodDark}" stroke-width="22" stroke-linecap="round"/>
    <path d="M330 440 C420 350 860 350 950 440" fill="none" stroke="${PAL.wood}" stroke-width="10" stroke-linecap="round"/>
  </g>
  <path d="M-20 70 C200 140 420 120 640 90" fill="none" stroke="${I}" stroke-width="3"/>
  <path d="M1300 70 C1100 140 900 120 700 96" fill="none" stroke="${I}" stroke-width="3"/>
  <g filter="url(#glow)" opacity=".85">
    <ellipse cx="60" cy="98" rx="16" ry="20" fill="${PAL.marigold}" stroke="${I}" stroke-width="3"/>
    <ellipse cx="1220" cy="98" rx="16" ry="20" fill="${PAL.tomato}" stroke="${I}" stroke-width="3"/>
  </g>
  <path d="M0 600 C300 580 900 610 1280 590" fill="none" stroke="#d7b98e" stroke-width="5" opacity=".6"/>`;
}

function pond() {
  return `
  <rect width="1280" height="720" fill="url(#skyFade)"/>
  ${cloud(520, 130, 0.9)}${cloud(1000, 170, 0.7)}
  <g filter="url(#paper)">
    <path d="M0 340 C240 290 420 320 640 330 C860 340 1040 290 1280 320 V720 H0Z" fill="#A9D19A" stroke="${I}" stroke-width="3"/>
    <path d="M0 470 C300 440 600 452 900 446 C1080 442 1200 450 1280 448 V720 H0Z" fill="#C7E2A6" stroke="${I}" stroke-width="3"/>
    <ellipse cx="720" cy="590" rx="560" ry="120" fill="#8CC7D6" stroke="${I}" stroke-width="4"/>
    <path d="M360 590 q40 -10 80 0 M900 610 q40 -10 80 0 M640 650 q40 -10 80 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
  </g>
  <g filter="url(#paper)">
    <path d="M40 470 C30 380 60 280 120 230 C150 280 170 380 150 470Z" fill="#7FB07A" stroke="${I}" stroke-width="3"/>
    <rect x="86" y="420" width="22" height="70" fill="${PAL.woodDark}" stroke="${I}" stroke-width="3"/>
    ${tuft(1220, 560, 1.3)}${tuft(1250, 590, 1, PAL.leaf)}
    <path d="M1100 720 L1180 640 L1280 650 L1280 720Z" fill="url(#gingham)" stroke="${I}" stroke-width="3"/>
  </g>`;
}

function workshop() {
  let planks = '';
  for (let x = 0; x < 1280; x += 128) planks += `<rect x="${x}" y="0" width="128" height="560" fill="${x % 256 ? '#E7C9A0' : '#E2C196'}"/><path d="M${x} 0 V560" stroke="#c9a678" stroke-width="3"/>`;
  return `
  ${planks}
  <g filter="url(#paper)">
    <rect x="1040" y="130" width="200" height="150" rx="10" fill="#bfe1ea" stroke="${I}" stroke-width="5"/>
    <path d="M1140 130 V280 M1040 205 H1240" stroke="${PAL.woodDark}" stroke-width="8"/>
    <path d="M1040 290 H1240" stroke="${PAL.woodDark}" stroke-width="12" stroke-linecap="round"/>
  </g>
  <g opacity=".5" filter="url(#roughSoft)">
    <path d="M70 150 l26 0 l0 70 l-26 0z M60 140 h46 v14 h-46z" fill="#b48a5d"/>
    <circle cx="150" cy="190" r="24" fill="none" stroke="#b48a5d" stroke-width="10"/>
  </g>
  <g filter="url(#paper)">
    <path d="M0 560 H1280 V720 H0Z" fill="url(#woodGrain)" stroke="${I}" stroke-width="4"/>
    <path d="M0 560 H1280" stroke="${PAL.woodDark}" stroke-width="10"/>
  </g>`;
}

function hill() {
  return `
  <rect width="1280" height="720" fill="url(#skyFade)"/>
  <circle cx="1130" cy="140" r="48" fill="${PAL.marigold}" stroke="${I}" stroke-width="4" filter="url(#rough)"/>
  ${cloud(300, 120, 0.8)}${cloud(780, 160, 1)}
  <g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8">
    <path d="M240 260 q60 -30 120 0 t110 -10"/><path d="M900 290 q50 -26 100 0 t90 -6"/>
  </g>
  <g filter="url(#paper)">
    <path d="M0 470 C200 330 520 300 760 360 C960 410 1120 380 1280 340 V720 H0Z" fill="#9CCC8A" stroke="${I}" stroke-width="3"/>
    <path d="M0 560 C300 520 600 540 900 530 C1100 524 1220 530 1280 528 V720 H0Z" fill="#B9DB9C" stroke="${I}" stroke-width="3"/>
  </g>
  <g transform="translate(1180 250) rotate(12)" filter="url(#paper)">
    <path d="M0 -36 L26 0 L0 40 L-26 0Z" fill="${PAL.tomato}" stroke="${I}" stroke-width="3"/>
    <path d="M0 40 C-10 70 20 90 0 120" fill="none" stroke="${I}" stroke-width="2"/>
  </g>`;
}

function square() {
  return `
  <rect width="1280" height="720" fill="url(#skyFade)"/>
  ${cloud(640, 110, 0.8)}
  <g filter="url(#paper)">
    <path d="M0 420 V250 L90 180 L180 250 V420Z" fill="#F4C7B8" stroke="${I}" stroke-width="3"/>
    <path d="M160 420 V230 L270 150 L380 230 V420Z" fill="#FBE3A6" stroke="${I}" stroke-width="3"/>
    <path d="M900 420 V240 L1010 160 L1120 240 V420Z" fill="#CFE3EE" stroke="${I}" stroke-width="3"/>
    <path d="M1100 420 V260 L1190 190 L1280 260 V420Z" fill="#D9CDEF" stroke="${I}" stroke-width="3"/>
    <path d="M0 440 C300 420 900 430 1280 436 V720 H0Z" fill="#EBD6B3" stroke="${I}" stroke-width="3"/>
  </g>
  <path d="M-10 60 Q320 140 640 70 Q960 140 1290 60" fill="none" stroke="${I}" stroke-width="3"/>
  <g opacity=".55" filter="url(#roughSoft)">
    <path d="M30 74 l36 10 l-24 30z" fill="${PAL.tomato}"/><path d="M1210 74 l36 -6 l-10 36z" fill="${PAL.sky}"/>
  </g>
  <g filter="url(#paper)">
    <path d="M1160 720 V560 H1280 V720Z" fill="url(#woodGrain)" stroke="${I}" stroke-width="3"/>
    <path d="M1140 560 H1280 L1280 500 H1160Z" fill="url(#stripes)" stroke="${I}" stroke-width="3"/>
  </g>`;
}

const BUILDERS: Record<ZoneId, () => string> = { garden, lane, pond, workshop, hill, square };

export function backdropSvg(zone: ZoneId): string {
  return `${BUILDERS[zone]()}<rect width="1280" height="720" fill="url(#vignette)" pointer-events="none"/>`;
}
