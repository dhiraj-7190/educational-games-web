import { pipSvg } from './characters';
import type { CreateScene, Placed } from '../content/types';

const I = '#293C36';
const S = `stroke="${I}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const S3 = `stroke="${I}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

/** Cut-paper items (about 90 px, centred on 0,0) used by stamp and place inputs. */
export const ITEM_ART: Record<string, (c: string) => string> = {
  collar: (c) => `<path d="M-60 -10 Q0 26 60 -10 L60 10 Q0 46 -60 10Z" fill="${c}" ${S}/><circle cx="0" cy="34" r="12" fill="#F2BA53" ${S3}/>`,
  hat: (c) => `<path d="M-62 30 H62 Q66 18 50 16 H-50 Q-66 18 -62 30Z" fill="${c}" ${S}/><path d="M-40 18 Q-40 -44 0 -46 Q40 -44 40 18Z" fill="${c}" ${S}/><path d="M-40 4 H40" stroke="#F2BA53" stroke-width="10"/>`,
  flower: (c) => `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-24" rx="15" ry="22" fill="${c}" ${S3} transform="rotate(${a})"/>`).join('')}<circle r="14" fill="#F2BA53" ${S3}/>`,
  bell: () => `<path d="M0 -40 C-30 -40 -32 -6 -34 16 L-42 26 H42 L34 16 C32 -6 30 -40 0 -40Z" fill="#F2BA53" ${S}/><circle cx="0" cy="34" r="9" fill="#C98F55" ${S3}/><path d="M-6 -44 H6" ${S}/>`,
  eye: () => `<ellipse rx="30" ry="34" fill="#fff" ${S}/><circle cx="4" cy="6" r="15" fill="${I}"/><circle cx="9" cy="0" r="5" fill="#fff"/>`,
  wheel: () => `<circle r="42" fill="${I}"/><circle r="30" fill="#8B8F87"/><circle r="11" fill="#F2BA53" ${S3}/><path d="M0 -30 V30 M-30 0 H30" stroke="#5c605a" stroke-width="5"/>`,
  boot: (c) => `<path d="M-20 -46 H14 V14 H44 Q54 14 54 30 V40 H-20Z" fill="${c}" ${S}/><path d="M-20 -30 H14" stroke="#fff" stroke-width="5" opacity=".5"/>`,
  leaf: (c) => `<path d="M-44 10 C-30 -36 26 -40 46 -12 C26 30 -24 40 -44 10Z" fill="${c}" ${S}/><path d="M-40 8 C-10 -2 18 -10 40 -12" fill="none" ${S3}/>`,
  person: (c) => `<circle cy="-30" r="18" fill="#F6D2B0" ${S}/><path d="M-26 40 C-28 6 -18 -8 0 -8 C18 -8 28 6 26 40Z" fill="${c}" ${S}/><circle cx="-6" cy="-32" r="2.6" fill="${I}"/><circle cx="6" cy="-32" r="2.6" fill="${I}"/>`,
  balloon: (c) => `<path d="M0 30 Q-8 48 4 62" fill="none" stroke="${I}" stroke-width="3"/><ellipse cy="-8" rx="30" ry="38" fill="${c}" ${S}/><path d="M-14 -28 q-6 10 -3 22" stroke="#fff" stroke-width="5" opacity=".55" fill="none"/>`,
  duckling: () => `<ellipse cx="0" cy="12" rx="36" ry="24" fill="#F5CD3A" ${S}/><circle cx="20" cy="-16" r="18" fill="#F5CD3A" ${S}/><path d="M36 -16 L52 -12 L36 -6Z" fill="#EE8B2E" ${S3}/><circle cx="24" cy="-20" r="3" fill="${I}"/><path d="M-20 8 Q-4 -4 6 12" fill="none" ${S3}/>`,
  leg: (c) => `<rect x="-14" y="-40" width="28" height="78" rx="10" fill="${c}" ${S}/><rect x="-18" y="28" width="36" height="16" rx="6" fill="${I}"/>`,
  candle: (c) => `<rect x="-12" y="-30" width="24" height="66" rx="6" fill="${c}" ${S}/><path d="M-12 -6 L12 -18 M-12 16 L12 4" stroke="#fff" stroke-width="5" opacity=".6"/><path d="M0 -36 C-12 -48 -4 -60 0 -66 C4 -60 12 -48 0 -36Z" fill="#F2BA53" ${S3}/>`,
  window: (c) => `<rect x="-36" y="-36" width="72" height="72" rx="6" fill="#BFE3EE" ${S}/><path d="M0 -36 V36 M-36 0 H36" ${S3}/><rect x="-42" y="36" width="84" height="10" rx="4" fill="${c}" ${S3}/>`,
  egg: () => `<path d="M0 -40 C24 -40 34 -4 32 12 C30 32 16 40 0 40 C-16 40 -30 32 -32 12 C-34 -4 -24 -40 0 -40Z" fill="#FFF8EA" ${S}/><circle cx="-10" cy="-6" r="4" fill="#C9B79A"/><circle cx="8" cy="14" r="3" fill="#C9B79A"/>`,
  spot: () => `<circle r="24" fill="${I}"/>`,
  apple: () => `<path d="M0 -26 C-16 -40 -46 -30 -42 4 C-40 32 -16 44 0 34 C16 44 40 32 42 4 C46 -30 16 -40 0 -26Z" fill="#D9483B" ${S}/><path d="M0 -26 C0 -38 6 -46 12 -50" fill="none" ${S}/><path d="M4 -36 C14 -50 28 -46 30 -40 C20 -34 12 -34 4 -36Z" fill="#5FAE5C" ${S3}/>`,
  flag: (c) => `<path d="M-30 -36 H30 L0 34Z" fill="${c}" ${S}/>`,
};

export interface SceneArt {
  under: string;
  over?: string;
  /** decoration drawn under each guide (e.g. petals around a circle flower centre) */
  guideDecor?: (g: Placed, i: number) => string;
  /** fill colour used to colour in an accepted drawn shape */
  wash?: string;
}

const board = (x: number, y: number, w: number, h: number, fill = 'url(#woodGrain)') =>
  `<rect x="${x}" y="${y + 10}" width="${w}" height="${h}" rx="22" fill="#A06A3A"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${fill}" ${S}/>`;
