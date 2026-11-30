import { audio } from '../core/audio';
import { motion, svgGroup, wait } from '../core/dom';
import { dist, type Pt } from '../core/geom';
import { voice } from '../core/voice';
import { objectSvg } from '../art/objects';
import { L } from '../content/lines';
import type { ContainerKind, CountStep, Token } from '../content/types';
import { GameModule } from './base';
import { choiceRow, countBadge, flyTo, pointerControl, tileCenter } from './interact';

const INK = '#293C36';
const CONTAINER_AT: Pt = { x: 1040, y: 380 };

function containerSvg(kind: ContainerKind): string {
  const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round"`;
  switch (kind) {
    case 'basket':
      return `<path d="M-150 -40 Q0 -190 150 -40" fill="none" stroke="#A06A3A" stroke-width="16" stroke-linecap="round"/>
        <path d="M-150 -40 Q0 -190 150 -40" fill="none" stroke="${INK}" stroke-width="4" opacity=".4"/>
        <path d="M-180 -40 H180 L150 120 H-150Z" fill="#D9A066" ${S}/>
        <path d="M-170 0 H170 M-160 40 H160 M-155 80 H155" stroke="#A06A3A" stroke-width="6"/>
        <path d="M-120 -40 L-100 120 M-60 -40 L-50 120 M0 -40 V120 M60 -40 L50 120 M120 -40 L100 120" stroke="#A06A3A" stroke-width="4" opacity=".7"/>
        <rect x="-190" y="-54" width="380" height="26" rx="13" fill="#C98F55" ${S}/>`;
    case 'tray':
      return `<path d="M-190 40 L-170 110 H170 L190 40Z" fill="#C98F55" ${S}/>
        <rect x="-200" y="-110" width="400" height="160" rx="22" fill="url(#woodGrainLight)" ${S}/>
        <rect x="-176" y="-88" width="352" height="116" rx="14" fill="#FFF3D9" stroke="${INK}" stroke-width="3" opacity=".9"/>`;
    case 'mat':
      return `<ellipse cx="0" cy="20" rx="200" ry="110" fill="#73A97B" ${S}/>
        <ellipse cx="0" cy="20" rx="170" ry="86" fill="none" stroke="#FFF3D9" stroke-width="4" stroke-dasharray="14 12" opacity=".8"/>`;
    case 'wagon':
      return `<rect x="-200" y="-90" width="400" height="160" rx="18" fill="#D96B55" ${S}/>
        <rect x="-180" y="-72" width="360" height="122" rx="12" fill="#F29BB8" opacity=".35"/>
        <path d="M200 -10 L270 -40" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
        <circle cx="-120" cy="90" r="38" fill="#293C36"/><circle cx="-120" cy="90" r="14" fill="#F2BA53"/>
        <circle cx="120" cy="90" r="38" fill="#293C36"/><circle cx="120" cy="90" r="14" fill="#F2BA53"/>`;
  }
}

function containerSlots(n: number): Pt[] {
  const perRow = n <= 5 ? n : Math.ceil(n / 2);
  const rows = n <= 5 ? 1 : 2;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / perRow), k = i % perRow;
    const inRow = r === 0 ? Math.min(perRow, n) : n - perRow;
    const w = Math.min(330, inRow * 68);
    out.push({ x: CONTAINER_AT.x - w / 2 + (w / inRow) * (k + 0.5), y: CONTAINER_AT.y - (rows === 2 ? 34 : 0) + r * 68 - 18 });
  }
  return out;
}

interface CountState {
  counted: string[];
}

/** Count: tap each object once (or move each into a container), then choose how many. */
export class CountModule extends GameModule<CountStep> {
  private objs = new Map<string, { outer: SVGGElement; inner: SVGGElement; home: Pt; at: Pt }>();
  private counted: string[] = [];
  private badges = new Map<string, SVGGElement>();
  private choices: Map<Token, SVGGElement> | null = null;
  private slots: Pt[] = [];
  private size = 100;

