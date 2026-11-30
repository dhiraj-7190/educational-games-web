import { arc, cubic, join, line, polyLength, pt, smoothPath, toPath, type Pt } from '../core/geom';
import type { DotPathId } from './types';

/**
 * Authored dot-to-dot illustrations in a 400 x 400 local box.
 * `outline` is the dotted part of the picture; dots sit on it in order. The final reveal draws the true
 * outline and paintable regions, plus decorations that were partly visible before connecting.
 */
export interface DotPath {
  id: DotPathId;
  name: string;
  count: 5 | 10;
  outline: Pt[];
  dots: Pt[];
  regions: { id: string; d: string; name: string }[];
  /** drawn before (faint) and after (full) the reveal */
  pre: string;
  post: string;
}

function evenDots(outline: Pt[], n: number): Pt[] {
  const total = polyLength(outline);
  const out: Pt[] = [outline[0]];
  let acc = 0;
  let k = 1;
  for (let i = 1; i < outline.length && k < n; i++) {
    const seg = Math.hypot(outline[i].x - outline[i - 1].x, outline[i].y - outline[i - 1].y);
    while (k < n && acc + seg >= (total * k) / n) {
      const t = ((total * k) / n - acc) / seg;
      out.push(pt(outline[i - 1].x + (outline[i].x - outline[i - 1].x) * t, outline[i - 1].y + (outline[i].y - outline[i - 1].y) * t));
      k++;
    }
    acc += seg;
  }
  return out;
}

const INK = '#293C36';

function lantern(): DotPath {
  const outline = join(
    cubic(pt(150, 112), pt(92, 140), pt(92, 272), pt(150, 300)),
    line(pt(150, 300), pt(250, 300)),
    cubic(pt(250, 300), pt(308, 272), pt(308, 140), pt(250, 112)),
  );
  const dots = [pt(150, 112), pt(100, 206), pt(150, 300), pt(250, 300), pt(300, 206)];
  const body = smoothPath(outline) + 'L150 112Z';
  return {
    id: 'lantern', name: 'lantern', count: 5, outline, dots,
    regions: [
      { id: 'body', d: body, name: 'lantern' },
      { id: 'glow', d: 'M200 168 C228 196 226 240 200 252 C174 240 172 196 200 168Z', name: 'flame' },
    ],
    pre: `<path d="M170 92 Q200 30 230 92" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      <rect x="138" y="92" width="124" height="22" rx="8" fill="#A06A3A" stroke="${INK}" stroke-width="5"/>
      <rect x="146" y="298" width="108" height="20" rx="8" fill="#A06A3A" stroke="${INK}" stroke-width="5"/>
      <path d="M200 318 L200 352" stroke="${INK}" stroke-width="5"/><circle cx="200" cy="358" r="9" fill="#D96B55" stroke="${INK}" stroke-width="4"/>`,
    post: `<path d="M175 116 C150 160 150 255 175 296 M225 116 C250 160 250 255 225 296" fill="none" stroke="${INK}" stroke-width="3" opacity=".45"/>`,
  };
}

function kite(): DotPath {
  const top = pt(200, 55), left = pt(105, 172), bottom = pt(200, 335), right = pt(295, 172), c = pt(200, 172);
  const outline = join(line(top, left), line(left, bottom), line(bottom, right), line(right, top));
  const tri = (a: Pt, b: Pt) => toPath([a, b, c], true);
  return {
    id: 'kite', name: 'kite', count: 5, outline,
    dots: [top, left, bottom, right, pt(247.5, 113.5)],
    regions: [
      { id: 'tl', d: tri(top, left), name: 'kite' },
      { id: 'bl', d: tri(left, bottom), name: 'kite' },
      { id: 'br', d: tri(bottom, right), name: 'kite' },
      { id: 'tr', d: tri(right, top), name: 'kite' },
    ],
    pre: `<path d="M200 335 C170 360 240 370 210 395" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>
      <path d="M190 356 l-16 -10 l0 22z M212 380 l16 -10 l0 22z" fill="#F2BA53" stroke="${INK}" stroke-width="3"/>`,
    post: `<path d="M200 55 L200 335 M105 172 L295 172" stroke="${INK}" stroke-width="4" opacity=".6"/>`,
  };
}

