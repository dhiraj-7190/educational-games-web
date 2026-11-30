import { PAL } from '../content/colours';
import { isShape } from '../content/shapes';
import type { HolderKind, Token } from '../content/types';
import { tokenSvg } from './tokens';

const I = PAL.ink;
const HUES = ['#F29BB8', '#8CC7D6', '#F2BA53', '#A698CC', '#73A97B', '#EE8B2E'];
const S = `stroke="${I}" stroke-width="4.5" stroke-linejoin="round"`;

/**
 * Scene props that carry a numeral or shape token (identify choices and the paint target).
 * Drawn around (0,0) at scale 1 (about 160 px wide); the token sits in a clear, high-contrast slot.
 */
export function holderSvg(kind: HolderKind, t: Token, x: number, y: number, s = 1, hue = 0): string {
  const c = HUES[hue % HUES.length];
  const shape = isShape(t);
  let base = '';
  let tx = 0, ty = 0, ts = shape ? 92 : 84;
  switch (kind) {
    case 'sign':
      base = `<rect x="-9" y="10" width="18" height="96" fill="${PAL.woodDark}" ${S}/>
        <rect x="-76" y="-72" width="152" height="108" rx="16" fill="url(#woodGrain)" ${S}/>
        <circle cx="-62" cy="-58" r="4" fill="${I}" opacity=".5"/><circle cx="62" cy="-58" r="4" fill="${I}" opacity=".5"/>`;
      ty = -18;
      break;
    case 'balloon':
      base = `<path d="M0 64 C-10 90 14 110 0 140" fill="none" stroke="${I}" stroke-width="3"/>
        <path d="M0 -92 C40 -92 62 -60 62 -24 C62 18 30 54 0 56 C-30 54 -62 18 -62 -24 C-62 -60 -40 -92 0 -92Z" fill="${c}" ${S}/>
        <path d="M-6 56 L6 56 L10 66 L-10 66Z" fill="${c}" ${S}/>
        <path d="M-38 -56 q-10 18 -6 36" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"/>`;
      ty = -20;
      ts = shape ? 80 : 76;
      break;
    case 'carriage':
      base = `<rect x="-86" y="-4" width="12" height="10" fill="${I}"/><rect x="74" y="-4" width="12" height="10" fill="${I}"/>
        <rect x="-76" y="-62" width="152" height="104" rx="12" fill="${c}" ${S}/>
        <rect x="-60" y="-50" width="120" height="78" rx="10" fill="#FFF8EC" ${S}/>
        <circle cx="-44" cy="52" r="20" fill="${I}"/><circle cx="-44" cy="52" r="7" fill="#ccc"/>
        <circle cx="44" cy="52" r="20" fill="${I}"/><circle cx="44" cy="52" r="7" fill="#ccc"/>`;
      ty = -11;
      ts = 70;
      break;
    case 'lantern':
      base = `<path d="M0 -150 V-92" stroke="${I}" stroke-width="3"/>
        <rect x="-34" y="-96" width="68" height="16" rx="6" fill="${PAL.woodDark}" ${S}/>
        <path d="M-34 -82 C-80 -60 -80 50 -34 72 L34 72 C80 50 80 -60 34 -82Z" fill="${c}" ${S}/>
        <path d="M-12 -80 C-30 -40 -30 30 -12 70 M12 -80 C30 -40 30 30 12 70" fill="none" stroke="${I}" stroke-width="2.5" opacity=".35"/>
        <rect x="-30" y="68" width="60" height="14" rx="6" fill="${PAL.woodDark}" ${S}/>
        <path d="M0 82 V104" stroke="${PAL.tomato}" stroke-width="5" stroke-linecap="round"/>`;
      ty = -6;
      ts = 74;
      break;
    case 'plaque':
      base = `<path d="M-70 110 V-50 C-70 -110 70 -110 70 -50 V110Z" fill="url(#woodGrain)" ${S}/>
        <path d="M-52 110 V-46 C-52 -88 52 -88 52 -46 V110" fill="none" stroke="${PAL.woodDark}" stroke-width="4"/>
        <ellipse cx="0" cy="-26" rx="48" ry="44" fill="#FFF8EC" ${S}/>
        <circle cx="38" cy="50" r="7" fill="${PAL.marigold}" ${S}/>`;
      ty = -26;
      ts = 66;
      break;
    case 'ticket':
      base = `<path d="M-80 -50 H80 V-16 A16 16 0 0 0 80 16 V50 H-80 V16 A16 16 0 0 0 -80 -16Z" fill="${PAL.marigold}" ${S}/>
        <path d="M-50 -44 V44 M50 -44 V44" stroke="${I}" stroke-width="3" stroke-dasharray="5 7" opacity=".5"/>`;
      ts = 72;
      break;
    case 'flag':
      base = `<path d="M-100 -82 Q0 -66 100 -82" fill="none" stroke="${I}" stroke-width="4"/>
        <path d="M-66 -76 L66 -76 L0 70Z" fill="${c}" ${S}/>`;
      ty = -34;
      ts = shape ? 66 : 70;
      break;
    case 'plate':
      base = `<ellipse cx="0" cy="8" rx="80" ry="78" fill="${I}" opacity=".12"/>
        <circle r="78" fill="#FFFDF6" ${S}/><circle r="58" fill="none" stroke="${c}" stroke-width="7"/>`;
      ts = 72;
      break;
    case 'boat':
      base = `<path d="M-6 -110 V40" stroke="${PAL.woodDark}" stroke-width="7" stroke-linecap="round"/>
        <path d="M2 -104 L2 30 L84 30 C70 -20 40 -70 2 -104Z" fill="#FFF8EC" ${S}/>
        <path d="M-84 40 H84 Q70 82 44 86 H-44 Q-70 82 -84 40Z" fill="${c}" ${S}/>`;
      tx = 30;
      ty = -6;
      ts = shape ? 56 : 60;
      break;
    case 'stall':
      base = `<rect x="-80" y="-30" width="160" height="110" fill="url(#woodGrain)" ${S}/>
        <path d="M-92 -40 H92 L80 -90 H-80Z" fill="url(#stripes)" ${S}/>
        <path d="M-92 -40 q11.5 18 23 0 q11.5 18 23 0 q11.5 18 23 0 q11.5 18 23 0 q11.5 18 23 0 q11.5 18 23 0 q11.5 18 23 0 q11.5 18 23 0" fill="#fff" ${S}/>
        <rect x="-50" y="-12" width="100" height="78" rx="10" fill="#FFF8EC" ${S}/>`;
      ty = 27;
      ts = 64;
      break;
    case 'button':
      base = `<circle r="70" fill="${c}" ${S}/><circle r="56" fill="none" stroke="${I}" stroke-width="3" stroke-dasharray="6 6" opacity=".4"/>`;
      ts = 74;
      break;
    case 'stone':
      base = `<ellipse cx="0" cy="22" rx="86" ry="40" fill="#8f949f" ${S}/>
        <ellipse cx="0" cy="8" rx="86" ry="44" fill="#BFC3CC" ${S}/>
        <path d="M-50 -14 q20 -14 46 -12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>`;
      ty = 6;
      ts = shape ? 70 : 66;
      break;
    case 'tile':
      base = `<rect x="-72" y="-66" width="144" height="144" rx="20" fill="${PAL.woodDark}"/>
        <rect x="-72" y="-72" width="144" height="144" rx="20" fill="url(#woodGrain)" ${S}/>`;
      ts = shape ? 100 : 92;
      break;
    case 'cutter':
      base = shape ? '' : `<circle r="70" fill="none" stroke="#B9C0CA" stroke-width="12"/>`;
      ts = 128;
      break;
    case 'kite':
      base = `<path d="M0 56 C-30 90 30 110 -6 150" fill="none" stroke="${I}" stroke-width="3"/>
        <path d="M-14 92 l-14 -10 v22z M10 122 l14 -10 v22z" fill="${c}" ${S}/>`;
      ts = 126;
      ty = -10;
      break;
    case 'sticker':
      base = `<circle r="76" fill="#fff" ${S}/><circle r="64" fill="${c}" opacity=".45"/>`;
      ts = 80;
      break;
    case 'board':
      if (shape) {
        base = '';
        ts = 120;
      } else {
        base = `<path d="M-70 120 L-40 -100 M70 120 L40 -100" stroke="${PAL.woodDark}" stroke-width="12" stroke-linecap="round"/>
          <rect x="-96" y="-104" width="192" height="196" rx="14" fill="url(#woodGrain)" ${S}/>
          <rect x="-80" y="-88" width="160" height="164" rx="8" fill="#FFF8EC" ${S}/>`;
        ty = -6;
        ts = 132;
      }
      break;
    case 'pot':
      base = `<path d="M-70 -40 L-52 90 H52 L70 -40Z" fill="${PAL.tomato}" ${S}/>
        <rect x="-82" y="-62" width="164" height="30" rx="8" fill="#e07f6b" ${S}/>
        <rect x="-44" y="-22" width="88" height="88" rx="14" fill="#FFF8EC" ${S}/>
        <path d="M-20 -62 C-30 -110 -60 -120 -70 -100 M10 -62 C14 -120 40 -140 60 -120" fill="none" stroke="${PAL.leafDark}" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="-66" cy="-104" rx="18" ry="10" fill="${PAL.leaf}" ${S} transform="rotate(-30 -66 -104)"/>
        <ellipse cx="60" cy="-124" rx="20" ry="11" fill="${PAL.leaf}" ${S} transform="rotate(20 60 -124)"/>`;
      ty = 22;
      ts = 72;
      break;
  }
  const woodFill = (kind === 'board' && shape) ? { wood: true } : {};
  const tokenFill = kind === 'cutter' ? '#FFFDF6' : undefined;
  const token = tokenSvg(t, { x: tx, y: ty, size: ts, fill: tokenFill, ...woodFill });
  const cutterRim = kind === 'cutter' && shape ? `<g opacity=".95" pointer-events="none" class="cutter-rim">${tokenSvg(t, { x: 0, y: 0, size: ts + 12, fill: 'none' }).replace(/stroke="#293C36" stroke-width="[\d.]+"/g, 'stroke="#AEB6C2" stroke-width="10"').replace(/tok-/g, 'rim-').replace('class="token"', '')}</g>` : '';
  return `<g class="holder holder-${kind}" transform="translate(${x} ${y}) scale(${s})">${base}${cutterRim}${token}</g>`;
}
