import type { ZoneId } from '../content/types';
import { duckSvg, hedgehogSvg, birdSvg } from './characters';
import { ITEM_ART } from './createScenes';

const I = '#293C36';
const S = `stroke="${I}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

export const LANDMARKS: Record<ZoneId, { x: number; y: number; slots: [number, number][] }> = {
  garden: { x: 230, y: 545, slots: [[-120, -20], [-60, 70], [80, 70], [130, -10], [0, -110]] },
  lane: { x: 560, y: 560, slots: [[-120, 40], [-60, -90], [80, -95], [130, 30], [0, 95]] },
  pond: { x: 930, y: 585, slots: [[-160, 10], [-90, -70], [120, -70], [180, 10], [10, 95]] },
  workshop: { x: 1085, y: 345, slots: [[-120, 40], [-110, -60], [110, -70], [120, 70], [0, 120]] },
  hill: { x: 720, y: 270, slots: [[-140, 20], [-80, -80], [90, -90], [150, 20], [0, 100]] },
  square: { x: 330, y: 250, slots: [[-140, 40], [-110, -70], [110, -80], [150, 40], [10, 120]] },
};

export const PATH_D = 'M120 700 C160 620 200 600 260 640 C360 700 470 660 560 640 C700 610 760 680 900 660 C1040 640 1120 520 1100 440 C1080 360 960 330 860 330 C760 330 700 380 600 350 C500 320 470 250 400 230 C330 210 260 200 200 150';

/** Landmark art (about 220 px), drawn at the origin. */
export function landmarkSvg(zone: ZoneId, open: boolean): string {
  const sleep = open ? '' : ' opacity=".55" filter="url(#roughSoft)"';
  switch (zone) {
    case 'garden':
      return `<g${sleep}><ellipse cx="0" cy="30" rx="130" ry="50" fill="#9fd18d" ${S}/>
        <rect x="-40" y="-70" width="80" height="80" fill="#F6E4BE" ${S}/><path d="M-56 -66 L0 -112 L56 -66Z" fill="#D96B55" ${S}/><rect x="-14" y="-28" width="28" height="38" fill="#C98F55" ${S}/>
        ${[-90, -60, 60, 90].map((x, i) => `<circle cx="${x}" cy="${20 + (i % 2) * 18}" r="12" fill="${['#F29BB8', '#F2BA53', '#A698CC', '#D96B55'][i]}" ${S}/>`).join('')}</g>`;
    case 'lane':
      return `<g${sleep}><path d="M-130 40 Q0 0 130 40 L130 60 Q0 20 -130 60Z" fill="#E2B27A" ${S}/>
        ${[-80, 0, 80].map((x, i) => `<g transform="translate(${x} ${-10 - (i % 2) * 20})"><rect x="-4" y="-40" width="8" height="90" fill="${I}"/><path d="M-18 -70 H18 L14 -40 H-14Z" fill="#F2BA53" ${S}/><path d="M-22 -74 H22" ${S}/><circle cx="0" cy="-56" r="6" fill="#fff" opacity=".7"/></g>`).join('')}</g>`;
    case 'pond':
      return `<g${sleep}><ellipse cx="0" cy="10" rx="150" ry="66" fill="#8CC7D6" ${S}/><ellipse cx="-50" cy="0" rx="26" ry="12" fill="#73A97B" ${S}/><ellipse cx="50" cy="26" rx="24" ry="11" fill="#73A97B" ${S}/>
        <g transform="translate(-40 -70) scale(.55)">${open ? duckSvg() : ''}</g></g>`;
    case 'workshop':
      return `<g${sleep}><rect x="-80" y="-60" width="160" height="110" fill="#C98F55" ${S}/><path d="M-96 -56 L0 -120 L96 -56Z" fill="#8E62B8" ${S}/><rect x="-24" y="-6" width="48" height="56" fill="#9A6638" ${S}/>
        <circle cx="0" cy="-74" r="16" fill="#F2BA53" ${S}/><circle cx="0" cy="-74" r="5" fill="${I}"/><rect x="-66" y="-40" width="30" height="26" fill="#BFE3EE" ${S}/><rect x="36" y="-40" width="30" height="26" fill="#BFE3EE" ${S}/>
        <g transform="translate(70 10) scale(.5)">${open ? hedgehogSvg() : ''}</g></g>`;
    case 'hill':
      return `<g${sleep}><path d="M-160 50 Q0 -120 160 50Z" fill="#9fd18d" ${S}/><path d="M0 -40 L30 -120" stroke="${I}" stroke-width="3"/>
        <path d="M30 -170 L58 -130 L30 -96 L2 -130Z" fill="#D96B55" ${S}/><path d="M30 -96 q-10 20 4 30 q-12 14 0 28" fill="none" stroke="${I}" stroke-width="3"/></g>`;
    case 'square':
      return `<g${sleep}><ellipse cx="0" cy="30" rx="140" ry="46" fill="#F6E4BE" ${S}/><path d="M-70 20 L0 -110 L70 20Z" fill="#F29BB8" ${S}/><path d="M-35 20 L0 -110 L35 20" fill="#fff" opacity=".6" ${S}/><path d="M0 -110 V-140 L24 -132 L0 -124" fill="#F2BA53" ${S}/>
        <g transform="translate(70 -40) scale(.5)">${open ? birdSvg() : ''}</g></g>`;
  }
}

/** Town reward items: small cut-paper decorations in the child's chosen colour. */
export function rewardSvg(id: string, c: string, style = 0): string {
  return `<g transform="rotate(${[0, -6, 5, -3][style % 4]})">${rewardInner(id, c)}</g>`;
}

function rewardInner(id: string, c: string): string {
  const flag = `<path d="M-30 -10 H30 L0 26Z" fill="${c}" ${S}/>`;
  switch (id) {
    case 'garden-sign':
      return `<rect x="-4" y="0" width="8" height="34" fill="#A06A3A"/><rect x="-30" y="-30" width="60" height="38" rx="8" fill="${c}" ${S}/><path d="M-16 -12 h32" ${S}/>`;
    case 'apple-tree':
      return `<rect x="-6" y="0" width="12" height="34" fill="#9A6638" ${S}/><circle cy="-18" r="32" fill="#73A97B" ${S}/><circle cx="-12" cy="-22" r="7" fill="${c}"/><circle cx="12" cy="-10" r="7" fill="${c}"/><circle cx="6" cy="-34" r="7" fill="${c}"/>`;
    case 'wagon':
      return `<rect x="-34" y="-20" width="68" height="30" rx="6" fill="${c}" ${S}/><circle cx="-20" cy="14" r="9" fill="${I}"/><circle cx="20" cy="14" r="9" fill="${I}"/>`;
    case 'garden-lantern':
    case 'lantern-string':
      return `<path d="M-40 -30 Q0 -10 40 -30" fill="none" stroke="${I}" stroke-width="3"/>${[-24, 0, 24].map((x) => `<path d="M${x - 9} -18 H${x + 9} L${x + 7} 6 H${x - 7}Z" fill="${c}" ${S}/>`).join('')}`;
    case 'circle-flowers':
      return [-18, 18].map((x) => `<path d="M${x} 10 V34" stroke="#4E8A5C" stroke-width="5"/><g transform="translate(${x} 0) scale(.42)">${ITEM_ART.flower(c)}</g>`).join('');
    case 'leaf-garland':
      return `<path d="M-40 -14 Q0 10 40 -14" fill="none" stroke="${I}" stroke-width="3"/>${[-26, 0, 26].map((x) => `<g transform="translate(${x} 0) scale(.3) rotate(80)">${ITEM_ART.leaf(c)}</g>`).join('')}`;
    case 'heart-decoration':
    case 'heart-kite':
      return `<path d="M0 26 C-40 0 -34 -34 -12 -30 C-4 -28 0 -20 0 -16 C0 -20 4 -28 12 -30 C34 -34 40 0 0 26Z" fill="${c}" ${S}/>${id === 'heart-kite' ? `<path d="M0 26 q-8 12 4 20" fill="none" stroke="${I}" stroke-width="3"/>` : ''}`;
    case 'painted-shell':
      return `<path d="M-30 20 C-34 -10 -14 -32 0 -32 C14 -32 34 -10 30 20Z" fill="${c}" ${S}/><path d="M0 -30 V18 M-16 -22 L-10 18 M16 -22 L10 18" ${S}/>`;
    case 'triangle-bunting':
    case 'parade-flag':
      return `<path d="M-40 -16 Q0 0 40 -16" fill="none" stroke="${I}" stroke-width="3"/><g transform="translate(-22 4) scale(.5)">${flag}</g><g transform="translate(0 8) scale(.5)">${flag}</g><g transform="translate(22 4) scale(.5)">${flag}</g>`;
    case 'picnic-plate':
      return `<ellipse rx="34" ry="16" fill="#fff" ${S}/><ellipse rx="22" ry="9" fill="${c}" opacity=".6"/>`;
    case 'frog-pad':
      return `<ellipse cy="12" rx="36" ry="14" fill="#73A97B" ${S}/><ellipse cy="-2" rx="18" ry="14" fill="${c}" ${S}/><circle cx="-8" cy="-14" r="6" fill="#fff" ${S}/><circle cx="8" cy="-14" r="6" fill="#fff" ${S}/>`;
    case 'bowling-pins':
      return [-18, 0, 18].map((x) => `<path d="M${x} -26 c-6 0 -6 10 -4 14 c-6 8 -6 20 0 28 h8 c6 -8 6 -20 0 -28 c2 -4 2 -14 -4 -14z" fill="#fff" ${S}/><path d="M${x - 5} -8 h10" stroke="${c}" stroke-width="4"/>`).join('');
    case 'bug-house':
      return `<rect x="-26" y="-14" width="52" height="44" fill="${c}" ${S}/><path d="M-34 -10 L0 -36 L34 -10Z" fill="#9A6638" ${S}/><circle cy="6" r="8" fill="${I}"/>`;
    case 'shape-tiles':
    case 'hexagon-tile':
      return `<path d="M0 -30 L26 -15 L26 15 L0 30 L-26 15 L-26 -15Z" fill="${c}" ${S}/><path d="M0 -14 L12 -7 L12 7 L0 14 L-12 7 L-12 -7Z" fill="#fff" opacity=".5"/>`;
    case 'window-panel':
      return `<rect x="-28" y="-28" width="56" height="56" fill="#BFE3EE" ${S}/><path d="M0 -28 V28 M-28 0 H28" ${S}/><rect x="-32" y="28" width="64" height="8" fill="${c}" ${S}/>`;
    case 'shape-house':
      return `<rect x="-26" y="-8" width="52" height="38" fill="${c}" ${S}/><path d="M-32 -6 L0 -34 L32 -6Z" fill="#F2BA53" ${S}/><circle cx="0" cy="10" r="8" fill="#fff" ${S}/>`;
    case 'shape-shelf':
      return `<rect x="-36" y="10" width="72" height="8" fill="#A06A3A" ${S}/><circle cx="-20" cy="-2" r="11" fill="${c}" ${S}/><rect x="-4" y="-12" width="20" height="22" fill="#F2BA53" ${S}/><path d="M22 10 L30 -10 L38 10Z" fill="#73A97B" ${S}/>`;
    case 'sketch-sign':
      return `<rect x="-4" y="6" width="8" height="28" fill="#A06A3A"/><rect x="-34" y="-30" width="68" height="40" rx="6" fill="#FFFDF6" ${S}/><path d="M-20 -2 q10 -20 20 0 t20 0" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
    case 'pinwheel':
      return `<path d="M0 0 V38" stroke="#A06A3A" stroke-width="5"/>${[0, 90, 180, 270].map((a, i) => `<path d="M0 0 L0 -30 L22 -14Z" fill="${i % 2 ? '#F2BA53' : c}" ${S} transform="rotate(${a})"/>`).join('')}`;
    case 'rainbow':
      return ['#D9483B', '#F2BA53', '#5FAE5C', c].map((col, i) => `<path d="M${-40 + i * 8} 20 A${40 - i * 8} ${40 - i * 8} 0 0 1 ${40 - i * 8} 20" fill="none" stroke="${col}" stroke-width="8"/>`).join('');
    case 'post-box':
      return `<rect x="-20" y="-30" width="40" height="60" rx="16" fill="${c}" ${S}/><rect x="-12" y="-14" width="24" height="5" fill="${I}"/>`;
    case 'cat':
      return `<g transform="scale(.17) translate(0 -60)"><ellipse cy="110" rx="140" ry="110" fill="#EE8B2E" stroke="${I}" stroke-width="14"/><path d="M-90 -100 L-110 -200 L-30 -140Z M90 -100 L110 -200 L30 -140Z" fill="#EE8B2E" stroke="${I}" stroke-width="14"/><ellipse cy="-70" rx="120" ry="100" fill="#EE8B2E" stroke="${I}" stroke-width="14"/><path d="M-80 20 Q0 70 80 20" fill="none" stroke="${c}" stroke-width="30"/></g>`;
    case 'puppet':
      return `<circle cy="-6" r="28" fill="#F6D2B0" ${S}/><circle cx="-10" cy="-10" r="5" fill="${I}"/><circle cx="10" cy="-10" r="5" fill="${I}"/><path d="M-10 6 Q0 14 10 6" fill="none" ${S}/><path d="M-28 -12 Q0 -50 28 -12" fill="${c}" ${S}/>`;
    case 'people-house':
      return `<rect x="-28" y="-10" width="56" height="40" fill="#FFF3D9" ${S}/><path d="M-34 -8 L0 -36 L34 -8Z" fill="${c}" ${S}/>${[-14, 0, 14].map((x) => `<circle cx="${x}" cy="8" r="5" fill="#F6D2B0" ${S}/>`).join('')}`;
    case 'toy-horse':
      return `<ellipse cy="-2" rx="28" ry="12" fill="${c}" ${S}/><path d="M22 -6 L34 -26 L42 -20 L34 -4Z" fill="${c}" ${S}/>${[-18, -8, 8, 18].map((x) => `<path d="M${x} 8 V26" ${S}/>`).join('')}`;
    case 'nest':
      return `<path d="M-34 0 Q0 34 34 0 Z" fill="#B07D4B" ${S}/>${[-16, 0, 16].map((x) => `<ellipse cx="${x}" cy="-4" rx="9" ry="12" fill="#FFF8EA" ${S}/>`).join('')}<path d="M-30 2 H30" stroke="${c}" stroke-width="4"/>`;
    default:
      return `<circle r="24" fill="${c}" ${S}/>`;
  }
}
