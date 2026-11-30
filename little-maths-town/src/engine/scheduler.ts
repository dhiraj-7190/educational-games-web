import { CHAPTERS, chapterById } from '../content/chapters';
import type { ActivityInstance, ChapterConfig, Token, VariantConfig, ZoneId } from '../content/types';
import { Rng, newSeed } from '../core/rng';
import type { PlaySource, SaveData } from '../core/store';
import { coreSignature, instantiate, usesSingleTarget, validateInstance, variantTargets } from './generator';
import { frontierChapter, supportFor } from './progress';

export interface Pick {
  instance: ActivityInstance;
  firstVisit: boolean;
}

function enabledVariants(save: SaveData, ch: ChapterConfig): VariantConfig[] {
  const v = ch.variants.filter((x) => !save.adult.disabledVariants.includes(x.id));
  return v.length ? v : ch.variants;
}

function inRange(save: SaveData, id: string) {
  const n = parseInt(id.slice(1), 10);
  return n >= save.adult.rangeFrom && n <= save.adult.rangeTo;
}

export function eligibleMixed(save: SaveData, zone?: ZoneId): ChapterConfig[] {
  const pool = CHAPTERS.filter((c) => {
    const p = save.chapters[c.id];
    if (!p.unlocked) return false;
    if (zone && c.zone !== zone) return false;
    if (!zone && c.status === 'provisional' && !save.adult.includeK11) return false;
    return inRange(save, c.id);
  });
  return pool.length ? pool : CHAPTERS.filter((c) => save.chapters[c.id].unlocked);
}

/** 50% weak/due, 30% fresh/under-represented, 20% confident review; empty pools renormalise. */
export function pickMixedChapter(save: SaveData, pool: ChapterConfig[], rng: Rng): ChapterConfig {
  const lastCore = save.recent[0]?.core.split('|')[0];
  const candidates = pool.length > 1 ? pool.filter((c) => c.id !== lastCore) : pool;
  const plays = candidates.map((c) => save.chapters[c.id].plays);
  const median = plays.slice().sort((a, b) => a - b)[Math.floor(plays.length / 2)] ?? 0;
  const weak: ChapterConfig[] = [], fresh: ChapterConfig[] = [], confident: ChapterConfig[] = [];
  for (const c of candidates) {
    const s = save.skills[c.id];
    const p = save.chapters[c.id];
    const unseen = c.coverageTargets.some((t) => !p.coverage[String(t)]);
    if (!s || s.support === 0 || s.history[s.history.length - 1] === 'help' || unseen) weak.push(c);
    else if (s.support === 2) confident.push(c);
    else fresh.push(c);
    if (p.plays <= median && !fresh.includes(c) && !weak.includes(c)) fresh.push(c);
  }
  const pools = [weak, fresh, confident];
  const weights = [0.5, 0.3, 0.2].map((w, i) => (pools[i].length ? w : 0));
  const chosen = rng.weighted(pools, weights);
  return rng.pick(chosen.length ? chosen : candidates);
}

function pickVariant(save: SaveData, ch: ChapterConfig, firstVisit: boolean, rng: Rng): VariantConfig {
  const vs = enabledVariants(save, ch);
  if (firstVisit) return vs[0];
  const lastModule = save.recent[0]?.module;
  const p = save.chapters[ch.id];
  const sorted = vs
    .map((v) => ({ v, t: p.variantLastPlayed[v.id] ?? 0, r: rng.next() }))
    .sort((a, b) => a.t - b.t || a.r - b.r);
  const alt = sorted.find((x) => x.v.steps[0].module !== lastModule);
  return (alt ?? sorted[0]).v;
}

function pickTarget(save: SaveData, ch: ChapterConfig, v: VariantConfig, rng: Rng): Token | null {
  if (!usesSingleTarget(ch, v)) return null;
  const dom = variantTargets(ch, v);
  const cov = save.chapters[ch.id].coverage;
  const weights = dom.map((t) => 1 / (1 + (cov[String(t)] ?? 0)) ** 2);
  return rng.weighted(dom, weights);
}

export function buildInstance(save: SaveData, ch: ChapterConfig, firstVisit: boolean, log?: (m: string) => void): ActivityInstance {
  const recentCores = save.recent.slice(0, 3).map((r) => r.core);
  let best: ActivityInstance | null = null;
  for (let attempt = 0; attempt < 10; attempt++) {
    const seed = newSeed();
    const rng = new Rng(seed);
    const v = pickVariant(save, ch, firstVisit, rng);
    const target = pickTarget(save, ch, v, rng);
    const inst = instantiate(ch, v, { seed, support: supportFor(save, ch.id), target });
    const errs = validateInstance(inst);
    if (errs.length) {
      log?.(`Invalid instance ${inst.instanceId}: ${errs.join(', ')}`);
      continue;
    }
    if (!best) best = inst;
    if (!recentCores.includes(coreSignature(inst)) || firstVisit) return inst;
  }
  if (best) return best;
  return fallbackInstance(ch, log);
}

/** Prevalidated instance for the same chapter if generation fails. */
export function fallbackInstance(ch: ChapterConfig, log?: (m: string) => void): ActivityInstance {
  for (let seed = 1; seed < 200; seed++) {
    for (const v of ch.variants) {
      const inst = instantiate(ch, v, { seed, support: 0 });
      if (!validateInstance(inst).length) return { ...inst, fallback: true };
    }
  }
  log?.(`No valid fallback for ${ch.id}`);
  throw new Error(`No valid instance for ${ch.id}`);
}

export function nextActivity(save: SaveData, source: PlaySource, log?: (m: string) => void): Pick {
  const rng = new Rng(newSeed());
  if (source.kind === 'assigned') {
    const ch = chapterById(source.chapterId);
    return { instance: buildInstance(save, ch, false, log), firstVisit: false };
  }
  if (source.kind === 'adventure' || save.adult.mode === 'guided') {
    const zone = source.kind === 'adventure' ? source.zone : undefined;
    const front = frontierChapter(save, zone) ?? (zone ? null : frontierChapter(save));
    if (front) {
      const ch = chapterById(front);
      const first = save.chapters[front].plays === 0;
      return { instance: buildInstance(save, ch, first, log), firstVisit: first };
    }
    if (zone) {
      const ch = pickMixedChapter(save, eligibleMixed(save, zone), rng);
      return { instance: buildInstance(save, ch, false, log), firstVisit: false };
    }
  }
  const ch = pickMixedChapter(save, eligibleMixed(save), rng);
  return { instance: buildInstance(save, ch, false, log), firstVisit: false };
}

export function recordRecent(save: SaveData, inst: ActivityInstance) {
  save.recent.unshift({ sig: inst.signature, core: coreSignature(inst), module: inst.steps[0].module, at: Date.now() });
  save.recent = save.recent.slice(0, 12);
}
