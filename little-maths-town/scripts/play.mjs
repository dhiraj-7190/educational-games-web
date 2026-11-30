// Scripted play-through with real pointer drags: node scripts/play.mjs <scenario> <outPrefix>
import puppeteer from 'puppeteer-core';
const [, , scenario = 'K01', prefix = 'screens/play'] = process.argv;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/local/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.evaluateOnNewDocument(() => localStorage.clear());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const center = async (sel, i = 0) => page.evaluate((sel, i) => {
  const el = document.querySelectorAll(sel)[i];
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
}, sel, i);
const tap = async (p) => { await page.mouse.move(p.x, p.y); await page.mouse.down(); await sleep(40); await page.mouse.up(); };
const drag = async (pts, step = 6) => {
  await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down();
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]; const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 1; k <= n; k++) { await page.mouse.move(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n); }
  }
  await page.mouse.up();
};
const shot = async (name) => page.screenshot({ path: `${prefix}-${name}.png` });
const inst = () => page.evaluate(() => window.lmt.app.store.data.active?.instance);
const zig = (b, rows = 9) => { const pts = []; for (let i = 0; i <= rows; i++) { const y = b.y - b.h / 2 + (b.h * (i + 0.5)) / (rows + 1); pts.push({ x: i % 2 ? b.x + b.w / 2 : b.x - b.w / 2, y }); } return pts; };

