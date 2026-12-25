// Straight-flight notched stringer. All lengths in inches.
//
// Stair view:  x runs from the face of the first riser toward the deck, y is height off the ground.
// Board view:  X runs along the board from the toe of the bottom cut, D is depth below the notched edge.

export const BOARDS = { '2x12': 11.25, '2x10': 9.25 };
const COMMON = [96, 120, 144, 168, 192];   // 8 to 16 ft, stocked everywhere
const LONG = [216, 240];                    // only when nothing shorter will do

export const CODES = {
  us: { name: 'United States', maxRiser: 7.75, minRiser: 0, minRun: 10, maxRun: Infinity, minThroat: 5 },
  ca: { name: 'Canada', maxRiser: 200 / 25.4, minRiser: 125 / 25.4, minRun: 255 / 25.4, maxRun: 355 / 25.4, minThroat: 90 / 25.4 },
};

export const riserCount = (rise, maxRiser) => Math.max(1, Math.ceil(rise / maxRiser - 1e-6));

export function stairs({ rise, run = 10.25, board = '2x12', tread = 1, top = 'below', code = 'us', risers = 0, width = 36, spacing = 16 }) {
  const rule = CODES[code];
  const n = risers || riserCount(rise, rule.maxRiser);
  const r = rise / n;
  const t = top === 'level' ? n : n - 1;          // treads carried by the stringer
  const W = BOARDS[board];
  const h = Math.hypot(r, run);
  const sin = r / h, cos = run / h;
  const heel = (W / cos - (r - tread)) * run / r; // where the board's back edge meets the ground

  // Outline, starting at the toe and going up the notches
  const pts = [[0, 0]];
  for (let i = 0; i < t; i++) pts.push([i * run, (i + 1) * r - tread], [(i + 1) * run, (i + 1) * r - tread]);
  const topX = t * run, seatY = t * r - tread;
  const footY = (t + 1) * r - tread - W / cos;    // back edge of the board at the top cut
  if (footY > 0) pts.push([topX, footY], [heel, 0]);
  else pts.push([topX, 0]);                       // very low stairs: the top cut runs down to the ground

  const toBoard = ([x, y]) => [x * cos + y * sin, x * sin - (y - (r - tread)) * cos];
  const first = (r - tread) * sin;                // toe to mark 1, along the board
  const need = topX * cos + seatY * sin;          // toe to the far corner of the top cut
  const count = Math.max(3, Math.ceil((width - 1.5) / spacing - 1e-6) + 1);

  return {
    rise, run, board, tread, top, code, width, spacing,
    n, r, t, W, h, sin, cos, heel, pts, toBoard, first, need, count,
    buy: buy(need + 1, count),
    boardPts: pts.map(toBoard),
    angle: Math.atan2(r, run) * 180 / Math.PI,
    marks: Array.from({ length: t + 1 }, (_, i) => i * h),   // measured from mark 1
    totalRun: topX,
    throat: W - r * run / h,
    bottomRiser: r - tread,
    topDrop: top === 'level' ? tread : r + tread,            // deck surface down to the top of the stringer
    bearing: seatY - Math.max(0, footY),                     // height of the top cut
    checks: check(rule, { code, r, run, t, throat: W - r * run / h, totalRun: topX }),
  };
}

// Least lumber for `count` pieces: { length, per, boards }, or null if no board is long enough
export function buy(piece, count) {
  return (piece <= COMMON.at(-1) ? COMMON : LONG)
    .map(length => ({ length, per: Math.floor(length / piece) }))
    .filter(b => b.per)
    .map(b => ({ ...b, boards: Math.ceil(count / b.per) }))
    .sort((a, b) => a.length * a.boards - b.length * b.boards || a.boards - b.boards)[0] || null;
}

function check(rule, s) {
  const eps = 1e-6;
  const out = [
    { id: 'riser', ok: s.r <= rule.maxRiser + eps && s.r >= rule.minRiser - eps },
    { id: 'run', ok: s.run >= rule.minRun - eps && s.run <= rule.maxRun + eps },
    { id: 'throat', ok: s.throat >= rule.minThroat - eps },
  ];
  if (s.code === 'us') out.push({ id: 'span', ok: s.totalRun <= 72 + eps });
  return out;
}
