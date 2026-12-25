// Drawings, as flat lists of shapes on a W-wide canvas. The page renders them as SVG, the job sheet as PDF.
import { fmt, feet } from './inches.js';

const poly = (cls, ...pts) => ({ cls, pts });
const text = (x, y, s, cls = 'num', align = 'center') => ({ cls, x, y, s, align });

function dimension(out, [x1, y1], [x2, y2], label, { side = -1, cls = 'num' } = {}) {
  const upright = x1 === x2;
  out.push(poly('dim', [x1, y1], [x2, y2]));
  for (const [x, y] of [[x1, y1], [x2, y2]]) out.push(poly('dim', upright ? [x - 7, y] : [x, y - 7], upright ? [x + 7, y] : [x, y + 7]));
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  if (label) out.push(upright ? text(mx + side * 10, my + 8, label, cls, side < 0 ? 'right' : 'left') : text(mx, my + (side < 0 ? -10 : 28), label, cls));
}

export function stairView(s, W = 600, maxH = 470) {
  const pad = { l: 26, r: 14, t: 18, b: 58 };
  const deck = Math.max(14, s.totalRun * 0.16);
  const u = Math.min((W - pad.l - pad.r) / (s.totalRun + deck + 2), (maxH - pad.t - pad.b) / s.rise);
  const H = Math.round(s.rise * u + pad.t + pad.b);
  const left = (W - (s.totalRun + deck + 2) * u + pad.l - pad.r) / 2 + 2 * u;
  const P = ([x, y]) => [left + x * u, pad.t + (s.rise - y) * u];
  const box = (cls, x1, y1, x2, y2) => poly(cls, P([x1, y1]), P([x2, y1]), P([x2, y2]), P([x1, y2]));
  const out = [];
  const end = s.totalRun + deck;

  out.push(box('frame', s.totalRun, Math.max(0, s.rise - s.topDrop - s.bearing - 1), s.totalRun + 1.5, s.rise - s.tread));
  out.push(box('board', s.totalRun - (s.top === 'level' ? 0 : 1), s.rise - s.tread, end, s.rise));
  out.push(poly('stringer', ...s.pts.map(P)));
  for (let i = 0; i < s.t; i++) out.push(box('board', i * s.run - 1, (i + 1) * s.r - s.tread, (i + 1) * s.run, (i + 1) * s.r));
  const [gx, gy] = P([-2, 0]);
  out.push(poly('ground', [gx - 12, gy], [P([end, 0])[0], gy]));

  // Total rise hangs in the empty corner above the steps
  const rx = P([0, 0])[0] + 4, topY = P([0, s.rise])[1];
  out.push(poly('guide', [rx - 12, topY], [P([s.totalRun - 2, 0])[0], topY]));
  dimension(out, [rx, topY], [rx, P([0, s.r])[1] - 6], '');
  out.push(text(rx + 14, topY + 34, feet(s.rise), 'num', 'left'), text(rx + 14, topY + 58, 'total rise', 'lbl', 'left'));
  dimension(out, [P([0, 0])[0], gy + 20], [P([s.totalRun, 0])[0], gy + 20], '');
  out.push(text((P([0, 0])[0] + P([s.totalRun, 0])[0]) / 2, gy + 48, `${feet(s.totalRun)} total run`, 'num'));
  if (s.t > 2 && s.run * u > 84) {                                   // label one step when it is big enough to read
    const [x, y] = P([s.run, s.r * 2]);
    out.push(text(x - 14, y + s.r * u / 2 + 6, fmt(s.r), 'num', 'right'), text(x + s.run * u / 2 - 4, y - 10, fmt(s.run), 'num'));
  }
  return { w: W, h: H, items: out };
}

