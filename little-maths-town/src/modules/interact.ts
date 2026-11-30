import { audio } from '../core/audio';
import { activatable, ease, motion, svgEl, svgGroup, svgPoint, tween, uniqueId } from '../core/dom';
import { dist, type Pt } from '../core/geom';
import { markerSvg, woodTileSvg } from '../art/tokens';
import type { Token } from '../content/types';

export interface DragCallbacks {
  onStart?: (p: Pt, e: PointerEvent) => void;
  onMove?: (p: Pt, e: PointerEvent) => void;
  onEnd?: (p: Pt, moved: boolean, e: PointerEvent) => void;
  onTap?: (p: Pt) => void;
  threshold?: number;
}

/** Pointer handling that treats short presses as taps and longer moves as drags (mouse, touch, pen). */
export function pointerControl(svg: SVGSVGElement, el: Element, cb: DragCallbacks, label?: string) {
  const th = cb.threshold ?? 10;
  let start: Pt | null = null;
  let moved = false;
  let id = -1;
  el.addEventListener('pointerdown', (ev) => {
    const e = ev as PointerEvent;
    if (id !== -1) return;
    e.preventDefault();
    e.stopPropagation();
    id = e.pointerId;
    (el as Element).setPointerCapture?.(e.pointerId);
    start = svgPoint(svg, e);
    moved = false;
    cb.onStart?.(start, e);
  });
  el.addEventListener('pointermove', (ev) => {
    const e = ev as PointerEvent;
    if (e.pointerId !== id || !start) return;
    const p = svgPoint(svg, e);
    if (!moved && dist(p, start) > th) moved = true;
    if (moved) cb.onMove?.(p, e);
  });
  const end = (ev: Event) => {
    const e = ev as PointerEvent;
    if (e.pointerId !== id || !start) return;
    const p = svgPoint(svg, e);
    id = -1;
    const wasMoved = moved;
    start = null;
    cb.onEnd?.(p, wasMoved, e);
    if (!wasMoved) cb.onTap?.(p);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  if (label) {
    activatable(el, label, () => {
      const b = (el as SVGGraphicsElement).getBBox?.();
      const c = b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : { x: 0, y: 0 };
      cb.onTap?.(c);
    });
    el.classList.add('hit');
  }
}

export function onTap(svg: SVGSVGElement, el: Element, fn: (p: Pt) => void, label?: string) {
  pointerControl(svg, el, { onTap: fn }, label);
}

/** Row of large wooden answer tiles at the bottom of the stage. */
export function choiceRow(
  svg: SVGSVGElement,
  parent: SVGGElement,
  values: Token[],
  onPick: (v: Token, g: SVGGElement) => void,
  opts: { y?: number; size?: number; cx?: number; label?: (v: Token) => string } = {},
): Map<Token, SVGGElement> {
  const size = opts.size ?? 108;
  const gap = 26;
  const y = opts.y ?? 640;
  const total = values.length * size + (values.length - 1) * gap;
  const cx = opts.cx ?? 700;
  const map = new Map<Token, SVGGElement>();
  values.forEach((v, i) => {
    const x = cx - total / 2 + size / 2 + i * (size + gap);
    const g = svgGroup(woodTileSvg(v, 0, 0, size), { class: 'choice anim', transform: `translate(${x} ${y})` }, parent);
    g.dataset.x = String(x);
    g.dataset.y = String(y);
    const inner = g.firstElementChild!;
    inner.classList.add('anim');
    onTap(svg, g, () => onPick(v, g), opts.label?.(v) ?? String(v));
    map.set(v, g);
    inner.classList.add('m-pop');
    (inner as SVGElement).style.animationDelay = `${i * 60}ms`;
  });
  return map;
}

export function tileCenter(g: SVGGElement): Pt {
  return { x: Number(g.dataset.x), y: Number(g.dataset.y) };
}

/** Number badge placed next to a counted item. */
export function countBadge(parent: SVGGElement, x: number, y: number, n: number, colour = '#F2BA53'): SVGGElement {
  const g = svgGroup(
    `<g class="anim"><circle r="24" fill="${colour}" stroke="#293C36" stroke-width="4"/>${markerSvg(n, 0, 1, 30, '#293C36', colour)}</g>`,
    { class: 'badge', transform: `translate(${x} ${y})`, 'pointer-events': 'none' },
    parent,
  );
  motion(g.firstElementChild!, 'm-pop', 400);
  return g;
}

/**
 * Brush fill: paint grows from the touch point over the target's `.tok-fill` / `.r-base` shapes, then commits.
 */
export async function paintFill(target: SVGGElement, colour: string, client?: { clientX: number; clientY: number }) {
  const base = target.querySelector('.tok-fill, .r-base') as SVGGraphicsElement | null;
  const paintLayer = (target.querySelector('.tok-paint, .r-paint') as SVGGElement | null) ?? target;
  if (!base) return;
  const isStrokeFill = base.tagName === 'g';
  const bb = base.getBBox();
  let cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
  if (client) {
    const m = (paintLayer as unknown as SVGGraphicsElement).getScreenCTM();
    if (m) {
      const p = new DOMPoint(client.clientX, client.clientY).matrixTransform(m.inverse());
      cx = p.x;
      cy = p.y;
    }
  }
  const maxR = Math.hypot(Math.max(cx - bb.x, bb.x + bb.width - cx), Math.max(cy - bb.y, bb.y + bb.height - cy)) + 20;
  const id = uniqueId('clip');
  const clip = svgEl('clipPath', { id }, paintLayer);
  const circle = svgEl('circle', { cx, cy, r: 1 }, clip);
  const overlay = base.cloneNode(true) as SVGElement;
  overlay.removeAttribute('class');
  overlay.setAttribute('clip-path', `url(#${id})`);
  overlay.setAttribute('pointer-events', 'none');
  if (isStrokeFill) overlay.querySelectorAll('path').forEach((p) => p.setAttribute('stroke', colour));
  else overlay.setAttribute('fill', colour);
  paintLayer.appendChild(overlay);
  audio.brush();
  await tween(420, (t) => circle.setAttribute('r', String(1 + maxR * t)), ease.outCubic);
  if (isStrokeFill) base.querySelectorAll('path').forEach((p) => p.setAttribute('stroke', colour));
  else base.setAttribute('fill', colour);
  overlay.remove();
  clip.remove();
}

export function flyTo(g: SVGGElement, from: Pt, to: Pt, ms = 450, scaleTo = 1): Promise<void> {
  return tween(ms, (t) => {
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 60;
    g.setAttribute('transform', `translate(${x} ${y}) scale(${1 + (scaleTo - 1) * t})`);
  }, ease.inOut);
}
