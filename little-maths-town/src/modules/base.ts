import { audio } from '../core/audio';
import { voice } from '../core/voice';
import { L } from '../content/lines';
import type { ActivityInstance, Evidence, StepInstance } from '../content/types';
import type { Prefs } from '../core/store';
import type { Stage } from '../ui/stage';

export type ModuleEvent = 'step_started' | 'attempt' | 'hint_used' | 'step_completed';

export interface ModuleHost {
  stage: Stage;
  instance: ActivityInstance;
  stepIndex: number;
  prefs: Prefs;
  demo: boolean;
  restore?: unknown;
  onEvent(type: ModuleEvent, data?: Record<string, unknown>): void;
  complete(evidence: Evidence, info?: { colour?: string }): void;
  saveState(state: unknown): void;
}

/**
 * Shared lifecycle for the eight interaction modules:
 * mount -> (input / hints) -> complete(evidence); serialize / dispose.
 * Implements the no-punishment feedback ladder and idle hints.
 */
export abstract class GameModule<S extends StepInstance = StepInstance> {
  attempts = 0;
  hinted = false;
  guided = false;
  busy = false;
  done = false;
  protected disposed = false;
  private idleTimer = 0;
  private idleFired = 0;

  constructor(protected host: ModuleHost, protected step: S) {}

  get stage() {
    return this.host.stage;
  }
  get demoMode() {
    return this.host.demo;
  }

  /** Render and give the instruction. */
  abstract mount(): Promise<void>;
  /** 1 = replay prompt and point; 2 = demonstrate, then let the child finish. */
  abstract showHint(level: 1 | 2): Promise<void>;
  /** Tutorial: perform an example with the hand. */
  abstract demo(): Promise<void>;

  serialize(): unknown {
    return null;
  }

  dispose() {
    this.disposed = true;
    clearInterval(this.idleTimer);
  }

  /** Mechanic key used for first-encounter tutorials. */
  static mechanic(step: StepInstance): string {
    switch (step.module) {
      case 'count':
        return `count:${step.mode}`;
      case 'paint':
        return `paint:${step.mode}`;
      case 'trace':
        return `trace:${step.mode}`;
      case 'match':
        return `match:${step.input}`;
      case 'create':
        return `create:${step.inputs[0]}`;
      case 'countSides':
        return `countSides:${step.mode}`;
      case 'identify':
        return step.fixed ? 'identify:fixed' : 'identify';
      default:
        return step.module;
    }
  }

  protected startIdle() {
    if (this.demoMode) return;
    clearInterval(this.idleTimer);
    this.stage.lastInput = performance.now();
    this.idleTimer = window.setInterval(() => {
      if (this.disposed || this.done || this.busy || voice.speaking) return;
      const limit = Math.max(8, Math.min(12, this.host.prefs.hintDelay)) * 1000 * (1 + this.idleFired * 0.5);
      if (this.stage.idleFor() > limit) {
        this.idleFired++;
        this.stage.lastInput = performance.now();
        this.hinted = true;
        this.host.onEvent('hint_used', { level: 1, reason: 'idle' });
        void this.withBusy(() => this.showHint(1));
      }
    }, 500);
  }

  protected async withBusy<T>(fn: () => Promise<T>): Promise<T> {
    this.busy = true;
    try {
      return await fn();
    } finally {
      this.busy = false;
    }
  }

  /** Feedback ladder: gentle retry, then hint, then guided demonstration. Never a buzzer or lost progress. */
  protected async wrong(first: string[] = []) {
    if (this.busy || this.done) return;
    this.attempts++;
    this.host.onEvent('attempt', { correct: false, attempt: this.attempts });
    audio.play('soft', { vol: 0.5 });
    this.stage.pose('encourage', 1600);
    await this.withBusy(async () => {
      if (this.attempts === 1) {
        await voice.say([...first, L.tryAnother()]);
      } else if (this.attempts === 2) {
        this.hinted = true;
        this.host.onEvent('hint_used', { level: 1 });
        await this.showHint(1);
      } else {
        this.guided = true;
        this.host.onEvent('hint_used', { level: 2 });
        await this.showHint(2);
      }
    });
  }

  /** Reset the per-action ladder after a correct sub-step (multi-part tasks). */
  protected subStepCorrect() {
    this.attempts = 0;
    this.host.onEvent('attempt', { correct: true });
  }

  protected evidence(): Evidence {
    return this.guided ? 'guided' : this.hinted ? 'hinted' : 'independent';
  }

  protected finish(ev?: Evidence, info?: { colour?: string }) {
    if (this.done) return;
    this.done = true;
    clearInterval(this.idleTimer);
    this.host.onEvent('step_completed', { evidence: ev ?? this.evidence() });
    this.host.complete(ev ?? this.evidence(), info);
  }

  /** Guard used at the top of input handlers. */
  protected blocked() {
    return this.busy || this.done || this.disposed;
  }

  protected praise() {
    return L.praise(Math.floor(Math.random() * 6));
  }
}