// The board lying flat with a tape hooked on mark 1. Fixed scale, so long boards scroll.
export function boardView(s, u = 9) {
  const x0 = Math.min(-4, -s.first) - 2 + s.first;                  // left edge of the drawing, from the toe
  const right = s.first + s.marks.at(-1) + 5;
  const top = 74, W = Math.round((right - x0) * u), H = Math.round(top + s.W * u + 14);
  const P = ([X, D]) => [(X - x0) * u, top + D * u];
  const out = [];
  out.push(poly('stringer', P([x0 + 1, 0]), P([right - 1, 0]), P([right - 1, s.W]), P([x0 + 1, s.W])));
  const nose = i => [s.first + s.marks[i], 0];
  const inner = i => s.boardPts[2 + i * 2];
  const seat = inner(s.t - 1), foot = s.boardPts[1 + s.t * 2], toe = s.boardPts[0], heel = s.boardPts.at(-1);
  for (let i = 0; i < s.t; i++) out.push(poly('waste', P(nose(i)), P(inner(i)), P(nose(i + 1))));
  out.push(poly('waste', P([x0 + 1, 0]), P(nose(0)), P(toe), P(heel), P([x0 + 1, s.W])));
  out.push(poly('waste', P(nose(s.t)), P(seat), P(foot), P([right - 1, s.W]), P([right - 1, 0])));
  out.push(poly('guide', P(nose(s.t)), P(seat)));                    // the last riser line, before the top cut
  out.push(poly('cut', ...[heel, ...s.boardPts.slice(0, 2 + s.t * 2)].map(P)));
  // tape
  const t0 = P([s.first, 0])[0];
  out.push(poly('tape', [t0, top - 34], [W, top - 34], [W, top - 4], [t0, top - 4]));
  for (let i = 0; i <= (right - s.first) * 2; i++) {
    const x = t0 + i * u / 2;
    out.push(poly('tick', [x, top - 4], [x, top - (i % 2 ? 9 : 14)]));
    if (i % 4 === 0 && i && s.marks.every(m => Math.abs(m - i / 2) > 1.4)) out.push(text(x, top - 17, String(i / 2), (i / 2) % 16 ? 'tapenum' : 'tapenum red'));
  }
  s.marks.forEach(m => {
    const x = t0 + m * u;
    out.push(poly('mark', [x, top - 34], [x, top + 10]));
    out.push(text(x, top - 42, fmt(m), 'num'));
  });
  return { w: W, h: H, items: out, P };
}

// A rafter lying flat, ridge end on the left, measured along its top edge
export function rafterBoard(f, u = 9) {
  const x0 = -5, right = f.need + 5, top = 86;
  const W = Math.round((right - x0) * u), H = Math.round(top + f.d * u + 14);
  const P = ([X, D]) => [(X - x0) * u, top + D * u];
  const lean = f.d * f.tan;
  const out = [poly('stringer', P([x0 + 1, 0]), P([right - 1, 0]), P([right - 1, f.d]), P([x0 + 1, f.d]))];
  out.push(poly('waste ridge', P([x0 + 1, 0]), P([0, 0]), P([lean, f.d]), P([x0 + 1, f.d])));
  out.push(poly('waste mouth', P(f.heel), P(f.corner), P(f.inner)));
  out.push(poly('waste tail', P([f.edge, 0]), P([right - 1, 0]), P([right - 1, f.d]), P([f.edge + lean, f.d])));
  out.push(poly('cut ridge', P([0, 0]), P([lean, f.d])));
  out.push(poly('guide', P([f.line, 0]), P(f.corner)));
  out.push(poly('cut mouth', P(f.heel), P(f.corner), P(f.inner)));
  out.push(poly('cut tail', P([f.edge, 0]), P([f.edge + lean, f.d])));
  for (const [X, y] of [[f.line, top - 18], [f.edge, top - 52]]) {
    out.push(poly('dim', [P([0, 0])[0], y], [P([X, 0])[0], y]), poly('dim', [P([0, 0])[0], y - 7], [P([0, 0])[0], y + 7]), poly('dim', [P([X, 0])[0], y - 7], [P([X, 0])[0], y + 7]));
    out.push(text(P([X, 0])[0] - 8, y - 8, feet(X), 'num', 'right'));
  }
  return { w: W, h: H, items: out, P };
}

export function railView(p, W = 600) {
  const post = 3.5, u = Math.min((W - 24) / (p.opening + post * 2), 380 / (p.height + 9));
  const left = (W - p.opening * u) / 2, top = 14, high = p.height + 7;
  const P = ([x, y]) => [left + x * u, top + (high - y) * u];
  const box = (cls, x1, y1, x2, y2) => poly(cls, P([x1, y1]), P([x2, y1]), P([x2, y2]), P([x1, y2]));
  const out = [box('board', 0, 2, p.opening, 5.5), box('board', 0, p.height - 1.5, p.opening, p.height + 2)];
  for (const x of p.left) out.push(box('stringer bar', x, 2, x + p.picket, p.height + 2));
  out.push(box('board', -0.5, p.height + 2, p.opening + 0.5, p.height + 3.2), box('frame', -post, 0, 0, high), box('frame', p.opening, 0, p.opening + post, high));
  const y = P([0, 0])[1];
  out.push(poly('ground', [P([-post, 0])[0] - 8, y], [P([p.opening + post, 0])[0] + 8, y]));
  dimension(out, [P([0, 0])[0], y + 20], [P([p.gap, 0])[0], y + 20], '');
  out.push(text(P([0, 0])[0], y + 50, `${fmt(p.gap)} gap`, 'num', 'left'), text(P([p.opening, 0])[0], y + 50, `${feet(p.opening)} opening`, 'num', 'right'));
  return { w: W, h: Math.round(y + 62), items: out, P };
}

