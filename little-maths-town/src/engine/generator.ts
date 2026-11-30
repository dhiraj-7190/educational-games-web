import { Rng, hashString } from '../core/rng';
import { dist, pt, type Pt } from '../core/geom';
import { chapterById } from '../content/chapters';
import { dotPath } from '../content/dotpaths';
import { paintLayout } from '../content/paintLayouts';
import { PAINT, FREE_PALETTE } from '../content/colours';
import { glyph } from '../content/numerals';
import { isShape, sideCount, type ShapeId } from '../content/shapes';
import type {
  ActivityInstance, ChapterConfig, CountStep, CreateStep, IdentifyStep, MatchStep, PaintRegion, PaintStep, Placed,
  StepInstance, StepTemplate, SupportLevel, Token, VariantConfig,
} from '../content/types';

/** Interaction stage bounds (1280 x 720 design space). */
export const STAGE = { x0: 230, x1: 1250, y0: 120, y1: 560, toolsY: 640 };

export interface InstantiateOpts {
  seed: number;
  support: SupportLevel;
  target?: Token | null;
}

export function variantTargets(ch: ChapterConfig, v: VariantConfig): Token[] {
  if (ch.fixedTarget) return [ch.fixedTarget];
  return v.targets ?? ch.allowedTargets;
}

/** Whether the variant needs a single target or works on a fixed set. */
export function usesSingleTarget(ch: ChapterConfig, v: VariantConfig): boolean {
  if (ch.fixedTarget) return true;
  if (ch.setTargets) return false;
  return v.steps.some((s) => ['identify', 'count', 'trace', 'create', 'countSides'].includes(s.module));
}

export function instantiate(ch: ChapterConfig, v: VariantConfig, o: InstantiateOpts): ActivityInstance {
  const rng = new Rng(o.seed);
  const domain = variantTargets(ch, v);
  let target: Token | null = null;
  if (usesSingleTarget(ch, v)) {
    target = ch.fixedTarget ?? (o.target != null && domain.includes(o.target) ? o.target : rng.pick(domain));
  }
  const ctx: Ctx = { rng, ch, v, support: o.support, target, steps: [] };
  for (const t of v.steps) ctx.steps.push(genStep(t, ctx));
  const inst: ActivityInstance = {
    instanceId: `${v.id}-${o.seed.toString(36)}-${o.support}`,
    chapterId: ch.id,
    variantId: v.id,
    seed: o.seed,
    target,
    support: o.support,
    scene: v.scene,
    zone: ch.zone,
    steps: ctx.steps,
    signature: '',
  };
  inst.signature = signatureOf(inst);
  return inst;
}

export function coreSignature(inst: Pick<ActivityInstance, 'chapterId' | 'variantId' | 'target'>) {
  return `${inst.chapterId}|${inst.variantId}|${inst.target ?? '*'}`;
}

export function signatureOf(inst: ActivityInstance): string {
  const arrangement = hashString(JSON.stringify(inst.steps)).toString(36);
  return `${coreSignature(inst)}|${inst.scene}|${arrangement}`;
}

interface Ctx {
  rng: Rng;
  ch: ChapterConfig;
  v: VariantConfig;
  support: SupportLevel;
  target: Token | null;
  steps: StepInstance[];
}

function choiceCount(support: SupportLevel) {
  return support === 0 ? 2 : support === 1 ? 3 : 5;
}

function pickChoices(rng: Rng, target: Token, pool: Token[], n: number): Token[] {
  const others = rng.shuffle(pool.filter((t) => t !== target));
  return [target, ...others.slice(0, Math.max(0, Math.min(n, pool.length) - 1))];
}

