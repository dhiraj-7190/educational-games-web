import { CHAPTERS, chapterById, ZONES } from '../content/chapters';
import type { ActivityInstance, Evidence, SupportLevel, ZoneId } from '../content/types';
import type { SaveData } from '../core/store';

const RANK: Record<Evidence, number> = { independent: 0, attempt: 1, stamp: 1, hinted: 2, guided: 3, skipped: 4 };

/** The activity-level evidence is the most supported step outcome. */
export function activityEvidence(steps: Evidence[]): Evidence {
  if (!steps.length) return 'skipped';
  return steps.reduce((a, b) => (RANK[b] > RANK[a] ? b : a));
}

export interface CompletionResult {
  firstCompletion: boolean;
  rewarded: boolean;
  unlocked: string[];
  newZone: ZoneId | null;
  rewardId: string;
  sticker: string | null;
}

export function nextChapterIds(id: string): string[] {
  const n = parseInt(id.slice(1), 10);
  if (n === 10) return ['K11', 'K12']; // K11 is optional revision; K12 never waits for it
  if (n === 11) return [];
  if (n >= 30) return [];
  return [`K${String(n + 1).padStart(2, '0')}`];
}

export function isZoneUnlocked(save: SaveData, zone: ZoneId) {
  const z = ZONES.find((x) => x.id === zone)!;
  return z.chapters.some((c) => save.chapters[c].unlocked);
}

export function recordCompletion(save: SaveData, inst: ActivityInstance, stepEvidence: Evidence[], colour: string): CompletionResult {
  const ch = save.chapters[inst.chapterId];
  const ev = activityEvidence(stepEvidence);
  const res: CompletionResult = { firstCompletion: false, rewarded: false, unlocked: [], newZone: null, rewardId: chapterById(inst.chapterId).reward.id, sticker: null };

  // idempotent: retries, double taps and reloads never double-reward
  if (save.rewardedInstances.includes(inst.instanceId)) return res;
  save.rewardedInstances.push(inst.instanceId);
  if (save.rewardedInstances.length > 400) save.rewardedInstances = save.rewardedInstances.slice(-400);

  ch.plays++;
  ch.variantLastPlayed[inst.variantId] = Date.now();
  ch.evidence[ev]++;
  save.stats.activities++;
  if (inst.target != null) ch.coverage[String(inst.target)] = (ch.coverage[String(inst.target)] ?? 0) + 1;
  else for (const t of chapterById(inst.chapterId).coverageTargets) ch.coverage[String(t)] = (ch.coverage[String(t)] ?? 0) + 1;

  updateSkill(save, inst.chapterId, ev);

  if (!ch.guidedDone) {
    ch.guidedDone = true;
    ch.firstCompletedAt = Date.now();
    res.firstCompletion = true;
    save.town[res.rewardId] = { colour, at: Date.now(), style: 0 };
    for (const next of nextChapterIds(inst.chapterId)) {
      const was = save.chapters[next];
      if (was && !was.unlocked) {
        const zoneBefore = isZoneUnlocked(save, chapterById(next).zone);
        was.unlocked = true;
        res.unlocked.push(next);
        if (!zoneBefore) res.newZone = chapterById(next).zone;
      }
    }
  } else {
    const item = save.town[res.rewardId];
    if (item) {
      item.colour = colour;
      item.style = (item.style + 1) % 4;
    }
  }
  const sticker = `${inst.variantId}`;
  if (!save.stickers.some((s) => s.id === sticker)) {
    save.stickers.push({ id: sticker, chapterId: inst.chapterId, at: Date.now() });
    res.sticker = sticker;
  }
  res.rewarded = true;
  return res;
}

export function recordSkip(save: SaveData, inst: ActivityInstance) {
  save.chapters[inst.chapterId].evidence.skipped++;
}

/**
 * Support tuning: 3 independent successes among the last 4 valid attempts reduces support one level;
 * 2 consecutive assisted attempts increases support. Skips and unscored attempts do not change it.
 */
export function updateSkill(save: SaveData, chapterId: string, ev: Evidence) {
  const s = (save.skills[chapterId] ??= { support: 0, history: [] });
  if (ev === 'skipped' || ev === 'attempt' || ev === 'stamp') return;
  s.history.push(ev === 'independent' ? 'ok' : 'help');
  s.history = s.history.slice(-4);
  const h = s.history;
  if (h.length >= 2 && h[h.length - 1] === 'help' && h[h.length - 2] === 'help') {
    s.support = Math.max(0, s.support - 1) as SupportLevel;
    s.history = [];
  } else if (h.filter((x) => x === 'ok').length >= 3) {
    s.support = Math.min(2, s.support + 1) as SupportLevel;
    s.history = [];
  }
}

export function supportFor(save: SaveData, chapterId: string): SupportLevel {
  if (save.adult.supportOverride !== 'auto') return save.adult.supportOverride;
  const ch = save.chapters[chapterId];
  if (!ch.guidedDone) return 0;
  return save.skills[chapterId]?.support ?? 1;
}

export function frontierChapter(save: SaveData, zone?: ZoneId): string | null {
  for (const c of CHAPTERS) {
    if (zone && c.zone !== zone) continue;
    if (c.status === 'provisional') continue;
    const p = save.chapters[c.id];
    if (p.unlocked && !p.guidedDone) return c.id;
  }
  return null;
}

export function zoneProgress(save: SaveData, zone: ZoneId) {
  const z = ZONES.find((x) => x.id === zone)!;
  return z.chapters.map((id) => ({ id, unlocked: save.chapters[id].unlocked, done: save.chapters[id].guidedDone }));
}

export function unlockAll(save: SaveData) {
  for (const c of CHAPTERS) save.chapters[c.id].unlocked = true;
}
