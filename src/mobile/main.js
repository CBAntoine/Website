// The phone app: pick a job, set the tape, then get walked through the marks.
import { parse, fmt } from '../lib/inches.js';
import { stairs } from '../lib/stairs.js';
import { rafters } from '../lib/rafters.js';
import { battens } from '../lib/battens.js';
import { pickets } from '../lib/pickets.js';
import { stairPack, rafterPack, battenPack, railPack } from '../lib/packs.js';
import { stairView, roofView, wallView, railView, svg } from '../lib/views.js';
import { tape } from '../app/tape.js';
import { pass, rememberJob, unlock } from '../app/pass.js';
import { payLink } from '../app/source.js';
import { PAY, PRICE, SITE } from '../config.js';
import { TEXT, spoken, pies } from './text.js';
import { picture } from './pictures.js';
import { stairParts, roofParts, wallParts, railParts } from './parts.js';
import { awake, buzz, handOver, inStore, shareLink, storeBuy, storePrices, storeRestore } from './phone.js';

const FREE = 2;
const $ = (q, el = document) => el.querySelector(q);
const app = $('#app'), sheet = $('#sheet');
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: lasts until the app closes */ } };
const canadian = /-CA$/i.test(navigator.language);

let T = TEXT[read('lang') || (/^es/i.test(navigator.language) ? 'es' : 'en')];
let price = PRICE;
if (inStore) storePrices().then(p => { price = { life: p.life || PRICE.life, month: p.month || PRICE.month }; render(); }).catch(() => {});

/* ---------- the four jobs ---------- */

const size = (value, min, max, unit = 1) => ({ kind: 'size', value, min, max, unit });
const pick = (value, ...options) => ({ kind: 'pick', value, options });
const amount = (max, min = 1) => ({ kind: 'amount', value: 0, min, max });

const JOBS = {
  stairs: {
    dial: 'rise', min: 8, max: 144, lumber: true, shown: s => s.n, eye: [-0.62, 0.26], go: 'mark', web: '/',
    fields: { rise: size(36, 8, 144), risers: amount(24), run: size(10.25, 6, 16), top: pick('below', 'below', 'level'), width: size(36, 18, 144), board: pick('2x12', '2x12', '2x10'), tread: pick(1, 1, 1.5), spacing: pick(16, 12, 16, 18), code: pick(canadian ? 'ca' : 'us', 'us', 'ca') },
    make: stairs, parts: stairParts, view: stairView, pack: stairPack, file: s => `stringer-${Math.round(s.rise)}-inch-rise.pdf`,
    bad: s => s.t ? s.checks.filter(c => !c.ok).map(c => c.id) : [], ready: s => s.t > 0,
  },
  rafters: {
    dial: 'pitch', min: 2, max: 18, lumber: false, eye: [-0.42, 0.24], go: 'mark', web: '/rafters/',
    fields: { pitch: size(6, 2, 18), span: size(288, 36, 720, 12), overhang: size(12, 0, 48), size: pick('2x8', '2x4', '2x6', '2x8', '2x10', '2x12'), ridge: pick(1.5, 0, 0.75, 1.5), seat: size(3.5, 1, 6), length: size(288, 0, 2400, 12), spacing: pick(16, 12, 16, 19.2, 24) },
    make: rafters, parts: roofParts, view: roofView, pack: rafterPack, file: f => `rafter-${fmt(f.pitch).replace(/[ /]/g, '-')}-in-12.pdf`,
    bad: f => f.notch > f.maxNotch + 1e-6 ? ['notch'] : [], ready: () => true,
  },
  battens: {
    dial: 'wall', min: 24, max: 360, lumber: true, count: 'count', shown: b => b.n, eye: [-0.34, 0.13], go: 'markWall', web: '/board-and-batten/',
    fields: { wall: size(144, 24, 360), count: amount(60, 2), target: size(16, 4, 48), batten: size(2.5, 0.5, 12), ends: pick('yes', 'yes', 'no'), height: size(60, 12, 144), base: size(5.5, 0, 12), rail: size(3.5, 0, 12) },
    make: v => battens({ ...v, ends: v.ends === 'yes' }), parts: wallParts, view: wallView, pack: battenPack, file: b => `board-and-batten-${Math.round(b.wall)}-inch-wall.pdf`,
    bad: () => [], ready: () => true, resets: ['target', 'ends', 'batten'],
  },
  pickets: {
    dial: 'opening', min: 12, max: 144, lumber: true, count: 'count', shown: p => p.n, eye: [-0.34, 0.15], go: 'markRail', web: '/baluster-spacing/',
    fields: { opening: size(72, 12, 144), count: amount(60), picket: size(1.5, 0.5, 6), height: size(32, 12, 60), code: pick(canadian ? 'ca' : 'us', 'us', 'ca') },
    make: pickets, parts: railParts, view: railView, pack: railPack, file: p => `railing-${Math.round(p.opening)}-inch-opening.pdf`,
    bad: p => p.ok ? [] : ['gap'], ready: p => p.gap > 0, resets: ['picket', 'code'],
  },
};
JOBS.stairs.count = 'risers';
const defaults = type => Object.fromEntries(Object.entries(JOBS[type].fields).map(([k, f]) => [k, f.value]));

