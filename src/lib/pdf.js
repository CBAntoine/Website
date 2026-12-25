// Just enough PDF: lines, polygons and Helvetica. Units are inches, y runs down from the top of the page.

const REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
const BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];
const n = v => +v.toFixed(3);
const winAnsi = s => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/−/g, '-');
const esc = s => winAnsi(s).replace(/[\\()]/g, '\\$&');

export const textWidth = (s, size, bold) =>
  [...winAnsi(s)].reduce((w, c) => w + ((bold ? BOLD : REG)[c.charCodeAt(0) - 32] || 556), 0) * size / 72000;

export function pdf(title) {
  const pages = [];

  function page(w, h) {
    const out = [];
    const X = x => n(x * 72), Y = y => n((h - y) * 72);
    const path = pts => pts.map(([x, y], i) => `${X(x)} ${Y(y)} ${i ? 'l' : 'm'}`).join(' ');
    pages.push({ w, h, out });
    const p = {
      w, h,
      // o: weight in points, dash [on, off] in points, gray 0 (black) to 1, fill gray
      line(x1, y1, x2, y2, o = {}) { p.poly([[x1, y1], [x2, y2]], { weight: 1, ...o, open: true }); },
      poly(pts, { weight = 0, dash, gray = 0, fill, open } = {}) {
        const f = fill !== undefined;
        out.push(`q ${weight} w ${n(gray)} G ${f ? n(fill) + ' g ' : ''}[${dash ? dash.join(' ') : ''}] 0 d 1 j ${path(pts)}${open ? '' : ' h'} ${f ? (weight ? 'B' : 'f') : 'S'} Q`);
      },
      text(x, y, s, { size = 10, bold, align = 'left', gray = 0, turn } = {}) {
        const w = textWidth(s, size, bold) * (align === 'right' ? 1 : align === 'center' ? 0.5 : 0);
        const [a, b] = turn ? [0, 1] : [1, 0];                       // turn: reads bottom to top
        const px = turn ? x : x - w, py = turn ? y + w : y;
        out.push(`BT ${n(gray)} g /${bold ? 'B' : 'R'} ${size} Tf ${a} ${b} ${-b} ${a} ${X(px)} ${Y(py)} Tm (${esc(s)}) Tj ET`);
      },
      clip(x, y, w, h, draw) { out.push(`q ${X(x)} ${Y(y + h)} ${n(w * 72)} ${n(h * 72)} re W n`); draw(); out.push('Q'); },
    };
    return p;
  }

  function bytes() {
    const objs = ['<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>', null,
      ...['Helvetica', 'Helvetica-Bold'].map(f => `<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`),
      `<</Title(${esc(title)})/Producer(Mark & Cut)>>`];
    const kids = pages.map(({ w, h, out }) => {
      const s = out.join('\n');
      objs.push(`<</Length ${s.length}>>stream\n${s}\nendstream`);
      objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n(w * 72)} ${n(h * 72)}]/Resources<</Font<</R 3 0 R/B 4 0 R>>>>/Contents ${objs.length} 0 R>>`);
      return objs.length + ' 0 R';
    });
    objs[1] = `<</Type/Pages/Count ${kids.length}/Kids[${kids.join(' ')}]>>`;
    let body = '%PDF-1.7\n%\xE2\xE3\xCF\xD3\n';
    const at = objs.map((o, i) => { const pos = body.length; body += `${i + 1} 0 obj\n${o}\nendobj\n`; return pos; });
    const xref = body.length;
    body += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')
      + `trailer\n<</Size ${objs.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${xref}\n%%EOF`;
    return Uint8Array.from(body, c => c.charCodeAt(0));               // every character is Latin-1
  }

  return { page, bytes };
}
