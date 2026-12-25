// A tape measure you drag. It is a plain scroll container, so phones give it momentum for free.
const PPI = 64;

export function tape(el, { min, max, lumber = true, onInput }) {
  const run = document.createElement('div');
  run.className = 'run';
  run.style.width = max * PPI + 'px';
  for (let i = 1; i <= max; i++) {
    const b = document.createElement('b');
    b.style.left = i * PPI + 'px';
    b.textContent = i;
    if (lumber && i % 16 === 0) b.className = 'stud';              // the red marks for studs at 16 in.
    if (lumber && i % 12 === 0 && i < 99) b.dataset.ft = i / 12 + ' ft';
    run.append(b);
  }
  el.firstElementChild.replaceChildren(run);

  let mine = 0;                                                    // scrolls before this time are ours, not the person's
  const set = v => { mine = Date.now() + 80; el.scrollLeft = v * PPI; };
  let settle, dragging = false, grab = 0;
  el.addEventListener('scroll', () => {
    if (Date.now() < mine) return;
    const v = Math.min(max, Math.max(min, Math.round(el.scrollLeft / PPI * 16) / 16));
    onInput(v);
    clearTimeout(settle);
    settle = setTimeout(() => dragging || set(v), 160);
  }, { passive: true });

  // Mouse drag; touch already scrolls
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    dragging = true; grab = el.scrollLeft + e.clientX; el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => { if (dragging) { mine = 0; el.scrollLeft = grab - e.clientX; } });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { dragging = false; });
  return set;
}
