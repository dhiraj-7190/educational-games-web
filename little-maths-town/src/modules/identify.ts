import { audio } from '../core/audio';
import { motion, svgGroup, tween, ease } from '../core/dom';
import { voice } from '../core/voice';
import { holderSvg } from '../art/holders';
import { L } from '../content/lines';
import type { IdentifyStep } from '../content/types';
import { GameModule } from './base';
import { onTap } from './interact';

/** Identify: find the requested numeral or shape among scene props (or meet a single fixed focus number). */
export class IdentifyModule extends GameModule<IdentifyStep> {
  private els = new Map<string, SVGGElement>();

  async mount() {
    const s = this.step;
    const st = this.stage;
    const fixed = s.fixed;
    s.choices.forEach((c, i) => {
      const scale = fixed ? 2.1 : s.choices.length > 3 ? 0.95 : 1.15;
      const outer = svgGroup('', { class: 'pick-holder', transform: `translate(${c.x} ${c.y}) scale(${scale})` }, st.layer);
      const inner = svgGroup(holderSvg(s.holder, c.token, 0, 0, 1, i + (this.host.instance.seed % 5)), { class: 'anim holder-inner' }, outer);
      inner.style.animationDelay = `${i * 90}ms`;
      motion(inner, 'm-pop', 500);
      setTimeout(() => !this.disposed && inner.classList.add('m-float'), 600 + i * 90);
      (inner as SVGElement).style.setProperty('--float-delay', `${(i * 0.37) % 1.4}s`);
      this.els.set(c.id, outer);
      onTap(st.svg, outer, () => void this.pick(c.id), `${c.token}`);
    });
    this.startIdle();
    if (this.demoMode) return;
    if (fixed) {
      await st.prompt(L.thisIs(s.target), [L.thisIs(s.target), L.sayWithMe(s.target), L.tapIt(s.target)], s.target);
    } else {
      await st.prompt(L.find(s.target), [L.find(s.target)], s.target);
    }
  }

  private async pick(id: string) {
    if (this.blocked()) return;
    const s = this.step;
    const c = s.choices.find((x) => x.id === id)!;
    const outer = this.els.get(id)!;
    const inner = outer.firstElementChild as SVGGElement;
    if (c.token === s.target) {
      this.done = true;
      audio.play('correct');
      audio.sparkleRun(4);
      inner.classList.remove('m-float');
      motion(inner, 'm-bounce', 900);
      const tf = outer.getAttribute('transform')!;
      this.stage.burst(c.x, c.y - 30);
      this.stage.pose('happy', 1800);
      for (const [oid, g] of this.els) if (oid !== id) g.style.opacity = '0.45';
      await voice.say([L.bang(s.target)]);
      await tween(300, (t) => outer.setAttribute('transform', `${tf} scale(${1 + 0.08 * Math.sin(t * Math.PI)})`), ease.inOut);
      this.done = false;
      this.finish();
    } else {
      audio.play('wood', { rate: 0.8 });
      motion(inner, 'm-wobble', 600);
      await this.wrong([L.thatIs(c.token)]);
    }
  }

  private correctEl() {
    const c = this.step.choices.find((x) => x.token === this.step.target)!;
    return { c, g: this.els.get(c.id)! };
  }

  async showHint(level: 1 | 2) {
    const st = this.stage;
    const { c, g } = this.correctEl();
    await voice.say(L.find(this.step.target));
    if (level === 1) {
      motion(g.firstElementChild!, 'm-pulse', 1600);
      return;
    }
    await st.hand.moveTo({ x: c.x + 10, y: c.y + 10 });
    await st.hand.tap();
    motion(g.firstElementChild!, 'm-pulse', 1600);
    await voice.say(L.thisIs(this.step.target));
    st.hand.hide();
  }

  async demo() {
    const st = this.stage;
    const { c, g } = this.correctEl();
    await voice.say(L.watchMe());
    await st.hand.moveTo({ x: c.x + 10, y: c.y + 10 });
    await st.hand.tap();
    motion(g.firstElementChild!, 'm-bounce', 700);
    audio.play('pluck');
    await voice.say(L.thisIs(this.step.target));
    st.hand.hide();
  }
}
