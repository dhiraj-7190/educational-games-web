import { PAL } from '../content/colours';
import type { ObjectKind } from '../content/types';

const I = PAL.ink;
const S = `stroke="${I}" stroke-width="4" stroke-linejoin="round"`;

/**
 * Countable objects: crisp, distinct silhouettes centred on (0,0) inside roughly a 100 x 100 box.
 * Kept simple and stationary so counts stay readable.
 */
export const OBJECT_ART: Record<ObjectKind, string> = {
  apple: `<path d="M0 -26 C-14 -40 -46 -34 -44 -2 C-42 30 -20 44 0 36 C20 44 42 30 44 -2 C46 -34 14 -40 0 -26Z" fill="${PAL.tomato}" ${S}/>
    <path d="M0 -26 C2 -36 4 -42 10 -46" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>
    <path d="M6 -36 C18 -50 32 -42 32 -38 C22 -32 12 -32 6 -36Z" fill="${PAL.leaf}" ${S}/>
    <path d="M-28 -12 q-4 12 2 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>`,
  pear: `<path d="M0 -38 C-12 -38 -14 -20 -18 -8 C-38 4 -36 42 0 42 C36 42 38 4 18 -8 C14 -20 12 -38 0 -38Z" fill="#B9CF5A" ${S}/>
    <path d="M0 -38 L4 -50" stroke="${I}" stroke-width="4" stroke-linecap="round"/>
    <path d="M4 -46 C14 -56 26 -50 26 -46 C18 -42 10 -42 4 -46Z" fill="${PAL.leaf}" ${S}/>
    <path d="M-20 10 q-2 12 6 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
  duck: `<path d="M-38 6 C-40 -14 -20 -18 -6 -12 C-6 -34 22 -40 30 -20 C34 -10 30 -2 26 2 C40 4 44 14 36 24 C26 38 -30 40 -38 6Z" fill="#FFE07A" ${S}/>
    <path d="M30 -24 L46 -20 L30 -14Z" fill="${PAL.tomato}" ${S}/>
    <circle cx="16" cy="-24" r="4" fill="${I}"/>
    <path d="M-20 10 Q-4 0 12 14" fill="none" stroke="${I}" stroke-width="3.5" stroke-linecap="round"/>`,
  block: `<rect x="-36" y="-36" width="72" height="72" rx="8" fill="${PAL.sky}" ${S}/>
    <rect x="-24" y="-24" width="48" height="48" rx="5" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>
    <path d="M-36 -28 L-28 -36" stroke="${I}" stroke-width="0"/>`,
  leaf: `<path d="M-38 30 C-44 -12 -10 -40 38 -38 C40 6 12 40 -38 30Z" fill="${PAL.marigold}" ${S}/>
    <path d="M-38 30 C-14 8 6 -10 30 -30 M-14 8 L-16 -10 M2 -6 L14 4" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`,
  acorn: `<path d="M-26 -6 C-28 22 -14 40 0 42 C14 40 28 22 26 -6Z" fill="#C98F55" ${S}/>
    <path d="M-34 -6 C-36 -30 36 -30 34 -6 C20 0 -20 0 -34 -6Z" fill="#7A5634" ${S}/>
    <path d="M0 -26 C2 -34 6 -38 10 -40" stroke="${I}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  bird: `<path d="M-34 10 C-38 -16 -14 -32 10 -28 C30 -24 38 -6 34 10 C30 28 6 34 -10 32 C-24 30 -32 22 -34 10Z" fill="${PAL.lilac}" ${S}/>
    <path d="M32 -14 L46 -10 L32 -4Z" fill="${PAL.marigold}" ${S}/>
    <circle cx="18" cy="-14" r="4" fill="${I}"/>
    <path d="M-24 8 Q-6 -6 10 12 Q-8 22 -24 8Z" fill="#8c7cb8" ${S}/>
    <path d="M-6 32 L-8 42 M8 32 L10 42" stroke="${I}" stroke-width="3.5" stroke-linecap="round"/>`,
  stone: `<path d="M-40 10 C-42 -14 -18 -30 6 -28 C32 -26 44 -8 40 12 C36 30 14 34 -6 32 C-26 30 -38 26 -40 10Z" fill="#B7B9C4" ${S}/>
    <path d="M-20 -12 q12 -8 26 -4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`,
  frog: `<path d="M-40 18 C-40 -4 -24 -16 0 -16 C24 -16 40 -4 40 18 C40 32 22 36 0 36 C-22 36 -40 32 -40 18Z" fill="#7DBA6B" ${S}/>
    <circle cx="-16" cy="-18" r="13" fill="#7DBA6B" ${S}/><circle cx="16" cy="-18" r="13" fill="#7DBA6B" ${S}/>
    <circle cx="-16" cy="-19" r="5" fill="${I}"/><circle cx="16" cy="-19" r="5" fill="${I}"/>
    <path d="M-16 10 Q0 22 16 10" fill="none" stroke="${I}" stroke-width="3.5" stroke-linecap="round"/>`,
  lilypad: `<path d="M0 0 L40 -10 C46 18 26 40 0 40 C-28 40 -44 20 -42 -2 C-40 -26 -20 -38 2 -38 C18 -38 32 -30 38 -18Z" fill="#5FA86A" ${S}/>
    <path d="M0 0 L-24 -18 M0 0 L-28 14 M0 0 L6 26" stroke="#3f7f4c" stroke-width="3" stroke-linecap="round"/>`,
  fish: `<path d="M-38 0 C-26 -22 10 -26 26 -4 L42 -20 L40 0 L42 20 L26 4 C10 26 -26 22 -38 0Z" fill="${PAL.marigold}" ${S}/>
    <circle cx="-20" cy="-4" r="4" fill="${I}"/>
    <path d="M-2 -12 q8 12 0 24" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`,
  flower: `<g>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-20" rx="13" ry="19" transform="rotate(${a})" fill="#F29BB8" ${S}/>`).join('')}</g>
    <circle r="13" fill="${PAL.marigold}" ${S}/>`,
  parcel: `<rect x="-36" y="-28" width="72" height="58" rx="5" fill="#D9A86A" ${S}/>
    <path d="M0 -28 V30 M-36 0 H36" stroke="${PAL.tomato}" stroke-width="6"/>
    <path d="M0 -28 c-14 -16 -24 -6 -14 0 M0 -28 c14 -16 24 -6 14 0" fill="none" stroke="${PAL.tomato}" stroke-width="5" stroke-linecap="round"/>`,
  shell: `<path d="M0 34 L-38 -6 C-36 -30 -16 -40 0 -40 C16 -40 36 -30 38 -6Z" fill="#F7C9B4" ${S}/>
    <path d="M0 34 L-24 -30 M0 34 L-8 -38 M0 34 L8 -38 M0 34 L24 -30" stroke="${I}" stroke-width="3" fill="none"/>
    <path d="M-10 34 h20 l-4 8 h-12z" fill="#F7C9B4" ${S}/>`,
  chick: `<circle cx="0" cy="6" r="32" fill="#FFE07A" ${S}/>
    <path d="M28 -2 L42 4 L28 10Z" fill="${PAL.marigold}" ${S}/>
    <circle cx="14" cy="-4" r="4" fill="${I}"/>
    <path d="M-18 8 Q-4 0 4 16" fill="none" stroke="${I}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-2 -26 q2 -12 10 -10" fill="none" stroke="${I}" stroke-width="3.5" stroke-linecap="round"/>`,
  beetle: `<ellipse cx="0" cy="6" rx="28" ry="34" fill="#5B8FB0" ${S}/>
    <circle cx="0" cy="-30" r="14" fill="${I}"/>
    <path d="M0 -26 V40" stroke="${I}" stroke-width="3.5"/>
    <path d="M-28 -6 l-12 -6 M-28 10 l-14 0 M-26 26 l-12 8 M28 -6 l12 -6 M28 10 l14 0 M26 26 l12 8 M-6 -42 l-6 -8 M6 -42 l6 -8" stroke="${I}" stroke-width="3.5" stroke-linecap="round"/>`,
  ladybird: `<path d="M-34 8 C-34 -18 -18 -30 0 -30 C18 -30 34 -18 34 8 C34 30 18 38 0 38 C-18 38 -34 30 -34 8Z" fill="${PAL.tomato}" ${S}/>
    <path d="M-20 -26 C-14 -40 14 -40 20 -26" fill="${I}" ${S}/>
    <path d="M0 -28 V38" stroke="${I}" stroke-width="3.5"/>
    <circle cx="-16" cy="0" r="6" fill="${I}"/><circle cx="16" cy="0" r="6" fill="${I}"/><circle cx="-12" cy="20" r="5" fill="${I}"/><circle cx="12" cy="20" r="5" fill="${I}"/>`,
  bee: `<ellipse cx="0" cy="4" rx="34" ry="26" fill="${PAL.marigold}" ${S}/>
    <path d="M-10 -21 V29 M8 -22 V30" stroke="${I}" stroke-width="7"/>
    <ellipse cx="-8" cy="-26" rx="14" ry="10" fill="#e9f6fb" ${S}/><ellipse cx="12" cy="-26" rx="14" ry="10" fill="#e9f6fb" ${S}/>
    <circle cx="24" cy="0" r="3.5" fill="${I}"/>`,
};

export function objectSvg(kind: ObjectKind, x: number, y: number, size: number, extra = ''): string {
  const s = size / 100;
  return `<g transform="translate(${x} ${y}) scale(${s.toFixed(3)})" ${extra}>${OBJECT_ART[kind]}</g>`;
}
