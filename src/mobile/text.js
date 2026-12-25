// Everything the app says, in English and Spanish.
import { fmt, feet } from '../lib/inches.js';

// 7 3/16 -> "seven and three sixteenths", so the phone reads it out properly
const PART = { en: { 2: 'half', 4: 'quarter', 8: 'eighth', 16: 'sixteenth' }, es: { 2: 'medio', 4: 'cuarto', 8: 'octavo', 16: 'dieciseisavo' } };
export function spoken(x, lang) {
  const r = Math.round(x * 16) / 16, ft = r >= 96 ? Math.floor(r / 12) : 0, [whole, frac] = split(fmt(r - ft * 12));
  const out = [];
  if (ft) out.push(lang === 'es' ? `${ft} pies` : `${ft} feet`);
  if (whole && !(ft && whole === '0')) out.push(whole);
  if (frac) {
    const [a, b] = frac.split('/').map(Number), name = PART[lang][b];
    const part = b === 2 ? (lang === 'es' ? 'media' : whole ? 'a half' : 'half') : lang === 'es' ? `${a === 1 ? 'un' : a} ${name}${a > 1 ? 's' : ''}` : `${a === 1 ? (whole ? 'a' : 'one') : a} ${name}${a > 1 ? 's' : ''}`;
    const alone = ft && (!whole || whole === '0');                      // 9 ft 1/2 in is not nine and a half feet
    out.push(alone ? (lang === 'es' ? `y ${part} pulgada` : `and ${part.replace(/^half/, 'a half')} inch`) : whole ? (lang === 'es' ? 'y ' : 'and ') + part : part);
  }
  return out.join(' ') || '0';
}
const split = s => { const m = s.match(/^(?:(\d+)(?: |$))?(\d+\/\d+)?$/) || []; return [m[1] || '', m[2] || '']; };

// Drawings and lengths come with ft and in
export const pies = s => s.replace(/(^|[^\d])1 ft\b/g, '$11 pie').replace(/(\d) ft\b/g, '$1 pies').replace(/ in\b/g, ' pulg');

const count = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const cuenta = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const big = s => s[0].toUpperCase() + s.slice(1);
const b = s => s.replace('x', '×');

