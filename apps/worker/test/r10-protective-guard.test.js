import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync } from 'node:fs';
import { D1Repository } from '../src/store/d1.js';

// Real migrations and transactional D1-shaped binding; never fake admission.
function sqlFixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort()) db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  const binding = { prepare(sql) { return { bind(...args) { return {
    sql, args, first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  }; } }; }, async batch(statements) {
    db.exec('BEGIN');
    try { const results = statements.map(s => ({ meta: { changes: Number(db.prepare(s.sql).run(...s.args).changes) } })); db.exec('COMMIT'); return results; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  } };
  return { db, repo: new D1Repository(binding, { now: () => 2000 }), one: (sql, ...args) => db.prepare(sql).get(...args) };
}

import { createApp, createCloudflareRuntime, MemoryStore } from '../src/index.js';
import { processQueueMessage, runJob, queue } from '../src/queue/consumer.js';
import { PLAN_CATALOG } from '../src/stripe-client.js';
import { readFileSync } from 'node:fs';

// Synthetic local adapters only; accidental network use fails the suite.
let networkCalls = 0;
globalThis.fetch = async () => { networkCalls++; throw new Error('network forbidden'); };
const paused = { checkout_paused: true, provider_submit_paused: true };
const request = (path, body = {}) => new Request(`https://fixture.test/api${path}`, {
  method: 'POST', headers: { cookie: '__Host-fpr_session=owner', 'content-type': 'application/json', 'Idempotency-Key': 'protective-fixture-key' }, body: JSON.stringify(body),
});

test('direct checkout guard precedes cached URLs and Stripe without disabling portal', async () => {
  let checkout = 0; let portal = 0;
  const store = new MemoryStore();
  store.getBillingCustomer = async () => ({ customer_id: 'cus_fixture' });
  await store.setIdempotency('owner:checkout:protective-fixture-key', 'POST', '/billing/checkout', { url: 'https://cached.invalid' }, 200);
  const app = createApp({ store, paymentEnabled: true, checkoutEnabled: true, protectiveGuard: paused, stripeClient: {
    paymentEnabled: true,
    async createCheckoutSession() { checkout++; return { url: 'https://checkout.invalid' }; },
    async createPortalSession() { portal++; return { url: 'https://portal.invalid' }; },
  } });
  const response = await app.fetch(request('/billing/checkout', { plan: 'sub_starter_monthly' }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error_code, 'NEW_CHECKOUT_PAUSED');
  assert.equal(checkout, 0);
  assert.equal((await app.fetch(request('/billing/portal'))).status, 200);
  assert.equal(portal, 1);
});

test('runtime defaults fail closed with an anonymous allowlisted status and no cookie', async () => {
  for (const flags of [{}, { new_checkout_paused: 'invalid', new_provider_submit_paused: false }, { new_checkout_paused: 'true', new_provider_submit_paused: 'true' }]) {
    const runtime = createCloudflareRuntime(flags);
    const response = await runtime.fetch(new Request('https://fixture.test/api/safety-status'));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('set-cookie'), null);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { guard_version: 'r10-protective-v1', checkout_paused: true, provider_submit_paused: true, existing_requests: 'read_only_reconcile', maintenance_started_at: null, automatic_renewals_changed: false });
  }
});

function consumerFixture(initial = {}) {
  const job = { job_id: 'job_guard', visitor_id: 'owner', state: 'queued', ...initial };
  let submissions = 0; let settlements = 0; let polls = 0;
  const repository = {
    async getJob() { return { ...job }; },
    async transitionJob(_id, from, to) { if (job.state !== from) return false; job.state = to; return true; },
    async updateJob(_id, patch) { Object.assign(job, patch); },
    async updateProviderStatus(_id, id, status) { assert.equal(id, job.provider_request_id); job.provider_status_raw = status; return true; },
    async settleGeneration() { settlements++; },
  };
  const env = { PROTECTIVE_GUARD: paused, REPOSITORY: repository,
    INPUT_BUCKET: { async get() { throw new Error('must not read input'); } },
    PROVIDER: { async submit() { submissions++; }, async status() { polls++; return { state: 'unknown', raw_status: 'UNRECOGNIZED' }; }, async result() { throw new Error('must not fetch output'); } },
  };
  const message = { body: { job_id: job.job_id, visitor_id: job.visitor_id }, attempts: 9, ack() {}, retry() { throw new Error('must not exhaust retries'); } };
  return { job, env, message, counts: () => ({ submissions, settlements, polls }) };
}

