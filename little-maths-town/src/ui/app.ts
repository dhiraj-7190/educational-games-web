import { audio } from '../core/audio';
import { htmlEl, isReducedMotion, motion, setReducedMotion, svgEl, svgGroup, tween, ease } from '../core/dom';
import { Store, type PlaySource } from '../core/store';
import { voice } from '../core/voice';
import { backdropSvg } from '../art/backdrops';
import { pipSvg } from '../art/characters';
import { ICONS } from '../art/icons';
import { LANDMARKS, PATH_D, landmarkSvg, rewardSvg } from '../art/town';
import { CHAPTERS, ZONES, chapterById } from '../content/chapters';
import { L } from '../content/lines';
import type { ZoneId } from '../content/types';
import { isZoneUnlocked } from '../engine/progress';
import { openAdult } from './adult';
import { DoodlePad } from './doodle';
import { ActivityRunner } from './runner';

/** Top-level navigation: welcome, town map, activities, scrapbook and the grown-ups area. */
export class App {
  store = new Store();
  game: HTMLDivElement;
  visitCount = 0;
  private screen: { destroy(): void } | null = null;
  private runner: ActivityRunner | null = null;

  constructor(root: HTMLElement) {
    this.game = htmlEl('div', { id: 'game' }, root);
    this.applyPrefs();
  }

  applyPrefs() {
    const p = this.store.data.prefs;
    audio.setMuted(p.muted);
    audio.sfxOn = p.sfx;
    audio.setMusic(p.music);
    voice.enabled = p.voice;
    setReducedMotion(p.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);
    document.documentElement.classList.toggle('reduced-motion', isReducedMotion());
  }

  private clearScreen() {
    this.runner?.destroy();
    this.runner = null;
    this.screen?.destroy();
    this.screen = null;
    voice.stop();
  }

  /* ---------------- welcome ---------------- */

  showWelcome() {
    this.clearScreen();
    const root = htmlEl('div', { class: 'screen welcome' }, this.game);
    const bg = svgEl('svg', { class: 'layer', viewBox: '0 0 1280 720', 'aria-hidden': 'true' }, root);
    bg.innerHTML = backdropSvg('garden');
    const fg = svgEl('svg', { class: 'layer', viewBox: '0 0 1280 720', 'aria-hidden': 'true' }, root);
    const pip = svgGroup(pipSvg(), { class: 'pip-wrap pose-wave', transform: 'translate(150 300) scale(1.3)' }, fg);
    const flags = ['#D96B55', '#F2BA53', '#73A97B', '#8CC7D6', '#A698CC', '#F29BB8', '#EE8B2E', '#D96B55', '#F2BA53'].map((c, i) => {
      const t = (i + 0.5) / 9;
      const x = 60 + 1160 * t, y = 30 + 2 * (1 - t) * t * 110;
      return `<path d="M${x - 22} ${y} h44 l-22 46z" fill="${c}" stroke="#293C36" stroke-width="3" class="flag-flutter" style="animation-delay:${i * 0.15}s"/>`;
    });
    svgGroup(`<path d="M60 30 Q640 140 1220 30" fill="none" stroke="#293C36" stroke-width="3"/>${flags.join('')}`, {}, fg);
    const title = htmlEl('div', { class: 'title-card' }, root);
    title.innerHTML = `<h1>Little Maths Town</h1><p>Count, colour, draw and play with Pip</p>`;
    const actions = htmlEl('div', { class: 'welcome-actions' }, root);
    const play = htmlEl('button', { class: 'btn big primary', type: 'button', 'aria-label': 'Play' }, actions);
    play.innerHTML = `${ICONS.play}<span class="label">Play</span>`;
    const doodle = htmlEl('button', { class: 'btn round', type: 'button', 'aria-label': 'Doodle pad', title: 'Doodle pad' }, actions);
    doodle.innerHTML = ICONS.crayon;
    doodle.addEventListener('click', () => this.openDoodle(() => this.showWelcome()));
    const book = htmlEl('button', { class: 'btn round', type: 'button', 'aria-label': 'Sticker book', title: 'Sticker book' }, actions);
    book.innerHTML = ICONS.book;
    this.cornerButtons(root);
    const returning = this.store.isReturning;
    play.addEventListener('click', async () => {
      this.unlockAudio();
      audio.play('unlock');
      pip.setAttribute('class', 'pip-wrap pose-happy');
      play.disabled = true;
      await voice.say(returning ? [L.welcomeBack()] : [L.hello(), L.festival()]);
      if (this.store.data.active) this.startActivity(this.store.data.active.source, true);
      else this.showMap();
    });
    book.addEventListener('click', () => {
      this.unlockAudio();
      audio.play('tap');
      this.openScrapbook();
    });
    this.screen = { destroy: () => root.remove() };
  }