/* ---------- where we are: home, a job, or a step in it ---------- */

let here = { at: 'home' };
let job = null, made = null;                                        // job: { id, type, values, ticks }
function go(to, replace) { history[replace ? 'replaceState' : 'pushState'](to, '', to.at === 'home' ? '#' : `#${to.type}`); here = to; render(); }
addEventListener('popstate', e => { here = e.state || { at: 'home' }; if (sheet.open) sheet.close(); render(); });

const saved = () => read('jobs') || [];
function keep() { write('jobs', [job, ...saved().filter(j => j.id !== job.id)].slice(0, 40)); }
function open(type, values, id) {
  job = saved().find(j => j.id === id) || { id: Date.now(), type, values: { ...defaults(type), ...values }, ticks: [] };
  made = JOBS[type].make(job.values);
}

// Two jobs are free, then it asks. Changing anything but the main measurement stays inside the same job.
const left = () => Math.max(0, FREE - (read('used') || []).length);
function allowed() {
  const used = read('used') || [], key = `${job.type} ${job.values[JOBS[job.type].dial]}`;
  if (pass() || used.includes(key)) return true;
  if (used.length >= FREE) { offer(true); return false; }
  write('used', [...used, key]);
  return true;
}

/* ---------- screens ---------- */

const icon = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8"/></svg>', say: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/></svg>',
  print: '<svg viewBox="0 0 24 24"><path d="M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z"/></svg>', tick: '<svg viewBox="0 0 24 24"><path d="m4 13 5 5L20 6"/></svg>',
};
const frac = s => s.replace(/\d+\/(?:16|8|4|2)\b/g, '<i>$&</i>');      // tape fractions, not a 6/12 pitch
const art = {
  stairs: '<svg viewBox="0 0 88 64"><path class="w" d="M6 58V46h16V34h16V22h16V10h16v20L34 58z"/><path class="b" d="M4 42h19v4H4zM20 30h19v4H20zM36 18h19v4H36zM52 6h32v4H52z"/></svg>',
  rafters: '<svg viewBox="0 0 88 64"><path class="b" d="M12 44h64v5H12z"/><path class="w" d="m44 8 40 32-4 5L44 17 8 45l-4-5z"/><path class="g" d="M14 49h6v12h-6zM68 49h6v12h-6zM41 49h6v12h-6z"/></svg>',
  battens: '<svg viewBox="0 0 88 64"><path class="p" d="M4 8h80v50H4z"/><path class="q" d="M4 8h80v6H4zM4 49h80v9H4zM4 8h5v50H4zM22.750 8h5v50h-5zM41.500 8h5v50h-5zM60.250 8h5v50h-5zM79 8h5v50h-5z"/></svg>',
  pickets: '<svg viewBox="0 0 88 64"><path class="w" d="M20 16h4v36h-4zM31 16h4v36h-4zM42 16h4v36h-4zM53 16h4v36h-4zM64 16h4v36h-4z"/><path class="b" d="M10 12h68v6H10zM10 46h68v6H10z"/><path class="g" d="M4 6h8v54H4zM76 6h8v54h-8z"/></svg>',
};

