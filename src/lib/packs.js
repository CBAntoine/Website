// The printable packs: a job sheet, then the cut lines drawn at 1:1.
import { pdf, textWidth } from './pdf.js';
import { fmt, feet } from './inches.js';
import { CODES } from './stairs.js';
import { stairView, roofView, wallView, railView, toPdf } from './views.js';

export const PAPER = { letter: [8.5, 11], a4: [210 / 25.4, 297 / 25.4] };
const SITE = 'markandcut.netlify.app';

// o.paper: letter or a4. o.grow: 6 / what the 6 in. line measured, to cancel out a printer that shrinks the page.

function sheet(doc, [w, h], title, sub) {
  const p = doc.page(w, h);
  p.text(0.6, 0.85, title, { size: 20, bold: true });
  p.text(0.6, 1.12, sub, { size: 11 });
  p.text(0.6, h - 0.45, `Mark & Cut, ${SITE}`, { size: 8, gray: 0.35 });
  p.text(w - 0.6, h - 0.45, 'Check every number against your site and your local code before you cut.', { size: 8, gray: 0.35, align: 'right' });
  return p;
}

function rows(p, x, y, width, title, list, { size = 10, lead = 0.215 } = {}) {
  p.text(x, y, title, { size: 11.5, bold: true });
  p.line(x, y + 0.07, x + width, y + 0.07, { weight: 0.8 });
  y += 0.27;
  for (const [a, b] of list) {
    p.text(x, y, a, { size });
    p.text(x + width, y, b, { size, bold: true, align: 'right' });
    y += lead;
  }
  return y + 0.16;
}

function wrap(p, x, y, width, s, { size = 10, lead = 0.19, bold } = {}) {
  let line = '';
  for (const word of s.split(' ')) {
    if (textWidth(line + word, size, bold) > width) { p.text(x, y, line.trim(), { size, bold }); y += lead; line = ''; }
    line += word + ' ';
  }
  p.text(x, y, line.trim(), { size, bold });
  return y + lead;
}

function sixInches(p, x, y, grow) {
  p.line(x, y, x + 6 * grow, y, { weight: 0.9 });
  for (let i = 0; i <= 6; i++) p.line(x + i * grow, y - (i % 6 ? 0.06 : 0.12), x + i * grow, y + (i % 6 ? 0.06 : 0.12), { weight: 0.9 });
  p.text(x, y + 0.27, 'This line must measure exactly 6 in. If it doesn\'t, print again at 100% or "Actual size".', { size: 8.5 });
}

// One landscape page of a board, 10 in. at a time, with the board edge along the fold line.
// from: board position at the left of the page. zero: board position the ruler counts from.
function boardPage(doc, paper, grow, { from, zero, title, fold, draw, left, right }) {
  const [h, w] = paper;
  const x0 = (w - 10) / 2, y0 = 0.62, depth = h - y0 - 0.78;
  const p = doc.page(w, h);
  const P = ([X, D]) => [x0 + (X - from) * grow, y0 + D * grow];
  p.text(x0, 0.4, title, { size: 11, bold: true });
  p.text(x0 + 10, 0.4, fold, { size: 9, align: 'right' });
  p.clip(x0, y0 - 0.02, 10, depth + 0.02, () => draw(p, P, x0));
  p.line(x0 - 0.3, y0, x0 + 10.3, y0, { weight: 1.6 });
  for (const [x, label] of [[x0, left], [x0 + 10, right]]) {
    if (!label) continue;
    p.line(x, y0, x, y0 + depth, { weight: 0.6, dash: [5, 4], gray: 0.4 });
    p.text(x + (x === x0 ? -0.1 : 0.2), y0 + depth / 2, label, { size: 8.5, align: 'center', turn: true });
  }
  if (zero !== undefined) {
    const a = Math.ceil((from - zero) * 2), b = Math.floor((from + 10 / grow - zero) * 2);
    for (let i = Math.max(0, a); i <= b; i++) {
      const [x] = P([zero + i / 2, 0]);
      p.line(x, y0, x, y0 + (i % 2 ? 0.08 : 0.14), { weight: 0.7 });
      if (i % 2 === 0) p.text(x, y0 + 0.26, String(i / 2), { size: 7.5, align: 'center' });
    }
  }
  sixInches(p, x0, h - 0.52, grow);
  p.text(x0 + 10, h - 0.25, SITE, { size: 8.5, align: 'right', gray: 0.35 });
  return p;
}

