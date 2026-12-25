// Evenly spaced balusters between two posts. All lengths in inches.

export const BALL = { us: 4, ca: 100 / 25.4 };      // a ball this wide must not fit between them

export function pickets({ opening, picket = 1.5, count = 0, height = 32, code = 'us' }) {
  const ball = BALL[code];
  const aim = ball - 1 / 8;                          // an eighth in hand, because boards are never straight
  const n = count || Math.max(1, Math.ceil((opening - aim) / (picket + aim) - 1e-6));
  const gap = (opening - n * picket) / (n + 1);
  return {
    opening, picket, height, code, ball, n, gap, ok: gap > 0 && gap < ball - 1e-6,
    left: Array.from({ length: n }, (_, i) => gap + i * (gap + picket)),
  };
}
