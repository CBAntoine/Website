// Opens the print pack when a buyer comes back from checkout, on up to five devices per purchase.
import { getStore } from '../blobs.mjs';

const DAYS = { month: 30, life: 0 };
const MAX_DEVICES = 5;

export default async req => {
  const { session, plan, device } = await req.json().catch(() => null) ?? {};
  if (typeof session !== 'string' || !/^cs_live_[A-Za-z0-9]{40,120}$/.test(session) || !Object.hasOwn(DAYS, plan) || !/^[0-9a-f-]{36}$/.test(device)) {
    return Response.json({ error: 'bad' }, { status: 400 });
  }
  const store = getStore({ name: 'passes', consistency: 'strong' });
  const pass = await store.get(session, { type: 'json' }) ?? { plan, at: Date.now(), devices: [] };
  if (!pass.devices.includes(device)) {
    if (pass.devices.length >= MAX_DEVICES) return Response.json({ error: 'full' }, { status: 409 });
    pass.devices.push(device);
    await store.setJSON(session, pass);
  }
  // The plan saved on first use wins, so editing the link later does not upgrade it.
  return Response.json({ plan: pass.plan, until: DAYS[pass.plan] ? pass.at + DAYS[pass.plan] * 864e5 : 0 });
};

export const config = { path: '/api/unlock', method: 'POST', rateLimit: { windowSize: 60, windowLimit: 20, aggregateBy: ['ip', 'domain'] } };
