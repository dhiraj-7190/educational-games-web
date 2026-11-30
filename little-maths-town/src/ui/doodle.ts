import { audio } from '../core/audio';
import { htmlEl, motion, svgGroup, tween } from '../core/dom';
import { dist, type Pt } from '../core/geom';
import { voice } from '../core/voice';
import { ICONS } from '../art/icons';
import { shapeD } from '../art/tokens';
import { PAINT } from '../content/colours';
import { L } from '../content/lines';
import type { ShapeId } from '../content/shapes';
import { pointerControl } from '../modules/interact';
import { CrayonStroke } from '../modules/sketch';
import { crayonBox, paperCard, type CrayonBox } from '../modules/tools';
import { Stage } from './stage';

type Tool = 'crayon' | 'pencil' | 'rainbow' | 'stamp' | 'eraser';

const PAPER = { x: 250, y: 100, w: 900, h: 500 };
const PAPER_COLOUR = '#FFFDF6';
const RAINBOW = ['#D9483B', '#EE8B2E', '#F5CD3A', '#5FAE5C', '#4A86D0', '#8E62B8'];
const STAMPS: ShapeId[] = ['star', 'heart', 'circle', 'triangle', 'diamond', 'square'];
const PALETTE = [...Object.entries(PAINT).map(([name, colour]) => ({ name, colour })), { name: 'black', colour: '#293C36' }];

const TOOLS: { id: Tool; icon: keyof typeof ICONS; label: string; line: () => string }[] = [
  { id: 'crayon', icon: 'crayon', label: 'Crayon', line: L.toolCrayon },
  { id: 'pencil', icon: 'pencil', label: 'Pencil', line: L.toolPencil },
  { id: 'rainbow', icon: 'rainbow', label: 'Rainbow crayon', line: L.toolRainbow },
  { id: 'stamp', icon: 'star', label: 'Stamps', line: L.toolStamp },
  { id: 'eraser', icon: 'eraser', label: 'Eraser', line: L.toolEraser },
];

/** Free drawing: crayons, pencil, rainbow crayon, shape stamps and an eraser on a fresh sheet of paper. */
export class DoodlePad {
  private stage: Stage;
  private box: CrayonBox;
  private ink: SVGGElement;
  private tool: Tool = 'crayon';
  private history: Element[][] = [];
  private toolBtns = new Map<Tool, HTMLButtonElement>();
  private undoBtn!: HTMLButtonElement;
  private stampIndex = 0;
  private actions = 0;
  private lastPraise = performance.now();

  constructor(parent: HTMLElement, onHome: () => void, showSubtitles: boolean) {
    this.stage = new Stage(parent, 'garden', { onHome, onSkip: () => {}, showSubtitles });
    const st = this.stage;
    st.root.classList.add('doodle');
    st.skipBtn.style.display = 'none';
    const paper = svgGroup(paperCard(PAPER.x, PAPER.y, PAPER.w, PAPER.h, -0.6), { class: 'doodle-paper' }, st.layer);
    this.ink = svgGroup('', { class: 'doodle-ink', 'pointer-events': 'none' }, st.layer);
    this.box = crayonBox(st.svg, st.layer, PALETTE, (c) => {
      void voice.say(L.colour(c.name));
      if (this.tool === 'eraser') this.setTool('crayon', false);
    }, { cx: 700, preselect: true });
    this.buildTools();
    this.bindPaper(paper);
    st.setPromptText(L.doodle());
    void st.say(L.doodle());
  }

  private buildTools() {
    const col = htmlEl('div', { class: 'doodle-tools' }, this.stage.root);
    for (const t of TOOLS) {
      const b = htmlEl('button', { class: 'btn round tool', type: 'button', 'aria-label': t.label, title: t.label }, col);
      b.innerHTML = ICONS[t.icon];
      b.addEventListener('click', () => this.setTool(t.id, true));
      this.toolBtns.set(t.id, b);
    }
    htmlEl('div', { class: 'tool-gap' }, col);
    this.undoBtn = htmlEl('button', { class: 'btn round tool', type: 'button', 'aria-label': 'Undo', title: 'Undo' }, col);
    this.undoBtn.innerHTML = ICONS.undo;
    this.undoBtn.addEventListener('click', () => this.undo());
    const page = htmlEl('button', { class: 'btn round tool', type: 'button', 'aria-label': 'New page', title: 'New page' }, col);
    page.innerHTML = ICONS.page;
    page.addEventListener('click', () => void this.newPage());
    this.setTool('crayon', false);
    this.refresh();
  }

