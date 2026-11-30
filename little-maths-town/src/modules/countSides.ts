import { audio } from '../core/audio';
import { motion, svgEl, svgGroup, tween, ease } from '../core/dom';
import { distToSegment, dist, type Pt } from '../core/geom';
import { voice } from '../core/voice';
import { L } from '../content/lines';
import { shapeVertices } from '../content/shapes';
import type { CountSidesStep, Token } from '../content/types';
import { GameModule } from './base';
import { choiceRow, countBadge, flyTo, pointerControl, tileCenter } from './interact';
import { CrayonStroke } from './sketch';
import { paperCard } from './tools';

const INK = '#293C36';
const CX = 760, CY = 330, R = 190;
const SIDE_COLOURS = ['#D9483B', '#EE8B2E', '#F5CD3A', '#5FAE5C', '#4A86D0', '#8E62B8', '#F29BB8', '#9A6638'];

interface SidesState {
  lit: number[];
}

/** Count sides: light (tap), add a wooden strip to (strip) or trace (trace) every side, then say how many. */
export class CountSidesModule extends GameModule<CountSidesStep> {
  private verts: Pt[] = [];
  private lit: number[] = [];
  private sideEls: SVGGElement[] = [];
  private choices: Map<Token, SVGGElement> | null = null;
  private ink!: SVGGElement;
  private pile: Pt = { x: 330, y: 620 };

  private side(i: number): [Pt, Pt] {
    return [this.verts[i], this.verts[(i + 1) % this.verts.length]];
  }

  async mount() {
    const s = this.step;
    const st = this.stage;
    const rot = (s.rotation * Math.PI) / 180;
    this.verts = shapeVertices(s.shape)!.map((p) => ({
      x: CX + (p.x * Math.cos(rot) - p.y * Math.sin(rot)) * R,
      y: CY + (p.x * Math.sin(rot) + p.y * Math.cos(rot)) * R,
    }));
    svgGroup(paperCard(480, 110, 560, 450, -1), {}, st.layer);
    svgEl('path', { d: `M${this.verts.map((p) => `${p.x} ${p.y}`).join('L')}Z`, fill: '#FFF3D9', stroke: 'none' }, st.layer);
    this.ink = svgGroup('', { 'pointer-events': 'none' }, st.layer);
    this.verts.forEach((_, i) => {
      const [a, b] = this.side(i);
      const g = svgGroup(`
        <path class="hitline" d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="transparent" stroke-width="64" stroke-linecap="round"/>
        <path class="side" d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`, { class: 'side-g' }, st.layer);
      this.sideEls.push(g);
      if (s.mode !== 'trace') pointerControl(st.svg, g, { onTap: () => this.tapSide(i) }, `side ${i + 1}`);
    });
    for (const v of this.verts) svgEl('circle', { cx: v.x, cy: v.y, r: 9, fill: INK, 'pointer-events': 'none' }, st.layer);
    if (s.mode === 'strip') this.buildPile();
    if (s.mode === 'trace') this.bindTrace();

    const restore = (this.host.restore as SidesState | undefined)?.lit ?? [];
    for (const i of restore) this.light(i, true);

    this.startIdle();
    if (this.demoMode) return;
    const text = s.mode === 'tap' ? L.tapSides() : s.mode === 'strip' ? L.stripSides() : L.traceSides();
    await st.prompt(text, [text]);
    if (this.lit.length === this.verts.length) this.ask();
  }

  private plank(a: Pt, b: Pt): string {
    const len = dist(a, b);
    const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    return `<g transform="translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${ang})"><rect x="${-len / 2 - 4}" y="-11" width="${len + 8}" height="22" rx="8" fill="url(#woodGrain)" stroke="${INK}" stroke-width="3.5"/><circle cx="${-len / 2 + 10}" r="3" fill="${INK}"/><circle cx="${len / 2 - 10}" r="3" fill="${INK}"/></g>`;
  }

