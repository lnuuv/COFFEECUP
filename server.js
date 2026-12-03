'use strict';
const config = require('./server/config').load();
const { createApp } = require('./server/app');

if (!config.supabaseUrl || !config.anonKey) {
  console.error('Set SUPABASE_URL and SUPABASE_ANON_KEY in the Render environment.');
  process.exit(1);
}

const { app } = createApp(config);
app.listen(config.port, '0.0.0.0', () => console.log(`COFFEECUP server listening on ${config.port}`));