  async mount() {
    const s = this.step;
    const st = this.stage;
    this.size = s.target > 5 ? 92 : 108;
    if (s.mode === 'move') {
      const c = svgGroup(containerSvg(s.container ?? 'basket'), { class: 'container', transform: `translate(${CONTAINER_AT.x} ${CONTAINER_AT.y})` }, st.layer);
      motion(c, 'm-pop', 500);
      this.slots = containerSlots(s.target);
    }
    s.objects.forEach((o, i) => {
      const outer = svgGroup('', { class: 'count-obj', transform: `translate(${o.x} ${o.y})` }, st.layer);
      const inner = svgGroup(objectSvg(s.object, 0, 0, this.size), { class: 'anim' }, outer);
      inner.style.animationDelay = `${i * 70}ms`;
      motion(inner, 'm-pop', 450);
      setTimeout(() => {
        if (this.disposed) return;
        inner.classList.add('m-float');
        inner.style.setProperty('--float-delay', `${(i * 0.41) % 1.6}s`);
      }, 700);
      this.objs.set(o.id, { outer, inner, home: { x: o.x, y: o.y }, at: { x: o.x, y: o.y } });
      this.bind(o.id);
    });
    const restore = (this.host.restore as CountState | undefined)?.counted ?? [];
    for (const id of restore) this.countOne(id, true);

    this.startIdle();
    if (this.demoMode) return;
    const text = s.mode === 'move' ? L.countMove(s.object, s.container ?? 'basket') : L.countTap(s.object);
    await st.prompt(text, [text]);
    if (this.counted.length === s.target) this.askHowMany();
  }

  private bind(id: string) {
    const st = this.stage;
    const o = this.objs.get(id)!;
    if (this.step.mode === 'tap') {
      pointerControl(st.svg, o.outer, { onTap: () => this.tapObj(id) }, `${this.step.object}`);
      return;
    }
    let grab: Pt | null = null;
    pointerControl(st.svg, o.outer, {
      onStart: (p) => {
        if (this.blocked() || this.counted.includes(id)) return;
        grab = { x: p.x - o.at.x, y: p.y - o.at.y };
        o.inner.classList.remove('m-float');
        o.outer.parentNode!.appendChild(o.outer);
        audio.play('tap', { rate: 1.2 });
      },
      onMove: (p) => {
        if (!grab) return;
        o.at = { x: p.x - grab.x, y: p.y - grab.y };
        o.outer.setAttribute('transform', `translate(${o.at.x} ${o.at.y}) scale(1.1)`);
      },
      onEnd: (_p, moved) => {
        if (!grab) return;
        grab = null;
        if (!moved) return;
        if (dist(o.at, CONTAINER_AT) < 230) void this.drop(id);
        else {
          audio.play('soft', { vol: 0.4 });
          void flyTo(o.outer, o.at, o.home, 380).then(() => (o.at = { ...o.home }));
        }
      },
      onTap: () => {
        if (this.blocked() || this.counted.includes(id)) return;
        void this.drop(id);
      },
    }, `${this.step.object}`);
  }

  private tapObj(id: string) {
    if (this.blocked() || this.choices) return;
    if (this.counted.includes(id)) {
      motion(this.objs.get(id)!.inner, 'm-wobble', 500);
      audio.play('tick', { vol: 0.5 });
      return;
    }
    this.countOne(id);
  }

  private async drop(id: string) {
    const o = this.objs.get(id)!;
    const slot = this.slots[this.counted.length];
    this.busy = true;
    await flyTo(o.outer, o.at, slot, 380, 0.72);
    this.busy = false;
    o.at = slot;
    audio.play('snap', { rate: 0.9 + this.counted.length * 0.05 });
    this.countOne(id);
  }

  private countOne(id: string, silent = false) {
    const o = this.objs.get(id)!;
    this.counted.push(id);
    const k = this.counted.length;
    if (this.step.mode === 'move') {
      const slot = this.slots[k - 1];
      o.at = slot;
      o.outer.setAttribute('transform', `translate(${slot.x} ${slot.y}) scale(0.72)`);
      o.inner.classList.remove('m-float');
    }
    const bx = o.at.x + (this.step.mode === 'move' ? 0 : this.size * 0.42);
    const by = o.at.y - (this.step.mode === 'move' ? 50 : this.size * 0.42);
    this.badges.set(id, countBadge(this.stage.layer, bx, by, k));
    o.outer.classList.add('counted');
    if (!silent) {
      audio.countNote(k - 1);
      audio.critter(this.step.object, k);
      motion(o.inner, 'm-hop', 500);
      void voice.say(L.countWord(k));
      this.subStepCorrect();
      this.host.saveState({ counted: [...this.counted] } satisfies CountState);
      if (k === this.step.target) setTimeout(() => !this.disposed && this.askHowMany(), 900);
    }
  }