function genStep(t: StepTemplate, c: Ctx): StepInstance {
  switch (t.module) {
    case 'identify':
      return genIdentify(t, c);
    case 'count':
      return genCount(t, c);
    case 'paint':
      return genPaint(t, c);
    case 'trace':
      return { module: 'trace', mode: t.mode, token: c.target! };
    case 'match':
      return genMatch(t, c);
    case 'connect': {
      const p = dotPath(t.path);
      const mirror = c.rng.next() < 0.5;
      return {
        module: 'connect', path: t.path, mirror,
        dots: p.dots.map((d, i) => ({ id: `d${i + 1}`, n: i + 1, x: mirror ? 400 - d.x : d.x, y: d.y })),
      };
    }
    case 'create':
      return genCreate(t, c);
    case 'countSides': {
      const shape = c.target as ShapeId;
      const sides = sideCount(shape);
      const pool = c.support === 2 ? [4, 5, 6, 7, 8] : [5, 6, 8];
      const n = c.support === 0 ? 2 : c.support === 1 ? 3 : 5;
      const choices = pickChoices(c.rng, sides, pool, n).map(Number).sort((a, b) => a - b);
      return { module: 'countSides', mode: t.mode, shape, sides, choices, rotation: 0 };
    }
  }
}

/* ---------------- identify ---------------- */

function genIdentify(t: Extract<StepTemplate, { module: 'identify' }>, c: Ctx): IdentifyStep {
  const target = c.target!;
  if (t.fixed) {
    return { module: 'identify', holder: t.holder, target, fixed: true, choices: [{ id: 'c0', token: target, x: 740, y: 330 }] };
  }
  const variantPool = c.v.targets ?? c.ch.allowedTargets;
  let n = choiceCount(c.support);
  // introduce extended shapes with 2-3 options, then vary
  if (c.v.targets && c.support < 2) n = Math.min(n, 3);
  const pool = n <= variantPool.length ? variantPool : c.ch.allowedTargets;
  const tokens = c.rng.shuffle(pickChoices(c.rng, target, pool, n));
  const positions = holderPositions(t.holder, tokens.length, c.rng);
  return {
    module: 'identify', holder: t.holder, target, fixed: false,
    choices: tokens.map((token, i) => ({ id: `c${i}`, token, ...positions[i] })),
  };
}

export function holderPositions(holder: string, n: number, rng: Rng): Pt[] {
  const x0 = 330, x1 = 1170;
  const step = n > 1 ? (x1 - x0) / (n - 1) : 0;
  const xs = Array.from({ length: n }, (_, i) => (n === 1 ? 750 : x0 + step * i));
  if (n === 2) { xs[0] = 560; xs[1] = 940; }
  if (n === 3) { xs[0] = 460; xs[1] = 750; xs[2] = 1040; }
  const baseY: Record<string, number> = { balloon: 290, lantern: 300, flag: 300, kite: 300, carriage: 380, stone: 420, pot: 600, plate: 380, boat: 400 };
  const by = baseY[holder] ?? 350;
  return xs.map((x, i) => {
    let jy = holder === 'carriage' ? 0 : rng.range(-30, 30);
    if (holder === 'flag') jy = Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 40 - 20;
    return pt(Math.round(x + (holder === 'carriage' ? 0 : rng.range(-12, 12))), Math.round(by + jy));
  });
}

/* ---------------- count ---------------- */

function genCount(t: Extract<StepTemplate, { module: 'count' }>, c: Ctx): CountStep {
  const n = c.target as number;
  const objects = countLayout(t.layout, n, c.rng, t.mode === 'move');
  const domain = c.ch.allowedTargets as number[];
  const choices = (pickChoices(c.rng, n, domain, choiceCount(c.support)) as number[]).sort((a, b) => a - b);
  return { module: 'count', object: t.object, mode: t.mode, container: t.container, layout: t.layout, target: n, objects, choices };
}

