import { createSession } from '../shared/session.js';
import { sb, pub, srv } from '../shared/supabase.js';

const memory = new Map();
const storage = (() => {
  try { const s = window.localStorage; s.getItem('cc'); return s; }
  catch { return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) }; }
})();
export const store = storage;
export const session = createSession(storage, 'cc_sess');

// Signed-in customers call the database directly with their own token (the same rules apply);
// visitors go through our server's allowlist.
export async function callFn(fn, body) {
  const token = await session.token();
  return token ? sb(`/rest/v1/rpc/${fn}`, { method: 'POST', body, token }) : pub(`rpc/${fn}`, body);
}

export async function mine(path, opts = {}) {
  const token = await session.token();
  if (!token) throw new Error('not_signed_in');
  return sb(`/rest/v1/${path}`, { ...opts, token });
}

export { pub, srv };
