// The big tape that says what you are pointing at, and a quiz.
import { tape } from './tape.js';
import { fmt } from '../lib/inches.js';
import { explain } from '../lib/practice.js';

const $ = id => document.getElementById(id);
const set = s => s.replace(/\d+\/\d+/, '<span class="f">$&</span>');
const big = $('tape').firstElementChild;
let at = 3.625, goal = 0, right = 0;

const say = x => { $('reading').innerHTML = `${set(fmt(x))}<small>in</small>`; $('why').textContent = explain(x); };
const move = tape($('tape'), { min: 0, max: 36, ppi: 192, onInput(v) { at = v; if (!goal) say(v); } });
big.addEventListener('click', e => {                                  // tap a line to jump to it
  at = Math.round((e.clientX - big.firstElementChild.getBoundingClientRect().left) / 192 * 16) / 16;
  move(at); if (!goal) say(at);
});
move(at); say(at);

// Quiz: find it on the tape
const pick = () => { const levels = [2, 4, 8, 16], d = levels[Math.min(3, Math.floor(right / 2))]; return 1 + Math.floor(Math.random() * 11) + (1 + 2 * Math.floor(Math.random() * d / 2)) / d; };
function ask() {
  goal = pick();
  $('reading').innerHTML = `Find ${set(fmt(goal))}`; $('why').textContent = 'Drag the tape until the red line is on it.';
  $('check').textContent = 'Check it'; $('stop').hidden = false;
  move(Math.max(0, Math.floor(goal) - 1)); at = Math.max(0, Math.floor(goal) - 1);
}
$('check').addEventListener('click', () => {
  if (!goal) return ask();
  if (at === goal) { right++; $('score').textContent = `${right} right`; $('why').textContent = `Yes. ${explain(goal)}`; $('reading').innerHTML = `${set(fmt(goal))}<small>in</small>`; goal = 0; $('check').textContent = 'Next one'; }
  else $('why').textContent = `That is ${fmt(at)}. ${at < goal ? 'Go further along' : 'Come back a little'}. ${explain(goal)}`;
});
$('stop').addEventListener('click', () => { goal = 0; $('stop').hidden = true; $('check').textContent = 'Quiz me'; say(at); });
