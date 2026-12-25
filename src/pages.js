// Every page on the site, as { path, html }.
import { PRICE } from './config.js';
import { page, crumbs, toolHead, printPack, measure, choose, stepper } from './layout.js';
import { fmt, feet } from './lib/inches.js';
import { stairs, CODES } from './lib/stairs.js';
import { rafters } from './lib/rafters.js';
import { battens } from './lib/battens.js';
import { stairView, boardView, svg } from './lib/views.js';
import { stairAnswer, stairResult, stairMarks, stairStrip, stairPages, rafterAnswer, rafterResult, battenAnswer, battenResult, buyLine, word, cap, n, ft } from './lib/html.js';

export const HEIGHTS = [14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 40, 42, 44, 48, 54, 60, 66, 72, 84, 96];
const CEILINGS = [[8, 97.125], [9, 109.125], [10, 121.125]];           // framed wall height
const PITCHES = [3, 4, 5, 6, 7, 8, 9, 10, 12];
const row = cells => `<tr>${cells.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`;
const table = (caption, head, rows, cls = 'tight') => `<div class="tablewrap"><table class="${cls}"><caption>${caption}</caption><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const section = (title, body, id) => `<section${id ? ` id="${id}"` : ''}>${title ? `<h2>${title}</h2>` : ''}${body}</section>`;
const qa = list => list.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('');
const heightPath = h => `/stairs/${h}-inch-rise/`;
const pitchPath = p => `/rafters/${p}-12-pitch/`;

/* ---------- stairs ---------- */

function stairTool({ h1, intro, rise = 36, printFirst = false }) {
  const s = stairs({ rise });
  const marks = section('Mark the board', `<p>This is your 2×12 lying flat with a tape hooked on mark 1. Tick every number along the edge you are going to notch.</p><div id="marks">${stairMarks(s)}</div>`);
  const pack = printPack({
    heading: 'Print it full size and trace it',
    lead: `Skip the square. Your stringer prints on <span id="sheets">${stairPages(s)}</span> sheets of plain paper that hook over the edge of the board, with every notch at actual size.`,
    figure: `<div id="strip" class="drawing">${stairStrip(s)}</div>`,
    list: `<ul><li>The full strip, with a ruler along the edge to check against your tape</li><li>A one-step template you can trace again and again</li><li>A job sheet with the marks, the square settings and what to buy</li></ul>`,
  });
  return toolHead({
    h1, intro, name: 'rise', label: 'Total rise, in inches', value: rise, min: 8, max: 144, answer: stairAnswer(s),
    hint: 'From the finished deck or floor straight down to where the bottom step will stand. Drag the tape, or type it.',
    error: "Type a height from 8 to 144 in, like 36 1/2 or 3' 6.",
    controls: [
      measure('run', 'Tread run, in', '10 1/4', { min: 6, max: 16 }),
      stepper('risers', 'Risers', s.n),
      choose('board', 'Stringer board', '2x12', [['2x12', '2×12'], ['2x10', '2×10']], false),
      choose('tread', 'Tread thickness', 1, [[1, '1 in deck board'], [1.5, '1 1/2 in lumber']]),
      choose('top', 'Top step', 'below', [['below', 'One step down'], ['level', 'Level with deck']], false),
      measure('width', 'Stair width, in', '36', { min: 18, max: 144 }),
      choose('spacing', 'Stringers every', 16, [[12, '12 in'], [16, '16 in'], [18, '18 in']]),
      choose('code', 'Building code', 'us', [['us', 'United States'], ['ca', 'Canada']], false),
    ].join(''),
  }) + `<section id="result" style="padding-top:0">${stairResult(s)}</section>`
    + `<section class="source" style="padding-top:0"><p>US limits are from the residential code (IRC R311.7.5) and the wood council's deck guide. Canadian limits are from the National Building Code, 9.8.4. <a href="/guides/stair-rise-and-run/">See the numbers and sources</a>.</p></section>`
    + (printFirst ? pack + marks : marks + pack);
}

const layoutSteps = `<ol class="steps">
<li><b>Measure the total rise.</b> Go straight down from the finished deck to whatever the bottom step will stand on. If the ground slopes, hold a straight board level out from the deck and measure down where the stairs will land.</li>
<li><b>Find the crown.</b> Sight along a straight 2×12. The edge that bows up is the crown. Notch that edge, so the load flattens it.</li>
<li><b>Tick the marks.</b> Hook the tape on mark 1 and tick every number without moving it. Measuring step to step lets small errors pile up.</li>
<li><b>Draw the notches.</b> Join neighbouring marks with the template, or with a framing square held at the riser and the run.</li>
<li><b>Shorten the bottom.</b> The first riser on the board is one tread thickness shorter than the rest. Once the treads go on, every step comes out the same.</li>
<li><b>Cut to the corner and stop.</b> Running the circular saw past the corner weakens the wood that is left. Finish each corner with a handsaw or jigsaw.</li>
<li><b>Try one first.</b> Stand the first stringer in place with a scrap of tread on it. If the treads sit level, use it to mark the rest.</li>
</ol>`;

