import { audio } from '../core/audio';
import { activatable, motion, svgEl, svgGroup, wait } from '../core/dom';
import type { Pt } from '../core/geom';
import { voice } from '../core/voice';
import { tokenSvg, markerSvg } from '../art/tokens';
import { dotPath } from '../content/dotpaths';
import { L } from '../content/lines';
import { paintLayout } from '../content/paintLayouts';
import { isShape } from '../content/shapes';
import type { PaintStep, Token } from '../content/types';
import { GameModule } from './base';
import { paintFill, pointerControl } from './interact';
import { ColourRegion, CRAYON_WIDTH, type CrayonStroke } from './sketch';
import { PICTURE, crayonBox, mix, paperCard, scribble, type CrayonBox } from './tools';

const INK = '#293C36';

interface Region {
  id: string;
  g: SVGGElement;
  cr: ColourRegion;
  symbol?: Token;
  needs?: string; // keyed colour name
  done: boolean;
  colour?: string;
  threshold: number;
  token?: boolean;
}

interface PaintState {
  done: Record<string, string>;
}

/**
 * Paint module: colour with a wax crayon. Strokes stay inside the lines (masked), a region fills itself once
 * it is mostly coloured, and a single tap fills it at once (accessible alternative to dragging).
 * Keyed mode only accepts the colour shown in the key for that region.
 */
export class PaintModule extends GameModule<PaintStep> {
  private regions: Region[] = [];
  private box!: CrayonBox;
  private picture!: SVGGElement;
  private used = new Map<string, number>();
  private finishTimer = 0;

  async mount() {
    const s = this.step;
    const st = this.stage;
    const keyed = s.mode === 'keyed';
    const palette = keyed ? s.key!.map((k) => ({ name: k.name, colour: k.colour })) : s.palette!;
    const restore = (this.host.restore as PaintState | undefined)?.done ?? {};

    if (keyed) this.buildKeyed();
    else if (s.subject === 'reveal') this.buildReveal();
    else this.buildTokens();

    this.box = crayonBox(st.svg, st.layer, palette, (c) => {
      void voice.say(L.colour(c.name));
      st.pose('happy', 600);
    }, { preselect: !keyed });

    for (const r of this.regions) if (restore[r.id]) this.commitInstant(r, restore[r.id]);
    this.bindPainting();

    const lines = keyed
      ? [isShape(s.key![0].symbol) ? L.paintByShape() : L.paintByNumber(), ...s.key!.map((k) => L.keyLine(k.symbol, k.name))]
      : s.subject === 'target'
        ? [L.paintIt(this.host.instance.target!), L.pickColour()]
        : s.subject === 'reveal'
          ? [L.paintYour(s.reveal!), L.pickColour()]
          : [L.paintNumbers(), L.pickColour()];
    const text = keyed ? (isShape(s.key![0].symbol) ? L.paintByShape() : L.paintByNumber()) : lines[0];
    this.startIdle();
    if (!this.demoMode) await st.prompt(text, lines, s.subject === 'target' ? this.host.instance.target! : undefined);
    if (this.regions.every((r) => r.done)) this.allDone();
  }

  /* ---------------- building ---------------- */

  private buildTokens() {
    const st = this.stage;
    const s = this.step;
    this.picture = svgGroup('', { class: 'paint-pic' }, st.layer);
    if (s.subject === 'target') {
      svgGroup(paperCard(500, 135, 500, 420, -1.5), {}, this.picture);
    } else {
      svgGroup(paperCard(330, 150, 860, 380, 1), {}, this.picture);
    }
    for (const r of s.regions) {
      const g = svgGroup(tokenSvg(r.token!, { x: r.x!, y: r.y!, size: r.size!, outline: 34 }), { class: 'region token-region' }, this.picture);
      const fill = g.querySelector('.tok-fill')!;
      const els = (fill.tagName === 'g' ? [...fill.querySelectorAll('path')] : [fill]) as SVGGeometryElement[];
      const space = (fill.tagName === 'g' ? fill.parentNode : g) as SVGGraphicsElement;
      const cr = new ColourRegion(g, els, fill.tagName === 'g', space);
      this.regions.push({ id: r.id, g, cr, done: false, threshold: fill.tagName === 'g' ? 0.42 : 0.5, token: true });
      motion(g, 'm-pop', 500);
    }
  }

  private buildReveal() {
    const st = this.stage;
    const s = this.step;
    const p = dotPath(s.reveal!);
    this.picture = svgGroup(paperCard(PICTURE.x - 40, PICTURE.y - 20, 400 * PICTURE.s + 80, 400 * PICTURE.s + 40, 0.8), { class: 'paint-pic' }, st.layer);
    const g = svgGroup('', { transform: `translate(${PICTURE.x} ${PICTURE.y}) scale(${PICTURE.s})` }, this.picture);
    const inner = svgGroup('', s.mirror ? { transform: 'translate(400 0) scale(-1 1)' } : {}, g);
    for (const r of p.regions) this.addPathRegion(inner, r.id, r.d, 0.5);
    svgGroup(p.post, { 'pointer-events': 'none' }, inner);
  }

