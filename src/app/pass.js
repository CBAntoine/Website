// Who has paid. The pass lives on this device; /api/unlock caps how many devices one payment opens.
import { SITE } from '../config.js';

const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: works until the tab closes */ } };

export const pass = () => { const p = read('pass'); return p && (!p.until || p.until > Date.now()) ? p : null; };
export const rememberJob = (url = location.href) => write('job', url);
export const lastJob = () => read('job');

export async function unlock(session, plan) {
  const device = read('device') || crypto.randomUUID();
  write('device', device);
  let res;
  for (let tries = 0; tries < 8; tries++) {                          // Stripe's notice can land a few seconds after the buyer does
    try {
      res = await fetch((window.Capacitor ? SITE : '') + '/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session, plan, device }) });
    } catch { /* offline */ }
    if (res?.status !== 402) break;
    await new Promise(r => setTimeout(r, 2500));
  }
  if (res?.status === 402) return { error: 'unpaid' };
  if (res && res.status >= 400 && res.status < 500) return { error: res.status === 409 ? 'full' : 'bad' };
  // If our side is down, someone who just paid still gets in.
  const p = res?.ok ? await res.json() : { plan, until: plan === 'month' ? Date.now() + 30 * 864e5 : 0 };
  write('pass', { ...p, session });
  return p;
}