const home = {
  path: '/', script: 'stairs',
  title: 'Stair Stringer Calculator: Cut Marks and Full-Size Template',
  description: 'Drag the tape to your total rise and get every mark for a 2×12 stringer, checked against US or Canadian code. Print the notches full size and trace them.',
  body: stairTool({
    h1: 'Stair stringer calculator',
    intro: 'Set your total rise. You get every mark for the board, checked against the code, and a template you can print full size.',
  }) + section('How to lay out and cut a stringer', layoutSteps + '<p><a href="/guides/how-to-cut-stair-stringers/">The same thing with drawings</a></p>')
    + section('Questions', qa([
      ['Do I measure to the ground or to the pad?', 'To whatever the bottom step will stand on. If a pad or pavers are going in later, measure to the finished top of them. An inch missed here lands in one riser, and that is the one people trip on.'],
      ['How many stringers do I need?', 'At least three for a 36 in stair with notched stringers, and no more than 18 in apart. Composite treads often need 12 in, so check the maker\'s sheet.'],
      ['2×10 or 2×12?', `2×12. With ordinary steps a 2×10 keeps only about ${n(stairs({ rise: 36, board: '2x10' }).throat)} in of wood behind the notches. The US deck guide asks for 5.`],
      ['Should the top step be level with the deck?', 'Either works. One step below is common and saves a tread, but the top of the stringer then sits lower than most rim joists, so add a hanger board behind it. Level with the deck uses one more tread and lands on the rim.'],
      ['Is the calculator free?', `Yes, including every mark and measurement. The full-size printout is the paid part, from ${PRICE.month} once.`],
    ])) + section('Common heights', `<ul class="links">${HEIGHTS.map(h => `<li><a href="${heightPath(h)}">${h} in${h % 12 ? '' : `, ${h / 12} ft`}</a></li>`).join('')}${CEILINGS.map(([c]) => `<li><a href="/stairs/${c}-foot-ceiling/">${c} ft ceiling</a></li>`).join('')}</ul>`),
};

const template = {
  path: '/stair-stringer-template/', script: 'stairs', nav: '/',
  title: 'Printable Stair Stringer Template: Any Rise, Full Size',
  description: 'Set your total rise and print a stair stringer template at actual size on plain letter paper. Hook it over a 2×12, check it with a tape and trace the notches.',
  body: stairTool({
    h1: 'Printable stair stringer template', rise: 30, printFirst: true,
    intro: 'Set your total rise and print the notches at actual size on plain paper. Hook it over the 2×12 and trace.',
  }) + section('How to use the printout', `<ol class="steps">
<li><b>Print at 100%.</b> In the print window choose "Actual size", not "Fit to page". Then measure the 6 in line on any sheet. If it is off by a hair, type what you measured and the next PDF corrects for it.</li>
<li><b>Fold on the heavy line.</b> That line is the edge of the board. Fold the strip of paper above it back and hook it over the edge you are going to notch.</li>
<li><b>Match the ruler.</b> Each sheet has a ruler that counts from mark 1. Line it up with your tape, not just with the sheet beside it, and paper stretch never adds up.</li>
<li><b>Trace, then carry the ends.</b> The bottom and top cuts run past the paper. Extend them to the back edge with a straightedge.</li>
</ol>`) + section('Strip or single step?', '<p>The pack has both. The strip shows the whole edge of the board and is hard to get wrong. The single step is one sheet: glue it to card, cut it out, and trace it between every pair of marks. It is quicker on long stairs.</p>')
    + section('Will a store-bought template work?', '<p>Only if your steps happen to match it. Riser height comes from dividing your exact total rise by a whole number of steps, so two decks an inch apart need different notches. A fixed template leaves the difference in the first or last step.</p>'),
};