export function countLayout(layout: string, n: number, rng: Rng, move: boolean): Placed[] {
  const out: Pt[] = [];
  const size = n > 5 ? 96 : 110;
  if (move) {
    return scatter(n, rng, { x0: 300, x1: 820, y0: 170, y1: 520 }, size).map((p, i) => ({ id: `o${i}`, ...p }));
  }
  switch (layout) {
    case 'row':
    case 'fence': {
      const y = layout === 'fence' ? 300 : 360;
      const w = Math.min(960, n * 120);
      for (let i = 0; i < n; i++) out.push(pt(740 - w / 2 + (w / n) * (i + 0.5), y + (layout === 'fence' ? 0 : rng.range(-10, 10))));
      break;
    }
    case 'tworow':
    case 'shelf':
    case 'windows': {
      const top = Math.ceil(n / 2);
      const rows = [top, n - top];
      const ys = layout === 'shelf' ? [255, 445] : [265, 440];
      rows.forEach((count, r) => {
        const w = Math.min(860, Math.max(top, 1) * 150);
        for (let i = 0; i < count; i++) out.push(pt(740 - w / 2 + (w / top) * (i + 0.5), ys[r]));
      });
      break;
    }
    case 'stones': {
      const w = Math.min(900, n * 170);
      for (let i = 0; i < n; i++) {
        const x = 740 - w / 2 + (w / n) * (i + 0.5);
        out.push(pt(x, 380 + Math.sin(i * 1.3 + rng.range(0, 1)) * 70));
      }
      break;
    }
    case 'table':
      return scatter(n, rng, { x0: 340, x1: 1140, y0: 220, y1: 470 }, size).map((p, i) => ({ id: `o${i}`, ...p }));
    default:
      return scatter(n, rng, { x0: 320, x1: 1160, y0: 170, y1: 510 }, size).map((p, i) => ({ id: `o${i}`, ...p }));
  }
  return out.map((p, i) => ({ id: `o${i}`, x: Math.round(p.x), y: Math.round(p.y) }));
}

export function scatter(n: number, rng: Rng, b: { x0: number; x1: number; y0: number; y1: number }, minD: number): Pt[] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const pts: Pt[] = [];
    let tries = 0;
    while (pts.length < n && tries < 600) {
      tries++;
      const p = pt(Math.round(rng.range(b.x0, b.x1)), Math.round(rng.range(b.y0, b.y1)));
      if (pts.every((q) => dist(p, q) >= minD)) pts.push(p);
    }
    if (pts.length === n) return pts;
  }
  // deterministic jittered grid fallback
  const cols = Math.ceil(Math.sqrt(n * 2));
  const rows = Math.ceil(n / cols);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const cx = b.x0 + ((i % cols) + 0.5) * ((b.x1 - b.x0) / cols);
    const cy = b.y0 + (Math.floor(i / cols) + 0.5) * ((b.y1 - b.y0) / rows);
    pts.push(pt(Math.round(cx), Math.round(cy)));
  }
  return pts;
}

/* ---------------- paint ---------------- */

function freePalette() {
  return FREE_PALETTE.map((name) => ({ name, colour: PAINT[name] }));
}

function genPaint(t: Extract<StepTemplate, { module: 'paint' }>, c: Ctx): PaintStep {
  if (t.mode === 'keyed') {
    const layout = paintLayout(t.layout);
    const key = c.ch.key!;
    const symbols: Token[] = Object.keys(key).map((k) => (isNaN(+k) ? (k as ShapeId) : +k));
    const assignable = layout.regions.filter((r) => !r.fixed);
    // every key symbol appears at least once, the rest are random (repeated numbers allowed)
    const pool = c.rng.shuffle([...symbols, ...Array.from({ length: Math.max(0, assignable.length - symbols.length) }, () => c.rng.pick(symbols))]);
    let k = 0;
    const regions: PaintRegion[] = layout.regions.map((r) => ({
      id: r.id, d: r.d, marker: r.marker, symbol: r.fixed ?? pool[k++ % pool.length],
    }));
    return {
      module: 'paint', mode: 'keyed', layout: t.layout, regions,
      key: symbols.map((s) => ({ symbol: s, name: key[String(s)], colour: PAINT[key[String(s)]] })),
    };
  }
  if (t.subject === 'reveal') {
    const prev = c.steps.find((s) => s.module === 'connect');
    if (!prev || prev.module !== 'connect') throw new Error('reveal paint without connect');
    const p = dotPath(prev.path);
    return {
      module: 'paint', mode: 'free', subject: 'reveal', reveal: prev.path, mirror: prev.mirror,
      regions: p.regions.map((r) => ({ id: r.id, d: r.d })), palette: freePalette(),
    };
  }
  if (t.subject === 'matched') {
    const prev = c.steps.find((s) => s.module === 'match') as MatchStep;
    const values = prev.sources.map((s) => s.value).sort((a, b) => (a as number) - (b as number));
    const xs = values.length === 3 ? [500, 760, 1020] : values.map((_, i) => 400 + i * 160);
    return {
      module: 'paint', mode: 'free', subject: 'matched', palette: freePalette(),
      regions: values.map((v, i) => ({ id: `n${v}`, d: '', token: v, x: xs[i], y: 340, size: 230 })),
    };
  }
  const tok = c.target!;
  return {
    module: 'paint', mode: 'free', subject: 'target', holder: t.holder, palette: freePalette(),
    regions: [{ id: 'glyph', d: '', token: tok, x: 750, y: 340, size: 300 }],
  };
}

