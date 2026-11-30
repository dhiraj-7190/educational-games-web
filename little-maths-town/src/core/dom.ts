import type { Pt } from './geom';

export const SVGNS = 'http://www.w3.org/2000/svg';

type Attrs = Record<string, string | number | boolean | undefined | null>;

export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVGNS, tag);
  setAttrs(el, attrs);
  if (parent) parent.appendChild(el);
  return el;
}

export function htmlEl<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element, text?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  setAttrs(el, attrs);
  if (text != null) el.textContent = text;
  if (parent) parent.appendChild(el);
  return el;
}

export function setAttrs(el: Element, attrs: Attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    el.setAttribute(k, v === true ? '' : String(v));
  }
}

/** Create a <g> from SVG markup. */
export function svgGroup(markup: string, attrs: Attrs = {}, parent?: Element): SVGGElement {
  const g = svgEl('g', attrs, parent);
  g.innerHTML = markup;
  return g;
}

export function svgPoint(svg: SVGSVGElement, e: { clientX: number; clientY: number }): Pt {
  const m = svg.getScreenCTM();
  if (!m) return { x: e.clientX, y: e.clientY };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const ease = {
  linear: (t: number) => t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t: number) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

let reduced = false;
export const setReducedMotion = (v: boolean) => {
  reduced = v;
  document.documentElement.classList.toggle('reduced-motion', v);
};
export const isReducedMotion = () => reduced;

export function tween(ms: number, fn: (t: number) => void, e: (t: number) => number = ease.outCubic): Promise<void> {
  const dur = reduced ? Math.min(ms, 60) : ms;
  return new Promise((resolve) => {
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / dur));
      fn(e(t));
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

/** Apply a one-shot CSS motion class (lift, snap, bounce, wobble, settle, pop). */
export function motion(target: Element, cls: string, ms = 600) {
  const el = motionTarget(target);
  el.classList.remove(cls);
  // force reflow so the animation restarts
  void (el as HTMLElement).getBoundingClientRect();
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

/**
 * CSS animations replace an SVG element's own `transform` attribute, so a positioned group animates
 * through a wrapper around its children instead.
 */
function motionTarget(el: Element): Element {
  if (!(el instanceof SVGGElement) || !el.hasAttribute('transform')) return el;
  const existing = el.querySelector(':scope > .mwrap');
  if (existing && el.children.length === 1) return existing;
  const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  wrap.setAttribute('class', 'mwrap');
  while (el.firstChild) wrap.appendChild(el.firstChild);
  el.appendChild(wrap);
  return wrap;
}

/** Make an element keyboard and screen-reader activatable. */
export function activatable(el: Element, label: string, onActivate: (e: Event) => void) {
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-label', label);
  el.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      onActivate(e);
    }
  });
}

export function translate(el: Element, x: number, y: number, extra = '') {
  el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${extra ? ' ' + extra : ''}`);
}

let uid = 0;
export const uniqueId = (p = 'u') => `${p}${++uid}`;

/** Test hooks for the scripted play-through (window.lmt). */
export function testHook(name: string, fn: unknown) {
  const w = window as unknown as { lmt?: Record<string, unknown> };
  if (w.lmt) w.lmt[name] = fn;
}
