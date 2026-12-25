import { tool } from './tool.js';
import { pitch } from '../lib/pitch.js';
import { pitchAnswer, pitchResult } from '../lib/html.js';

const $ = id => document.getElementById(id);

tool({
  main: 'rise', min: 0.5, max: 24, lumber: false,
  compute: pitch,
  render(p) {
    $('answer').innerHTML = pitchAnswer(p);
    $('result').innerHTML = pitchResult(p);
    $('cut').href = `/rafters/?pitch=${Math.min(18, Math.max(2, Math.round(p.per12 * 16) / 16))}`;
  },
});
