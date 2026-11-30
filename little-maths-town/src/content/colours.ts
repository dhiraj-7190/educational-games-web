/** World palette (GDD). */
export const PAL = {
  paper: '#FFF3D9',
  paperDeep: '#F6E4BE',
  ink: '#293C36',
  leaf: '#73A97B',
  leafDark: '#4E8A5C',
  sky: '#8CC7D6',
  marigold: '#F2BA53',
  tomato: '#D96B55',
  lilac: '#A698CC',
  wood: '#C98F55',
  woodDark: '#A06A3A',
  woodLight: '#E2B27A',
  cream: '#FFF9EC',
};

/** Paint colours used for worksheet keys; names are spoken and printed on tools. */
export const PAINT: Record<string, string> = {
  red: '#D9483B',
  orange: '#EE8B2E',
  yellow: '#F5CD3A',
  green: '#5FAE5C',
  blue: '#4A86D0',
  purple: '#8E62B8',
  pink: '#F29BB8',
  brown: '#9A6638',
};

/** Free-paint palette (any colour is accepted). */
export const FREE_PALETTE = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'] as const;
