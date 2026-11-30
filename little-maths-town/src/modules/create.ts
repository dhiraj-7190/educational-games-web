import { audio } from '../core/audio';
import { motion, svgEl, svgGroup, tween, wait } from '../core/dom';
import { bbox, dist, simplify, toPath, type Pt } from '../core/geom';
import { voice } from '../core/voice';
import { ITEM_ART, sceneArt } from '../art/createScenes';
import { shapeD } from '../art/tokens';
import { FREE_PALETTE, PAINT } from '../content/colours';
import { L } from '../content/lines';
import { shapeOutline, type ShapeId } from '../content/shapes';
import type { CreateInput, CreateStep, Evidence, Placed, SupportLevel } from '../content/types';
import { createZone } from '../engine/generator';
import { GameModule } from './base';
import { countBadge, flyTo, pointerControl } from './interact';
import { CrayonStroke } from './sketch';
import { crayonBox, type CrayonBox } from './tools';

const INK = '#293C36';
const PLACE_COLOURS = ['#D96B55', '#4A86D0', '#F2BA53', '#73A97B', '#A698CC', '#EE8B2E', '#F29BB8'];

/* ---------------- lenient shape recognition ---------------- */

export function convexHull(pts: Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function perimeter(poly: Pt[]) {
  let l = 0;
  for (let i = 0; i < poly.length; i++) l += dist(poly[i], poly[(i + 1) % poly.length]);
  return l;
}

/** Corner count of a closed hull after removing nearly straight vertices. */
function corners(hull: Pt[], size: number): Pt[] {
  if (hull.length < 3) return hull;
  // rotate so the farthest point from the centroid starts the ring, then simplify as an open loop
  const closed = [...hull, hull[0]];
  let simp = simplify(closed, size * 0.13);
  simp = simp.slice(0, -1);
  // merge vertices that sit very close together
  const out: Pt[] = [];
  for (const q of simp) if (!out.length || dist(out[out.length - 1], q) > size * 0.18) out.push(q);
  if (out.length > 2 && dist(out[0], out[out.length - 1]) < size * 0.18) out.pop();
  return out;
}

export interface Recognition {
  ok: boolean;
  reason?: 'closeLoop' | 'threeSides' | 'tooSmall' | 'shape';
  hull: Pt[];
}

export function recognise(strokes: Pt[][], shape: ShapeId, support: SupportLevel): Recognition {
  const all = strokes.flat();
  const hull = convexHull(all);
  const b = bbox(all);
  const size = Math.max(b.w, b.h);
  if (size < 50 || hull.length < 3) return { ok: false, reason: 'tooSmall', hull };
  const ink = strokes.reduce((a, s) => a + s.slice(1).reduce((l, p, i) => l + dist(s[i], p), 0), 0);
  const per = perimeter(hull);
  const aspect = Math.max(b.w, b.h) / Math.max(1, Math.min(b.w, b.h));
  const c = corners(hull, size).length;
  const first = strokes[0][0], last = strokes[strokes.length - 1][strokes[strokes.length - 1].length - 1];
  const closedish = dist(first, last) < size * 0.5 || ink > per * 0.95 || strokes.length > 1;
  const wraps = ink > per * 0.68;
  const lenient = support === 0;
  switch (shape) {
    case 'circle':
    case 'oval': {
      if (!closedish || !wraps) return { ok: false, reason: 'closeLoop', hull };
      if (!lenient && c <= 3) return { ok: false, reason: 'closeLoop', hull };
      if (shape === 'circle' && aspect > (lenient ? 2.4 : 1.8)) return { ok: false, reason: 'shape', hull };
      if (shape === 'oval' && !lenient && aspect < 1.12) return { ok: false, reason: 'shape', hull };
      return { ok: true, hull };
    }
    case 'triangle': {
      if (!wraps) return { ok: false, reason: 'threeSides', hull };
      if (c === 3 || (lenient && c === 4)) return { ok: true, hull };
      return { ok: false, reason: 'threeSides', hull };
    }
    case 'square':
    case 'rectangle': {
      if (!wraps || c < 4 || c > 6) return { ok: false, reason: 'shape', hull };
      if (!lenient && shape === 'square' && aspect > 1.6) return { ok: false, reason: 'shape', hull };
      if (!lenient && shape === 'rectangle' && aspect < 1.2) return { ok: false, reason: 'shape', hull };
      return { ok: true, hull };
    }
    case 'star':
      return ink > per * (lenient ? 1.1 : 1.25) && c >= 4 ? { ok: true, hull } : { ok: false, reason: 'shape', hull };
    default:
      return wraps ? { ok: true, hull } : { ok: false, reason: 'shape', hull };
  }
}

/* ---------------- module ---------------- */

interface Made {
  g: SVGGElement;
  at: Pt;
  guide?: string;
  slot?: string;
  trayIndex?: number;
  badge?: SVGGElement;
}

/**
 * Create: draw (real crayon sketching), stamp or place items to make the requested number.
 * The child's own drawing stays on the page; accepted shapes get a soft crayon wash.
 */
export class CreateModule extends GameModule<CreateStep> {
  private input: CreateInput = 'draw';
  private made: Made[] = [];
  private box: CrayonBox | null = null;
  private art = sceneArt(this.step.scene);
  private sceneG!: SVGGElement;
  private itemsG!: SVGGElement;
  private guideEls = new Map<string, SVGGElement>();
  private pending: CrayonStroke[] = [];
  private pendingTimer = 0;
  private hit!: SVGRectElement;
  private tray: { g: SVGGElement; home: Pt; used: boolean }[] = [];
  private usedStamp = false;
  private finishing = false;

  async mount() {
    const s = this.step;
    const st = this.stage;
    this.input = s.inputs[0];
    this.sceneG = svgGroup(this.art.under, { class: 'scene', 'pointer-events': 'none' }, st.layer);
    if (this.art.guideDecor) s.guides.forEach((g, i) => svgGroup(this.art.guideDecor!(g, i), {}, this.sceneG));
    const support = this.host.instance.support;
    if (s.shape) {
      for (const g of s.guides) {
        const r = (g.scale ?? 140) / 2;
        const el = svgGroup(`<path d="${shapeD(s.shape, g.x, g.y, r * 0.92)}" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round" opacity="${support === 2 ? 0 : 0.45}"/>`, { class: 'guide', 'pointer-events': 'none' }, st.layer);
        this.guideEls.set(g.id, el);
      }
    }
    for (const sl of s.slots) svgGroup(`<circle cx="${sl.x}" cy="${sl.y}" r="34" fill="#fff" opacity=".35" stroke="${INK}" stroke-width="3" stroke-dasharray="4 8"/>`, { class: 'slot-mark', 'data-slot': sl.id, 'pointer-events': 'none' }, st.layer);
    const z = createZone(s.scene);
    this.hit = svgEl('rect', { x: z.x0 - 40, y: z.y0 - 30, width: z.x1 - z.x0 + 80, height: z.y1 - z.y0 + 60, fill: 'transparent' }, st.layer);
    this.itemsG = svgGroup('', { class: 'made', 'pointer-events': 'none' }, st.layer);
    if (this.art.over) svgGroup(this.art.over, { 'pointer-events': 'none' }, st.layer);
    this.bindCanvas();
    this.setInput(this.input, false);
    this.startIdle();
    if (this.demoMode) return;
    const text = this.promptText();
    await st.prompt(text, [text]);
  }

  private promptText() {
    const s = this.step;
    if (!s.shape || s.item) return L.item(s.scene);
    if (s.target === 1) return L.drawShape(s.shape);
    return this.input === 'stamp' ? L.stampN(s.target, s.shape) : L.drawN(s.target, s.shape);
  }

  private setInput(i: CreateInput, speak = true) {
    this.flushPending(true);
    this.input = i;
    const st = this.stage;
    this.box?.el.remove();
    this.box = null;
    this.tray.forEach((t) => !t.used && t.g.remove());
    this.tray = this.tray.filter((t) => t.used);
    if (i === 'draw' || i === 'stamp') {
      this.box = crayonBox(st.svg, st.layer, FREE_PALETTE.map((n) => ({ name: n, colour: PAINT[n] })), (c) => void voice.say(L.colour(c.name)), { cx: 700 });
      this.box.select(this.step.scene === 'ladybird' ? 'purple' : 'red', false);
    } else this.buildTray();
    this.refreshActions();
    if (speak) audio.play('toggle');
  }

  private refreshActions() {
    const icons: Record<CreateInput, 'pencil' | 'stamp' | 'guide'> = { draw: 'pencil', stamp: 'stamp', place: 'guide' };
    const labels: Record<CreateInput, string> = { draw: 'Draw', stamp: 'Stamp', place: 'Place' };
    const list = this.step.inputs.length > 1
      ? this.step.inputs.map((i) => ({ id: `in-${i}`, icon: icons[i], label: labels[i], cls: i === this.input ? 'chosen sky' : '', onClick: () => this.setInput(i) }))
      : [];
    this.stage.setActions([
      ...list,
      { id: 'undo', icon: 'undo', label: 'Undo', disabled: !this.made.length && !this.pending.length, onClick: () => this.undo() },
    ]);
  }

  /* ---------------- drawing & stamping ---------------- */

  private bindCanvas() {
    const st = this.stage;
    let stroke: CrayonStroke | null = null;
    pointerControl(st.svg, this.hit, {
      threshold: 3,
      onStart: (p) => {
        if (this.blocked() || this.finishing) return;
        if (this.input !== 'draw') return;
        clearTimeout(this.pendingTimer);
        if (this.pending.length) {
          const b = bbox(this.pending.flatMap((x) => x.pts));
          // shapes may take several strokes; a new item usually starts just beside the last one
          const m = this.step.shape ? 90 : Math.max(30, 0.35 * Math.max(b.w, b.h));
          const far = p.x < b.x - m || p.x > b.x + b.w + m || p.y < b.y - m || p.y > b.y + b.h + m;
          if (far) this.flushPending(false);
        }
        stroke = new CrayonStroke(this.itemsG, this.box!.current!.colour, 13);
        stroke.add(p, null);
        this.pending.push(stroke);
        audio.swish();
      },
      onMove: (p) => stroke?.add(p, 'pencil'),
      onEnd: () => {
        audio.stopDrawing();
        if (!stroke) return;
        stroke = null;
        this.refreshActions();
        this.evaluatePending();
      },
      onTap: (p) => {
        if (this.blocked() || this.finishing) return;
        if (this.input === 'stamp') this.stamp(p);
        else if (this.input === 'draw' && this.pending.length) {
          // a dot is not a drawing; remove the tiny mark
          const last = this.pending[this.pending.length - 1];
          if (last.length < 6) {
            last.remove();
            this.pending.pop();
          }
        }
      },
    }, 'Drawing area');
  }

  private evaluatePending() {
    const s = this.step;
    clearTimeout(this.pendingTimer);
    const strokes = this.pending.map((x) => x.pts).filter((x) => x.length > 1);
    if (!strokes.length) return;
    if (s.shape) {
      const r = recognise(strokes, s.shape, this.host.instance.support);
      if (r.ok) return void this.acceptDrawing(r.hull);
      this.pendingTimer = window.setTimeout(() => this.flushPending(false), 1700);
    } else {
      this.pendingTimer = window.setTimeout(() => this.flushPending(false), 1100);
    }
  }

  /** Resolve the pending drawing: items are accepted if big enough; unrecognised shapes fade gently. */
  private flushPending(silent: boolean) {
    clearTimeout(this.pendingTimer);
    if (!this.pending.length) return;
    const s = this.step;
    const strokes = this.pending.map((x) => x.pts).filter((x) => x.length > 1);
    const all = strokes.flat();
    const b = all.length ? bbox(all) : { w: 0, h: 0 };
    if (!s.shape && Math.max(b.w, b.h) >= 28) {
      this.acceptDrawing(convexHull(all));
      return;
    }
    if (s.shape) {
      const r = recognise(strokes, s.shape, this.host.instance.support);
      if (r.ok) return void this.acceptDrawing(r.hull);
      const strokesToFade = this.pending;
      this.pending = [];
      strokesToFade.forEach((x) => void tween(500, (t) => x.path.setAttribute('opacity', String(1 - t))).then(() => x.remove()));
      this.refreshActions();
      if (!silent && Math.max(b.w, b.h) > 20) {
        const reason = r.reason === 'closeLoop' ? L.closeLoop() : r.reason === 'threeSides' ? L.threeSides() : L.drawShape(s.shape);
        void this.wrong([reason]);
      }
      return;
    }
    this.pending.forEach((x) => x.remove());
    this.pending = [];
  }

  private nearestGuide(p: Pt): Placed | undefined {
    const free = this.step.guides.filter((g) => !this.made.some((m) => m.guide === g.id));
    let best: Placed | undefined, d = Infinity;
    for (const g of free) {
      const k = dist(p, g);
      if (k < d) [best, d] = [g, k];
    }
    return best;
  }

  private acceptDrawing(hull: Pt[]) {
    clearTimeout(this.pendingTimer);
    const strokes = this.pending;
    this.pending = [];
    const s = this.step;
    const c = this.box?.current?.colour ?? '#D9483B';
    const g = svgGroup('', { class: 'drawn' }, this.itemsG);
    const wash = s.shape ? (this.art.wash ?? c) : null;
    if (wash && hull.length > 2) svgEl('path', { d: toPath(hull, true), fill: wash, opacity: 0.55, filter: 'url(#crayon)', 'pointer-events': 'none' }, g);
    strokes.forEach((x) => g.appendChild(x.path));
    const all = strokes.flatMap((x) => x.pts);
    const b = bbox(all);
    const at = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const guide = s.shape ? this.nearestGuide(at) : undefined;
    if (guide) this.guideEls.get(guide.id)?.setAttribute('opacity', '0');
    this.addMade({ g, at, guide: guide?.id }, { x: b.x + b.w, y: b.y });
  }

  private stamp(p: Pt) {
    const s = this.step;
    const c = this.box?.current?.colour ?? '#D9483B';
    let at = p;
    let size = 120;
    let guideId: string | undefined;
    if (s.shape && s.guides.length) {
      const g = this.nearestGuide(p);
      if (g && dist(g, p) < (g.scale ?? 140) * 1.1) {
        at = g;
        size = g.scale ?? 140;
        guideId = g.id;
        this.guideEls.get(g.id)?.setAttribute('opacity', '0');
      } else size = s.guides[0].scale ?? 120;
    }
    const art = s.shape && !s.item
      ? `<path d="${shapeD(s.shape, 0, 0, size * 0.44)}" fill="${c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round" filter="url(#felt)"/>`
      : (ITEM_ART[s.item ?? 'flower'] ?? ITEM_ART.flower)(c);
    const g = svgGroup(`<g class="anim m-squish">${art}</g>`, { transform: `translate(${at.x} ${at.y})`, class: 'stamped' }, this.itemsG);
    audio.popRandom();
    if (s.inputs[0] !== 'stamp') this.usedStamp = true;
    this.addMade({ g, at, guide: guideId }, { x: at.x + size * 0.4, y: at.y - size * 0.4 });
  }

  /* ---------------- place ---------------- */

  private buildTray() {
    const s = this.step;
    const n = Math.min(7, s.target + 2) - this.made.length;
    const startX = 740 - ((n - 1) * 104) / 2;
    for (let i = 0; i < n; i++) {
      const home = { x: startX + i * 104, y: 640 };
      const colour = PLACE_COLOURS[(i + this.host.instance.seed) % PLACE_COLOURS.length];
      const g = svgGroup(`<g class="anim m-pop"><circle r="48" fill="#FFF8E6" stroke="${INK}" stroke-width="3" opacity=".9"/><g transform="scale(.8)">${(ITEM_ART[s.item ?? 'apple'] ?? ITEM_ART.apple)(colour)}</g></g>`,
        { class: 'tray-item', transform: `translate(${home.x} ${home.y})` }, this.stage.layer);
      const t = { g, home, used: false };
      this.tray.push(t);
      this.bindTrayItem(t);
    }
  }

  private freeSlot(p?: Pt): Placed | undefined {
    const free = this.step.slots.filter((sl) => !this.made.some((m) => m.slot === sl.id));
    if (!p) return free[0];
    let best: Placed | undefined, d = Infinity;
    for (const sl of free) {
      const k = dist(p, sl);
      if (k < d) [best, d] = [sl, k];
    }
    return d < 140 ? best : undefined;
  }

  private bindTrayItem(t: { g: SVGGElement; home: Pt; used: boolean }) {
    const st = this.stage;
    let at = { ...t.home };
    let grab: Pt | null = null;
    pointerControl(st.svg, t.g, {
      onStart: (p) => {
        if (this.blocked() || t.used || this.finishing) return;
        grab = { x: p.x - at.x, y: p.y - at.y };
        t.g.parentNode!.appendChild(t.g);
        audio.play('tap', { rate: 1.2 });
      },
      onMove: (p) => {
        if (!grab) return;
        at = { x: p.x - grab.x, y: p.y - grab.y };
        t.g.setAttribute('transform', `translate(${at.x} ${at.y}) scale(1.1)`);
      },
      onEnd: (_p, moved) => {
        if (!grab) return;
        grab = null;
        if (!moved) return;
        const sl = this.freeSlot(at);
        if (sl) void this.placeInto(t, at, sl);
        else {
          audio.play('soft', { vol: 0.4 });
          void flyTo(t.g, at, t.home, 350).then(() => (at = { ...t.home }));
        }
      },
      onTap: () => {
        if (this.blocked() || t.used || this.finishing) return;
        const sl = this.freeSlot();
        if (sl) void this.placeInto(t, at, sl);
      },
    }, `${this.step.item ?? 'item'}`);
  }

  private async placeInto(t: { g: SVGGElement; home: Pt; used: boolean }, from: Pt, sl: Placed) {
    t.used = true;
    const target = { x: sl.x, y: sl.y + (this.step.item === 'leg' ? 34 : 0) };
    this.busy = true;
    await flyTo(t.g, from, target, 320);
    this.busy = false;
    // drop the tray backing: the item now belongs to the scene
    t.g.querySelector('circle')?.remove();
    t.g.classList.replace('tray-item', 'placed-item');
    t.g.setAttribute('transform', `translate(${target.x} ${target.y})`);
    this.itemsG.appendChild(t.g);
    this.stage.layer.querySelector(`.slot-mark[data-slot="${sl.id}"]`)?.setAttribute('opacity', '0');
    audio.play('snap');
    motion(t.g.firstElementChild!, 'm-squish', 400);
    this.addMade({ g: t.g, at: target, slot: sl.id, trayIndex: this.tray.indexOf(t) }, { x: target.x + 40, y: target.y - 46 });
  }

  /* ---------------- counting & finishing ---------------- */

  private addMade(m: Made, badgeAt: Pt) {
    this.made.push(m);
    const k = this.made.length;
    m.badge = countBadge(this.stage.layer, badgeAt.x, badgeAt.y, k);
    audio.countNote(k - 1);
    audio.sparkleRun(2);
    this.subStepCorrect();
    void voice.say(L.countWord(k));
    this.refreshActions();
    if (k >= this.step.target) void this.complete();
  }

  private undo() {
    if (this.blocked() || this.finishing) return;
    if (this.pending.length) {
      this.pending.forEach((x) => x.remove());
      this.pending = [];
      audio.play('erase', { vol: 0.6 });
      this.refreshActions();
      return;
    }
    const m = this.made.pop();
    if (!m) return;
    audio.play('erase', { vol: 0.6 });
    m.badge?.remove();
    if (m.guide) this.guideEls.get(m.guide)?.setAttribute('opacity', this.host.instance.support === 2 ? '0' : '1');
    if (m.slot) {
      this.stage.layer.querySelector(`.slot-mark[data-slot="${m.slot}"]`)?.setAttribute('opacity', '1');
      const t = this.tray[m.trayIndex ?? -1];
      if (t) {
        t.used = false;
        t.g.remove();
        this.tray.splice(this.tray.indexOf(t), 1);
        this.buildTrayOne();
      }
    } else m.g.remove();
    this.refreshActions();
  }

  private buildTrayOne() {
    const s = this.step;
    const free = Math.min(7, s.target + 2);
    const homes = Array.from({ length: free }, (_, i) => ({ x: 740 - ((free - 1) * 104) / 2 + i * 104, y: 640 }));
    const taken = this.tray.filter((t) => !t.used).map((t) => t.home.x);
    const home = homes.find((h) => !taken.includes(h.x)) ?? homes[0];
    const colour = PLACE_COLOURS[this.tray.length % PLACE_COLOURS.length];
    const g = svgGroup(`<g class="anim m-pop"><circle r="48" fill="#FFF8E6" stroke="${INK}" stroke-width="3" opacity=".9"/><g transform="scale(.8)">${(ITEM_ART[s.item ?? 'apple'] ?? ITEM_ART.apple)(colour)}</g></g>`,
      { class: 'tray-item', transform: `translate(${home.x} ${home.y})` }, this.stage.layer);
    const t = { g, home, used: false };
    this.tray.push(t);
    this.bindTrayItem(t);
  }

  private async complete() {
    if (this.finishing) return;
    this.finishing = true;
    const s = this.step;
    await wait(700);
    if (this.disposed) return;
    this.stage.setActions([]);
    audio.play('success');
    this.stage.pose('happy', 2200);
    this.made.forEach((m, i) => setTimeout(() => !this.disposed && motion(m.g, 'm-hop', 500), i * 110));
    this.stage.burst(760, 300);
    const line = s.shape && !s.item ? L.nShapes(s.target, s.shape) : this.praise();
    await voice.say([line]);
    const ev: Evidence | undefined = this.usedStamp && !this.hinted && !this.guided ? 'stamp' : undefined;
    this.finish(ev, { colour: this.box?.current?.colour });
  }

  /* ---------------- help ---------------- */

  private nextTarget(): Pt {
    const s = this.step;
    if (this.input === 'place') return this.freeSlot() ?? { x: 760, y: 360 };
    const g = this.nearestGuide({ x: 760, y: 340 });
    if (g) return g;
    const z = createZone(s.scene);
    return { x: (z.x0 + z.x1) / 2 + (this.made.length % 3) * 90 - 90, y: (z.y0 + z.y1) / 2 };
  }

  private demoPath(at: Pt, size: number): Pt[] {
    const shape = this.step.shape;
    if (shape && !this.step.item) return shapeOutline(shape).map((p) => ({ x: at.x + p.x * size * 0.44, y: at.y + p.y * size * 0.44 }));
    // a little round blob for items (a child-like loop)
    return shapeOutline('circle').map((p) => ({ x: at.x + p.x * 36, y: at.y + p.y * 30 }));
  }

  private async handDo(commit: boolean) {
    const st = this.stage;
    const at = this.nextTarget();
    if (this.input === 'place') {
      const t = this.tray.find((x) => !x.used);
      if (!t) return;
      await st.hand.moveTo(t.home);
      await st.hand.tap();
      if (commit) {
        const sl = this.freeSlot()!;
        await st.hand.drag([t.home, sl], 600, (p) => t.g.setAttribute('transform', `translate(${p.x} ${p.y})`));
        st.hand.hide();
        await this.placeInto(t, sl, sl);
      } else {
        await st.hand.moveTo(at);
        st.hand.hide();
      }
      return;
    }
    if (this.input === 'stamp') {
      await st.hand.moveTo(at);
      await st.hand.tap();
      st.hand.hide();
      if (commit) this.stamp(at);
      return;
    }
    const size = this.step.guides.find((g) => g.x === at.x && g.y === at.y)?.scale ?? 130;
    const path = this.demoPath(at, size);
    const stroke = new CrayonStroke(this.itemsG, this.box?.current?.colour ?? '#D9483B', 13);
    await st.hand.drag(path, 1500, (p) => stroke.add(p, this.demoMode ? null : 'pencil'));
    audio.stopDrawing();
    st.hand.hide();
    if (commit) {
      this.pending.push(stroke);
      this.acceptDrawing(convexHull(stroke.pts));
    } else {
      await tween(400, (t) => stroke.path.setAttribute('opacity', String(1 - t)));
      stroke.remove();
    }
  }

  async showHint(level: 1 | 2) {
    const st = this.stage;
    const s = this.step;
    const left = s.target - this.made.length;
    await voice.say(left > 0 && this.made.length ? L.needMore(s.target) : this.promptText());
    if (level === 1) {
      const at = this.nextTarget();
      await st.hand.moveTo(at);
      await st.hand.tap();
      st.hand.hide();
      const g = this.nearestGuide(at);
      if (g) motion(this.guideEls.get(g.id)!, 'm-pulse', 1200);
      return;
    }
    await this.handDo(true);
  }

  async demo() {
    await voice.say(L.watchMe());
    await this.handDo(false);
  }

  dispose() {
    super.dispose();
    clearTimeout(this.pendingTimer);
    audio.stopDrawing(true);
  }
}