// The printed strip lying on the board, sheet by sheet
export function stripView(s, W = 600) {
  const pages = Math.ceil((s.need + 0.3) / 10), pad = 3;
  const u = (W - 8) / (pages * 10 + pad * 2);
  const P = ([X, D]) => [4 + (X + 0.25 + pad) * u, 12 + D * u];
  const box = (cls, x1, y1, x2, y2) => poly(cls, P([x1, y1]), P([x2, y1]), P([x2, y2]), P([x1, y2]));
  const out = [box('stringer', -0.25 - pad, 0, pages * 10 - 0.25 + pad, s.W)];
  for (let k = 0; k < pages; k++) out.push(box('sheet', k * 10 - 0.25, 0, k * 10 + 9.75, 7.1));
  out.push(poly('cut', ...[s.boardPts.at(-1), ...s.boardPts.slice(0, 2 + s.t * 2)].map(P)));
  return { w: W, h: Math.round(s.W * u + 24), items: out, pages };
}

export function roofView(f, W = 600) {
  const pad = { l: 16, r: 20, t: 46, b: 64 };
  const drop = f.overhang * f.tan;                                   // tail hangs below the plate
  const low = Math.max(drop + 1, 14);
  const wide = f.run + f.ridge + f.overhang + 4;
  const u = (W - pad.l - pad.r) / wide;
  const H = Math.round((f.ridgeTop + low) * u + pad.t + pad.b);
  const P = ([x, y]) => [pad.l + (x + f.ridge) * u, pad.t + (f.ridgeTop - y) * u];   // x from the ridge face, y above the plate
  const world = ([X, D]) => [X * f.cos - D * f.sin, f.ridgeTop - X * f.sin - D * f.cos];
  const box = (cls, x1, y1, x2, y2) => poly(cls, P([x1, y1]), P([x2, y1]), P([x2, y2]), P([x1, y2]));
  const out = [];
  out.push(box('frame', f.run - f.seat, -low, f.run, -1.5), box('board', f.run - f.seat, -1.5, f.run, 0));
  out.push(box('frame', -f.ridge, f.ridgeTop - f.d - 2, 0, f.ridgeTop));
  out.push(poly('stringer', ...f.outline.map(world).map(P)));
  const [ax, ay] = P(world([0, 0])), [bx, by] = P(world([f.line, 0]));
  const off = 16;
  const A = [ax + f.sin * off, ay - f.cos * off], B = [bx + f.sin * off, by - f.cos * off];
  out.push(poly('dim', A, B), poly('dim', [A[0] - f.sin * 8, A[1] + f.cos * 8], [A[0] + f.sin * 8, A[1] - f.cos * 8]), poly('dim', [B[0] - f.sin * 8, B[1] + f.cos * 8], [B[0] + f.sin * 8, B[1] - f.cos * 8]));
  out.push(text((A[0] + B[0]) / 2 + 14, (A[1] + B[1]) / 2 - 10, feet(f.line), 'num', 'left'));
  const base = P([0, -low])[1] + 20;
  dimension(out, [P([0, 0])[0], base], [P([f.run, 0])[0], base], feet(f.run) + ' run', { side: 1 });
  return { w: W, h: H, items: out };
}

