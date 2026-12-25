// What each job looks like in 3D, as a flat list of boards. Inches, y up.
//   box:   [x1, y1, z1, x2, y2, z2]
//   prism: an outline in x and y, from z1 to z2
// `fit` is what the camera frames, `lines` are the measured lengths shown on it.
import { fmt, feet } from '../lib/inches.js';

const box = (key, look, ...b) => ({ key, look, box: b });
const prism = (key, look, pts, z1, z2) => ({ key, look, prism: pts, z1, z2 });

export function stairParts(s) {
  const out = [], half = s.width / 2, over = 0.75;
  const deck = Math.min(60, Math.max(34, s.rise * 0.8)), side = half + 12;
  const x0 = s.totalRun, x1 = x0 + deck, top = s.rise, under = top - s.tread;

  const pieces = s.t ? s.count : 0;
  for (let i = 0; i < pieces; i++) {
    const z = -half + 0.75 + (s.width - 3) * i / (pieces - 1);
    out.push(prism(`stringer${i}`, 'pine', s.pts, z, z + 1.5));
  }
  for (let i = 0; i < s.t; i++) {
    const y = (i + 1) * s.r, x = i * s.run - 1, w = (s.run + 1 - 0.25) / 2;
    out.push(box(`tread${i}a`, 'deck', x, y - s.tread, -half - over, x + w, y, half + over));
    out.push(box(`tread${i}b`, 'deck', x + w + 0.25, y - s.tread, -half - over, x + s.run + 1, y, half + over));
  }

  // The deck it leads to
  const edge = s.top === 'level' ? x0 + 0.15 : x0 - 1;
  for (let x = edge, i = 0; x < x1 - 1; x += 5.65, i++) out.push(box(`plank${i}`, 'deck', x, under, -side, Math.min(x + 5.5, x1), top, side));
  const joist = Math.min(9.25, Math.max(3.5, under - 1));
  const low = Math.max(0, Math.min(under - joist, top - s.topDrop - s.bearing - 1));
  out.push(box('rim', 'frame', x0, Math.max(0, under - joist), -side, x0 + 1.5, under, side));
  if (s.t && low < under - joist) out.push(box('hanger', 'frame', x0, low, -half - 1, x0 + 1.5, under - joist, half + 1));
  for (let i = 0; i < 4; i++) { const z = -side + (side * 2 - 1.5) * i / 3; out.push(box(`joist${i}`, 'frame', x0 + 1.5, Math.max(0, under - joist), z, x1, under, z + 1.5)); }
  for (const [i, z] of [-side + 3, side - 6.5].entries()) if (under - joist > 2) out.push(box(`post${i}`, 'frame', x0 + 3, 0, z, x0 + 6.5, under - joist, z + 3.5));

  const lx = -6, lz = half + 4;
  return {
    parts: out, fit: [-8, 0, -side, x0 + deck * 0.55, top + 2, side],
    lines: [
      { a: [lx, 0, lz], b: [lx, top, lz], text: feet(s.rise), ...(s.totalRun > 60 ? { side: 'inside', at: 0.82 } : { side: 'left' }), guide: [[lx, top, lz], [x0 - 1, top, lz]] },
      ...(s.t ? [{ a: [0, 0.2, lz + 5], b: [x0, 0.2, lz + 5], text: feet(s.totalRun), side: 'below' }] : []),
    ],
  };
}

