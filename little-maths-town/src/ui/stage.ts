import { backdropSvg } from '../art/backdrops';
import { birdSvg, duckSvg, handSvg, hedgehogSvg, pipSvg } from '../art/characters';
import { ICONS } from '../art/icons';
import { markerSvg } from '../art/tokens';
import { audio } from '../core/audio';
import { ease, htmlEl, isReducedMotion, svgEl, svgGroup, tween, wait } from '../core/dom';
import type { Pt } from '../core/geom';
import { voice } from '../core/voice';
import type { Token, ZoneId } from '../content/types';

export type PipPose = 'neutral' | 'happy' | 'wave' | 'point' | 'curious' | 'encourage';

export interface ActionSpec {
  id: string;
  icon: keyof typeof ICONS;
  label: string;
  onClick: () => void;
  cls?: string;
  disabled?: boolean;
  text?: string;
}

/** Felt demonstration hand. */
export class Hand {
  g: SVGGElement;
  private pos: Pt = { x: 1300, y: 800 };
  constructor(parent: SVGGElement) {
    this.g = svgGroup(`<g class="hand-inner">${handSvg()}</g>`, { class: 'hand', opacity: 0, 'pointer-events': 'none' }, parent);
    this.place(this.pos);
  }
  private place(p: Pt, s = 1) {
    this.g.setAttribute('transform', `translate(${p.x} ${p.y}) scale(${s * 0.8})`);
  }
  show(p?: Pt) {
    if (p) this.pos = p;
    this.place(this.pos);
    this.g.parentNode?.appendChild(this.g);
    this.g.setAttribute('opacity', '1');
  }
  hide() {
    this.g.setAttribute('opacity', '0');
  }
  async moveTo(p: Pt, ms = 650) {
    const from = { ...this.pos };
    if (this.g.getAttribute('opacity') === '0') {
      this.show({ x: p.x + 160, y: p.y + 220 });
      from.x = p.x + 160;
      from.y = p.y + 220;
    }
    await tween(ms, (t) => {
      this.pos = { x: from.x + (p.x - from.x) * t, y: from.y + (p.y - from.y) * t };
      this.place(this.pos);
    }, ease.inOut);
  }
  async tap() {
    await tween(140, (t) => this.place(this.pos, 1 - 0.12 * t));
    const ring = svgEl('circle', { cx: this.pos.x, cy: this.pos.y, r: 10, fill: 'none', stroke: '#F2BA53', 'stroke-width': 6 }, this.g.parentNode as Element);
    void tween(400, (t) => {
      ring.setAttribute('r', String(10 + 34 * t));
      ring.setAttribute('opacity', String(1 - t));
    }).then(() => ring.remove());
    await tween(160, (t) => this.place(this.pos, 0.88 + 0.12 * t));
  }
  async drag(points: Pt[], ms: number, onPoint?: (p: Pt) => void) {
    if (!points.length) return;
    await this.moveTo(points[0], 450);
    const n = points.length;
    await tween(ms, (t) => {
      const f = t * (n - 1);
      const i = Math.min(n - 2, Math.floor(f));
      const k = f - i;
      const a = points[i], b = points[Math.min(n - 1, i + 1)];
      this.pos = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
      this.place(this.pos, 0.92);
      onPoint?.(this.pos);
    }, ease.linear);
    this.place(this.pos);
  }
}

export class Stage {
  root: HTMLDivElement;
  backdrop: SVGSVGElement;
  svg: SVGSVGElement;
  layer!: SVGGElement;
  under!: SVGGElement;
  fx!: SVGGElement;
  pipLayer!: SVGGElement;
  hand!: Hand;
  hud: HTMLDivElement;
  promptEl: HTMLDivElement;
  actionsEl: HTMLDivElement;
  pebblesEl: HTMLDivElement;
  subtitle: HTMLDivElement;
  homeBtn: HTMLButtonElement;
  skipBtn: HTMLButtonElement;
  replayBtn: HTMLButtonElement;
  pipWrap!: SVGGElement;
  residentWrap: SVGGElement | null = null;
  zone: ZoneId;
  lastPromptLines: string[] = [];
  lastInput = performance.now();
  private poseTimer = 0;
  private unsub: () => void;

