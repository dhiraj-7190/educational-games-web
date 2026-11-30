import { PAL } from '../content/colours';

/** Shared SVG filters and patterns: cut-paper edges, layered paper shadows, wood grain and felt. */
export const DEFS = `
<filter id="rough" x="-4%" y="-4%" width="108%" height="108%">
  <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="roughSoft" x="-4%" y="-4%" width="108%" height="108%">
  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="3" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="paper" x="-8%" y="-8%" width="116%" height="124%">
  <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="11" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feDropShadow in="d" dx="0" dy="5" stdDeviation="1.2" flood-color="${PAL.ink}" flood-opacity="0.22"/>
</filter>
<filter id="shadow" x="-15%" y="-15%" width="130%" height="140%">
  <feDropShadow dx="0" dy="5" stdDeviation="1.5" flood-color="${PAL.ink}" flood-opacity="0.22"/>
</filter>
<filter id="liftShadow" x="-20%" y="-20%" width="140%" height="150%">
  <feDropShadow dx="0" dy="14" stdDeviation="7" flood-color="${PAL.ink}" flood-opacity="0.25"/>
</filter>
<filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
  <feGaussianBlur stdDeviation="8" result="b"/>
  <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="felt" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5" result="t"/>
  <feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.10 0" result="tn"/>
  <feComposite in="tn" in2="SourceAlpha" operator="in" result="tx"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="1" seed="2" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="2" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feMerge><feMergeNode in="d"/><feMergeNode in="tx"/></feMerge>
</filter>
<filter id="crayon" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.9 0.45" numOctaves="2" seed="4" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75" result="a"/>
  <feComposite in="SourceGraphic" in2="a" operator="in" result="tex"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="9" result="w"/>
  <feDisplacementMap in="tex" in2="w" scale="2.5" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="pencilTex" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="2" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.5" result="a"/>
  <feComposite in="SourceGraphic" in2="a" operator="in"/>
</filter>
<pattern id="woodGrain" width="60" height="22" patternUnits="userSpaceOnUse">
  <rect width="60" height="22" fill="${PAL.wood}"/>
  <path d="M0 6 C15 3 30 9 60 5 M0 15 C20 18 38 12 60 16" fill="none" stroke="${PAL.woodDark}" stroke-width="1.6" opacity=".45"/>
</pattern>
<pattern id="woodGrainLight" width="60" height="22" patternUnits="userSpaceOnUse">
  <rect width="60" height="22" fill="${PAL.woodLight}"/>
  <path d="M0 6 C15 3 30 9 60 5 M0 15 C20 18 38 12 60 16" fill="none" stroke="${PAL.wood}" stroke-width="1.6" opacity=".55"/>
</pattern>
<pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="2" fill="${PAL.ink}" opacity=".12"/></pattern>
<pattern id="gingham" width="40" height="40" patternUnits="userSpaceOnUse">
  <rect width="40" height="40" fill="#fff6ea"/><rect width="20" height="40" fill="${PAL.tomato}" opacity=".35"/><rect width="40" height="20" fill="${PAL.tomato}" opacity=".35"/>
</pattern>
<pattern id="stripes" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
  <rect width="34" height="34" fill="#fff"/><rect width="17" height="34" fill="${PAL.tomato}"/>
</pattern>
<radialGradient id="vignette" cx="50%" cy="45%" r="75%">
  <stop offset="65%" stop-color="${PAL.ink}" stop-opacity="0"/><stop offset="100%" stop-color="${PAL.ink}" stop-opacity=".16"/>
</radialGradient>
<linearGradient id="skyFade" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#9fd2de"/><stop offset="1" stop-color="#d9eee8"/>
</linearGradient>
<linearGradient id="duskFade" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#b9b1dd"/><stop offset="1" stop-color="#f6dcc0"/>
</linearGradient>
`;

export function installDefs() {
  if (document.getElementById('lmt-defs')) return;
  const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  holder.setAttribute('id', 'lmt-defs');
  holder.setAttribute('aria-hidden', 'true');
  holder.setAttribute('width', '0');
  holder.setAttribute('height', '0');
  holder.style.position = 'absolute';
  holder.innerHTML = `<defs>${DEFS}<pattern id="waxGrain" width="96" height="96" patternUnits="userSpaceOnUse"><image href="${waxGrain()}" width="96" height="96"/></pattern></defs>`;
  document.body.appendChild(holder);
}

/**
 * Paper tooth showing through wax: paper-coloured flecks laid over crayon strokes. On bare paper they are
 * invisible, so a grain layer can cover a whole region without a filter (filters break masks in Chrome).
 */
function waxGrain(): string {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  if (!g) return '';
  g.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    const x = Math.random() * 96, y = Math.random() * 96;
    const len = 1 + Math.random() * 3.5, a = -0.5 + (Math.random() - 0.5) * 0.6;
    g.strokeStyle = `rgba(255,253,246,${(0.25 + Math.random() * 0.5).toFixed(2)})`;
    g.lineWidth = 0.6 + Math.random() * 1;
    for (const dx of [0, -96, 96]) for (const dy of [0, -96, 96]) {
      g.beginPath();
      g.moveTo(x + dx, y + dy);
      g.lineTo(x + dx + Math.cos(a) * len, y + dy + Math.sin(a) * len);
      g.stroke();
    }
  }
  return c.toDataURL();
}

/** Paper grain texture generated once on a canvas (cheap overlay, no SVG filter cost). */
export function paperTexture(): string {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  if (!g) return '';
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + Math.random() * 55;
    img.data[i] = v;
    img.data[i + 1] = v * 0.97;
    img.data[i + 2] = v * 0.9;
    img.data[i + 3] = Math.random() < 0.5 ? 18 : 8;
  }
  g.putImageData(img, 0, 0);
  // a few fibres
  g.strokeStyle = 'rgba(120,90,60,0.06)';
  for (let i = 0; i < 40; i++) {
    g.beginPath();
    const x = Math.random() * 256, y = Math.random() * 256;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.random() * 30 - 15, y + Math.random() * 30 - 15, x + Math.random() * 40 - 20, y + Math.random() * 40 - 20);
    g.stroke();
  }
  return c.toDataURL();
}
