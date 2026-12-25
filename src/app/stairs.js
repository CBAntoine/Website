import { tool } from './tool.js';
import { stairs } from '../lib/stairs.js';
import { stairPack } from '../lib/packs.js';
import { stairAnswer, stairResult, stairMarks, stairStrip, stairPages } from '../lib/html.js';

const $ = id => document.getElementById(id);
let calc;

if (/-CA$/i.test(navigator.language) && !location.search.includes('code=')) $('tool').elements.code.value = 'ca';

const { update, form } = tool({
  main: 'rise', min: 8, max: 144,
  onMain: f => { f.elements.risers.value = '0'; },                 // back to the fewest risers the code allows
  compute: stairs,
  render(s) {
    calc = s;
    $('answer').innerHTML = stairAnswer(s);
    $('result').innerHTML = stairResult(s);
    $('marks').innerHTML = stairMarks(s);
    $('strip').innerHTML = stairStrip(s);
    $('sheets').textContent = s.t ? stairPages(s) : 0;
    $('risers-shown').textContent = s.n;
    $('make').disabled = !s.t;
  },
  print: stairPack,
  file: s => `stringer-${Math.round(s.rise)}-inch-rise.pdf`,
});

form.addEventListener('click', e => {
  const b = e.target.closest('[data-risers]');
  if (!b) return;
  form.elements.risers.value = Math.min(24, Math.max(1, calc.n + +b.dataset.risers));
  update();
});
