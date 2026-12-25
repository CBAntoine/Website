// Pictures of the app for its page and for the install prompt. Serve dist/ on port 8099 first.
//   PLAYWRIGHT=... CHROME=... node tools/screens.mjs [folder] [en|es] [width] [height] [scale]
const [out = 'static', lang = 'en', width = 390, height = 844, scale = 2] = process.argv.slice(2);
const { chromium } = (await import(process.env.PLAYWRIGHT || 'playwright')).default;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await browser.newContext({ viewport: { width: +width, height: +height }, deviceScaleFactor: +scale, isMobile: true, hasTouch: true, locale: lang === 'es' ? 'es-US' : 'en-US' });
await c.addInitScript(() => { if (!localStorage.pass) localStorage.pass = '{"plan":"life","until":0}'; });
const p = await c.newPage();
let k = 0;
const shot = async () => { await p.waitForTimeout(1600); await p.screenshot({ path: `${out}/app-${++k}.jpg`, type: 'jpeg', quality: 82 }); };
await p.goto('http://localhost:8099/app/#stairs?rise=41+1%2F2'); await p.waitForTimeout(1500); await shot();
await p.click('[data-do=start]'); for (let i = 0; i < 3; i++) await p.click('[data-do=next]');
await p.click('[data-i="0"]'); await p.click('[data-i="1"]'); await shot();
await p.click('[data-do=next]'); await shot();
if (out !== 'static') {                                              // the rest are for the store listings
  for (const job of ['rafters?pitch=8', 'pickets', 'battens?wall=139']) { await p.goto('about:blank'); await p.goto(`http://localhost:8099/app/#${job}`); await p.waitForTimeout(1500); await shot(); }
  await p.goto('about:blank'); await p.goto('http://localhost:8099/app/'); await shot();
}
await browser.close();
