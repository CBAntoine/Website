// node tools/store.mjs: icons and opening screens for the Android and iPhone projects, and the banner Google Play asks for.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { icon } from './icon.mjs';

const { chromium } = (await import(process.env.PLAYWRIGHT || 'playwright')).default;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
const shot = async (html, path, width, height, omitBackground = false) => {
  const p = await browser.newPage({ viewport: { width, height } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path, omitBackground }); await p.close();
};
const full = (art, round = '') => `<style>html,body{margin:0;background:none}svg{display:block;width:100vw;height:100vh;${round}}</style>${art}`;

const res = 'native/android/app/src/main/res';
for (const [size, px] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
  await shot(full(icon(0), 'border-radius:18%'), `${res}/mipmap-${size}/ic_launcher.png`, px, px, true);
  await shot(full(icon(8), 'border-radius:50%'), `${res}/mipmap-${size}/ic_launcher_round.png`, px, px, true);
  await shot(full(icon(28, '')), `${res}/mipmap-${size}/ic_launcher_foreground.png`, px * 2.25, px * 2.25, true);
}
const opening = w => `<style>body{margin:0;height:100vh;background:#ffcc1a;display:grid;place-items:center}svg{width:${w}px;display:block}</style>${icon(0)}`;
for (const d of readdirSync(res).filter(d => d.startsWith('drawable'))) for (const f of readdirSync(`${res}/${d}`).filter(f => f === 'splash.png')) {
  const png = readFileSync(`${res}/${d}/${f}`), [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  await shot(opening(Math.round(Math.min(w, h) * .3)), `${res}/${d}/${f}`, w, h);
}
const ios = 'native/ios/App/App/Assets.xcassets';
await shot(full(icon(0)), `${ios}/AppIcon.appiconset/AppIcon-512@2x.png`, 1024, 1024);
for (const n of ['', '-1', '-2']) await shot(opening(420), `${ios}/Splash.imageset/splash-2732x2732${n}.png`, 2732, 2732);

const file = f => `data:${f.endsWith('.jpg') ? 'image/jpeg' : 'font/woff2'};base64,${readFileSync(resolve(f)).toString('base64')}`;
await shot(`<!doctype html><style>@font-face{font-family:Archivo;src:url(${file('static/archivo.woff2')});font-weight:100 900;font-stretch:62% 125%}
body{margin:0;width:1024px;height:500px;overflow:hidden;background:#ffcc1a;color:#14212b;font-family:Archivo}
h1{position:absolute;left:64px;top:96px;margin:0;font-weight:800;font-stretch:75%;font-size:84px;line-height:.98;letter-spacing:-.01em}
p{position:absolute;left:66px;top:372px;margin:0;font-size:31px;font-weight:500}
img{position:absolute;right:70px;top:44px;width:330px;border-radius:30px;outline:9px solid #14212b}</style>
<h1>Every mark,<br>one number<br>at a time.</h1><p>Stairs, rafters and railings</p><img src="${file('static/app-1.jpg')}">`, 'native/store/play-banner.png', 1024, 500);
await shot(full(icon(0)), 'native/store/play-icon.png', 512, 512);
await browser.close();
