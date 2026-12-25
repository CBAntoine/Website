// node tools/images.mjs: redraws the share images and app icons into static/. Needs Playwright and Chrome.
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { stairs } from '../src/lib/stairs.js';
import { rafters } from '../src/lib/rafters.js';
import { battens } from '../src/lib/battens.js';
import { stairView, roofView, wallView, svg } from '../src/lib/views.js';

const { chromium } = (await import(process.env.PLAYWRIGHT || 'playwright')).default;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
const css = readFileSync('src/style.css', 'utf8').replaceAll('url(/archivo.woff2)', `url(file://${resolve('static/archivo.woff2')})`);
const dir = mkdtempSync(join(tmpdir(), 'og-'));

async function shot(html, file, width, height) {
  const f = join(dir, 'page.html');
  writeFileSync(f, html);
  const p = await browser.newPage({ viewport: { width, height } });
  await p.goto('file://' + f);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file });
  await p.close();
}

const numbers = Array.from({ length: 19 }, (_, i) => `<b style="left:${(i + 1) * 64}px"${(i + 26) % 16 ? '' : ' class="stud"'}>${i + 26}</b>`).join('');
const card = (title, line, view) => `<!doctype html><style>${css}
body{width:1200px;height:630px;overflow:hidden;display:grid;grid-template-rows:1fr 86px}
.in{display:grid;grid-template-columns:1fr 560px;gap:40px;align-items:center;padding:0 64px}
h1{font-size:92px;margin:0 0 22px}.in p{font-size:34px;line-height:1.25;margin:0}.b{font-weight:800;font-stretch:75%;font-size:34px;margin-bottom:26px}</style>
<div class="in"><div><div class="b">Mark &amp; Cut</div><h1>${title}</h1><p>${line}</p></div><div>${svg(view, '')}</div></div>
<div class="tape" style="overflow:hidden"><div class="run" style="width:1200px;display:block;padding:0">${numbers}</div></div>`;

await shot(card('Stair stringer calculator', 'Every cut mark, and a template you can print full size.', stairView(stairs({ rise: 36 }))), 'static/og-stairs.png', 1200, 630);
await shot(card('Rafter calculator', 'Length, plumb cuts and birdsmouth, printed full size.', roofView(rafters({ span: 288, pitch: 8 }))), 'static/og-rafters.png', 1200, 630);
await shot(card('Board and batten calculator', 'Even gaps, a mark for every batten and the cut list.', wallView(battens({ wall: 120, height: 84 }))), 'static/og-battens.png', 1200, 630);
for (const s of [192, 512]) await shot(`<style>body{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${readFileSync('static/icon.svg', 'utf8')}`, `static/icon-${s}.png`, s, s);
await browser.close();