let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (here.at === 'home') render(); });
addEventListener('appinstalled', () => { installer = null; render(); });
const installed = inStore || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iphone = /iPhone|iPad/.test(navigator.userAgent);

function home() {
  const p = pass(), n = left();
  app.className = 'home';
  app.innerHTML = `
<header><span class="brand">Mark &amp; Cut</span><button data-do="lang">${T.other}</button></header>
<h1>${T.ask}</h1>
<ul class="picks">${Object.keys(JOBS).map(k => `<li><button data-do="new" data-type="${k}">${art[k]}<span><b>${T.jobs[k][0]}</b>${T.jobs[k][1]}</span></button></li>`).join('')}</ul>
${!installed && (installer || iphone) ? `<p class="install"><button class="line" data-do="install">${T.install}</button></p>` : ''}
${saved().length ? `<h2>${T.saved}</h2><ul class="saved">${saved().map(j => `<li><button data-do="old" data-id="${j.id}">${frac(T.savedName[j.type](j.values))}</button><button data-do="drop" data-id="${j.id}" aria-label="${T.remove}">${icon.x}</button></li>`).join('')}</ul>` : ''}
<div class="deal"><p>${p ? T.open(p.until) : n ? T.free(n, price.life, price.month) : T.spent(price.life, price.month)}</p>${p ? '' : `<button class="line" data-do="offer">${T.see}</button>`}</div>
<footer>${inStore ? '' : `<a href="/">${T.site}</a>`}<a href="${inStore ? SITE : ''}/contact/">${T.help}</a></footer>`;
}

const stage = Object.assign(document.createElement('div'), { className: 'stage' });
let world, shownType;
import('./scene.js').then(m => { world = m.scene(stage); }).catch(() => { world = false; }).then(() => { if (here.at === 'job') { shownType = null; draw3d(); } });

function draw3d() {
  const J = JOBS[job.type];
  if (world === undefined) return;
  if (!world) { stage.innerHTML = svg(J.view(made), ''); return; }   // no 3D on this phone: the flat drawing
  const fresh = shownType !== job.id;
  if (fresh) { world.clear(); world.look(...J.eye); shownType = job.id; }
  const view = J.parts(made);
  for (const l of view.lines) l.text = units(l.text);
  world.show(view, fresh);
}
const units = s => T.lang === 'es' ? pies(s) : s;

const show = (k, v) => { const f = JOBS[job.type].fields[k]; return f.kind === 'pick' ? T.picks[k]?.[v] ?? T.inch(v) : f.unit === 12 ? T.len(v) : T.inch(v); };

function jobScreen() {
  const J = JOBS[job.type], d = J.fields[J.dial];
  app.className = 'job';
  app.innerHTML = `
<header><button data-do="back" aria-label="${T.back}">${icon.back}</button><h1>${T.jobs[job.type][0]}</h1><button data-do="share" aria-label="${T.share}">${icon.share}</button></header>
<div class="hold"></div>
<p class="answer" aria-live="polite"></p>
<div class="dialband">
  <div class="dial"><button data-do="nudge" data-by="-1" aria-label="${T.less}">−</button><button class="reading" data-do="type" data-key="${J.dial}" aria-label="${T.dial[job.type]}. ${T.type}"></button><button data-do="nudge" data-by="1" aria-label="${T.more}">+</button></div>
  <p class="hint"><b>${T.dial[job.type]}</b> <span>${T.hint[job.type]}</span></p>
  <div class="tapewrap"><div class="tape" aria-hidden="true"><div></div></div></div>
</div>
<div class="chips">${Object.entries(J.fields).filter(([k]) => k !== J.dial).map(([k, f]) => f.kind === 'amount'
    ? `<div class="chip step"><span>${T.fields[k]}</span><button data-do="count" data-by="-1" aria-label="−1">−</button><output data-out="${k}"></output><button data-do="count" data-by="1" aria-label="+1">+</button></div>`
    : `<button class="chip" data-do="${f.kind === 'pick' ? 'choose' : 'type'}" data-key="${k}"><span>${T.fields[k]}</span><b data-out="${k}"></b></button>`).join('')}</div>
<div class="bar"><button class="ghost" data-do="paper">${icon.print}<span>${T.print}</span></button><button class="main" data-do="start">${T[J.go]}</button></div>`;
  $('.hold').replaceWith(stage);
  let inch = Math.floor(job.values[J.dial]);
  const set = tape($('.tape'), { min: J.min, max: J.max, lumber: J.lumber, onInput: v => {
    if (v === job.values[J.dial]) return;
    if (Math.floor(v) !== inch) { inch = Math.floor(v); buzz(); }
    change({ [J.dial]: v }, false);
  } });
  jobScreen.follow = () => set(job.values[J.dial]);
  jobScreen.follow(); update();
}

