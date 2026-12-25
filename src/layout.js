import { SITE, PAY, PRICE } from './config.js';
import { fmt, feet } from './lib/inches.js';

const NAV = [['/', 'Stairs'], ['/rafters/', 'Rafters'], ['/board-and-batten/', 'Battens'], ['/baluster-spacing/', 'Railings'], ['/stair-calculator-app/', 'App']];
const TOOLS = ['/', '/rafters/', '/board-and-batten/', '/baluster-spacing/', '/roof-pitch-calculator/'];

export function page({ path, title, description, body, script, index = true, image = 'stairs', ld, nav }) {
  const url = SITE + path;
  const data = [
    ...(ld ? [ld] : []),
    ...(!TOOLS.includes(path) ? [] : [{
      '@context': 'https://schema.org', '@type': 'WebApplication', name: title.split(':')[0], url, description, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any',
      offers: [{ '@type': 'Offer', name: 'Calculator', price: '0', priceCurrency: 'USD' }, { '@type': 'Offer', name: 'Print pack, 30 days', price: PRICE.month.replace(/\D/g, ''), priceCurrency: 'USD' }],
    }]),
  ];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${index ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">'}
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og-${image}.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffcc1a">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
${data.map(d => `<script type="application/ld+json">${JSON.stringify(d)}</script>`).join('\n')}
${script ? `<script type="module" src="/js/${script}.js"></script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="wrap top"><a class="brand" href="/">Mark &amp; Cut</a><nav aria-label="Calculators">${NAV.map(([href, label]) => `<a href="${href}"${(nav || path) === href ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav></header>
<main id="main">
${body}
</main>
<footer><div>
<nav aria-label="More"><a href="/stair-calculator-app/">Phone app</a><a href="/stair-stringer-template/">Printable stringer template</a><a href="/stairs/">Stairs by height</a><a href="/rafters/pitches/">Rafters by pitch</a><a href="/roof-pitch-calculator/">Roof pitch</a><a href="/how-to-read-a-tape-measure/">Read a tape measure</a><a href="/guides/how-to-cut-stair-stringers/">How to cut stringers</a><a href="/guides/stair-rise-and-run/">Rise and run limits</a><a href="/contact/">Contact</a><a href="/terms/">Terms and privacy</a></nav>
<p>Drawings and numbers are a layout aid, not an engineered design. Your building office has the last word on what is allowed where you live.</p>
</div></footer>
</body>
</html>
`;
}

export const crumbs = (...items) => `<section class="crumbs" style="padding:.4rem 0 0">${items.map(([href, label]) => href ? `<a href="${href}">${label}</a>` : label).join(' / ')}</section>`;

const field = (label, control) => `<label>${label} ${control}</label>`;
export const measure = (name, label, value, { min = 0, max = 1000, unit } = {}) =>
  field(label, `<input name="${name}" value="${value}" data-measure data-min="${min}" data-max="${max}"${unit ? ` data-unit="${unit}"` : ''} autocomplete="off">`);
export const choose = (name, label, value, options, number = true) =>
  field(label, `<select name="${name}"${number ? ' data-number' : ''}>${options.map(([v, t]) => `<option value="${v}"${v === value ? ' selected' : ''}>${t}</option>`).join('')}</select>`);
export const stepper = (name, label, shown) => `<div class="field">${label}<div class="stepper"><button type="button" data-${name}="-1" aria-label="One fewer">−</button><output id="${name}-shown">${shown}</output><button type="button" data-${name}="1" aria-label="One more">+</button></div><input type="hidden" name="${name}" value="0" data-number></div>`;

// Heading, tape and form. `value` is what the tape starts on.
export function toolHead({ h1, intro, name, label, value, min, max, hint, error, answer, controls }) {
  return `<section class="intro"><h1>${h1}</h1><p>${intro}</p></section>
<form id="tool" style="width:100%" autocomplete="off">
<div class="dialband">
  <div class="dial">
    <label for="dial">${label}</label>
    <button type="button" data-step="-1" aria-label="One sixteenth less">−</button>
    <input id="dial" name="${name}" value="${fmt(value)}" data-measure data-min="${min}" data-max="${max}" data-error="${error}" aria-describedby="hint dial-error">
    <button type="button" data-step="1" aria-label="One sixteenth more">+</button>
  </div>
  <p class="hint" id="hint">${hint}</p>
  <p class="error" id="dial-error" aria-live="polite"></p>
  <div class="tapewrap"><div class="tape" id="tape" aria-hidden="true" tabindex="-1"><div></div></div></div>
</div>
<p class="wrap answer" id="answer" aria-live="polite">${answer}</p>
<div class="wrap controls">${controls}</div>
</form>`;
}

export function printPack({ heading, lead, figure, list }) {
  return `<section id="print" class="band pack"><div>
<div class="cols">
<div>
<h2>${heading}</h2>
<p>${lead}</p>
${list}
</div>
<div>
${figure}
<div id="locked">
  <div class="offer">
    <a class="buy main" data-pay href="${PAY.month}"><span>Print for 30 days<small>Every calculator and the phone app</small></span><b>${PRICE.month}</b></a>
    <a class="buy" data-pay href="${PAY.life}"><span>Keep it for good<small>One payment, on up to five devices</small></span><b>${PRICE.life}</b></a>
  </div>
  <p class="small">One payment, no subscription, no account. Checkout runs on Stripe and the seller shows as TheCozyHQ. To test your printer first, <a href="/sample-stringer-21-inch-rise.pdf">print the free 21 in sample</a> and put a tape on it.</p>
</div>
<div id="unlocked" class="unlocked" hidden>
  <label>Paper <select id="paper"><option value="letter">Letter, 8 1/2 × 11 in</option><option value="a4">A4</option></select></label>
  <label>The printed 6 in line measures <input id="six" value="6" inputmode="text" aria-describedby="six-help"></label>
  <p class="small" id="six-help">Leave it at 6 the first time. If your printer runs a hair big or small, type what your tape says and make the PDF again. It corrects for it.</p>
  <button type="button" class="go" id="make">Make my PDF</button>
</div>
</div>
</div>
</div></section>`;
}

// Sends the numbers on the page to the phone app
export const toPhone = job => `<section class="phone"><div><h2>Take it to the board</h2><p>The app walks you through these marks one at a time, reads them out loud and works with no signal. Your first two jobs are free.</p></div><p><a class="go" id="phone" data-job="${job}" href="/app/#${job}">Open this job in the app</a></p></section>`;

export { fmt, feet };