export function stairPack(s, { paper = 'letter', grow = 1 } = {}) {
  const size = PAPER[paper];
  const [w, h] = size;
  const doc = pdf(`Stringer for a ${feet(s.rise)} rise`);

  // Job sheet
  let p = sheet(doc, size, 'Stringer job sheet', `${feet(s.rise)} total rise: ${s.n} risers at ${fmt(s.r)} in, ${s.t} ${s.t === 1 ? 'tread' : 'treads'} at ${fmt(s.run)} in run.`);
  const view = stairView(s, 600, 360);
  const vw = Math.min(5.4, 3.1 * view.w / view.h);
  let y = 1.3 + toPdf(p, view, (w - vw) / 2, 1.3, vw) + 0.3;
  const col = (w - 1.6) / 2, x2 = 1 + col;
  const many = s.marks.length > 14;
  const y1 = rows(p, 0.6, y, col, 'Marks along the notched edge', s.marks.map((m, i) => [`Mark ${i + 1}${i === s.t ? ' (top cut)' : ''}`, `${fmt(m)} in`]), many ? { size: 9, lead: 0.18 } : {});
  let y2 = rows(p, x2, y, col, 'Set the square', [
    ['Riser (tongue)', `${fmt(s.r)} in`], ['Run (blade)', `${fmt(s.run)} in`],
    ['First riser on the board', `${fmt(s.bottomRiser)} in`], ['Mark 1 from the end of the board', `${fmt(Math.ceil(s.first * 2) / 2 + 0.5)} in or more`],
  ]);
  y2 = rows(p, x2, y2, col, 'Hang it', [
    ['Deck surface to top of stringer', `${fmt(s.topDrop)} in`], ['Height of the top cut', `${fmt(s.bearing)} in`], ['Wood left behind the notches', `${fmt(s.throat)} in`],
  ]);
  y2 = rows(p, x2, y2, col, 'Buy', shopping(s));
  const failed = s.checks.filter(c => !c.ok);
  if (failed.length) y2 = wrap(p, x2, y2, col, `Ask your building office about: ${failed.map(c => CHECK_NAMES[c.id]).join(', ')}. This is outside the usual limit (${CODES[s.code].name}).`, { bold: true });

  y = Math.max(y1, y2) + 0.05;
  if (y < h - 2.6) {
    p.text(0.6, y, 'Lay it out', { size: 11.5, bold: true });
    p.line(0.6, y + 0.07, w - 0.6, y + 0.07, { weight: 0.8 });
    y += 0.27;
    for (const [i, t] of [
      'Sight down the board, find the high edge (the crown) and notch that edge.',
      'Hook the tape on mark 1 and tick every mark without moving it.',
      'Join neighbouring marks with the template, or with a square held at the riser and run above.',
      `At mark 1 the first riser is only ${fmt(s.bottomRiser)} in. The tread makes up the rest.`,
      'Stop the saw at the corners and finish them with a handsaw.',
      'Test the first stringer in place with a scrap of tread, then use it to mark the others.',
    ].entries()) { p.text(0.6, y, `${i + 1}.`, { size: 9.5, bold: true }); y = wrap(p, 0.82, y, w - 1.5, t, { size: 9.5 }) + 0.02; }
  }

  // One step to trace, when it fits the sheet
  const m = 0.38, run = s.run * grow, r = s.r * grow;
  if (s.t > 1 && run <= h - 2 * m && r <= w - 2 * m) {
    p = doc.page(w, h);
    const C = [m, h - m], A = [m, h - m - run], B = [m + r, h - m];
    p.poly([A, B, C], { fill: 0.94 });
    p.line(...A, ...C, { weight: 1.6 }); p.line(...C, ...B, { weight: 1.6 }); p.line(...A, ...B, { weight: 1.6 });
    const cutX = m + s.tread * grow, onEdge = h - m - run * (1 - s.tread / s.r);
    p.line(cutX, onEdge, cutX, h - m, { weight: 0.9, dash: [6, 4] });
    p.text(m + 0.18, h - m - run * 0.42, `Tread, ${fmt(s.run)} in`, { size: 11, bold: true, turn: true, align: 'center' });
    p.text(cutX + 0.17, h - m - run * 0.36, 'Bottom cut only: use this line in place of the tread line', { size: 8.5, turn: true, align: 'center' });
    p.text(m + r * 0.55, h - m - 0.12, `Riser, ${fmt(s.r)} in`, { size: 11, bold: true, align: 'center' });
    const tx = w - 4.6;
    p.text(tx, 0.85, 'One step, full size', { size: 18, bold: true });
    let ty = 1.2;
    for (const t of [
      'Check the 6 in. line below with your tape.',
      'Cut out the triangle. Card stock lasts longest.',
      `Mark the board edge at ${s.marks.slice(0, 4).map(v => fmt(v)).join(', ')}${s.t > 3 ? ' and so on' : ''} (job sheet).`,
      'Hold the long side on the board edge, corners on two neighbouring marks, and trace the two short sides.',
      'Trace one extra step off the bottom end, using the dashed line. That is the bottom cut.',
    ].entries()) { p.text(tx, ty, `${t[0] + 1}.`, { size: 10, bold: true }); ty = wrap(p, tx + 0.22, ty, 3.8, t[1]) + 0.05; }
    sixInchesUp(p, w - 0.62, h - 1 - 6 * grow, grow);
  }

  // The whole edge of the board, 10 in. a page
  const per = 10 / grow, start = -0.25, pages = Math.ceil((s.need + 0.05 - start) / per);
  const nose = i => [s.first + s.marks[i], 0], inner = i => s.boardPts[2 + i * 2];
  const seat = inner(s.t - 1), foot = s.boardPts[1 + s.t * 2], toe = s.boardPts[0], heel = s.boardPts.at(-1);
  for (let k = 0; k < pages; k++) {
    boardPage(doc, size, grow, {
      from: start + k * per, zero: s.first,
      title: `Stringer strip, page ${k + 1} of ${pages}`,
      fold: 'Fold back on the heavy line and hook it over the board edge.',
      left: k ? `Trim here and butt to page ${k}` : '', right: k < pages - 1 ? `Page ${k + 2} starts here` : '',
      draw(p, P, x0) {
        const waste = { fill: 0.9 };
        p.poly([[-9, 0], nose(0), toe, heel, [-9, s.W]].map(P), waste);
        for (let i = 0; i < s.t; i++) p.poly([nose(i), inner(i), nose(i + 1)].map(P), waste);
        p.poly([nose(s.t), seat, foot, [s.need + 30, s.W], [s.need + 30, 0]].map(P), waste);
        p.poly([heel, ...s.boardPts.slice(0, 2 + s.t * 2)].map(P), { weight: 1.8, open: true });
        s.marks.forEach((m, i) => {                                      // label sits in the wood under each point
          const [x, y] = P(nose(i));
          if (x < x0 + 0.9 || x > x0 + 9.1) return;
          p.text(x, y + 1.35, `Mark ${i + 1}`, { size: 11, bold: true, align: 'center' });
          p.text(x, y + 1.55, i ? `${fmt(m)} in` : 'measure from here', { size: 9.5, align: 'center' });
        });
        const near = (x, half) => x > x0 + half && x < x0 + 10 - half;
        const [bx, by] = P([toe[0] + (heel[0] - toe[0]) * 0.3, toe[1] + (heel[1] - toe[1]) * 0.3]);
        if (near(bx, 0.2)) p.text(bx + 0.3, by, 'Bottom cut: carry it to the back edge', { size: 9.5, bold: true });
        const [ex, ey] = P([seat[0] + (foot[0] - seat[0]) * 0.2, seat[1] + (foot[1] - seat[1]) * 0.2]);
        if (near(ex, 0.2)) p.text(ex - 0.25, ey + 0.1, ex > x0 + 3 ? 'Top cut: carry it to the back edge' : 'Top cut', { size: 9.5, bold: true, align: 'right' });
      },
    });
  }
  return doc.bytes();
}

