// Opens the built app on an emulated phone and works through a stair job by tapping, the way a person would.
// GitHub runs this after each build. By hand: start an emulator, then node try.mjs from this folder.
import { execSync } from 'node:child_process';
const adb = (c, quiet) => { try { return execSync(`adb ${c}`, { encoding: 'utf8' }); } catch (e) { if (quiet) return ''; throw e; } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const said = [], wrong = [];
const check = (what, ok, seen = '') => { said.push(`${ok ? 'ok' : 'FAILED'}  ${what}${seen === '' ? '' : `: ${seen}`}`); if (!ok) wrong.push(what); };

adb('install -r android/mark-and-cut.apk');
adb('shell am start -W -n com.markandcut.app/.MainActivity');
let page;
for (let i = 0; i < 60 && !page; i++) {
  await wait(1000);
  const pid = adb('shell pidof com.markandcut.app', true).trim();
  if (!pid) continue;
  adb(`forward tcp:9222 localabstract:webview_devtools_remote_${pid}`, true);
  page = await fetch('http://localhost:9222/json').then(r => r.json()).then(l => l.find(t => t.url.startsWith('https://localhost'))).catch(() => null);
}
if (!page) throw new Error('the app did not open');

const finish = () => {
  if (wrong.length) said.push('phone log: ' + adb('logcat -d -b crash -t 25', true).replace(/^.*?: /gm, '').trim().slice(0, 1500));
  console.log(said.join('\n'));
  if (process.env.GITHUB_ACTIONS) console.log(`::${wrong.length ? 'error' : 'notice'} title=On an emulated phone::${said.join('\n').replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`);
  process.exit(wrong.length ? 1 : 0);
};
const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map(), errors = [];
await new Promise(r => { ws.onopen = r; });
ws.onclose = () => { check('the app stays open', false); finish(); };
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id) waiting.get(d.id)(d.result);
  else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
};
let n = 0;
const send = (method, params) => new Promise(r => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); return r.exceptionDetails ? `error: ${r.exceptionDetails.exception?.description}` : r.result.value; };
const tap = async (selector, ms = 700) => { const r = await js(`(() => { const b = document.querySelector('${selector}'); if (!b) return 'missing'; b.click(); return ''; })()`); if (r) check(`tap ${selector}`, false, r); await wait(ms); };
const text = s => js(`document.querySelector('${s}')?.innerText.replace(/\\s+/g, ' ').trim() ?? ''`);
await send('Runtime.enable');
await wait(2500);

check('opens on the first screen', (await text('h1')).includes('cutting'), await text('h1'));
const room = JSON.parse(await js(`JSON.stringify({ top: Math.round(document.querySelector('.brand').getBoundingClientRect().top), page: innerHeight, screen: screen.height, web: navigator.userAgent.match(/Chrome.[0-9]+/)[0] })`));
check('first line is clear of the clock', room.top + room.screen - room.page >= 24, JSON.stringify(room));
await tap('[data-type=stairs]', 3000);
const app = await text('#app');
check('works out the stairs', app.includes('5 risers') && app.includes('4 treads'));
check('3D view is on', await js(`!!document.querySelector('canvas')?.getContext('webgl2')`), await js(`(g => g && g.getParameter(g.RENDERER))(document.querySelector('canvas')?.getContext('webgl2'))`));
await tap('[data-do=start]');
check('first step', (await text('h1')).length > 3, await text('h1'));
await tap('[data-do=aloud]');
check('reads aloud', (await js(`document.querySelector('[data-do=aloud]')?.getAttribute('aria-pressed')`)) === 'true' && !String(await js(`Capacitor.Plugins.TextToSpeech.speak({ text: 'twelve and a half', lang: 'en-US' }).then(() => 'spoken', e => 'error: ' + e.message)`)).startsWith('error'), await js(`Capacitor.Plugins.TextToSpeech.getSupportedLanguages().then(l => l.languages.length + ' languages', e => 'error: ' + e.message)`));
for (let i = 0; i < 3; i++) await tap('[data-do=next]');
await tap('[data-do=tick]');
check('ticks off a mark', (await js(`JSON.parse(localStorage.jobs)[0].ticks.length`)) === 1, await text('h1'));
adb('shell input keyevent 4'); await wait(1000);
check("the phone's back button goes back to the job", !!(await js(`!!document.querySelector('[data-do=start]')`)));
adb('shell input keyevent 4'); await wait(1000);
check('and again to the first screen', (await text('h1')).includes('cutting'));
await tap('[data-do=offer]', 2500);
check('prices show', (await text('#sheet')).includes('29'), (await text('#sheet .buy')) + ' / ' + (await text('#sheet .buy + .buy')));
adb('shell input keyevent 4'); await wait(700);
check('and it closes the prices', !(await js(`document.querySelector('#sheet').open`)) && (await text('h1')).includes('cutting'));
await tap('[data-type=stairs]', 2000);
await tap('[data-do=paper]'); await tap('[data-do=pdf]', 5000);
check('printing opens the share sheet', /Chooser|Resolver/.test(adb('shell dumpsys activity activities', true)), await js(`Capacitor.Plugins.Filesystem.readdir({ path: '', directory: 'CACHE' }).then(r => r.files.map(f => f.name + ' ' + f.size).filter(f => f.includes('pdf')).join(), e => e.message)`));
check('no errors', !errors.length, errors.join(' | ').slice(0, 600));

finish();