function sailboat(): DotPath {
  const sail = join(
    cubic(pt(205, 50), pt(250, 90), pt(300, 160), pt(325, 250)),
    line(pt(325, 250), pt(205, 250)),
    line(pt(205, 250), pt(205, 50)),
  );
  return {
    id: 'sailboat', name: 'sailboat', count: 5, outline: sail,
    dots: [pt(205, 50), pt(268, 125), pt(325, 250), pt(265, 250), pt(205, 250)],
    regions: [
      { id: 'sail', d: smoothPath(sail.slice(0, 25)) + 'L205 250Z', name: 'sail' },
      { id: 'jib', d: 'M195 90 L195 250 L105 250 Q140 170 195 90Z', name: 'small sail' },
      { id: 'hull', d: 'M70 268 L330 268 Q312 330 282 336 L118 336 Q88 330 70 268Z', name: 'boat' },
    ],
    pre: `<path d="M205 40 L205 270" stroke="#A06A3A" stroke-width="9" stroke-linecap="round"/>
      <path d="M205 40 L240 50 L205 62Z" fill="#D96B55" stroke="${INK}" stroke-width="3"/>
      <path d="M195 90 L195 250 L105 250 Q140 170 195 90Z" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M70 268 L330 268 Q312 330 282 336 L118 336 Q88 330 70 268Z" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M40 356 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#8CC7D6" stroke-width="6" stroke-linecap="round"/>`,
    post: '',
  };
}

function flowerpot(): DotPath {
  const outline = join(line(pt(105, 190), pt(140, 342)), line(pt(140, 342), pt(260, 342)), line(pt(260, 342), pt(295, 190)), line(pt(295, 190), pt(105, 190)));
  return {
    id: 'flowerpot', name: 'flowerpot', count: 5, outline,
    dots: [pt(105, 190), pt(140, 342), pt(260, 342), pt(295, 190), pt(200, 190)],
    regions: [
      { id: 'pot', d: 'M112 222 L140 342 L260 342 L288 222Z', name: 'pot' },
      { id: 'rim', d: 'M105 190 L295 190 L288 222 L112 222Z', name: 'rim' },
      { id: 'petals', d: 'M200 52 C222 52 226 74 218 84 C236 76 252 92 240 108 C252 122 236 140 220 132 C224 148 206 158 200 146 C194 158 176 148 180 132 C164 140 148 122 160 108 C148 92 164 76 182 84 C174 74 178 52 200 52Z', name: 'flower' },
      { id: 'centre', d: 'M200 92 a18 18 0 1 0 0.1 0Z', name: 'flower centre' },
    ],
    pre: `<path d="M200 150 L200 190" stroke="#4E8A5C" stroke-width="8" stroke-linecap="round"/>
      <path d="M200 172 q-30 -18 -44 4 q26 12 44 -4z M200 168 q30 -20 46 2 q-26 14 -46 -2z" fill="#73A97B" stroke="${INK}" stroke-width="3"/>
      <path d="M200 52 C222 52 226 74 218 84 C236 76 252 92 240 108 C252 122 236 140 220 132 C224 148 206 158 200 146 C194 158 176 148 180 132 C164 140 148 122 160 108 C148 92 164 76 182 84 C174 74 178 52 200 52Z" fill="none" stroke="${INK}" stroke-width="4"/>
      <circle cx="200" cy="110" r="18" fill="none" stroke="${INK}" stroke-width="4"/>`,
    post: '<path d="M112 222 L288 222" stroke="#293C36" stroke-width="4"/>',
  };
}

function heart(): DotPath {
  const pts: Pt[] = [];
  for (let i = 0; i <= 100; i++) {
    const t = (i / 100) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push(pt(200 + x * 9.5, 205 + y * 9.5));
  }
  return {
    id: 'heart', name: 'heart', count: 10, outline: pts, dots: evenDots(pts, 10),
    regions: [{ id: 'heart', d: smoothPath(pts, true), name: 'heart' }],
    pre: `<path d="M200 157 C200 120 200 90 200 40" stroke="${INK}" stroke-width="4" stroke-dasharray="3 7" stroke-linecap="round"/>
      <path d="M200 40 q-18 -18 -30 -2 q12 14 30 2z M200 40 q18 -18 30 -2 q-12 14 -30 2z" fill="#D96B55" stroke="${INK}" stroke-width="3"/>`,
    post: `<path d="M130 160 q-12 22 0 44" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/>`,
  };
}

function fish(): DotPath {
  const body = join(
    cubic(pt(60, 205), pt(100, 120), pt(220, 110), pt(275, 190)),
    line(pt(275, 190), pt(345, 135)),
    line(pt(345, 135), pt(330, 205)),
    line(pt(330, 205), pt(345, 275)),
    line(pt(345, 275), pt(275, 220)),
    cubic(pt(275, 220), pt(220, 300), pt(100, 290), pt(60, 205)),
  );
  return {
    id: 'fish', name: 'fish', count: 10, outline: body,
    dots: [pt(60, 205), pt(110, 152), pt(195, 136), pt(262, 178), pt(345, 135), pt(330, 205), pt(345, 275), pt(262, 232), pt(195, 274), pt(110, 260)],
    regions: [
      { id: 'body', d: toPath(join(cubic(pt(60, 205), pt(100, 120), pt(220, 110), pt(275, 190)), line(pt(275, 190), pt(275, 220)), cubic(pt(275, 220), pt(220, 300), pt(100, 290), pt(60, 205))), true), name: 'fish' },
      { id: 'tail', d: 'M275 190 L345 135 L330 205 L345 275 L275 220Z', name: 'tail' },
    ],
    pre: `<circle cx="112" cy="190" r="10" fill="${INK}"/><circle cx="115" cy="187" r="3" fill="#fff"/>
      <path d="M150 160 q30 -40 70 -36 q-14 26 -20 44z" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="40" cy="160" r="9" fill="none" stroke="#8CC7D6" stroke-width="4"/><circle cx="26" cy="128" r="6" fill="none" stroke="#8CC7D6" stroke-width="4"/>`,
    post: `<path d="M180 175 q14 30 0 60 M210 172 q14 33 0 66" fill="none" stroke="${INK}" stroke-width="3" opacity=".5"/>`,
  };
}

