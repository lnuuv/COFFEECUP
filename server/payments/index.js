'use strict';
// Payments, provider by provider.
//
// A provider is a file in ./providers that exports:
//   name                         the value of PAYMENT_PROVIDER that selects it
//   createCheckout({order,ctx})  returns { url } where the customer pays (a hosted page of the gateway)
//   mount(app, ctx)              (optional) extra routes the gateway needs, for example its webhook or a return page
// ctx gives it: config, settle(), signature helpers. The shared webhook at /api/payments/webhook already verifies
// an HMAC signature, the order, the amount and repeats. A real gateway that signs differently maps its own
// payload in mount() and then calls ctx.settle() with the normalised result.
const crypto = require('node:crypto');

const REFERENCE = /^CC-[0-9A-F]{8}$/;
const normalizePhone = (p) => String(p || '').replace(/[ ()-]/g, '');

function createPayments({ config, sb }) {
  const registry = {};
  if (config.allowTestGateway) registry.test = require('./providers/test');
  // Add real gateways here once they have a file in ./providers, for example:
  // registry.tap = require('./providers/tap');

  const provider = registry[config.paymentProvider] || null;
  const ready = Boolean(provider && config.hookSecret && config.serviceKey);

  const hmac = (text) => crypto.createHmac('sha256', config.hookSecret).update(text).digest('hex');
  const sameHex = (a, b) => {
    const x = Buffer.from(String(a || ''), 'hex');
    const y = Buffer.from(String(b || ''), 'hex');
    return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
  };

  async function findOrder(reference) {
    const ref = String(reference || '').toUpperCase();
    if (!REFERENCE.test(ref)) return null;
    const r = await sb.service(`orders?reference=eq.${encodeURIComponent(ref)}&select=id,reference,total,customer_phone,payments(id,method,status)`);
    const rows = await r.json();
    return Array.isArray(rows) ? rows[0] || null : null;
  }

  // Applies a verified result to the payments row. The amount always comes from the database order, never the browser.
  async function settle({ reference, transactionRef, status, amount, reason, payload }) {
    const order = await findOrder(reference);
    const pay = order && order.payments && order.payments[0];
    if (!pay || pay.method !== 'online') return { code: 404, body: { message: 'payment_not_found' } };
    if (pay.status === 'paid') return { code: 200, body: { ok: true, already: true } };
    if (status === 'paid' && Math.abs(Number(amount) - Number(order.total)) > 0.0005) {
      return { code: 409, body: { message: 'amount_mismatch' } };
    }
    const r = await sb.service(`payments?id=eq.${pay.id}`, {
      method: 'PATCH',
      body: {
        status,
        transaction_ref: String(transactionRef),
        provider: config.paymentProvider,
        failure_reason: status === 'failed' ? String(reason || 'failed').slice(0, 200) : null,
        provider_payload: payload || null,
      },
    });
    return r.ok ? { code: 200, body: { ok: true } } : { code: 502, body: { message: 'database_error' } };
  }

  // A failed payment can be tried again: it goes back to pending, then a new checkout starts.
  async function startCheckout({ reference, phone }) {
    if (!ready) return { code: 503, body: { message: 'payments_not_configured' } };
    const order = await findOrder(reference);
    if (!order || order.customer_phone !== normalizePhone(phone)) return { code: 404, body: { message: 'order_not_found' } };
    const pay = order.payments && order.payments[0];
    if (!pay || pay.method !== 'online' || !['pending', 'failed'].includes(pay.status)) {
      return { code: 409, body: { message: 'not_payable' } };
    }
    if (pay.status === 'failed') {
      const r = await sb.service(`payments?id=eq.${pay.id}&status=eq.failed`, { method: 'PATCH', body: { status: 'pending', failure_reason: null } });
      if (!r.ok) return { code: 502, body: { message: 'database_error' } };
    }
    const { url } = await provider.createCheckout({ order, ctx });
    return { code: 200, body: { url } };
  }

  const ctx = { config, sb, hmac, sameHex, findOrder, settle, REFERENCE };
  return {
    ready,
    providerName: provider ? provider.name : null,
    mount: (app) => provider && provider.mount && provider.mount(app, ctx),
    findOrder, settle, startCheckout, hmac, sameHex,
  };
}

module.exports = { createPayments, normalizePhone };