/* ---------------- match ---------------- */

function genMatch(t: Extract<StepTemplate, { module: 'match' }>, c: Ctx): MatchStep {
  const rng = c.rng;
  let values: Token[];
  if (t.kind === 'sides') values = ['pentagon', 'hexagon', 'octagon'];
  else values = (c.ch.setTargets ?? c.ch.allowedTargets).slice();

  let rounds: Token[][];
  if (t.kind === 'shape') {
    const order = rng.shuffle(values);
    const per = c.support === 0 ? 2 : c.support === 1 ? 3 : 6;
    rounds = [];
    for (let i = 0; i < order.length; i += per) rounds.push(order.slice(i, i + per));
  } else rounds = [values];

  const sources: MatchStep['sources'] = [];
  const dests: MatchStep['dests'] = [];
  const pairMap: Record<string, string> = {};
  const roundIds: string[][] = [];
  const palette = ['#D96B55', '#F2BA53', '#73A97B', '#8CC7D6', '#A698CC', '#EE8B2E'];
  rounds.forEach((vals, r) => {
    const n = vals.length;
    const srcOrder = rng.shuffle(vals);
    let dstOrder = rng.shuffle(vals);
    // avoid a trivially aligned layout when possible
    for (let k = 0; k < 6 && n > 1 && dstOrder.every((v, i) => v === srcOrder[i]); k++) dstOrder = rng.shuffle(vals);
    const ys = (count: number) => Array.from({ length: count }, (_, i) => Math.round(STAGE.y0 + 40 + ((STAGE.y1 - STAGE.y0 + 40) / count) * (i + 0.5)));
    const sy = ys(n);
    const ids: string[] = [];
    srcOrder.forEach((v, i) => {
      const id = `s${r}_${i}`;
      ids.push(id);
      sources.push({ id, value: v, x: 430, y: sy[i] });
    });
    dstOrder.forEach((v, i) => {
      const id = `t${r}_${i}`;
      const d: MatchStep['dests'][number] = { id, value: v, x: 1000, y: sy[i] };
      if (t.kind === 'quantity') d.objects = groupLayout(v as number, rng);
      if (t.kind === 'shape') {
        d.fill = t.style === 'silhouette' || t.style === 'socket' ? undefined : rng.pick(palette);
        d.scale = t.style === 'scaled' || t.style === 'sign' ? rng.pick([0.7, 1.25]) : 1;
      }
      dests.push(d);
    });
    roundIds.push(ids);
  });
  for (const s of sources) {
    const d = dests.find((x) => x.value === s.value && !Object.values(pairMap).includes(x.id) && x.id.split('_')[0].slice(1) === s.id.split('_')[0].slice(1))!;
    pairMap[s.id] = d.id;
  }
  return { module: 'match', kind: t.kind, input: t.input, object: t.object, style: t.style, sources, dests, pairMap, rounds: roundIds };
}

