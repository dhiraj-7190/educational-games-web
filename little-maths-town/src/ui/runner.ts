import { audio } from '../core/audio';
import { htmlEl, svgEl, testHook, wait } from '../core/dom';
import type { PlaySource } from '../core/store';
import { voice } from '../core/voice';
import { rewardSvg } from '../art/town';
import { ICONS } from '../art/icons';
import { chapterById } from '../content/chapters';
import { L } from '../content/lines';
import type { ActivityInstance, Evidence } from '../content/types';
import { recordCompletion, recordSkip, type CompletionResult } from '../engine/progress';
import { nextActivity, recordRecent } from '../engine/scheduler';
import { GameModule, type ModuleHost } from '../modules/base';
import { createModule } from '../modules/index';
import type { App } from './app';
import { Stage } from './stage';

/**
 * Plays one activity: intro, first-encounter tutorials, the step sequence (resumable after reload),
 * then the reward. Calls back into the app for navigation.
 */
export class ActivityRunner {
  stage!: Stage;
  private module: GameModule | null = null;
  private aborted = false;
  private colour = '#F2BA53';

  constructor(private app: App, private source: PlaySource, private resume: boolean) {}

  private get save() {
    return this.app.store.data;
  }

  async start() {
    const store = this.app.store;
    let inst: ActivityInstance;
    if (this.resume && this.save.active) {
      inst = this.save.active.instance;
      this.source = this.save.active.source;
    } else {
      const pick = nextActivity(this.save, this.source, (m) => store.log(m));
      inst = pick.instance;
      this.save.active = { instance: inst, stepIndex: 0, stepEvidence: [], stepState: null, source: this.source };
      recordRecent(this.save, inst);
      store.save();
    }
    this.save.lastZone = inst.zone;
    this.stage = new Stage(this.app.game, inst.zone, {
      onHome: () => this.home(),
      onSkip: () => void this.skip(),
      showSubtitles: this.save.prefs.subtitles,
    });
    if (this.save.prefs.pipSide === 'right') this.stage.root.classList.add('pip-right');
    voice.preload(this.linesFor(inst));
    await this.play(inst);
  }

  private linesFor(inst: ActivityInstance) {
    return [L.intro(inst.variantId), L.watchMe(), L.yourTurn(), ...Array.from({ length: 6 }, (_, i) => L.praise(i))];
  }

  private async play(inst: ActivityInstance) {
    const active = this.save.active!;
    const st = this.stage;
    st.setPebbles(inst.steps.length, active.stepIndex);
    if (active.stepIndex === 0 && !active.stepState) {
      const resident = ['pond', 'workshop', 'square'].includes(inst.zone);
      if (resident) void st.showResident(true);
      st.pose('wave', 1600);
      audio.play('chime', { vol: 0.5 });
      await st.prompt(L.intro(inst.variantId), [L.intro(inst.variantId)]);
      if (this.aborted) return;
      if (resident) void st.showResident(false);
    }
    for (let i = active.stepIndex; i < inst.steps.length; i++) {
      if (this.aborted) return;
      st.setPebbles(inst.steps.length, i);
      const ev = await this.runStep(inst, i);
      if (this.aborted) return;
      active.stepEvidence.push(ev);
      active.stepIndex = i + 1;
      active.stepState = null;
      this.app.store.save();
      st.setPebbles(inst.steps.length, i + 1);
      await st.pause(500);
      st.clear();
    }
    if (this.aborted) return;
    const res = recordCompletion(this.save, inst, active.stepEvidence, this.colour);
    this.save.active = null;
    this.app.store.save();
    this.app.visitCount++;
    await this.reward(inst, res);
  }

  private host(inst: ActivityInstance, i: number, demo: boolean, resolve: (ev: Evidence) => void): ModuleHost {
    const active = this.save.active!;
    return {
      stage: this.stage,
      instance: inst,
      stepIndex: i,
      prefs: this.save.prefs,
      demo,
      restore: demo ? undefined : active.stepState ?? undefined,
      onEvent: () => {},
      complete: (ev, info) => {
        if (info?.colour) this.colour = info.colour;
        resolve(ev);
      },
      saveState: (state) => {
        if (demo) return;
        active.stepState = state;
        this.app.store.save();
      },
    };
  }

