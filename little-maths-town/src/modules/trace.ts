import { audio } from '../core/audio';
import { ease, motion, svgEl, svgGroup, testHook, tween, uniqueId, wait } from '../core/dom';
import { dist, resample, smoothPath, toPath, type Pt } from '../core/geom';
import { voice } from '../core/voice';
import { markerSvg } from '../art/tokens';
import { FREE_PALETTE, PAINT } from '../content/colours';
import { L } from '../content/lines';
import { glyph } from '../content/numerals';
import { isShape, shapeStrokes } from '../content/shapes';
import type { Token, TraceStep } from '../content/types';
import { GameModule } from './base';
import { pointerControl } from './interact';
import { CrayonStroke } from './sketch';
import { crayonBox, paperCard, type CrayonBox } from './tools';

const INK = '#293C36';
const CORRIDOR = 66;
const TOL = 50;

/** Stage-space strokes for a numeral or shape, in writing order and direction. */
export function tokenStrokes(t: Token, cx: number, cy: number, h: number): Pt[][] {
  if (isShape(t)) return shapeStrokes(t, cx, cy, h * 0.46);
  const g = glyph(t as number);
  const s = h / g.height;
  return g.strokes.map((st) => st.map((p) => ({ x: cx - (g.width * s) / 2 + p.x * s, y: cy - (g.height * s) / 2 + p.y * s })));
}

interface TraceState {
  strokeIndex: number;
}

/**
 * Trace: follow the bubble guide with a crayon; ink stays inside the guide and a green dot leads the way.
 * Write: free pencil writing on handwriting lines, then compare with the model.
 */
export class TraceModule extends GameModule<TraceStep> {
  private strokes: Pt[][] = [];
  private checkpoints: Pt[][] = [];
  private si = 0;
  private progress = 0;
  private leader!: SVGGElement;
  private ink!: SVGGElement;
  private box!: CrayonBox;
  private guides: SVGGElement[] = [];
  private written: CrayonStroke[] = [];
  private offStarts = 0;

  async mount() {
    const s = this.step;
    const st = this.stage;
    this.box = crayonBox(st.svg, st.layer, FREE_PALETTE.map((n) => ({ name: n, colour: PAINT[n] })), (c) => void voice.say(L.colour(c.name)), {});
    this.box.select(s.mode === 'write' ? 'blue' : ['red', 'blue', 'purple', 'green'][this.host.instance.seed % 4], false);
    if (s.mode === 'write') return this.mountWrite();

    svgGroup(paperCard(470, 128, 580, 440, -1), {}, st.layer);
    this.strokes = tokenStrokes(s.token, 760, 348, 360);
    this.checkpoints = this.strokes.map((p) => resample(p, 14));
    const maskId = uniqueId('trmask');
    const mask = svgEl('mask', { id: maskId, maskUnits: 'userSpaceOnUse' }, st.layer);
    const closed = isShape(s.token);
    this.strokes.forEach((p, i) => {
      const d = closed ? toPath(p, true) : smoothPath(p);
      const g = svgGroup(`
        <path d="${d}" fill="none" stroke="${INK}" stroke-width="${CORRIDOR + 8}" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${d}" fill="none" stroke="#FFF6E4" stroke-width="${CORRIDOR}" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="centre" d="${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 16" opacity=".4"/>
        <path class="done-fill" d="${d}" fill="none" stroke-width="${CORRIDOR - 14}" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>`, { class: 'trace-guide' }, st.layer);
      this.guides.push(g);
      svgEl('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': CORRIDOR, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mask);
      // direction arrows
      const pts = this.checkpoints[i];
      for (let k = 3; k < pts.length - 2; k += 6) {
        const a = pts[k], b = pts[k + 1];
        const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        svgGroup(`<path d="M-7 -8 L5 0 L-7 8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".28"/>`,
          { transform: `translate(${a.x} ${a.y}) rotate(${ang})`, class: 'arrow', 'pointer-events': 'none' }, g);
      }
    });
    const masked = svgGroup('', { mask: `url(#${maskId})`, 'pointer-events': 'none' }, st.layer);
    this.ink = svgGroup('', {}, masked);
    svgEl('rect', { x: 0, y: 0, width: 1280, height: 720, fill: 'url(#waxGrain)' }, masked);
    this.leader = svgGroup(`<g class="anim m-pulse-loop"><circle r="22" fill="#5FAE5C" stroke="${INK}" stroke-width="4"/><circle r="8" fill="#FFF6E4"/></g>`, { class: 'leader', 'pointer-events': 'none' }, st.layer);
    const hit = svgEl('rect', { x: 230, y: 110, width: 1050, height: 500, fill: 'transparent' }, st.layer);
    st.layer.insertBefore(hit, this.guides[0]);

    const restore = (this.host.restore as TraceState | undefined)?.strokeIndex ?? 0;
    for (let i = 0; i < restore && i < this.strokes.length; i++) this.fillStroke(i, true);
    this.si = Math.min(restore, this.strokes.length);
    this.placeLeader();
    this.bindTrace(hit);
    testHook('debugStrokes', () => this.checkpoints);

    this.startIdle();
    if (this.demoMode) return;
    const lines = s.token === this.host.instance.target && this.host.stepIndex > 0 && !isShape(s.token) ? [L.nowTrace(s.token), L.startGreen()] : [L.trace(s.token), L.startGreen()];
    await st.prompt(lines[0], lines, s.token);
  }

