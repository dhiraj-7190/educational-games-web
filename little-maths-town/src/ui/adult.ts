import { audio } from '../core/audio';
import { htmlEl } from '../core/dom';
import { voice } from '../core/voice';
import { ICONS } from '../art/icons';
import { CHAPTERS, ZONES } from '../content/chapters';
import { NUMBER_WORDS } from '../content/numerals';
import { unlockAll } from '../engine/progress';
import type { App } from './app';

/** Grown-ups gate: tap two numbers that are written as words (children cannot read them yet). */
export function openAdult(app: App) {
  voice.stop();
  const ov = htmlEl('div', { class: 'overlay' }, app.game);
  const sheet = htmlEl('div', { class: 'sheet gate' }, ov);
  const a = 2 + Math.floor(Math.random() * 8), b = 2 + Math.floor(Math.random() * 8);
  htmlEl('h2', {}, sheet, 'For grown-ups');
  htmlEl('p', {}, sheet, `Tap ${NUMBER_WORDS[a]}, then ${NUMBER_WORDS[b]}.`);
  const close = htmlEl('button', { class: 'btn small close', type: 'button', 'aria-label': 'Close' }, sheet);
  close.innerHTML = ICONS.close;
  close.addEventListener('click', () => ov.remove());
  const pad = htmlEl('div', { class: 'gate-pad' }, sheet);
  const seq: number[] = [];
  for (let n = 1; n <= 10; n++) {
    const k = htmlEl('button', { class: 'btn', type: 'button' }, pad, String(n));
    k.addEventListener('click', () => {
      audio.play('tick');
      seq.push(n);
      if (seq.length === 2) {
        if (seq[0] === a && seq[1] === b) {
          ov.remove();
          adultMenu(app);
        } else {
          seq.length = 0;
          sheet.classList.remove('m-wobble');
          void sheet.offsetWidth;
          sheet.classList.add('m-wobble');
        }
      }
    });
  }
}

type Tab = 'progress' | 'play' | 'child' | 'data' | 'about';

function adultMenu(app: App) {
  const ov = htmlEl('div', { class: 'overlay' }, app.game);
  const sheet = htmlEl('div', { class: 'sheet adult' }, ov);
  const close = htmlEl('button', { class: 'btn small close', type: 'button', 'aria-label': 'Close' }, sheet);
  close.innerHTML = ICONS.close;
  close.addEventListener('click', () => {
    ov.remove();
    app.applyPrefs();
  });
  htmlEl('h2', {}, sheet, 'Grown-ups');
  const tabs = htmlEl('div', { class: 'tabs' }, sheet);
  const body = htmlEl('div', {}, sheet);
  const names: [Tab, string][] = [['progress', 'Progress'], ['play', 'What to play'], ['child', 'Settings'], ['data', 'Data'], ['about', 'About & credits']];
  const show = (t: Tab) => {
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    body.innerHTML = '';
    ({ progress, play, child, data, about } as const)[t](app, body);
  };
  for (const [t, label] of names) {
    const b = htmlEl('button', { class: 'btn', type: 'button', 'data-tab': t }, tabs, label);
    b.addEventListener('click', () => show(t));
  }
  show('progress');
}

function progress(app: App, el: HTMLElement) {
  const s = app.store.data;
  htmlEl('p', {}, el, `Activities completed: ${s.stats.activities}. Independent means done without hints; assisted means a hint or guided demonstration was used.`);
  const t = htmlEl('table', {}, el);
  t.innerHTML = `<tr><th>Lesson</th><th>Skill</th><th>Status</th><th>Plays</th><th>Independent</th><th>Assisted</th><th>Support</th><th>Coverage</th></tr>`;
  for (const ch of CHAPTERS) {
    const p = s.chapters[ch.id];
    const sk = s.skills[ch.id];
    const assisted = p.evidence.hinted + p.evidence.guided;
    const covered = ch.coverageTargets.filter((x) => p.coverage[String(x)]).length;
    const tr = htmlEl('tr', {}, t);
    tr.innerHTML = `<td><b>${ch.id}</b> ${ch.status === 'provisional' ? '<span class="tag warn">provisional</span>' : ''}</td><td>${ch.title}</td>
      <td>${p.guidedDone ? 'Done' : p.unlocked ? 'Open' : 'Locked'}</td><td>${p.plays}</td><td>${p.evidence.independent + p.evidence.stamp + p.evidence.attempt}</td><td>${assisted}</td>
      <td>${sk ? ['supported', 'practise', 'confident'][sk.support] : '-'}</td><td>${covered}/${ch.coverageTargets.length}</td>`;
  }
  htmlEl('p', { class: 'mini' }, el, 'K11 is a provisional slot: its worksheet page repeats K01, so it is an optional revision chapter and does not block progress.');
}