  unlockAudio() {
    audio.unlock();
    audio.wantMusic(true);
  }

  private cornerButtons(root: HTMLElement) {
    const adult = htmlEl('button', { class: 'btn small corner-adult', type: 'button', 'aria-label': 'Grown-ups', title: 'Grown-ups' }, root);
    adult.innerHTML = ICONS.gear;
    adult.addEventListener('click', () => {
      audio.play('tap');
      openAdult(this);
    });
    const left = htmlEl('div', { class: 'corner-left' }, root);
    const music = htmlEl('button', { class: `btn small ${this.store.data.prefs.music ? '' : 'off'}`, type: 'button', 'aria-label': 'Music on or off', title: 'Music' }, left);
    music.innerHTML = ICONS.music;
    music.addEventListener('click', () => {
      this.unlockAudio();
      const p = this.store.data.prefs;
      p.music = !p.music;
      music.classList.toggle('off', !p.music);
      this.store.save();
      this.applyPrefs();
      audio.play('toggle');
    });
    return left;
  }

  /* ---------------- town map ---------------- */

  showMap(newZone?: ZoneId) {
    this.clearScreen();
    const save = this.store.data;
    const root = htmlEl('div', { class: 'screen map' }, this.game);
    const svg = svgEl('svg', { class: 'layer stage-svg', viewBox: '0 0 1280 720', role: 'application', 'aria-label': 'Town map' }, root);
    svg.innerHTML = `<rect width="1280" height="720" fill="#CFE6B4"/>
      <path d="M0 0 H1280 V140 Q900 190 640 120 Q300 60 0 150Z" fill="#DCEFF5"/>
      ${[[90, 330], [460, 420], [1180, 180], [1210, 620], [760, 460], [60, 120], [980, 120]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-6" y="0" width="12" height="30" fill="#9A6638"/><circle cy="-10" r="30" fill="#73A97B" stroke="#293C36" stroke-width="4"/></g>`).join('')}
      <path d="${PATH_D}" fill="none" stroke="#E2B27A" stroke-width="60" stroke-linecap="round"/>
      <path d="${PATH_D}" fill="none" stroke="#F6E4BE" stroke-width="44" stroke-linecap="round"/>
      <path d="${PATH_D}" fill="none" stroke="#C98F55" stroke-width="5" stroke-dasharray="2 26" stroke-linecap="round" opacity=".6"/>`;
    const layer = svgGroup('', {}, svg);
    for (const z of ZONES) {
      const lm = LANDMARKS[z.id];
      const open = isZoneUnlocked(save, z.id);
      const g = svgGroup(`<g class="anim ${open ? '' : 'sleepy'}">${landmarkSvg(z.id, open)}</g>`, { class: `landmark ${open ? 'open' : 'locked'}`, transform: `translate(${lm.x} ${lm.y})` }, layer);
      // town decorations earned in this zone
      z.chapters.forEach((cid, i) => {
        const item = save.town[chapterById(cid).reward.id];
        if (!item) return;
        const [dx, dy] = lm.slots[i];
        svgGroup(rewardSvg(chapterById(cid).reward.id, item.colour, item.style), { transform: `translate(${dx} ${dy}) scale(.85)`, class: 'town-item' }, g);
      });
      const done = z.chapters.filter((c) => save.chapters[c].guidedDone && chapterById(c).status !== 'provisional').length;
      const total = z.chapters.filter((c) => chapterById(c).status !== 'provisional').length;
      svgGroup(`<rect x="-92" y="70" width="184" height="44" rx="12" fill="url(#woodGrain)" stroke="#293C36" stroke-width="3.5"/>
        <text x="0" y="100" text-anchor="middle" class="map-label">${z.name}</text>
        ${Array.from({ length: total }, (_, i) => `<circle cx="${-((total - 1) * 22) / 2 + i * 22}" cy="128" r="8" fill="${i < done ? '#73A97B' : '#EDE3CF'}" stroke="#293C36" stroke-width="3"/>`).join('')}
        ${open ? '' : '<text x="40" y="-60" class="zz">z z</text>'}`, { 'pointer-events': 'none' }, g);
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `${z.name}${open ? '' : ' (not open yet)'}`);
      const go = () => this.zoneBubble(root, z.id, open);
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') go();
      });
      if (newZone === z.id) {
        g.firstElementChild!.classList.add('m-bounce');
        setTimeout(() => this.burstConfetti(root), 200);
      }
    }
    // Pip waits at the last visited place
    const at = LANDMARKS[save.lastZone ?? 'garden'];
    const pip = svgGroup(pipSvg(), { class: 'pip-wrap', transform: `translate(${at.x - 150} ${at.y - 150}) scale(.5)` }, svg);
    pip.setAttribute('pointer-events', 'none');

    this.cornerButtons(root);
    const actions = htmlEl('div', { class: 'map-actions' }, root);
    const doodle = htmlEl('button', { class: 'btn round', type: 'button', 'aria-label': 'Doodle pad', title: 'Doodle pad' }, actions);
    doodle.innerHTML = ICONS.crayon;
    doodle.addEventListener('click', () => this.openDoodle(() => this.showMap()));
    const book = htmlEl('button', { class: 'btn round', type: 'button', 'aria-label': 'Sticker book', title: 'Sticker book' }, actions);
    book.innerHTML = ICONS.book;
    book.addEventListener('click', () => {
      audio.play('tap');
      this.openScrapbook();
    });
    const mix = htmlEl('button', { class: 'btn big primary', type: 'button', 'aria-label': 'Play a mix' }, actions);
    mix.innerHTML = `${ICONS.mix}<span class="label">Mix</span>`;
    mix.addEventListener('click', () => {
      this.unlockAudio();
      audio.play('tap');
      void voice.say(L.playAgain());
      this.startActivity({ kind: 'mixed' }, false);
    });
    const anyDone = CHAPTERS.some((c) => save.chapters[c.id].guidedDone);
    if (!anyDone) mix.style.display = 'none';
    this.screen = { destroy: () => root.remove() };
    void voice.say(newZone ? [L.newPlace(), L.whereToPlay()] : L.whereToPlay());
  }

  private zoneBubble(root: HTMLElement, zone: ZoneId, open: boolean) {
    this.unlockAudio();
    root.querySelector('.bubble')?.remove();
    const lm = LANDMARKS[zone];
    if (!open) {
      audio.play('soft');
      void voice.say(L.sleeping());
      const g = root.querySelector(`.landmark:nth-child(${ZONES.findIndex((z) => z.id === zone) + 1}) .anim`);
      if (g) motion(g, 'm-wobble', 600);
      return;
    }
    audio.play('pluck');
    const z = ZONES.find((x) => x.id === zone)!;
    const b = htmlEl('div', { class: 'bubble' }, root);
    b.style.left = `${Math.min(1280 - 300, Math.max(20, lm.x - 140))}px`;
    b.style.top = `${Math.max(20, lm.y - 300)}px`;
    htmlEl('h2', {}, b, z.name);
    const resume = this.store.data.active && this.store.data.active.instance.zone === zone;
    const play = htmlEl('button', { class: 'btn big go', type: 'button', 'aria-label': `Play in ${z.name}` }, b);
    play.innerHTML = `${ICONS.play}<span class="label">${resume ? 'Go on' : 'Play'}</span>`;
    play.addEventListener('click', () => {
      audio.play('tap');
      if (resume) this.startActivity(this.store.data.active!.source, true);
      else {
        this.store.data.active = null;
        void voice.say(L.playHere());
        this.startActivity({ kind: 'adventure', zone }, false);
      }
    });
    const close = (e: Event) => {
      if (!b.contains(e.target as Node)) {
        b.remove();
        root.removeEventListener('pointerdown', close, true);
      }
    };
    setTimeout(() => root.addEventListener('pointerdown', close, true), 50);
  }

  openDoodle(back: () => void) {
    this.clearScreen();
    this.unlockAudio();
    audio.play('tap');
    const pad = new DoodlePad(this.game, () => {
      audio.play('tap');
      back();
    }, this.store.data.prefs.subtitles);
    this.screen = pad;
  }

  /* ---------------- activities ---------------- */

  startActivity(source: PlaySource, resume: boolean) {
    this.clearScreen();
    this.unlockAudio();
    const r = new ActivityRunner(this, source, resume);
    this.runner = r;
    void r.start().catch((err) => {
      console.error(err);
      this.store.log(`Activity error: ${String(err)}`);
      this.store.data.active = null;
      this.store.save();
      this.showMap();
    });
  }

  /* ---------------- scrapbook ---------------- */

  openScrapbook() {
    const save = this.store.data;
    const ov = htmlEl('div', { class: 'overlay' }, this.game);
    const sheet = htmlEl('div', { class: 'sheet scrapbook' }, ov);
    htmlEl('h2', {}, sheet, 'My sticker book');
    const close = htmlEl('button', { class: 'btn small close', type: 'button', 'aria-label': 'Close' }, sheet);
    close.innerHTML = ICONS.close;
    close.addEventListener('click', () => {
      audio.play('tap');
      ov.remove();
    });
    for (const z of ZONES) {
      const row = htmlEl('div', { class: 'sticker-row' }, sheet);
      htmlEl('h3', {}, row, z.name);
      const grid = htmlEl('div', { class: 'sticker-grid' }, row);
      for (const cid of z.chapters) {
        const ch = chapterById(cid);
        for (const v of ch.variants) {
          const got = save.stickers.some((s) => s.id === v.id);
          const cell = htmlEl('div', { class: `sticker ${got ? 'got' : ''}`, title: got ? v.title : 'Not yet' }, grid);
          const s = svgEl('svg', { viewBox: '-50 -50 100 100' }, cell);
          s.innerHTML = got
            ? `<circle r="44" fill="#FFFDF6" stroke="#293C36" stroke-width="4"/><g transform="scale(.9)">${rewardSvg(ch.reward.id, ['#D96B55', '#4A86D0', '#F2BA53', '#73A97B'][ch.variants.indexOf(v)])}</g>`
            : `<circle r="40" fill="none" stroke="#C9B79A" stroke-width="4" stroke-dasharray="8 8"/>`;
        }
      }
    }
    void voice.say(L.scrapbook());
  }

  /** Small paper-star celebration over an HTML container (once, not a confetti storm). */
  burstConfetti(parent: HTMLElement) {
    if (isReducedMotion()) return;
    const svg = svgEl('svg', { class: 'layer confetti', viewBox: '0 0 1280 720', 'pointer-events': 'none' }, parent);
    const colours = ['#F2BA53', '#D96B55', '#73A97B', '#8CC7D6', '#A698CC', '#F29BB8'];
    for (let i = 0; i < 26; i++) {
      const x = 640 + (Math.random() - 0.5) * 300;
      const vx = (Math.random() - 0.5) * 900, vy = -400 - Math.random() * 300;
      const rot = Math.random() * 360;
      const p = svgGroup(`<path d="M0 -12 L4 -4 L12 -4 L6 2 L8 12 L0 6 L-8 12 L-6 2 L-12 -4 L-4 -4Z" fill="${colours[i % colours.length]}" stroke="#293C36" stroke-width="2"/>`, {}, svg);
      void tween(1600, (t) => {
        const tt = t * 1.6;
        p.setAttribute('transform', `translate(${x + vx * tt * 0.6} ${420 + vy * tt + 520 * tt * tt}) rotate(${rot + t * 400})`);
        p.setAttribute('opacity', String(1 - t * t));
      }, ease.linear);
    }
    setTimeout(() => svg.remove(), 1700);
  }
}