  constructor(parent: HTMLElement, zone: ZoneId, opts: { onHome: () => void; onSkip: () => void; showSubtitles: boolean }) {
    this.zone = zone;
    this.root = htmlEl('div', { class: `screen activity zone-${zone}` }, parent);
    this.backdrop = svgEl('svg', { class: 'layer', viewBox: '0 0 1280 720', 'aria-hidden': 'true' }, this.root);
    this.backdrop.innerHTML = backdropSvg(zone);
    this.svg = svgEl('svg', { class: 'layer stage-svg', viewBox: '0 0 1280 720', role: 'application', 'aria-label': 'Activity' }, this.root);
    this.buildLayers();

    this.hud = htmlEl('div', { class: 'hud' }, this.root);
    this.homeBtn = this.iconButton('home', 'Home', opts.onHome, 'btn round home');
    this.skipBtn = this.iconButton('skip', 'Skip this one', opts.onSkip, 'btn small skip');
    this.replayBtn = this.iconButton('replay', 'Hear it again', () => this.replay(), 'btn round replay sky');
    this.promptEl = htmlEl('div', { class: 'prompt empty', 'aria-live': 'polite' }, this.hud);
    this.pebblesEl = htmlEl('div', { class: 'pebbles', 'aria-hidden': 'true' }, this.hud);
    this.actionsEl = htmlEl('div', { class: 'actions' }, this.root);
    this.subtitle = htmlEl('div', { class: 'subtitle' }, this.root);
    this.subtitle.style.display = 'none';

    this.svg.addEventListener('pointerdown', () => (this.lastInput = performance.now()), true);
    this.svg.addEventListener('pointermove', (e) => e.buttons && (this.lastInput = performance.now()), true);
    this.root.addEventListener('keydown', () => (this.lastInput = performance.now()), true);
    this.unsub = voice.onSpeak((text) => {
      this.pipWrap?.classList.toggle('talking', !!text);
      this.promptEl.classList.toggle('speaking', !!text);
      if (opts.showSubtitles && text && !this.lastPromptLines.includes(text)) {
        this.subtitle.textContent = text;
        this.subtitle.style.display = 'block';
      } else this.subtitle.style.display = 'none';
    });
  }

  private buildLayers() {
    this.under = svgEl('g', { class: 'under' }, this.svg);
    this.pipLayer = svgEl('g', { class: 'pip-layer' }, this.svg);
    this.pipWrap = svgGroup(pipSvg(), { class: 'pip-wrap', transform: 'translate(14 428) scale(0.98)' }, this.pipLayer);
    this.layer = svgEl('g', { class: 'module-layer' }, this.svg);
    this.fx = svgEl('g', { class: 'fx', 'pointer-events': 'none' }, this.svg);
    this.hand = new Hand(this.fx);
  }

  iconButton(icon: keyof typeof ICONS, label: string, onClick: () => void, cls = 'btn round', parent: HTMLElement = this.hud) {
    const b = htmlEl('button', { class: cls, 'aria-label': label, title: label, type: 'button' }, parent);
    b.innerHTML = ICONS[icon];
    b.addEventListener('click', () => {
      audio.play('tap');
      onClick();
    });
    return b;
  }

  /** Clear the module layer between steps. */
  clear() {
    this.layer.innerHTML = '';
    this.under.innerHTML = '';
    this.fx.innerHTML = '';
    this.hand = new Hand(this.fx);
    this.setActions([]);
  }

  setPebbles(total: number, done: number) {
    this.pebblesEl.innerHTML = '';
    for (let i = 0; i < total; i++) htmlEl('span', { class: `pebble ${i < done ? 'done' : i === done ? 'now' : ''}` }, this.pebblesEl);
  }

  /** Visible short instruction plus voice. */
  async prompt(text: string, lines?: string[], token?: Token): Promise<boolean> {
    this.setPromptText(text, token);
    this.lastPromptLines = lines ?? [text];
    return voice.say(this.lastPromptLines);
  }