function change(values, follow = true) {
  const J = JOBS[job.type];
  if (J.dial in values && J.count) job.values[J.count] = 0;          // a new size goes back to the best count
  if (Object.keys(values).some(k => J.resets?.includes(k))) job.values[J.count] = 0;
  Object.assign(job.values, values);
  job.ticks = [];
  made = J.make(job.values);
  if (follow) jobScreen.follow();
  cancelAnimationFrame(change.soon); change.soon = requestAnimationFrame(update);
}

function update() {
  if (here.at !== 'job') return;
  const J = JOBS[job.type], bad = J.bad(made);
  $('.reading').innerHTML = `${frac(fmt(job.values[J.dial]))}<small>${job.type === 'rafters' ? '/12' : T.inch(0).slice(2)}</small>`;
  $('.answer').innerHTML = frac(T.answer[job.type](made)) + (bad.length ? `<span class="warn">${frac(T.warn[bad[0]](made))}</span>` : '');
  for (const e of app.querySelectorAll('[data-out]')) { const k = e.dataset.out; e.innerHTML = J.fields[k].kind === 'amount' ? J.shown(made) : frac(show(k, job.values[k])); }
  $('.main').disabled = !J.ready(made);
  draw3d();
}

/* ---------- step by step ---------- */

const steps = () => T.guide[job.type](made);
let aloud = false;
const canSpeak = 'speechSynthesis' in window;
function speak(step) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  if (!aloud) return;
  const list = step.list ? step.list.filter((_, i) => !job.ticks.includes(i)).slice(0, 1) : step.nums || [];
  const said = [step.list && job.ticks.length ? '' : step.t, ...list.map((x, i) => spoken(x, T.lang) + (step.tags ? ' ' + step.tags[i] : '')), ...(step.big || [])].filter(Boolean).join('. ');
  speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(said), { lang: T.lang === 'es' ? 'es-US' : 'en-US', rate: 0.95 }));
}

function markScreen() {
  const all = steps(), i = Math.min(here.step, all.length - 1), step = all[i], last = i === all.length - 1;
  app.className = 'guide';
  app.innerHTML = `
<header><button data-do="back" aria-label="${T.close}">${icon.x}</button><div class="pull" role="img" aria-label="${T.of(i + 1, all.length)}"><i style="width:${(i + 1) / all.length * 100}%"></i></div><span>${T.of(i + 1, all.length)}</span>${canSpeak ? `<button data-do="aloud" aria-pressed="${aloud}" aria-label="${aloud ? T.mute : T.say}">${icon.say}</button>` : ''}</header>
<div class="body">
<div class="picture">${units(picture(job.type, made, step.see))}</div>
<h1>${step.t}</h1>
${step.nums ? `<p class="nums">${step.nums.map((x, k) => `<b>${frac(x >= 96 ? T.len(x) : fmt(x))}${x >= 96 ? '' : `<small>${T.inch(0).slice(2)}</small>`}${step.tags ? `<span>${step.tags[k]}</span>` : ''}</b>`).join('')}</p>` : ''}
${step.big ? `<p class="nums">${step.big.map(x => `<b class="words">${x}</b>`).join('')}${(step.tags || []).map(x => `<span>${frac(x)}</span>`).join('')}</p>` : ''}
${step.list ? `<div class="ticks">${step.list.map((x, k) => `<button data-do="tick" data-i="${k}">${icon.tick}<small>${k + step.from}</small><span>${frac(fmt(x))}</span></button>`).join('')}</div>` : ''}
<p class="say">${frac(step.p)}</p>
</div>
<div class="bar"><button class="ghost" data-do="prev"${i ? '' : ' disabled'}>${T.back}</button><button class="main" data-do="next">${last ? T.done : T.next}</button></div>`;
  if (step.list) paintTicks();
  const pic = $('.picture');
  if (step.see === 'line') pic.scrollLeft = 1e5;
  speak(step);
}