// Vertical six-inch check, for the portrait page
function sixInchesUp(p, x, y, grow) {
  p.line(x, y, x, y + 6 * grow, { weight: 0.9 });
  for (let i = 0; i <= 6; i++) p.line(x - (i % 6 ? 0.06 : 0.12), y + i * grow, x + (i % 6 ? 0.06 : 0.12), y + i * grow, { weight: 0.9 });
  p.text(x - 0.2, y + 3 * grow, 'This line must measure exactly 6 in. If not, print at 100% or "Actual size".', { size: 8.5, turn: true, align: 'center' });
}

export const CHECK_NAMES = { riser: 'riser height', run: 'tread run', throat: 'wood left behind the notches', span: 'total run without a support' };

export function shopping(s) {
  const perTread = Math.max(1, Math.round((s.run + 1) / 5.75));       // 5 1/2 in. boards with a 1/4 in. gap
  const list = [];
  list.push(s.buy
    ? [`Stringers, ${s.count} from ${s.board}`, `${s.buy.boards} of ${s.buy.length / 12} ft`]
    : [`Stringers, ${s.count} from ${s.board}`, `longer than 20 ft`]);
  list.push([`Tread boards, 5 1/2 wide`, `${perTread * s.t} at ${fmt(s.width)} in`]);
  return list;
}

