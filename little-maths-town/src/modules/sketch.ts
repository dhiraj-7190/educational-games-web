import { audio } from '../core/audio';
import { svgEl, uniqueId } from '../core/dom';
import { dist, simplify, smoothPath, type Pt } from '../core/geom';

/**
 * Real sketching helpers: crayon strokes, colouring that stays inside a region (mask), and coverage tracking
 * so a region completes when it is mostly coloured. Tap-to-fill remains available as an accessible alternative.
 */

export const CRAYON_WIDTH = 46;

/** A live freehand stroke rendered as a waxy crayon line. */
export class CrayonStroke {
  path: SVGPathElement;
  pts: Pt[] = [];
  private lastSound = 0;
  constructor(parent: Element, colour: string, width: number, opts: { texture?: 'crayon' | 'pencil' | 'none'; opacity?: number } = {}) {
    this.path = svgEl('path', {
      fill: 'none',
      stroke: colour,
      'stroke-width': width,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: opts.opacity ?? 1,
      'pointer-events': 'none',
    }, parent);
    if (opts.texture !== 'none') this.path.setAttribute('filter', `url(#${opts.texture ?? 'crayon'})`);
  }
  add(p: Pt, sound: 'pencil' | 'chalk' | 'erase' | null = 'pencil') {
    const last = this.pts[this.pts.length - 1];
    if (last && dist(last, p) < 2.5) return;
    this.pts.push(p);
    this.path.setAttribute('d', this.pts.length < 3 ? `M${this.pts[0].x} ${this.pts[0].y}L${p.x} ${p.y + 0.01}` : smoothPath(this.pts));
    if (sound && last) {
      const now = performance.now();
      const speed = dist(last, p) / Math.max(8, now - this.lastSound);
      this.lastSound = now;
      audio.drawing(sound, speed);
    }
  }
  get length() {
    let l = 0;
    for (let i = 1; i < this.pts.length; i++) l += dist(this.pts[i - 1], this.pts[i]);
    return l;
  }
  simplified(eps = 8) {
    return simplify(this.pts, eps);
  }
  remove() {
    this.path.remove();
  }
}

/**
 * A colourable region. `shapeEls` are the elements whose geometry defines the region (path fills, or the
 * inner strokes of a bubble numeral). Strokes are masked to that geometry so colour never spills.
 */
export class ColourRegion {
  readonly strokes: SVGGElement;
  private ink: SVGGElement;
  private grain: SVGRectElement;
  private samples: Pt[] = [];
  private covered: boolean[] = [];
  private coveredCount = 0;
  painted = false;
  colour: string | null = null;
  constructor(
    public el: SVGGElement,
    private shapeEls: SVGGeometryElement[],
    private strokeMode: boolean,
    private space: SVGGraphicsElement,
  ) {
    const id = uniqueId('mask');
    const mask = svgEl('mask', { id, maskUnits: 'userSpaceOnUse' }, space);
    for (const s of shapeEls) {
      const c = s.cloneNode(true) as SVGElement;
      c.removeAttribute('class');
      c.removeAttribute('filter');
      if (strokeMode) {
        c.setAttribute('stroke', '#fff');
        c.setAttribute('fill', 'none');
        c.setAttribute('stroke-width', String(parseFloat(s.getAttribute('stroke-width') ?? '0') + 2));
      } else {
        c.setAttribute('fill', '#fff');
        c.setAttribute('stroke', '#fff');
        c.setAttribute('stroke-width', '3');
      }
      mask.appendChild(c);
    }
    this.strokes = svgEl('g', { mask: `url(#${id})`, class: 'r-strokes', 'pointer-events': 'none' });
    const paint = el.querySelector('.tok-paint, .r-paint');
    const after = paint ?? shapeEls[shapeEls.length - 1];
    (after.parentNode ?? space).insertBefore(this.strokes, after.nextSibling);
    this.ink = svgEl('g', {}, this.strokes);
    this.grain = svgEl('rect', { fill: 'url(#waxGrain)' }, this.strokes);
    this.buildSamples();
  }

  private buildSamples() {
    const bbs = this.shapeEls.map((s) => s.getBBox());
    const x0 = Math.min(...bbs.map((b) => b.x)), y0 = Math.min(...bbs.map((b) => b.y));
    const x1 = Math.max(...bbs.map((b) => b.x + b.width)), y1 = Math.max(...bbs.map((b) => b.y + b.height));
    const step = Math.max(4, Math.min(x1 - x0, y1 - y0) / 14);
    const pad = this.strokeMode ? parseFloat(this.shapeEls[0].getAttribute('stroke-width') ?? '0') / 2 : 0;
    const k = this.unitScale() || 1;
    Object.entries({ x: (x0 - pad - 4) / k, y: (y0 - pad - 4) / k, width: (x1 - x0 + pad * 2 + 8) / k, height: (y1 - y0 + pad * 2 + 8) / k })
      .forEach(([key, v]) => this.grain.setAttribute(key, v.toFixed(1)));
    this.grain.setAttribute('transform', `scale(${k.toFixed(4)})`);
    for (let x = x0 - pad + step / 2; x < x1 + pad; x += step)
      for (let y = y0 - pad + step / 2; y < y1 + pad; y += step) {
        const p = new DOMPoint(x, y);
        let inside = false;
        try {
          inside = this.shapeEls.some((s) => (this.strokeMode ? s.isPointInStroke(p) : s.isPointInFill(p)));
        } catch {
          inside = true;
        }
        if (inside) this.samples.push({ x, y });
      }
    if (!this.samples.length) this.samples.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
    this.covered = this.samples.map(() => false);
  }

  /** Convert client coords to this region's drawing space. */
  local(client: { clientX: number; clientY: number }): Pt {
    const m = this.space.getScreenCTM();
    if (!m) return { x: client.clientX, y: client.clientY };
    const p = new DOMPoint(client.clientX, client.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }

  /** Scale between screen px and local units (for brush size). */
  unitScale(): number {
    const m = this.space.getScreenCTM();
    const outer = (this.space.ownerSVGElement as SVGSVGElement | null)?.getScreenCTM();
    if (!m || !outer) return 1;
    return Math.hypot(outer.a, outer.b) / Math.hypot(m.a, m.b);
  }

  newStroke(colour: string, width: number) {
    return new CrayonStroke(this.ink, colour, width, { texture: 'none' });
  }

  mark(p: Pt, radius: number) {
    const r2 = radius * radius;
    for (let i = 0; i < this.samples.length; i++) {
      if (this.covered[i]) continue;
      const dx = this.samples[i].x - p.x, dy = this.samples[i].y - p.y;
      if (dx * dx + dy * dy <= r2) {
        this.covered[i] = true;
        this.coveredCount++;
      }
    }
  }

  get coverage() {
    return this.coveredCount / this.samples.length;
  }

  clearStrokes() {
    this.ink.innerHTML = '';
    this.covered = this.samples.map(() => false);
    this.coveredCount = 0;
  }
}
