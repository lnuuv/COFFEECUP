import { useSyncExternalStore } from 'react';
import { sb } from './supabase.js';

// A sign-in session kept in the browser, with automatic refresh shortly before the token expires.
// The shop keeps it across visits (localStorage); the dashboard forgets it when the tab closes (sessionStorage).
export function createSession(storage, key) {
  const listeners = new Set();
  let value = null;
  try { value = JSON.parse(storage.getItem(key) || 'null'); } catch { /* storage blocked: stay signed out */ }

  const set = (next) => {
    value = next;
    try { next ? storage.setItem(key, JSON.stringify(next)) : storage.removeItem(key); } catch { /* ignore */ }
    listeners.forEach((l) => l());
  };
  const fromToken = (j) => ({ at: j.access_token, rt: j.refresh_token, exp: Date.now() + j.expires_in * 1000, email: j.user.email, uid: j.user.id });

  const store = {
    get: () => value,
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
    adopt: (j) => set(fromToken(j)),
    async signIn(email, password) { store.adopt(await sb('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })); },
    async signUp(email, password, fullName) {
      const j = await sb('/auth/v1/signup', { method: 'POST', body: { email, password, data: { full_name: fullName } } });
      if (j && j.access_token) { store.adopt(j); return true; }
      return false; // email confirmation is required first
    },
    async signOut() {
      const t = value && value.at;
      set(null);
      if (t) sb('/auth/v1/logout', { method: 'POST', token: t }).catch(() => {});
    },
    // A token that is valid right now, or null if the person has to sign in again.
    async token() {
      if (!value) return null;
      if (value.exp - Date.now() < 60_000) {
        try { store.adopt(await sb('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: value.rt } })); }
        catch { set(null); return null; }
      }
      return value.at;
    },
  };
  return store;
}

export const useSession = (store) => useSyncExternalStore(store.subscribe, store.get);