/** Stable, clearly separated arrangement of n objects inside a 300 x 120 group box (local coords). */
export function groupLayout(n: number, rng: Rng): Placed[] {
  const top = n <= 5 ? n : Math.ceil(n / 2);
  const rows = n <= 5 ? [n] : [top, n - top];
  const out: Placed[] = [];
  const gap = 300 / Math.max(top, 1);
  rows.forEach((count, r) => {
    const y = rows.length === 1 ? 0 : r === 0 ? -30 : 30;
    const offset = ((top - count) * gap) / 2;
    for (let i = 0; i < count; i++) out.push({ id: `g${out.length}`, x: Math.round(-150 + offset + gap * (i + 0.5)), y: y + Math.round(rng.range(-3, 3)) });
  });
  return out;
}

/* ---------------- create ---------------- */

const PLACE_SLOTS: Record<string, Pt[]> = {
  pipHat: [pt(760, 205)],
  pipBoots: [pt(690, 520), pt(840, 520)],
  face: [pt(690, 300), pt(810, 300)],
  wagon: [pt(560, 470), pt(680, 470), pt(820, 470), pt(940, 470)],
  horse: [pt(610, 450), pt(670, 450), pt(840, 450), pt(900, 450)],
  nest: [pt(640, 395), pt(705, 380), pt(770, 375), pt(835, 380), pt(900, 395), pt(680, 430), pt(860, 430)],
  basket: [pt(640, 380), pt(720, 370), pt(800, 370), pt(880, 380), pt(680, 430), pt(840, 430), pt(760, 425)],
  house: [pt(650, 330), pt(770, 330), pt(890, 330), pt(650, 455), pt(890, 455)],
  pondEdge: [pt(470, 470), pt(600, 500), pt(1040, 500), pt(1140, 460), pt(560, 400)],
};

function genCreate(t: Extract<StepTemplate, { module: 'create' }>, c: Ctx): CreateStep {
  const rng = c.rng;
  let shape: ShapeId | undefined;
  let target: number;
  if (t.shape === 'target') {
    shape = c.target as ShapeId;
    target = 1;
  } else {
    shape = t.shape;
    target = c.target as number;
  }
  const guides: Placed[] = [];
  if (shape && t.inputs.includes('draw')) {
    const size = target > 5 ? 110 : target > 3 ? 140 : 170;
    const zone = createZone(t.scene);
    const pts = target === 1 ? [pt((zone.x0 + zone.x1) / 2, (zone.y0 + zone.y1) / 2)] : scatter(target, rng, { x0: zone.x0 + size / 2, x1: zone.x1 - size / 2, y0: zone.y0 + size / 2, y1: zone.y1 - size / 2 }, size * 1.08);
    pts.forEach((p, i) => guides.push({ id: `g${i}`, x: p.x, y: p.y, scale: target === 1 ? 260 : size }));
  }
  const slots = (PLACE_SLOTS[t.scene] ?? []).map((p, i) => ({ id: `slot${i}`, x: p.x, y: p.y }));
  return { module: 'create', scene: t.scene, shape, item: t.item, inputs: t.inputs, target, guides, slots };
}

export function createZone(scene: string) {
  switch (scene) {
    case 'bunting':
      return { x0: 300, x1: 1200, y0: 190, y1: 470 };
    case 'tiles':
      return { x0: 300, x1: 1200, y0: 150, y1: 540 };
    default:
      return { x0: 330, x1: 1170, y0: 160, y1: 520 };
  }
}

/* ---------------- validation ---------------- */