function butterfly(): DotPath {
  const wings = join(
    cubic(pt(200, 150), pt(160, 60), pt(60, 50), pt(70, 130)),
    cubic(pt(70, 130), pt(78, 190), pt(150, 200), pt(190, 205)),
    cubic(pt(190, 205), pt(120, 230), pt(100, 320), pt(160, 320)),
    cubic(pt(160, 320), pt(190, 318), pt(198, 280), pt(200, 250)),
    cubic(pt(200, 250), pt(202, 280), pt(210, 318), pt(240, 320)),
    cubic(pt(240, 320), pt(300, 320), pt(280, 230), pt(210, 205)),
    cubic(pt(210, 205), pt(250, 200), pt(322, 190), pt(330, 130)),
    cubic(pt(330, 130), pt(340, 50), pt(240, 60), pt(200, 150)),
  );
  return {
    id: 'butterfly', name: 'butterfly', count: 10, outline: wings,
    dots: [pt(200, 150), pt(110, 72), pt(72, 150), pt(168, 204), pt(140, 320), pt(200, 252), pt(260, 320), pt(232, 204), pt(328, 150), pt(290, 72)],
    regions: [
      { id: 'left', d: smoothPath(join(cubic(pt(200, 150), pt(160, 60), pt(60, 50), pt(70, 130)), cubic(pt(70, 130), pt(78, 190), pt(150, 200), pt(190, 205)), cubic(pt(190, 205), pt(120, 230), pt(100, 320), pt(160, 320)), cubic(pt(160, 320), pt(190, 318), pt(198, 280), pt(200, 250)))) + 'Z', name: 'wing' },
      { id: 'right', d: smoothPath(join(cubic(pt(200, 250), pt(202, 280), pt(210, 318), pt(240, 320)), cubic(pt(240, 320), pt(300, 320), pt(280, 230), pt(210, 205)), cubic(pt(210, 205), pt(250, 200), pt(322, 190), pt(330, 130)), cubic(pt(330, 130), pt(340, 50), pt(240, 60), pt(200, 150)))) + 'Z', name: 'wing' },
    ],
    pre: `<path d="M200 140 C190 110 175 95 160 88 M200 140 C210 110 225 95 240 88" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="160" cy="88" r="6" fill="${INK}"/><circle cx="240" cy="88" r="6" fill="${INK}"/>`,
    post: `<ellipse cx="200" cy="215" rx="14" ry="72" fill="#A06A3A" stroke="${INK}" stroke-width="4"/>
      <circle cx="120" cy="130" r="16" fill="#fff" opacity=".5"/><circle cx="280" cy="130" r="16" fill="#fff" opacity=".5"/>`,
  };
}

function moon(): DotPath {
  const outer = arc(200, 210, 150, 150, -80, -280, 50);
  const inner = arc(290, 210, 161, 161, 113.4, 246.6, 40);
  const shape = join(outer, inner);
  return {
    id: 'moon', name: 'moon', count: 10, outline: shape,
    dots: evenDots(shape, 10),
    regions: [{ id: 'moon', d: toPath(shape, true), name: 'moon' }],
    pre: `<path d="M226 63 L226 20" stroke="${INK}" stroke-width="4" stroke-dasharray="3 7" stroke-linecap="round"/>
      <path d="M310 70 l8 18 l20 2 l-15 13 l5 20 l-18 -11 l-18 11 l5 -20 l-15 -13 l20 -2z" fill="#F2BA53" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    post: `<circle cx="120" cy="230" r="10" fill="${INK}" opacity=".12"/><circle cx="150" cy="300" r="14" fill="${INK}" opacity=".12"/>`,
  };
}

const BUILDERS: Record<DotPathId, () => DotPath> = { lantern, kite, sailboat, flowerpot, heart, fish, butterfly, moon };
const cache = new Map<DotPathId, DotPath>();
export function dotPath(id: DotPathId): DotPath {
  let d = cache.get(id);
  if (!d) {
    d = BUILDERS[id]();
    cache.set(id, d);
  }
  return d;
}
export const DOT_PATH_IDS = Object.keys(BUILDERS) as DotPathId[];