function heightPage(H, i) {
  const s = stairs({ rise: H }), fewer = H / (s.n - 1), more = stairs({ rise: H, risers: s.n + 1 });
  const name = H % 12 ? `${H} in` : `${H / 12} ft`;
  const perTread = Math.max(1, Math.round((s.run + 1) / 5.75));
  const opts = [s.n - 1, s.n, s.n + 1].filter(k => k > 1 && H / k > 4.5 && H / k < 11).map(k => {
    const o = stairs({ rise: H, risers: k });
    const verdict = o.r > 8.25 ? 'Too tall' : o.r > 7.75 + 1e-6 ? 'Over the usual US limit' : k === s.n ? 'Fewest that pass' : 'Passes, easier climb';
    return row([k, `${n(o.r)} in`, ft(o.totalRun), verdict]).replace('<tr>', k === s.n ? '<tr class="here">' : '<tr>');
  });
  const near = [HEIGHTS[i - 2], HEIGHTS[i - 1], HEIGHTS[i + 1], HEIGHTS[i + 2]].filter(Boolean);
  const answer = `${cap(word(s.n))} risers of ${fmt(s.r)} in and ${s.t === 1 ? 'one tread' : word(s.t) + ' treads'}`;
  return {
    path: heightPath(H), script: 'stairs', nav: '/',
    title: `${H} Inch Rise Stairs${H % 12 ? '' : ` (${H / 12} ft)`}: ${s.n} Risers, Stringer Layout and Marks`,
    description: `${answer}. Every cut mark for the stringer, what lumber to buy, and a full-size printable template for a ${H} inch total rise.`,
    body: crumbs(['/', 'Stair calculator'], ['/stairs/', 'By height'], [null, name]) + stairTool({
      h1: `Stairs for a ${H} in${H % 12 ? '' : ` (${H / 12} ft)`} rise`, rise: H,
      intro: `${cap(word(s.n))} risers of ${n(s.r)} in and ${s.t === 1 ? 'one tread' : word(s.t) + ' treads'}. Change anything below and the marks follow.`,
    }) + section('More steps or fewer?', table(`Ways to climb ${H} in with a ${fmt(s.run)} in run`, ['Risers', 'Height of each', 'Total run', 'Verdict'], opts, '')
      + `<p style="margin-top:1rem">${s.n > 2 ? `Dropping to ${word(s.n - 1)} would make each riser ${n(fewer)} in. ${fewer <= 8.25 ? 'That is over the 7 3/4 in limit most states use, though a few, Connecticut among them, allow 8 1/4.' : 'Even the more lenient states stop at 8 1/4.'} ` : ''}Going to ${word(s.n + 1)} makes each one ${n(more.r)} in and pushes the foot of the stairs out by another ${n(s.run)} in.</p>`)
      + (s.t === 1 ? section('A box step may be easier', '<p>With a single tread, a simple framed box standing on the ground does the same job as notched stringers. It is quicker to build and nothing hangs off the deck.</p>') : '')
      + section('What to buy', `<ul><li>Stringers, ${s.count} of them: ${buyLine(s, 'stringer').toLowerCase()}</li><li>Treads for a 36 in wide stair: ${perTread * s.t} deck boards, 5 1/2 in wide, 36 in long</li><li>A hanger board or metal hangers to carry the top of the stringers, ${n(s.topDrop)} in below the deck surface</li></ul>`)
      + section('Handrail and guard', `<p>${s.n >= 4 ? `With ${word(s.n)} risers you need a handrail on at least one side: the US residential code asks for one from four risers up.` : `With ${word(s.n)} risers the US residential code does not ask for a handrail. It starts at four.`} ${H > 30 ? `A deck ${H} in up also needs a guard, because the code asks for one above 30 in.` : `At ${H} in the deck itself is ${H === 30 ? 'right at' : 'under'} the 30 in height where the US code starts asking for a guard.${H > 23.6 ? ' In Canada the usual line is lower, 600 mm or about 23 5/8 in, so there you would need one.' : ''}`}</p>`)
      + section('Nearby heights', `<ul class="links">${near.map(h => `<li><a href="${heightPath(h)}">${h} in: ${stairs({ rise: h }).n} risers</a></li>`).join('')}<li><a href="/stairs/">All heights</a></li></ul>`),
  };
}

function ceilingPage([c, wall]) {
  const rows = [['2×10', 9.25], ['2×12', 11.25]].map(([joist, d]) => {
    const s = stairs({ rise: wall + d + 0.75 });
    return { joist, d, s, opening: (80 + d + 0.75 + 0.5) * s.run / s.r };
  });
  const [a, b] = rows;
  const same = a.s.n === b.s.n;
  const count = same ? `${a.s.n}` : `${a.s.n} or ${b.s.n}`;
  return {
    path: `/stairs/${c}-foot-ceiling/`, script: 'stairs', nav: '/',
    title: `How Many Stairs for ${c === 8 ? 'an' : 'a'} ${c} Foot Ceiling? ${cap(count)} Risers`,
    description: `${cap(count)} risers for ${c === 8 ? 'an' : 'a'} ${c} foot ceiling, depending on the floor above it. Riser height, total run, floor opening and every stringer mark.`,
    body: crumbs(['/', 'Stair calculator'], ['/stairs/', 'By height'], [null, `${c} ft ceiling`]) + stairTool({
      h1: `How many stairs for ${c === 8 ? 'an' : 'a'} ${c} ft ceiling?`, rise: a.s.rise,
      intro: `${same ? `${a.s.n} risers with either 2×10 or 2×12 joists` : `${a.s.n} risers with 2×10 joists, ${b.s.n} with 2×12s`}. The stairs climb the wall plus the floor above it, so measure floor to floor.`,
    }) + section('It depends on the floor above', table(`${c} ft ceiling, ${fmt(a.s.run)} in run`, ['', ...rows.map(x => `${x.joist} joists`)], [
      ['Floor to floor', x => ft(x.s.rise)], ['Risers', x => x.s.n], ['Riser height', x => `${n(x.s.r)} in`], ['Treads', x => x.s.t], ['Total run', x => ft(x.s.totalRun)], ['Floor opening', x => `about ${ft(Math.round(x.opening))}`],
    ].map(([label, get]) => row([label, ...rows.map(get)])))
      + `<p style="margin-top:1rem">These start from a framed wall of ${n(wall)} in (precut studs and three plates), then add the joists and 3/4 in of subfloor. Finished flooring changes it again, so measure your own from finished floor to finished floor.</p><p>The floor opening is how long the hole must be to leave 6 ft 8 in of headroom over the steps, the US minimum.</p>`)
      + section('Notched stringers this long', '<p>A full flight is well past the 6 ft that a notched 2×12 can cross on its own. Inside a house the stringers usually sit against a wall or on a framed wall below. If yours will hang free, ask your building office or use solid side stringers.</p>')
      + section('Other heights', `<ul class="links">${CEILINGS.filter(x => x[0] !== c).map(([k]) => `<li><a href="/stairs/${k}-foot-ceiling/">${k} ft ceiling</a></li>`).join('')}<li><a href="/stairs/">All heights</a></li></ul>`),
  };
}