  private buildPile() {
    const st = this.stage;
    const g = svgGroup(`${[0, 1, 2].map((k) => `<g transform="translate(0 ${-k * 14}) rotate(${k * 3 - 3})"><rect x="-70" y="-11" width="140" height="22" rx="8" fill="url(#woodGrain)" stroke="${INK}" stroke-width="3.5"/></g>`).join('')}`, { class: 'pile', transform: `translate(${this.pile.x} ${this.pile.y})` }, st.layer);
    let drag: SVGGElement | null = null;
    pointerControl(st.svg, g, {
      onStart: (p) => {
        if (this.blocked() || this.choices) return;
        drag = svgGroup(`<rect x="-70" y="-11" width="140" height="22" rx="8" fill="url(#woodGrain)" stroke="${INK}" stroke-width="3.5"/>`, { transform: `translate(${p.x} ${p.y})`, 'pointer-events': 'none' }, st.fx);
        audio.play('wood');
      },
      onMove: (p) => drag?.setAttribute('transform', `translate(${p.x} ${p.y}) scale(1.05)`),
      onEnd: (p, moved) => {
        drag?.remove();
        drag = null;
        if (!moved) return;
        const i = this.verts.findIndex((_, k) => !this.lit.includes(k) && distToSegment(p, ...this.side(k)) < 60);
        if (i >= 0) this.light(i);
        else audio.play('soft', { vol: 0.4 });
      },
      onTap: () => {
        const i = this.verts.findIndex((_, k) => !this.lit.includes(k));
        if (i >= 0 && !this.blocked()) motion(this.sideEls[i], 'm-pulse', 800);
      },
    }, 'wooden strips');
  }

  private bindTrace() {
    const st = this.stage;
    let stroke: CrayonStroke | null = null;
    let side = -1, from: Pt | null = null;
    for (const [i, g] of this.sideEls.entries())
      pointerControl(st.svg, g, {
        threshold: 3,
        onStart: (p) => {
          if (this.blocked() || this.lit.includes(i) || this.choices) return;
          side = i;
          const [a, b] = this.side(i);
          from = dist(p, a) < dist(p, b) ? a : b;
          stroke = new CrayonStroke(this.ink, SIDE_COLOURS[this.lit.length % SIDE_COLOURS.length], 16);
          stroke.add(p, null);
          audio.swish();
        },
        onMove: (p) => {
          if (!stroke || side < 0) return;
          const [a, b] = this.side(side);
          if (distToSegment(p, a, b) > 60) return;
          stroke.add(p, 'pencil');
          const to = from === a ? b : a;
          if (dist(p, to) < 40 && stroke.length > dist(a, b) * 0.55) {
            stroke = null;
            audio.stopDrawing();
            this.light(side);
            side = -1;
          }
        },
        onEnd: () => {
          audio.stopDrawing();
          if (stroke) {
            const s = stroke;
            void tween(300, (t) => s.path.setAttribute('opacity', String(1 - t))).then(() => s.remove());
          }
          stroke = null;
          side = -1;
        },
        onTap: () => this.tapSide(i),
      }, `side ${i + 1}`);
  }

  private tapSide(i: number) {
    if (this.blocked() || this.choices) return;
    if (this.lit.includes(i)) {
      motion(this.sideEls[i], 'm-wobble', 400);
      audio.play('tick', { vol: 0.5 });
      return;
    }
    if (this.step.mode === 'strip') {
      const [a, b] = this.side(i);
      const g = svgGroup(`<rect x="-70" y="-11" width="140" height="22" rx="8" fill="url(#woodGrain)" stroke="${INK}" stroke-width="3.5"/>`, { 'pointer-events': 'none' }, this.stage.fx);
      this.busy = true;
      void flyTo(g, this.pile, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 350).then(() => {
        g.remove();
        this.busy = false;
        this.light(i);
      });
      return;
    }
    this.light(i);
  }

