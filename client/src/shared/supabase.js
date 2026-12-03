import { getConfig } from './config.js';

// One small client for the Supabase REST, Auth and Storage endpoints. Every call carries the signed-in
// person's own token when there is one, so Row Level Security in the database decides what they may do.
export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function sb(path, { method = 'GET', body, token, headers, prefer, raw } = {}) {
  const c = await getConfig();
  const r = await fetch(c.url + path, {
    method,
    headers: {
      apikey: c.key,
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError((data && (data.error_description || data.msg || data.message)) || 'http_' + r.status, r.status);
  return data;
}

// Our own server's public, allowlisted proxy (no sign-in needed).
export async function pub(path, body) {
  const r = await fetch('/api/rest/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(((data && data.message) || 'http_' + r.status) + (data && data.hint ? ' (' + data.hint + ')' : ''), r.status);
  return data;
}

// Our own server's JSON endpoints (payments, staff).
export async function srv(path, { method = 'GET', body, token } = {}) {
  const r = await fetch(path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(data.message || 'http_' + r.status, r.status);
  return data;
}
