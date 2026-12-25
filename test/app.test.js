// The phone app: both languages say the same things, and every job walks through to the end with real numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXT, spoken } from '../src/mobile/text.js';
import { picture } from '../src/mobile/pictures.js';
import { stairParts, roofParts, wallParts, railParts } from '../src/mobile/parts.js';
import { stairs } from '../src/lib/stairs.js';
import { rafters } from '../src/lib/rafters.js';
import { battens } from '../src/lib/battens.js';
import { pickets } from '../src/lib/pickets.js';

const JOBS = {
  stairs: [14, 21, 36, 41.5, 109.125, 144].flatMap(rise => ['below', 'level'].map(top => stairs({ rise, top }))),
  rafters: [2, 6, 12, 18].map(pitch => rafters({ span: 288, pitch, length: 288 })),
  battens: [36, 144, 360].map(wall => battens({ wall, height: 60 })),
  pickets: [12, 72, 144].map(opening => pickets({ opening })),
};
const PARTS = { stairs: stairParts, rafters: roofParts, battens: wallParts, pickets: railParts };

const shape = v => typeof v === 'object' && v ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : typeof v;
test('English and Spanish have the same strings', () => assert.deepEqual(shape(TEXT.es), shape(TEXT.en)));

test('every step has its words, its numbers and a drawing', () => {
  for (const T of Object.values(TEXT)) for (const [type, list] of Object.entries(JOBS)) for (const r of list) {
    const all = [T.answer[type](r), T.savedName[type](r)];
    for (const s of T.guide[type](r)) {
      assert.ok(s.t && s.p && s.see, `${type}: ${JSON.stringify(s)}`);
      for (const x of [...(s.nums || []), ...(s.list || [])]) assert.ok(x > 0 && Number.isFinite(x), `${type} "${s.t}": ${x}`);
      const pic = picture(type, r, s.see);
      assert.match(pic, /^<svg/, `${type} "${s.t}"`);
      all.push(s.t, s.p, ...(s.big || []), ...(s.tags || []), pic);
    }
    assert.doesNotMatch(all.join(' '), /undefined|NaN|\[object/);
  }
});

test('the guide gives the same numbers as the calculator', () => {
  const s = stairs({ rise: 36 }), g = TEXT.en.guide.stairs(s);
  assert.deepEqual(g.find(x => x.list).list, s.marks.slice(1));
  assert.deepEqual(g.find(x => x.see === 'square').nums, [s.r, s.run]);
  assert.deepEqual(g.find(x => x.see === 'bottom').nums, [s.bottomRiser]);
});

test('3D boards all have a size', () => {
  for (const [type, list] of Object.entries(JOBS)) for (const r of list) {
    const { parts, fit } = PARTS[type](r);
    assert.equal(new Set(parts.map(p => p.key)).size, parts.length, `${type}: repeated key`);
    for (const p of parts) if (p.box) for (const k of [0, 1, 2]) assert.ok(p.box[k + 3] - p.box[k] > 0, `${type} ${p.key} ${p.box}`);
    assert.ok(fit.every(Number.isFinite));
  }
});

test('numbers read out loud make sense', () => {
  assert.equal(spoken(12.5, 'en'), '12 and a half'); assert.equal(spoken(7.1875, 'en'), '7 and 3 sixteenths');
  assert.equal(spoken(0.75, 'en'), '3 quarters'); assert.equal(spoken(108.5, 'en'), '9 feet and a half inch');
  assert.equal(spoken(12.5, 'es'), '12 y media'); assert.equal(spoken(108.5, 'es'), '9 pies y media pulgada');
});