  private light(i: number, silent = false) {
    if (this.lit.includes(i)) return;
    this.lit.push(i);
    const k = this.lit.length;
    const [a, b] = this.side(i);
    const g = this.sideEls[i];
    const colour = SIDE_COLOURS[(k - 1) % SIDE_COLOURS.length];
    if (this.step.mode === 'strip') svgGroup(this.plank(a, b), { 'pointer-events': 'none' }, g);
    else {
      const p = svgEl('path', { d: `M${a.x} ${a.y}L${b.x} ${b.y}`, stroke: colour, 'stroke-width': 18, 'stroke-linecap': 'round', filter: 'url(#crayon)', 'pointer-events': 'none' }, g);
      if (!silent) {
        const len = dist(a, b);
        p.setAttribute('stroke-dasharray', `${len}`);
        void tween(260, (t) => p.setAttribute('stroke-dashoffset', String(len * (1 - t))), ease.outCubic);
      }
    }
    // badge just outside the side
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = mx - CX, dy = my - CY, dl = Math.hypot(dx, dy) || 1;
    countBadge(this.stage.layer, mx + (dx / dl) * 46, my + (dy / dl) * 46, k, colour);
    if (silent) return;
    audio.countNote(k - 1);
    if (this.step.mode === 'strip') audio.play('wood', { rate: 0.9 + k * 0.04 });
    void voice.say(L.countWord(k));
    this.subStepCorrect();
    this.host.saveState({ lit: [...this.lit] } satisfies SidesState);
    if (k === this.verts.length) setTimeout(() => !this.disposed && this.ask(), 800);
  }

  private ask() {
    if (this.choices) return;
    this.choices = choiceRow(this.stage.svg, this.stage.layer, this.step.choices, (v, g) => void this.choose(v as number, g), { cx: 820, label: (v) => `${v}` });
    void this.stage.prompt(L.howManySides(), [L.howManySides()]);
  }

  private async choose(v: number, g: SVGGElement) {
    if (this.blocked()) return;
    if (v === this.step.sides) {
      this.busy = true;
      audio.play('correct');
      motion(g.firstElementChild!, 'm-bounce', 800);
      const c = tileCenter(g);
      this.stage.burst(c.x, c.y - 40);
      this.stage.pose('happy', 2000);
      this.sideEls.forEach((el, i) => setTimeout(() => motion(el, 'm-pulse', 400), i * 100));
      await voice.say(L.hasSides(this.step.shape));
      this.busy = false;
      this.finish();
    } else {
      motion(g.firstElementChild!, 'm-wobble', 600);
      audio.play('wood', { rate: 0.8 });
      await this.wrong();
    }
  }

  async showHint(level: 1 | 2) {
    const st = this.stage;
    if (!this.choices) {
      const i = this.verts.findIndex((_, k) => !this.lit.includes(k));
      st.replay();
      if (i < 0) return;
      const [a, b] = this.side(i);
      motion(this.sideEls[i], 'm-pulse', 1000);
      if (level === 2) {
        await st.hand.drag([a, b], 700);
        st.hand.hide();
        this.light(i);
      }
      return;
    }
    await voice.say(L.countTogether());
    for (let k = 0; k < this.lit.length; k++) {
      motion(this.sideEls[this.lit[k]], 'm-pulse', 500);
      audio.countNote(k);
      await voice.say(L.countWord(k + 1));
    }
    if (level === 2) {
      const g = this.choices.get(this.step.sides);
      if (g) {
        await st.hand.moveTo(tileCenter(g));
        motion(g.firstElementChild!, 'm-pulse', 1400);
        st.hand.hide();
      }
    }
  }

  async demo() {
    const st = this.stage;
    await voice.say(L.watchMe());
    const [a, b] = this.side(0);
    if (this.step.mode === 'trace') await st.hand.drag([a, b], 800);
    else {
      await st.hand.moveTo({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      await st.hand.tap();
    }
    motion(this.sideEls[0], 'm-pulse', 700);
    audio.countNote(0);
    await voice.say(L.countWord(1));
    st.hand.hide();
  }

  dispose() {
    super.dispose();
    audio.stopDrawing(true);
  }
}
