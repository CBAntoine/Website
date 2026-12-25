// Opening a purchase, with the store and Stripe's address list faked.
// Runs with: node --experimental-test-module-mocks --test test/purchase.test.js
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { LINKS } from '../src/config.js';

const db = new Map();
const store = name => ({
  get: async (k, o) => { const v = db.get(name + k); return v === undefined ? null : o?.type === 'json' ? JSON.parse(v) : v; },
  set: async (k, v) => { db.set(name + k, v); }, setJSON: async (k, v) => { db.set(name + k, JSON.stringify(v)); },
});
mock.module(new URL('../netlify/blobs.mjs', import.meta.url).href, { namedExports: { getStore: o => store(o.name + '/') } });
globalThis.fetch = async () => Response.json({ WEBHOOKS: ['3.18.12.63'] });
const unlock = (await import('../netlify/functions/unlock.mjs')).default, paid = (await import('../netlify/functions/paid.mjs')).default;

const post = (f, body, ip) => f(new Request('https://x/', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }), { ip });
const open = async body => { const r = await post(unlock, body); return [r.status, await r.json()]; };
const id = n => `cs_live_${String(n).padStart(60, 'a')}`, phone = () => crypto.randomUUID();
const [monthLink, lifeLink] = Object.keys(LINKS);
const notice = (session, link, more = {}, event = {}) => ({ type: 'checkout.session.completed', livemode: true, data: { object: { id: session, payment_link: link, payment_status: 'paid', ...more } }, ...event });

test('five devices, thirty days, and no upgrading by editing the link', async () => {
  const mine = phone();
  let [s, r] = await open({ session: id(1), plan: 'month', device: mine });
  assert.equal(s, 200); assert.ok(Math.abs(r.until - Date.now() - 30 * 864e5) < 5000);
  [, r] = await open({ session: id(1), plan: 'life', device: mine }); assert.equal(r.plan, 'month');
  for (let i = 0; i < 4; i++) assert.equal((await open({ session: id(1), plan: 'month', device: phone() }))[0], 200);
  assert.equal((await open({ session: id(1), plan: 'month', device: phone() }))[0], 409);
  assert.equal((await open({ session: id(1), plan: 'month', device: mine }))[0], 200);
  for (const bad of ['', '{}', 'null', { session: 'cs_test_' + 'a'.repeat(60), plan: 'life', device: mine }, { session: id(3), plan: 'toString', device: mine }, { session: id(3), plan: 'life', device: '../x' }, { session: ['x'], plan: 'life', device: mine }]) assert.equal((await open(bad))[0], 400, JSON.stringify(bad));
});

test('only Stripe, and only our own payment links, can file a payment', async () => {
  const tries = [[notice(id(5), lifeLink), '9.9.9.9', 403], [notice(id(5), 'plink_someone_else'), '3.18.12.63', 200], [notice(id(5), lifeLink, { payment_status: 'unpaid' }), '3.18.12.63', 200], [notice(id(5), lifeLink, {}, { livemode: false }), '3.18.12.63', 200], ['nonsense', '3.18.12.63', 200]];
  for (const [body, ip, status] of tries) assert.equal((await post(paid, body, ip)).status, status);
  assert.equal([...db.keys()].some(k => k.startsWith('payments/')), false);
});

test('once Stripe is connected, a checkout it never reported stays shut', async () => {
  const before = phone();
  assert.equal((await open({ session: id(6), plan: 'life', device: before }))[0], 200);
  assert.equal(await (await post(paid, notice(id(7), monthLink, { client_reference_id: 'joes-decks' }), '3.18.12.63')).text(), 'filed');
  const [s, r] = await open({ session: id(7), plan: 'life', device: phone() });
  assert.equal(s, 200); assert.equal(r.plan, 'month', 'the plan comes from the payment, not the link');
  assert.equal((await open({ session: id(8), plan: 'life', device: phone() }))[0], 402);
  assert.equal((await open({ session: id(6), plan: 'life', device: before }))[0], 200, 'earlier buyers keep theirs');
});