  private buildKeyed() {
    const st = this.stage;
    const s = this.step;
    const layout = paintLayout(s.layout!);
    this.picture = svgGroup('', { class: 'paint-pic' }, st.layer);
    const ox = 380, oy = 132;
    svgGroup(paperCard(ox - 26, oy - 16, layout.w + 52, layout.h + 32, -0.6), {}, this.picture);
    const g = svgGroup('', { transform: `translate(${ox} ${oy})`, class: 'layout' }, this.picture);
    svgGroup(layout.under, { 'pointer-events': 'none' }, g);
    const markers = svgGroup('', { 'pointer-events': 'none', class: 'markers' }, g);
    for (const r of s.regions) {
      const k = s.key!.find((x) => x.symbol === r.symbol);
      const reg = this.addPathRegion(g, r.id, r.d, 0.5);
      reg.symbol = r.symbol;
      reg.needs = k?.name;
      if (r.marker) {
        const m = svgGroup(`<circle r="22" fill="#FFFDF6" stroke="${INK}" stroke-width="2.5" opacity=".9"/>${markerSvg(r.symbol!, 0, 1, 28)}`, { class: 'marker', transform: `translate(${r.marker.x} ${r.marker.y})` }, markers);
        m.dataset.region = r.id;
      }
    }
    svgGroup(layout.over, { 'pointer-events': 'none' }, g);
    g.appendChild(markers);
    // the key card
    const rows = s.key!;
    const h = 64 + rows.length * 56;
    const key = svgGroup(paperCard(24, 128, 196, h, 1.5, '#FFF8E6'), { class: 'key-card' }, st.layer);
    svgEl('text', { x: 122, y: 172, 'text-anchor': 'middle', class: 'svg-label' }, key).textContent = 'Key';
    rows.forEach((k, i) => {
      const y = 214 + i * 56;
      svgGroup(`<g class="key-row" data-symbol="${k.symbol}">
        ${markerSvg(k.symbol, 70, y, 34)}
        <path d="M100 ${y} h14" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
        <path d="M128 ${y - 18} q34 -8 62 4 q6 18 -4 30 q-30 8 -58 -2 q-8 -14 0 -32Z" fill="${k.colour}" stroke="${INK}" stroke-width="3" filter="url(#crayon)"/>
      </g>`, {}, key);
    });
  }

  private addPathRegion(parent: SVGGElement, id: string, d: string, threshold: number): Region {
    const g = svgGroup(`<path class="r-base" d="${d}" fill="#FFFDF6"/><g class="r-paint"></g><path class="r-line" d="${d}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round" pointer-events="none"/>`, { class: 'region' }, parent);
    const base = g.querySelector('.r-base') as SVGGeometryElement;
    const cr = new ColourRegion(g, [base], false, g);
    const r: Region = { id, g, cr, done: false, threshold };
    this.regions.push(r);
    return r;
  }

  /* ---------------- input ---------------- */

  /**
   * One crayon for the whole picture: a stroke colours every region it passes over (each masked to its own
   * lines), like real colouring where a scribble crosses from one part into the next.
   */
  private bindPainting() {
    const st = this.stage;
    let active: Map<Region, CrayonStroke> | null = null;
    let down: PointerEvent | null = null;
    let last: PointerEvent | null = null;
    const brush = (r: Region) => CRAYON_WIDTH * r.cr.unitScale();
    const regionAt = (e: { clientX: number; clientY: number }) => {
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('.region');
      return this.regions.find((r) => r.g === hit) ?? null;
    };
    const accepts = (r: Region) => {
      const c = this.box.current;
      if (!c) return false;
      if (this.step.mode !== 'keyed' || !r.needs) return true;
      return c.name === r.needs;
    };
    const join = (r: Region, from: PointerEvent | null) => {
      const stroke = r.cr.newStroke(this.box.current!.colour, brush(r));
      if (from) stroke.add(r.cr.local(from), null);
      active!.set(r, stroke);
    };
    const paintAt = (e: PointerEvent) => {
      let first = true;
      for (const [r, stroke] of active!) {
        const lp = r.cr.local(e);
        stroke.add(lp, first ? 'pencil' : null);
        first = false;
        r.cr.mark(lp, brush(r) * 0.6);
        if (!r.done && r.cr.coverage >= r.threshold) void this.complete(r, e);
      }
      if (active!.size) this.tally(this.box.current!.name, 1);
    };
    pointerControl(st.svg, this.picture, {
      threshold: 6,
      onStart: (_p, e) => {
        active = null;
        down = last = e;
        if (this.blocked()) return;
        const r = regionAt(e);
        if (!this.box.current || (r && !accepts(r))) return;
        active = new Map();
        if (r) join(r, null);
        paintAt(e);
        audio.swish();
        this.cancelAutoFinish();
      },
      onMove: (_p, e) => {
        if (!active) return;
        const r = regionAt(e);
        if (r && !active.has(r) && accepts(r)) join(r, last);
        paintAt(e);
        last = e;
      },
      onEnd: () => {
        audio.stopDrawing();
        active = null;
      },
      onTap: () => {
        const r = down && regionAt(down);
        if (r) this.tapRegion(r);
        else if (!this.box.current && !this.blocked()) this.checkColour(this.regions[0]);
      },
    });
    for (const r of this.regions) {
      activatable(r.g, r.token ? 'Paint the picture' : `Paint part ${r.id}`, () => this.tapRegion(r));
      r.g.classList.add('hit');
    }
  }