function paintTicks() {
  const buttons = [...app.querySelectorAll('.ticks button')], now = buttons.findIndex((_, i) => !job.ticks.includes(i));
  buttons.forEach((b, i) => { b.className = job.ticks.includes(i) ? 'done' : i === now ? 'now' : ''; b.setAttribute('aria-pressed', job.ticks.includes(i)); });
  if (now > 0) buttons[now].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const skip = steps()[here.step].from - 1;                            // light up the batten or picket being marked
  app.querySelectorAll('.picture .bar').forEach((e, k) => { e.classList.toggle('now', k === now + skip && now >= 0); e.classList.toggle('done', k < skip || job.ticks.includes(k - skip)); });
  const mark = app.querySelectorAll('.picture .mark')[now + 1];         // bring that mark on the board into view
  if (mark) { const pic = $('.picture'); for (const m of app.querySelectorAll('.picture .mark')) m.classList.remove('now'); mark.classList.add('now'); pic.scrollTo({ left: mark.getBBox().x - pic.clientWidth / 2, behavior: 'smooth' }); }
}

/* ---------- sheets ---------- */

function openSheet(html) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); }
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

function offer(spent) {
  const p = T.pay;
  openSheet(`<h2>${spent ? p.spent : p.title}</h2>
<ul class="points">${p.points.map(x => `<li>${x}</li>`).join('')}</ul>
<a class="buy main" data-do="buy" data-plan="life" href="${payLink(PAY.life)}"><span>${p.life}<small>${p.lifeSub}</small></span><b>${price.life}</b></a>
<a class="buy" data-do="buy" data-plan="month" href="${payLink(PAY.month)}"><span>${p.month}<small>${p.monthSub}</small></span><b>${price.month}</b></a>
<p class="small" id="pay-note">${inStore ? p.storeNote : p.note}</p>
${inStore ? `<button class="line" data-do="restore">${p.restore}</button>` : `<details><summary>${p.have}</summary><label>${p.paste}<input id="link" type="url" autocomplete="off"></label><button class="line" data-do="paste">${p.open}</button></details>`}
<button class="shut" data-do="shut">${T.close}</button>`);
}

function paper() {
  const p = T.paper, full = job.type === 'stairs' || job.type === 'rafters';
  openSheet(`<h2>${full ? p.title : p.sheet}</h2>${full ? '' : `<p>${p.none}</p>`}
<label>${p.size}<select id="paper"><option value="letter">${p.letter}</option><option value="a4">${p.a4}</option></select></label>
${full ? `<label>${p.six}<input id="six" value="6" inputmode="text" autocomplete="off"></label><p class="small">${p.help}</p>` : ''}
<button class="main wide" data-do="pdf">${p.go}</button>${full ? `<p class="small">${p.tip}</p>` : ''}
<button class="shut" data-do="shut">${T.close}</button>`);
}

function choose(k) {
  const f = JOBS[job.type].fields[k];
  openSheet(`<h2>${T.fields[k]}</h2><div class="options">${f.options.map((o, i) => `<button data-do="chosen" data-key="${k}" data-i="${i}"${o === job.values[k] ? ' aria-current="true"' : ''}>${frac(show(k, o))}</button>`).join('')}</div><button class="shut" data-do="shut">${T.close}</button>`);
}