  private askHowMany() {
    if (this.choices || this.disposed) return;
    const s = this.step;
    this.choices = choiceRow(this.stage.svg, this.stage.layer, s.choices, (v, g) => void this.choose(v as number, g), {
      cx: 740,
      label: (v) => `${v}`,
    });
    void this.stage.prompt(L.howMany(s.object), [L.howMany(s.object)]);
  }

  private async choose(v: number, g: SVGGElement) {
    if (this.blocked()) return;
    const s = this.step;
    if (v === s.target) {
      this.busy = true;
      audio.play('correct');
      motion(g.firstElementChild!, 'm-bounce', 800);
      const c = tileCenter(g);
      this.stage.burst(c.x, c.y - 40);
      this.stage.pose('happy', 2200);
      // everyone hops in a happy wave
      this.counted.forEach((id, i) => setTimeout(() => {
        if (this.disposed) return;
        motion(this.objs.get(id)!.inner, 'm-hop', 500);
        audio.countNote(i);
      }, i * 120));
      await voice.say(L.result(s.target, s.object));
      this.busy = false;
      this.finish();
    } else {
      audio.play('wood', { rate: 0.8 });
      motion(g.firstElementChild!, 'm-wobble', 600);
      await this.wrong();
    }
  }

  /** Count together: every object pulses in order with its number. */
  private async countTogether(withHand: boolean) {
    const st = this.stage;
    await voice.say(L.countTogether());
    const ids = this.counted.length ? this.counted : [...this.objs.keys()];
    for (let i = 0; i < ids.length; i++) {
      const o = this.objs.get(ids[i])!;
      if (withHand) await st.hand.moveTo({ x: o.at.x + 10, y: o.at.y + 10 }, 320);
      motion(o.inner, 'm-hop', 450);
      const b = this.badges.get(ids[i]);
      if (b) motion(b.firstElementChild!, 'm-pulse', 500);
      audio.countNote(i);
      await voice.say(L.countWord(i + 1));
      await wait(120);
    }
    st.hand.hide();
  }

  async showHint(level: 1 | 2) {
    const st = this.stage;
    if (!this.choices) {
      // still counting: point at the next uncounted object
      const next = [...this.objs.entries()].find(([id]) => !this.counted.includes(id));
      st.replay();
      if (next) {
        await st.hand.moveTo({ x: next[1].at.x + 10, y: next[1].at.y + 10 });
        await st.hand.tap();
        if (level === 2) {
          st.hand.hide();
          if (this.step.mode === 'move') await this.drop(next[0]);
          else this.countOne(next[0]);
        }
      }
      st.hand.hide();
      return;
    }
    await this.countTogether(level === 2);
    const g = this.choices.get(this.step.target);
    if (level === 2 && g) {
      await st.hand.moveTo(tileCenter(g));
      motion(g.firstElementChild!, 'm-pulse', 1600);
      await voice.say(L.countWord(this.step.target));
      st.hand.hide();
    }
  }

  async demo() {
    const st = this.stage;
    await voice.say(L.watchMe());
    const o = [...this.objs.values()][0];
    await st.hand.moveTo({ x: o.at.x + 10, y: o.at.y + 10 });
    if (this.step.mode === 'move') {
      await st.hand.tap();
      await st.hand.drag([o.at, CONTAINER_AT], 700, (p) => o.outer.setAttribute('transform', `translate(${p.x} ${p.y}) scale(1.1)`));
      await flyTo(o.outer, CONTAINER_AT, o.home, 380);
      o.outer.setAttribute('transform', `translate(${o.home.x} ${o.home.y})`);
    } else {
      await st.hand.tap();
      motion(o.inner, 'm-hop', 500);
      audio.countNote(0);
      const b = countBadge(st.layer, o.at.x + this.size * 0.42, o.at.y - this.size * 0.42, 1);
      await voice.say(L.countWord(1));
      await wait(500);
      b.remove();
    }
    st.hand.hide();
  }
}
