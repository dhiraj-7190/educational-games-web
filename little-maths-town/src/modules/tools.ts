import { audio } from '../core/audio';
import { svgGroup, tween, ease } from '../core/dom';
import type { Pt } from '../core/geom';
import { onTap } from './interact';

const INK = '#293C36';

export function mix(hex: string, other: string, t: number): string {
  const a = parseInt(hex.slice(1), 16), b = parseInt(other.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

/** Where dot-to-dot pictures sit on the stage (400 x 400 local box). */
export const PICTURE = { x: 545, y: 135, s: 1.05 };

export function crayonSvg(colour: string, label = true): string {
  const light = mix(colour, '#ffffff', 0.35);
  const dark = mix(colour, '#000000', 0.22);
  return `<g class="crayon-art">
    <path d="M-24 40 V-92 L-16 -106 L-6 -132 Q0 -140 6 -132 L16 -106 L24 -92 V40Z" fill="${colour}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-16 -106 L-6 -132 Q0 -140 6 -132 L16 -106Z" fill="${dark}" opacity=".45"/>
    ${label ? `<rect x="-24" y="-84" width="48" height="96" fill="${light}" stroke="${INK}" stroke-width="3"/>
    <path d="M-24 -70 H24 M-24 -2 H24" stroke="${dark}" stroke-width="5"/>
    <path d="M-12 -52 q12 -10 24 0 M-12 -32 q12 -10 24 0" fill="none" stroke="${dark}" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>` : ''}
    <path d="M-15 -92 V30" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>
  </g>`;
}

export interface CrayonBox {
  current: { name: string; colour: string } | null;
  select(name: string, speak?: boolean): void;
  el: SVGGElement;
  pos(name: string): Pt;
}

/** A row of chunky wax crayons along the bottom of the stage. The chosen crayon lifts up. */
export function crayonBox(
  svg: SVGSVGElement,
  parent: SVGGElement,
  palette: { name: string; colour: string }[],
  onPick: (c: { name: string; colour: string }) => void,
  opts: { cx?: number; preselect?: boolean } = {},
): CrayonBox {
  const el = svgGroup('', { class: 'crayon-box' }, parent);
  const spacing = palette.length > 6 ? 72 : 82;
  const cx = opts.cx ?? 720;
  const x0 = cx - ((palette.length - 1) * spacing) / 2;
  const items = new Map<string, { g: SVGGElement; x: number; up: boolean }>();
  const box: CrayonBox = {
    current: null,
    el,
    pos: (name) => {
      const it = items.get(name);
      return { x: it?.x ?? cx, y: 640 };
    },
    select(name, speak = true) {
      const c = palette.find((p) => p.name === name);
      if (!c) return;
      box.current = c;
      for (const [n, it] of items) {
        const up = n === name;
        if (up === it.up) continue;
        it.up = up;
        const from = up ? 740 : 708, to = up ? 708 : 740;
        void tween(220, (t) => it.g.setAttribute('transform', `translate(${it.x} ${from + (to - from) * t})`), up ? ease.outBack : ease.outCubic);
        it.g.classList.toggle('chosen', up);
      }
      if (speak) {
        audio.play('wood', { rate: 1.1 + Math.random() * 0.2, vol: 0.6 });
        onPick(c);
      }
    },
  };
  palette.forEach((c, i) => {
    const x = x0 + i * spacing;
    const g = svgGroup(crayonSvg(c.colour), { class: 'crayon', transform: `translate(${x} 740)` }, el);
    g.dataset.name = c.name;
    items.set(c.name, { g, x, up: false });
    onTap(svg, g, () => box.select(c.name), `${c.name} crayon`);
  });
  if (opts.preselect !== false && palette[0]) box.select(palette[0].name, false);
  return box;
}

/** Zig-zag scribble covering a bounding box: used by the demo hand so it colours like a child would. */
export function scribble(b: { x: number; y: number; width: number; height: number }, rows = 6): Pt[] {
  const pts: Pt[] = [];
  const n = Math.max(3, rows);
  for (let i = 0; i <= n; i++) {
    const y = b.y + (b.height * (i + 0.5)) / (n + 1);
    const left = b.x + b.width * 0.1, right = b.x + b.width * 0.9;
    pts.push(i % 2 ? { x: right, y } : { x: left, y });
  }
  return pts;
}

/** Paper card behind the main picture (gives every module a crafted "worktable" look). */
export function paperCard(x: number, y: number, w: number, h: number, rot = -1.2, colour = '#FFFDF6') {
  return `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})" filter="url(#shadow)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${colour}" stroke="${INK}" stroke-width="3" filter="url(#roughSoft)"/>
    <rect x="${x + w / 2 - 40}" y="${y - 14}" width="80" height="28" rx="4" fill="#F2BA53" opacity=".75" transform="rotate(3 ${x + w / 2} ${y})"/>
  </g>`;
}