  /** Tap to fill: the accessible alternative to scribbling. */
  private tapRegion(r: Region) {
    if (this.blocked() || !this.checkColour(r)) return;
    if (!r.done) void this.complete(r);
    else if (this.step.mode === 'free' && this.box.current && this.box.current.colour !== r.colour) {
      r.colour = this.box.current.colour;
      this.tally(this.box.current.name, 40);
      void paintFill(r.g, r.token ? r.colour : mix(r.colour, '#ffffff', 0.18));
      this.saveState();
    }
  }

  /** Keyed mode: only the key colour may paint a region. */
  private checkColour(r: Region): boolean {
    const c = this.box.current;
    if (!c) {
      void voice.say(L.pickColour());
      motion(this.box.el, 'm-wobble', 500);
      return false;
    }
    if (!r.needs || r.done || c.name === r.needs) return true;
    const marker = this.picture.querySelector(`.marker[data-region="${r.id}"]`);
    if (marker) motion(marker, 'm-wobble', 600);
    const row = this.stage.layer.querySelector(`.key-row[data-symbol="${r.symbol}"]`);
    if (row) motion(row, 'm-pulse', 1200);
    void this.wrong([L.keyLine(r.symbol!, r.needs)]);
    return false;
  }

  private tally(name: string, n: number) {
    this.used.set(name, (this.used.get(name) ?? 0) + n);
  }

  private async complete(r: Region, client?: { clientX: number; clientY: number }) {
    if (r.done) return;
    const c = this.box.current!;
    r.done = true;
    r.colour = c.colour;
    this.tally(c.name, 40);
    audio.drawing('pencil', 0);
    audio.stopDrawing();
    const tint = r.token ? c.colour : mix(c.colour, '#ffffff', 0.18);
    await paintFill(r.g, tint, client);
    audio.sparkleRun(3);
    const bb = r.g.getBBox();
    const m = r.g.getScreenCTM(), sm = this.stage.svg.getScreenCTM();
    if (m && sm) {
      const p = new DOMPoint(bb.x + bb.width / 2, bb.y + bb.height / 2).matrixTransform(m).matrixTransform(sm.inverse());
      this.stage.burst(p.x, p.y, [c.colour, '#F2BA53', '#FFFDF6']);
    }
    this.saveState();
    if (this.step.mode === 'keyed') {
      this.subStepCorrect();
      const marker = this.picture.querySelector(`.marker[data-region="${r.id}"]`) as SVGGElement | null;
      if (marker) marker.style.opacity = '0.35';
    }
    if (this.regions.every((x) => x.done)) await this.allDone();
    else if (this.step.mode !== 'keyed') void voice.say(this.praise());
  }

  private commitInstant(r: Region, colour: string) {
    r.done = true;
    r.colour = colour;
    const base = r.g.querySelector('.tok-fill, .r-base')!;
    if (base.tagName === 'g') base.querySelectorAll('path').forEach((p) => p.setAttribute('stroke', colour));
    else base.setAttribute('fill', r.token ? colour : mix(colour, '#ffffff', 0.18));
  }

  private saveState() {
    const done: Record<string, string> = {};
    for (const r of this.regions) if (r.done && r.colour) done[r.id] = r.colour;
    this.host.saveState({ done } satisfies PaintState);
  }

