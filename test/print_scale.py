"""Reads the finished PDFs back and measures the cut lines, the way a buyer would with a tape."""
import math, re, subprocess, sys, json, pypdf

def polylines(page):
    """Open polylines at the cut-line weight, in inches, y down."""
    H = float(page.mediabox.height)
    out = []
    for w, path in re.findall(r'q ([\d.]+) w [\d.]+ G \[\] 0 d 1 j ([^\n]*?) S Q', page.get_contents().get_data().decode('latin-1')):
        pts = [(float(x) / 72, (H - float(y)) / 72) for x, y in re.findall(r'(-?[\d.]+) (-?[\d.]+) [ml]', path)]
        out.append((float(w), pts))
    return out

def dist(a, b): return math.hypot(a[0] - b[0], a[1] - b[1])

def main():
    info = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', '''
import { writeFileSync } from "node:fs";
import { stairs } from "./src/lib/stairs.js"; import { rafters } from "./src/lib/rafters.js"; import { stairPack, rafterPack } from "./src/lib/packs.js";
const out = [];
for (const [i, o] of [{ rise: 36 }, { rise: 109.125, tread: 1.5, top: "level" }, { rise: 24, run: 11, board: "2x10" }].entries()) {
  const s = stairs(o); writeFileSync(`/tmp/check${i}.pdf`, stairPack(s)); writeFileSync(`/tmp/check${i}g.pdf`, stairPack(s, { paper: "a4", grow: 1.02 }));
  out.push({ r: s.r, run: s.run, t: s.t, h: s.h, tread: s.tread, first: s.first, need: s.need });
}
const f = rafters({ span: 288, pitch: 6 }); writeFileSync("/tmp/checkr.pdf", rafterPack(f));
console.log(JSON.stringify({ stairs: out, rafter: { seat: f.seat, heel: f.heelCut, tan: f.tan } }));''']))
    worst = 0
    for i, s in enumerate(info['stairs']):
        for suffix, grow in (('', 1), ('g', 1.02)):
            pdf = pypdf.PdfReader(f'/tmp/check{i}{suffix}.pdf')
            strips = [p for p in pdf.pages if p.mediabox.width > p.mediabox.height]
            assert len(strips) == math.ceil((s['need'] + 0.3) / (10 / grow)), (i, suffix, len(strips))
            for n, page in enumerate(strips):
                lines = polylines(page)
                cut = next(p for w, p in lines if w == 1.8)          # heel, toe, nose, inner, nose ... seat, foot
                assert len(cut) == 2 * s['t'] + 3, len(cut)
                noses = [cut[2 + 2 * k] for k in range(s['t'])]
                inners = [cut[3 + 2 * k] for k in range(s['t'])]
                for a, b in zip(noses, inners): worst = max(worst, abs(dist(a, b) / grow - s['run']))
                for a, b in zip(inners, noses[1:]): worst = max(worst, abs(dist(a, b) / grow - s['r']))
                worst = max(worst, abs(dist(cut[1], cut[2]) / grow - (s['r'] - s['tread'])))
                edge = next(p for w, p in lines if w == 1.6)[0][1]
                for q in noses: worst = max(worst, abs(q[1] - edge))  # points sit on the fold line
                # page n starts exactly 10 in. of paper after page n-1
                x0 = (float(page.mediabox.width) / 72 - 10) / 2
                worst = max(worst, abs(noses[0][0] - x0 - (s['first'] + 0.25) * grow + 10 * n))
                six = max((p for w, p in lines if w == 0.9 and len(p) == 2 and abs(p[0][1] - p[1][1]) < 1e-6), key=lambda p: dist(*p))
                worst = max(worst, abs(dist(*six) - 6 * grow))
    pages = pypdf.PdfReader('/tmp/checkr.pdf').pages
    r = info['rafter']
    bird = next(p for w, p in polylines(pages[2]) if w == 1.8)
    worst = max(worst, abs(dist(bird[0], bird[1]) - r['heel']), abs(dist(bird[1], bird[2]) - r['seat']))
    plumb = next(p for w, p in polylines(pages[1]) if w == 1.8)
    worst = max(worst, abs((plumb[1][0] - plumb[0][0]) / (plumb[1][1] - plumb[0][1]) - r['tan']))
    # turned end for end, the birdsmouth plumb line must lean the same way as the plumb cut
    assert (bird[1][0] - bird[0][0]) * (bird[1][1] - bird[0][1]) * (plumb[1][0] - plumb[0][0]) * (plumb[1][1] - plumb[0][1]) > 0
    print(f'largest error on any printed cut line: {worst:.5f} in')
    assert worst < 0.001

main()