  private async runStep(inst: ActivityInstance, i: number): Promise<Evidence> {
    const step = inst.steps[i];
    const mech = GameModule.mechanic(step);
    const st = this.stage;
    if (!this.save.seenTutorials.includes(mech) && !this.save.active!.stepState) {
      const tag = htmlEl('div', { class: 'tutorial-tag' }, st.root, 'Watch Pip');
      const demo = createModule(this.host(inst, i, true, () => {}), step);
      this.module = demo;
      await demo.mount();
      await wait(250);
      if (this.aborted) return 'skipped';
      await demo.demo();
      demo.dispose();
      tag.remove();
      if (this.aborted) return 'skipped';
      st.clear();
      this.save.seenTutorials.push(mech);
      this.app.store.save();
      await voice.say(L.yourTurn());
      st.pose('point', 900);
    }
    return new Promise<Evidence>((resolve) => {
      const m = createModule(this.host(inst, i, false, (ev) => {
        m.dispose();
        resolve(ev);
      }), step);
      this.module = m;
      testHook('module', m);
      void m.mount();
    });
  }

  private async reward(inst: ActivityInstance, res: CompletionResult) {
    const st = this.stage;
    const ch = chapterById(inst.chapterId);
    st.setActions([]);
    st.setPromptText('');
    audio.play('complete');
    st.pose('happy', 2600);
    const ov = htmlEl('div', { class: 'overlay reward' }, st.root);
    const card = htmlEl('div', { class: 'sheet reward-card' }, ov);
    htmlEl('h2', {}, card, ch.reward.label);
    const art = svgEl('svg', { viewBox: '-80 -70 160 140', class: 'reward-art' }, card);
    art.innerHTML = rewardSvg(ch.reward.id, this.save.town[ch.reward.id]?.colour ?? this.colour, this.save.town[ch.reward.id]?.style ?? 0);
    if (res.sticker) {
      const s = htmlEl('div', { class: 'sticker-new' }, card);
      s.innerHTML = `<span class="sticker-dot">${inst.variantId.slice(-1)}</span><span>New sticker!</span>`;
    }
    const row = htmlEl('div', { class: 'row-buttons' }, card);
    const tired = this.app.visitCount >= this.save.prefs.visitLength;
    const more = htmlEl('button', { class: 'btn big go', type: 'button', 'aria-label': 'Play more' }, row);
    more.innerHTML = `${ICONS.next}<span class="label">More</span>`;
    const home = htmlEl('button', { class: 'btn big', type: 'button', 'aria-label': 'Home' }, row);
    home.innerHTML = `${ICONS.map}<span class="label">Town</span>`;
    if (tired) more.classList.remove('go');
    this.app.burstConfetti(ov);
    void (async () => {
      await voice.say([L.madeForTown(), ...(res.sticker ? [L.newSticker()] : []), tired ? L.picnicRest() : L.playMoreOrHome()]);
    })();
    more.addEventListener('click', () => {
      audio.play('tap');
      this.destroy();
      if (tired) this.app.visitCount = 0;
      this.app.startActivity(this.source, false);
    });
    home.addEventListener('click', () => {
      audio.play('tap');
      this.destroy();
      this.app.showMap(res.newZone ?? undefined);
    });
  }

  private home() {
    this.aborted = true;
    this.module?.dispose();
    this.destroy();
    this.app.showMap();
  }

  private async skip() {
    if (!this.save.active) return;
    this.aborted = true;
    this.module?.dispose();
    recordSkip(this.save, this.save.active.instance);
    this.save.active = null;
    this.app.store.save();
    await voice.say(L.skipOk());
    this.destroy();
    this.app.startActivity(this.source, false);
  }

  destroy() {
    this.aborted = true;
    this.module?.dispose();
    this.stage?.destroy();
  }
}