export function roofParts(f) {
  const out = [];
  const long = Math.min(f.length || 96, Math.max(96, f.span * 0.6)), every = f.spacing, wall = 30;   // a short roof reads better than a true one
  const X = ([x, d]) => [f.ridge / 2 + x * f.cos - d * f.sin, f.ridgeTop - x * f.sin - d * f.cos];
  const right = f.outline.map(X), left = right.map(([x, y]) => [-x, y]).reverse();
  const zs = [];
  for (let z = -long / 2; z < long / 2 - 1.5; z += every) zs.push(z);
  zs.push(long / 2 - 1.5);
  for (const [i, z] of zs.entries()) out.push(prism(`r${i}`, 'pine', right, z, z + 1.5), prism(`l${i}`, 'pine', left, z, z + 1.5));
  if (f.ridge) out.push(box('ridge', 'deck', -f.ridge / 2, f.ridgeTop - f.d - 1.5, -long / 2 - 2, f.ridge / 2, f.ridgeTop, long / 2 + 2));
  const o = f.span / 2;
  for (const [k, a, b] of [['w1', o - 3.5, o], ['w2', -o, -o + 3.5]]) {
    out.push(box(`${k}p1`, 'frame', a, -1.5, -long / 2, b, 0, long / 2), box(`${k}p2`, 'frame', a, -3, -long / 2, b, -1.5, long / 2));
    for (const [i, z] of zs.entries()) out.push(box(`${k}s${i}`, 'frame', a, -wall, z, b, -3, z + 1.5));
    out.push(box(`${k}b`, 'frame', a, -wall - 1.5, -long / 2, b, -wall, long / 2));
  }
  const e = f.overhang + o, front = long / 2 + 3;
  return {
    parts: out, ground: -wall - 1.5, fit: [-e, -wall, -long / 2, e, f.ridgeTop, long / 2],
    lines: [
      { a: [f.ridge / 2 + 4 * f.sin, f.ridgeTop + 4 * f.cos, front], b: [f.ridge / 2 + f.line * f.cos + 4 * f.sin, f.ridgeTop - f.line * f.sin + 4 * f.cos, front], text: feet(f.line), side: 'corner', at: 0.3 },
      { a: [-o, -wall + 6, front], b: [o, -wall + 6, front], text: feet(f.span), side: 'below' },
    ],
  };
}

export function wallParts(b) {
  const out = [], w = b.wall / 2, y1 = b.base, y2 = b.height - b.rail, tall = b.height + 160, wide = w + 240;
  out.push(box('wall', 'plaster', -wide, 0, -4, wide, tall, 0));
  for (let i = 0; i < 16; i++) out.push(box(`f${i}`, 'deck', -wide, -1, i * 5.1, wide, -0.02, i * 5.1 + 5));
  if (b.base) out.push(box('base', 'paint', -w, 0, 0, w, b.base, 0.75));
  if (b.rail) out.push(box('rail', 'paint', -w, y2, 0, w, b.height, 0.9));
  out.push(box('back', 'paintback', -w, 0, 0, w, b.height, 0.12));
  for (const [i, x] of b.left.entries()) out.push(box(`b${i}`, 'paint', x - w, y1, 0, x - w + b.batten, y2, 0.75));
  const g = b.ends ? b.left[0] + b.batten : 0, y = b.height + 5;
  return {
    parts: out, ground: -1, fit: [-w, -2, 0, w, b.height + 12, 4],
    lines: [
      { a: [g - w, y, 1], b: [g - w + b.gap, y, 1], text: fmt(b.gap), side: 'above' },
      { a: [-w, 1, 9], b: [w, 1, 9], text: feet(b.wall), side: 'below' },
    ],
  };
}

export function railParts(p) {
  const out = [], w = p.opening / 2, low = 3.5, top = low + p.height;
  for (const [k, x] of [['p1', -w - 3.5], ['p2', w]]) out.push(box(k, 'frame', x, 0, -1.75, x + 3.5, top + 6, 1.75), box(k + 'c', 'deck', x - 0.5, top + 6, -2.25, x + 4, top + 7, 2.25));
  out.push(box('low', 'pine', -w, low, -0.75, w, low + 3.5, 0.75), box('high', 'pine', -w, top - 3.5, -0.75, w, top, 0.75), box('cap', 'deck', -w, top, -2.75, w, top + 1, 2.75));
  for (const [i, x] of p.left.entries()) out.push(box(`b${i}`, 'pine', x - w, low, 0.75, x - w + p.picket, top, 0.75 + Math.min(1.5, p.picket)));
  for (let i = 0; i < 4; i++) out.push(box(`f${i}`, 'deck', -w - 14, -1, -11.2 + i * 5.65, w + 14, 0, -5.7 + i * 5.65));
  return {
    parts: out, ground: -1, fit: [-w - 5, 0, -6, w + 5, top + 12, 6],
    lines: [
      { a: [-w, top + 9, 0], b: [-w + p.gap, top + 9, 0], text: fmt(p.gap), side: 'above' },
      { a: [-w, 1, 9], b: [w, 1, 9], text: feet(p.opening), side: 'below' },
    ],
  };
}