const en = {
  lang: 'en', other: 'Español',
  len: x => feet(x), inch: x => `${fmt(x)} in`,
  ask: 'What are you cutting?',
  jobs: {
    stairs: ['Stairs', 'Stringers for a deck, porch or basement'],
    rafters: ['Rafters', 'Common rafters for a gable roof'],
    battens: ['Board and batten', 'An accent wall with even gaps'],
    pickets: ['Railing', 'Pickets with the same gap all the way'],
  },
  saved: 'Your jobs', remove: 'Remove',
  savedName: { stairs: s => `Stairs, ${feet(s.rise)} rise`, rafters: f => `${fmt(f.pitch)}/12 rafters, ${feet(f.span)} wide`, battens: x => `${feet(x.wall)} wall`, pickets: x => `${feet(x.opening)} railing` },
  free: (n, life, month) => `<b>${n === 1 ? '1 free job' : `${n} free jobs`} left.</b> After that it is ${life} once, or ${month} for 30 days. No subscription.`,
  spent: (life, month) => `<b>Free jobs used.</b> ${life} once, or ${month} for 30 days. No subscription.`,
  open: until => until ? `<b>Everything is open</b> until ${new Date(until).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.` : '<b>Everything is open.</b> It is yours for good.',
  see: 'See prices', install: 'Put it on my phone', installIos: 'Tap Share, then "Add to Home Screen". It opens like any other app and works with no signal.',
  site: 'Calculators on the web', help: 'Something looks wrong?',
  back: 'Back', next: 'Next', done: 'Done', close: 'Close', mark: 'Mark the board', markWall: 'Mark the wall', markRail: 'Mark the rails', print: 'Print', share: 'Share', less: 'One sixteenth less', more: 'One sixteenth more',
  type: 'Tap to type it',
  dial: { stairs: 'Total rise', rafters: 'Pitch, inches up in every 12', battens: 'Wall width', pickets: 'Opening between posts' },
  hint: { stairs: 'Top of the deck straight down to where the bottom step stands', rafters: 'How far it climbs for each foot it runs', battens: 'Between the side walls', pickets: 'Inside face to inside face' },
  fields: {
    run: 'Tread run', risers: 'Risers', top: 'Top step', board: 'Board', tread: 'Treads', width: 'Stair width', spacing: 'Every', code: 'Code',
    span: 'Building width', overhang: 'Overhang', size: 'Rafter', ridge: 'Ridge board', seat: 'Seat', length: 'Building length',
    count: 'How many', target: 'Gap to aim for', batten: 'Batten', ends: 'At each end', height: 'Height', base: 'Baseboard', rail: 'Top rail', picket: 'Picket',
  },
  picks: {
    top: { below: 'One step down', level: 'Level with deck' }, board: { '2x12': '2×12', '2x10': '2×10' }, tread: { 1: '1 in deck board', 1.5: '1 1/2 in lumber' }, code: { us: 'United States', ca: 'Canada' },
    size: { '2x4': '2×4', '2x6': '2×6', '2x8': '2×8', '2x10': '2×10', '2x12': '2×12' }, ridge: { 0: 'None', 0.75: '3/4 in', 1.5: '1 1/2 in' }, ends: { yes: 'A batten', no: 'A gap' },
  },
  answer: {
    stairs: s => s.t < 1 ? `<b>One step</b> of ${fmt(s.r)} in. No stringer needed.` : `<b>${s.n} ${s.n === 1 ? 'riser' : 'risers'}</b> at ${fmt(s.r)} in<br><b>${s.t} ${s.t === 1 ? 'tread' : 'treads'}</b> at ${fmt(s.run)} in`,
    rafters: f => `<b>${feet(f.line)}</b> to the birdsmouth<br><b>${feet(f.edge)}</b> with the tail`,
    battens: x => `<b>${x.n} battens</b><br>${fmt(x.gap)} in between them`,
    pickets: x => `<b>${x.n} ${x.n === 1 ? 'picket' : 'pickets'}</b><br>${fmt(x.gap)} in between them`,
  },
  warn: {
    riser: s => s.r > 7 ? `Risers are over the ${s.code === 'us' ? '7 3/4 in' : '200 mm'} limit. Add a step.` : 'Risers are under the 125 mm minimum. Take a step out.',
    run: s => s.code === 'us' ? 'Tread run is under the 10 in minimum.' : 'Tread run is outside 255 to 355 mm.',
    throat: s => `Only ${fmt(s.throat)} in of wood is left behind the notches. ${s.board === '2x10' ? 'Use a 2×12.' : 'Shorten the run.'}`,
    span: () => 'Total run is over 6 ft. Hold the stringers up partway with a wall or post.',
    notch: f => `The birdsmouth is over a quarter of the rafter. Keep the seat to ${fmt(Math.floor(f.maxSeat * 8) / 8)} in.`,
    gap: x => x.gap > 0 ? `Gaps must stay under ${x.code === 'us' ? '4 in' : '100 mm'}. Add a picket.` : 'That many will not fit. Take one out.',
  },
  pad: { ft: 'ft', clear: 'Clear', set: 'Set', bad: (a, z) => `Between ${a} and ${z}` },
  say: 'Read it out loud', mute: 'Stop reading',
  of: (i, n) => `${i} of ${n}`,
  guide: {
    stairs: s => {
      const two = s.buy && s.buy.per > 1;
      return [
        { t: 'Pick your boards', big: [s.buy ? `${big(count[s.buy.boards] || String(s.buy.boards))} ${b(s.board)}${s.buy.boards > 1 ? 's' : ''}, ${s.buy.length / 12} ft` : `A ${b(s.board)} longer than 20 ft`], p: s.buy ? `That gives ${s.count} stringers${two ? `, ${count[s.buy.per]} from each board` : ''}. Leave behind any with a big knot along one edge.` : 'Nothing in stock is long enough. Plan a landing partway.', see: 'plan' },
        { t: 'Find the crown', p: 'Sight down the board like a rifle. One edge bows up a little. That is the crown, and it is the edge you notch.', see: 'crown' },
        { t: 'Mark 1', nums: [Math.ceil(s.first * 2) / 2 + 0.5], p: 'Measure this far in from the end of the board, along the crown edge. Every other mark is measured from here.', see: 'one' },
        { t: 'Tick these from mark 1', list: s.marks.slice(1), from: 2, p: 'Hook the tape on mark 1 and leave it there until the last one is done.', see: 'marks' },
        { t: 'Set the square', nums: [s.r, s.run], tags: ['on the tongue', 'on the blade'], p: 'Put both numbers on the edge of the board, on two marks side by side.', see: 'square' },
        { t: s.t === 1 ? 'Draw the step' : `Draw all ${s.t} steps`, p: 'Draw round the corner of the square, then slide it to the next pair of marks. The points should land on your ticks every time.', see: 'steps' },
        { t: 'Shorten the bottom', nums: [s.bottomRiser], p: `Draw the first riser only this long, then a line square to it. That is the floor cut. The tread makes up the difference.`, see: 'bottom' },
        { t: 'Finish the top', p: 'From the last mark, carry the riser line right across the board. That is the cut that sits against the deck.', see: 'top' },
        { t: 'Cut to the corner and stop', p: 'Run the saw up to each inside corner, no further, and finish with a handsaw. Past the corner you cut into the wood that holds you up.', see: 'cut' },
        { t: 'Try it, then trace it', nums: [s.topDrop], p: `Stand it in place. The top sits this far below the deck surface. If a level on a scrap tread reads flat, trace this one for the other ${count[s.count - 1] || s.count - 1}.`, see: 'cut' },
      ];
    },
    rafters: f => [
      { t: 'Pick your boards', big: [`${b(f.size)}, ${f.buy ? f.buy.length / 12 + ' ft' : 'over 20 ft'}`], p: `Each rafter needs at least ${feet(f.need)}.${f.perSide ? ` You need ${f.perSide * 2}, ${f.perSide} a side.` : ''}`, see: 'plan' },
      { t: 'Find the crown', p: 'Sight down the board. The edge that bows up is the crown, and it goes up on the roof.', see: 'crown' },
      { t: 'Ridge cut', big: [`${f.angle.toFixed(1)}°`], tags: [`or ${fmt(f.pitch)} and 12 on the square`], p: 'Near one end, draw a line at this angle right across the board.', see: 'ridge' },
      { t: 'Down to the birdsmouth', nums: [f.line], p: 'Measure along the top edge from the ridge cut. Draw the same leaning line across the board here.', see: 'line' },
      { t: 'Heel', nums: [f.heelCut], p: 'Go up that line from the bottom edge by this much and make a tick.', see: 'mouth' },
      { t: 'Seat', nums: [f.seat], p: 'From the tick, draw square to the line toward the ridge, this long. It comes out on the bottom edge.', see: 'mouth' },
      { t: 'Tail', nums: [f.edge], p: 'Measure from the ridge cut again, not from the birdsmouth, and draw the last leaning line.', see: 'tail' },
      { t: 'Cut two and test them', nums: [f.ridgeTop], p: 'Stand the pair against the ridge board. The top of the ridge sits this far above the wall plates. When both seats sit flat, use one as your pattern.', see: 'roof' },
    ],
    battens: x => [
      { t: 'Cut list', big: [`${x.n} at ${fmt(x.cut)} in`], p: `Battens, ${fmt(x.batten)} in wide. You also need ${feet(x.wall)} of baseboard and the same of top rail.`, see: 'wall' },
      { t: 'Base and rail first', p: 'Put both up level. The battens fit between them.', see: 'wall' },
      { t: 'Cut a spacer', nums: [x.gap], p: 'One scrap this wide. Slide it along instead of measuring every gap.', see: 'wall' },
      { t: 'Tick these from the left wall', list: x.left.slice(x.ends ? 1 : 0), from: x.ends ? 2 : 1, p: `Each tick is the left edge of a batten.${x.ends ? ' The first one goes tight to the wall.' : ''}`, see: 'wall' },
      { t: 'Put them up', p: 'Hold each one against the spacer and check it with a level. Back to your ticks every third one, so nothing creeps.', see: 'wall' },
    ],
    pickets: x => [
      { t: 'Cut list', big: [`${x.n} at ${fmt(x.height)} in`], p: `Pickets, ${fmt(x.picket)} in wide.`, see: 'rail' },
      { t: 'Cut a spacer', nums: [x.gap], p: 'One block this wide sets every gap, including the one at each post.', see: 'rail' },
      { t: 'Tick these from the left post', list: x.left, from: 1, p: 'Clamp the top and bottom rails together and mark both at once. Each tick is the left edge of a picket.', see: 'rail' },
      { t: 'Screw them on', p: 'Start in the middle and work out to each post. Keep each one plumb.', see: 'rail' },
      { t: 'Last check', big: [x.code === 'us' ? 'Under 4 in' : 'Under 100 mm'], p: 'A ball that size must not fit through any gap. Try the widest one you can find.', see: 'rail' },
    ],
  },
  pay: {
    title: 'Keep every job open', spent: 'Your two free jobs are used',
    points: ['Every board marked step by step', 'Full-size printouts you can trace', 'Works with no signal, on up to five devices'],
    life: 'Yours for good', lifeSub: 'One payment', month: '30 days', monthSub: 'One payment, it never renews',
    note: 'Checkout runs on Stripe. The seller shows as TheCozyHQ.', storeNote: 'Paid through your app store account.',
    have: 'Already paid?', paste: 'Paste the link from your purchase page', open: 'Open it', bad: 'That link did not work. Copy the whole address from the page you saw after paying.', full: 'That purchase is already on five devices.', restore: 'Restore my purchase', failed: 'The purchase did not go through. Nothing was charged.', none: 'No earlier purchase found on this account.',
  },
  paper: { title: 'Print it full size', size: 'Paper', letter: 'Letter', a4: 'A4', six: 'The printed 6 in line measures', help: 'Leave it at 6 the first time. If your tape says different, type what it says and print again.', go: 'Make the PDF', tip: 'Choose "Actual size" when you print.', sheet: 'Print the job sheet', none: 'One page with the drawing, the marks and the cut list.' },
  shareText: 'Same numbers, already filled in:',
};

