import type { ActivityInstance, Evidence, SupportLevel, ZoneId } from '../content/types';

export interface ChapterProgress {
  unlocked: boolean;
  guidedDone: boolean;
  plays: number;
  firstCompletedAt?: number;
  variantLastPlayed: Record<string, number>;
  coverage: Record<string, number>;
  evidence: Record<Evidence, number>;
}

export interface SkillState {
  support: SupportLevel;
  history: ('ok' | 'help')[];
}

export interface Prefs {
  muted: boolean;
  voice: boolean;
  music: boolean;
  sfx: boolean;
  reducedMotion: boolean;
  hintDelay: number;
  pipSide: 'left' | 'right';
  visitLength: number;
  subtitles: boolean;
}

export interface AdultSettings {
  mode: 'guided' | 'mixed';
  includeK11: boolean;
  disabledVariants: string[];
  supportOverride: 'auto' | SupportLevel;
  rangeFrom: number;
  rangeTo: number;
}

export interface ActiveActivity {
  instance: ActivityInstance;
  stepIndex: number;
  stepEvidence: Evidence[];
  stepState: unknown;
  source: PlaySource;
}

export type PlaySource = { kind: 'adventure'; zone?: ZoneId } | { kind: 'mixed' } | { kind: 'assigned'; chapterId: string };

export interface SaveData {
  version: 1;
  createdAt: number;
  chapters: Record<string, ChapterProgress>;
  skills: Record<string, SkillState>;
  recent: { sig: string; core: string; module: string; at: number }[];
  town: Record<string, { colour: string; at: number; style: number }>;
  stickers: { id: string; chapterId: string; at: number }[];
  rewardedInstances: string[];
  seenTutorials: string[];
  prefs: Prefs;
  adult: AdultSettings;
  active: ActiveActivity | null;
  log: { at: number; msg: string }[];
  lastZone?: ZoneId;
  stats: { activities: number; minutes: number };
}

const KEY = 'little-maths-town.save';

export function defaultSave(): SaveData {
  const chapters: Record<string, ChapterProgress> = {};
  for (let i = 1; i <= 30; i++) {
    const id = `K${String(i).padStart(2, '0')}`;
    chapters[id] = {
      unlocked: i === 1,
      guidedDone: false,
      plays: 0,
      variantLastPlayed: {},
      coverage: {},
      evidence: { independent: 0, hinted: 0, guided: 0, skipped: 0, attempt: 0, stamp: 0 },
    };
  }
  return {
    version: 1,
    createdAt: Date.now(),
    chapters,
    skills: {},
    recent: [],
    town: {},
    stickers: [],
    rewardedInstances: [],
    seenTutorials: [],
    prefs: {
      muted: false, voice: true, music: true, sfx: true, reducedMotion: false, hintDelay: 10, pipSide: 'left', visitLength: 4, subtitles: true,
    },
    adult: { mode: 'guided', includeK11: false, disabledVariants: [], supportOverride: 'auto', rangeFrom: 1, rangeTo: 30 },
    active: null,
    log: [],
    stats: { activities: 0, minutes: 0 },
  };
}

function migrate(raw: any): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object' || raw.version !== 1) return base;
  return {
    ...base,
    ...raw,
    prefs: { ...base.prefs, ...(raw.prefs ?? {}) },
    adult: { ...base.adult, ...(raw.adult ?? {}) },
    chapters: Object.fromEntries(Object.entries(base.chapters).map(([k, v]) => [k, { ...v, ...(raw.chapters?.[k] ?? {}) }])),
  };
}

export interface Storage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

const memory = new Map<string, string>();
const memStorage: Storage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => void memory.set(k, v),
  removeItem: (k) => void memory.delete(k),
};

function storage(): Storage {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('__lmt', '1');
      localStorage.removeItem('__lmt');
      return localStorage;
    }
  } catch {
    /* private mode */
  }
  return memStorage;
}

export class Store {
  data: SaveData;
  private st: Storage;
  private listeners = new Set<() => void>();
  constructor(st?: Storage) {
    this.st = st ?? storage();
    let raw: unknown = null;
    try {
      raw = JSON.parse(this.st.getItem(KEY) ?? 'null');
    } catch {
      raw = null;
    }
    this.data = migrate(raw);
  }
  save() {
    try {
      this.st.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* quota */
    }
    this.listeners.forEach((l) => l());
  }
  onChange(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  reset() {
    const prefs = this.data.prefs;
    const adult = this.data.adult;
    this.data = defaultSave();
    this.data.prefs = prefs;
    this.data.adult = adult;
    this.save();
  }
  log(msg: string) {
    this.data.log.unshift({ at: Date.now(), msg });
    this.data.log = this.data.log.slice(0, 100);
    this.save();
  }
  get isReturning() {
    return this.data.stats.activities > 0 || this.data.active != null;
  }
}