  private setTool(t: Tool, speak: boolean) {
    this.tool = t;
    for (const [id, b] of this.toolBtns) b.classList.toggle('chosen', id === t);
    if (speak) {
      audio.play('toggle');
      motion(this.toolBtns.get(t)!, 'm-pop', 400);
      void voice.say(TOOLS.find((x) => x.id === t)!.line());
    }
  }

  private refresh() {
    this.undoBtn.disabled = !this.history.length;
  }

  private get colour() {
    return this.box.current?.colour ?? PAINT.red;
  }

  private bindPaper(paper: SVGGElement) {
    const st = this.stage;
    let action: Element[] | null = null;
    let stroke: CrayonStroke | null = null;
    let last: Pt | null = null;
    let travelled = 0;
    let hue = 0;
    const inside = (p: Pt) => ({
      x: Math.max(PAPER.x + 6, Math.min(PAPER.x + PAPER.w - 6, p.x)),
      y: Math.max(PAPER.y + 6, Math.min(PAPER.y + PAPER.h - 6, p.y)),
    });
    const begin = (p: Pt) => {
      if (this.tool === 'stamp') {
        this.stampAt(p, action!);
        return;
      }
      const opts = this.tool === 'pencil' ? { texture: 'pencil' as const } : this.tool === 'eraser' ? { texture: 'none' as const } : {};
      const width = this.tool === 'pencil' ? 7 : this.tool === 'eraser' ? 46 : 24;
      const colour = this.tool === 'eraser' ? PAPER_COLOUR : this.tool === 'rainbow' ? RAINBOW[hue % RAINBOW.length] : this.colour;
      stroke = new CrayonStroke(this.ink, colour, width, opts);
      if (last) stroke.add(last, null);
      stroke.add(p, null);
      action!.push(stroke.path);
    };
    pointerControl(st.svg, paper, {
      threshold: 2,
      onStart: (p0) => {
        const p = inside(p0);
        action = [];
        last = null;
        travelled = 0;
        begin(p);
        last = p;
        if (this.tool !== 'stamp') audio.swish();
      },
      onMove: (p0) => {
        if (!action || !last) return;
        const p = inside(p0);
        const d = dist(p, last);
        travelled += d;
        if (this.tool === 'stamp') {
          if (travelled > 95) {
            travelled = 0;
            this.stampAt(p, action);
            last = p;
          }
          return;
        }
        if (this.tool === 'rainbow' && travelled > 42) {
          travelled = 0;
          hue++;
          begin(p);
        }
        const sound = this.tool === 'pencil' ? 'pencil' : this.tool === 'eraser' ? 'erase' : 'chalk';
        stroke?.add(p, sound);
        last = p;
      },
      onEnd: () => {
        audio.stopDrawing();
        stroke = null;
        if (action?.length) {
          this.history.push(action);
          this.refresh();
          this.cheer();
        }
        action = null;
      },
    });
  }

  private stampAt(p: Pt, action: Element[]) {
    const shape = STAMPS[this.stampIndex++ % STAMPS.length];
    const size = 34 + Math.random() * 16;
    const rot = Math.round((Math.random() - 0.5) * 30);
    const g = svgGroup(
      `<g class="anim m-squish"><path d="${shapeD(shape, 0, 0, size)}" fill="${this.colour}" stroke="#293C36" stroke-width="4" stroke-linejoin="round" filter="url(#felt)"/></g>`,
      { transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${rot})` },
      this.ink,
    );
    action.push(g);
    audio.popRandom();
  }

  /** Pip notices the picture now and then, without chattering. */
  private cheer() {
    this.actions++;
    const now = performance.now();
    if (this.actions % 6 !== 0 || now - this.lastPraise < 15000 || voice.speaking) return;
    this.lastPraise = now;
    this.stage.pose('happy', 1600);
    audio.sparkleRun(3);
    void voice.say(this.actions % 12 === 0 ? L.lovelyPicture() : L.keepDrawing());
  }

  private undo() {
    const a = this.history.pop();
    if (!a) return;
    audio.play('erase', { vol: 0.6 });
    a.forEach((el) => el.remove());
    this.refresh();
  }

  private async newPage() {
    if (!this.ink.childElementCount) return;
    audio.play('whoosh', { vol: 0.6 });
    const old = this.ink;
    this.ink = svgGroup('', { class: 'doodle-ink', 'pointer-events': 'none' }, this.stage.layer);
    old.parentNode!.insertBefore(this.ink, old);
    this.history = [];
    this.refresh();
    await tween(450, (t) => {
      old.setAttribute('opacity', String(1 - t));
      old.setAttribute('transform', `translate(${t * 40} ${t * -30})`);
    });
    old.remove();
    void voice.say(L.newPage());
    this.actions = 0;
  }

  destroy() {
    audio.stopDrawing(true);
    this.stage.destroy();
  }
}
