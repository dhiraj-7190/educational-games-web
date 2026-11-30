import { audio } from '../core/audio';
import { ease, motion, svgEl, svgGroup, tween } from '../core/dom';
import type { Pt } from '../core/geom';
import { voice } from '../core/voice';
import { objectSvg } from '../art/objects';
import { shapeD, woodTileSvg } from '../art/tokens';
import { L } from '../content/lines';
import { sideCount, type ShapeId } from '../content/shapes';
import type { MatchStep, Token } from '../content/types';
import { GameModule } from './base';
import { flyTo, pointerControl } from './interact';
import { CrayonStroke } from './sketch';

const INK = '#293C36';
const LINE_COLOURS = ['#D9483B', '#4A86D0', '#5FAE5C', '#8E62B8', '#EE8B2E', '#F29BB8'];

interface MatchState {
  matched: string[];
}

type Src = MatchStep['sources'][number];
type Dst = MatchStep['dests'][number];

/** Match: join each item to its partner with a crayon line, by dragging it there, or by tapping both. */
export class MatchModule extends GameModule<MatchStep> {
  private round = 0;
  private matched = new Set<string>();
  private srcEls = new Map<string, SVGGElement>();
  private dstEls = new Map<string, SVGGElement>();
  private roundG!: SVGGElement;
  private selected: string | null = null;
  private lineG!: SVGGElement;

  async mount() {
    const restore = (this.host.restore as MatchState | undefined)?.matched ?? [];
    restore.forEach((id) => this.matched.add(id));
    while (this.round < this.step.rounds.length - 1 && this.step.rounds[this.round].every((id) => this.matched.has(id))) this.round++;
    this.renderRound();
    this.startIdle();
    if (this.demoMode) return;
    const k = this.step.kind;
    const text = k === 'quantity' ? L.matchQuantity() : k === 'shape' ? L.matchShapes() : L.matchSides();
    await this.stage.prompt(text, [text]);
  }

  private get roundSources(): Src[] {
    return this.step.sources.filter((s) => this.step.rounds[this.round].includes(s.id));
  }
  private dstOf(srcId: string): Dst {
    return this.step.dests.find((d) => d.id === this.step.pairMap[srcId])!;
  }
  private roundDests(): Dst[] {
    return this.roundSources.map((s) => this.dstOf(s.id)).sort((a, b) => a.y - b.y);
  }

  private renderRound() {
    const st = this.stage;
    this.roundG?.remove();
    this.srcEls.clear();
    this.dstEls.clear();
    this.roundG = svgGroup('', { class: 'match-round' }, st.layer);
    this.lineG = svgGroup('', { 'pointer-events': 'none', filter: 'url(#crayon)' }, this.roundG);
    this.roundDests().forEach((d, i) => {
      const g = svgGroup(`<g class="anim">${this.dstArt(d)}</g>`, { class: 'dst', transform: `translate(${d.x} ${d.y})` }, this.roundG);
      motion(g.firstElementChild!, 'm-pop', 450);
      (g.firstElementChild as SVGElement).style.animationDelay = `${i * 80}ms`;
      this.dstEls.set(d.id, g);
      pointerControl(st.svg, g, { onTap: () => this.tapDst(d.id) }, this.label(d.value, true));
    });
    this.roundSources.forEach((s, i) => {
      const g = svgGroup(`<g class="anim">${this.srcArt(s)}</g>`, { class: 'src', transform: `translate(${s.x} ${s.y})` }, this.roundG);
      motion(g.firstElementChild!, 'm-pop', 450);
      (g.firstElementChild as SVGElement).style.animationDelay = `${i * 80}ms`;
      this.srcEls.set(s.id, g);
      this.bindSrc(s);
    });
    for (const s of this.roundSources) if (this.matched.has(s.id)) this.showMatched(s, true);
  }

  private label(v: Token, dest: boolean) {
    if (this.step.kind === 'quantity') return dest ? `group of ${v}` : `number ${v}`;
    if (this.step.kind === 'sides') return dest ? `${sideCount(v as ShapeId)} sides` : `${v}`;
    return `${v}`;
  }

