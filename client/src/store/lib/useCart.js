import { useCallback, useEffect, useState } from 'react';
import { store } from '../api.js';
import { linePrice } from './pricing.js';

const KEY = 'cc_c2';
const read = () => { try { return JSON.parse(store.getItem(KEY) || '[]'); } catch { return []; } };

// The cart lives in the browser. Items whose product is gone or sold out are dropped when the menu loads.
export function useCart(products) {
  const [items, setItems] = useState(read);
  const persist = useCallback((next) => { setItems(next); try { store.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ } }, []);

  useEffect(() => {
    if (!products.length) return;
    setItems((cur) => {
      const kept = cur.filter((i) => products.some((p) => p.id === i.id && p.ok));
      if (kept.length !== cur.length) { try { store.setItem(KEY, JSON.stringify(kept)); } catch { /* ignore */ } }
      return kept.length === cur.length ? cur : kept;
    });
  }, [products]);

  const add = (product, options, qty) => {
    const k = product.id + JSON.stringify(options);
    const found = items.find((i) => i.k === k);
    persist(found ? items.map((i) => (i === found ? { ...i, q: Math.min(50, i.q + qty) } : i)) : [...items, { k, id: product.id, o: { ...options }, q: qty }]);
  };
  const change = (k, d) => persist(items.map((i) => (i.k === k ? { ...i, q: Math.min(50, i.q + d) } : i)).filter((i) => i.q >= 1));
  const remove = (k) => persist(items.filter((i) => i.k !== k));
  const clear = () => persist([]);
  const subtotal = items.reduce((t, i) => { const p = products.find((x) => x.id === i.id); return p ? t + linePrice(p, i) : t; }, 0);
  const count = items.reduce((t, i) => t + i.q, 0);

  return { items, add, change, remove, clear, subtotal, count };
}
