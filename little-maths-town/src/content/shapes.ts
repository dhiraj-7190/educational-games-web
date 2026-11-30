import { arc, join, line, pt, regularPolygon, resample, type Pt } from '../core/geom';

export const BASIC_SHAPES = ['triangle', 'circle', 'rectangle', 'square', 'oval', 'star'] as const;
export const EXTENDED_SHAPES = ['heart', 'diamond', 'hexagon', 'pentagon', 'octagon', 'parallelogram'] as const;
export type BasicShape = (typeof BASIC_SHAPES)[number];
export type ExtendedShape = (typeof EXTENDED_SHAPES)[number];
export type ShapeId = BasicShape | ExtendedShape;
export const ALL_SHAPES: ShapeId[] = [...BASIC_SHAPES, ...EXTENDED_SHAPES];

export const isShape = (v: unknown): v is ShapeId => typeof v === 'string' && (ALL_SHAPES as string[]).includes(v);

/**
 * Prototype geometry in a unit space centred on (0,0), roughly radius 1.
 * Polygons list vertices clockwise from the first written corner; curves are sampled outlines.
 * A non-square rectangle and a slanted non-rhombus parallelogram are used as exact-picture prototypes.
 */
export function shapeVertices(s: ShapeId): Pt[] | null {
  switch (s) {
    case 'triangle':
      return [pt(0, -0.95), pt(0.98, 0.75), pt(-0.98, 0.75)];
    case 'square':
      return [pt(-0.8, -0.8), pt(0.8, -0.8), pt(0.8, 0.8), pt(-0.8, 0.8)];
    case 'rectangle':
      return [pt(-1.05, -0.6), pt(1.05, -0.6), pt(1.05, 0.6), pt(-1.05, 0.6)];
    case 'diamond':
      return [pt(0, -1), pt(0.62, 0), pt(0, 1), pt(-0.62, 0)];
    case 'pentagon':
      return regularPolygon(0, 0.05, 1, 5, -90);
    case 'hexagon':
      return regularPolygon(0, 0, 1, 6, -90);
    case 'octagon':
      return regularPolygon(0, 0, 1, 8, -112.5);
    case 'parallelogram':
      return [pt(-0.6, -0.58), pt(1.1, -0.58), pt(0.6, 0.58), pt(-1.1, 0.58)];
    case 'star': {
      const out: Pt[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 1 : 0.42;
        const a = ((-90 + i * 36) * Math.PI) / 180;
        out.push(pt(r * Math.cos(a), 0.06 + r * Math.sin(a)));
      }
      return out;
    }
    default:
      return null;
  }
}

function heartOutline(): Pt[] {
  const out: Pt[] = [];
  const n = 72;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    out.push(pt(x / 17, y / 17 + 0.12));
  }
  return out;
}

/** Closed outline (first point repeated at the end), in writing direction from the start marker. */
export function shapeOutline(s: ShapeId): Pt[] {
  if (s === 'circle') return arc(0, 0, 1, 1, -90, -450, 72);
  if (s === 'oval') return arc(0, 0, 1.05, 0.66, -90, -450, 72);
  if (s === 'heart') return heartOutline();
  const v = shapeVertices(s)!;
  const segs: Pt[][] = [];
  for (let i = 0; i < v.length; i++) segs.push(line(v[i], v[(i + 1) % v.length], 10));
  return join(...segs);
}

/** Trace strokes scaled to a centre/size, resampled for checkpoints. */
export function shapeStrokes(s: ShapeId, cx: number, cy: number, size: number): Pt[][] {
  const o = shapeOutline(s).map((p) => pt(cx + p.x * size, cy + p.y * size));
  return [resample(o, 3)];
}

export function shapePath(s: ShapeId, cx: number, cy: number, size: number): string {
  const o = shapeOutline(s);
  let d = '';
  o.forEach((p, i) => {
    d += `${i ? 'L' : 'M'}${(cx + p.x * size).toFixed(1)} ${(cy + p.y * size).toFixed(1)}`;
  });
  return d + 'Z';
}

export function sideCount(s: ShapeId): number {
  const v = shapeVertices(s);
  if (!v || s === 'star') return 0;
  return v.length;
}

export const SHAPE_NAMES: Record<ShapeId, string> = {
  triangle: 'triangle', circle: 'circle', rectangle: 'rectangle', square: 'square', oval: 'oval', star: 'star',
  heart: 'heart', diamond: 'diamond', hexagon: 'hexagon', pentagon: 'pentagon', octagon: 'octagon', parallelogram: 'parallelogram',
};
