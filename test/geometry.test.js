import test from 'node:test';
import assert from 'node:assert/strict';
import { fmt, feet, parse } from '../src/lib/inches.js';
import { stairs, buy, CODES } from '../src/lib/stairs.js';
import { rafters } from '../src/lib/rafters.js';
import { battens } from '../src/lib/battens.js';
import { pickets, BALL } from '../src/lib/pickets.js';
import { pitch } from '../src/lib/pitch.js';
import { explain } from '../src/lib/practice.js';

const near = (a, b, tol = 1e-9, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b}`);

test('fractions round to the nearest sixteenth and reduce', () => {
  assert.equal(fmt(7.1875), '7 3/16');
  assert.equal(fmt(7.2), '7 3/16');
  assert.equal(fmt(7.99), '8');
  assert.equal(fmt(0.5), '1/2');
  assert.equal(fmt(36), '36');
  assert.equal(fmt(0.01), '0');
  assert.equal(feet(109.125), '9 ft 1 1/8 in');
  assert.equal(feet(96), '8 ft');
  assert.equal(feet(11.99), '1 ft');
});

test('typed measurements', () => {
  const cases = { '36': 36, '36.5': 36.5, '36 1/2': 36.5, '36-1/2': 36.5, '1/2': 0.5, "3' 0 1/2\"": 36.5, "3'": 36, '3 ft 6 in': 42, '3ft 6 1/2in': 42.5, "3'-6\"": 42, '36"': 36, '914.4 mm': 36, '91.44cm': 36, '1.5 ft': 18 };
  for (const [k, v] of Object.entries(cases)) near(parse(k), v, 1e-9, k);
  near(parse('24', 12), 288); near(parse('24 1/2', 12), 294); near(parse("24'", 12), 288); near(parse('24 ft', 12), 288); near(parse('288 in', 12), 288); near(parse('24\' 6"', 12), 294);
  for (const bad of ['', 'abc', '3 4', '1/0', '--5']) assert.ok(Number.isNaN(parse(bad)), bad);
});

test('every step a person climbs is the same height once treads are on', () => {
  for (const top of ['below', 'level']) for (const rise of [14, 24, 36, 41.3, 109.125]) for (const tread of [1, 1.5]) {
    const s = stairs({ rise, tread, top });
    const surfaces = [0];                                             // the ground
    for (let i = 0; i < s.t; i++) surfaces.push(s.pts[2 + i * 2][1] + tread);
    if (top === 'below') surfaces.push(rise);                         // the deck is the last step
    surfaces.slice(1).forEach((y, i) => near(y - surfaces[i], s.r, 1e-9, `${top} ${rise}`));
    near(surfaces.at(-1), rise);
    near(rise - s.pts[s.t * 2][1], s.topDrop, 1e-9, 'top drop');
  }
});

test('layout on the board matches the stair', () => {
  const s = stairs({ rise: 36 });
  assert.equal(s.n, 5); assert.equal(s.t, 4);
  near(s.r, 7.2); near(s.h, Math.sqrt(7.2 ** 2 + 10.25 ** 2));
  for (let i = 0; i < s.t; i++) {
    const nose = s.toBoard(s.pts[1 + i * 2]);
    near(nose[1], 0, 1e-9, 'noses sit on the edge');
    near(nose[0] - s.first, s.marks[i], 1e-9, 'marks');
    near(s.toBoard(s.pts[2 + i * 2])[1], s.W - s.throat, 1e-9, 'notch depth');
  }
  near(s.toBoard([s.heel, 0])[1], s.W, 1e-9, 'heel on the back edge');
  near(s.toBoard(s.pts.at(-2))[1], s.W, 1e-9, 'bottom of the top cut on the back edge');
  near(s.bearing, s.pts[s.t * 2][1] - s.pts.at(-2)[1], 1e-9, 'bearing');
  near(Math.max(...s.boardPts.map(p => p[0])), s.need, 1e-9, 'board length');
  near(Math.min(...s.boardPts.map(p => p[0])), 0);
  assert.deepEqual(s.buy, { length: 120, per: 2, boards: 2 });            // two stringers out of each 10-footer
});

test('a very low stair never dips below the ground', () => {
  for (let rise = 8; rise < 30; rise += 0.5) for (const top of ['below', 'level']) {
    const s = stairs({ rise, top });
    assert.ok(s.pts.every(p => p[1] >= -1e-9), `${rise} ${top}`);
    assert.ok(s.bearing > 0);
  }
});

test('code limits', () => {
  assert.equal(stairs({ rise: 31 }).n, 4);                             // exactly 7 3/4
  assert.equal(stairs({ rise: 31.1 }).n, 5);
  assert.equal(stairs({ rise: 109.125 }).n, 15);
  assert.equal(stairs({ rise: 107.125 }).n, 14);
  const bad = id => s => s.checks.find(c => c.id === id).ok === false;
  assert.ok(bad('riser')(stairs({ rise: 36, risers: 4 })));
  assert.ok(bad('run')(stairs({ rise: 36, run: 9.5 })));
  assert.ok(bad('run')(stairs({ rise: 36, run: 10, code: 'ca' })));    // 254 mm is a hair under 255
  assert.ok(!bad('run')(stairs({ rise: 36, run: 10.25, code: 'ca' })));
  assert.ok(bad('throat')(stairs({ rise: 36, board: '2x10' })));
  assert.ok(bad('span')(stairs({ rise: 72 })));
  assert.ok(CODES.ca.maxRiser > 7.87 && CODES.ca.maxRiser < 7.88);
});

test('rafter cuts are plumb and level in the real world', () => {
  for (const pitch of [3, 4, 6, 9, 12]) {
    const f = rafters({ span: 288, pitch, size: '2x8' });
    const world = ([X, D]) => [X * f.cos - D * f.sin, -X * f.sin - D * f.cos];
    const [heel, corner, inner] = [f.heel, f.corner, f.inner].map(world);
    near(heel[0], f.run, 1e-9, 'heel cut over the outside of the wall');
    near(corner[0], f.run, 1e-9, 'heel cut plumb');
    near(corner[1], inner[1], 1e-9, 'seat level');
    near(corner[0] - inner[0], f.seat, 1e-9, 'seat length');
    near(world([f.line, 0])[1] - corner[1], f.above, 1e-9, 'height above plate');
    near(world([0, 0])[1] - corner[1], f.ridgeTop, 1e-9, 'ridge height');
    near(world([f.edge, 0])[0], f.run + f.overhang, 1e-9, 'overhang');
  }
  const f = rafters({ span: 288, pitch: 6 });
  near(f.line, 143.25 * Math.sqrt(1.25)); near(f.angle, 26.565, 1e-3);
});

test('battens fill the wall with equal gaps', () => {
  for (const ends of [true, false]) {
    const b = battens({ wall: 144, height: 60, ends });
    near(b.left[0], ends ? 0 : b.gap);
    near(b.left.at(-1) + b.batten + (ends ? 0 : b.gap), 144);
    for (let i = 1; i < b.n; i++) near(b.left[i] - b.left[i - 1] - b.batten, b.gap);
    assert.ok(Math.abs(b.gap - 16) < 1.5);
  }
});

test('lumber buying', () => {
  assert.deepEqual(buy(50.5, 4), { length: 120, per: 2, boards: 2 });
  assert.deepEqual(buy(90, 3), { length: 96, per: 1, boards: 3 });
  assert.equal(buy(241, 3), null);
});

test('railing gaps are all equal, fill the opening and pass the ball test', () => {
  for (const code of ['us', 'ca']) for (const picket of [0.75, 1.5, 3.5]) for (let opening = 12; opening <= 144; opening += 1.75) {
    const p = pickets({ opening, picket, code });
    assert.ok(p.gap > 0 && p.gap <= BALL[code] - 1 / 8 + 1e-9, `${opening} ${picket} ${code}: ${p.gap}`);
    near(p.left[0], p.gap); near(opening - p.left.at(-1) - picket, p.gap, 1e-9, 'last gap');
    p.left.slice(1).forEach((x, i) => near(x - p.left[i] - picket, p.gap));
    if (p.n > 1) assert.ok((opening - (p.n - 1) * picket) / p.n > BALL[code] - 1 / 8, 'one fewer would not do');
  }
  assert.equal(pickets({ opening: 72, count: 12 }).ok, false);
});

test('roof pitch agrees with the rafter calculator', () => {
  for (const rise of [3, 6, 7.25, 12]) near(pitch({ rise }).angle, rafters({ span: 288, pitch: rise }).angle);
  near(pitch({ rise: 12, run: 24 }).per12, 6); near(pitch({ rise: 12 }).percent, 100); near(pitch({ rise: 9 }).perFoot, 15);
});

test('every sixteenth is named by its own line', () => {
  assert.match(explain(7), /whole inches.*the 7/); assert.match(explain(7.5), /half/); assert.match(explain(7.75), /third/);
  assert.match(explain(7.625), /fifth after the 7/); assert.match(explain(7.6875), /number 11/);
});