// Number pad with the fractions a tape has
let pad;
function typeIn(k) {
  const f = JOBS[job.type].fields[k];
  pad = { k, f, ft: '', num: '', frac: '', fresh: true };
  openSheet(`<h2>${k === JOBS[job.type].dial ? T.dial[job.type] : T.fields[k]}</h2>
<output class="entry"></output><p class="error" aria-live="polite"></p>
<div class="pad">${[7, 8, 9, 4, 5, 6, 1, 2, 3].map(d => `<button data-do="digit" data-d="${d}">${d}</button>`).join('')}<button data-do="feet">${T.pad.ft}</button><button data-do="digit" data-d="0">0</button><button data-do="rub" aria-label="${T.pad.clear}">⌫</button></div>
<div class="fractions">${Array.from({ length: 15 }, (_, i) => fmt((i + 1) / 16)).map(x => `<button data-do="fraction" data-f="${x}" class="${{ '1/2': 'half', '1/4': 'quarter', '3/4': 'quarter' }[x] || ''}"><i>${x}</i></button>`).join('')}</div>
<div class="bar"><button class="ghost" data-do="shut">${T.close}</button><button class="main" data-do="set">${T.pad.set}</button></div>`);
  paintPad();
}
function padValue() {
  if (pad.fresh) return job.values[pad.k];
  const small = parse([pad.num, pad.frac].filter(Boolean).join(' ') || '0');
  return pad.ft ? pad.ft * 12 + small : pad.f.unit === 12 ? small * 12 : small;
}
function paintPad() {
  const unit = pad.ft || pad.f.unit !== 12 ? T.inch(0).slice(2) : T.pad.ft;
  const text = pad.fresh ? show(pad.k, job.values[pad.k]) : `${pad.ft ? `${pad.ft} ${T.pad.ft} ` : ''}${[pad.num, pad.frac].filter(Boolean).join(' ')} <small>${unit}</small>`;
  $('.entry', sheet).className = `entry${pad.fresh ? ' old' : ''}`; $('.entry', sheet).innerHTML = frac(text); $('.error', sheet).textContent = '';
}
const typed = f => { if (pad.fresh) Object.assign(pad, { fresh: false, ft: '', num: '', frac: '' }); f(); paintPad(); };

/* ---------- every tap ---------- */

// The job as an address, in the same words the web calculators read
function asQuery() {
  const J = JOBS[job.type], q = new URLSearchParams();
  for (const [k, f] of Object.entries(J.fields)) if (job.values[k] !== f.value || k === J.dial) q.set(k, f.kind === 'size' ? fmt(job.values[k] / f.unit) : job.values[k]);
  return q;
}

