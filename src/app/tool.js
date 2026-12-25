// Shared by the three calculators: read the form, redraw, keep the address shareable, print.
import { parse, fmt } from '../lib/inches.js';
import { tape } from './tape.js';
import { pass, rememberJob } from './pass.js';
import { payLink } from './source.js';

const $ = id => document.getElementById(id);

// main: the field on the tape. onMain runs when the person changes it, before the redraw.
export function tool({ main, min, max, lumber, onMain = () => {}, compute, render, print, file }) {
  const form = $('tool');
  const dial = form.elements[main];
  const fields = [...form.elements].filter(e => e.name);
  const query = new URLSearchParams(location.search);
  const initial = {}, good = {};
  for (const f of fields) {
    initial[f.name] = f.value;
    good[f.name] = read(f);
    if (query.has(f.name)) f.value = query.get(f.name);
  }

  function read(f) {
    return 'measure' in f.dataset ? parse(f.value, +(f.dataset.unit || 1)) : 'number' in f.dataset ? +f.value : f.value;
  }

  // Keeps the last sensible value while something half-typed is in the box
  function values() {
    for (const f of fields) {
      const v = read(f);
      const ok = !('measure' in f.dataset) || (v >= +(f.dataset.min || 0) && v <= +(f.dataset.max || 1e4));
      if (ok) { good[f.name] = v; f.removeAttribute('aria-invalid'); } else f.setAttribute('aria-invalid', 'true');
      if (f === dial) $('dial-error').textContent = ok ? '' : f.dataset.error;
    }
    return { ...good };
  }

  let calc, later;
  function update() {
    calc = compute(values());
    render(calc);
    clearTimeout(later);
    later = setTimeout(() => {
      const q = new URLSearchParams();
      for (const f of fields) if (f.value !== initial[f.name]) q.set(f.name, f.value);
      history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash);
    }, 400);
  }

  const setTape = tape($('tape'), {
    min, max, lumber,
    onInput(v) { if (dial.value !== fmt(v)) { dial.value = fmt(v); onMain(form); requestAnimationFrame(update); } },
  });
  const follow = () => { const v = read(dial); if (v >= min && v <= max) setTape(v); };

  form.addEventListener('input', e => { if (e.target === dial) { onMain(form); follow(); } update(); });
  form.addEventListener('submit', e => { e.preventDefault(); document.activeElement.blur(); });
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    dial.value = fmt(Math.min(max, Math.max(min, Math.round((good[main] + b.dataset.step / 16) * 16) / 16)));
    onMain(form); follow(); update();
  });

  if (print) printPack();
  const phone = $('phone');                                         // the same numbers, opened in the app
  phone?.addEventListener('click', () => { const q = new URLSearchParams(); for (const f of fields) if (f.value !== initial[f.name] || f === dial) q.set(f.name, f.value); phone.href = `/app/#${phone.dataset.job}?${q}`; });

  function printPack() {
    const paid = !!pass();
    $('locked').hidden = paid;
    $('unlocked').hidden = !paid;
    for (const a of document.querySelectorAll('[data-pay]')) a.addEventListener('click', () => { rememberJob(); a.href = payLink(a.href); });
    $('make').addEventListener('click', () => {
      const six = parse($('six').value);                            // what the printed 6 in. line really measured
      const bytes = print(calc, { paper: $('paper').value, grow: six > 5 && six < 7 ? 6 / six : 1 });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), download: file(calc) });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    });
  }

  follow(); update();
  return { update, form };
}

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js');