// Close-up of the birdsmouth, as it lies on the board
export function birdsmouthView(f, W = 600) {
  const span = Math.max(16, f.d * 2.2), u = (W - 24) / span;
  const x0 = f.corner[0] - span / 2, top = 40;
  const P = ([X, D]) => [12 + (X - x0) * u, top + D * u];
  const H = Math.round(top + f.d * u + 56);
  const out = [poly('stringer', P([x0, 0]), P([x0 + span, 0]), P([x0 + span, f.d]), P([x0, f.d]))];
  out.push(poly('waste', P(f.heel), P(f.corner), P(f.inner)));
  out.push(poly('guide', P([f.line, 0]), P(f.corner)));
  out.push(poly('cut', P(f.heel), P(f.corner), P(f.inner)));
  const [lx, ly] = P([f.line, 0]);
  out.push(poly('mark', [lx, ly - 14], [lx, ly + 8]), text(lx, ly - 20, `${feet(f.line)} from the ridge cut`, 'num'));
  const mid = (a, b) => P([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  const seat = mid(f.corner, f.inner), heel = mid(f.corner, f.heel);
  out.push(text(seat[0] - 6, seat[1] - 14, `Seat ${fmt(f.seat)}`, 'num', 'right'));
  out.push(text(heel[0] + 14, heel[1] + 8, `Heel ${fmt(f.heelCut)}`, 'num', 'left'));
  return { w: W, h: H, items: out };
}

export function wallView(b, W = 600) {
  const u = Math.min((W - 24) / b.wall, 420 / b.height);
  const left = (W - b.wall * u) / 2, top = 12;
  const P = ([x, y]) => [left + x * u, top + (b.height - y) * u];
  const box = (cls, x1, y1, x2, y2) => poly(cls, P([x1, y1]), P([x2, y1]), P([x2, y2]), P([x1, y2]));
  const H = Math.round(b.height * u + top + 66);
  const out = [box('wall', 0, 0, b.wall, b.height)];
  if (b.base) out.push(box('board', 0, 0, b.wall, b.base));
  if (b.rail) out.push(box('board', 0, b.height - b.rail, b.wall, b.height));
  for (const x of b.left) out.push(box('board bar', x, b.base, x + b.batten, b.height - b.rail));
  const y = P([0, 0])[1] + 18;
  const g = b.ends ? b.left[0] + b.batten : 0;
  dimension(out, [P([g, 0])[0], y], [P([g + b.gap, 0])[0], y], '');
  out.push(text(Math.max(left, P([g, 0])[0]), y + 30, `${fmt(b.gap)} gap`, 'num', 'left'));
  out.push(text(left + b.wall * u, y + 30, `${feet(b.wall)} wall`, 'num', 'right'));
  return { w: W, h: H, items: out };
}

// The triangle you measure with a level: 12 across, the pitch up
export function pitchView(p, W = 600) {
  const u = Math.min(420 / 12, 340 / Math.max(1, p.per12)), base = 12 * u, up = p.per12 * u, left = (W - base) / 2 - 20, top = 46, y = top + up;
  const a = [left, y], b = [left + base, y], c = [left + base, top], t = p.slope, k = 34, len = Math.hypot(1, t), d = 24;   // d: rafter depth in the drawing
  const out = [poly('stringer', [a[0] - k, a[1] + k * t], [c[0] + k, c[1] - k * t], [c[0] + k + t / len * d * -1, c[1] - k * t - d / len], [a[0] - k + t / len * d * -1, a[1] + k * t - d / len])];
  out.push(poly('board', [a[0] - 6, y], [b[0] + 18, y], [b[0] + 18, y + 22], [a[0] - 6, y + 22]));                       // the level
  out.push({ cls: 'sheet', pts: [[left + base / 2 - 26, y + 5], [left + base / 2 + 26, y + 5], [left + base / 2 + 26, y + 17], [left + base / 2 - 26, y + 17]] });
  dimension(out, [a[0], y + 46], [b[0], y + 46], '');
  out.push(text((a[0] + b[0]) / 2, y + 76, '12 in along a level', 'num'));
  dimension(out, [b[0] + 34, y], [b[0] + 34, c[1]], '');
  out.push(text(b[0] + 48, (y + c[1]) / 2 + 8, `${fmt(p.per12)} in`, 'num', 'left'));
  out.push(text(a[0] + 74, y - 12, `${p.angle.toFixed(1)}°`, 'num', 'left'));
  return { w: W, h: Math.round(y + 88), items: out };
}

const AREAS = new Set(['frame', 'board', 'stringer', 'waste', 'tape', 'wall', 'sheet', 'square']);
const isArea = cls => AREAS.has(cls.split(' ')[0]);
const r1 = v => Math.round(v * 10) / 10;

export function svg({ w, h, items }, label, cls = '') {
  const body = items.map(i => {
    if (i.s !== undefined) return `<text x="${r1(i.x)}" y="${r1(i.y)}" class="${i.cls}"${{ left: '', center: ' text-anchor="middle"', right: ' text-anchor="end"' }[i.align]}>${i.s.replace(/\d+\/\d+/g, '<tspan class="f">$&</tspan>')}</text>`;
    const d = i.pts.map(p => p.map(r1).join(' ')).join('L');
    return `<path class="${i.cls}" d="M${d}${isArea(i.cls) ? 'Z' : ''}"/>`;
  }).join('');
  return `<svg class="view ${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>`;
}

// Same shapes in grays, fitted to `width` inches at (x, y). Returns the height used.
export function toPdf(p, view, x, y, width) {
  const k = width / view.w;
  const look = {
    frame: { fill: 0.8, weight: 0.5 }, board: { fill: 1, weight: 0.7 }, stringer: { fill: 0.92, weight: 1.1 }, wall: { fill: 0.96, weight: 0.6 },
    waste: { fill: 1, weight: 0 }, ground: { weight: 2.2 }, dim: { weight: 0.6 }, guide: { weight: 0.5, dash: [3, 3] }, cut: { weight: 1.4 }, mark: { weight: 0.8 },
  };
  for (const i of view.items) {
    if (i.s !== undefined) p.text(x + i.x * k, y + i.y * k, i.s, { size: (i.cls === 'lbl' ? 18 : 22) * k * 72, bold: i.cls !== 'lbl', align: i.align });
    else p.poly(i.pts.map(([a, b]) => [x + a * k, y + b * k]), { ...look[i.cls.split(' ')[0]], open: !isArea(i.cls) });
  }
  return view.h * k;
}