const DO = {
  lang() { T = TEXT[T.lang === 'en' ? 'es' : 'en']; write('lang', T.lang); render(); },
  new(d) { open(d.type); go({ at: 'job', type: d.type, id: job.id }); },
  old(d) { const j = saved().find(x => x.id === +d.id); open(j.type, null, j.id); go({ at: 'job', type: j.type, id: j.id }); },
  drop(d) { write('jobs', saved().filter(j => j.id !== +d.id)); render(); },
  back() { history.state?.at && history.length > 1 ? history.back() : go({ at: 'home' }, true); },
  share() { return shareLink(T.shareText, `${SITE}${JOBS[job.type].web}?${asQuery()}`); },
  nudge(d) { const J = JOBS[job.type]; change({ [J.dial]: Math.min(J.max, Math.max(J.min, Math.round((job.values[J.dial] + d.by / 16) * 16) / 16)) }); },
  count(d) { const J = JOBS[job.type], f = J.fields[J.count]; job.values[J.count] = Math.min(f.max, Math.max(f.min, J.shown(made) + +d.by)); job.ticks = []; made = J.make(job.values); update(); },
  type(d) { typeIn(d.key); }, choose(d) { choose(d.key); },
  chosen(d) { change({ [d.key]: JOBS[job.type].fields[d.key].options[d.i] }); sheet.close(); },
  digit(d) { typed(() => { if (!pad.frac && pad.num.length < 3) pad.num += d.d; }); },
  feet() { typed(() => { if (pad.num && !pad.ft && !pad.frac) { pad.ft = pad.num; pad.num = ''; } }); },
  fraction(d) { typed(() => { pad.frac = d.f; }); },
  rub() { typed(() => { if (pad.frac) pad.frac = ''; else if (pad.num) pad.num = pad.num.slice(0, -1); else if (pad.ft) { pad.num = pad.ft; pad.ft = ''; } }); },
  set() {
    const v = padValue(), { f, k } = pad;
    if (!(v >= f.min && v <= f.max)) { $('.error', sheet).textContent = T.pad.bad(show(k, f.min), show(k, f.max)); return; }
    change({ [k]: v }); sheet.close();
  },
  paper() { if (allowed()) { keep(); paper(); } },
  pdf() {
    const six = parse($('#six', sheet)?.value || '6');
    const bytes = JOBS[job.type].pack(made, { paper: $('#paper', sheet).value, grow: six > 5 && six < 7 ? 6 / six : 1 });
    sheet.close(); handOver(bytes, JOBS[job.type].file(made));
  },
  start() { if (allowed()) { keep(); go({ at: 'mark', type: job.type, id: job.id, step: 0 }); } },
  next() { if (here.step >= steps().length - 1) return DO.back(); here = { ...here, step: here.step + 1 }; history.replaceState(here, '', location.hash); buzz(); markScreen(); },
  prev() { here = { ...here, step: Math.max(0, here.step - 1) }; history.replaceState(here, '', location.hash); markScreen(); },
  tick(d) { const i = +d.i; job.ticks = job.ticks.includes(i) ? job.ticks.filter(x => x !== i) : [...job.ticks, i]; keep(); buzz(12); paintTicks(); speak(steps()[here.step]); },
  aloud() { aloud = !aloud; markScreen(); },
  offer() { offer(false); }, shut() { sheet.close(); },
  async install() { if (installer) { installer.prompt(); await installer.userChoice; installer = null; render(); } else openSheet(`<h2>${T.install}</h2><p>${T.installIos}</p><button class="shut" data-do="shut">${T.close}</button>`); },
  async buy(d, e) {
    if (!inStore) return rememberJob(location.href.split('#')[0] + (here.at === 'home' ? '' : `#${job.type}?${asQuery()}`));   // the link opens Stripe
    e.preventDefault();
    try { write('pass', await storeBuy(d.plan)); sheet.close(); render(); } catch { $('#pay-note').textContent = T.pay.failed; }
  },
  async restore() { const p = await storeRestore().catch(() => null); if (p) { write('pass', p); sheet.close(); render(); } else $('#pay-note').textContent = T.pay.none; },
  async paste() {
    const q = new URLSearchParams($('#link').value.split('?')[1] || ''), p = await unlock(q.get('session_id') || '', q.get('plan') === 'life' ? 'life' : 'month');
    if (p.error) { $('#pay-note').textContent = p.error === 'full' ? T.pay.full : T.pay.bad; return; }
    sheet.close(); render();
  },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) DO[b.dataset.do](b.dataset, e); });

function render() {
  document.documentElement.lang = T.lang;
  if (here.at !== 'home' && job?.id !== here.id) { const j = saved().find(x => x.id === here.id); if (j) open(j.type, null, j.id); else here = { at: 'home' }; }
  awake(here.at === 'mark');
  if (here.at !== 'mark' && canSpeak) speechSynthesis.cancel();
  if (here.at === 'home') home(); else if (here.at === 'job') jobScreen(); else markScreen();
  if (here.at !== 'job') scrollTo(0, 0);
}
addEventListener('visibilitychange', () => { if (!document.hidden && here.at === 'mark') awake(true); });

// The phone may have shut the app in the background: go back to the same step. Otherwise it was opened fresh,
// perhaps from a link such as /app/#stairs?rise=40 or an icon shortcut.
const before = history.state, [type, query] = location.hash.slice(1).split('?');
if (before?.id && saved().some(j => j.id === before.id)) { here = before; render(); } else if (Object.hasOwn(JOBS, type)) {
  const values = {}, F = JOBS[type].fields;
  for (const [k, v] of new URLSearchParams(query)) if (Object.hasOwn(F, k)) {
    const f = F[k], x = f.kind === 'size' ? parse(v, f.unit) : f.kind === 'pick' ? f.options.find(o => String(o) === v) : +v;
    if (f.kind === 'pick' ? x !== undefined : x >= (f.kind === 'amount' ? 0 : f.min) && x <= f.max) values[k] = x;
  }
  history.replaceState({ at: 'home' }, '', '#');
  open(type, values); go({ at: 'job', type, id: job.id });
} else { history.replaceState(here, '', '#'); render(); }

if (!inStore && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
