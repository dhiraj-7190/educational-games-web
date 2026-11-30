import { toPath } from '../core/geom';
import { PAL } from '../content/colours';
import { glyph } from '../content/numerals';
import { isShape, shapeOutline, type ShapeId } from '../content/shapes';
import type { Token } from '../content/types';

const INK = PAL.ink;

export function glyphPaths(n: number): string[] {
  return glyph(n).strokes.map((s) => toPath(s));
}

/** transform placing a glyph box centred at (x,y) with height h */
export function glyphTransform(n: number, x: number, y: number, h: number) {
  const g = glyph(n);
  const s = h / g.height;
  return `translate(${(x - (g.width * s) / 2).toFixed(1)} ${(y - (g.height * s) / 2).toFixed(1)}) scale(${s.toFixed(4)})`;
}

export function shapeD(s: ShapeId, cx: number, cy: number, r: number) {
  return toPath(shapeOutline(s).map((p) => ({ x: cx + p.x * r, y: cy + p.y * r })), true);
}

export interface TokenOpts {
  x: number;
  y: number;
  size: number;
  fill?: string;
  wood?: boolean;
  outline?: number;
}

/**
 * Bubble numeral (outlined, paintable inside) or crisp shape. The `.tok-fill` group is what paint changes.
 * Numerals use the single approved glyph style shared with tracing.
 */
export function tokenSvg(t: Token, o: TokenOpts): string {
  const fill = o.wood ? 'url(#woodGrainLight)' : o.fill ?? '#FFFDF6';
  if (isShape(t)) {
    const r = o.size / 2;
    const d = shapeD(t, o.x, o.y, r * 0.92);
    const sw = Math.max(3, o.size * 0.035);
    return `<g class="token">
      <path class="tok-fill" d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${sw.toFixed(1)}" stroke-linejoin="round"/>
      <g class="tok-paint"></g>
      <path class="tok-line" d="${d}" fill="none" stroke="${INK}" stroke-width="${sw.toFixed(1)}" stroke-linejoin="round" pointer-events="none"/>
    </g>`;
  }
  const n = t as number;
  const paths = glyphPaths(n);
  const tr = glyphTransform(n, o.x, o.y, o.size);
  const outer = o.outline ?? 30;
  const inner = outer - 9;
  return `<g class="token" >
    <g transform="${tr}">
      ${paths.map((d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${outer}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
      <g class="tok-fill">${paths.map((d) => `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${inner}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>
      <g class="tok-paint"></g>
    </g>
  </g>`;
}

/** Solid ink numeral or small shape icon used for labels, markers and key swatches. */
export function markerSvg(t: Token, x: number, y: number, size: number, colour = INK, bg = '#FFFDF6'): string {
  if (isShape(t)) {
    const d = shapeD(t, x, y, size * 0.46);
    return `<path d="${d}" fill="${bg}" stroke="${colour}" stroke-width="${Math.max(2.5, size * 0.07).toFixed(1)}" stroke-linejoin="round"/>`;
  }
  const n = t as number;
  const paths = glyphPaths(n);
  return `<g transform="${glyphTransform(n, x, y, size)}">
    ${paths.map((d) => `<path d="${d}" fill="none" stroke="${bg}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
    ${paths.map((d) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
  </g>`;
}

/** Wooden answer tile with a numeral (bottom tray choices). */
export function woodTileSvg(t: Token, x: number, y: number, size: number): string {
  const r = size / 2;
  return `<g class="wood-tile">
    <rect x="${x - r}" y="${y - r + 6}" width="${size}" height="${size}" rx="${size * 0.22}" fill="${PAL.woodDark}"/>
    <rect x="${x - r}" y="${y - r}" width="${size}" height="${size}" rx="${size * 0.22}" fill="url(#woodGrain)" stroke="${INK}" stroke-width="4"/>
    <rect x="${x - r + 8}" y="${y - r + 8}" width="${size - 16}" height="${size - 16}" rx="${size * 0.16}" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>
    ${markerSvg(t, x, y, size * 0.62, INK, '#FFF3D9')}
  </g>`;
}
