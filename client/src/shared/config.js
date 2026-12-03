// Supabase address and publishable key, from our own server. Loaded once.
let pending;
export const getConfig = () => (pending ||= fetch('/api/config', { cache: 'no-store' }).then((r) => {
  if (!r.ok) throw new Error('config_unavailable');
  return r.json();
}).catch((e) => { pending = undefined; throw e; }));
