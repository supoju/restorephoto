import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore, createSessionIssuer } from '../src/index.js';

test('account identity is session-bound, minimal and private even for anonymous reads', async () => {
  const sessionSecret = 'synthetic-r10-session-secret';
  const now = () => 100000;
  const store = new MemoryStore({ now: () => 100 });
  const issuer = createSessionIssuer({ sessionSecret, ipHashSecret: 'synthetic-ip', now });
  const app = createApp({ store, sessionSecret, now });
  for (const [visitor, name] of [['alice', '<img src=x onerror=alert(1)>'], ['bob', null]]) {
    await store.linkGoogleIdentity({ subject: visitor, email: `${visitor}@example.test`, profileName: name }, visitor);
  }
  for (const visitor of ['alice', 'bob', 'anonymous', null]) {
    const cookie = visitor ? (await issuer.issue({ visitorId: visitor })).cookie.split(';')[0] : '';
    const response = await app.fetch(new Request('https://restorephoto.org/api/auth/account?visitor_id=alice', { headers: { cookie } }));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    const body = await response.json();
    const authenticated = visitor === 'alice' || visitor === 'bob';
    assert.equal(body.authenticated, authenticated);
    assert.deepEqual(body.identity, authenticated ? { email: `${visitor}@example.test`, email_verified: true, name: visitor === 'alice' ? '<img src=x onerror=alert(1)>' : null } : null);
    assert.deepEqual(Object.keys(body).sort(), ['authenticated', 'identity', 'link_policy', 'provider']);
  }
});