await page.goto(`http://127.0.0.1:5173/?play=${scenario}${process.argv.includes('--tut') ? '' : '&fresh'}`, { waitUntil: 'networkidle0' });
await sleep(4500);
const I = await inst();
console.log('instance', I.variantId, 'target', I.target, I.steps.map((s) => s.module).join(','));
await shot('0');
const scenarios = {
  async identify(step) {
    const idx = step.choices.findIndex((c) => c.token === step.target);
    const p = await center('.pick-holder', idx); await tap(p); await sleep(2500);
  },
  async paint(step) {
    await shot('paint-start');
    const n = await page.evaluate(() => document.querySelectorAll('.region').length);
    for (let i = 0; i < n; i++) {
      if (step.mode === 'keyed') {
        const sym = step.regions[i].symbol; const k = step.key.find((x) => x.symbol === sym);
        const c = await center(`.crayon[data-name="${k.name}"]`); await tap(c); await sleep(200);
      }
      const b = await page.evaluate((i) => { const el = document.querySelectorAll('.region')[i].querySelector('.tok-fill, .r-base'); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width * 0.8, h: r.height * 0.8 }; }, i);
      const pts = zig(b, Math.max(4, Math.round(b.h / 22)));
      const inside = await page.evaluate((i) => { const r = document.querySelectorAll('.region')[i]; const bb = r.getBoundingClientRect(); for (let k = 0; k < 400; k++) { const x = bb.x + bb.width * ((k * 0.618) % 1), y = bb.y + bb.height * ((k * 0.382 + 0.5) % 1); if (document.elementFromPoint(x, y)?.closest('.region') === r) return { x, y }; } return null; }, i);
      if (process.env.DBG) console.log('region', i, step.regions[i]?.id, JSON.stringify(inside), await page.evaluate(() => { const m = window.lmt.module; return JSON.stringify({ c: m.box.current?.name, busy: m.busy, done: m.done }); }), await page.evaluate((p) => p && document.elementFromPoint(p.x, p.y)?.closest('.region, .paint-pic')?.getAttribute('class'), inside));
      await drag(inside ? [inside, ...pts] : pts);
      if (i === 0) await shot('paint-mid');
      await sleep(700);
    }
    await sleep(2500); await shot("paint-done");
    const done = await center('.actions [data-id="done"]'); if (done) await tap(done);
    await sleep(1500);
  },
  async count(step) {
    if (step.mode === 'tap') { for (let i = 0; i < step.objects.length; i++) { await tap(await center('.count-obj', i)); await sleep(600); } }
    else { for (let i = 0; i < step.objects.length; i++) { const p = await center('.count-obj:not(.counted)', 0); await drag([p, { x: 1040, y: 380 }], 12); await sleep(700); } }
    await sleep(1500); await shot('count-ask');
    const idx = step.choices.indexOf(step.target); await tap(await center('.choice', idx)); await sleep(3000);
  },
  async trace(step) {
    await shot('trace-start');
    if (step.mode === 'write') {
      await drag([{ x: 640, y: 240 }, { x: 700, y: 460 }, { x: 760, y: 250 }]); await sleep(300); await shot('write');
      await tap(await center('.actions [data-id="done"]')); await sleep(5000); return;
    }
    const strokes = await page.evaluate(() => window.lmt.debugStrokes?.() ?? null);
    for (const s of strokes) { await drag(s, 5); await sleep(900); }
    await shot('trace-done'); await sleep(2500);
  },
  async connect(step) {
    const pts = []; for (let i = 0; i < step.dots.length; i++) pts.push(await center('.cdot .dot', i));
    const closed = await page.evaluate(() => window.lmt.debugClosed?.());
    await drag(closed ? [...pts, pts[0]] : pts, 6); await sleep(500); await shot('connect'); await sleep(3500);
  },
  async create(step) {
    await shot('create-start');
    if (step.inputs[0] === 'place') {
      for (let i = 0; i < step.target; i++) { await tap(await center('.tray-item:not(.used)', 0)); await sleep(900); }
    } else if (step.inputs[0] === 'stamp') {
      for (let i = 0; i < step.target; i++) { await tap({ x: 500 + i * 130, y: 330 }); await sleep(700); }
    } else {
      for (const g of step.guides.length ? step.guides : Array.from({ length: step.target }, (_, i) => ({ x: 520 + i * 120, y: 340, scale: 90 }))) {
        const r = (g.scale ?? 140) * 0.4; const shape = step.shape ?? 'circle';
        let pts = [];
        if (shape === 'triangle') pts = [{ x: g.x, y: g.y - r }, { x: g.x + r, y: g.y + r * 0.8 }, { x: g.x - r, y: g.y + r * 0.8 }, { x: g.x, y: g.y - r }];
        else if (shape === 'square' || shape === 'rectangle') { const w = shape === 'rectangle' ? r * 1.4 : r; pts = [{ x: g.x - w, y: g.y - r }, { x: g.x + w, y: g.y - r }, { x: g.x + w, y: g.y + r }, { x: g.x - w, y: g.y + r }, { x: g.x - w, y: g.y - r }]; }
        else if (shape === 'star') { for (let k = 0; k <= 10; k++) { const a = (-90 + k * 144) * Math.PI / 180; pts.push({ x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r }); } }
        else { const ry = shape === 'oval' ? r * 0.6 : r; for (let k = 0; k <= 36; k++) { const a = (k / 36) * Math.PI * 2 - Math.PI / 2; pts.push({ x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * ry }); } }
        await drag(pts, 5); await sleep(900);
      }
    }
    await sleep(300); await shot('create-done'); await sleep(3000);
  },
  async match(step) {
    for (const r of step.rounds) {
      for (const sid of r) {
        const s = await page.evaluate((sid) => { const st = window.lmt.app.store.data.active.instance.steps.find((x) => x.module === 'match'); const s = st.sources.find((x) => x.id === sid); const d = st.dests.find((x) => x.id === st.pairMap[sid]); return { s, d }; }, sid);
        await drag([{ x: s.s.x, y: s.s.y }, { x: (s.s.x + s.d.x) / 2, y: (s.s.y + s.d.y) / 2 + 30 }, { x: s.d.x, y: s.d.y }], 8); await sleep(1400);
      }
      await shot('match-round'); await sleep(800);
    }
    await sleep(2000);
  },
  async countSides(step) {
    for (let i = 0; i < step.sides; i++) { await tap(await center('.side-g .hitline', i)); await sleep(700); }
    await sleep(1500); const idx = step.choices.indexOf(step.sides); await tap(await center('.choice', idx)); await sleep(3000);
  },
};
const mountedStep = () => page.evaluate(() => { const m = window.lmt.module; return m && !m.disposed ? window.lmt.app.store.data.active?.stepIndex ?? -1 : -1; });
let stuck = null;
for (let i = 0; i < I.steps.length; i++) {
  const step = I.steps[i];
  let ok = false;
  for (let t = 0; t < 40; t++) { if ((await mountedStep()) === i) { ok = true; break; } await sleep(250); }
  if (!ok) { stuck = i; break; }
  await sleep(i === 0 ? 0 : 1200);
  await scenarios[step.module](step);
  await shot(`step${i}`);
}
let reward = false;
for (let t = 0; t < 40 && stuck === null; t++) { if (await page.evaluate(() => !!document.querySelector('.overlay.reward'))) { reward = true; break; } await sleep(250); }
await sleep(800); await shot('end');
console.log(stuck !== null ? `RESULT stuck before step ${stuck} (${I.steps[stuck].module})` : reward ? 'RESULT reward' : 'RESULT no reward');
if (!reward) console.log('DEBUG', JSON.stringify(await page.evaluate(() => { const m = window.lmt.module; return { step: m?.step?.module, regions: m?.regions?.map((r) => ({ id: r.id, needs: r.needs, done: r.done, cov: +r.cr.coverage.toFixed(2), n: r.cr.samples.length })) }; })));
if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
await browser.close();
