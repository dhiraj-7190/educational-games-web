// Screenshot helper: node scripts/shot.mjs <path?query> <out.png> [waitMs] [width] [height] [script.js]
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';

const [, , path = '/', out = 'screens/shot.png', wait = '2500', w = '1280', h = '720', script] = process.argv;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/local/bin/google-chrome',
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream'],
  headless: 'new',
});
const page = await browser.newPage();
await page.setViewport({ width: +w, height: +h, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.evaluateOnNewDocument(() => localStorage.clear());
await page.goto(`http://127.0.0.1:5173${path}`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, +wait));
if (script) {
  const fn = readFileSync(script, 'utf8');
  await page.evaluate(fn);
  await new Promise((r) => setTimeout(r, 1500));
}
await page.screenshot({ path: out });
if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
await browser.close();
