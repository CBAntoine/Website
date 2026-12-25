import { tool } from './tool.js';
import { rafters } from '../lib/rafters.js';
import { rafterPack } from '../lib/packs.js';
import { rafterAnswer, rafterResult } from '../lib/html.js';
import { fmt } from '../lib/inches.js';

tool({
  main: 'pitch', min: 2, max: 18, lumber: false,
  compute: rafters,
  render(f) {
    document.getElementById('answer').innerHTML = rafterAnswer(f);
    document.getElementById('result').innerHTML = rafterResult(f);
  },
  print: rafterPack,
  file: f => `rafter-${fmt(f.pitch).replace(/[ /]/g, '-')}-in-12.pdf`,
});
