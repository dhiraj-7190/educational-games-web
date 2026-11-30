import { audio } from '../core/audio';
import { ease, motion, svgEl, svgGroup, testHook, tween } from '../core/dom';
import { dist, type Pt } from '../core/geom';
import { voice } from '../core/voice';
import { markerSvg } from '../art/tokens';
import { dotPath } from '../content/dotpaths';
import { L } from '../content/lines';
import type { ConnectStep } from '../content/types';
import { GameModule } from './base';
import { pointerControl } from './interact';
import { PICTURE, paperCard } from './tools';

const INK = '#293C36';
const LINE = '#4A86D0';

interface ConnectState {
  reached: number;
}

/** Connect: drag a crayon line from dot to dot in order (or tap the next dot); the picture appears at the end. */
export class ConnectModule extends GameModule<ConnectStep> {
  private dotEls: SVGGElement[] = [];
  private reached = 1; // dots connected so far (dot 1 is the start)
  private lines!: SVGGElement;
  private rubber!: SVGPathElement;
  private pic!: SVGGElement;
  private closed = false;

  private toStage(p: Pt): Pt {
    return { x: PICTURE.x + p.x * PICTURE.s, y: PICTURE.y + p.y * PICTURE.s };
  }

  async mount() {
    const s = this.step;
    const st = this.stage;
    const path = dotPath(s.path);
    const first = path.outline[0], last = path.outline[path.outline.length - 1];
    this.closed = dist(first, last) < 4;
    svgGroup(paperCard(PICTURE.x - 40, PICTURE.y - 20, 400 * PICTURE.s + 80, 400 * PICTURE.s + 40, 0.8), {}, st.layer);
    this.pic = svgGroup('', { transform: `translate(${PICTURE.x} ${PICTURE.y}) scale(${PICTURE.s})` }, st.layer);
    const inner = svgGroup('', s.mirror ? { transform: 'translate(400 0) scale(-1 1)' } : {}, this.pic);
    svgGroup(path.pre, { opacity: 0.55, class: 'pre', 'pointer-events': 'none' }, inner);
    this.lines = svgGroup('', { 'pointer-events': 'none', filter: 'url(#crayon)' }, st.layer);
    this.rubber = svgEl('path', { fill: 'none', stroke: LINE, 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0, 'pointer-events': 'none' }, st.layer);

    const hit = svgEl('rect', { x: 230, y: 110, width: 1050, height: 500, fill: 'transparent' }, st.layer);
    s.dots.forEach((d, i) => {
      const p = this.toStage(d);
      // label offset away from the picture centre
      const c = this.toStage({ x: 200, y: 200 });
      const ang = Math.atan2(p.y - c.y, p.x - c.x);
      const lx = p.x + Math.cos(ang) * 38, ly = p.y + Math.sin(ang) * 38;
      const g = svgGroup(`<g class="mwrap">
        <circle class="halo" r="30" fill="#F2BA53" opacity="0"/>
        <circle class="dot" r="15" fill="${i === 0 ? '#5FAE5C' : '#FFFDF6'}" stroke="${INK}" stroke-width="4"/>
        <g transform="translate(${lx - p.x} ${ly - p.y})"><circle r="19" fill="#FFF3D9" opacity=".85"/>${markerSvg(d.n, 0, 1, 26)}</g></g>`,
        { class: 'cdot', transform: `translate(${p.x} ${p.y})` }, st.layer);
      (g.firstElementChild as SVGElement).style.animationDelay = `${i * 50}ms`;
      motion(g, 'm-pop', 400 + i * 50);
      this.dotEls.push(g);
      pointerControl(st.svg, g, { onTap: () => this.tapDot(i) }, `dot ${d.n}`);
    });
    this.bindDrag(hit);
    testHook('debugClosed', () => this.closed);
    const restore = (this.host.restore as ConnectState | undefined)?.reached ?? 1;
    for (let k = 1; k < restore; k++) this.connectTo(k, true);
    this.markNext();
    this.startIdle();
    if (this.demoMode) return;
    await st.prompt(L.joinDots(s.dots.length), [L.joinDots(s.dots.length), L.startAtOne()]);
  }

  private dotPos(i: number): Pt {
    return this.toStage(this.step.dots[i % this.step.dots.length]);
  }

  private get total() {
    return this.step.dots.length + (this.closed ? 1 : 0);
  }

  private markNext() {
    this.dotEls.forEach((g, i) => {
      const halo = g.querySelector('.halo') as SVGCircleElement;
      const next = i === this.reached % this.step.dots.length && this.reached < this.total;
      halo.setAttribute('opacity', next ? '0.55' : '0');
      g.classList.toggle('next', next);
      const cur = i === (this.reached - 1) % this.step.dots.length;
      (g.querySelector('.dot') as SVGCircleElement).setAttribute('fill', i < this.reached || cur ? '#5FAE5C' : '#FFFDF6');
    });
  }

