'use strict';
// The only place that talks to Supabase from the server.
function createSupabase(config) {
  const base = config.supabaseUrl;

  // "orders?select=id" means the REST API; a path starting with "/" (for example /auth/v1/...) is used as it is.
  const full = (path) => (path.startsWith('/') ? path : `/rest/v1/${path}`);

  const request = (path, { key, token, method = 'GET', body, prefer, timeout = 10_000 } = {}) =>
    fetch(`${base}${full(path)}`, {
      method,
      signal: AbortSignal.timeout(timeout),
      headers: {
        apikey: key,
        Authorization: `Bearer ${token || key}`,
        'Content-Type': 'application/json',
        ...(prefer ? { Prefer: prefer } : {}),
      },
      ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    });

  return {
    // Anonymous call with the publishable key (what a visitor's browser could do anyway).
    anon: (path, opts = {}) => request(path, { ...opts, key: config.anonKey }),
    // Full access. Only for the webhook, checkout and staff management. Never forward its result unfiltered.
    service: (path, opts = {}) => request(path, { ...opts, key: config.serviceKey, prefer: opts.prefer || 'return=representation' }),
    // Calls the database as the signed-in person, so Row Level Security applies to them.
    asUser: (token, path, opts = {}) => request(path, { ...opts, key: config.anonKey, token }),
    // Who does this token belong to? null if it is invalid or expired.
    async userFromToken(token) {
      if (!token) return null;
      try {
        const r = await request('/auth/v1/user', { key: config.anonKey, token });
        if (!r.ok) return null;
        const u = await r.json();
        return u && u.id ? u : null;
      } catch {
        return null;
      }
    },
  };
}

module.exports = { createSupabase };