export function rafterPack(f, { paper = 'letter', grow = 1 } = {}) {
  const size = PAPER[paper];
  const [w] = size;
  const doc = pdf(`Rafter, ${fmt(f.pitch)} in 12, ${feet(f.span)} span`);
  const p = sheet(doc, size, 'Rafter job sheet', `${feet(f.span)} building width, ${fmt(f.pitch)} in 12 pitch, ${f.size} rafters.`);
  const view = roofView(f);
  const vw = Math.min(5.6, 3.3 * view.w / view.h);
  let y = 1.3 + toPdf(p, view, (w - vw) / 2, 1.3, vw) + 0.3;
  const col = (w - 1.6) / 2, x2 = 1 + col;
  let y1 = rows(p, 0.6, y, col, 'Along the top edge, from the ridge cut', [
    ['Plumb line for the birdsmouth', feet(f.line)], ['Tail cut', feet(f.edge)], ['Shortest blank that works', feet(f.need)],
  ]);
  y1 = rows(p, 0.6, y1, col, 'Birdsmouth', [
    ['Seat (level cut)', `${fmt(f.seat)} in`], ['Heel (plumb cut)', `${fmt(f.heelCut)} in`], ['Depth square to the edge', `${fmt(f.notch)} in`], ['Height above plate', `${fmt(f.above)} in`],
  ]);
  if (f.notch > f.maxNotch + 1e-6) wrap(p, 0.6, y1, col, `This notch is deeper than a quarter of the rafter. The US code limit at the end of a rafter is ${fmt(f.maxNotch)} in, which means a seat of ${fmt(f.maxSeat)} in or less.`, { bold: true });
  let yb = rows(p, x2, y, col, 'Set the saw and square', [
    ['Plumb cuts, saw angle', `${f.angle.toFixed(1)}°`], ['Square', `${fmt(f.pitch)} and 12`], ['Top of ridge above plate', feet(f.ridgeTop)],
  ]);
  if (f.perSide) rows(p, x2, yb, col, 'Buy', [[`Rafters, ${f.perSide} a side`, `${f.perSide * 2}`], [f.size, f.buy ? `${f.buy.boards} of ${f.buy.length / 12} ft` : 'longer than 20 ft']]);

  // Plumb cut: same angle at the ridge, the birdsmouth line and the tail
  const waste = { fill: 0.9 };
  const lean = f.d * f.tan;
  boardPage(doc, size, grow, {
    from: -2, title: 'Plumb cut, full size', fold: 'Fold back on the heavy line and hook it over the top edge of the rafter.',
    draw(p, P) {
      p.poly([[-2, 0], [0, 0], [lean, f.d], [-2, f.d]].map(P), waste);
      p.poly([[0, 0], [lean, f.d]].map(P), { weight: 1.8, open: true });
      p.poly([[-3, f.d], [20, f.d]].map(P), { weight: 0.9, open: true });
      const [x, y] = P([0, 0]);
      const tx = x + 0.9 * f.tan + 0.3;
      p.text(tx, y + 0.5, 'Set this corner on your mark: ridge cut, birdsmouth plumb line, then tail cut.', { size: 10, bold: true });
      p.text(tx, y + 0.72, 'The ridge is to the left. The line leans the same way for all three.', { size: 9.5 });
    },
  });
  // Birdsmouth, hooked over the bottom edge: the board is turned end for end, so both axes flip
  const mid = (f.heel[0] + f.inner[0]) / 2;
  const flip = ([X, D]) => [2 * mid - X, f.d - D];
  boardPage(doc, size, grow, {
    from: mid - 5 / grow, title: 'Birdsmouth, full size', fold: 'Fold back on the heavy line and hook it over the bottom edge of the rafter.',
    draw(p, P, x0) {
      p.poly([f.heel, f.corner, f.inner].map(flip).map(P), waste);
      p.poly([f.heel, f.corner, f.inner].map(flip).map(P), { weight: 1.8, open: true });
      p.poly([f.corner, [f.line, 0]].map(flip).map(P), { weight: 0.9, dash: [6, 4], open: true });
      p.poly([[mid - 9, 0], [mid + 9, 0]].map(flip).map(P), { weight: 0.9, open: true });
      const [cx, cy] = P(flip(f.corner));
      p.text(cx + 0.3, cy + 0.3, `Seat ${fmt(f.seat)} in`, { size: 10, bold: true });
      p.text(cx - 0.3, cy + 0.1, `Heel ${fmt(f.heelCut)} in`, { size: 10, bold: true, align: 'right' });
      p.text(x0 + 0.1, cy + 2.2, 'Turn the rafter so its bottom edge is away', { size: 9.5 });
      p.text(x0 + 0.1, cy + 2.4, 'from you, tail to the left. Lay the dashed', { size: 9.5 });
      p.text(x0 + 0.1, cy + 2.6, 'line on the plumb line you drew.', { size: 9.5 });
    },
  });
  return doc.bytes();
}