  private placeLeader() {
    const cps = this.checkpoints[this.si];
    if (!cps) {
      this.leader.style.display = 'none';
      return;
    }
    const p = cps[Math.min(this.progress, cps.length - 1)];
    this.leader.setAttribute('transform', `translate(${p.x} ${p.y})`);
  }

  private bindTrace(hit: SVGRectElement) {
    const st = this.stage;
    let stroke: CrayonStroke | null = null;
    let tracking = false;
    const targets = [hit, ...this.guides];
    for (const t of targets)
      pointerControl(st.svg, t, {
        threshold: 2,
        onStart: (p) => {
          if (this.blocked() || this.si >= this.strokes.length) return;
          const cps = this.checkpoints[this.si];
          const near = dist(p, cps[Math.min(this.progress, cps.length - 1)]) < TOL + 10;
          tracking = near;
          if (!near) {
            motion(this.leader.firstElementChild!, 'm-bounce', 600);
            this.offStarts++;
            if (this.offStarts >= 2) {
              this.offStarts = 0;
              void this.wrong([L.startGreen()]);
            } else void voice.say(L.startGreen());
            return;
          }
          stroke = new CrayonStroke(this.ink, this.box.current!.colour, 34, { texture: 'none' });
          stroke.add(p, null);
          audio.swish();
        },
        onMove: (p) => {
          if (!tracking || !stroke) return;
          stroke.add(p, 'pencil');
          this.advance(p);
        },
        onEnd: () => {
          tracking = false;
          stroke = null;
          audio.stopDrawing();
        },
      });
  }

  private advance(p: Pt) {
    const cps = this.checkpoints[this.si];
    if (!cps) return;
    for (let j = this.progress; j < Math.min(cps.length, this.progress + 4); j++) {
      if (dist(p, cps[j]) < TOL) {
        this.progress = j + 1;
        break;
      }
    }
    this.placeLeader();
    if (this.progress >= cps.length - 1) void this.strokeDone();
  }

  private fillStroke(i: number, instant = false) {
    const g = this.guides[i];
    const path = g.querySelector('.done-fill') as SVGPathElement;
    path.setAttribute('stroke', this.box.current!.colour);
    path.setAttribute('filter', 'url(#crayon)');
    if (instant) {
      path.setAttribute('opacity', '1');
      return Promise.resolve();
    }
    const len = path.getTotalLength();
    path.setAttribute('stroke-dasharray', `${len}`);
    path.setAttribute('opacity', '1');
    return tween(500, (t) => path.setAttribute('stroke-dashoffset', String(len * (1 - t))), ease.outCubic);
  }

  private async strokeDone() {
    if (this.busy) return;
    this.busy = true;
    audio.stopDrawing();
    const i = this.si;
    this.si++;
    this.progress = 0;
    this.subStepCorrect();
    this.host.saveState({ strokeIndex: this.si } satisfies TraceState);
    audio.countNote(i + 2);
    await this.fillStroke(i);
    this.placeLeader();
    if (this.si < this.strokes.length) {
      void voice.say(L.keepGoing());
      this.busy = false;
      return;
    }
    audio.play('correct');
    audio.sparkleRun(5);
    this.stage.pose('happy', 2000);
    const g = this.guides.map((x) => x);
    g.forEach((x) => motion(x, 'm-bounce', 800));
    this.stage.burst(760, 340);
    await voice.say(this.praise());
    this.busy = false;
    this.finish();
  }

  /* ---------------- write ---------------- */

