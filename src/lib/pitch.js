// Roof pitch every way people ask for it. Rise and run in inches.
export function pitch({ rise, run = 12 }) {
  const slope = rise / run;
  return { rise, run, slope, per12: slope * 12, angle: Math.atan(slope) * 180 / Math.PI, percent: slope * 100, perFoot: 12 * Math.hypot(1, slope), multiplier: Math.hypot(1, slope) };
}
