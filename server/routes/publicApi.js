'use strict';
// The storefront's allowlisted window onto Supabase. The browser never sees more than this.
const express = require('express');
const { rateLimit } = require('../rateLimit');

const PUBLIC_TABLES = new Set(['categories', 'products', 'store_settings']);
const PUBLIC_FUNCTIONS = new Set(['discount_for', 'place_order', 'track_order', 'subscribe_newsletter', 'best_sellers', 'unsubscribe_newsletter']);

function publicApi({ sb }) {
  const router = express.Router();

  async function forward(res, upstreamPath, init) {
    try {
      const upstream = await sb.anon(upstreamPath, init);
      const text = await upstream.text();
      res.status(upstream.status).set('Cache-Control', 'no-store');
      res.type(upstream.headers.get('content-type') || 'application/json');
      return res.send(text);
    } catch (error) {
      console.error('Supabase request failed:', error.message);
      return res.status(502).json({ message: 'database_unavailable' });
    }
  }

  router.use('/rest/v1/rpc', rateLimit({ max: 90 }));

  router.get('/rest/v1/:table', (req, res) => {
    if (!PUBLIC_TABLES.has(req.params.table)) return res.status(404).json({ message: 'endpoint_not_found' });
    const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    return forward(res, `/rest/v1/${req.params.table}${q}`);
  });

  router.post('/rest/v1/rpc/:fn', (req, res) => {
    if (!PUBLIC_FUNCTIONS.has(req.params.fn)) return res.status(404).json({ message: 'endpoint_not_found' });
    return forward(res, `/rest/v1/rpc/${req.params.fn}`, { method: 'POST', body: req.body });
  });

  return router;
}

module.exports = { publicApi, PUBLIC_FUNCTIONS, PUBLIC_TABLES };