const heightsIndex = {
  path: '/stairs/', nav: '/',
  title: 'How Many Steps Do I Need? Stairs by Height, 14 to 133 Inches',
  description: 'Find your deck or floor height and read off the number of risers, riser height, total run and stringer length. Each row opens the full layout.',
  body: crumbs(['/', 'Stair calculator'], [null, 'By height']) + `<section class="intro"><h1>How many steps do I need?</h1><p>Divide the total rise by 7 3/4 in and round up. Or find your height here and open it for the full layout.</p></section>`
    + section('', table('Decks and porches, 10 1/4 in run, top step one below the deck', ['Total rise', 'Risers', 'Height of each', 'Total run', '2×12 for each stringer'],
      HEIGHTS.map(h => { const s = stairs({ rise: h }); return row([`<a href="${heightPath(h)}">${h} in</a>`, s.n, `${n(s.r)} in`, ft(s.totalRun), ft(Math.ceil(s.need + 1))]); })))
    + section('Between floors', table('Floor to floor with 3/4 in subfloor', ['Ceiling, joists', 'Total rise', 'Risers', 'Height of each'],
      CEILINGS.flatMap(([c, wall]) => [['2×10', 9.25], ['2×12', 11.25]].map(([j, d]) => { const s = stairs({ rise: wall + d + 0.75 }); return row([`<a href="/stairs/${c}-foot-ceiling/">${c} ft, ${j}</a>`, ft(s.rise), s.n, `${n(s.r)} in`]); })))),
};

/* ---------- rafters ---------- */

function rafterTool({ h1, intro, pitch = 6 }) {
  const f = rafters({ span: 288, pitch, length: 288 });
  return toolHead({
    h1, intro, name: 'pitch', label: 'Pitch, inches up in every 12', value: pitch, min: 2, max: 18, answer: rafterAnswer(f),
    hint: 'A 6 in 12 roof climbs 6 in for every foot it runs. Drag the tape, or type it.',
    error: 'Type a pitch from 2 to 18, like 6 or 4 1/2.',
    controls: [
      measure('span', 'Building width, ft', '24', { min: 36, max: 720, unit: 12 }),
      measure('overhang', 'Overhang, in', '12', { min: 0, max: 48 }),
      choose('size', 'Rafter', '2x8', [['2x4', '2×4'], ['2x6', '2×6'], ['2x8', '2×8'], ['2x10', '2×10'], ['2x12', '2×12']], false),
      choose('ridge', 'Ridge board', 1.5, [[0, 'None'], [0.75, '3/4 in'], [1.5, '1 1/2 in']]),
      measure('seat', 'Birdsmouth seat, in', '3 1/2', { min: 1, max: 6 }),
      measure('length', 'Building length, ft', '24', { min: 0, max: 2400, unit: 12 }),
      choose('spacing', 'Rafters every', 16, [[12, '12 in'], [16, '16 in'], [19.2, '19.2 in'], [24, '24 in']]),
    ].join(''),
  }) + `<section id="result" style="padding-top:0">${rafterResult(f)}</section>` + printPack({
    heading: 'Print the cuts full size and trace them',
    lead: 'The plumb cut and the birdsmouth print at actual size on plain paper, with a job sheet for the rest.',
    figure: '',
    list: `<ul><li>One template for all three plumb lines: ridge, birdsmouth and tail</li><li>The birdsmouth, hooked over the bottom edge of the rafter</li><li>A job sheet with the lengths, saw angle and what to buy</li></ul>`,
  });
}

