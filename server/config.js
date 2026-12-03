'use strict';
// Reads the environment once. Nothing else in the server touches process.env.
const path = require('node:path');

function load(env = process.env) {
  const trim = (v) => String(v || '').trim();
  return {
    port: Number(env.PORT || 3000),
    supabaseUrl: trim(env.SUPABASE_URL).replace(/\/+$/, ''),
    anonKey: trim(env.SUPABASE_ANON_KEY),
    // Server only. It never goes into a page, a response or Git.
    serviceKey: trim(env.SUPABASE_SERVICE_ROLE_KEY),
    paymentProvider: trim(env.PAYMENT_PROVIDER),
    hookSecret: trim(env.PAYMENT_WEBHOOK_SECRET),
    allowTestGateway: trim(env.ALLOW_TEST_GATEWAY) === 'yes',
    siteUrl: trim(env.SITE_URL).replace(/\/+$/, ''),
    isProduction: env.NODE_ENV === 'production',
    distDir: path.join(__dirname, '..', 'dist'),
  };
}

module.exports = { load };