  private async mountWrite() {
    const st = this.stage;
    const s = this.step;
    // model card
    svgGroup(`${paperCard(250, 150, 170, 200, -3, '#FFF8E6')}${markerSvg(s.token, 335, 252, 130)}`, { class: 'model' }, st.layer);
    // handwriting paper
    svgGroup(`${paperCard(470, 140, 640, 420, 0.8)}
      <path d="M500 220 H1080" stroke="#8CC7D6" stroke-width="3"/>
      <path d="M500 350 H1080" stroke="#8CC7D6" stroke-width="3" stroke-dasharray="14 12"/>
      <path d="M500 480 H1080" stroke="#D96B55" stroke-width="4"/>
      <path d="M530 160 V540" stroke="#F29BB8" stroke-width="3" opacity=".7"/>`, { class: 'write-paper' }, st.layer);
    this.ink = svgGroup('', { 'pointer-events': 'none' }, st.layer);
    const hit = svgEl('rect', { x: 470, y: 140, width: 640, height: 420, fill: 'transparent' }, st.layer);
    let stroke: CrayonStroke | null = null;
    pointerControl(st.svg, hit, {
      threshold: 1,
      onStart: (p) => {
        if (this.blocked()) return;
        stroke = new CrayonStroke(this.ink, this.box.current!.colour, 18, { texture: 'pencil' });
        stroke.add(p, null);
        this.written.push(stroke);
        this.updateWriteActions();
      },
      onMove: (p) => stroke?.add(p, 'pencil'),
      onEnd: () => {
        stroke = null;
        audio.stopDrawing();
      },
    });
    this.updateWriteActions();
    this.startIdle();
    if (this.demoMode) return;
    await st.prompt(L.write(s.token), [L.write(s.token), L.writeDone()], s.token);
  }

  private updateWriteActions() {
    const has = this.written.length > 0;
    this.stage.setActions([
      { id: 'undo', icon: 'undo', label: 'Undo', disabled: !has, onClick: () => this.undoWrite() },
      { id: 'done', icon: 'tick', label: 'Done', cls: `go big ${has ? 'pulse' : ''}`, disabled: !has, onClick: () => void this.checkWrite() },
    ]);
  }

  private undoWrite() {
    const s = this.written.pop();
    if (s) {
      audio.play('erase', { vol: 0.6 });
      s.remove();
    }
    this.updateWriteActions();
  }

  private async checkWrite() {
    if (this.blocked()) return;
    const ink = this.written.reduce((a, s) => a + s.length, 0);
    if (ink < 90) {
      await voice.say(L.write(this.step.token));
      return;
    }
    this.busy = true;
    this.stage.setActions([]);
    await voice.say(L.showMe());
    // the model writes itself beside the child's writing
    const strokes = tokenStrokes(this.step.token, 990, 350, 230);
    for (const p of strokes) {
      const path = svgEl('path', { d: smoothPath(p), fill: 'none', stroke: '#73A97B', 'stroke-width': 16, 'stroke-linecap': 'round', opacity: 0.85, filter: 'url(#pencilTex)' }, this.ink);
      const len = path.getTotalLength();
      path.setAttribute('stroke-dasharray', `${len}`);
      await tween(700, (t) => {
        path.setAttribute('stroke-dashoffset', String(len * (1 - t)));
        audio.drawing('pencil', 0.6);
      }, ease.inOut);
      audio.stopDrawing();
    }
    audio.play('correct');
    this.stage.pose('happy', 1800);
    await voice.say(L.lovelyWriting());
    this.busy = false;
    this.finish(this.guided || this.hinted ? undefined : 'attempt');
  }

  /* ---------------- help ---------------- */

  async showHint(level: 1 | 2) {
    const st = this.stage;
    if (this.step.mode === 'write') {
      await voice.say(L.write(this.step.token));
      motion(st.layer.querySelector('.model')!, 'm-pulse', 1400);
      if (level === 2) await this.ghostWrite();
      return;
    }
    const cps = this.checkpoints[this.si];
    if (!cps) return;
    await voice.say(L.startGreen());
    motion(this.leader.firstElementChild!, 'm-bounce', 700);
    if (level === 2) {
      // guide the hand along the rest of this stroke (shows direction; the child then follows)
      await st.hand.drag(cps.slice(this.progress), 1600);
      st.hand.hide();
      void voice.say(L.yourTurn());
    }
  }

  private async ghostWrite() {
    const strokes = tokenStrokes(this.step.token, 335, 252, 130);
    for (const p of strokes) await this.stage.hand.drag(p, 900);
    this.stage.hand.hide();
  }

  async demo() {
    const st = this.stage;
    await voice.say(L.watchMe());
    if (this.step.mode === 'write') {
      await this.ghostWrite();
      return;
    }
    const stroke = new CrayonStroke(this.ink, this.box.current!.colour, 34, { texture: 'none' });
    await st.hand.drag(this.checkpoints[0], 1800, (p) => stroke.add(p, null));
    st.hand.hide();
    await wait(300);
    await tween(300, (t) => stroke.path.setAttribute('opacity', String(1 - t)));
    stroke.remove();
  }

  dispose() {
    super.dispose();
    audio.stopDrawing(true);
  }
}
