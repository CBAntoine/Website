import { tool } from './tool.js';
import { battens } from '../lib/battens.js';
import { battenPack } from '../lib/packs.js';
import { battenAnswer, battenResult } from '../lib/html.js';

const $ = id => document.getElementById(id);
let calc;
const auto = f => { f.elements.count.value = '0'; };               // back to the count nearest the target gap

const { update, form } = tool({
  main: 'wall', min: 24, max: 360,
  onMain: auto,
  compute: v => battens({ ...v, ends: v.ends === 'yes' }),
  render(b) {
    calc = b;
    $('answer').innerHTML = battenAnswer(b);
    $('result').innerHTML = battenResult(b);
    $('count-shown').textContent = b.n;
  },
  print: battenPack,
  file: b => `board-and-batten-${Math.round(b.wall)}-inch-wall.pdf`,
});

for (const name of ['target', 'ends', 'batten']) form.elements[name].addEventListener('input', () => { auto(form); update(); });
form.addEventListener('click', e => {
  const b = e.target.closest('[data-count]');
  if (!b) return;
  form.elements.count.value = Math.min(60, Math.max(2, calc.n + +b.dataset.count));
  update();
});