function row(el: HTMLElement) {
  return htmlEl('div', { class: 'row' }, el);
}

function play(app: App, el: HTMLElement) {
  const s = app.store.data;
  const save = () => app.store.save();
  const r1 = row(el);
  htmlEl('label', {}, r1, 'Play mode: ');
  const mode = htmlEl('select', {}, r1);
  mode.innerHTML = `<option value="guided">Adventure (next new lesson first)</option><option value="mixed">Mixed practice</option>`;
  mode.value = s.adult.mode;
  mode.addEventListener('change', () => {
    s.adult.mode = mode.value as 'guided' | 'mixed';
    save();
  });
  const r2 = row(el);
  htmlEl('label', {}, r2, 'Mixed practice uses lessons from ');
  const from = htmlEl('input', { type: 'number', min: '1', max: '30', value: String(s.adult.rangeFrom) }, r2);
  htmlEl('label', {}, r2, ' to ');
  const to = htmlEl('input', { type: 'number', min: '1', max: '30', value: String(s.adult.rangeTo) }, r2);
  const upd = () => {
    s.adult.rangeFrom = Math.max(1, Math.min(30, +from.value || 1));
    s.adult.rangeTo = Math.max(s.adult.rangeFrom, Math.min(30, +to.value || 30));
    save();
  };
  from.addEventListener('change', upd);
  to.addEventListener('change', upd);
  const r3 = row(el);
  const k11 = htmlEl('input', { type: 'checkbox' }, r3);
  k11.checked = s.adult.includeK11;
  htmlEl('label', {}, r3, 'Include the provisional K11 revision chapter in mixes');
  k11.addEventListener('change', () => {
    s.adult.includeK11 = k11.checked;
    save();
  });
  const r4 = row(el);
  htmlEl('label', {}, r4, 'Support level: ');
  const sup = htmlEl('select', {}, r4);
  sup.innerHTML = `<option value="auto">Automatic</option><option value="0">Supported (fewer choices)</option><option value="1">Practise</option><option value="2">Confident (more choices)</option>`;
  sup.value = String(s.adult.supportOverride);
  sup.addEventListener('change', () => {
    s.adult.supportOverride = sup.value === 'auto' ? 'auto' : (+sup.value as 0 | 1 | 2);
    save();
  });
  htmlEl('h3', {}, el, 'Play a lesson now');
  const r5 = row(el);
  const pick = htmlEl('select', {}, r5);
  pick.innerHTML = CHAPTERS.map((c) => `<option value="${c.id}">${c.id} · ${c.title}</option>`).join('');
  const go = htmlEl('button', { class: 'btn', type: 'button' }, r5, 'Play this lesson');
  go.addEventListener('click', () => {
    const id = pick.value;
    s.chapters[id].unlocked = true;
    save();
    el.closest('.overlay')?.remove();
    app.startActivity({ kind: 'assigned', chapterId: id }, false);
  });
  htmlEl('h3', {}, el, 'Activity variations');
  const grid = htmlEl('div', { class: 'grid' }, el);
  for (const ch of CHAPTERS)
    for (const v of ch.variants) {
      const r = htmlEl('div', { class: 'mini' }, grid);
      const cb = htmlEl('input', { type: 'checkbox' }, r);
      cb.checked = !s.adult.disabledVariants.includes(v.id);
      htmlEl('span', {}, r, ` ${v.id} ${v.title}`);
      cb.addEventListener('change', () => {
        s.adult.disabledVariants = cb.checked ? s.adult.disabledVariants.filter((x) => x !== v.id) : [...s.adult.disabledVariants, v.id];
        save();
      });
    }
}

