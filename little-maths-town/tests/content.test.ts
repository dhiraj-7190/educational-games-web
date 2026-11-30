import { describe, expect, it } from 'vitest';
import { CHAPTERS, KEYS, ZONES } from '../src/content/chapters';
import { BASIC_SHAPES, EXTENDED_SHAPES, sideCount } from '../src/content/shapes';
import { DOT_PATH_IDS, dotPath } from '../src/content/dotpaths';
import { PAINT_LAYOUT_IDS, paintLayout } from '../src/content/paintLayouts';
import { glyph } from '../src/content/numerals';
import { instantiate, validateInstance } from '../src/engine/generator';
import { allLines } from '../src/content/lines';
import type { SupportLevel } from '../src/content/types';

describe('chapter configuration', () => {
  it('has 30 chapters in source order with four variants each', () => {
    expect(CHAPTERS).toHaveLength(30);
    CHAPTERS.forEach((c, i) => {
      expect(c.id).toBe(`K${String(i + 1).padStart(2, '0')}`);
      expect(c.sourcePage).toBe(i + 1);
      expect(c.variants.map((v) => v.id)).toEqual(['A', 'B', 'C', 'D'].map((x) => `${c.id}-${x}`));
    });
  });

  it('maps chapters to six zones of five', () => {
    expect(ZONES).toHaveLength(6);
    for (const z of ZONES) for (const id of z.chapters) expect(CHAPTERS.find((c) => c.id === id)!.zone).toBe(z.id);
  });

  it('marks only K11 provisional', () => {
    expect(CHAPTERS.filter((c) => c.status === 'provisional').map((c) => c.id)).toEqual(['K11']);
  });

  it('keeps source domains', () => {
    const dom = (id: string) => CHAPTERS.find((c) => c.id === id)!.allowedTargets;
    expect(dom('K01')).toEqual([1, 2, 3, 4, 5]);
    expect(dom('K02')).toEqual([1, 2, 3, 4, 5]);
    expect(dom('K03')).toEqual([3, 4, 5]);
    expect(dom('K05')).toEqual([2, 3, 4, 5]);
    expect(dom('K06')).toEqual([6, 7, 8, 9, 10]);
    expect(dom('K07')).toEqual([6, 7, 8, 9, 10]);
    expect(dom('K10')).toEqual([2, 4, 5, 8]);
    expect(dom('K12')).toEqual([6, 7, 8, 9, 10]);
    expect(dom('K14')).toEqual([6, 7, 8]);
    expect(dom('K15')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(dom('K16')).toEqual([...BASIC_SHAPES]);
    expect(dom('K21')).toEqual([...EXTENDED_SHAPES]);
    expect(dom('K23')).toEqual(['pentagon', 'hexagon', 'octagon']);
  });

  it('uses the exact source colour keys', () => {
    expect(KEYS.K09).toEqual({ 6: 'green', 7: 'yellow', 8: 'blue', 9: 'pink', 10: 'purple' });
    expect(KEYS.K13).toEqual({ 9: 'green', 7: 'blue', 5: 'red', 3: 'yellow' });
    expect(KEYS.K18).toEqual({ rectangle: 'brown', triangle: 'orange', square: 'blue', circle: 'red', oval: 'green', star: 'purple' });
    expect(KEYS.K24).toEqual({ heart: 'red', diamond: 'orange', pentagon: 'yellow', parallelogram: 'green', octagon: 'blue', hexagon: 'purple' });
  });

  it('fixes K26-K30 to 1-5', () => {
    for (let n = 1; n <= 5; n++) {
      const c = CHAPTERS[25 + n - 1];
      expect(c.fixedTarget).toBe(n);
      expect(c.allowedTargets).toEqual([n]);
    }
  });

  it('never exceeds 10 or uses zero', () => {
    for (const c of CHAPTERS) for (const t of c.allowedTargets) if (typeof t === 'number') expect(t >= 1 && t <= 10).toBe(true);
  });
});

describe('assets', () => {
  it('has numeral glyphs 1-10, with 10 as two glyphs', () => {
    for (let n = 1; n <= 10; n++) expect(glyph(n).strokes.length).toBeGreaterThan(0);
    expect(glyph(10).parts).toEqual([[0], [1]]);
    expect(glyph(4).strokes).toHaveLength(2); // open 4
  });

  it('has four 5-dot and four 10-dot authored paths', () => {
    const counts = DOT_PATH_IDS.map((id) => dotPath(id).dots.length).sort();
    expect(counts).toEqual([10, 10, 10, 10, 5, 5, 5, 5]);
    for (const id of DOT_PATH_IDS) expect(dotPath(id).regions.length).toBeGreaterThan(0);
  });

  it('has 16 keyed paint layouts with regions and markers', () => {
    expect(PAINT_LAYOUT_IDS).toHaveLength(16);
    for (const id of PAINT_LAYOUT_IDS) {
      const l = paintLayout(id);
      expect(l.regions.length).toBeGreaterThanOrEqual(4);
      for (const r of l.regions) {
        expect(r.d.length).toBeGreaterThan(5);
        expect(Number.isFinite(r.marker.x)).toBe(true);
      }
    }
  });

  it('K18 layouts tie each region to a basic shape and use all six', () => {
    for (const id of ['shapeHouse', 'shapeTrain', 'gardenSign', 'puppetTheatre'] as const) {
      const fixed = new Set(paintLayout(id).regions.map((r) => r.fixed));
      for (const s of BASIC_SHAPES) expect(fixed.has(s)).toBe(true);
    }
  });

  it('polygons used for side counting have 5, 6 and 8 sides', () => {
    expect(sideCount('pentagon')).toBe(5);
    expect(sideCount('hexagon')).toBe(6);
    expect(sideCount('octagon')).toBe(8);
  });

  it('enumerates a finite narration set', () => {
    const lines = allLines();
    expect(lines.length).toBeGreaterThan(300);
    for (const l of lines) expect(l.split(' ').length).toBeLessThanOrEqual(10);
  });
});

describe('generator simulation', () => {
  const SEEDS = 1000;
  for (const c of CHAPTERS) {
    it(`${c.id}: ${SEEDS} seeded instances per chapter are valid`, () => {
      const seenTargets = new Set<string>();
      for (let s = 1; s <= SEEDS; s++) {
        const v = c.variants[s % 4];
        const support = (s % 3) as SupportLevel;
        const inst = instantiate(c, v, { seed: s * 7919, support });
        const errs = validateInstance(inst);
        if (errs.length) throw new Error(`${inst.instanceId}: ${errs.join('; ')}`);
        if (inst.target != null) seenTargets.add(String(inst.target));
      }
      if (!c.setTargets) for (const t of c.allowedTargets) expect(seenTargets.has(String(t))).toBe(true);
    });
  }

  it('is deterministic for a seed (resume)', () => {
    for (const c of CHAPTERS) {
      const a = instantiate(c, c.variants[1], { seed: 42, support: 1 });
      const b = instantiate(c, c.variants[1], { seed: 42, support: 1 });
      expect(a).toEqual(b);
    }
  });
});
