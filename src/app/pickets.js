import { tool } from './tool.js';
import { pickets } from '../lib/pickets.js';
import { railPack } from '../lib/packs.js';
import { picketAnswer, picketResult } from '../lib/html.js';

const $ = id => document.getElementById(id);
let calc;
const auto = f => { f.elements.count.value = '0'; };               // back to the fewest that pass
if (/-CA$/i.test(navigator.language) && !location.search.includes('code=')) $('tool').elements.code.value = 'ca';

const { update, form } = tool({
  main: 'opening', min: 12, max: 144,
  onMain: auto, compute: pickets,
  render(p) {
    calc = p;
    $('answer').innerHTML = picketAnswer(p);
    $('result').innerHTML = picketResult(p);
    $('count-shown').textContent = p.n;
    $('make').disabled = p.gap <= 0;
  },
  print: (p, o) => railPack({ height: 32, ...p }, o),
  file: p => `railing-${Math.round(p.opening)}-inch-opening.pdf`,
});

for (const name of ['picket', 'code']) form.elements[name].addEventListener('input', () => { auto(form); update(); });
form.addEventListener('click', e => {
  const b = e.target.closest('[data-count]');
  if (!b) return;
  form.elements.count.value = Math.min(60, Math.max(1, calc.n + +b.dataset.count));
  update();
});
