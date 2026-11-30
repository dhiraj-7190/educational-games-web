import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './styles.css';
import { installDefs, paperTexture } from './art/defs';
import { ICONS } from './art/icons';
import { audio } from './core/audio';
import { htmlEl } from './core/dom';
import { voice } from './core/voice';
import { App } from './ui/app';

const root = document.getElementById('root')!;
installDefs();
document.documentElement.style.setProperty('--grain', `url(${paperTexture()})`);

const app = new App(root);

function fit() {
  const w = window.innerWidth, h = window.innerHeight;
  const s = Math.min(w / 1280, h / 720);
  app.game.style.transform = `translate(${(w - 1280 * s) / 2}px, ${(h - 720 * s) / 2}px) scale(${s})`;
}
window.addEventListener('resize', fit);
fit();

const hint = htmlEl('div', { class: 'rotate-hint enabled' }, document.body);
hint.innerHTML = `${ICONS.rotate}<div>Turn your device sideways to play!</div>`;

// browsers only allow sound after a first touch
const unlock = () => audio.unlock();
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    voice.stop();
    audio.wantMusic(false);
  }
});

void voice.init();
app.showWelcome();

// debug / screenshot hooks
const params = new URLSearchParams(location.search);
(window as unknown as { lmt: unknown }).lmt = { app, audio, voice };
const jump = params.get('play');
if (jump) {
  app.store.data.chapters[jump.slice(0, 3)].unlocked = true;
  if (jump.length > 3) app.store.data.adult.disabledVariants = ['A', 'B', 'C', 'D'].map((x) => `${jump.slice(0, 3)}-${x}`).filter((id) => id !== jump);
  if (params.has('fresh')) app.store.data.seenTutorials = ['identify', 'identify:fixed', 'count:tap', 'count:move', 'paint:free', 'paint:keyed', 'trace:trace', 'trace:write', 'match:line', 'match:drag', 'match:taptap', 'create:draw', 'create:stamp', 'create:place', 'countSides:tap', 'countSides:strip', 'countSides:trace', 'connect'];
  app.startActivity({ kind: 'assigned', chapterId: jump.slice(0, 3) }, false);
}