const paper = (x: number, y: number, w: number, h: number, fill = '#FFFDF6') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${fill}" ${S} filter="url(#roughSoft)"/>`;
const string = (y: number, sag = 50) => `<path d="M250 ${y} Q740 ${y + sag} 1230 ${y}" fill="none" stroke="${I}" stroke-width="4"/>`;
const pip = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})">${pipSvg()}</g>`;

export function sceneArt(scene: CreateScene): SceneArt {
  switch (scene) {
    case 'flowers':
      return {
        under: `<path d="M230 540 Q740 500 1250 540 V600 H230Z" fill="#73A97B" ${S}/>`,
        guideDecor: (g) => {
          const r = (g.scale ?? 140) / 2;
          const petals = [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="${-r * 1.05}" rx="${r * 0.45}" ry="${r * 0.62}" fill="#F29BB8" ${S3} transform="rotate(${a})"/>`).join('');
          return `<g transform="translate(${g.x} ${g.y})"><path d="M0 ${r} V${600 - g.y}" stroke="#4E8A5C" stroke-width="10"/>${petals}<circle r="${r * 0.82}" fill="#FFFDF6" ${S3}/></g>`;
        },
        wash: '#F5CD3A',
      };
    case 'pond':
      return { under: `<ellipse cx="760" cy="360" rx="470" ry="230" fill="#8CC7D6" ${S}/><ellipse cx="760" cy="360" rx="420" ry="190" fill="#A9D8E4" opacity=".6"/><path d="M300 200 q10 -60 0 -90 M320 210 q20 -50 30 -80" stroke="#4E8A5C" stroke-width="8" fill="none" stroke-linecap="round"/>`, wash: '#E9F6FB' };
    case 'toyboard':
      return { under: board(300, 140, 900, 420), wash: '#4A86D0' };
    case 'satchel':
      return {
        under: `<path d="M560 150 Q760 40 960 150" fill="none" stroke="#4F7A3F" stroke-width="26" stroke-linecap="round"/><rect x="320" y="150" width="880" height="400" rx="60" fill="#6F9A55" ${S}/><path d="M320 230 Q760 330 1200 230 V200 Q1200 150 1140 150 H380 Q320 150 320 200Z" fill="#4F7A3F" ${S}/>`,
        wash: '#F2BA53',
      };
    case 'bunting':
      return { under: `${string(190, 40)}${string(330, 40)}`, wash: '#D96B55' };
    case 'roofs':
      return {
        under: `<path d="M230 560 H1250" stroke="#73A97B" stroke-width="40"/>`,
        guideDecor: (g) => {
          const w = (g.scale ?? 140) * 0.8;
          return `<rect x="${g.x - w / 2}" y="${g.y + (g.scale ?? 140) * 0.3}" width="${w}" height="${w * 0.8}" fill="#FFF3D9" ${S3}/><rect x="${g.x - w * 0.14}" y="${g.y + (g.scale ?? 140) * 0.3 + w * 0.4}" width="${w * 0.28}" height="${w * 0.4}" fill="#C98F55" ${S3}/>`;
        },
        wash: '#D96B55',
      };
    case 'tiles':
      return { under: `<rect x="290" y="140" width="920" height="410" rx="20" fill="#E9DCC0" ${S}/><path d="${Array.from({ length: 9 }, (_, i) => `M${290 + i * 115} 140 V550`).join(' ')} ${Array.from({ length: 4 }, (_, i) => `M290 ${140 + i * 103} H1210`).join(' ')}" stroke="#fff" stroke-width="3" opacity=".6"/>`, wash: '#8E62B8' };
    case 'pennants':
      return { under: `<rect x="296" y="150" width="14" height="410" fill="#A06A3A" ${S3}/>${string(200, 30)}${string(360, 30)}`, wash: '#EE8B2E' };
    case 'signboard':
      return { under: `<rect x="740" y="480" width="22" height="90" fill="#A06A3A" ${S3}/>${board(470, 150, 560, 340)}`, wash: '#FFF3D9' };
    case 'kiteboard':
      return { under: paper(470, 140, 560, 410, '#DCEFF5'), wash: '#F29BB8' };
    case 'badge':
      return { under: `<path d="M700 470 L660 580 L700 560 L720 590 L740 480Z M820 470 L860 580 L820 560 L800 590 L780 480Z" fill="#D96B55" ${S3}/>${paper(500, 140, 500, 380, '#FFF8E6')}`, wash: '#F2BA53' };
    case 'canvas':
      return { under: `<path d="M600 560 L660 140 M920 560 L860 140" stroke="#A06A3A" stroke-width="16" stroke-linecap="round"/>${paper(470, 150, 580, 380)}`, wash: '#8CC7D6' };
    /* ---- K26-K30 focus scenes ---- */
    case 'cat':
      return {
        under: `<g transform="translate(760 330)">
          <path d="M120 170 C210 170 230 90 190 60" fill="none" stroke="${I}" stroke-width="30" stroke-linecap="round"/><path d="M120 170 C210 170 230 90 190 60" fill="none" stroke="#EE8B2E" stroke-width="20" stroke-linecap="round"/>
          <ellipse cy="110" rx="140" ry="110" fill="#EE8B2E" ${S}/>
          <path d="M-90 -100 L-110 -200 L-30 -140Z M90 -100 L110 -200 L30 -140Z" fill="#EE8B2E" ${S}/>
          <ellipse cy="-70" rx="120" ry="100" fill="#EE8B2E" ${S}/>
          <ellipse cx="-42" cy="-80" rx="11" ry="15" fill="${I}"/><ellipse cx="42" cy="-80" rx="11" ry="15" fill="${I}"/>
          <path d="M-10 -46 L10 -46 L0 -34Z" fill="#F29BB8" ${S3}/><path d="M0 -34 Q-14 -18 -26 -26 M0 -34 Q14 -18 26 -26" fill="none" ${S3}/>
          <path d="M-60 -40 H-130 M-60 -30 L-124 -12 M60 -40 H130 M60 -30 L124 -12" ${S3}/>
          <ellipse cx="-60" cy="200" rx="36" ry="18" fill="#EE8B2E" ${S}/><ellipse cx="60" cy="200" rx="36" ry="18" fill="#EE8B2E" ${S}/>
        </g>`,
      };
    case 'pipHat':
      return { under: pip(610, 119, 1.5) };
    case 'pipBoots':
      return { under: pip(615, 100, 1.45) };
    case 'pot':
      return { under: `<path d="M560 420 H960 L920 570 H600Z" fill="#D96B55" ${S}/><rect x="540" y="400" width="440" height="50" rx="12" fill="#C2533F" ${S}/><path d="M580 410 Q760 380 940 410" fill="#6B4A2E" ${S3}/>` };
    case 'door':
      return { under: `<rect x="560" y="130" width="400" height="440" fill="#FFF3D9" ${S}/><path d="M620 570 V230 Q620 160 760 160 Q900 160 900 230 V570Z" fill="#4A86D0" ${S}/><circle cx="860" cy="390" r="12" fill="#F2BA53" ${S3}/><path d="M660 250 H860 M660 330 H860" stroke="#3B6FB0" stroke-width="6" opacity=".6"/>` };
    case 'face':
      return { under: `<path d="M750 520 V600" stroke="#A06A3A" stroke-width="22"/><circle cx="750" cy="340" r="200" fill="#F6D2B0" ${S}/><path d="M560 300 Q560 120 750 130 Q940 120 940 300 Q900 190 750 190 Q600 190 560 300Z" fill="#9A6638" ${S}/><path d="M690 430 Q750 480 810 430" fill="none" ${S}/><path d="M740 360 Q750 380 760 360" fill="none" ${S3}/><circle cx="640" cy="400" r="22" fill="#F29BB8" opacity=".6"/><circle cx="860" cy="400" r="22" fill="#F29BB8" opacity=".6"/>` };
    case 'bicycle':
      return { under: `<path d="M600 430 L700 300 L860 300 L920 430 M700 300 L760 430 L860 300 M760 430 L600 430 M700 300 L680 260 M650 260 H710 M860 300 L850 250 L890 240" fill="none" stroke="#D96B55" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><circle cx="760" cy="430" r="14" fill="${I}"/><path d="M230 540 H1250" stroke="#C9B79A" stroke-width="10"/>` };
    case 'branch':
      return { under: `<path d="M240 380 C460 330 680 400 900 340 C1020 310 1120 320 1250 300" fill="none" stroke="${I}" stroke-width="40" stroke-linecap="round"/><path d="M240 380 C460 330 680 400 900 340 C1020 310 1120 320 1250 300" fill="none" stroke="#9A6638" stroke-width="30" stroke-linecap="round"/><path d="M700 380 Q760 450 820 470 M980 330 Q1040 260 1100 240" fill="none" stroke="#9A6638" stroke-width="16" stroke-linecap="round"/>` };
    case 'house':
      return { under: `<path d="M540 260 L770 120 L1000 260Z" fill="#D96B55" ${S}/><rect x="570" y="250" width="400" height="290" fill="#FFF3D9" ${S}/>${[[650, 330], [770, 330], [890, 330], [650, 455], [890, 455]].map(([x, y]) => `<rect x="${x - 46}" y="${y - 50}" width="92" height="96" rx="8" fill="#BFE3EE" ${S3}/>`).join('')}<rect x="735" y="440" width="70" height="100" fill="#9A6638" ${S3}/>` };
    case 'poster':
      return { under: `${paper(430, 130, 660, 440, '#FFF8E6')}<path d="M480 520 H1040" stroke="#73A97B" stroke-width="22" stroke-linecap="round"/>` };
    case 'pondEdge':
      return { under: `<ellipse cx="800" cy="380" rx="300" ry="120" fill="#8CC7D6" ${S}/><ellipse cx="800" cy="380" rx="240" ry="80" fill="#A9D8E4" opacity=".6"/><path d="M1000 300 q10 -60 0 -90 M1020 310 q20 -50 30 -80" stroke="#4E8A5C" stroke-width="8" fill="none" stroke-linecap="round"/>` };
    case 'banner':
      return { under: `<path d="M300 200 Q760 160 1220 200 L1200 480 Q760 520 320 480Z" fill="#A698CC" ${S}/><path d="M300 200 L260 140 M1220 200 L1260 140" ${S}/>` };
    case 'horse':
      return { under: `<g><path d="M960 330 L1040 210 Q1060 190 1090 210 L1100 250 L1060 260 L1000 360Z" fill="#C98F55" ${S}/><path d="M1040 210 L1030 180 L1056 196" fill="#C98F55" ${S3}/><circle cx="1060" cy="226" r="5" fill="${I}"/><path d="M990 250 Q1010 230 1040 214" stroke="#9A6638" stroke-width="16" fill="none" stroke-linecap="round"/>
        <ellipse cx="755" cy="380" rx="250" ry="76" fill="#C98F55" ${S}/><path d="M510 360 Q450 380 470 450" fill="none" stroke="#9A6638" stroke-width="18" stroke-linecap="round"/><path d="M230 560 H1250" stroke="#C9B79A" stroke-width="10"/></g>` };
    case 'wagon':
      return { under: `<rect x="500" y="320" width="500" height="130" rx="14" fill="#D96B55" ${S}/><rect x="520" y="336" width="460" height="98" rx="10" fill="#F29BB8" opacity=".35"/><path d="M1000 380 L1100 330" stroke="${I}" stroke-width="10" stroke-linecap="round"/><path d="M230 520 H1250" stroke="#C9B79A" stroke-width="10"/>` };
    case 'cake':
      return { under: `<rect x="560" y="420" width="400" height="130" rx="18" fill="#F29BB8" ${S}/><rect x="600" y="330" width="320" height="100" rx="16" fill="#FFF3D9" ${S}/><path d="M600 360 q40 30 80 0 q40 30 80 0 q40 30 80 0 q40 30 80 0" fill="none" stroke="#D96B55" stroke-width="6"/><ellipse cx="760" cy="560" rx="260" ry="20" fill="#E9DCC0" ${S3}/>` };
    case 'shopfront':
      return { under: `<rect x="420" y="190" width="680" height="380" fill="#FFF3D9" ${S}/><path d="M400 190 H1120 L1090 130 H430Z" fill="#73A97B" ${S}/><path d="${Array.from({ length: 8 }, (_, i) => `M${430 + i * 85} 130 L${400 + i * 90} 190`).join(' ')}" stroke="#fff" stroke-width="8" opacity=".6"/><rect x="710" y="430" width="100" height="140" fill="#9A6638" ${S3}/>` };
    case 'nest':
      return { under: `<path d="M240 470 C500 440 900 500 1250 450" fill="none" stroke="#9A6638" stroke-width="30" stroke-linecap="round"/><path d="M560 380 Q770 560 980 380 Q980 470 770 480 Q560 470 560 380Z" fill="#B07D4B" ${S}/><path d="M580 400 Q770 500 960 400 M600 430 Q770 510 940 430" fill="none" stroke="#7A5532" stroke-width="5"/>`, over: `<path d="M560 400 Q770 520 980 400 Q980 470 770 480 Q560 470 560 400Z" fill="#B07D4B" ${S}/><path d="M600 440 Q770 500 940 440" fill="none" stroke="#7A5532" stroke-width="5"/>` };
    case 'ladybird':
      return { under: `<g transform="translate(760 360)"><circle cx="0" cy="-190" r="70" fill="${I}"/><path d="M-30 -250 Q-60 -300 -80 -290 M30 -250 Q60 -300 80 -290" fill="none" ${S}/><ellipse rx="240" ry="200" fill="#D9483B" ${S}/><path d="M0 -200 V200" ${S}/><circle cx="-26" cy="-200" r="9" fill="#fff"/><circle cx="26" cy="-200" r="9" fill="#fff"/></g>` };
    case 'basket':
      return { under: `<path d="M560 380 Q760 180 960 380" fill="none" stroke="#A06A3A" stroke-width="18" stroke-linecap="round"/>`, over: `<path d="M540 400 H980 L940 560 H580Z" fill="#D9A066" ${S}/><path d="M560 440 H960 M570 480 H950 M580 520 H940" stroke="#A06A3A" stroke-width="6"/><rect x="530" y="390" width="460" height="26" rx="13" fill="#C98F55" ${S}/>` };
    case 'flagBanner':
      return { under: `${string(220, 60)}<rect x="250" y="200" width="14" height="380" fill="#A06A3A" ${S3}/><rect x="1216" y="200" width="14" height="380" fill="#A06A3A" ${S3}/>` };
  }
}
