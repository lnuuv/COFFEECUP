import { createSession } from '../shared/session.js';
import { sb, srv, ApiError } from '../shared/supabase.js';

// The dashboard forgets the sign-in when the tab closes. If the browser blocks storage, it lives in memory.
const memory = new Map();
const storage = (() => {
  try { const s = window.sessionStorage; s.getItem('cc'); return s; }
  catch { return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) }; }
})();
export const session = createSession(storage, 'cc_admin');

async function freshToken() {
  const token = await session.token();
  if (!token) throw new ApiError('not_signed_in', 401);
  return token;
}

// Database call as the signed-in staff member. Row Level Security decides what they may read or change.
export async function db(path, method = 'GET', body) {
  return sb('/rest/v1/' + path, { method, body, token: await freshToken(), prefer: 'return=representation' });
}

// Our own server (staff accounts).
export async function server(path, opts = {}) {
  return srv(path, { ...opts, token: await freshToken() });
}

export const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const IMAGE_MAX = 2 * 1024 * 1024; // the bucket enforces the same limit

// Real upload into the product-images bucket. Returns the file's path inside the bucket.
export async function uploadImage(file) {
  const ext = IMAGE_TYPES[file.type];
  const path = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  await sb(`/storage/v1/object/product-images/${path}`, {
    method: 'POST', body: file, raw: true, token: await freshToken(), headers: { 'Content-Type': file.type },
  });
  return path;
}

export const imageUrl = (cfg, path) => (path ? `${cfg.url}/storage/v1/object/public/product-images/${encodeURI(path)}` : null);

export const slugOf = (s) => `${s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'}-${Date.now().toString(36).slice(-4)}`;
