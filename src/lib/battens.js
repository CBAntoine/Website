// Evenly spaced battens on a wall. All lengths in inches.

export function battens({ wall, height, batten = 2.5, count = 0, target = 16, ends = true, base = 5.5, rail = 3.5 }) {
  // ends: a batten sits tight against each side wall
  const gaps = n => ends ? n - 1 : n + 1;
  const gapFor = n => (wall - n * batten) / gaps(n);
  let n = count;
  if (!n) {
    n = ends ? 2 : 1;
    while (Math.abs(gapFor(n + 1) - target) < Math.abs(gapFor(n) - target)) n++;
  }
  const gap = gapFor(n);
  const start = ends ? 0 : gap;
  const left = Array.from({ length: n }, (_, i) => start + i * (gap + batten));
  return { wall, height, batten, n, gap, ends, base, rail, left, cut: height - base - rail };
}