const rafterHome = {
  path: '/rafters/', script: 'rafters', image: 'rafters',
  title: 'Rafter Calculator with Birdsmouth: Length, Angles and Template',
  description: 'Set the roof pitch and building width to get the rafter length, plumb cut angle, birdsmouth and ridge height. Print the cuts full size and trace them.',
  body: rafterTool({
    h1: 'Rafter calculator', intro: 'Set the pitch and the width of the building. You get the length, the plumb cuts and the birdsmouth for a common rafter.',
  }) + section('How to cut a common rafter', `<ol class="steps">
<li><b>Crown up.</b> Sight along the board and work from the edge that bows up. That is the top of the rafter.</li>
<li><b>Ridge cut.</b> Draw a plumb line near one end. The template does it, or a framing square held at the pitch and 12.</li>
<li><b>Measure down the top edge.</b> From the ridge cut, mark the birdsmouth plumb line and the tail. Take both from the ridge, not one from the other.</li>
<li><b>Cut the birdsmouth.</b> Come up the plumb line from the bottom edge by the heel height, then draw the seat level from there.</li>
<li><b>Cut two and test them.</b> Stand the pair against the ridge board. When both seats sit flat on the walls, use one as the pattern.</li>
</ol>`) + section('Questions', qa([
    ['Where do I measure the building width?', 'Outside of one wall to outside of the other, across the framing, at the top plates.'],
    ['Do I subtract the ridge board?', 'Yes, half its thickness from each side. The calculator already does it. Choose "None" if the rafters meet each other with no ridge.'],
    ['How deep can a birdsmouth be?', 'The US residential code limits a notch at the end of a rafter to a quarter of its depth. On a 2×6 that is 1 3/8 in. On steep roofs a full 3 1/2 in seat goes past it, so shorten the seat or use a deeper rafter.'],
    ['How do I find the pitch of a roof I already have?', 'Hold a level flat with one end touching the underside of a rafter. Measure 12 in along the level, then straight up to the rafter from that point. Those inches are the pitch.'],
    ['Does this size the rafters for snow?', 'No. It gives you the shape of the cut. How big and how close together depends on span, snow load and lumber grade, so use your code\'s span tables.'],
  ])) + section('By pitch', `<ul class="links">${PITCHES.map(p => `<li><a href="${pitchPath(p)}">${p}/12 pitch</a></li>`).join('')}</ul>`),
};

const WIDTHS = [8, 10, 12, 14, 16, 20, 24, 28, 30, 32, 36, 40];

function pitchPage(p) {
  const one = rafters({ span: 288, pitch: p });
  const perFoot = 12 / one.cos;
  const sizes = ['2x6', '2x8', '2x10'].map(size => rafters({ span: 288, pitch: p, size }));
  return {
    path: pitchPath(p), script: 'rafters', nav: '/rafters/', image: 'rafters',
    title: `${p}/12 Pitch Rafters: Length Table, ${one.angle.toFixed(1)}° Cut and Birdsmouth`,
    description: `A ${p}/12 roof needs a ${one.angle.toFixed(1)} degree plumb cut and ${fmt(perFoot)} inches of rafter per foot of run. Lengths for buildings 8 to 40 ft wide, with birdsmouth sizes.`,
    body: crumbs(['/rafters/', 'Rafter calculator'], ['/rafters/pitches/', 'By pitch'], [null, `${p}/12`]) + rafterTool({
      h1: `Rafters for a ${p}/12 pitch`, pitch: p,
      intro: `Plumb cuts at ${one.angle.toFixed(1)}°, and ${n(perFoot)} in of rafter for every foot of run.`,
    }) + section('Rafter lengths', table(`${p}/12 pitch, 1 1/2 in ridge board`, ['Building width', 'Ridge to birdsmouth', 'With 12 in overhang', '2×8 to buy'],
      WIDTHS.map(w => { const f = rafters({ span: w * 12, pitch: p }); return row([`${w} ft`, ft(f.line), ft(f.edge), f.buy ? `${f.buy.length / 12} ft` : 'over 20 ft']); })))
      + section('Birdsmouth', table(`A 3 1/2 in seat has a ${fmt(sizes[0].heelCut)} in heel at this pitch`, ['Rafter', 'Notch depth', 'Limit', 'Longest seat', 'Height above plate'],
        sizes.map(f => row([f.size.replace('x', '×'), `${n(f.notch)} in`, `${n(f.maxNotch)} in`, f.maxSeat >= 3.5 ? 'any' : `${n(Math.floor(f.maxSeat * 8) / 8)} in`, `${n(f.above)} in`]))) + `<p style="margin-top:1rem">The limit is a quarter of the rafter's depth, the US residential code's rule for notches at the end of a rafter. "Any" means a full 3 1/2 in seat fits inside it. The seat still needs at least 1 1/2 in of bearing on the plate.</p>`)
      + section('Other pitches', `<ul class="links">${PITCHES.filter(x => x !== p).map(x => `<li><a href="${pitchPath(x)}">${x}/12 pitch</a></li>`).join('')}</ul>`),
  };
}