  private async allDone() {
    if (this.done) return;
    const s = this.step;
    const st = this.stage;
    st.pose('happy', 2000);
    if (s.mode === 'keyed') {
      this.busy = true;
      const layout = paintLayout(s.layout!);
      const g = this.picture.querySelector('.layout')!;
      audio.play('success');
      motion(g, `m-${layout.celebrate ?? 'bounce'}`, 1400);
      await voice.say(L.allPainted(s.layout!));
      this.busy = false;
      this.finish(undefined, { colour: this.dominant() });
      return;
    }
    audio.play('correct');
    motion(this.picture, 'm-bounce', 800);
    if (s.subject === 'target') await voice.say([L.painted(this.host.instance.target!)]);
    else await voice.say(this.praise());
    // free colouring: keep decorating if you like, then tick (or carry on automatically)
    st.setActions([{ id: 'done', icon: 'tick', label: 'Done', cls: 'go big pulse', onClick: () => this.finishNow() }]);
    this.armAutoFinish();
  }

  private armAutoFinish() {
    clearTimeout(this.finishTimer);
    this.finishTimer = window.setTimeout(() => this.finishNow(), 6000);
  }
  private cancelAutoFinish() {
    if (this.regions.every((r) => r.done) && this.finishTimer) this.armAutoFinish();
  }
  private finishNow() {
    clearTimeout(this.finishTimer);
    if (this.done) return;
    this.stage.setActions([]);
    this.finish(undefined, { colour: this.dominant() });
  }

  private dominant(): string {
    let best = '', n = -1;
    for (const [k, v] of this.used) if (v > n) [best, n] = [k, v];
    const pal = this.step.mode === 'keyed' ? this.step.key!.map((k) => ({ name: k.name, colour: k.colour })) : this.step.palette!;
    return pal.find((p) => p.name === best)?.colour ?? this.regions.find((r) => r.colour)?.colour ?? '#F2BA53';
  }

  /* ---------------- help ---------------- */

  private nextRegion(): Region | undefined {
    return this.regions.find((r) => !r.done);
  }

  private stagePoint(r: Region, local: Pt): Pt {
    const m = (r.cr.strokes as unknown as SVGGraphicsElement).getScreenCTM();
    const sm = this.stage.svg.getScreenCTM();
    if (!m || !sm) return local;
    const p = new DOMPoint(local.x, local.y).matrixTransform(m).matrixTransform(sm.inverse());
    return { x: p.x, y: p.y };
  }

  async showHint(level: 1 | 2) {
    const r = this.nextRegion();
    if (!r) return;
    const st = this.stage;
    if (this.step.mode === 'keyed' && r.needs) {
      const k = this.step.key!.find((x) => x.name === r.needs)!;
      await voice.say(L.keyLine(k.symbol, k.name));
      await st.hand.moveTo(this.box.pos(k.name));
      await st.hand.tap();
      this.box.select(k.name, false);
    } else {
      void st.replay();
    }
    const bb = (r.g.querySelector('.tok-fill, .r-base') as SVGGraphicsElement).getBBox();
    if (level === 1) {
      await st.hand.moveTo(this.stagePoint(r, { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }));
      await st.hand.tap();
      motion(r.g, 'm-pulse', 900);
      await wait(400);
      st.hand.hide();
      return;
    }
    await this.scribbleOn(r, 0.6);
    st.hand.hide();
    void voice.say(L.yourTurn());
  }

  /** The hand colours part of a region with real crayon strokes. */
  private async scribbleOn(r: Region, portion: number) {
    const c = this.box.current ?? { name: 'red', colour: '#D9483B' };
    const bb = (r.g.querySelector('.tok-fill, .r-base') as SVGGraphicsElement).getBBox();
    const local = scribble({ x: bb.x, y: bb.y, width: bb.width, height: bb.height * portion }, 4);
    const stagePts = local.map((p) => this.stagePoint(r, p));
    const stroke = r.cr.newStroke(c.colour, CRAYON_WIDTH * r.cr.unitScale());
    const sm = this.stage.svg.getScreenCTM()!;
    const toLocal = (p: Pt) => {
      const scr = new DOMPoint(p.x, p.y).matrixTransform(sm);
      return r.cr.local({ clientX: scr.x, clientY: scr.y });
    };
    await this.stage.hand.drag(stagePts, 1400, (p) => {
      const lp = toLocal(p);
      stroke.add(lp, this.demoMode ? null : 'pencil');
      r.cr.mark(lp, (CRAYON_WIDTH * r.cr.unitScale()) / 2);
    });
    audio.stopDrawing();
  }

  async demo() {
    const r = this.regions[0];
    const st = this.stage;
    await voice.say(L.watchMe());
    const c = this.step.mode === 'keyed' && r.needs ? r.needs : this.step.palette?.[0].name ?? this.box.current?.name;
    if (c) {
      await st.hand.moveTo(this.box.pos(c));
      await st.hand.tap();
      this.box.select(c, false);
    }
    await this.scribbleOn(r, 0.5);
    st.hand.hide();
    r.cr.clearStrokes();
  }

  dispose() {
    super.dispose();
    clearTimeout(this.finishTimer);
    audio.stopDrawing(true);
  }
}
