// Opens a purchase when a buyer comes back from checkout, on up to five devices.
import { getStore } from '../blobs.mjs';

const DAYS = { month: 30, life: 0 };
const MAX_DEVICES = 5;
const APP = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' };   // the store apps ask from their own address
const reply = (body, status = 200) => Response.json(body, { status, headers: APP });

export default async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: APP });
  const { session, plan, device } = await req.json().catch(() => null) ?? {};
  if (typeof session !== 'string' || !/^cs_live_[A-Za-z0-9]{40,120}$/.test(session) || !Object.hasOwn(DAYS, plan) || !/^[0-9a-f-]{36}$/.test(device)) return reply({ error: 'bad' }, 400);

  const store = getStore({ name: 'passes', consistency: 'strong' });
  let pass = await store.get(session, { type: 'json' });
  if (!pass) {
    // paid.mjs files each payment as Stripe reports it. Only filed payments open once that is connected.
    const payments = getStore({ name: 'payments', consistency: 'strong' });
    const paid = await payments.get(session, { type: 'json' });
    if (!paid && await payments.get('connected')) return reply({ error: 'unpaid' }, 402);
    pass = { plan: paid?.plan ?? plan, at: Date.now(), devices: [] };
  }
  if (!pass.devices.includes(device)) {
    if (pass.devices.length >= MAX_DEVICES) return reply({ error: 'full' }, 409);
    pass.devices.push(device);
    await store.setJSON(session, pass);
  }
  // The plan saved on first use wins, so editing the link later does not upgrade it.
  return reply({ plan: pass.plan, until: DAYS[pass.plan] ? pass.at + DAYS[pass.plan] * 864e5 : 0 });
};

export const config = { path: '/api/unlock', method: ['POST', 'OPTIONS'], rateLimit: { windowSize: 60, windowLimit: 20, aggregateBy: ['ip', 'domain'] } };
