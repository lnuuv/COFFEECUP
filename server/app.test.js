'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { load } = require('./config');
const { createApp } = require('./app');

const config = load({
  SUPABASE_URL: 'http://127.0.0.1:9', SUPABASE_ANON_KEY: 'anon-key', SUPABASE_SERVICE_ROLE_KEY: 'SECRET-SERVICE-KEY',
  PAYMENT_PROVIDER: 'test', ALLOW_TEST_GATEWAY: 'yes', PAYMENT_WEBHOOK_SECRET: 'hook-secret',
});

let server, base;
test.before(async () => {
  const { app } = createApp(config);
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

test('security headers are on every response', async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-security-policy'), /script-src 'self'(;|$)/);
  assert.doesNotMatch(r.headers.get('content-security-policy'), /script-src[^;]*unsafe/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
});

test('/api/config never exposes the service role key', async () => {
  const text = await (await fetch(`${base}/api/config`)).text();
  assert.ok(text.includes('anon-key'));
  assert.ok(!text.includes('SECRET-SERVICE-KEY'));
});

test('only allowlisted tables and functions are reachable', async () => {
  assert.equal((await fetch(`${base}/api/rest/v1/orders`)).status, 404);
  const r = await fetch(`${base}/api/rest/v1/rpc/is_admin`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 404);
});

test('webhook rejects a wrong or missing signature', async () => {
  const body = JSON.stringify({ order_reference: 'CC-AAAAAAAA', transaction_ref: 't1', status: 'paid', amount: 1 });
  const bad = await fetch(`${base}/api/payments/webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-signature': 'abcd' }, body });
  assert.equal(bad.status, 401);
  const none = await fetch(`${base}/api/payments/webhook`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
  assert.equal(none.status, 401);
});

test('a correctly signed but malformed webhook is a 400, not a crash', async () => {
  const body = JSON.stringify({ status: 'paid' });
  const sig = crypto.createHmac('sha256', 'hook-secret').update(body).digest('hex');
  const r = await fetch(`${base}/api/payments/webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-signature': sig }, body });
  assert.equal(r.status, 400);
});

test('staff endpoints need a signed-in admin', async () => {
  assert.equal((await fetch(`${base}/api/admin/staff`)).status, 401);
  const r = await fetch(`${base}/api/admin/staff`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer nope' }, body: '{}' });
  assert.equal(r.status, 401);
});

test('malformed JSON gets a short JSON error', async () => {
  const r = await fetch(`${base}/api/rest/v1/rpc/place_order`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' });
  assert.equal(r.status, 400);
  assert.deepEqual(await r.json(), { message: 'invalid_request' });
});

test('test gateway link with a forged signature is refused', async () => {
  const r = await fetch(`${base}/pay/test?ref=CC-AAAAAAAA&sig=00`);
  assert.ok([403, 502].includes(r.status));
});