  setPromptText(text: string, token?: Token) {
    this.promptEl.classList.toggle('empty', !text);
    this.promptEl.innerHTML = '';
    if (token != null) {
      const ic = svgEl('svg', { class: 'icon', viewBox: '0 0 60 60' }, this.promptEl);
      ic.innerHTML = markerSvg(token, 30, 30, 50, '#293C36', '#FFF3D9');
    }
    htmlEl('span', {}, this.promptEl, text);
  }

  replay() {
    if (this.lastPromptLines.length) void voice.say(this.lastPromptLines);
    this.pose('curious', 1200);
  }

  say(lines: string | string[]) {
    return voice.say(lines);
  }

  pose(p: PipPose, ms = 1400) {
    clearTimeout(this.poseTimer);
    const keep = this.pipWrap.classList.contains('talking');
    this.pipWrap.setAttribute('class', `pip-wrap pose-${p}${keep ? ' talking' : ''}`);
    if (p !== 'neutral' && ms > 0) this.poseTimer = window.setTimeout(() => this.pose('neutral', 0), ms);
  }

  setActions(list: ActionSpec[]) {
    this.actionsEl.innerHTML = '';
    for (const a of list) {
      const b = htmlEl('button', { class: `btn ${a.text ? '' : 'round'} ${a.cls ?? ''}`, 'aria-label': a.label, title: a.label, type: 'button', 'data-id': a.id }, this.actionsEl);
      b.innerHTML = ICONS[a.icon] + (a.text ? `<span class="label">${a.text}</span>` : '');
      if (a.disabled) b.disabled = true;
      b.addEventListener('click', () => {
        audio.play('tap');
        a.onClick();
      });
    }
  }

  action(id: string): HTMLButtonElement | null {
    return this.actionsEl.querySelector(`[data-id="${id}"]`);
  }

  /** Small paper burst: a few cut-paper stars, once (no confetti storms). */
  burst(x: number, y: number, colours = ['#F2BA53', '#D96B55', '#73A97B', '#8CC7D6', '#A698CC']) {
    if (isReducedMotion()) return;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const d = 70 + Math.random() * 50;
      const c = colours[i % colours.length];
      const p = svgGroup(`<path d="M0 -10 L3 -3 L10 -3 L4 2 L6 10 L0 5 L-6 10 L-4 2 L-10 -3 L-3 -3Z" fill="${c}" stroke="#293C36" stroke-width="2"/>`, {}, this.fx);
      void tween(700, (t) => {
        p.setAttribute('transform', `translate(${x + Math.cos(a) * d * t} ${y + Math.sin(a) * d * t - 30 * Math.sin(t * Math.PI)}) rotate(${t * 180}) scale(${1 - t * 0.5})`);
        p.setAttribute('opacity', String(1 - t * t));
      }).then(() => p.remove());
    }
  }

  async showResident(show: boolean) {
    const art = this.zone === 'pond' ? duckSvg() : this.zone === 'workshop' ? hedgehogSvg() : this.zone === 'square' ? birdSvg() : '';
    if (!art) return;
    if (show) {
      if (!this.residentWrap) this.residentWrap = svgGroup(`<g class="resident-wrap">${art}</g>`, {}, this.pipLayer);
      const g = this.residentWrap;
      await tween(500, (t) => g.setAttribute('transform', `translate(${1300 - 200 * t} 560) scale(0.9)`), ease.outBack);
    } else if (this.residentWrap) {
      const g = this.residentWrap;
      await tween(400, (t) => g.setAttribute('transform', `translate(${1100 + 220 * t} 560) scale(0.9)`));
      g.remove();
      this.residentWrap = null;
    }
  }

  idleFor() {
    return performance.now() - this.lastInput;
  }

  async pause(ms: number) {
    await wait(isReducedMotion() ? Math.min(ms, 150) : ms);
  }

  destroy() {
    this.unsub();
    voice.stop();
    this.root.remove();
  }
}