const es = {
  ...en,
  lang: 'es', other: 'English',
  len: x => pies(feet(x)), inch: x => `${fmt(x)} pulg`,
  ask: '¿Qué vas a cortar?',
  jobs: {
    stairs: ['Escaleras', 'Largueros para terraza, porche o sótano'],
    rafters: ['Cabrios', 'Cabrios comunes para techo de dos aguas'],
    battens: ['Pared con listones', 'Espacios iguales en toda la pared'],
    pickets: ['Barandal', 'Balaustres con el mismo espacio'],
  },
  saved: 'Tus trabajos', remove: 'Quitar',
  savedName: { stairs: s => `Escalera, ${es.len(s.rise)} de alto`, rafters: f => `Cabrios ${fmt(f.pitch)}/12, ${es.len(f.span)}`, battens: x => `Pared de ${es.len(x.wall)}`, pickets: x => `Barandal de ${es.len(x.opening)}` },
  free: (n, life, month) => `<b>${n === 1 ? 'Te queda 1 trabajo gratis' : `Te quedan ${n} trabajos gratis`}.</b> Después cuesta ${life} una sola vez, o ${month} por 30 días. Sin suscripción.`,
  spent: (life, month) => `<b>Ya usaste los trabajos gratis.</b> ${life} una sola vez, o ${month} por 30 días. Sin suscripción.`,
  open: until => until ? `<b>Todo está abierto</b> hasta el ${new Date(until).toLocaleDateString('es-US', { month: 'long', day: 'numeric' })}.` : '<b>Todo está abierto.</b> Es tuyo para siempre.',
  see: 'Ver precios', install: 'Ponerla en mi teléfono', installIos: 'Toca Compartir y luego "Agregar a inicio". Se abre como cualquier app y funciona sin señal.',
  site: 'Calculadoras en la web', help: '¿Algo se ve mal?',
  back: 'Atrás', next: 'Siguiente', done: 'Listo', close: 'Cerrar', mark: 'Marcar la tabla', markWall: 'Marcar la pared', markRail: 'Marcar los rieles', print: 'Imprimir', share: 'Compartir', less: 'Un dieciseisavo menos', more: 'Un dieciseisavo más',
  type: 'Toca para escribirlo',
  dial: { stairs: 'Altura total', rafters: 'Pendiente, pulgadas por cada 12', battens: 'Ancho de la pared', pickets: 'Espacio entre postes' },
  hint: { stairs: 'De la terraza terminada directo hacia abajo, hasta donde va el primer escalón', rafters: 'Lo que sube por cada pie que avanza', battens: 'De pared a pared', pickets: 'De cara interior a cara interior' },
  fields: {
    run: 'Huella', risers: 'Contrahuellas', top: 'Escalón de arriba', board: 'Tabla', tread: 'Material de huella', width: 'Ancho', spacing: 'Cada', code: 'Código',
    span: 'Ancho del edificio', overhang: 'Alero', size: 'Cabrio', ridge: 'Cumbrera', seat: 'Asiento', length: 'Largo del edificio',
    count: 'Cuántos', target: 'Espacio deseado', batten: 'Listón', ends: 'En cada extremo', height: 'Altura', base: 'Zócalo', rail: 'Riel de arriba', picket: 'Balaustre',
  },
  picks: {
    top: { below: 'Uno más abajo', level: 'A nivel de terraza' }, board: { '2x12': '2×12', '2x10': '2×10' }, tread: { 1: 'Tabla de 1 pulg', 1.5: 'Madera de 1 1/2' }, code: { us: 'Estados Unidos', ca: 'Canadá' },
    size: en.picks.size, ridge: { 0: 'Ninguna', 0.75: '3/4 pulg', 1.5: '1 1/2 pulg' }, ends: { yes: 'Un listón', no: 'Un espacio' },
  },
  answer: {
    stairs: s => s.t < 1 ? `<b>Un escalón</b> de ${fmt(s.r)} pulg. No lleva larguero.` : `<b>${s.n} ${s.n === 1 ? 'contrahuella' : 'contrahuellas'}</b> de ${fmt(s.r)}<br><b>${s.t} ${s.t === 1 ? 'huella' : 'huellas'}</b> de ${fmt(s.run)} pulg`,
    rafters: f => `<b>${es.len(f.line)}</b> a la boca de pájaro<br><b>${es.len(f.edge)}</b> con el alero`,
    battens: x => `<b>${x.n} listones</b><br>${fmt(x.gap)} pulg entre ellos`,
    pickets: x => `<b>${x.n} ${x.n === 1 ? 'balaustre' : 'balaustres'}</b><br>${fmt(x.gap)} pulg entre ellos`,
  },
  warn: {
    riser: s => s.r > 7 ? `Las contrahuellas pasan el límite de ${s.code === 'us' ? '7 3/4 pulg' : '200 mm'}. Agrega un escalón.` : 'Las contrahuellas no llegan al mínimo de 125 mm. Quita un escalón.',
    run: s => s.code === 'us' ? 'La huella no llega al mínimo de 10 pulg.' : 'La huella está fuera de 255 a 355 mm.',
    throat: s => `Solo quedan ${fmt(s.throat)} pulg de madera detrás de los cortes. ${s.board === '2x10' ? 'Usa un 2×12.' : 'Acorta la huella.'}`,
    span: () => 'Son más de 6 pies de largo. Apoya los largueros a la mitad con una pared o un poste.',
    notch: f => `La boca de pájaro pasa de un cuarto del cabrio. Deja el asiento en ${fmt(Math.floor(f.maxSeat * 8) / 8)} pulg.`,
    gap: x => x.gap > 0 ? `El espacio debe ser menor de ${x.code === 'us' ? '4 pulg' : '100 mm'}. Agrega un balaustre.` : 'No caben tantos. Quita uno.',
  },
  pad: { ft: 'pies', clear: 'Borrar', set: 'Poner', bad: (a, z) => `Entre ${a} y ${z}` },
  say: 'Leer en voz alta', mute: 'Dejar de leer',
  of: (i, n) => `${i} de ${n}`,
  guide: {
    stairs: s => {
      const two = s.buy && s.buy.per > 1;
      return [
        { t: 'Escoge las tablas', big: [s.buy ? `${big(cuenta[s.buy.boards] || String(s.buy.boards))} de ${b(s.board)}, ${s.buy.length / 12} pies` : `Un ${b(s.board)} de más de 20 pies`], p: s.buy ? `Salen ${s.count} largueros${two ? `, ${s.buy.per === 2 ? 'dos' : s.buy.per} de cada tabla` : ''}. Deja las que tengan un nudo grande en la orilla.` : 'No hay tabla tan larga. Haz un descanso a la mitad.', see: 'plan' },
        { t: 'Busca la comba', p: 'Mira la tabla de canto, como apuntando. Una orilla se arquea un poco hacia arriba. Esa es la comba, y ahí van los cortes.', see: 'crown' },
        { t: 'Marca 1', nums: [Math.ceil(s.first * 2) / 2 + 0.5], p: 'Mide esto desde la punta de la tabla, por la orilla de la comba. Todas las demás marcas se miden desde aquí.', see: 'one' },
        { t: 'Marca estas desde la 1', list: s.marks.slice(1), from: 2, p: 'Engancha la cinta en la marca 1 y no la muevas hasta terminar.', see: 'marks' },
        { t: 'Pon la escuadra', nums: [s.r, s.run], tags: ['en el brazo corto', 'en el brazo largo'], p: 'Pon los dos números en la orilla de la tabla, sobre dos marcas seguidas.', see: 'square' },
        { t: s.t === 1 ? 'Dibuja el escalón' : `Dibuja los ${s.t} escalones`, p: 'Traza por la esquina de la escuadra y pásala al siguiente par de marcas. Las puntas deben caer en tus marcas cada vez.', see: 'steps' },
        { t: 'Acorta el de abajo', nums: [s.bottomRiser], p: `Dibuja la primera contrahuella solo de este largo, y luego una línea a escuadra. Ese es el corte del piso. La huella repone lo que falta.`, see: 'bottom' },
        { t: 'Termina arriba', p: 'Desde la última marca, lleva la línea de la contrahuella hasta el otro lado de la tabla. Ese corte va contra la terraza.', see: 'top' },
        { t: 'Corta hasta la esquina y para', p: 'Llega con la sierra hasta cada esquina, no más, y termina con serrucho. Si te pasas, debilitas la madera que te sostiene.', see: 'cut' },
        { t: 'Pruébalo y luego cópialo', nums: [s.topDrop], p: 'Páralo en su lugar. La parte de arriba queda esto por debajo de la terraza. Si el nivel sale bien sobre un pedazo de huella, úsalo de patrón para los demás.', see: 'cut' },
      ];
    },
    rafters: f => [
      { t: 'Escoge las tablas', big: [`${b(f.size)}, ${f.buy ? f.buy.length / 12 + ' pies' : 'más de 20 pies'}`], p: `Cada cabrio necesita al menos ${es.len(f.need)}.${f.perSide ? ` Son ${f.perSide * 2}, ${f.perSide} por lado.` : ''}`, see: 'plan' },
      { t: 'Busca la comba', p: 'Mira la tabla de canto. La orilla que se arquea va hacia arriba en el techo.', see: 'crown' },
      { t: 'Corte de cumbrera', big: [`${f.angle.toFixed(1)}°`], tags: [`o ${fmt(f.pitch)} y 12 en la escuadra`], p: 'Cerca de una punta, traza una línea a este ángulo de lado a lado.', see: 'ridge' },
      { t: 'Hasta la boca de pájaro', nums: [f.line], p: 'Mide por la orilla de arriba desde el corte de cumbrera. Traza ahí la misma línea inclinada.', see: 'line' },
      { t: 'Talón', nums: [f.heelCut], p: 'Sube esto por esa línea desde la orilla de abajo y haz una marca.', see: 'mouth' },
      { t: 'Asiento', nums: [f.seat], p: 'Desde la marca, traza a escuadra hacia la cumbrera, de este largo. Sale en la orilla de abajo.', see: 'mouth' },
      { t: 'Punta del alero', nums: [f.edge], p: 'Mide otra vez desde el corte de cumbrera, no desde la boca, y traza la última línea inclinada.', see: 'tail' },
      { t: 'Corta dos y pruébalos', nums: [f.ridgeTop], p: 'Para el par contra la cumbrera. La cumbrera queda esto por encima de las soleras. Si los dos asientos quedan planos, usa uno de patrón.', see: 'roof' },
    ],
    battens: x => [
      { t: 'Lista de cortes', big: [`${x.n} de ${fmt(x.cut)} pulg`], p: `Listones de ${fmt(x.batten)} pulg de ancho. También necesitas ${es.len(x.wall)} de zócalo y lo mismo de riel.`, see: 'wall' },
      { t: 'Primero zócalo y riel', p: 'Ponlos a nivel. Los listones van entre los dos.', see: 'wall' },
      { t: 'Corta un separador', nums: [x.gap], p: 'Un pedazo de este ancho. Córrelo en vez de medir cada espacio.', see: 'wall' },
      { t: 'Marca desde la pared izquierda', list: x.left.slice(x.ends ? 1 : 0), from: x.ends ? 2 : 1, p: `Cada marca es la orilla izquierda de un listón.${x.ends ? ' El primero va pegado a la pared.' : ''}`, see: 'wall' },
      { t: 'Ponlos', p: 'Pega cada uno al separador y revísalo con nivel. Compara con tus marcas cada tres, para que no se corra.', see: 'wall' },
    ],
    pickets: x => [
      { t: 'Lista de cortes', big: [`${x.n} de ${fmt(x.height)} pulg`], p: `Balaustres de ${fmt(x.picket)} pulg de ancho.`, see: 'rail' },
      { t: 'Corta un separador', nums: [x.gap], p: 'Un bloque de este ancho da todos los espacios, también junto a los postes.', see: 'rail' },
      { t: 'Marca desde el poste izquierdo', list: x.left, from: 1, p: 'Prensa juntos el riel de arriba y el de abajo y marca los dos a la vez. Cada marca es la orilla izquierda de un balaustre.', see: 'rail' },
      { t: 'Atorníllalos', p: 'Empieza en el centro y avanza hacia los postes. Que cada uno quede a plomo.', see: 'rail' },
      { t: 'Última revisión', big: [x.code === 'us' ? 'Menos de 4 pulg' : 'Menos de 100 mm'], p: 'Una pelota de ese tamaño no debe pasar por ningún espacio. Prueba el más ancho.', see: 'rail' },
    ],
  },
  pay: {
    title: 'Deja abiertos todos los trabajos', spent: 'Ya usaste tus dos trabajos gratis',
    points: ['Cada tabla marcada paso a paso', 'Plantillas a tamaño real para calcar', 'Funciona sin señal, hasta en cinco equipos'],
    life: 'Tuya para siempre', lifeSub: 'Un solo pago', month: '30 días', monthSub: 'Un solo pago, no se renueva',
    note: 'El pago es por Stripe. El vendedor aparece como TheCozyHQ.', storeNote: 'Se paga con la cuenta de tu tienda de apps.',
    have: '¿Ya pagaste?', paste: 'Pega el enlace de tu página de compra', open: 'Abrir', bad: 'Ese enlace no funcionó. Copia la dirección completa de la página que viste al pagar.', full: 'Esa compra ya está en cinco equipos.', restore: 'Recuperar mi compra', failed: 'La compra no se completó. No se cobró nada.', none: 'No hay compras anteriores en esta cuenta.',
  },
  paper: { title: 'Imprímelo a tamaño real', size: 'Papel', letter: 'Carta', a4: 'A4', six: 'La línea impresa de 6 pulg mide', help: 'Déjalo en 6 la primera vez. Si tu cinta dice otra cosa, escríbela aquí e imprime de nuevo.', go: 'Hacer el PDF', tip: 'Al imprimir escoge "Tamaño real".', sheet: 'Imprimir la hoja de trabajo', none: 'Una página con el dibujo, las marcas y la lista de cortes.' },
  shareText: 'Las mismas medidas, ya puestas:',
};

export const TEXT = { en, es };
