// The drawing on each step: the same board as on the site, zoomed to the part being worked on.
import { boardView, rafterBoard, wallView, railView, roofView, svg } from '../lib/views.js';
import { fmt } from '../lib/inches.js';

const crop = (view, x, w, cls) => svg(view, '', cls).replace(/viewBox="\S+ \S+ \S+ \S+" width="\S+" height="\S+"/, `viewBox="${Math.min(x, view.w - w).toFixed(1)} 0 ${Math.min(w, view.w).toFixed(1)} ${view.h}"`);

// The board you buy, with every piece that comes out of it
function plan(r) {
  const long = r.buy ? r.buy.length : r.need + 6, deep = r.W || r.d, u = 576 / long;
  const outline = r.boardPts || r.outline, items = [{ cls: 'waste', pts: [[0, 0], [long, 0], [long, deep], [0, deep]] }];
  for (let k = 0; k < (r.buy?.per || 1); k++) items.push({ cls: 'stringer', pts: outline.map(([x, d]) => [x + 0.5 + k * (r.need + 1), d]) });
  const H = Math.round(deep * u + 60);
  return svg({ w: 600, h: H, items: items.map(i => ({ ...i, pts: i.pts.map(([x, d]) => [12 + x * u, 30 + d * u]) })) }, '', 'plan');
}

// A crowned board, bowed far more than any real one so you can see it
function crown() {
  const bow = Array.from({ length: 25 }, (_, i) => [20 + i * 560 / 24, 78 - Math.sin(i / 24 * Math.PI) * 40]);
  return svg({ w: 600, h: 190, items: [
    { cls: 'stringer', pts: [...bow, ...bow.map(([x, y]) => [x, y + 78]).reverse()] }, { cls: 'guide', pts: [[20, 78], [580, 78]] },
    { cls: 'mark now', pts: [[300, 38], [300, 78]] },
  ] }, '');
}

// A framing square with its corner in notch i. The long leg lies on the tread, the short one on the riser.
function square(s, i, P) {
  const inner = s.boardPts[2 + i * 2], a = [s.first + s.marks[i], 0], b = [s.first + s.marks[i + 1], 0];
  const to = (p, q) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; };
  const u = to(inner, a), v = to(inner, b), at = (x, y) => P([inner[0] + u[0] * x + v[0] * y, inner[1] + u[1] * x + v[1] * y]);
  const [ax, ay] = P(a), [bx] = P(b);
  return [
    { cls: 'square', pts: [at(0, 0), at(24, 0), at(24, 2), at(1.5, 2), at(1.5, 16), at(0, 16)] },
    { cls: 'num', x: ax - 6, y: ay + 34, s: fmt(s.run), align: 'right' },
    { cls: 'num', x: bx + 12, y: ay + 34, s: fmt(s.r), align: 'left' },
  ];
}

export function picture(type, r, see) {
  if (see === 'plan') return plan(r);
  if (see === 'crown') return crown();
  if (type === 'stairs') {
    if (r.t < 1) return '';
    const view = boardView(r), i = r.t > 1 ? 1 : 0, [x1] = view.P([r.first, 0]), [end] = view.P([r.first + r.marks.at(-1), 0]);
    const wide = 330;
    if (see === 'marks') return svg(view, '', 'fixed see-marks');
    if (see === 'steps' || see === 'cut') return svg(view, '', `fixed see-${see}`);
    if (see === 'one') {
      const y = view.P([0, 0])[1] + 26, x0 = view.items[0].pts[0][0];
      return crop({ ...view, items: [...view.items, { cls: 'dim', pts: [[x0, y], [x1, y]] }, { cls: 'dim', pts: [[x1, y - 8], [x1, y + 8]] }, { cls: 'dim', pts: [[x0, y - 8], [x0, y + 8]] }] }, 0, wide, 'see-one');
    }
    if (see === 'square') return crop({ ...view, items: [...view.items.filter(i => /stringer|mark/.test(i.cls)), ...square(r, i, view.P)] }, view.P([r.first + r.marks[i], 0])[0] - 110, wide, 'see-square');
    if (see === 'bottom') return crop(view, 0, wide, 'see-bottom');
    return crop(view, end - wide * 0.6, wide, 'see-top');
  }
  if (type === 'rafters') {
    if (see === 'roof') return svg(roofView(r), '');
    const view = rafterBoard(r), at = X => view.P([X, 0])[0];
    if (see === 'line') return svg(view, '', 'fixed see-line');
    return crop(view, { ridge: 0, mouth: at(r.line) - 170, tail: at(r.edge) - 190 }[see], 330, `see-${see}`);
  }
  return svg(type === 'battens' ? wallView(r) : railView(r), '');
}