  private srcArt(s: Src): string {
    if (this.step.kind === 'sides') {
      return `<circle r="70" fill="#FFF8E6" stroke="${INK}" stroke-width="4"/><path d="${shapeD(s.value as ShapeId, 0, 0, 56)}" fill="#A698CC" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
    }
    return woodTileSvg(s.value, 0, 0, 110);
  }

  private dstArt(d: Dst): string {
    const k = this.step.kind;
    if (k === 'quantity') {
      const objs = (d.objects ?? []).map((o) => objectSvg(this.step.object ?? 'apple', o.x, o.y, 58)).join('');
      return `<rect x="-180" y="-62" width="360" height="124" rx="22" fill="#FFF8E6" stroke="${INK}" stroke-width="4" filter="url(#roughSoft)"/>${objs}`;
    }
    if (k === 'sides') return woodTileSvg(sideCount(d.value as ShapeId), 0, 0, 104);
    const shape = d.value as ShapeId;
    const r = 52 * (d.scale ?? 1);
    switch (this.step.style) {
      case 'silhouette':
        return `<path d="${shapeD(shape, 0, 0, r)}" fill="${INK}" opacity=".78"/>`;
      case 'socket':
        return `<rect x="-74" y="-66" width="148" height="132" rx="20" fill="url(#woodGrain)" stroke="${INK}" stroke-width="4"/><path d="${shapeD(shape, 0, 0, r)}" fill="#5b3c22" stroke="${INK}" stroke-width="3"/><path d="${shapeD(shape, 2, 4, r * 0.9)}" fill="#7a5532" opacity=".6"/>`;
      case 'stamp':
        return `<rect x="-66" y="-66" width="132" height="132" fill="#FFFDF6" stroke="${INK}" stroke-width="3" stroke-dasharray="7 5"/><path d="${shapeD(shape, 0, 0, r * 0.9)}" fill="${d.fill ?? '#8CC7D6'}" stroke="${INK}" stroke-width="4"/>`;
      default:
        return `<path d="${shapeD(shape, 0, 0, r)}" fill="${d.fill ?? '#F2BA53'}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
    }
  }

  private srcAnchor(s: Src): Pt {
    return { x: s.x + 62, y: s.y };
  }
  private dstAnchor(d: Dst): Pt {
    return { x: d.x - (this.step.kind === 'quantity' ? 182 : 70), y: d.y };
  }

  private dstAt(p: Pt): Dst | undefined {
    const wide = this.step.kind === 'quantity';
    return this.roundDests().find((d) => Math.abs(p.x - d.x) < (wide ? 190 : 90) && Math.abs(p.y - d.y) < (wide ? 70 : 85));
  }

  private bindSrc(s: Src) {
    const st = this.stage;
    const g = this.srcEls.get(s.id)!;
    let stroke: CrayonStroke | null = null;
    let at: Pt = { x: s.x, y: s.y };
    let grab: Pt | null = null;
    const colour = LINE_COLOURS[this.step.sources.indexOf(s) % LINE_COLOURS.length];
    pointerControl(st.svg, g, {
      threshold: 8,
      onStart: (p) => {
        if (this.blocked() || this.matched.has(s.id)) return;
        if (this.step.input === 'drag') {
          grab = { x: p.x - s.x, y: p.y - s.y };
          g.parentNode!.appendChild(g);
        } else {
          stroke = new CrayonStroke(this.lineG, colour, 12);
          stroke.add(this.srcAnchor(s), null);
        }
        audio.play('tap', { rate: 1.15 });
      },
      onMove: (p) => {
        if (grab) {
          at = { x: p.x - grab.x, y: p.y - grab.y };
          g.setAttribute('transform', `translate(${at.x} ${at.y}) scale(1.08)`);
        } else if (stroke) stroke.add(p, 'pencil');
        const over = this.dstAt(p);
        this.dstEls.forEach((el, id) => el.classList.toggle('hover', over?.id === id));
      },
      onEnd: (p, moved) => {
        audio.stopDrawing();
        this.dstEls.forEach((el) => el.classList.remove('hover'));
        if (!moved) {
          stroke?.remove();
          stroke = null;
          grab = null;
          return;
        }
        const d = this.dstAt(p);
        if (grab) {
          grab = null;
          if (d && d.id === this.step.pairMap[s.id]) void this.match(s);
          else {
            void flyTo(g, at, { x: s.x, y: s.y }, 350).then(() => (at = { x: s.x, y: s.y }));
            if (d) void this.wrongPair(d);
          }
          return;
        }
        const line = stroke;
        stroke = null;
        if (d && d.id === this.step.pairMap[s.id]) {
          line?.remove();
          void this.match(s);
        } else {
          if (line) void tween(400, (t) => line.path.setAttribute('opacity', String(1 - t))).then(() => line.remove());
          if (d) void this.wrongPair(d);
        }
      },
      onTap: () => this.tapSrc(s.id),
    }, this.label(s.value, false));
  }

  private tapSrc(id: string) {
    if (this.blocked() || this.matched.has(id)) return;
    this.srcEls.forEach((g, k) => g.classList.toggle('selected', k === id));
    this.selected = id;
    audio.play('pluck', { rate: 1.1 });
    motion(this.srcEls.get(id)!.firstElementChild!, 'm-hop', 400);
  }

