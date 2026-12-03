import { useEffect, useRef } from 'react';
import { useLang } from '../i18n.js';
import { fils } from '../../shared/format.js';
import { friendly } from '../errors.js';

// Everything a screen needs from the language: t, pick, money, dates, plus jd (money from a JD amount),
// name (the Arabic or English name of a row) and fr (a friendly error message).
export function useL() {
  const l = useLang();
  return {
    ...l,
    jd: (n) => l.money(fils(n)),
    name: (x, k = 'name') => (x ? (l.ar ? x[`${k}_ar`] || x[`${k}_en`] : x[`${k}_en`] || x[`${k}_ar`]) || '' : ''),
    fr: (e) => friendly(l.t, e),
  };
}

// Calls fn every few seconds while the tab is visible. Lists keep their old rows while refreshing, so nothing flashes.
export function usePoll(fn, ms = 15000, paused = false) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => { if (!document.hidden) ref.current(); }, ms);
    return () => clearInterval(id);
  }, [ms, paused]);
}
