// Inches in, inches out. Everything is read off a tape to the nearest 1/16.

export function fmt(x, den = 16) {
  let n = Math.round(Math.abs(x) * den);
  const sign = x < 0 && n ? '-' : '';
  const whole = Math.floor(n / den);
  n -= whole * den;
  while (n && n % 2 === 0) { n /= 2; den /= 2; }
  if (!n) return sign + whole;
  return sign + (whole ? whole + ' ' : '') + n + '/' + den;
}

// 109.125 -> "9 ft 1 1/8 in"
export function feet(x) {
  const r = Math.round(x * 16) / 16;
  const f = Math.floor(r / 12);
  const i = r - f * 12;
  if (!f) return fmt(i) + ' in';
  return f + ' ft' + (i ? ' ' + fmt(i) + ' in' : '');
}

// Accepts 36.5, 36 1/2, 36-1/2, 3' 1/2", 3 ft 0.5 in, 927 mm, 92.7 cm. NaN if it can't tell.
// A bare number counts in `unit` inches, so pass 12 for fields people fill in with feet.
export function parse(text, unit = 1) {
  let s = String(text).toLowerCase().replace(/[″”“]/g, '"').replace(/[′’‘]/g, "'").replace(/⁄/g, '/').trim();
  const metric = s.match(/^(\d*\.?\d+)\s*(mm|cm|m)$/);
  if (metric) return metric[1] * { mm: 1, cm: 10, m: 1000 }[metric[2]] / 25.4;
  let feetPart = 0;
  const ft = s.match(/^(\d*\.?\d+)\s*(?:'|feet|foot|ft\.?)\s*-?\s*(.*)$/);
  if (ft) { feetPart = +ft[1]; s = ft[2]; if (!s) return feetPart * 12; }
  const bare = s;
  s = s.replace(/\s*("|''|inches|inch|in\.?)$/, '').trim();
  if (ft || s !== bare) unit = 1;
  const m = s.match(/^(\d*\.?\d+)?(?:(?:^|[\s-]+)(\d+)\s*\/\s*(\d+))?$/);
  if (!m || (m[1] === undefined && m[2] === undefined) || m[3] === '0') return NaN;
  return feetPart * 12 + ((+m[1] || 0) + (m[2] ? m[2] / m[3] : 0)) * unit;
}
