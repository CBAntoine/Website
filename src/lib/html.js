// Result blocks. The build uses them for the first paint, the page uses them on every change.
import { fmt, feet } from './inches.js';
import { CODES } from './stairs.js';
import { stairView, boardView, stripView, roofView, birdsmouthView, wallView, railView, pitchView, svg } from './views.js';

// 7 3/16 with the fraction set small, on one line
const set = s => `<span class="n">${s.replace(/\d+\/\d+/, '<span class="f">$&</span>')}</span>`;
export const n = x => set(fmt(x));
export const ft = x => set(feet(x));
const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const word = k => words[k] || String(k);
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const many = (k, one, more = one + 's') => `${k} ${k === 1 ? one : more}`;
const facts = list => `<dl class="facts">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const verdicts = list => `<ul class="checks">${list.map(([ok, s]) => `<li class="${ok ? 'ok' : 'no'}">${s}</li>`).join('')}</ul>`;

export const boardName = b => b.replace('x', '×');

export function buyLine(s, noun) {
  if (!s.buy) return `This needs a ${boardName(s.board || s.size)} longer than 20 ft. Plan a landing or a splice instead.`;
  const { boards, length, per } = s.buy;
  return `${cap(word(boards))} ${boardName(s.board || s.size)}${boards > 1 ? 's' : ''}, ${length / 12} ft long${per > 1 ? `, ${word(per)} ${noun}s from ${boards > 1 ? 'each' : 'it'}` : ''}`;
}

/* ---------- stairs ---------- */

export function stairChecks(s) {
  const c = CODES[s.code], us = s.code === 'us';
  const say = {
    riser: ok => us
      ? `Riser height ${ok ? 'is within' : 'is over'} the ${n(c.maxRiser)} in limit${ok ? '' : '. Add a step'}.`
      : `Riser height ${ok ? 'is between' : 'is outside'} 125 and 200 mm${ok ? '' : s.r > c.maxRiser ? '. Add a step' : '. Take a step out'}.`,
    run: ok => us
      ? `Tread run ${ok ? 'meets' : 'is under'} the 10 in minimum.`
      : `Tread run ${ok ? 'is between' : 'is outside'} 255 and 355 mm.`,
    throat: ok => us
      ? `${n(s.throat)} in of wood is left behind the notches. The minimum is 5${ok ? '' : ', so step up to a 2×12 or shorten the run'}.`
      : `${n(s.throat)} in of wood is left behind the notches. The minimum is 90 mm.`,
    span: ok => ok
      ? 'Total run is 6 ft or less, so a notched stringer can cross it unsupported.'
      : 'Total run is over 6 ft. Notched stringers this long need a wall or post partway.',
  };
  return s.checks.map(k => [k.ok, say[k.id](k.ok)]);
}

export const stairAnswer = s => s.t < 1
  ? `One step of <b>${n(s.r)} in</b>. No stringer needed.`
  : `<b>${many(s.n, 'riser')}</b> at <b>${n(s.r)} in</b><br><b>${many(s.t, 'tread')}</b> at <b>${n(s.run)} in</b>`;

export function stairResult(s) {
  if (s.t < 1) return '';
  return `
<div class="cols">
  <figure class="drawing">${svg(stairView(s), `Side view of a stair rising ${feet(s.rise)} in ${s.n} steps`)}</figure>
  <div>
    ${facts([
      ['Buy for the stringers', buyLine(s, 'stringer')],
      ['First riser on the board', `${n(s.bottomRiser)} in. The tread makes up the rest.`],
      ['Top of the stringer', `${n(s.topDrop)} in below the deck surface, with solid framing behind it down to ${n(s.topDrop + s.bearing)} in`],
      ['Angle', `${s.angle.toFixed(1)}°`],
    ])}
    ${verdicts(stairChecks(s))}
  </div>
</div>`;
}

export function stairMarks(s) {
  if (s.t < 1) return '';
  const { throat, first } = s;
  return `
<div class="scroll" tabindex="0" role="region" aria-label="Stringer board with its marks, scrolls sideways">${svg(boardView(s), `The ${boardName(s.board)} with ${s.marks.length} marks along its edge and the notches drawn`, 'fixed')}</div>
<div class="cols even">
  <table class="list"><caption>Measured from mark 1, never from the last mark</caption>
    <tbody>${s.marks.map((m, i) => `<tr><th scope="row">Mark ${i + 1}${i === s.t ? ', top cut' : ''}</th><td>${n(m)} in</td></tr>`).join('')}</tbody></table>
  <div>
    <p>Set mark 1 at least ${n(Math.ceil(first * 2) / 2 + 0.5)} in from the end of the board.</p>
    <p>Hold a framing square with ${n(s.r)} on the tongue and ${n(s.run)} on the blade. Put those two numbers on neighbouring marks and draw round the corner.</p>
    <p>At mark 1, draw the first riser only ${n(s.bottomRiser)} in long, then square across for the bottom cut.</p>
  </div>
</div>`;
}

export const stairStrip = s => s.t < 1 ? '' : svg(stripView(s), `${stripView(s).pages} printed sheets laid along the board, with the cut lines on them`);
export const stairPages = s => stripView(s).pages;

/* ---------- rafters ---------- */

export const rafterAnswer = f => `<b>${ft(f.line)}</b>, ridge cut to birdsmouth<br><b>${ft(f.edge)}</b> with the tail`;

export function rafterResult(f) {
  const tooDeep = f.notch > f.maxNotch + 1e-6;
  return `
