'use strict';
const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { securityHeaders } = require('./security');
const { createSupabase } = require('./supabase');
const { createPayments } = require('./payments');
const { publicApi } = require('./routes/publicApi');
const { paymentRoutes } = require('./routes/payments');
const { staffRoutes } = require('./routes/staff');

function createApp(config) {
  const app = express();
  const sb = createSupabase(config);
  const payments = createPayments({ config, sb });
  const noStore = (res) => res.set('Cache-Control', 'no-store');

  app.disable('x-powered-by');
  // Render puts a proxy in front of the app. Without this, every visitor shares one IP and one rate limit.
  app.set('trust proxy', 1);
  app.use(securityHeaders(config));
  app.use(express.json({ limit: '32kb', strict: true, verify: (req, _res, buf) => { req.rawBody = buf; } }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  // The publishable key only. A service role key must never appear in any response.
  app.get('/api/config', (_req, res) => { noStore(res); res.json({ url: config.supabaseUrl, key: config.anonKey }); });

  app.use('/api', publicApi({ sb }));
  app.use('/api/payments', paymentRoutes({ config, payments }));
  app.use('/api/admin', staffRoutes({ config, sb }));
  payments.mount(app);
  app.all('/api/*', (_req, res) => res.status(404).json({ message: 'endpoint_not_found' }));

  // ---- Built pages (run "npm run build" first) ----
  const site = () => config.siteUrl || '';
  app.get('/robots.txt', (req, res) => {
    const origin = site() || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /pay/\nSitemap: ${origin}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', (req, res) => {
    const origin = site() || `${req.protocol}://${req.get('host')}`;
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>\n`);
  });

  const page = (file) => (_req, res) => {
    const f = path.join(config.distDir, file);
    if (!fs.existsSync(f)) return res.status(503).send('The site is not built yet. Run: npm run build');
    res.set('Cache-Control', 'no-cache').sendFile(f);
  };
  app.use(express.static(config.distDir, {
    index: false,
    setHeaders: (res, file) => { if (/[\\/]static[\\/]/.test(file)) res.set('Cache-Control', 'public, max-age=31536000, immutable'); else res.set('Cache-Control', 'no-cache'); },
  }));
  app.get(['/', '/unsubscribe'], page('index.html'));
  app.get(['/admin', '/admin/'], page('admin/index.html'));
  app.get('*', (_req, res) => res.status(404).type('text/plain').send('Not found'));

  // Bad JSON and the like: always a short JSON error, never a stack trace.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const bad = err && (err.type === 'entity.parse.failed' || err.type === 'entity.too.large');
    if (!bad) console.error('Unhandled error:', err && err.message);
    res.status(bad ? 400 : 500).json({ message: bad ? 'invalid_request' : 'server_error' });
  });

  return { app, payments };
}

module.exports = { createApp };