const pitchIndex = {
  path: '/rafters/pitches/', nav: '/rafters/', image: 'rafters',
  title: 'Roof Pitch Table: Angle and Rafter Length per Foot of Run',
  description: 'Roof pitch to degrees, rafter length for every foot of run, and the birdsmouth heel for a 3 1/2 inch seat, from 3/12 to 12/12.',
  body: crumbs(['/rafters/', 'Rafter calculator'], [null, 'By pitch']) + `<section class="intro"><h1>Roof pitch table</h1><p>Multiply your run in feet by the middle column to get the rafter length. Open a pitch for lengths by building width.</p></section>`
    + section('', table('Common rafters', ['Pitch', 'Plumb cut', 'Rafter per foot of run', 'Heel for a 3 1/2 in seat'], PITCHES.map(p => { const f = rafters({ span: 288, pitch: p }); return row([`<a href="${pitchPath(p)}">${p}/12</a>`, `${f.angle.toFixed(1)}°`, `${n(12 / f.cos)} in`, `${n(f.heelCut)} in`]); }))),
};

/* ---------- board and batten ---------- */

const b0 = battens({ wall: 144, height: 60 });
const battenHome = {
  path: '/board-and-batten/', script: 'battens', image: 'battens',
  title: 'Board and Batten Calculator: Even Spacing and Cut List',
  description: 'Set your wall width and get evenly spaced battens: the gap, the left edge of every batten and the cut list. No sliver at the end of the wall.',
  body: toolHead({
    h1: 'Board and batten calculator', intro: 'Set the width of your wall. You get an even gap, a mark for every batten and the cut list.',
    name: 'wall', label: 'Wall width, in inches', value: 144, min: 24, max: 360, answer: battenAnswer(b0),
    hint: 'Between the side walls, or to where the battens stop. Drag the tape, or type it, like 11\' 7.',
    error: "Type a width from 24 to 360 in, like 139 or 11' 7.",
    controls: [
      stepper('count', 'Battens', b0.n),
      measure('target', 'Gap to aim for, in', '16', { min: 4, max: 48 }),
      measure('batten', 'Batten width, in', '2 1/2', { min: 0.5, max: 12 }),
      choose('ends', 'Batten at each end', 'yes', [['yes', 'Yes'], ['no', 'No, start with a gap']], false),
      measure('height', 'Finished height, in', '60', { min: 12, max: 144 }),
      measure('base', 'Baseboard height, in', '5 1/2', { min: 0, max: 12 }),
      measure('rail', 'Top rail height, in', '3 1/2', { min: 0, max: 12 }),
    ].join(''),
  }) + `<section id="result" style="padding-top:0">${battenResult(b0)}</section>` + printPack({
    heading: 'Take the job sheet to the wall',
    lead: 'One page with the drawing, a mark for every batten and the cut list. The same pack opens the full-size stair and rafter templates.',
    figure: '', list: '',
  }) + section('How to set them evenly', `<ol class="steps">
<li><b>Put up the baseboard and the top rail first,</b> both level. The battens fit between them.</li>
<li><b>Measure each batten where it goes.</b> Few rooms are the same height all the way along. Cut a hair long and trim.</li>
<li><b>Cut a spacer.</b> A scrap the width of the gap is faster and more even than measuring each one.</li>
<li><b>Check the marks from the left wall</b> every third batten, so a small error in the spacer never travels far.</li>
<li><b>Hold each batten plumb with a level,</b> not against the last one.</li>
</ol>`) + section('Questions', qa([
    ['How far apart should battens be?', 'Most walls look right between 12 and 20 in. Wide rooms and tall walls take the bigger gaps. Try a few counts above and watch the drawing.'],
    ['An outlet lands right on a batten. Now what?', 'Add or remove one batten and every mark shifts. If one still hits, switch the ends from batten to gap, which moves the whole pattern by half a space.'],
    ['How tall should it go?', 'Common choices are about a third of the wall, about two thirds, or all the way up. Lining the top rail up with a door or window trim usually looks better than stopping halfway.'],
    ['Do battens need to hit studs?', 'No. Construction adhesive and brads hold them to drywall. Nail the top rail and baseboard into the studs.'],
  ])),
};

/* ---------- guides ---------- */