  private tapDst(id: string) {
    if (this.blocked()) return;
    if (!this.selected) {
      motion(this.dstEls.get(id)!.firstElementChild!, 'm-wobble', 400);
      return;
    }
    const s = this.step.sources.find((x) => x.id === this.selected)!;
    if (this.step.pairMap[s.id] === id) void this.match(s);
    else void this.wrongPair(this.step.dests.find((d) => d.id === id)!);
  }

  private async wrongPair(d: Dst) {
    const el = this.dstEls.get(d.id);
    if (el) motion(el.firstElementChild!, 'm-wobble', 500);
    await this.wrong();
  }

  private showMatched(s: Src, instant = false) {
    const d = this.dstOf(s.id);
    const g = this.srcEls.get(s.id)!;
    const colour = LINE_COLOURS[this.step.sources.indexOf(s) % LINE_COLOURS.length];
    if (this.step.input === 'drag') {
      const to = { x: d.x + (this.step.kind === 'quantity' ? -220 : 0), y: d.y };
      if (instant) g.setAttribute('transform', `translate(${to.x} ${to.y}) scale(${this.step.kind === 'quantity' ? 0.8 : 0.9})`);
      else void flyTo(g, { x: s.x, y: s.y }, to, 300, this.step.kind === 'quantity' ? 0.8 : 0.9);
    } else {
      const a = this.srcAnchor(s), b = this.dstAnchor(d);
      const line = svgEl('path', { d: `M${a.x} ${a.y} C${a.x + 120} ${a.y} ${b.x - 120} ${b.y} ${b.x} ${b.y}`, fill: 'none', stroke: colour, 'stroke-width': 12, 'stroke-linecap': 'round' }, this.lineG);
      if (!instant) {
        const len = line.getTotalLength();
        line.setAttribute('stroke-dasharray', `${len}`);
        void tween(320, (t) => line.setAttribute('stroke-dashoffset', String(len * (1 - t))), ease.outCubic);
      }
    }
    g.classList.add('done');
    g.classList.remove('selected');
    this.dstEls.get(d.id)?.classList.add('done');
  }

  private async match(s: Src) {
    this.busy = true;
    this.matched.add(s.id);
    this.selected = null;
    this.subStepCorrect();
    this.host.saveState({ matched: [...this.matched] } satisfies MatchState);
    this.showMatched(s);
    audio.play('correct', { vol: 0.8 });
    audio.countNote(this.matched.size);
    const d = this.dstOf(s.id);
    motion(this.dstEls.get(d.id)!.firstElementChild!, 'm-bounce', 700);
    if (this.step.kind === 'quantity') {
      const objs = this.dstEls.get(d.id)!.querySelectorAll(':scope > .anim > g');
      objs.forEach((o, i) => setTimeout(() => motion(o, 'm-hop', 400), i * 90));
    }
    this.stage.burst(d.x, d.y - 40);
    const k = this.step.kind;
    await voice.say(k === 'quantity' ? L.countWord(s.value as number) : k === 'sides' ? L.hasSides(s.value as ShapeId) : L.bang(s.value));
    this.busy = false;
    if (!this.roundSources.every((x) => this.matched.has(x.id))) return;
    if (this.round < this.step.rounds.length - 1) {
      this.round++;
      audio.play('whoosh', { vol: 0.4 });
      await tween(300, (t) => this.roundG.setAttribute('opacity', String(1 - t)));
      this.renderRound();
      return;
    }
    audio.play('success');
    this.stage.pose('happy', 2000);
    await voice.say(this.praise());
    this.finish();
  }

  async showHint(level: 1 | 2) {
    const s = this.roundSources.find((x) => !this.matched.has(x.id));
    if (!s) return;
    const st = this.stage;
    st.replay();
    motion(this.srcEls.get(s.id)!.firstElementChild!, 'm-pulse', 1200);
    if (level === 1) return;
    const d = this.dstOf(s.id);
    await st.hand.drag([{ x: s.x, y: s.y }, { x: d.x, y: d.y }], 900);
    st.hand.hide();
    await this.match(s);
  }

  async demo() {
    const s = this.roundSources[0];
    const d = this.dstOf(s.id);
    const st = this.stage;
    await voice.say(L.watchMe());
    const tmp = new CrayonStroke(this.lineG, LINE_COLOURS[0], 12);
    await st.hand.drag([this.srcAnchor(s), this.dstAnchor(d)], 1000, (p) => this.step.input !== 'drag' && tmp.add(p, null));
    st.hand.hide();
    motion(this.dstEls.get(d.id)!.firstElementChild!, 'm-pulse', 800);
    await tween(300, (t) => tmp.path.setAttribute('opacity', String(1 - t)));
    tmp.remove();
  }

  dispose() {
    super.dispose();
    audio.stopDrawing(true);
  }
}
