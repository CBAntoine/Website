// node tools/images.mjs: redraws the share images and app icons into static/. Needs Playwright and Chrome.
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { stairs } from '../src/lib/stairs.js';
import { rafters } from '../src/lib/rafters.js';
import { battens } from '../src/lib/battens.js';
import { pickets } from '../src/lib/pickets.js';
import { icon } from './icon.mjs';
import { stairView, roofView, wallView, railView, svg } from '../src/lib/views.js';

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
await shot(card('Baluster spacing calculator', 'One even gap that passes code, and a mark for every baluster.', railView(pickets({ opening: 72 }))), 'static/og-rails.png', 1200, 630);
await shot(`<!doctype html><style>${css} body{width:1200px;height:630px;overflow:hidden;background:var(--mist)} .in{padding:56px 64px} h1{font-size:92px;margin:0 0 14px} .in p{font-size:34px;margin:0;max-width:none} .tape.wide{position:absolute;bottom:0;width:1200px;height:270px;overflow:hidden} .tape.wide .run{width:2400px;display:block;padding:0;height:132px;transform:scale(2.05);transform-origin:0 0}</style>
<div class="in"><h1>How to read a tape measure</h1><p>Drag the tape and it names every line, down to the sixteenths.</p></div><div class="tape wide"><div class="run"><b style="left:192px">7</b><b style="left:384px">8</b><b style="left:576px">9</b></div></div>`, 'static/og-tape.png', 1200, 630);
for (const s of [192, 512]) await shot(`<style>body{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${readFileSync('static/icon.svg', 'utf8')}`, `static/icon-${s}.png`, s, s);
// Android crops icons to a circle or a squircle, so this one keeps clear of the edges and lets the tape run off the top
await shot(`<style>body{margin:0}svg{display:block;width:512px;height:512px}</style>${icon(8)}`, 'static/icon-maskable.png', 512, 512);
await browser.close();
