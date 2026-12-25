// Stripe calls this after every payment, and unlock.mjs only opens checkouts that are filed here.
// It needs no secret key: the call must come from one of Stripe's published webhook addresses and must name one
// of our own payment links, which nobody else's Stripe account can put in an event.
import { getStore } from '../blobs.mjs';
import { LINKS } from '../../src/config.js';

const ADDRESSES = 'https://stripe.com/files/ips/ips_webhooks.json';

export default async (req, context) => {
  const list = await fetch(ADDRESSES).then(r => r.json()).catch(() => null);
  if (!list) return new Response('try again', { status: 503 });      // Stripe retries for three days
  if (!list.WEBHOOKS.includes(context.ip)) return new Response('not Stripe', { status: 403 });

  const event = await req.json().catch(() => null);
  const s = event?.data?.object;
  const plan = LINKS[s?.payment_link];
  if (event?.type !== 'checkout.session.completed' || !event.livemode || !plan || s.payment_status !== 'paid') return new Response('ignored');

  const payments = getStore({ name: 'payments', consistency: 'strong' });
  await payments.setJSON(s.id, { plan, at: Date.now(), from: s.client_reference_id });
  await payments.set('connected', 'yes');
  return new Response('filed');
};

export const config = { path: '/api/paid', method: 'POST' };