test('consumer pause preserves queued work, bypasses input calls, never submits even on redelivery', async () => {
  const f = consumerFixture();
  for (let i = 0; i < 2; i++) {
    const result = await processQueueMessage(f.message, f.env);
    assert.equal(result.held, true);
    assert.equal(f.job.state, 'queued');
  }
  assert.equal((await runJob(f.job, f.env)).held, true);
  assert.deepEqual(f.counts(), { submissions: 0, settlements: 0, polls: 0 });
});

test('existing requests only poll once; unknown, completed and transport failures never settle or fail', async () => {
  for (const state of ['unknown', 'processing', 'succeeded', 'failed', 'timed_out', 'throws']) {
    const f = consumerFixture({ state: 'processing', provider_request_id: 'request_existing' });
    let polls = 0;
    f.env.PROVIDER.status = async (id) => { assert.equal(id, 'request_existing'); polls++; if (state === 'throws') throw new Error('timeout'); return { state, raw_status: state }; };
    const result = await processQueueMessage(f.message, f.env);
    assert.equal(result.held, true);
    assert.equal(polls, 1);
    assert.equal(f.job.state, 'processing');
    assert.equal(f.job.provider_request_id, 'request_existing');
    assert.deepEqual(f.counts(), { submissions: 0, settlements: 0, polls: 0 });
  }
});

test('runtime protects checkout aliases, uploads and retries before work; queue is wired fail closed', async () => {
  const f = consumerFixture();
  const runtime = createCloudflareRuntime({}, { repository: f.env.REPOSITORY });
  for (const path of ['/api/billing/checkout', '/billing/checkout']) {
    const response = await runtime.fetch(new Request(`https://fixture.test${path}`, { method: 'POST' }));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error_code, 'NEW_CHECKOUT_PAUSED');
  }
  for (const path of ['/uploads', '/jobs/job_guard/retry']) {
    const response = await runtime.fetch(request(path));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error_code, 'NEW_PROVIDER_SUBMIT_PAUSED');
  }
  await runtime.queue({ messages: [f.message] });
  assert.equal(f.job.state, 'queued');
});

test('queue repository outage while held never marks a potentially submitted request failed', async () => {
  let writes = 0;
  await queue({ messages: [{ body: { job_id: 'job_guard' }, attempts: 9, ack() {} }] }, {
    PROTECTIVE_GUARD: paused, REPOSITORY: { async getJob() { throw new Error('db unavailable'); }, async updateJob() { writes++; } },
  });
  assert.equal(writes, 0);
});

test.after(() => assert.equal(networkCalls, 0));

test('production release preserves model gates and the original budget while new checkout awaits budget approval', () => {
  const config = readFileSync(new URL('../wrangler.production.toml', import.meta.url), 'utf8');
  assert.match(config, /^new_checkout_paused = "true"$/m);
  assert.match(config, /^new_provider_submit_paused = "false"$/m);
  for (const key of ['payment_enabled', 'provider_live']) assert.match(config, new RegExp(`^${key} = "true"$`, 'm'));
  assert.match(config, /^RESTORE_MAX_RESERVED_USD_MICROS_TOTAL = "1000000"$/m);
});