export function validateInstance(inst: ActivityInstance): string[] {
  const errs: string[] = [];
  const ch = chapterById(inst.chapterId);
  const inDomain = (t: Token) => ch.allowedTargets.includes(t) || (ch.setTargets ?? []).includes(t);
  if (ch.fixedTarget && inst.target !== ch.fixedTarget) errs.push('fixed target mutated');
  if (inst.target != null && !inDomain(inst.target)) errs.push(`target ${inst.target} outside domain`);
  for (const s of inst.steps) {
    switch (s.module) {
      case 'identify': {
        const toks = s.choices.map((c) => c.token);
        if (toks.filter((t) => t === s.target).length !== 1) errs.push('identify: not exactly one correct');
        if (new Set(toks).size !== toks.length) errs.push('identify: duplicate options');
        if (toks.some((t) => !ch.allowedTargets.includes(t))) errs.push('identify: out-of-domain option');
        checkSpacing(s.choices, 150, errs, 'identify');
        break;
      }
      case 'count': {
        if (s.objects.length !== s.target) errs.push('count: object count != target');
        if (s.choices.filter((c) => c === s.target).length !== 1) errs.push('count: not exactly one correct');
        if (new Set(s.choices).size !== s.choices.length) errs.push('count: duplicate choices');
        if (s.choices.some((c) => !ch.allowedTargets.includes(c))) errs.push('count: out-of-domain choice');
        checkSpacing(s.objects, s.target > 5 ? 90 : 100, errs, 'count');
        break;
      }
      case 'paint': {
        if (!s.regions.length) errs.push('paint: no regions');
        if (s.mode === 'keyed') {
          const keySyms = new Set((s.key ?? []).map((k) => String(k.symbol)));
          if (s.regions.some((r) => !keySyms.has(String(r.symbol)))) errs.push('paint: illegal key symbol');
          if ((s.key ?? []).some((k) => !k.colour)) errs.push('paint: key colour missing');
          if (ch.key) for (const k of s.key ?? []) if (ch.key[String(k.symbol)] !== k.name) errs.push('paint: key differs from source');
        }
        if (new Set(s.regions.map((r) => r.id)).size !== s.regions.length) errs.push('paint: duplicate region ids');
        break;
      }
      case 'trace':
        if (typeof s.token === 'number') {
          if (!glyph(s.token)) errs.push('trace: missing glyph');
        } else if (!isShape(s.token)) errs.push('trace: unknown shape');
        break;
      case 'match': {
        const srcIds = s.sources.map((x) => x.id);
        const dstIds = Object.values(s.pairMap);
        if (srcIds.length !== s.dests.length) errs.push('match: unequal sides');
        if (new Set(dstIds).size !== dstIds.length || dstIds.length !== srcIds.length) errs.push('match: not bijective');
        for (const src of s.sources) {
          const d = s.dests.find((x) => x.id === s.pairMap[src.id]);
          if (!d || d.value !== src.value) errs.push('match: wrong pair');
          if (d?.objects && d.objects.length !== d.value) errs.push('match: group count wrong');
        }
        break;
      }
      case 'connect': {
        const ns = s.dots.map((d) => d.n);
        const p = dotPath(s.path);
        if (ns.length !== p.count || ns.some((n, i) => n !== i + 1)) errs.push('connect: dots not contiguous');
        checkSpacing(s.dots, 40, errs, 'connect');
        break;
      }
      case 'create':
        if (s.target < 1 || s.target > 10) errs.push('create: bad target');
        if (s.inputs.includes('place') && s.slots.length < s.target) errs.push('create: not enough slots');
        break;
      case 'countSides':
        if (s.sides !== sideCount(s.shape) || ![5, 6, 8].includes(s.sides)) errs.push('countSides: bad shape');
        if (s.choices.filter((c) => c === s.sides).length !== 1) errs.push('countSides: not exactly one correct');
        break;
    }
    if ('choices' in s && Array.isArray(s.choices)) {
      for (const c of s.choices as any[]) {
        if (typeof c === 'object' && (c.x < 200 || c.x > 1260 || c.y < 100 || c.y > 700)) errs.push(`${s.module}: offscreen`);
      }
    }
    if (s.module === 'count') for (const o of s.objects) if (o.x < 250 || o.x > 1240 || o.y < 120 || o.y > 560) errs.push('count: offscreen object');
  }
  return errs;
}

function checkSpacing(items: Pt[], minD: number, errs: string[], tag: string) {
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++)
      if (dist(items[i], items[j]) < minD) {
        errs.push(`${tag}: overlap`);
        return;
      }
}
