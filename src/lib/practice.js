// Reading a tape: what each line is called, and the free practice sheet for classes.
import { pdf } from './pdf.js';
import { fmt } from './inches.js';

const nth = { 1: 'first', 3: 'third', 5: 'fifth', 7: 'seventh' };

// Says why the line at x is what it is
export function explain(x) {
  const r = Math.round(x * 16), whole = Math.floor(r / 16), k = r % 16;
  const from = whole ? `the ${whole}` : 'the end of the tape';
  if (!k) return `The longest lines carry a number. Those are whole inches, and this is the ${whole}.`;
  if (k === 8) return `The longest line between two numbers is the half. This is the one after ${from}.`;
  if (k % 4 === 0) return `Next longest are the quarters. This is the ${k === 4 ? 'first' : 'third'} one after ${from}. The second one is the half.`;
  if (k % 2 === 0) return `One size shorter are the eighths. Counting only lines this long or longer, this is the ${nth[k / 2]} after ${from}.`;
  return `The shortest lines are sixteenths. Counting every line after ${from}, this is number ${k}.`;
}

// Height of a line, longest for the inch
const tall = i => i % 16 === 0 ? 0.5 : i % 8 === 0 ? 0.38 : i % 4 === 0 ? 0.29 : i % 2 === 0 ? 0.21 : 0.13;

function strip(p, x, y, start, { arrow, label, long = 2.5, scale = 1.28 }) {
  const w = long * scale, h = 0.62;
  p.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { weight: 0.9 });
  for (let i = 0; i <= long * 16; i++) {
    const at = Math.round(start * 16) + i, X = x + i / 16 * scale;
    if (i && i < long * 16) p.line(X, y, X, y + tall(at), { weight: at % 16 ? 0.8 : 1.3 });
    if (at % 16 === 0 && i > 2 && i < long * 16) p.text(X - 0.04, y + h - 0.07, String(at / 16), { size: 13, bold: true, align: 'right' });
  }
  if (arrow !== undefined) {
    const X = x + (arrow - start) * scale;
    p.line(X, y - 0.27, X, y - 0.03, { weight: 1.6 });
    p.poly([[X - 0.05, y - 0.12], [X + 0.05, y - 0.12], [X, y - 0.01]], { fill: 0 });
  }
  if (label) p.text(x, y - 0.12, label, { size: 11, bold: true });
}

const READ = [3.5, 1.25, 6.75, 2.125, 8.625, 4.0625, 11.375, 5.6875, 9.875, 7.3125], DRAW = [2.5, 5.75, 3.375, 10.125, 7.0625, 4.8125, 12.625, 6.4375];

export function practiceSheet() {
  const doc = pdf('Tape measure practice'), W = 8.5, H = 11;
  const page = (title, sub) => {
    const p = doc.page(W, H);
    p.text(0.7, 0.85, title, { size: 20, bold: true }); p.text(0.7, 1.12, sub, { size: 11 });
    p.text(0.7, H - 0.45, 'Mark & Cut, markandcut.netlify.app. Free to copy for any class.', { size: 8.5, gray: 0.35 });
    return p;
  };
  const place = i => [0.7 + (i % 2) * 3.9, 1.95 + Math.floor(i / 2) * 1.72];
  const from = v => Math.max(0, Math.floor(v - 0.9));
  let p = page('Read the tape', 'Write what each arrow points to, to the nearest sixteenth.');
  p.text(W - 0.7, 0.85, 'Name ______________________', { size: 11, align: 'right' });
  READ.forEach((v, i) => { const [x, y] = place(i); strip(p, x, y, from(v), { arrow: v }); p.text(x, y + 0.98, `${i + 1}.  ____________ in`, { size: 12 }); });
  p = page('Mark the tape', 'Draw an arrow at each measurement.');
  DRAW.forEach((v, i) => { const [x, y] = place(i); strip(p, x, y, from(v), { label: `${i + 11}.  ${fmt(v)} in` }); });
  p = page('Answers', 'Read the tape: 1 to 10. Mark the tape: 11 to 18.');
  READ.forEach((v, i) => { p.text(0.7 + (i % 5) * 1.45, 1.6 + Math.floor(i / 5) * 0.32, `${i + 1}.  ${fmt(v)}`, { size: 12, bold: true }); });
  DRAW.forEach((v, i) => { const x = 0.7 + (i % 2) * 3.9, y = 2.95 + Math.floor(i / 2) * 1.35; strip(p, x, y, from(v), { arrow: v }); p.text(x, y + 0.9, `${i + 11}.  ${fmt(v)} in`, { size: 11 }); });
  return doc.bytes();
}