test('runtime flags are independent and status strips all non-allowlisted input', async () => {
  for (const [checkout, provider] of [['false', 'true'], ['true', 'false'], ['false', 'false']]) {
    const runtime = createCloudflareRuntime({ new_checkout_paused: checkout, new_provider_submit_paused: provider, maintenance_started_at: '2026-09-09T00:00:00Z', arbitrary_secret: 'never-expose', identity: 'private@example.invalid' });
    const response = await runtime.fetch(new Request('https://fixture.test/api/safety-status'));
    const status = await response.json();
    assert.equal(status.checkout_paused, checkout !== 'false');
    assert.equal(status.provider_submit_paused, provider !== 'false');
    assert.equal(status.maintenance_started_at, '2026-09-09T00:00:00Z');
    assert.doesNotMatch(JSON.stringify(status), /never-expose|private@|arbitrary_secret|identity/);
    const checkoutResponse = await runtime.fetch(request('/billing/checkout', { plan: 'pack_small' }));
    assert.equal((await checkoutResponse.json()).error_code, checkout === 'true' ? 'NEW_CHECKOUT_PAUSED' : 'PAYMENT_DISABLED');
  }
  const runtime = createCloudflareRuntime({ maintenance_started_at: 'do-not-echo-secret' });
  assert.equal((await (await runtime.fetch(new Request('https://fixture.test/api/safety-status'))).json()).maintenance_started_at, null);
});

test('held runtime leaves actual portal/refund/support/result/download routes accessible via synthetic adapters', async () => {
  const store = new MemoryStore();
  store.getBillingCustomer = async () => ({ customer_id: 'cus_fixture' });
  store.reserveRefund = async () => ({ paymentIntentId: 'pi_fixture', amountMinor: 100, lotId: 'lot_fixture' });
  store.finalizeRefund = async () => {};
  store.jobs.set('job_guard', { job_id: 'job_guard', owner: 'owner', state: 'succeeded', result_asset_id: 'asset_fixture' });
  const calls = [];
  const env = { PUBLIC_ORIGIN: 'https://fixture.test', payment_enabled: 'true', stripe_live_mode: 'true', stripe_webhook_live: 'true', STRIPE_API_KEY: 'rk_live_synthetic_guard', STRIPE_WEBHOOK_SECRET: 'whsec_synthetic_guard' };
  for (const plan of Object.values(PLAN_CATALOG)) env[plan.priceEnv] = `price_synthetic_${plan.credits}`;
  const runtime = createCloudflareRuntime(env, { repository: store, fetchImpl: async (url) => {
    calls.push(String(url));
    if (String(url).endsWith('/billing_portal/sessions')) return Response.json({ id: 'bps_fixture', url: 'https://portal.invalid' });
    if (String(url).endsWith('/refunds')) return Response.json({ id: 're_fixture', status: 'succeeded' });
    throw new Error('unexpected external operation');
  } });
  assert.equal((await runtime.fetch(request('/billing/portal'))).status, 200);
  const refund = await runtime.fetch(request('/billing/refund', { lot_id: 'lot_fixture' }));
  assert.equal(refund.status, 202); assert.equal((await refund.json()).status, 'unknown');
  assert.equal((await runtime.fetch(request('/contact', { topic: 'Support', email: 'synthetic@example.invalid', message: 'Help', confirm: true }))).status, 202);
  assert.equal((await runtime.fetch(new Request('https://fixture.test/api/jobs/job_guard', { headers: { cookie: '__Host-fpr_session=owner' } }))).status, 200);
  assert.equal((await runtime.fetch(request('/jobs/job_guard/download'))).status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls.filter(url => url.endsWith('/refunds')).length, 0);
  assert.ok(calls.every((url) => !url.includes('checkout')));
});