const g = stairs({ rise: 36 });
const howTo = {
  path: '/guides/how-to-cut-stair-stringers/', nav: '/',
  title: 'How to Cut Stair Stringers, Step by Step with Drawings',
  description: 'Lay out and cut a notched stair stringer from a 2×12: measure the rise, find the riser height, mark the board from one end, shorten the bottom and cut to the corner.',
  body: crumbs(['/', 'Stair calculator'], [null, 'How to cut stringers']) + `<section class="intro"><h1>How to cut stair stringers</h1><p>One worked example, a deck 36 in off the ground, from tape measure to test fit. Put your own height in <a href="/">the calculator</a> and the same drawings change to match.</p></section>`
    + section('1. Measure the total rise', '<p>Go straight down from the finished deck surface to whatever the bottom step will stand on. On sloping ground, hold a straight board level out from the deck and measure down where the stairs will land, not at the edge of the deck.</p>')
    + section('2. Work out the steps', `<div class="cols"><figure class="drawing">${svg(stairView(g), 'Side view of a five riser stair for a 36 inch deck')}</figure><div><p>Divide the rise by the tallest riser allowed, 7 3/4 in in most of the US, and round up. 36 ÷ 7 3/4 is 4.6, so five risers.</p><p>Then divide again to get the real height: 36 ÷ 5 is ${n(g.r)} in. Every riser is that, to within 3/8 in across the whole flight.</p><p>There is always one tread fewer than risers when the top step is the deck itself: four here. At ${n(g.run)} in each, the stairs reach out ${ft(g.totalRun)}.</p></div></div>`)
    + section('3. Mark the edge from one point', `<p>Pick a straight 2×12, find the crown and work on that edge. Hook the tape on mark 1 and tick every number without moving it. If you step a square along instead, each small slip adds to the last.</p><div class="scroll" tabindex="0" role="region" aria-label="Stringer board with its marks, scrolls sideways">${svg(boardView(g), 'A 2×12 with five marks along the edge and four notches drawn', 'fixed')}</div>`)
    + section('4. Draw the notches', `<p>Clamp stair gauges to a framing square at ${n(g.r)} on the tongue and ${n(g.run)} on the blade. Set the two gauges on neighbouring marks and draw round the corner. Do that between every pair. Or <a href="/stair-stringer-template/">print the notches full size</a> and trace them.</p>`)
    + section('5. Shorten the bottom', `<p>The first riser on the board is one tread thickness less than the others: ${n(g.r)} minus 1 is ${n(g.bottomRiser)} in. When the treads go on, the bottom step gains that inch back and every step ends up the same. Skip this and the first step is an inch too tall and the last one an inch too short.</p>`)
    + section('6. Cut to the corner and stop', `<p>Run the circular saw up to the inside corner and no further, then finish with a handsaw or jigsaw. What is left behind the notches, ${n(g.throat)} in here, carries the stairs. The US deck guide asks for at least 5.</p>`)
    + section('7. Test one, then copy it', `<p>Stand it in place. The top belongs ${n(g.topDrop)} in below the deck surface: one riser plus the tread. Lay a scrap of tread on a step and check it with a level. If it is right, trace this one onto the rest rather than laying each out again.</p>`),
};

const limits = {
  path: '/guides/stair-rise-and-run/', nav: '/',
  title: 'Stair Rise and Run: US and Canadian Limits for Houses',
  description: 'Maximum riser height, minimum tread run, how even the steps must be and stringer limits for house stairs and decks in the US and Canada, with sources.',
  body: crumbs(['/', 'Stair calculator'], [null, 'Rise and run']) + `<section class="intro"><h1>Stair rise and run limits</h1><p>For stairs inside or outside one home. Your city can change any of these, so check before you build.</p></section>`
    + section('', table('House stairs', ['', 'United States', 'Canada'], [
      row(['Tallest riser', '7 3/4 in (196 mm)', '200 mm (7 7/8 in)']),
      row(['Shortest riser', 'no limit', '125 mm (4 15/16 in)']),
      row(['Shortest run', '10 in (254 mm)', '255 mm (10 1/16 in)']),
      row(['Longest run', 'no limit', '355 mm (14 in)']),
      row(['Difference across a flight', 'up to 3/8 in', 'up to 10 mm, 5 mm between neighbours']),
      row(['Narrowest stair', '36 in', '860 mm (about 34 in)']),
      row(['Wood behind a notch', '5 in (deck guide)', '90 mm (about 3 5/8 in)']),
      row(['Notched stringer with no support below', '6 ft of run (deck guide)', 'ask your building office']),
    ], '')) + section('Where a common size trips people up', `<p><b>A 10 in run fails in Canada.</b> The minimum is 255 mm and 10 in is 254. The calculator starts at 10 1/4 in, which passes in both countries.</p><p><b>Some states allow taller risers.</b> Connecticut's code, for one, goes to 8 1/4 in. If yours does, use the plus and minus buttons in the calculator to take a step out.</p>`)
    + section('Sources', `<ul>
<li>US risers and treads: <a href="https://www.placer.ca.gov/DocumentCenter/View/3303/Residential-Stairs-PDF?bidId=">Placer County, California, residential stairs handout</a> (R311.7.5)</li>
<li>US notched stringers: <a href="https://docs.legis.wisconsin.gov/code/admin_code/sps/safety_and_buildings_and_environment/320_325/325_b.pdf">Wisconsin code, deck appendix</a>, which follows the American Wood Council's <a href="https://cms7files.revize.com/watertownct/Departments/Building%20Inspectors/AWC-DCA62015-DeckGuide-1804.pdf">deck construction guide, DCA 6</a></li>
<li>Taller risers: <a href="https://portal.ct.gov/-/media/DAS/Office-of-State-Building-Inspector/2022-State-Codes/2022-CSBC-Final.pdf">2022 Connecticut State Building Code</a></li>
<li>Canada: <a href="https://www.tillsonburg.ca/media/gxybl3cq/doing-it-right-stairs-2026.pdf">Town of Tillsonburg stairs guide</a> and <a href="https://www.barrie.ca/node/15568">City of Barrie, stairs in houses</a>, both on the Ontario Building Code, whose private-stair sizes match the national code</li>
</ul>`),
};

