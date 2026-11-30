import { arc, cubic, join, line, pt, type Pt, resample } from '../core/geom';

/**
 * One approved numeral style for display AND tracing (open 4).
 * Glyphs are authored as centre-line strokes in a 100 x 150 box, in writing order and direction.
 * 10 is two glyphs ("1" then "0"), never a single path.
 */
export interface Glyph {
  strokes: Pt[][];
  width: number;
  height: number;
  /** stroke indices grouped per written glyph (10 => [[0],[1]]) */
  parts: number[][];
}

const H = 150;

const one = (): Pt[] => join(line(pt(30, 40), pt(58, 12), 8), line(pt(58, 12), pt(58, 140), 18));
const zero = (): Pt[] => arc(50, 76, 33, 63, -90, -450, 64);

function raw(n: number): Pt[][] {
  switch (n) {
    case 1:
      return [one()];
    case 2:
      return [join(arc(50, 47, 32, 32, 200, 385, 30), line(pt(79.6, 59), pt(16, 140), 14), line(pt(16, 140), pt(86, 140), 10))];
    case 3:
      return [join(arc(50, 44, 30, 30, 205, 450, 30), arc(50, 107, 33, 33, 270, 515, 34))];
    case 4:
      return [join(line(pt(44, 12), pt(14, 98), 12), line(pt(14, 98), pt(90, 98), 10)), line(pt(68, 50), pt(68, 140), 12)];
    case 5:
      return [join(line(pt(30, 12), pt(26, 66), 8), arc(50, 101, 35, 35, 237, 495, 34)), line(pt(30, 12), pt(82, 12), 8)];
    case 6:
      return [join(cubic(pt(78, 16), pt(42, 18), pt(18, 56), pt(18, 104), 22), arc(50, 104, 32, 33, 180, -180, 44))];
    case 7:
      return [join(line(pt(14, 12), pt(86, 12), 10), line(pt(86, 12), pt(40, 140), 18))];
    case 8:
      return [join(arc(50, 42, 27, 28, 270, 90, 24), arc(50, 104, 33, 34, 270, 630, 48), arc(50, 42, 27, 28, 90, -90, 24))];
    case 9:
      return [join(arc(50, 47, 31, 33, -8, -368, 48), line(pt(81, 44), pt(78, 140), 14))];
    case 10:
      return [one().map((p) => pt(p.x - 12, p.y)), zero().map((p) => pt(p.x + 58, p.y))];
    default:
      throw new Error(`No glyph for ${n}`);
  }
}

const cache = new Map<number, Glyph>();

export function glyph(n: number): Glyph {
  let g = cache.get(n);
  if (!g) {
    const strokes = raw(n).map((s) => resample(s, 3));
    g = {
      strokes,
      width: n === 10 ? 150 : 100,
      height: H,
      parts: n === 10 ? [[0], [1]] : [strokes.map((_, i) => i)],
    };
    cache.set(n, g);
  }
  return g;
}

export const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const numberWord = (n: number) => NUMBER_WORDS[n];
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
