'use strict';
const express = require('express');
const crypto = require('node:crypto');
const { rateLimit } = require('../rateLimit');

function paymentRoutes({ config, payments }) {
  const router = express.Router();

  router.get('/status', (_req, res) => res.json({ configured: payments.ready, provider: payments.providerName }));

  // Body: { order_reference, transaction_ref, status: 'paid' | 'failed', amount, reason? }
  // Header x-signature: hex HMAC-SHA256 of the raw body, keyed with PAYMENT_WEBHOOK_SECRET.
  router.post('/webhook', async (req, res) => {
    if (!payments.ready) return res.status(503).json({ message: 'payments_not_configured' });
    const want = crypto.createHmac('sha256', config.hookSecret).update(req.rawBody || '').digest('hex');
    if (!payments.sameHex(req.get('x-signature'), want)) return res.status(401).json({ message: 'bad_signature' });
    const { order_reference: ref, transaction_ref: txn, status, amount, reason } = req.body || {};
    if (!ref || !txn || !['paid', 'failed'].includes(status)) return res.status(400).json({ message: 'invalid_payload' });
    try {
      const out = await payments.settle({ reference: ref, transactionRef: txn, status, amount, reason, payload: req.body });
      return res.status(out.code).json(out.body);
    } catch (error) {
      console.error('Payment webhook failed:', error.message);
      return res.status(502).json({ message: 'database_unavailable' });
    }
  });

  // Starts (or restarts, after a failure) the hosted payment for an online order. Needs reference + phone.
  router.post('/checkout', rateLimit({ max: 20 }), async (req, res) => {
    try {
      const out = await payments.startCheckout({ reference: req.body && req.body.reference, phone: req.body && req.body.phone });
      return res.status(out.code).json(out.body);
    } catch (error) {
      console.error('Checkout failed:', error.message);
      return res.status(502).json({ message: 'database_unavailable' });
    }
  });

  return router;
}

module.exports = { paymentRoutes };