function child(app: App, el: HTMLElement) {
  const p = app.store.data.prefs;
  const toggle = (label: string, key: 'voice' | 'music' | 'sfx' | 'subtitles' | 'reducedMotion' | 'muted') => {
    const r = row(el);
    const cb = htmlEl('input', { type: 'checkbox' }, r);
    cb.checked = p[key];
    htmlEl('label', {}, r, label);
    cb.addEventListener('change', () => {
      p[key] = cb.checked;
      app.store.save();
      app.applyPrefs();
    });
  };
  toggle('Spoken instructions', 'voice');
  toggle('Music', 'music');
  toggle('Sound effects', 'sfx');
  toggle('Show subtitles for spoken lines', 'subtitles');
  toggle('Reduce motion', 'reducedMotion');
  toggle('Mute everything', 'muted');
  const num = (label: string, key: 'hintDelay' | 'visitLength', min: number, max: number) => {
    const r = row(el);
    htmlEl('label', {}, r, label);
    const i = htmlEl('input', { type: 'number', min: String(min), max: String(max), value: String(p[key]) }, r);
    i.addEventListener('change', () => {
      p[key] = Math.max(min, Math.min(max, +i.value || min));
      app.store.save();
    });
  };
  num('Seconds before a gentle hint (8-12): ', 'hintDelay', 8, 12);
  num('Activities before suggesting a rest: ', 'visitLength', 2, 12);
  const r = row(el);
  htmlEl('label', {}, r, 'Pip stands on the ');
  const side = htmlEl('select', {}, r);
  side.innerHTML = `<option value="left">left</option><option value="right">right</option>`;
  side.value = p.pipSide;
  side.addEventListener('change', () => {
    p.pipSide = side.value as 'left' | 'right';
    app.store.save();
  });
}

function data(app: App, el: HTMLElement) {
  const s = app.store.data;
  const r = row(el);
  const unlock = htmlEl('button', { class: 'btn', type: 'button' }, r, 'Open every place');
  unlock.addEventListener('click', () => {
    unlockAll(s);
    app.store.save();
    unlock.textContent = 'All places open';
  });
  const reset = htmlEl('button', { class: 'btn tomato', type: 'button' }, r, 'Reset progress');
  let armed = false;
  reset.addEventListener('click', () => {
    if (!armed) {
      armed = true;
      reset.textContent = 'Tap again to reset';
      return;
    }
    app.store.reset();
    el.closest('.overlay')?.remove();
    app.showWelcome();
  });
  htmlEl('h3', {}, el, 'Generator log');
  const log = htmlEl('div', { class: 'mini' }, el);
  log.innerHTML = s.log.length ? s.log.slice(0, 30).map((l) => `<div>${new Date(l.at).toLocaleString()} — ${l.msg}</div>`).join('') : 'No problems recorded. Every activity is checked before it is shown (one correct answer, no duplicates, in-range numbers, spacing).';
  htmlEl('h3', {}, el, 'Zones');
  htmlEl('p', { class: 'mini' }, el, ZONES.map((z) => `${z.name}: ${z.chapters.join(', ')}`).join(' · '));
}

function about(_app: App, el: HTMLElement) {
  el.innerHTML = `<p>Little Maths Town follows the K01–K30 Kindergarten maths worksheets: numbers 1–10, counting, matching, dot-to-dot, paint-by-key, and 2D shapes.</p>
  <h3>Sounds, music and voice (all free and open)</h3>
  <ul>
    <li>Interface sounds and jingles: Kenney (kenney.nl), CC0 1.0.</li>
    <li>Pencil writing &amp; erasing, chalk drawing, swishes, pops, bubble pop, balloon pop, frog ribbit, bird chirp and air whoosh: OpenGameArt.org contributors, CC0 1.0.</li>
    <li>Music “Flowerbed Fields” by Zane Little Music, CC0 1.0 (OpenGameArt.org).</li>
    <li>Narration: Piper text-to-speech (MIT) with the en_GB “Cori” voice (public domain recordings).</li>
    <li>Font: Fredoka by Milena Brandão and Hafontia, SIL Open Font License 1.1.</li>
  </ul>
  <p class="mini">All artwork is drawn in code for this game.</p>`;
}