export function battenPack(b, { paper = 'letter' } = {}) {
  const size = PAPER[paper];
  const [w, h] = size;
  const doc = pdf(`Board and batten, ${feet(b.wall)} wall`);
  const p = sheet(doc, size, 'Board and batten job sheet', `${feet(b.wall)} wall: ${b.n} battens, ${fmt(b.batten)} in wide, with ${fmt(b.gap)} in between them.`);
  const view = wallView(b);
  const vw = Math.min(w - 1.2, 3.3 * view.w / view.h);
  const y = 1.3 + toPdf(p, view, (w - vw) / 2, 1.3, vw) + 0.3;
  const col = (w - 1.6) / 2, x2 = 1 + col;
  const lead = Math.min(0.215, (h - y - 1.1) / (b.n + 1));
  rows(p, 0.6, y, col, 'Left edge of each batten, from the left wall', b.left.map((v, i) => [`Batten ${i + 1}`, `${fmt(v)} in`]), { lead, size: lead < 0.17 ? 8 : 10 });
  rows(p, x2, y, col, 'Cut', [['Battens', `${b.n} at ${fmt(b.cut)} in`], ['Spacer block, one piece', `${fmt(b.gap)} in`], ['Top rail', feet(b.wall)], ['Baseboard', feet(b.wall)]]);
  return doc.bytes();
}

export function railPack(r, { paper = 'letter' } = {}) {
  const size = PAPER[paper];
  const [w, h] = size;
  const doc = pdf(`Railing, ${feet(r.opening)} opening`);
  const p = sheet(doc, size, 'Railing job sheet', `${feet(r.opening)} between posts: ${r.n} pickets, ${fmt(r.picket)} in wide, with ${fmt(r.gap)} in between them.`);
  const view = railView(r);
  const vw = Math.min(w - 1.2, 3.3 * view.w / view.h);
  const y = 1.3 + toPdf(p, view, (w - vw) / 2, 1.3, vw) + 0.3;
  const col = (w - 1.6) / 2, x2 = 1 + col;
  const lead = Math.min(0.215, (h - y - 1.1) / (r.n + 1));
  rows(p, 0.6, y, col, 'Left edge of each picket, from the left post', r.left.map((v, i) => [`Picket ${i + 1}`, `${fmt(v)} in`]), { lead, size: lead < 0.17 ? 8 : 10 });
  const next = rows(p, x2, y, col, 'Cut', [['Pickets', `${r.n} at ${fmt(r.height)} in`], ['Spacer block, one piece', `${fmt(r.gap)} in`], ['Top and bottom rails', feet(r.opening)]]);
  wrap(p, x2, next, col, r.ok ? `A ${r.code === 'us' ? '4 in' : '100 mm'} ball must not fit through any gap. Yours are ${fmt(r.gap)} in.` : `These gaps are too wide. A ${r.code === 'us' ? '4 in' : '100 mm'} ball must not fit through.`, { bold: !r.ok });
  return doc.bytes();
}