<div class="cols">
  <figure class="drawing">${svg(roofView(f), `Half of a gable roof with a ${feet(f.line)} rafter`)}</figure>
  <div>
    ${facts([
      ['Plumb cuts', `${f.angle.toFixed(1)}° on the saw, or ${n(f.pitch)} and 12 on the square`],
      ['Shortest blank', `${ft(f.need)} of ${boardName(f.size)}`],
      ...(f.perSide ? [['Buy', f.buy?.per > 1 ? buyLine(f, 'rafter') : f.buy ? `${f.perSide * 2} lengths of ${boardName(f.size)}, ${f.buy.length / 12} ft each` : buyLine(f)]] : []),
      ['Height above plate', `${n(f.above)} in`],
      ['Top of ridge above plate', ft(f.ridgeTop)],
    ])}
  </div>
</div>
<div class="cols">
  <figure class="drawing">${svg(birdsmouthView(f), `Birdsmouth with a ${fmt(f.seat)} inch seat and a ${fmt(f.heelCut)} inch heel`)}</figure>
  <div>
    <h2>Birdsmouth</h2>
    <p>Measure ${ft(f.line)} down the top edge from the ridge cut and draw a plumb line across the board. From the bottom edge, come up that line ${n(f.heelCut)} in and cut the seat level, ${n(f.seat)} in long.</p>
    ${verdicts([[!tooDeep, tooDeep
      ? `The notch is ${n(f.notch)} in deep. The US limit at the end of a rafter is a quarter of its depth, ${n(f.maxNotch)} in, so keep the seat to ${n(Math.floor(f.maxSeat * 8) / 8)} in or use a deeper rafter.`
      : `The notch is ${n(f.notch)} in deep, within a quarter of the rafter (${n(f.maxNotch)} in).`]])}
  </div>
</div>`;
}

/* ---------- board and batten ---------- */

export const battenAnswer = b => `<b>${many(b.n, 'batten')}</b><br><b>${n(b.gap)} in</b> between them`;

export function battenResult(b) {
  return `
<div class="cols">
  <figure class="drawing">${svg(wallView(b), `Wall ${feet(b.wall)} wide with ${b.n} battens evenly spaced`)}</figure>
  <div>
    ${facts([
      ['Cut each batten', `${n(b.cut)} in`],
      ['Spacer block', `Cut one scrap to ${n(b.gap)} in and slide it along instead of measuring`],
      ['Rail and baseboard', `${ft(b.wall)} of each`],
    ])}
  </div>
</div>
<table class="list"><caption>Left edge of each batten, from the left wall</caption>
  <tbody>${b.left.map((v, i) => `<tr><th scope="row">Batten ${i + 1}</th><td>${n(v)} in</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- railing pickets ---------- */

export const picketAnswer = p => p.gap > 0 ? `<b>${many(p.n, 'baluster')}</b><br><b>${n(p.gap)} in</b> between them` : 'That many will not fit';

export function picketResult(p) {
  if (p.gap <= 0) return '';
  const limit = p.code === 'us' ? '4 in' : '100 mm';
  return `
<div class="cols">
  <figure class="drawing">${svg(railView(p), `Railing with ${p.n} evenly spaced balusters between two posts`)}</figure>
  <div>
    ${facts([
      ['Cut', `${p.n} balusters`],
      ['Spacer block', `Cut one scrap to ${n(p.gap)} in and use it for every gap, the ones at the posts too`],
      ['From one to the next', `${n(p.gap + p.picket)} in, left edge to left edge`],
    ])}
    ${verdicts([[p.ok, p.ok ? `A ${limit} ball will not fit through.` : `A ${limit} ball fits through these gaps. Add a baluster.`]])}
  </div>
</div>
<table class="list"><caption>Left edge of each baluster, from the left post</caption>
  <tbody>${p.left.map((v, i) => `<tr><th scope="row">Baluster ${i + 1}</th><td>${n(v)} in</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- roof pitch ---------- */

const tidy = x => String(Math.round(x * 10) / 10);
export const pitchAnswer = p => `<b>${tidy(p.per12)}/12</b> pitch<br><b>${p.angle.toFixed(1)}°</b> or ${tidy(p.percent)}% slope`;

export function pitchResult(p) {
  const word = p.angle < 9.4 ? 'Low slope. Most asphalt shingles need at least 2/12, and extra underlayment below 4/12.' : p.angle < 18.4 ? 'A gentle roof. Between 2/12 and 4/12, asphalt shingles need a second layer of underlayment.' : p.per12 <= 7 ? 'An ordinary roof, shingled the normal way.' : p.per12 <= 12 ? 'Steep. It needs roof jacks or a harness.' : 'Very steep. It needs full fall protection.';
  return `
<div class="cols">
  <figure class="drawing">${svg(pitchView(p), `A roof that climbs ${fmt(p.per12)} inches in 12`)}</figure>
  <div>
    ${facts([
      ['Rafter per foot of run', `${n(p.perFoot)} in`],
      ['Roof area', `Floor area times ${p.multiplier.toFixed(3)}`],
      ['Plumb cut on a saw', `${p.angle.toFixed(1)}°`],
    ])}
    <p>${word}</p>
  </div>
</div>`;
}
