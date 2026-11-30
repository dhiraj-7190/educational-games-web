const I = '#293C36';
const sw = 'stroke="#293C36" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
const wrap = (inner: string) => `<svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;

export const ICONS = {
  home: wrap(`<path d="M10 32 L32 12 L54 32" fill="none" ${sw}/><path d="M17 28 V52 H47 V28" fill="#F2BA53" ${sw}/><rect x="27" y="36" width="10" height="16" fill="#D96B55" ${sw}/>`),
  replay: wrap(`<path d="M12 26 H22 L34 14 V50 L22 38 H12Z" fill="#8CC7D6" ${sw}/><path d="M42 22 Q50 32 42 42 M47 15 Q60 32 47 49" fill="none" ${sw}/>`),
  next: wrap(`<path d="M12 32 H48 M34 16 L50 32 L34 48" fill="none" stroke="${I}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`),
  play: wrap(`<path d="M20 12 L52 32 L20 52Z" fill="#fff" ${sw}/>`),
  tick: wrap(`<path d="M12 34 L26 48 L52 16" fill="none" stroke="${I}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`),
  undo: wrap(`<path d="M22 14 L10 26 L22 38" fill="none" ${sw}/><path d="M12 26 H38 C48 26 54 33 54 41 C54 49 48 54 38 54 H26" fill="none" ${sw}/>`),
  clear: wrap(`<path d="M14 40 L36 14 L54 30 L34 54 H20Z" fill="#F29BB8" ${sw}/><path d="M24 30 L42 46" ${sw}/><path d="M12 56 H54" ${sw}/>`),
  eye: wrap(`<path d="M6 32 C16 16 48 16 58 32 C48 48 16 48 6 32Z" fill="#fff" ${sw}/><circle cx="32" cy="32" r="9" fill="${I}"/>`),
  help: wrap(`<path d="M20 52 C14 40 18 26 26 22 C26 14 34 10 38 18 L40 34" fill="#FFF3E2" ${sw}/><circle cx="46" cy="16" r="8" fill="#F2BA53" ${sw}/>`),
  gear: wrap(`<circle cx="32" cy="32" r="10" fill="none" ${sw}/><path d="M32 6 V14 M32 50 V58 M6 32 H14 M50 32 H58 M13 13 L19 19 M45 45 L51 51 M13 51 L19 45 M45 19 L51 13" ${sw}/>`),
  pencil: wrap(`<path d="M14 50 L18 38 L44 12 L52 20 L26 46Z" fill="#F2BA53" ${sw}/><path d="M14 50 L26 46" ${sw}/><path d="M40 16 L48 24" ${sw}/>`),
  stamp: wrap(`<path d="M24 10 H40 V26 C40 30 48 30 48 36 V40 H16 V36 C16 30 24 30 24 26Z" fill="#D96B55" ${sw}/><path d="M12 48 H52" stroke="${I}" stroke-width="7" stroke-linecap="round"/>`),
  skip: wrap(`<path d="M14 16 L32 32 L14 48Z M34 16 L52 32 L34 48Z" fill="#fff" ${sw}/>`),
  book: wrap(`<path d="M8 14 C18 10 26 12 32 18 C38 12 46 10 56 14 V52 C46 48 38 50 32 54 C26 50 18 48 8 52Z" fill="#A698CC" ${sw}/><path d="M32 18 V54" ${sw}/>`),
  music: wrap(`<path d="M24 46 V14 L50 8 V40" fill="none" ${sw}/><circle cx="18" cy="46" r="7" fill="${I}"/><circle cx="44" cy="40" r="7" fill="${I}"/>`),
  close: wrap(`<path d="M16 16 L48 48 M48 16 L16 48" stroke="${I}" stroke-width="8" stroke-linecap="round"/>`),
  mix: wrap(`<path d="M10 20 H22 C34 20 34 44 46 44 H54 M10 44 H22 C28 44 30 38 32 34 M36 26 C38 22 40 20 46 20 H54" fill="none" ${sw}/><path d="M48 14 L54 20 L48 26 M48 38 L54 44 L48 50" fill="none" ${sw}/>`),
  map: wrap(`<path d="M8 14 L24 8 L40 14 L56 8 V50 L40 56 L24 50 L8 56Z" fill="#9fd18d" ${sw}/><path d="M24 8 V50 M40 14 V56" ${sw}/>`),
  rotate: wrap(`<rect x="18" y="8" width="28" height="48" rx="5" fill="#fff" ${sw}/><path d="M6 40 C6 52 16 58 26 58" fill="none" ${sw}/>`),
  crayon: wrap(`<path d="M12 52 L16 40 L42 14 L50 22 L24 48Z" fill="#D96B55" ${sw}/><path d="M12 52 L16 40 L24 48Z" fill="${I}"/><path d="M30 26 L38 34" stroke="#fff" stroke-width="4" opacity=".6"/>`),
  rainbow: wrap(`<path d="M8 48 A24 24 0 0 1 56 48" fill="none" stroke="#D96B55" stroke-width="7"/><path d="M15 48 A17 17 0 0 1 49 48" fill="none" stroke="#F2BA53" stroke-width="7"/><path d="M22 48 A10 10 0 0 1 42 48" fill="none" stroke="#73A97B" stroke-width="7"/><path d="M4 48 H60" ${sw}/>`),
  eraser: wrap(`<path d="M10 40 L30 18 L52 38 L36 54 H22Z" fill="#F29BB8" ${sw}/><path d="M20 30 L42 50" ${sw}/>`),
  page: wrap(`<path d="M14 8 H40 L50 18 V56 H14Z" fill="#fff" ${sw}/><path d="M40 8 V18 H50" fill="none" ${sw}/><path d="M46 36 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#F2BA53" stroke="${I}" stroke-width="2.5"/>`),
  star: wrap(`<path d="M32 8 L38 25 L56 25 L41 36 L47 54 L32 43 L17 54 L23 36 L8 25 L26 25Z" fill="#F2BA53" ${sw}/>`),
  guide: wrap(`<circle cx="32" cy="32" r="20" fill="none" stroke="${I}" stroke-width="5" stroke-dasharray="6 6"/><circle cx="32" cy="12" r="5" fill="#73A97B"/>`),
};