/* ---------- the rest ---------- */

const contact = {
  path: '/contact/', title: 'Contact Mark & Cut', description: 'Questions, refunds, a number that looks wrong, or a calculator you want.',
  body: `<section class="intro"><h1>Contact</h1><p>A number that looks wrong, a question about a purchase, or a calculator you wish existed.</p></section>
<section style="padding-top:0"><form class="contact" name="contact" method="POST" action="/thanks/" data-netlify="true" netlify-honeypot="website">
<input type="hidden" name="form-name" value="contact"><p hidden><label>Leave this empty <input name="website"></label></p>
<label>Your email <input type="email" name="email" required autocomplete="email"></label>
<label>Message <textarea name="message" rows="6" required></textarea></label>
<p class="small">About a purchase? Use the email address on your receipt.</p>
<div><button class="go">Send message</button></div></form></section>`,
};

const thanks = { path: '/thanks/', index: false, title: 'Message sent', description: 'Message sent.', body: '<section class="intro"><h1>Message sent</h1><p>You will get a reply at the address you gave. <a href="/">Back to the calculator</a></p></section>' };

const terms = {
  path: '/terms/', title: 'Terms and Privacy: Mark & Cut', description: 'What the print pack includes, how refunds work, and what the site does and does not collect.',
  body: `<section class="intro"><h1>Terms and privacy</h1></section>`
    + section('What you buy', '<p>The print pack opens the printable PDFs for the stair, rafter and board and batten calculators, for 30 days or for good depending on which you choose. It is one payment and never renews. One purchase works on up to five devices.</p><p>It is sold by TheCozyHQ in Ontario, Canada. Refund requests go through the <a href="/contact/">contact page</a>.</p>')
    + section('Check before you cut', '<p>The calculators and printouts help you lay out a cut. They are not an engineered design and they do not know your lumber, your loads or your local code. Check the numbers against your site and with your building office. You are responsible for what you build.</p>')
    + section('Privacy', '<p>What you type into the calculators stays on your device. There are no ads and no tracking cookies.</p><p>Stripe takes the payment. It shares your name, email and receipt with the seller, never your card number. The site keeps the checkout number and a random ID for each device that opens the pack, so one payment cannot be passed around without limit. The contact form keeps what you send until your question is dealt with. Netlify hosts the site and keeps ordinary server logs.</p>'),
};

const unlockPage = {
  path: '/unlock/', index: false, script: 'unlock', title: 'Your print pack', description: 'Your print pack.',
  body: `<section id="wait" class="intro"><h1>Opening your print pack</h1><p>One moment.</p></section>
<section id="paid" class="intro" hidden><h1>Your print pack is open</h1><p style="margin-bottom:1.2rem">Thank you. <span id="until"></span></p><p style="margin-bottom:2rem"><a class="go" id="back" href="/#print">Go back and make my PDF</a></p>
<h2>Keep this link</h2><p style="font-size:1.0625rem;margin-bottom:.8rem">It opens the pack on your other devices, up to five in all. Text or email it to yourself now.</p><div class="copyrow"><input id="link" readonly aria-label="Your link"><button type="button" id="copy">Copy</button></div></section>
<section id="already" class="intro" hidden><h1>Your print pack is open on this device</h1><p><a href="/#print">Go to the calculator</a></p></section>
<section id="nothing" class="intro" hidden><h1>Nothing to open yet</h1><p>This page opens the print pack after you pay. <a href="/#print">See what is in it</a></p></section>
<section id="too-many" class="intro" hidden><h1>This link is already on five devices</h1><p>That is the limit for one purchase. If they are all yours and you need another, <a href="/contact/">send a message</a> with the email on your receipt.</p></section>
<section id="bad-link" class="intro" hidden><h1>That link is incomplete</h1><p>Open the full link you were sent to after paying. If you have lost it, <a href="/contact/">send a message</a> with the email on your receipt.</p></section>
<noscript><section><p>Turn on JavaScript to open your print pack.</p></section></noscript>`,
};

const notFound = { path: '/404.html', index: false, title: 'Page not found', description: 'Page not found.', body: '<section class="intro"><h1>No page here</h1><p>Try the <a href="/">stair calculator</a>, <a href="/rafters/">rafters</a> or <a href="/board-and-batten/">board and batten</a>.</p></section>' };

export const pages = [home, template, heightsIndex, ...HEIGHTS.map(heightPage), ...CEILINGS.map(ceilingPage), rafterHome, pitchIndex, ...PITCHES.map(pitchPage), battenHome, howTo, limits, contact, thanks, terms, unlockPage, notFound]
  .map(p => ({ path: p.path, index: p.index !== false, html: page(p) }));
