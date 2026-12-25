import { buy } from './stairs.js';

// Common rafter for a gable roof. All lengths in inches, pitch is rise per 12 of run.
//
// Board view: X runs down the slope along the top edge from the ridge cut, D is depth below the top edge.
// A plumb line drops tan(angle) along the board for every inch of depth.

export const DEPTHS = { '2x4': 3.5, '2x6': 5.5, '2x8': 7.25, '2x10': 9.25, '2x12': 11.25 };

export function rafters({ span, pitch, overhang = 12, ridge = 1.5, size = '2x8', seat = 3.5, length = 0, spacing = 16 }) {
  const d = DEPTHS[size];
  const a = Math.atan(pitch / 12);
  const sin = Math.sin(a), cos = Math.cos(a), tan = pitch / 12;
  const run = (span - ridge) / 2;
  const line = run / cos;                    // ridge cut to the plumb line over the outside of the wall
  const tail = overhang / cos;
  const edge = line + tail;                  // full length along the top edge
  const need = edge + d * tan;               // plumb cuts lean, so the blank is longer than the edge
  const perSide = length ? Math.ceil(length / spacing - 1e-6) + 1 : 0;

  // Birdsmouth corners in board view
  const heel = [line + d * tan, d];
  const corner = [heel[0] - seat * tan * sin, d - seat * sin];
  const inner = [corner[0] - seat * cos, d];

  return {
    span, pitch, overhang, ridge, size, seat, length, spacing, d, sin, cos, tan,
    angle: a * 180 / Math.PI,
    run, line, tail, edge, need, perSide,
    buy: buy(need + 1, perSide * 2 || 1),
    heelCut: seat * tan,                     // height of the plumb part of the birdsmouth
    notch: seat * sin,                       // how deep the birdsmouth bites, square to the edge
    maxNotch: d / 4,
    maxSeat: d / 4 / sin,
    above: d / cos - seat * tan,             // height above plate
    ridgeTop: d / cos - seat * tan + run * tan,
    outline: [[0, 0], [edge, 0], [edge + d * tan, d], heel, corner, inner, [d * tan, d]],
    heel, corner, inner,
  };
}