// QA §4 #10: complete held runtime + production repository SQL, no real network.
test('held SQL runtime claims one refund POST and reconciles pending/local failure by GET only', async (t) => {
  for (const scenario of ['succeeded', 'pending', 'local-failure', 'timeout']) {
    const f = sqlFixture(t); await f.repo.ensureVisitor('owner');
    await f.repo.recordStripeCheckoutSession({ session_id: 'cs_guard' }, { visitorId: 'owner', plan: 'pack_small', priceId: 'price_guard', mode: 'payment' });
    const event = { id: 'evt_guard', type: 'checkout.session.completed' };
    const claim = await f.repo.claimStripeEvent(event);
    assert.equal(await f.repo.applyStripePack(event, { sessionId: 'cs_guard', visitorId: 'owner', plan: 'pack_small', priceId: 'price_guard', paymentIntentId: 'pi_guard', customerId: 'cus_guard', credits: 15, amountPaidMinor: 499 }, claim.claimToken), true);
    if (scenario === 'local-failure') f.db.exec("CREATE TRIGGER fail_refund BEFORE UPDATE OF status ON pack_refund_requests WHEN NEW.status='succeeded' BEGIN SELECT RAISE(ABORT,'fixture local failure'); END");
    let posts = 0; let gets = 0;
    const env = { PUBLIC_ORIGIN: 'https://fixture.test', payment_enabled: 'true', stripe_live_mode: 'true', stripe_webhook_live: 'true', STRIPE_API_KEY: 'rk_live_synthetic_guard', STRIPE_WEBHOOK_SECRET: 'whsec_synthetic_guard' };
    for (const plan of Object.values(PLAN_CATALOG)) env[plan.priceEnv] = `price_synthetic_${plan.credits}`;
    const runtime = createCloudflareRuntime(env, { repository: f.repo, fetchImpl: async (url, init) => {
      const row = await f.repo.getRefundRequest('owner:refund:protective-fixture-key', 'owner');
      assert.equal(row.status, init.method === 'GET' && scenario === 'pending' ? 'pending' : 'unknown', 'durable submission claim precedes external call');
      if (init.method === 'POST') {
        assert.equal(String(url), 'https://api.stripe.com/v1/refunds'); posts++;
        const body = new URLSearchParams(init.body);
        assert.equal(body.get('payment_intent'), 'pi_guard'); assert.equal(body.get('amount'), '499');
        if (scenario === 'timeout') throw new Error('response lost');
      } else { assert.equal(init.method, 'GET'); assert.equal(String(url), 'https://api.stripe.com/v1/refunds/re_guard'); gets++; }
      return Response.json({ id: 're_guard', payment_intent: 'pi_guard', amount: 499, status: scenario === 'pending' && init.method === 'POST' ? 'pending' : 'succeeded' });
    } });
    const status = await (await runtime.fetch(new Request('https://fixture.test/api/safety-status'))).json();
    assert.equal(status.checkout_paused, true); assert.equal(status.provider_submit_paused, true);
    const make = () => runtime.fetch(request('/billing/refund', { lot_id: 'lot_cs_guard' }));
    const first = await make(); assert.equal(first.status, 202);
    const firstBody = await first.json();
    assert.equal(firstBody.status, scenario === 'succeeded' ? 'succeeded' : scenario === 'pending' ? 'pending' : 'unknown');
    assert.equal(posts, 1); assert.equal(gets, 0);
    if (scenario !== 'succeeded') {
      assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved, 15);
      assert.equal(f.one('SELECT credits_refunded FROM pack_credit_lots').credits_refunded, 0);
    }
    if (scenario === 'local-failure') f.db.exec('DROP TRIGGER fail_refund');
    const second = await make();
    assert.equal((await second.json()).status, scenario === 'timeout' ? 'unknown' : 'succeeded');
    assert.equal(posts, 1); assert.equal(gets, ['pending', 'local-failure'].includes(scenario) ? 1 : 0);
    if (scenario === 'timeout') assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved, 15);
    else {
      assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved, 0);
      assert.equal(f.one('SELECT credits_refunded FROM pack_credit_lots').credits_refunded, 15);
    }
    await make(); assert.equal(posts, 1); assert.equal(gets, ['pending', 'local-failure'].includes(scenario) ? 1 : 0);
    assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(), []);
  }
});