  private bindDrag(hit: SVGRectElement) {
    const st = this.stage;
    let active = false;
    const targets: Element[] = [hit, ...this.dotEls];
    for (const t of targets)
      pointerControl(st.svg, t, {
        threshold: 4,
        onStart: (p) => {
          if (this.blocked()) return;
          active = dist(p, this.dotPos(this.reached - 1)) < 60;
          if (!active) return;
          this.rubber.setAttribute('opacity', '0.75');
          audio.swish();
        },
        onMove: (p) => {
          if (!active) return;
          const a = this.dotPos(this.reached - 1);
          this.rubber.setAttribute('d', `M${a.x} ${a.y}L${p.x} ${p.y}`);
          audio.drawing('pencil', 0.8);
          if (this.reached < this.total && dist(p, this.dotPos(this.reached)) < 36) {
            this.connectTo(this.reached);
            if (this.reached >= this.total) {
              active = false;
              this.rubber.setAttribute('opacity', '0');
            }
          } else {
            // reached a wrong dot by dragging? gentle wobble, no line
            const wrong = this.step.dots.findIndex((_, i) => i !== this.reached % this.step.dots.length && i !== this.reached - 1 && i >= this.reached && dist(p, this.dotPos(i)) < 26);
            if (wrong >= 0) {
              active = false;
              this.rubber.setAttribute('opacity', '0');
              audio.stopDrawing();
              motion(this.dotEls[wrong], 'm-wobble', 500);
              void this.wrong();
            }
          }
        },
        onEnd: () => {
          active = false;
          this.rubber.setAttribute('opacity', '0');
          audio.stopDrawing();
        },
      });
  }

  private tapDot(i: number) {
    if (this.blocked()) return;
    if (i === this.reached % this.step.dots.length && this.reached < this.total) this.connectTo(this.reached);
    else if (i !== this.reached - 1) {
      motion(this.dotEls[i], 'm-wobble', 500);
      void this.wrong();
    }
  }

  private connectTo(k: number, silent = false) {
    const a = this.dotPos(k - 1), b = this.dotPos(k);
    const line = svgEl('path', { d: `M${a.x} ${a.y}L${b.x} ${b.y}`, stroke: LINE, 'stroke-width': 12, 'stroke-linecap': 'round', fill: 'none' }, this.lines);
    this.reached = k + 1;
    this.markNext();
    if (silent) return;
    const len = dist(a, b);
    line.setAttribute('stroke-dasharray', `${len}`);
    void tween(180, (t) => line.setAttribute('stroke-dashoffset', String(len * (1 - t))));
    audio.countNote(k % 10);
    motion(this.dotEls[k % this.step.dots.length], 'm-pop', 400);
    this.subStepCorrect();
    this.host.saveState({ reached: this.reached } satisfies ConnectState);
    if (this.reached >= this.total) void this.reveal();
  }

  private async reveal() {
    this.busy = true;
    audio.stopDrawing();
    const s = this.step;
    const p = dotPath(s.path);
    const inner = this.pic.firstElementChild as SVGGElement;
    const outline = svgEl('path', {
      d: p.regions.map((r) => r.d).join(' '),
      fill: '#FFFDF6', stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round', opacity: 0,
    }, inner);
    const post = svgGroup(p.post, { opacity: 0 }, inner);
    audio.play('whoosh', { vol: 0.5 });
    await tween(600, (t) => {
      outline.setAttribute('opacity', String(t));
      post.setAttribute('opacity', String(t));
      this.lines.setAttribute('opacity', String(1 - t * 0.7));
      this.dotEls.forEach((g) => g.setAttribute('opacity', String(1 - t)));
    }, ease.inOut);
    inner.querySelector('.pre')?.setAttribute('opacity', '1');
    audio.play('success');
    motion(this.pic, 'm-bounce', 900);
    this.stage.burst(PICTURE.x + 200 * PICTURE.s, PICTURE.y + 200 * PICTURE.s);
    this.stage.pose('happy', 2000);
    await voice.say(L.made(s.path));
    this.busy = false;
    this.finish();
  }

  async showHint(level: 1 | 2) {
    const st = this.stage;
    const nextIdx = this.reached % this.step.dots.length;
    const nextN = this.step.dots[nextIdx].n;
    await voice.say(this.reached === 1 ? L.startAtOne() : L.countWord(nextN));
    motion(this.dotEls[nextIdx], 'm-pulse', 1400);
    if (level === 2) {
      await st.hand.drag([this.dotPos(this.reached - 1), this.dotPos(this.reached)], 700);
      st.hand.hide();
      this.connectTo(this.reached);
    }
  }

  async demo() {
    const st = this.stage;
    await voice.say(L.watchMe());
    const a = this.dotPos(0), b = this.dotPos(1);
    const tmp = svgEl('path', { stroke: LINE, 'stroke-width': 12, 'stroke-linecap': 'round', fill: 'none', opacity: 0.7 }, this.lines);
    await st.hand.drag([a, b], 900, (p) => tmp.setAttribute('d', `M${a.x} ${a.y}L${p.x} ${p.y}`));
    audio.countNote(1);
    st.hand.hide();
    await tween(300, (t) => tmp.setAttribute('opacity', String(0.7 * (1 - t))));
    tmp.remove();
  }

  dispose() {
    super.dispose();
    audio.stopDrawing(true);
  }
}
